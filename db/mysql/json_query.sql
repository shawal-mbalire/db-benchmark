-- JSON query: Search nested key in JSON
SELECT * FROM users 
WHERE JSON_EXTRACT(metadata, '$.preferences.theme') = 'dark' 
LIMIT 1000;
