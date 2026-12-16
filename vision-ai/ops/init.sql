\getenv reader_password LAB_READ
CREATE ROLE dashboard LOGIN PASSWORD :'reader_password';
CREATE TABLE inspection (
  event_id text PRIMARY KEY,
  run_id text NOT NULL,
  cycle text NOT NULL,
  camera text NOT NULL,
  expected integer NOT NULL CHECK (expected > 0),
  observed integer NOT NULL CHECK (observed BETWEEN 0 AND expected),
  actual boolean NOT NULL,
  first_ms integer,
  deadline integer NOT NULL,
  ingested_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (run_id,cycle)
);
CREATE INDEX by_run ON inspection (run_id, camera);
CREATE VIEW by_camera AS
SELECT run_id,camera, count(*) AS cycles,
  sum(expected-observed) AS missing,
  count(*) FILTER (WHERE actual) AS positives,
  count(*) FILTER (WHERE actual AND first_ms BETWEEN 500 AND deadline) AS timely,
  count(*) FILTER (WHERE first_ms IS NOT NULL AND (NOT actual OR first_ms<500)) AS false_alerts
FROM inspection GROUP BY run_id,camera;
GRANT USAGE ON SCHEMA public TO dashboard;
GRANT SELECT ON by_camera TO dashboard;
