#!/usr/bin/env python3
"""
Database Benchmark Suite - Top 5 Databases of 2026
Tests: PostgreSQL, MySQL, MongoDB, Redis, DuckDB
Using raw SQL/queries - NO ORMs
"""

import json
import time
from pathlib import Path
from datetime import datetime
from typing import Dict, Any, List

import psycopg2
import pymysql
from pymongo import MongoClient
import redis
import duckdb

# Configuration
RECORD_COUNT = 100_000
VECTOR_DIM = 1536
BATCH_SIZE = 1000

# Project paths
PROJECT_ROOT = Path(__file__).parent.parent
SQL_DIR = PROJECT_ROOT / "db"
RESULTS_DIR = PROJECT_ROOT / "results"

# Benchmark results storage
results: Dict[str, Dict[str, Any]] = {
    "postgres": {},
    "mysql": {},
    "mongodb": {},
    "redis": {},
    "duckdb": {},
}


def generate_user(user_id: int) -> Dict[str, Any]:
    """Generate sample user data"""
    return {
        "id": user_id,
        "name": f"User {user_id}",
        "email": f"user{user_id}@example.com",
        "age": 20 + (user_id % 60),
        "city": ["New York", "London", "Tokyo", "Paris", "Berlin"][user_id % 5],
        "metadata": {
            "preferences": {
                "theme": "dark" if user_id % 2 == 0 else "light",
                "notifications": user_id % 3 == 0,
            },
            "score": user_id % 1000,
            "tags": [f"tag{user_id % 10}", f"category{user_id % 5}"],
        },
    }


def generate_vector(dim: int) -> List[float]:
    """Generate random vector"""
    import random
    return [random.random() for _ in range(dim)]


def measure(name: str, func):
    """Measure execution time"""
    start = time.perf_counter()
    result = func()
    duration = (time.perf_counter() - start) * 1000  # Convert to ms
    print(f"  ✓ {name}: {duration:.2f}ms")
    return duration


def load_sql(db_name: str, filename: str) -> str:
    """Load SQL file"""
    sql_path = SQL_DIR / db_name / filename
    return sql_path.read_text()


# ==================== PostgreSQL ====================
def benchmark_postgres():
    print("\n📊 Benchmarking PostgreSQL...")
    
    conn = psycopg2.connect(
        host="localhost",
        port=5432,
        user="bench",
        password="benchpass",
        database="benchmark"
    )
    
    try:
        cur = conn.cursor()
        
        # Clean up
        cur.execute("TRUNCATE users, embeddings RESTART IDENTITY CASCADE")
        conn.commit()
        
        # 1. Bulk Insert using raw SQL
        def bulk_insert():
            for i in range(0, RECORD_COUNT, BATCH_SIZE):
                values = []
                for j in range(BATCH_SIZE):
                    if i + j >= RECORD_COUNT:
                        break
                    user = generate_user(i + j + 1)
                    values.append(
                        cur.mogrify(
                            "(%s, %s, %s, %s, %s)",
                            (user["name"], user["email"], user["age"], 
                             user["city"], json.dumps(user["metadata"]))
                        ).decode('utf-8')
                    )
                
                sql = f"INSERT INTO users (name, email, age, city, metadata) VALUES {', '.join(values)}"
                cur.execute(sql)
            conn.commit()
        
        results["postgres"]["bulkInsert"] = measure("Bulk Insert (100k)", bulk_insert)
        
        # 2. Complex Query
        def complex_query():
            sql = load_sql("postgres", "complex_query.sql")
            cur.execute(sql)
            cur.fetchall()
        
        results["postgres"]["complexQuery"] = measure("Complex Query (filter + sort)", complex_query)
        
        # 3. JSON Query
        def json_query():
            sql = load_sql("postgres", "json_query.sql")
            cur.execute(sql)
            cur.fetchall()
        
        results["postgres"]["jsonQuery"] = measure("JSON Query (nested key)", json_query)
        
        # 4. Vector Search
        def vector_search():
            # Insert vectors
            for i in range(1, 1001):
                vector = generate_vector(VECTOR_DIM)
                cur.execute(
                    "INSERT INTO embeddings (user_id, vector) VALUES (%s, %s)",
                    (i, str(vector))
                )
            conn.commit()
            
            # Search
            query_vector = generate_vector(VECTOR_DIM)
            sql = load_sql("postgres", "vector_search.sql")
            cur.execute(sql, (str(query_vector),))
            cur.fetchall()
        
        results["postgres"]["vectorSearch"] = measure("Vector Search (1536-dim)", vector_search)
        
    finally:
        cur.close()
        conn.close()


