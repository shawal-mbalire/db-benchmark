# 🏆 Database Benchmark 2026

A comprehensive benchmarking suite for the **Top 5 Databases of 2026**: PostgreSQL, MySQL, MongoDB, Redis, and DuckDB.

**🐍 Pure Python implementation using raw SQL/queries - NO ORMs!**

## 🎯 What This Benchmarks

This repository tests real-world database operations that matter in 2026:

1. **Bulk Insert** - Insert 100,000 user records
2. **Complex Query** - Filter + Sort on non-indexed fields  
3. **JSON Query** - Search nested JSON structures
4. **Vector Search** - AI-ready vector similarity (PostgreSQL pgvector vs Redis)

## 🗂️ The "Top 5" Databases

| Database | Category | 2026 Killer Feature |
|----------|----------|---------------------|
| **PostgreSQL** | Relational / Multi-model | pgvector & Extensions |
| **MySQL** | Relational | Massive Read Throughput |
| **MongoDB** | Document (NoSQL) | Developer Velocity & Native Sharding |
| **Redis** | Key-Value / In-Memory | Sub-millisecond Latency & Vector Caching |
| **DuckDB** | Analytical (OLAP) | Fastest In-Process Analytics |

### Why These Five?

**PostgreSQL** is the Swiss Army knife of databases—you can make it do almost anything. With the `pgvector` extension, it's become the default choice for AI applications storing vector embeddings, and its JSONB implementation is often faster than MongoDB for complex queries. Every connection spawns a process, so you'll need connection pooling (like PgBouncer) at scale, but the trade-off is worth it for the extensibility and reliability you get.

**MySQL** is the reliable speedster that powers the world's largest websites (Meta, Airbnb) because it's incredibly optimized for high-concurrency simple reads. Its primary-replica replication setups are rock-solid and battle-tested at massive scale. While it historically lagged in advanced features, modern MySQL now has JSON support—though it's not as robust as PostgreSQL's ecosystem—but when you need raw read throughput for web applications, MySQL is unbeatable.

**MongoDB** is perfect for "data that changes"—if you're building features where the data structure evolves weekly, Mongo saves you from migration hell. Its schema-less design gives you incredible developer velocity, and native sharding means horizontal scaling is built-in. The quirk is that joining data is painful; if your documents reference each other heavily, your performance will tank compared to a SQL JOIN, so it's best for self-contained documents.

**Redis** lives entirely in RAM, making it 10-100x faster than disk-based databases—when you need sub-millisecond latency for caching, session storage, or real-time leaderboards, nothing else comes close. In 2026, it's also used as a "vector cache" to speed up AI responses by storing frequently accessed embeddings. The trade-off is that persistence is tricky; if the server crashes, you can lose data unless your RDB/AOF settings are perfectly tuned.

**DuckDB** uses columnar storage, which means while PostgreSQL reads data row-by-row (great for finding one user), DuckDB reads column-by-column (great for calculating "average revenue of 1 million users"). It's an in-process database like SQLite, so it's not meant for multiple users writing simultaneously—instead, it's designed for one application analyzing massive CSV or Parquet files with blazing speed. Perfect for analytics, terrible for OLTP.

## 🚀 Quick Start

### Prerequisites

