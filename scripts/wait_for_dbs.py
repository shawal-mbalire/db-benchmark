#!/usr/bin/env python3
"""
Wait for all databases to be ready before running benchmarks
"""

import time
import sys

import psycopg2
import pymysql
from pymongo import MongoClient
import redis


MAX_RETRIES = 30
RETRY_DELAY = 2  # seconds


def wait_for_postgres():
    """Wait for PostgreSQL to be ready"""
    print("⏳ Waiting for PostgreSQL...")
    
    for i in range(MAX_RETRIES):
        try:
            conn = psycopg2.connect(
                host="localhost",
                port=5432,
                user="bench",
                password="benchpass",
                database="benchmark",
                connect_timeout=2
            )
            conn.close()
            print("✅ PostgreSQL is ready")
            return True
        except Exception:
            if i == MAX_RETRIES - 1:
                print("❌ PostgreSQL failed to start")
                return False
            time.sleep(RETRY_DELAY)


def wait_for_mysql():
    """Wait for MySQL to be ready"""
    print("⏳ Waiting for MySQL...")
    
    for i in range(MAX_RETRIES):
        try:
            conn = pymysql.connect(
                host="localhost",
                port=3306,
                user="bench",
                password="benchpass",
                database="benchmark",
                connect_timeout=2
            )
            conn.close()
            print("✅ MySQL is ready")
            return True
        except Exception:
            if i == MAX_RETRIES - 1:
                print("❌ MySQL failed to start")
                return False
            time.sleep(RETRY_DELAY)


def wait_for_mongodb():
    """Wait for MongoDB to be ready"""
    print("⏳ Waiting for MongoDB...")
    
    for i in range(MAX_RETRIES):
        try:
            client = MongoClient(
                "mongodb://bench:benchpass@localhost:27017",
                serverSelectionTimeoutMS=2000
            )
            client.admin.command("ping")
            client.close()
            print("✅ MongoDB is ready")
            return True
        except Exception:
            if i == MAX_RETRIES - 1:
                print("❌ MongoDB failed to start")
                return False
            time.sleep(RETRY_DELAY)


def wait_for_redis():
    """Wait for Redis to be ready"""
    print("⏳ Waiting for Redis...")
    
    for i in range(MAX_RETRIES):
        try:
            client = redis.Redis(
                host="localhost",
                port=6379,
                socket_connect_timeout=2
            )
            client.ping()
            client.close()
            print("✅ Redis is ready")
            return True
        except Exception:
            if i == MAX_RETRIES - 1:
                print("❌ Redis failed to start")
                return False
            time.sleep(RETRY_DELAY)


def main():
    print("🔍 Checking database health...\n")
    
    # Check all databases
    postgres_ok = wait_for_postgres()
    mysql_ok = wait_for_mysql()
    mongodb_ok = wait_for_mongodb()
    redis_ok = wait_for_redis()
    
    print("\n" + "=" * 50)
    
    if all([postgres_ok, mysql_ok, mongodb_ok, redis_ok]):
        print("✨ All databases are ready!")
        print("=" * 50)
        print("\n💡 Run 'uv run scripts/benchmark.py' to start testing\n")
        sys.exit(0)
    else:
        print("⚠️  Some databases failed to start")
        print("=" * 50)
        print("\n💡 Check 'docker-compose logs' for details\n")
        sys.exit(1)


if __name__ == "__main__":
    main()
