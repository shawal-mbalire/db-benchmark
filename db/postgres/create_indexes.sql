-- Create index on commonly queried fields
CREATE INDEX IF NOT EXISTS idx_users_age_city ON users(age, city);

-- Create index on email for unique lookups
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- Create GIN index on JSONB for faster JSON queries
CREATE INDEX IF NOT EXISTS idx_users_metadata_gin ON users USING gin(metadata);

-- Analyze tables for query optimization
ANALYZE users;
ANALYZE embeddings;