# ==================== MySQL ====================
def benchmark_mysql():
    print("\n📊 Benchmarking MySQL...")
    
    conn = pymysql.connect(
        host="localhost",
        port=3306,
        user="bench",
        password="benchpass",
        database="benchmark"
    )
    
    try:
        cur = conn.cursor()
        
        # Clean up
        cur.execute("TRUNCATE users")
        conn.commit()
        
        # 1. Bulk Insert
        def bulk_insert():
            for i in range(0, RECORD_COUNT, BATCH_SIZE):
                values = []
                for j in range(BATCH_SIZE):
                    if i + j >= RECORD_COUNT:
                        break
                    user = generate_user(i + j + 1)
                    values.append((
                        user["name"], user["email"], user["age"],
                        user["city"], json.dumps(user["metadata"])
                    ))
                
                placeholders = ", ".join(["(%s, %s, %s, %s, %s)"] * len(values))
                flat_values = [item for sublist in values for item in sublist]
                
                sql = f"INSERT INTO users (name, email, age, city, metadata) VALUES {placeholders}"
                cur.execute(sql, flat_values)
            conn.commit()
        
        results["mysql"]["bulkInsert"] = measure("Bulk Insert (100k)", bulk_insert)
        
        # 2. Complex Query
        def complex_query():
            sql = load_sql("mysql", "complex_query.sql")
            cur.execute(sql)
            cur.fetchall()
        
        results["mysql"]["complexQuery"] = measure("Complex Query (filter + sort)", complex_query)
        
        # 3. JSON Query
        def json_query():
            sql = load_sql("mysql", "json_query.sql")
            cur.execute(sql)
            cur.fetchall()
        
        results["mysql"]["jsonQuery"] = measure("JSON Query (nested key)", json_query)
        
        results["mysql"]["vectorSearch"] = "N/A (No native support)"
        
    finally:
        cur.close()
        conn.close()


# ==================== MongoDB ====================
def benchmark_mongodb():
    print("\n📊 Benchmarking MongoDB...")
    
    client = MongoClient("mongodb://bench:benchpass@localhost:27017")
    
    try:
        db = client["benchmark"]
        collection = db["users"]
        
        # Clean up
        collection.delete_many({})
        
        # 1. Bulk Insert
        def bulk_insert():
            for i in range(0, RECORD_COUNT, BATCH_SIZE):
                users = []
                for j in range(BATCH_SIZE):
                    if i + j >= RECORD_COUNT:
                        break
                    users.append(generate_user(i + j + 1))
                collection.insert_many(users, ordered=False)
        
        results["mongodb"]["bulkInsert"] = measure("Bulk Insert (100k)", bulk_insert)
        
        # 2. Complex Query
        def complex_query():
            list(collection.find(
                {"age": {"$gt": 30}, "city": "Tokyo"}
            ).sort("age", -1).limit(1000))
        
        results["mongodb"]["complexQuery"] = measure("Complex Query (filter + sort)", complex_query)
        
        # 3. JSON Query
        def json_query():
            list(collection.find(
                {"metadata.preferences.theme": "dark"}
            ).limit(1000))
        
        results["mongodb"]["jsonQuery"] = measure("JSON Query (nested key)", json_query)
        
        results["mongodb"]["vectorSearch"] = "N/A (Requires Atlas)"
        
    finally:
        client.close()


