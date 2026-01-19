-- Vector similarity search using cosine distance
SELECT user_id, vector <=> %s as distance 
FROM embeddings 
ORDER BY distance 
LIMIT 10;
