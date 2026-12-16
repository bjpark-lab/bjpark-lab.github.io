import unittest
from scene import read,WORK
from detector import iou
from run import asof,decisions,metrics,box_metrics

class TestLab(unittest.TestCase):
    def test_split(self):
        rows=read(WORK/"manifest.jsonl")
        groups={s:{r["cycle"] for r in rows if r["split"]==s} for s in ["train","val","test","unseen"]}
        self.assertEqual(len(set.union(*groups.values())),sum(map(len,groups.values())))
        self.assertEqual(len(rows),784)
        self.assertEqual(sum(r["valid"] for r in rows),779)
        self.assertTrue(all(r["split"]=="unseen" for r in rows if r["camera"]=="D"))
    def test_causal(self):
        logs=[{"ts":500,"arrival":800,"state":"END"},{"ts":0,"arrival":0,"state":"MOVE"}]
        self.assertEqual(asof(logs,750),"MOVE")
        self.assertEqual(asof(logs,1000),"END")
    def test_gap(self):
        event={"cycle":"x","stuck":True,"deadline":1250}
        seq=[dict(cycle="x",ts=t,score=.91,state="END",valid=True) for t in [500,1000]]
        self.assertIsNone(decisions(seq,[event],.8,2)[0]["first_ms"])
        self.assertEqual(metrics(decisions([], [event],.8,2))["miss_or_late"],1)
    def test_iou(self):
        self.assertAlmostEqual(iou([0,0,2,2],[1,0,3,2]),1/3)
        self.assertEqual(iou(None,[0,0,2,2]),0)
    def test_replay(self):
        rows=[r for r in read(WORK/"predictions.jsonl") if r["split"]=="val"]
        truth=[r for r in read(WORK/"truth.jsonl") if r["split"]=="val"]
        self.assertGreater(box_metrics(rows,.8)["recall"],.6)
        one=metrics(decisions(rows,truth,.8,1))
        three=metrics(decisions(rows,truth,.8,3))
        self.assertEqual(one["positive"],6)
        self.assertGreaterEqual(one["false"],three["false"])
        self.assertLessEqual(three["timely"],one["timely"])

if __name__=="__main__":
    unittest.main()
