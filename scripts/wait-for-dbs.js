#!/usr/bin/env node

/**
 * Wait for all databases to be ready before running benchmarks
 */

import pg from 'pg';
import mysql from 'mysql2/promise';
import { MongoClient } from 'mongodb';
import { createClient } from 'redis';

const { Client: PgClient } = pg;

const MAX_RETRIES = 30;
const RETRY_DELAY = 2000;

async function waitForPostgres() {
  console.log('⏳ Waiting for PostgreSQL...');
  for (let i = 0; i < MAX_RETRIES; i++) {
    try {
      const client = new PgClient({
        host: 'localhost',
        port: 5432,
        user: 'bench',
        password: 'benchpass',
        database: 'benchmark',
      });
      await client.connect();
      await client.end();
      console.log('✅ PostgreSQL is ready');
      return;
    } catch (err) {
      await new Promise(resolve => setTimeout(resolve, RETRY_DELAY));
    }
  }
  throw new Error('PostgreSQL failed to start');
}

async function waitForMySQL() {
  console.log('⏳ Waiting for MySQL...');
  for (let i = 0; i < MAX_RETRIES; i++) {
    try {
      const connection = await mysql.createConnection({
        host: 'localhost',
        port: 3306,
        user: 'bench',
        password: 'benchpass',
        database: 'benchmark',
      });
      await connection.end();
      console.log('✅ MySQL is ready');
      return;
    } catch (err) {
      await new Promise(resolve => setTimeout(resolve, RETRY_DELAY));
    }
  }
  throw new Error('MySQL failed to start');
}

async function waitForMongoDB() {
  console.log('⏳ Waiting for MongoDB...');
  for (let i = 0; i < MAX_RETRIES; i++) {
    try {
      const client = new MongoClient('mongodb://bench:benchpass@localhost:27017');
      await client.connect();
      await client.close();
      console.log('✅ MongoDB is ready');
      return;
    } catch (err) {
      await new Promise(resolve => setTimeout(resolve, RETRY_DELAY));
    }
  }
  throw new Error('MongoDB failed to start');
}

async function waitForRedis() {
  console.log('⏳ Waiting for Redis...');
  for (let i = 0; i < MAX_RETRIES; i++) {
    try {
      const client = createClient({ url: 'redis://localhost:6379' });
      await client.connect();
      await client.quit();
      console.log('✅ Redis is ready');
      return;
    } catch (err) {
      await new Promise(resolve => setTimeout(resolve, RETRY_DELAY));
    }
  }
  throw new Error('Redis failed to start');
}

async function main() {
  console.log('🚀 Waiting for all databases to be ready...\n');
  
  try {
    await Promise.all([
      waitForPostgres(),
      waitForMySQL(),
      waitForMongoDB(),
      waitForRedis(),
    ]);
    
    console.log('\n✨ All databases are ready! You can now run: npm run benchmark');
  } catch (err) {
    console.error('\n❌ Error:', err.message);
    process.exit(1);
  }
}

main();
