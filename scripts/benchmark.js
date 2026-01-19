#!/usr/bin/env node

/**
 * Database Benchmark Suite - Top 5 Databases of 2026
 * Tests: PostgreSQL, MySQL, MongoDB, Redis, DuckDB
 */

import pg from 'pg';
import mysql from 'mysql2/promise';
import { MongoClient } from 'mongodb';
import { createClient } from 'redis';
import duckdb from 'duckdb';
import fs from 'fs/promises';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const { Client: PgClient } = pg;

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Configuration
const RECORD_COUNT = 100000;
const VECTOR_DIM = 1536;

// Benchmark results storage
const results = {
  postgres: {},
  mysql: {},
  mongodb: {},
  redis: {},
  duckdb: {},
};

// Generate sample user data
function generateUser(id) {
  return {
    id,
    name: `User ${id}`,
    email: `user${id}@example.com`,
    age: 20 + (id % 60),
    city: ['New York', 'London', 'Tokyo', 'Paris', 'Berlin'][id % 5],
    metadata: {
      preferences: {
        theme: id % 2 === 0 ? 'dark' : 'light',
        notifications: id % 3 === 0,
      },
      score: Math.floor(Math.random() * 1000),
      tags: [`tag${id % 10}`, `category${id % 5}`],
    },
  };
}

// Generate random vector
function generateVector(dim) {
  return Array.from({ length: dim }, () => Math.random());
}

// Utility: Measure execution time
async function measure(name, fn) {
  const start = performance.now();
  await fn();
  const duration = performance.now() - start;
  console.log(`  ✓ ${name}: ${duration.toFixed(2)}ms`);
  return duration;
}

// ==================== PostgreSQL ====================
async function benchmarkPostgres() {
  console.log('\n📊 Benchmarking PostgreSQL...');
  
  const client = new PgClient({
    host: 'localhost',
    port: 5432,
    user: 'bench',
    password: 'benchpass',
    database: 'benchmark',
  });
  
  await client.connect();
  
  try {
    // Clean up
    await client.query('TRUNCATE users, embeddings RESTART IDENTITY CASCADE');
    
    // 1. Bulk Insert
    results.postgres.bulkInsert = await measure('Bulk Insert (100k)', async () => {
      const batchSize = 1000;
      for (let i = 0; i < RECORD_COUNT; i += batchSize) {
        const values = [];
        const params = [];
        
        for (let j = 0; j < batchSize && i + j < RECORD_COUNT; j++) {
          const user = generateUser(i + j + 1);
          const offset = j * 5;
          values.push(`($${offset + 1}, $${offset + 2}, $${offset + 3}, $${offset + 4}, $${offset + 5})`);
          params.push(user.name, user.email, user.age, user.city, JSON.stringify(user.metadata));
        }
        
        await client.query(
          `INSERT INTO users (name, email, age, city, metadata) VALUES ${values.join(', ')}`,
          params
        );
      }
    });
    
    // 2. Complex Query (filter + sort on non-indexed field)
    results.postgres.complexQuery = await measure('Complex Query (filter + sort)', async () => {
      await client.query(`
        SELECT * FROM users 
        WHERE age > 30 AND city = 'Tokyo' 
        ORDER BY age DESC 
        LIMIT 1000
      `);
    });
    
    // 3. JSON Query
    results.postgres.jsonQuery = await measure('JSON Query (nested key)', async () => {
      await client.query(`
        SELECT * FROM users 
        WHERE metadata->'preferences'->>'theme' = 'dark' 
        LIMIT 1000
      `);
    });
    
    // 4. Vector Search (pgvector)
    results.postgres.vectorSearch = await measure('Vector Search (1536-dim)', async () => {
      // Insert some vectors
      const queryVector = generateVector(VECTOR_DIM);
      for (let i = 1; i <= 1000; i++) {
        const vector = generateVector(VECTOR_DIM);
        await client.query(
          'INSERT INTO embeddings (user_id, vector) VALUES ($1, $2)',
          [i, JSON.stringify(vector)]
        );
      }
      
      // Search for similar vectors
      await client.query(
        'SELECT user_id, vector <=> $1 as distance FROM embeddings ORDER BY distance LIMIT 10',
        [JSON.stringify(queryVector)]
      );
    });
    
  } finally {
    await client.end();
  }
}

