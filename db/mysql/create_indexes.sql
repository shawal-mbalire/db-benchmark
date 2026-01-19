-- Create index on commonly queried fields
CREATE INDEX idx_users_age_city ON users(age, city);

-- Create index on email for unique lookups
CREATE INDEX idx_users_email ON users(email);

-- Analyze tables for query optimization
ANALYZE TABLE users;
