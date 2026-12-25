"""Run with the deep environment. No camera, GPU, network or private data."""
import argparse
import csv
import json
from pathlib import Path
import sys
import tempfile
import unittest

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "advanced"))
from experiment import counts, select
from labels import by_file
from motion import fixtures, replay, trajectory
from optics import project
from surface import OUT, data

def embedded():
    js = (ROOT / "deep-data.js").read_text(encoding="utf8")
    return json.loads(js.split("window.STUDY_DATA=", 1)[1].strip().removesuffix(";"))

UI = embedded()
RUNS = json.loads((ROOT / "results/advanced.json").read_text(encoding="utf8"))


class Local(unittest.TestCase):
    def test_coordinates(self):
        for w,h in [(160,96),(159,98),(97,166),(340,141)]:
            original = [4,5,w-2,h-9]
            _, recovered, _ = project(original,w,h,224)
            np.testing.assert_allclose(recovered,original,atol=1e-8)

    def test_invalid_annotations(self):
        with tempfile.TemporaryDirectory() as tmp:
            obj = {"images":[{"id":1,"file_name":"a.png","width":160,"height":96}],
                   "categories":[{"id":1,"name":"carrier"}],
                   "annotations":[{"image_id":1,"category_id":1,"bbox":[159,5,4,10]}]}
            f = Path(tmp)/"instances.json"
            f.write_text(json.dumps(obj))
            self.assertRaises(ValueError,by_file,f)

    def test_operating_point(self):
        v = UI["validation"]
        y = np.asarray(v["y"])
        self.assertEqual((len(y),y.sum()),(64,9))
        for name,s in v["scores"].items():
            card=RUNS["experiment"][name]
            scores=np.asarray(s)
            t=select(y,scores,2)
            self.assertEqual(t,card["cut"])
            m=counts(y,scores,t)
            self.assertEqual(m,{k:card["val"][k] for k in m})
        self.assertEqual(counts(y,np.array(v["scores"]["patch"]),.93)["fn"],1)
        # Tied ranks with a budget of zero require an all-negative operating point.
        self.assertGreater(select(np.array([0,1]),np.array([.4,.4]),0),.4)

    def test_segmentation(self):
        rows=UI["unet-val"]["image_sweep"]
        self.assertEqual(len(rows),32)
        for prob in [.3,.5,.7,.9]:
            subset=[v for v in rows if v["threshold"]==prob]
            self.assertEqual(len(subset),8)
            for a,b in zip(subset,subset[1:]):
                self.assertGreater(b["min_area"],a["min_area"])
                self.assertLessEqual(b["tp"],a["tp"])
                self.assertLessEqual(b["fp"],a["fp"])
                self.assertEqual(b["tp"]+b["fn"],9)

    def test_tracking(self):
        for key,q in [("track",16),("track-fast",40000)]:
            expected=UI[key]
            actual=trajectory(q)
            np.testing.assert_allclose([r["x"] for r in actual],[r["x"] for r in expected])
            self.assertTrue(all(not actual[i]["accepted"] for i in [5,6,7,12]))
            self.assertEqual([r["accepted"] for r in actual],[r["accepted"] for r in expected])

    def test_causal_policies(self):
        self.assertEqual(fixtures(),UI["motion"])
        d={a["name"]:a for a in fixtures()}
        self.assertEqual(replay(d["stuck"],2,"gated"),(1000,"timely"))
        self.assertEqual(replay(d["stuck"],2,"gated",300),(1300,"late"))
        self.assertEqual(replay(d["gap"],2,"gated"),(1500,"late"))
        self.assertEqual(replay(d["sensor_fault"],2,"fusion"),(None,"miss"))
        self.assertEqual(replay(d["glare"],2,"fusion"),(None,"quiet"))
        for case in d.values():
            for delay in range(0,601,50):
                for k in range(1,5):
                    for name in ["gated","fusion"]:
                        t,_=replay(case,k,name,delay)
                        if t is not None:
                            self.assertGreaterEqual(t,case["arrival"]+delay+100*(k-1))

    def test_public_rows(self):
        for k in ["splits","experiment","memory","gaussian","unet-val"]:
            self.assertEqual(UI[k],RUNS[k])
        self.assertEqual(set(UI["thumbs"]),{"25","26","27","28","29","30","44"})
        for k,r in RUNS["experiment"].items():
            m=r["test"]
            self.assertEqual(m["tp"]+m["fn"],8,k)
            self.assertEqual(sum(m[key] for key in ["tp","fp","tn","fn"]),64,k)
        self.assertEqual(set(UI["validation"]),{"scores","y"})

    def test_source(self):
        lessons=(ROOT/"advanced-lessons.js").read_text(encoding="utf8")
        rows=json.loads(lessons.split("window.DEEP = ",1)[1].strip().removesuffix(";"))
        self.assertEqual(len(rows),24)
        self.assertEqual(sum(v[16] for v in rows),1070)
        for v in rows:
            self.assertEqual(len(v),18)
            self.assertTrue((ROOT/v[13]).is_file())
            self.assertEqual(len(set(v[9:12])),3)


class Dataset(unittest.TestCase):
    def test_quarantine(self):
        with (OUT/"inventory.csv").open(encoding="utf-8-sig") as f:
            rows=list(csv.DictReader(f))
        self.assertEqual({int(v["group"]) for v in rows if v["split"]=="review"},{1,26,27,34})
        self.assertEqual(len({v["sha256"] for v in rows if v["split"]!="review"}),367)
        with (OUT/"duplicate-pairs.csv").open(encoding="utf-8-sig") as f:
            pairs=list(csv.DictReader(f))
        self.assertEqual(len(pairs),16)
        self.assertEqual(sorted(int(v["disagree_pixels"]) for v in pairs if int(v["disagree_pixels"])),[643,1449])

    def test_no_leak(self):
        d=data()
        parts=RUNS["splits"]
        seen=set()
        for tag,ref in parts.items():
            idx=(d["split"]==tag)
            ids=set(d["group"][idx])
            self.assertFalse(ids&seen)
            seen.update(ids)
            self.assertEqual(len(ids),ref["groups"])
            self.assertEqual(idx.sum(),ref["images"])
            self.assertEqual(d["label"][idx].sum(),ref["visible"])
        np.testing.assert_array_equal(d["mask"].any((1,2)),d["label"])


if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--dataset",action="store_true",help="also check files created in lesson 33")
    args=parser.parse_args()
    suite=unittest.TestSuite()
    for group in ([Local,Dataset] if args.dataset else [Local]):
        suite.addTests(unittest.defaultTestLoader.loadTestsFromTestCase(group))
    raise SystemExit(0 if unittest.TextTestRunner(verbosity=2).run(suite).wasSuccessful() else 1)