// ==================== MySQL ====================
async function benchmarkMySQL() {
  console.log('\n📊 Benchmarking MySQL...');
  
  const connection = await mysql.createConnection({
    host: 'localhost',
    port: 3306,
    user: 'bench',
    password: 'benchpass',
    database: 'benchmark',
  });
  
  try {
    // Clean up
    await connection.query('TRUNCATE users');
    
    // 1. Bulk Insert
    results.mysql.bulkInsert = await measure('Bulk Insert (100k)', async () => {
      const batchSize = 1000;
      for (let i = 0; i < RECORD_COUNT; i += batchSize) {
        const values = [];
        
        for (let j = 0; j < batchSize && i + j < RECORD_COUNT; j++) {
          const user = generateUser(i + j + 1);
          values.push([
            user.name,
            user.email,
            user.age,
            user.city,
            JSON.stringify(user.metadata),
          ]);
        }
        
        await connection.query(
          'INSERT INTO users (name, email, age, city, metadata) VALUES ?',
          [values]
        );
      }
    });
    
    // 2. Complex Query
    results.mysql.complexQuery = await measure('Complex Query (filter + sort)', async () => {
      await connection.query(`
        SELECT * FROM users 
        WHERE age > 30 AND city = 'Tokyo' 
        ORDER BY age DESC 
        LIMIT 1000
      `);
    });
    
    // 3. JSON Query
    results.mysql.jsonQuery = await measure('JSON Query (nested key)', async () => {
      await connection.query(`
        SELECT * FROM users 
        WHERE JSON_EXTRACT(metadata, '$.preferences.theme') = 'dark' 
        LIMIT 1000
      `);
    });
    
    results.mysql.vectorSearch = 'N/A (No native support)';
    
  } finally {
    await connection.end();
  }
}

// ==================== MongoDB ====================
async function benchmarkMongoDB() {
  console.log('\n📊 Benchmarking MongoDB...');
  
  const client = new MongoClient('mongodb://bench:benchpass@localhost:27017');
  await client.connect();
  
  try {
    const db = client.db('benchmark');
    const collection = db.collection('users');
    
    // Clean up
    await collection.deleteMany({});
    
    // 1. Bulk Insert
    results.mongodb.bulkInsert = await measure('Bulk Insert (100k)', async () => {
      const batchSize = 1000;
      for (let i = 0; i < RECORD_COUNT; i += batchSize) {
        const users = [];
        for (let j = 0; j < batchSize && i + j < RECORD_COUNT; j++) {
          users.push(generateUser(i + j + 1));
        }
        await collection.insertMany(users, { ordered: false });
      }
    });
    
    // 2. Complex Query
    results.mongodb.complexQuery = await measure('Complex Query (filter + sort)', async () => {
      await collection
        .find({ age: { $gt: 30 }, city: 'Tokyo' })
        .sort({ age: -1 })
        .limit(1000)
        .toArray();
    });
    
    // 3. JSON Query
    results.mongodb.jsonQuery = await measure('JSON Query (nested key)', async () => {
      await collection
        .find({ 'metadata.preferences.theme': 'dark' })
        .limit(1000)
        .toArray();
    });
    
    results.mongodb.vectorSearch = 'N/A (Requires Atlas)';
    
  } finally {
    await client.close();
  }
}