- Docker & Docker Compose
- Python 3.11+ 
- [uv](https://github.com/astral-sh/uv) - Ultra-fast Python package installer

### Basic Benchmark

```bash
# Install uv (if not already installed)
curl -LsSf https://astral.sh/uv/install.sh | sh

# Clone or navigate to the repository
cd db-benchmark

# Install dependencies with uv
uv sync

# Start all databases
docker-compose up -d

# Wait for databases to be ready
uv run scripts/wait_for_dbs.py

# Run basic benchmarks
uv run scripts/benchmark.py
```

### Enterprise Benchmark

For production-grade testing with statistical analysis, resource monitoring, and comprehensive reporting:

```bash
# Run enterprise benchmark suite
uv run scripts/benchmark_enterprise.py

# Results saved to:
# - results/benchmark_YYYY-MM-DD_HH-MM-SS.md (Markdown report)
# - results/benchmark_YYYY-MM-DD_HH-MM-SS.json (JSON data)
# - logs/benchmark_YYYY-MM-DD_HH-MM-SS.log (Detailed logs)
```

### Configuration

Edit `config.toml` to customize:
- Record count and batch size
- Number of iterations and warmup runs
- Enable/disable specific databases
- Connection pool settings
- Report formats

### Teardown

```bash
# Stop and remove all containers + volumes
docker-compose down -v

# Clean up DuckDB files
rm -f *.duckdb *.duckdb.wal
```

## 📊 Sample Output

### Basic Benchmark
```
🚀 Database Benchmark Suite - Top 5 of 2026

📝 Testing 100,000 records across 5 databases...

📊 Benchmarking PostgreSQL...
  ✓ Bulk Insert (100k): 4523.45ms
  ✓ Complex Query (filter + sort): 234.12ms
  ✓ JSON Query (nested key): 189.67ms
  ✓ Vector Search (1536-dim): 456.23ms
```

### Enterprise Benchmark
```
============================================================
🚀 Enterprise Database Benchmark Suite
============================================================

📝 Testing 100,000 records across 5 databases
🔄 3 iterations with 2 warmup runs

- **Enterprise Ready**: Statistical analysis, resource monitoring, connection pooling

## 🎯 Enterprise Features

### Statistical Analysis
- Multiple iterations with warmup runs
- Mean, median, standard deviation
- P95/P99 latency percentiles
- Variance and outlier detection

### Resource Monitoring
- CPU usage per operation
- Memory consumption tracking
- Detailed performance profiling

### Comprehensive Reporting
- Markdown reports for documentation
- JSON output for programmatic analysis
- Detailed logs for debugging
- CSV export for spreadsheet analysis

### Production-Ready Testing
- Connection pooling benchmarks
- Transaction performance tests
- Concurrent operation simulation
- Index optimization comparison
- Aggregation and join performance

### CI/CD Integration
- GitHub Actions workflow included
- Automated weekly benchmarks
- PR comment integration
- Artifact storage
📊 Benchmarking PostgreSQL...
Warmup run 1/2
Warmup run 2/2
  ✓ Bulk Insert (100k): 4523.45ms
  ✓ Complex Query: 234.12ms (±12.3ms)
  ✓ JSON Query: 189.67ms (±8.7ms)
  ✓ Aggregation Query: 156.23ms (±5.4ms)
  ✓ Transaction Test: 89.45ms (±3.2ms)
  ✓ Vector Search: 456.23ms (±18.9ms)

📄 Markdown report: results/benchmark_2026-01-19_15-30-45.md
📊 JSON report: results/benchmark_2026-01-19_15-30-45.json
📋 Logs: logs/benchmark_2026-01-19_15-30-45.log
```

Reports include statistical analysis (mean, median, std dev, P95, P99) and resource usage metrics.

## 🐍 Why Python + Raw SQL?

- **No ORM Overhead**: Direct database interaction for true performance metrics
- **SQL Files**: All queries in `db/*/` directories for transparency and maintainability
- **uv**: Lightning-fast dependency management (10-100x faster than pip)
- **Pure Python**: Easy to read, modify, and extend

## 🏗️ Project Structure

```
db-benchmark/
├── docker-compose.yml          # Multi-database setup
├── pyproject.toml              # Python dependencies (uv)
├── db/
│   ├── postgres/
│   │   ├── init.sql           # Schema + pgvector setup
│   │   ├── bulk_insert.sql    # Bulk insert template
│   │   ├── complex_query.sql  # Filter + sort query
│   │   ├── json_query.sql     # JSONB nested search
│   │   ├── vector_insert.sql  # Vector embedding insert
│   │   └── vector_search.sql  # Cosine similarity search
│   ├── mysql/
│   │   ├── init.sql           # Schema setup
│   │   ├── bulk_insert.sql    # Bulk insert template
│   │   ├── complex_query.sql  # Filter + sort query
│   │   └── json_query.sql     # JSON_EXTRACT search
│   ├── mongodb/
│   │   └── init.js            # Indexes & validation
│   └── redis/
│       └── redis.conf         # Redis configuration
├── scripts/
│   ├── benchmark.py           # Main benchmark suite
│   └── wait_for_dbs.py        # Health check utility
└── results/
    └── benchmark-*.md         # Generated reports
```

## 🔬 Benchmark Details

### 1. PostgreSQL (The Extensible King)

- **Extensions:** pgvector for AI embeddings
- **Strengths:** JSONB faster than MongoDB for complex queries
- **Quirk:** Heavy (requires connection pooling at scale)

### 2. MySQL (The Reliable Speedster)

- **Strengths:** Optimized for high-concurrency reads
- **Use Case:** Powers Meta, Airbnb (primary-replica setups)
- **Quirk:** Less robust JSON support than Postgres

### 3. MongoDB (The Schema-less Specialist)

- **Strengths:** Perfect for evolving data structures
- **Use Case:** Rapid prototyping, flexible schemas
- **Quirk:** Joining is painful vs SQL JOIN

### 4. Redis (The Performance Tier)

- **Strengths:** 10-100x faster (in-memory), Vector caching
- **Use Case:** Session storage, real-time leaderboards
- **Quirk:** Persistence is tricky (RDB/AOF tuning required)

### 5. DuckDB (The Analytics Star)

### Benchmark Metrics

| Metric | Description | Lower is Better |
|--------|-------------|----------------|
| **Bulk Insert** | Write throughput for 100k records | ✅ |
| **Complex Query** | Filter + sort on non-indexed fields | ✅ |
| **JSON Query** | Nested document search performance | ✅ |
| **Aggregation** | GROUP BY and analytical queries | ✅ |
| **Transaction** | ACID compliance overhead | ✅ |
| **Vector Search** | AI/ML embedding similarity (1536-dim) | ✅ |
| **Join Query** | Multi-table relationship performance | ✅ |

### Statistical Measures

- **Mean**: Average performance across all runs
- **Median**: Middle value (less affected by outliers)
- **Std Dev**: Consistency of performance
- **P95/P99**: Tail latency (enterprise SLA critical)
- **Min/Max**: Best and worst case scenarios

### Enterprise Decision Matrix

Choose based on your workload:

- **High read volume** → MySQL
- **Complex queries + AI** → PostgreSQL
- **Schema flexibility** → MongoDB
- **Sub-ms latency** → Redis
- **Analytics/BI** → DuckDB
```

### Add Custom Queries

1. Create SQL file in `db/postgres/my_query.sql`:
```sql
SELECT COUNT(*) FROM users WHERE age > 50;
```

2. Add test in `scripts/benchmark.py`:
```python
def custom_query():
    sql = load_sql("postgres", "my_query.sql")
    cur.execute(sql)
    cur.fetchall()

results["postgres"]["customTest"] = measure("My Custom Test", custom_query)
### Add Custom Queries

Add new test cases in the `benchmark*` functions:

```javascript
results.postgres.customTest = await measure('My Custom Test', async () => {
  await client.query('SELECT ...');
});
```

## 📈 Interpreting Results

- **Bulk Insert:** Lower is better (measures write throughput)
- **Complex Query:** Shows performance on unoptimized queries
- **JSON Query:** Tests document/nested data handling
- **Vector Search:** AI/ML workload readiness (1536-dim embeddings)

## 🤝 Contributing

Pull requests welcome! Areas for improvement:

- [ ] Add Parquet export for DuckDB analytics
- [ ] Redis RediSearch module for vector similarity
- [ ] PostgreSQL connection pooling benchmarks
- [ ] Concurrent write/read tests
- [ ] Memory usage profiling
- [ ] Add SQLite for embedded DB comparison

## 📚 Learning Resources

- [PostgreSQL pgvector](https://github.com/pgvector/pgvector) - Vector similarity search
- [uv Documentation](https://github.com/astral-sh/uv) - Fast Python package manager
- [DuckDB Python API](https://duckdb.org/docs/api/python/overview) - Analytics database
- [Redis Stack](https://redis.io/docs/stack/) - Extended Redis modules

## 📝 License

MIT

---

**Built with ❤️ for understanding database trade-offs in 2026**
