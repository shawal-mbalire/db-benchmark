-- Complex query: Filter and sort on non-indexed field
SELECT * FROM users 
WHERE age > 30 AND city = 'Tokyo' 
ORDER BY age DESC 
LIMIT 1000;
