#!/bin/bash

# Seed Databases Script
# Seeds both PostgreSQL and ClickHouse with sample data

set -e  # Exit on error

echo "🌱 Starting database seeding process..."
echo ""

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo -e "${RED}❌ Docker is not running. Please start Docker first.${NC}"
    exit 1
fi

# Check if containers are running
echo -e "${YELLOW}📋 Checking if containers are running...${NC}"

if ! docker ps | grep -q dashboard-postgres; then
    echo -e "${RED}❌ PostgreSQL container is not running. Start it with: npm run docker:up${NC}"
    exit 1
fi

if ! docker ps | grep -q dashboard-clickhouse; then
    echo -e "${RED}❌ ClickHouse container is not running. Start it with: npm run docker:up${NC}"
    exit 1
fi

echo -e "${GREEN}✅ All containers are running${NC}"
echo ""

# Wait for databases to be ready
echo -e "${YELLOW}⏳ Waiting for databases to be ready...${NC}"
sleep 5

# Seed PostgreSQL
echo -e "${YELLOW}📊 Seeding PostgreSQL (transactional data)...${NC}"
if docker exec -i dashboard-postgres psql -U admin -d vulnerabilities < scripts/seed-postgres.sql > /dev/null 2>&1; then
    echo -e "${GREEN}✅ PostgreSQL seeded successfully${NC}"
else
    echo -e "${RED}❌ Failed to seed PostgreSQL${NC}"
    echo -e "${YELLOW}💡 Make sure the schema has been initialized first:${NC}"
    echo -e "   docker exec -i dashboard-postgres psql -U admin -d vulnerabilities < packages/api/src/models/schema.sql"
    exit 1
fi

echo ""

# Seed ClickHouse
echo -e "${YELLOW}📈 Seeding ClickHouse (analytical data)...${NC}"

# First, check if ClickHouse is accessible
if ! docker exec dashboard-clickhouse clickhouse-client --query "SELECT 1" > /dev/null 2>&1; then
    echo -e "${YELLOW}⚠️  ClickHouse default user doesn't work, creating admin user...${NC}"

    # Create admin user
    docker exec dashboard-clickhouse clickhouse-client --query "
        CREATE USER IF NOT EXISTS admin IDENTIFIED BY 'password';
        GRANT ALL ON *.* TO admin WITH GRANT OPTION;
    " || true
fi

# Try seeding with admin user
if docker exec -i dashboard-clickhouse clickhouse-client --user admin --password password --multiquery < scripts/seed-clickhouse.sql 2>&1 | grep -q "successfully"; then
    echo -e "${GREEN}✅ ClickHouse seeded successfully${NC}"
else
    echo -e "${RED}❌ Failed to seed ClickHouse${NC}"
    echo -e "${YELLOW}💡 Make sure the schema has been initialized first:${NC}"
    echo -e "   docker exec -i dashboard-clickhouse clickhouse-client --user admin --password password --multiquery < packages/data-layer/schema/clickhouse-schema.sql"
    exit 1
fi

echo ""
echo -e "${GREEN}🎉 Database seeding completed successfully!${NC}"
echo ""
echo -e "${YELLOW}📊 Database Summary:${NC}"
echo ""

# Show PostgreSQL counts
echo -e "${YELLOW}PostgreSQL (Transactional):${NC}"
docker exec dashboard-postgres psql -U admin -d vulnerabilities -c "
    SELECT 'Organizations: ' || COUNT(*) FROM organizations
    UNION ALL SELECT 'Users: ' || COUNT(*) FROM users
    UNION ALL SELECT 'Dashboards: ' || COUNT(*) FROM dashboards
    UNION ALL SELECT 'Widgets: ' || COUNT(*) FROM widgets;
" -t 2>/dev/null || echo "  (Unable to fetch counts)"

echo ""

# Show ClickHouse counts
echo -e "${YELLOW}ClickHouse (Analytical):${NC}"
docker exec dashboard-clickhouse clickhouse-client --user admin --password password --query "
    SELECT 'Vulnerabilities: ' || toString(count(*)) FROM analytics.vulnerabilities
    UNION ALL SELECT 'Assets: ' || toString(count(*)) FROM analytics.assets
    UNION ALL SELECT 'Scan Results: ' || toString(count(*)) FROM analytics.scan_results
    UNION ALL SELECT 'Compliance Events: ' || toString(count(*)) FROM analytics.compliance_events;
" 2>/dev/null || echo "  (Unable to fetch counts)"

echo ""
echo -e "${GREEN}✅ Ready to use! Start the API server with: cd packages/api && npm run dev${NC}"
