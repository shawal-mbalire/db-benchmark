-- JSON query: Search nested key in JSONB
SELECT * FROM users 
WHERE metadata->'preferences'->>'theme' = 'dark' 
LIMIT 1000;