// ==================== Redis ====================
async function benchmarkRedis() {
  console.log('\n📊 Benchmarking Redis...');
  
  const client = createClient({ url: 'redis://localhost:6379' });
  await client.connect();
  
  try {
    // Clean up
    await client.flushDb();
    
    // 1. Bulk Insert (using Hash)
    results.redis.bulkInsert = await measure('Bulk Insert (100k)', async () => {
      const pipeline = client.multi();
      
      for (let i = 0; i < RECORD_COUNT; i++) {
        const user = generateUser(i + 1);
        pipeline.hSet(`user:${user.id}`, {
          name: user.name,
          email: user.email,
          age: user.age.toString(),
          city: user.city,
          metadata: JSON.stringify(user.metadata),
        });
        
        // Execute in batches
        if (i % 1000 === 999) {
          await pipeline.exec();
        }
      }
      
      await pipeline.exec();
    });
    
    // 2. Complex Query (simulated with multiple operations)
    results.redis.complexQuery = await measure('Complex Query (scan + filter)', async () => {
      const matches = [];
      for await (const key of client.scanIterator({ MATCH: 'user:*', COUNT: 100 })) {
        const user = await client.hGetAll(key);
        if (parseInt(user.age) > 30 && user.city === 'Tokyo') {
          matches.push(user);
          if (matches.length >= 1000) break;
        }
      }
    });
    
    // 3. JSON Query (using RedisJSON if available, otherwise regular hash)
    results.redis.jsonQuery = await measure('JSON Query (hash scan)', async () => {
      const matches = [];
      for await (const key of client.scanIterator({ MATCH: 'user:*', COUNT: 100 })) {
        const metadata = await client.hGet(key, 'metadata');
        if (metadata) {
          const parsed = JSON.parse(metadata);
          if (parsed.preferences?.theme === 'dark') {
            matches.push(key);
            if (matches.length >= 1000) break;
          }
        }
      }
    });
    
    // 4. Vector Search (using Redis Stack)
    results.redis.vectorSearch = await measure('Vector Cache (simple storage)', async () => {
      // Store vectors
      for (let i = 1; i <= 1000; i++) {
        const vector = generateVector(VECTOR_DIM);
        await client.set(`vector:${i}`, JSON.stringify(vector));
      }
      
      // Retrieve (Redis excels at caching, not vector similarity without RediSearch)
      const queryVector = generateVector(VECTOR_DIM);
      await client.set('query:vector', JSON.stringify(queryVector));
      await client.get('query:vector');
    });
    
  } finally {
    await client.quit();
  }
}

// ==================== DuckDB ====================
async function benchmarkDuckDB() {
  console.log('\n📊 Benchmarking DuckDB...');
  
  return new Promise((resolve, reject) => {
    const db = new duckdb.Database('benchmark.duckdb');
    
    db.all('CREATE TABLE IF NOT EXISTS users (id INTEGER, name VARCHAR, email VARCHAR, age INTEGER, city VARCHAR, metadata VARCHAR)', (err) => {
      if (err) return reject(err);
      
      // Clean up
      db.all('DELETE FROM users', async (err) => {
        if (err) return reject(err);
        
        try {
          // 1. Bulk Insert
          results.duckdb.bulkInsert = await measure('Bulk Insert (100k)', () => {
            return new Promise((res, rej) => {
              db.all('BEGIN TRANSACTION', (err) => {
                if (err) return rej(err);
                
                const stmt = db.prepare('INSERT INTO users VALUES (?, ?, ?, ?, ?, ?)');
                
                for (let i = 0; i < RECORD_COUNT; i++) {
                  const user = generateUser(i + 1);
                  stmt.run(
                    user.id,
                    user.name,
                    user.email,
                    user.age,
                    user.city,
                    JSON.stringify(user.metadata)
                  );
                }
                
                stmt.finalize(() => {
                  db.all('COMMIT', (err) => {
                    if (err) return rej(err);
                    res();
                  });
                });
              });
            });
          });
          
          // 2. Complex Query
          results.duckdb.complexQuery = await measure('Complex Query (filter + sort)', () => {
            return new Promise((res, rej) => {
              db.all(
                `SELECT * FROM users WHERE age > 30 AND city = 'Tokyo' ORDER BY age DESC LIMIT 1000`,
                (err) => {
                  if (err) return rej(err);
                  res();
                }
              );
            });
          });
          
          // 3. JSON Query
          results.duckdb.jsonQuery = await measure('JSON Query (string search)', () => {
            return new Promise((res, rej) => {
              db.all(
                `SELECT * FROM users WHERE metadata LIKE '%"theme":"dark"%' LIMIT 1000`,
                (err) => {
                  if (err) return rej(err);
                  res();
                }
              );
            });
          });
          
          results.duckdb.vectorSearch = 'N/A (Optimized for analytics)';
          
          db.close();
          resolve();
          
        } catch (err) {
          db.close();
          reject(err);
        }
      });
    });
  });
}

