-- JSON query: Search nested key in JSON string
-- DuckDB can parse JSON, but for simplicity using LIKE on metadata string
SELECT * FROM users 
WHERE metadata LIKE '%"theme":"dark"%' 
LIMIT 1000;