# ==================== Redis ====================
def benchmark_redis():
    print("\n📊 Benchmarking Redis...")
    
    client = redis.Redis(host="localhost", port=6379, decode_responses=True)
    
    try:
        # Clean up
        client.flushdb()
        
        # 1. Bulk Insert
        def bulk_insert():
            pipe = client.pipeline()
            for i in range(RECORD_COUNT):
                user = generate_user(i + 1)
                pipe.hset(f"user:{user['id']}", mapping={
                    "name": user["name"],
                    "email": user["email"],
                    "age": str(user["age"]),
                    "city": user["city"],
                    "metadata": json.dumps(user["metadata"]),
                })
                
                # Execute in batches
                if i % 1000 == 999:
                    pipe.execute()
            
            pipe.execute()
        
        results["redis"]["bulkInsert"] = measure("Bulk Insert (100k)", bulk_insert)
        
        # 2. Complex Query (simulated with scan)
        def complex_query():
            matches = []
            for key in client.scan_iter(match="user:*", count=100):
                user = client.hgetall(key)
                if int(user.get("age", 0)) > 30 and user.get("city") == "Tokyo":
                    matches.append(user)
                    if len(matches) >= 1000:
                        break
        
        results["redis"]["complexQuery"] = measure("Complex Query (scan + filter)", complex_query)
        
        # 3. JSON Query
        def json_query():
            matches = []
            for key in client.scan_iter(match="user:*", count=100):
                metadata_str = client.hget(key, "metadata")
                if metadata_str:
                    metadata = json.loads(metadata_str)
                    if metadata.get("preferences", {}).get("theme") == "dark":
                        matches.append(key)
                        if len(matches) >= 1000:
                            break
        
        results["redis"]["jsonQuery"] = measure("JSON Query (hash scan)", json_query)
        
        # 4. Vector Cache
        def vector_cache():
            # Store vectors
            pipe = client.pipeline()
            for i in range(1, 1001):
                vector = generate_vector(VECTOR_DIM)
                pipe.set(f"vector:{i}", json.dumps(vector))
            pipe.execute()
            
            # Retrieve
            query_vector = generate_vector(VECTOR_DIM)
            client.set("query:vector", json.dumps(query_vector))
            client.get("query:vector")
        
        results["redis"]["vectorSearch"] = measure("Vector Cache (simple storage)", vector_cache)
        
    finally:
        pass


# ==================== DuckDB ====================
def benchmark_duckdb():
    print("\n📊 Benchmarking DuckDB...")
    
    conn = duckdb.connect("benchmark.duckdb")
    
    try:
        # Create table from SQL file
        init_sql = load_sql("duckdb", "init.sql")
        conn.execute(init_sql)
        
        # Clean up
        conn.execute("DELETE FROM users")
        
        # 1. Bulk Insert
        def bulk_insert():
            conn.execute("BEGIN TRANSACTION")
            for i in range(RECORD_COUNT):
                user = generate_user(i + 1)
                conn.execute(
                    "INSERT INTO users VALUES (?, ?, ?, ?, ?, ?)",
                    (user["id"], user["name"], user["email"], user["age"],
                     user["city"], json.dumps(user["metadata"]))
                )
            conn.execute("COMMIT")
        
        results["duckdb"]["bulkInsert"] = measure("Bulk Insert (100k)", bulk_insert)
        
        # 2. Complex Query
        def complex_query():
            sql = load_sql("duckdb", "complex_query.sql")
            conn.execute(sql).fetchall()
        
        results["duckdb"]["complexQuery"] = measure("Complex Query (filter + sort)", complex_query)
        
        # 3. JSON Query
        def json_query():
            sql = load_sql("duckdb", "json_query.sql")
            conn.execute(sql).fetchall()
        
        results["duckdb"]["jsonQuery"] = measure("JSON Query (string search)", json_query)
        
        results["duckdb"]["vectorSearch"] = "N/A (Optimized for analytics)"
        
    finally:
        conn.close()