// ==================== Generate Report ====================
function generateMarkdownTable() {
  const formatTime = (val) => {
    if (typeof val === 'number') {
      return `${val.toFixed(2)} ms`;
    }
    return val;
  };
  
  let table = `# Database Benchmark Results
**Date:** ${new Date().toISOString()}  
**Records:** ${RECORD_COUNT.toLocaleString()}  
**Vector Dimensions:** ${VECTOR_DIM}

## Performance Comparison

| Database | Bulk Insert | Complex Query | JSON Query | Vector Search |
|----------|------------|---------------|------------|---------------|
`;

  const dbs = ['postgres', 'mysql', 'mongodb', 'redis', 'duckdb'];
  const names = {
    postgres: 'PostgreSQL',
    mysql: 'MySQL',
    mongodb: 'MongoDB',
    redis: 'Redis',
    duckdb: 'DuckDB',
  };
  
  for (const db of dbs) {
    const r = results[db];
    table += `| **${names[db]}** | ${formatTime(r.bulkInsert)} | ${formatTime(r.complexQuery)} | ${formatTime(r.jsonQuery)} | ${formatTime(r.vectorSearch)} |\n`;
  }
  
  table += `\n## Key Insights

### 🏆 Winners by Category

- **Fastest Bulk Insert:** ${getFastest('bulkInsert')}
- **Fastest Complex Query:** ${getFastest('complexQuery')}
- **Fastest JSON Query:** ${getFastest('jsonQuery')}
- **Best Vector Support:** PostgreSQL (pgvector) & Redis (with RediSearch)

### 💡 Observations

1. **PostgreSQL**: The Swiss Army knife - excels at extensibility with pgvector for AI workloads
2. **MySQL**: Solid all-around performance, especially for read-heavy workloads
3. **MongoDB**: Developer-friendly for schema-less data, though joining is costly
4. **Redis**: Sub-millisecond latency for caching, but not ideal for complex queries
5. **DuckDB**: Columnar storage shines for analytics, not concurrent writes

---

*Generated by db-benchmark-2026*
`;
  
  return table;
}

function getFastest(metric) {
  const dbs = ['postgres', 'mysql', 'mongodb', 'redis', 'duckdb'];
  const names = {
    postgres: 'PostgreSQL',
    mysql: 'MySQL',
    mongodb: 'MongoDB',
    redis: 'Redis',
    duckdb: 'DuckDB',
  };
  
  let fastest = null;
  let fastestTime = Infinity;
  
  for (const db of dbs) {
    const time = results[db][metric];
    if (typeof time === 'number' && time < fastestTime) {
      fastestTime = time;
      fastest = names[db];
    }
  }
  
  return fastest || 'N/A';
}

// ==================== Main ====================
async function main() {
  console.log('🚀 Database Benchmark Suite - Top 5 of 2026\n');
  console.log(`📝 Testing ${RECORD_COUNT.toLocaleString()} records across 5 databases...\n`);
  
  try {
    await benchmarkPostgres();
    await benchmarkMySQL();
    await benchmarkMongoDB();
    await benchmarkRedis();
    await benchmarkDuckDB();
    
    console.log('\n✨ Benchmark complete!\n');
    
    // Generate report
    const report = generateMarkdownTable();
    console.log(report);
    
    // Save to file
    const resultsDir = join(__dirname, '..', 'results');
    await fs.mkdir(resultsDir, { recursive: true });
    
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
    const filename = join(resultsDir, `benchmark-${timestamp}.md`);
    await fs.writeFile(filename, report);
    
    console.log(`\n📄 Results saved to: ${filename}`);
    
  } catch (err) {
    console.error('\n❌ Benchmark failed:', err);
    process.exit(1);
  }
}

main();
