# Contributing to Database Benchmark 2026

Thank you for your interest in contributing to this enterprise-grade database benchmarking project!

## Development Setup

1. **Fork and clone the repository**
   ```bash
   git clone https://github.com/yourusername/db-benchmark.git
   cd db-benchmark
   ```

2. **Install dependencies**
   ```bash
   curl -LsSf https://astral.sh/uv/install.sh | sh
   uv sync
   ```

3. **Start databases**
   ```bash
   docker-compose up -d
   uv run scripts/wait_for_dbs.py
   ```

## Code Standards

- **Type hints**: Use Python type hints for all functions
- **Documentation**: Add docstrings to all public functions
- **SQL files**: Keep all queries in separate .sql files
- **Error handling**: Implement comprehensive error handling
- **Logging**: Use the BenchmarkLogger for all output

## Adding a New Database

1. Add Docker service to `docker-compose.yml`
2. Create initialization SQL in `db/newdb/init.sql`
3. Add benchmark function in `scripts/benchmark_enterprise.py`
4. Update configuration in `config.toml`
5. Add tests and documentation

## Adding New Benchmarks

1. Create SQL file in appropriate `db/*/` directory
2. Add benchmark function following existing patterns
3. Include warmup runs and multiple iterations
4. Document the benchmark purpose and methodology

## Testing

```bash
# Run full benchmark suite
uv run scripts/benchmark_enterprise.py

# Run with custom config
RECORD_COUNT=10000 uv run scripts/benchmark_enterprise.py
```

## Pull Request Process

1. Update documentation for any new features
2. Add SQL files for new queries
3. Ensure CI pipeline passes
4. Update README.md if needed
5. Request review from maintainers

## Questions?

Open an issue for:
- Bug reports
- Feature requests
- Performance questions
- Documentation improvements