# ==================== Generate Report ====================
def generate_markdown_table() -> str:
    """Generate markdown report"""
    
    def format_time(val):
        if isinstance(val, (int, float)):
            return f"{val:.2f} ms"
        return val
    
    table = f"""# Database Benchmark Results
**Date:** {datetime.now().isoformat()}  
**Records:** {RECORD_COUNT:,}  
**Vector Dimensions:** {VECTOR_DIM}

## Performance Comparison

| Database | Bulk Insert | Complex Query | JSON Query | Vector Search |
|----------|------------|---------------|------------|---------------|
"""
    
    db_names = {
        "postgres": "PostgreSQL",
        "mysql": "MySQL",
        "mongodb": "MongoDB",
        "redis": "Redis",
        "duckdb": "DuckDB",
    }
    
    for db, name in db_names.items():
        r = results[db]
        table += f"| **{name}** | {format_time(r.get('bulkInsert', 'N/A'))} | "
        table += f"{format_time(r.get('complexQuery', 'N/A'))} | "
        table += f"{format_time(r.get('jsonQuery', 'N/A'))} | "
        table += f"{format_time(r.get('vectorSearch', 'N/A'))} |\n"
    
    def get_fastest(metric):
        times = [(db, results[db].get(metric)) for db in db_names.keys()]
        times = [(db, t) for db, t in times if isinstance(t, (int, float))]
        if not times:
            return "N/A"
        fastest = min(times, key=lambda x: x[1])
        return db_names[fastest[0]]
    
    table += f"""
## Key Insights

### 🏆 Winners by Category

- **Fastest Bulk Insert:** {get_fastest('bulkInsert')}
- **Fastest Complex Query:** {get_fastest('complexQuery')}
- **Fastest JSON Query:** {get_fastest('jsonQuery')}
- **Best Vector Support:** PostgreSQL (pgvector) & Redis (with RediSearch)

### 💡 Observations

1. **PostgreSQL**: The Swiss Army knife - excels at extensibility with pgvector for AI workloads
2. **MySQL**: Solid all-around performance, especially for read-heavy workloads
3. **MongoDB**: Developer-friendly for schema-less data, though joining is costly
4. **Redis**: Sub-millisecond latency for caching, but not ideal for complex queries
5. **DuckDB**: Columnar storage shines for analytics, not concurrent writes

### 🐍 Implementation Notes

- **Pure Python**: No ORMs - using raw SQL/queries for maximum performance
- **Package Manager**: uv (ultra-fast Python package installer)
- **SQL Files**: All queries stored in `db/*/` directories for maintainability

---

*Generated by db-benchmark-2026 (Python + uv)*
"""
    
    return table


# ==================== Main ====================
def main():
    print("🚀 Database Benchmark Suite - Top 5 of 2026\n")
    print(f"📝 Testing {RECORD_COUNT:,} records across 5 databases...\n")
    
    try:
        benchmark_postgres()
        benchmark_mysql()
        benchmark_mongodb()
        benchmark_redis()
        benchmark_duckdb()
        
        print("\n✨ Benchmark complete!\n")
        
        # Generate report
        report = generate_markdown_table()
        print(report)
        
        # Save to file
        RESULTS_DIR.mkdir(exist_ok=True)
        timestamp = datetime.now().isoformat().replace(":", "-").split(".")[0]
        filename = RESULTS_DIR / f"benchmark-{timestamp}.md"
        filename.write_text(report)
        
        print(f"\n📄 Results saved to: {filename}")
        
    except Exception as err:
        print(f"\n❌ Benchmark failed: {err}")
        import traceback
        traceback.print_exc()
        exit(1)


if __name__ == "__main__":
    main()
