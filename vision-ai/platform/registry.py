"""70. Local SQLite metadata + local run artifacts. No production alias change."""
import os
os.environ["MLFLOW_DISABLE_TELEMETRY"]="true"
os.environ["DO_NOT_TRACK"]="true"
os.environ["MLFLOW_ENABLE_ASYNC_LOGGING"]="false"
from pipeline import OUT, run


def register():
    import mlflow
    from mlflow.tracking import MlflowClient
    card=run(71)
    db="sqlite:///"+(OUT/"registry.sqlite").as_posix()
    mlflow.set_tracking_uri(db)
    mlflow.set_registry_uri(db)
    client=MlflowClient(tracking_uri=db,registry_uri=db)
    exp=client.get_experiment_by_name("lamp-study")
    eid=exp.experiment_id if exp else client.create_experiment(
        "lamp-study",artifact_location=(OUT/"artifacts").as_uri())
    name="local-lamp"
    if not client.search_registered_models(filter_string="name = 'local-lamp'"):
        client.create_registered_model(name)
    with mlflow.start_run(experiment_id=eid) as r:
        mlflow.log_param("snapshot",card["bundle"]["data_id"])
        mlflow.log_metric("false_alerts",card["candidate"]["fp"])
        mlflow.log_metric("misses",card["candidate"]["fn"])
        mlflow.log_artifact(str(OUT/"candidate.json"),artifact_path="bundle")
        src=mlflow.get_artifact_uri("bundle")
        v=client.create_model_version(name,source=src,run_id=r.info.run_id,
                tags={"gate":card["result"],"id":card["candidate_id"]})
        print("metadata only",name,v.version,v.run_id,v.tags.get("gate"))
        print("aliases",client.get_registered_model(name).aliases)


if __name__=="__main__":
    register()
