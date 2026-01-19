-- Aggregation query: Analytics-style query
SELECT 
    city,
    COUNT(*) as user_count,
    AVG(age) as avg_age,
    MIN(age) as min_age,
    MAX(age) as max_age
FROM users
GROUP BY city
ORDER BY user_count DESC;
