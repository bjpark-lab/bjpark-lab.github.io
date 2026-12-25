"""Offline invariants for lessons 49 to 80. Run in vision-ai with Python 3.12."""
import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'platform'))
import load_lab
import operations
import pipeline


class PlatformTests(unittest.TestCase):
    def test_catalog(self):
        js=(ROOT/'platform-lessons.js').read_text(encoding='utf-8')
        lessons=json.JSONDecoder().raw_decode(js.split(' = ',1)[1])[0]
        self.assertEqual(len(lessons),32)
        self.assertEqual(sum(a[16] for a in lessons),1920)
        for a in lessons:
            self.assertEqual(len(a),18)
            self.assertEqual(len(set(a[9:12])),3)
            self.assertTrue((ROOT/a[13]).is_file())
        docs=json.JSONDecoder().raw_decode(js.split('window.PLATFORM_TEMPLATES = ',1)[1])[0]
        self.assertEqual(len(docs),4)
        for name,text in docs.items():
            self.assertEqual(text,(ROOT/'platform/templates'/(name+'.md')).read_text(encoding='utf-8'))

    def test_replay(self):
        for p,expected in [
            ({},(31,0,600,1005)),({'burst':True},(504,2560,88,1000)),
            ({'period':500},(146,1630,600,546)),({'period':500,'gpus':3},(23,0,600,500)),
            ({'models':120},(278,2333,352,3023))]:
            s,rows=load_lab.simulate(**p)
            self.assertEqual(tuple(s[k] for k in ['p95_ms','late','timely_cameras','valid_gap_p95_ms']),expected)
            self.assertEqual(len({(r['arrival'],r['camera']) for r in rows}),3000)
            self.assertTrue(all(0<=r['arrival']<=r['start']<r['finish'] for r in rows))
        self.assertIsNone(load_lab.simulate(deadline=1)[0]['valid_gap_p95_ms'])
        with self.assertRaises(ValueError):load_lab.simulate(period=0)

    def test_training(self):
        self.assertEqual(pipeline.decide(quality=False,busy=True),'CHECK_INPUT')
        self.assertEqual(pipeline.decide(quality=False,critical=True),'REVIEW_CRITICAL')
        self.assertEqual(pipeline.decide(ready=True,drift=True),'REQUEST_REVIEW')
        self.assertEqual(pipeline.decide(ready=True,approved=True),'TRAIN_CANDIDATE')
        self.assertEqual(pipeline.decide(ready=True,degraded=True,busy=True),'WAIT')
        self.assertEqual(pipeline.decide(),'MONITOR')
        r=pipeline.samples()
        with self.assertRaises(ValueError):pipeline.check(r+[dict(r[0],split='audit')])
        with self.assertRaises(ValueError):pipeline.check([dict(r[0],approved=False)]+r[1:])
        audit=pipeline.run(67)
        self.assertFalse(set(audit['boundary'])&set(audit['audit']))
        self.assertEqual(pipeline.run(69)['same'],0)
        c=pipeline.build(r)
        self.assertEqual((c['bundle']['threshold'],c['existing']['fn'],c['candidate']['fn'],c['candidate']['fp'],c['result']),(130,4,0,3,'REJECT'))
        self.assertFalse(c['audit_used'])
        self.assertEqual(pipeline.release(1,True)[-1],'RESTORE_BUNDLE_V1')

    def test_operations(self):
        self.assertEqual(operations.inventory()['reserved'],{'A':6,'B':4})
        self.assertEqual(sum(s['quality']=='UNKNOWN' for s in operations.run(76)),4)
        self.assertEqual(operations.evidence('S02')['state'],'REVIEW')
        with self.assertRaises(ValueError):operations.evidence('other')
        self.assertEqual(operations.run(79),['WAIT_APPROVAL','REVIEW_EVIDENCE','EXPIRED','EXPIRED','SIMULATED_REVIEW_RECORDED','DUPLICATE'])
        with tempfile.TemporaryDirectory() as t,patch.object(operations,'OUT',Path(t)),patch.object(pipeline,'OUT',Path(t)):
            for n in (66,71):pipeline.run(n)
            operations.run(74)
            operations.run(80)
            self.assertTrue(json.loads((Path(t)/'review.json').read_text())['simulation_only'])
            self.assertEqual(sum(line.startswith('vision_replay') for line in (Path(t)/'snapshot.prom').read_text().splitlines()),6)


if __name__=='__main__':unittest.main(verbosity=2)
