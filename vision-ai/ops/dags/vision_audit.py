"""Airflow 3. 수집 기준선 대사만 수행하는 수동 실행 DAG."""
from airflow.sdk import dag,task
from datetime import datetime,timezone

@dag(dag_id="vision_audit",schedule=None,catchup=False,
     start_date=datetime(2025,1,1,tzinfo=timezone.utc),max_active_runs=1)
def vision_audit():
    @task(retries=1)
    def locate():
        from pathlib import Path
        p=Path("/opt/airflow/work/manifest.jsonl")
        if not p.is_file():
            raise FileNotFoundError("run lab/run.py all before triggering")
        return str(p)

    @task
    def count(uri):
        import json
        with open(uri,encoding="utf-8") as file:
            rows=[json.loads(s) for s in file]
        unique={(r["cycle"],r["ts"]) for r in rows}
        return {"expected":len(unique),"usable":sum(r["valid"] for r in rows),
                "duplicate_rows":len(rows)-len(unique)}

    @task
    def audit(summary):
        print(summary)
        if (summary["expected"]!=784 or summary["duplicate_rows"] or summary["usable"]!=779):
            raise ValueError("unexpected fixture. inspect source and decoding")
        print("5 scripted gaps reproduced")

    audit(count(locate()))

vision_audit()
