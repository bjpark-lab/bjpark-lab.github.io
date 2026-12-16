"""WSL의 파이썬에서 로컬 Kafka로 발행 후 DB에 기록. 실제 메시지는 발송하지 않는다."""
from pathlib import Path
import argparse, hashlib, json
from kafka import KafkaConsumer,KafkaProducer
from kafka.admin import KafkaAdminClient,NewTopic
from kafka.errors import TopicAlreadyExistsError
import psycopg, redis
from pymongo import MongoClient

ROOT=Path(__file__).resolve().parents[1]
TOPIC="carrier.cycles.v1"
BROKER="localhost:9092"
GROUP="lab-writers-v1"

def publish(split):
    source=ROOT/"work"/f"predictions-{split}-cycles.jsonl"
    run=split+"-"+hashlib.sha256(source.read_bytes()).hexdigest()[:10]
    admin=KafkaAdminClient(bootstrap_servers=BROKER)
    try:
        admin.create_topics([NewTopic(TOPIC,num_partitions=3,replication_factor=1)])
    except TopicAlreadyExistsError:
        pass
    finally:
        admin.close()
    producer=KafkaProducer(bootstrap_servers=BROKER,acks="all")
    rows=[json.loads(v) for v in source.read_text().splitlines()]
    for e in rows+rows[:1]:  # 같은 사건 1건을 의도적으로 반복한다
        e.update(run_id=run,event_id=f'{run}-{e["cycle"]}')
        producer.send(TOPIC,key=e["camera"].encode(),value=json.dumps(e).encode()).get(timeout=25)
    producer.close()
    print("run",run,"published",len(rows)+1,"distinct",len(rows))

def consume(fail):
    env=dict(line.split("=",1) for line in (ROOT/".env").read_text().splitlines() if "=" in line)
    m=MongoClient("mongodb://127.0.0.1:27019",serverSelectionTimeoutMS=5000)
    docs=m.lab.reviews
    docs.create_index([("run_id",1),("camera",1)])
    cache=redis.Redis(host="127.0.0.1",port=6381,socket_timeout=3)
    c=KafkaConsumer(TOPIC,bootstrap_servers=BROKER,auto_offset_reset="earliest",
        group_id=GROUP,enable_auto_commit=False,max_poll_records=1,consumer_timeout_ms=12000)
    n=0
    try:
        with psycopg.connect(host="127.0.0.1",port=5439,dbname="lab",user="learner",
                            password=env["LAB_PG"],autocommit=True) as conn:
            for msg in c:
                e=json.loads(msg.value)
                key=e["event_id"]
                # 백필 중단 시험을 위해 SQL은 먼저 커밋한다. 재전달은 고유 키로 흡수한다.
                conn.execute("""INSERT INTO inspection(event_id,run_id,cycle,camera,expected,observed,
                        actual,first_ms,deadline) VALUES (%(event_id)s,%(run_id)s,%(cycle)s,
                        %(camera)s,%(expected)s,%(observed)s,%(stuck)s,%(first_ms)s,%(deadline)s)
                        ON CONFLICT (event_id) DO NOTHING""",e)
                if fail:
                    raise RuntimeError("intentional stop after SQL. Run consume without --fail")
                docs.update_one({"_id":key},{"$set":{"payload":e,"run_id":e["run_id"],"camera":e["camera"]},
                                    "$setOnInsert":{"review":"pending"}},upsert=True)
                # 캐시는 수신 관찰용이다. 캐시 적중으로 DB 쓰기를 건너뛰지 않는다.
                fresh=cache.set(f"seen:{key}",1,nx=True,ex=600)
                c.commit()
                print(msg.partition,msg.offset,key,"new" if fresh else "repeat")
                n+=1
            print("consumed",n,"postgres",conn.execute("SELECT count(*) FROM inspection").fetchone()[0],
                  "mongo",docs.count_documents({}))
    finally:
        c.close()
        m.close()
        cache.close()

if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("mode",choices=["publish","consume"])
    parser.add_argument("--fail",action="store_true")
    parser.add_argument("--split",choices=["val","test","unseen"],default="val")
    a=parser.parse_args()
    if a.mode=="publish":
        publish(a.split)
    else:
        consume(a.fail)
