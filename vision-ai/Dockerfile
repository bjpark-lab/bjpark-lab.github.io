FROM python:3.12-slim
WORKDIR /app
COPY lab/requirements.txt /app/lab/
RUN pip install --no-cache-dir -r lab/requirements.txt "fastapi>=0.115,<1" "uvicorn>=0.30,<1"
COPY lab/ /app/lab/
ENV OPENBLAS_NUM_THREADS=1 PYTHONDONTWRITEBYTECODE=1
RUN python lab/run.py all && python -m unittest discover -s lab
USER 10001
EXPOSE 8000
CMD ["python","-m","uvicorn","api:app","--app-dir","lab","--host","0.0.0.0","--port","8000"]
