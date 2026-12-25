-- vision-ai 디렉터리에서 clickhouse local --queries-file ops/analytics.sql
SELECT camera, split, count() AS expected,
       count(score) AS observed, countIf(isNull(score)) AS missing
FROM file('work/predictions.jsonl', JSONEachRow,
          'camera String, split String, score Nullable(Float64)')
GROUP BY camera, split
ORDER BY camera, split
SETTINGS input_format_skip_unknown_fields = 1;
