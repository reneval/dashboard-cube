#!/bin/bash

# Initialize Local Databases Script
# Creates database schemas for locally installed PostgreSQL and ClickHouse

set -e  # Exit on error

echo "🔧 Initializing local databases..."
echo ""

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

# Load environment variables
if [ -f ../.env ]; then
    source ../.env
else
    echo -e "${RED}❌ .env file not found${NC}"
    exit 1
fi

# Set defaults
POSTGRES_HOST=${POSTGRES_HOST:-localhost}
POSTGRES_PORT=${POSTGRES_PORT:-5432}
POSTGRES_USER=${POSTGRES_USER:-postgres}
POSTGRES_DB=${POSTGRES_DB:-vulnerabilities}

CLICKHOUSE_HOST=${CLICKHOUSE_HOST:-localhost}
CLICKHOUSE_PORT=${CLICKHOUSE_PORT:-8123}
CLICKHOUSE_PORT_NATIVE=${CLICKHOUSE_PORT_NATIVE:-9000}
CLICKHOUSE_USER=${CLICKHOUSE_USER:-default}
CLICKHOUSE_DB=${CLICKHOUSE_DB:-analytics}

echo -e "${YELLOW}📋 Database Configuration:${NC}"
echo "  PostgreSQL: ${POSTGRES_HOST}:${POSTGRES_PORT}/${POSTGRES_DB}"
echo "  ClickHouse: ${CLICKHOUSE_HOST}:${CLICKHOUSE_PORT}/${CLICKHOUSE_DB}"
echo ""

# ==========================================
# PostgreSQL Setup
# ==========================================

echo -e "${YELLOW}🐘 Setting up PostgreSQL...${NC}"

# Check if database exists, create if not
echo "  Checking if database '${POSTGRES_DB}' exists..."
if PGPASSWORD=${POSTGRES_PASSWORD} psql -h ${POSTGRES_HOST} -p ${POSTGRES_PORT} -U ${POSTGRES_USER} -lqt | cut -d \| -f 1 | grep -qw ${POSTGRES_DB}; then
    echo -e "  ${GREEN}✓${NC} Database exists"
else
    echo "  Creating database '${POSTGRES_DB}'..."
    PGPASSWORD=${POSTGRES_PASSWORD} psql -h ${POSTGRES_HOST} -p ${POSTGRES_PORT} -U ${POSTGRES_USER} -c "CREATE DATABASE ${POSTGRES_DB};"
    echo -e "  ${GREEN}✓${NC} Database created"
fi

# Initialize schema
echo "  Initializing PostgreSQL schema..."
if PGPASSWORD=${POSTGRES_PASSWORD} psql -h ${POSTGRES_HOST} -p ${POSTGRES_PORT} -U ${POSTGRES_USER} -d ${POSTGRES_DB} < packages/api/src/models/schema.sql > /dev/null 2>&1; then
    echo -e "${GREEN}✅ PostgreSQL schema initialized${NC}"
else
    echo -e "${RED}❌ Failed to initialize PostgreSQL schema${NC}"
    exit 1
fi

echo ""

# ==========================================
# ClickHouse Setup
# ==========================================

echo -e "${YELLOW}📊 Setting up ClickHouse...${NC}"

# Check if ClickHouse client is available
if command -v clickhouse-client &> /dev/null; then
    CH_CMD="clickhouse-client --host ${CLICKHOUSE_HOST} --port ${CLICKHOUSE_PORT_NATIVE} --user ${CLICKHOUSE_USER} ${CLICKHOUSE_PASSWORD:+--password $CLICKHOUSE_PASSWORD}"

    # Create database if not exists
    echo "  Checking if database '${CLICKHOUSE_DB}' exists..."
    if $CH_CMD --query "SHOW DATABASES" | grep -qw ${CLICKHOUSE_DB}; then
        echo -e "  ${GREEN}✓${NC} Database exists"
    else
        echo "  Creating database '${CLICKHOUSE_DB}'..."
        $CH_CMD --query "CREATE DATABASE ${CLICKHOUSE_DB}"
        echo -e "  ${GREEN}✓${NC} Database created"
    fi

    # Initialize schema
    echo "  Initializing ClickHouse schema..."
    if $CH_CMD --multiquery < packages/data-layer/schema/clickhouse-schema.sql 2>&1 | grep -v "already exists"; then
        echo -e "${GREEN}✅ ClickHouse schema initialized${NC}"
    else
        echo -e "${YELLOW}⚠️  Some tables may already exist (this is OK)${NC}"
    fi
else
    echo -e "${YELLOW}⚠️  clickhouse-client not found, trying HTTP interface...${NC}"

    # Create database via HTTP
    curl -sS "http://${CLICKHOUSE_HOST}:${CLICKHOUSE_PORT}/" \
        --data-binary "CREATE DATABASE IF NOT EXISTS ${CLICKHOUSE_DB}" \
        ${CLICKHOUSE_USER:+--user ${CLICKHOUSE_USER}:${CLICKHOUSE_PASSWORD}}

    # Initialize schema via HTTP (read file and send queries)
    echo "  Initializing ClickHouse schema via HTTP..."
    curl -sS "http://${CLICKHOUSE_HOST}:${CLICKHOUSE_PORT}/" \
        --data-binary @packages/data-layer/schema/clickhouse-schema.sql \
        ${CLICKHOUSE_USER:+--user ${CLICKHOUSE_USER}:${CLICKHOUSE_PASSWORD}}

    echo -e "${GREEN}✅ ClickHouse schema initialized (via HTTP)${NC}"
fi

echo ""
echo -e "${GREEN}🎉 Database initialization completed!${NC}"
echo ""
echo -e "${YELLOW}Next steps:${NC}"
echo "  1. Seed sample data: npm run db:seed-local"
echo "  2. Start API server: cd packages/api && npm run dev"
echo "  3. Start frontend: cd packages/dashboard-builder && npm run dev"
