"""SQLite에서 촬영 의무와 실제 추론을 대사한다. 읽기 전용 합성 입력."""
import sqlite3
from scene import read,WORK
c=sqlite3.connect(":memory:")
c.executescript("""
CREATE TABLE expected(cycle TEXT, camera TEXT, ts INTEGER, PRIMARY KEY(cycle,ts));
CREATE TABLE results(cycle TEXT, ts INTEGER, score REAL, PRIMARY KEY(cycle,ts));
""")
c.executemany("INSERT INTO expected VALUES(:cycle,:camera,:ts)",read(WORK/"triggers.jsonl"))
c.executemany("INSERT INTO results VALUES(:cycle,:ts,:score)",
              [r for r in read(WORK/"predictions.jsonl") if r["score"] is not None])
for item in c.execute("""
    SELECT e.camera, count(*), count(r.score), count(*)-count(r.score) AS missing
    FROM expected e LEFT JOIN results r USING (cycle,ts)
    GROUP BY e.camera ORDER BY e.camera"""):
    print(*item)
print("unobserved",list(c.execute("""
    SELECT e.cycle, e.ts FROM expected e LEFT JOIN results r USING (cycle,ts)
    WHERE r.score IS NULL ORDER BY 1,2""")))
