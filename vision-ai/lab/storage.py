"""S3 객체의 업로드, 메타데이터 확인, 무결성 검증을 메모리에서 실습한다."""
import hashlib
from moto import mock_aws
from scene import WORK,read

@mock_aws
def example():
    import boto3
    client=boto3.client("s3",region_name="us-east-1",aws_access_key_id="testing",aws_secret_access_key="testing")
    bucket="synthetic-vision-demo"
    client.create_bucket(Bucket=bucket)
    row=next(r for r in read(WORK/"manifest.jsonl") if r["valid"])
    key=f'raw/{row["camera"]}/{row["cycle"]}/{row["sha256"]}.jpg'
    body=(WORK/row["path"]).read_bytes()
    client.put_object(Bucket=bucket,Key=key,Body=body,Metadata={"sha256":row["sha256"]})
    head=client.head_object(Bucket=bucket,Key=key)
    stored=client.get_object(Bucket=bucket,Key=key)["Body"].read()
    assert head["ContentLength"]==len(body)
    assert hashlib.sha256(stored).hexdigest()==head["Metadata"]["sha256"]==row["sha256"]
    print("mock S3",key,len(stored),"bytes, SHA-256 OK")
if __name__=="__main__":
    example()
