"""실습 전용 로컬 계정을 생성한다. 값은 Git에 기록하지 않는다."""
from pathlib import Path
import secrets
import os
target=Path(__file__).resolve().parents[1]/".env"
if target.exists():
    print("Existing .env kept")
else:
    with os.fdopen(os.open(target,os.O_WRONLY|os.O_CREAT|os.O_EXCL,0o600),"w") as f:
        for name in ["LAB_PG","LAB_GRAFANA","LAB_READ"]:
            print(f"{name}={secrets.token_hex(16)}",file=f)
    print("Created .env for local exercises")
