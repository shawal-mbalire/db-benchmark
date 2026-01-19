-- Join query: Simulate joining users with their embeddings
SELECT 
    u.id,
    u.name,
    u.email,
    e.vector
FROM users u
INNER JOIN embeddings e ON u.id = e.user_id
WHERE u.age > 30
LIMIT 1000;
