"""71. Local Airflow 3 DAG. Build a synthetic candidate, even if rejected. No deployment."""
from datetime import datetime,timezone
from airflow.sdk import dag,task


def api():
    import runpy
    import os
    from pathlib import Path
    return runpy.run_path(str(Path(os.environ.get("VISION_TRAIN_DIR","/opt/airflow/training"))/"pipeline.py"))


@dag(dag_id="vision_train",start_date=datetime(2025,1,1,tzinfo=timezone.utc),
     schedule=None,catchup=False,max_active_runs=1)
def vision_train():
    @task
    def snapshot():
        lib=api()
        return {"id":lib["check"](lib["samples"]()),
                "gate":lib["decide"](degraded=True,ready=True)}

    @task
    def train_and_compare(s):
        from airflow.exceptions import AirflowSkipException
        if s["gate"]!="TRAIN_CANDIDATE":
            raise AirflowSkipException(s["gate"])
        lib=api()
        rows=lib["samples"]()
        if lib["check"](rows)!=s["id"]:
            raise ValueError("dataset changed after validation")
        return lib["build"](rows)

    @task
    def record(card):
        # Tiny JSON retained as task result. Weights would live in object storage.
        print(card["candidate_id"],card["result"],card["candidate"])
        return card

    record(train_and_compare(snapshot()))


vision_train()
