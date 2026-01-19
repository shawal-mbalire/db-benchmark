-- DuckDB table creation
-- DuckDB runs in-process (no Docker container needed)

CREATE TABLE IF NOT EXISTS users (
    id INTEGER,
    name VARCHAR,
    email VARCHAR,
    age INTEGER,
    city VARCHAR,
    metadata VARCHAR
);
