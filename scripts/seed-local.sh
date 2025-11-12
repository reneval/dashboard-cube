#!/bin/bash

# Seed Local Databases Script
# For use with locally installed PostgreSQL and ClickHouse (not Docker)

set -e  # Exit on error

echo "🌱 Starting local database seeding process..."
echo ""

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Get the directory where this script is located
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"

# Load environment variables
if [ -f "$SCRIPT_DIR/../.env" ]; then
    source "$SCRIPT_DIR/../.env"
elif [ -f .env ]; then
    source .env
else
    echo -e "${RED}❌ .env file not found. Copy .env.local-example to .env first.${NC}"
    exit 1
fi

# Set defaults if not in .env
POSTGRES_HOST=${POSTGRES_HOST:-localhost}
POSTGRES_PORT=${POSTGRES_PORT:-5432}
POSTGRES_USER=${POSTGRES_USER:-postgres}
POSTGRES_DB=${POSTGRES_DB:-vulnerabilities}

CLICKHOUSE_HOST=${CLICKHOUSE_HOST:-localhost}
CLICKHOUSE_PORT=${CLICKHOUSE_PORT:-8123}
CLICKHOUSE_PORT_NATIVE=${CLICKHOUSE_PORT_NATIVE:-9000}
CLICKHOUSE_DB=${CLICKHOUSE_DB:-analytics}
CLICKHOUSE_USER=${CLICKHOUSE_USER:-default}

echo -e "${YELLOW}📋 Configuration:${NC}"
echo "  PostgreSQL: ${POSTGRES_USER}@${POSTGRES_HOST}:${POSTGRES_PORT}/${POSTGRES_DB}"
echo "  ClickHouse: ${CLICKHOUSE_USER}@${CLICKHOUSE_HOST}:${CLICKHOUSE_PORT}"
echo ""

# Function to check if PostgreSQL is accessible
check_postgres() {
    if command -v psql &> /dev/null; then
        if PGPASSWORD=${POSTGRES_PASSWORD} psql -h ${POSTGRES_HOST} -p ${POSTGRES_PORT} -U ${POSTGRES_USER} -d postgres -c '\q' 2>/dev/null; then
            return 0
        fi
    fi
    return 1
}

# Function to check if ClickHouse is accessible
check_clickhouse() {
    # Check for clickhouse-client in standard locations
    CH_CLIENT=""
    if command -v clickhouse-client &> /dev/null; then
        CH_CLIENT="clickhouse-client"
    elif [ -f "$HOME/bin/clickhouse-client" ]; then
        CH_CLIENT="$HOME/bin/clickhouse-client"
    elif [ -f "/opt/homebrew/Caskroom/clickhouse/"*"/clickhouse-macos-aarch64" ]; then
        CH_CLIENT="$(ls /opt/homebrew/Caskroom/clickhouse/*/clickhouse-macos-aarch64 2>/dev/null | head -1) client"
    fi

    if [ -n "$CH_CLIENT" ]; then
        if $CH_CLIENT --host ${CLICKHOUSE_HOST} --port ${CLICKHOUSE_PORT_NATIVE:-9000} --user ${CLICKHOUSE_USER} ${CLICKHOUSE_PASSWORD:+--password $CLICKHOUSE_PASSWORD} --query "SELECT 1" &>/dev/null; then
            return 0
        fi
    elif command -v curl &> /dev/null; then
        # Try HTTP interface
        if curl -s "http://${CLICKHOUSE_HOST}:${CLICKHOUSE_PORT}/ping" &>/dev/null; then
            return 0
        fi
    fi
    return 1
}

# Check PostgreSQL
echo -e "${YELLOW}🔍 Checking PostgreSQL connection...${NC}"
if check_postgres; then
    echo -e "${GREEN}✅ PostgreSQL is accessible${NC}"
else
    echo -e "${RED}❌ Cannot connect to PostgreSQL${NC}"
    echo ""
    echo -e "${YELLOW}💡 Make sure PostgreSQL is running:${NC}"
    echo "  macOS (Homebrew): brew services start postgresql@15"
    echo "  Ubuntu/Debian: sudo systemctl start postgresql"
    echo "  Windows: Start PostgreSQL service"
    echo ""
    echo "  Or check your connection settings in .env"
    exit 1
fi

# Check ClickHouse
echo -e "${YELLOW}🔍 Checking ClickHouse connection...${NC}"
if check_clickhouse; then
    echo -e "${GREEN}✅ ClickHouse is accessible${NC}"
else
    echo -e "${RED}❌ Cannot connect to ClickHouse${NC}"
    echo ""
    echo -e "${YELLOW}💡 Make sure ClickHouse is running:${NC}"
    echo "  macOS (Homebrew): brew services start clickhouse"
    echo "  Ubuntu/Debian: sudo systemctl start clickhouse-server"
    echo "  Manual: clickhouse-server --config-file=/etc/clickhouse-server/config.xml"
    echo ""
    echo "  Or check your connection settings in .env"
    exit 1
fi

echo ""

# Seed PostgreSQL
echo -e "${YELLOW}📊 Seeding PostgreSQL (transactional data)...${NC}"
PG_OUTPUT=$(PGPASSWORD=${POSTGRES_PASSWORD} psql -h ${POSTGRES_HOST} -p ${POSTGRES_PORT} -U ${POSTGRES_USER} -d ${POSTGRES_DB} < scripts/seed-postgres.sql 2>&1)
PG_EXIT_CODE=$?

if [ $PG_EXIT_CODE -eq 0 ]; then
    echo -e "${GREEN}✅ PostgreSQL seeded successfully${NC}"
else
    echo -e "${RED}❌ Failed to seed PostgreSQL${NC}"
    echo -e "${RED}Error details:${NC}"
    echo "$PG_OUTPUT"
    echo ""
    echo -e "${YELLOW}💡 Make sure the schema has been initialized first:${NC}"
    echo "  PGPASSWORD=\${POSTGRES_PASSWORD} psql -h ${POSTGRES_HOST} -p ${POSTGRES_PORT} -U ${POSTGRES_USER} -d ${POSTGRES_DB} < packages/api/src/models/schema.sql"
    exit 1
fi

echo ""

# Seed ClickHouse
echo -e "${YELLOW}📈 Seeding ClickHouse (analytical data)...${NC}"

# Determine which client to use
# Check for clickhouse-client in standard locations
CH_CLIENT=""
if command -v clickhouse-client &> /dev/null; then
    CH_CLIENT="clickhouse-client"
elif [ -f "$HOME/bin/clickhouse-client" ]; then
    CH_CLIENT="$HOME/bin/clickhouse-client"
elif [ -f "/opt/homebrew/Caskroom/clickhouse/"*"/clickhouse-macos-aarch64" ]; then
    CH_CLIENT="$(ls /opt/homebrew/Caskroom/clickhouse/*/clickhouse-macos-aarch64 2>/dev/null | head -1) client"
fi

if [ -n "$CH_CLIENT" ]; then
    # Use native client
    CH_CMD="$CH_CLIENT --host ${CLICKHOUSE_HOST} --port ${CLICKHOUSE_PORT_NATIVE:-9000} --user ${CLICKHOUSE_USER} ${CLICKHOUSE_PASSWORD:+--password $CLICKHOUSE_PASSWORD}"

    CH_OUTPUT=$($CH_CMD --multiquery < scripts/seed-clickhouse.sql 2>&1)
    CH_EXIT_CODE=$?

    if [ $CH_EXIT_CODE -eq 0 ]; then
        echo -e "${GREEN}✅ ClickHouse seeded successfully${NC}"
    else
        echo -e "${RED}❌ Failed to seed ClickHouse${NC}"
        echo -e "${RED}Error details:${NC}"
        echo "$CH_OUTPUT"
        echo ""
        echo -e "${YELLOW}💡 Make sure the schema has been initialized first:${NC}"
        echo "  $CH_CMD --multiquery < packages/data-layer/schema/clickhouse-schema.sql"
        exit 1
    fi
else
    # Try HTTP interface with curl
    echo -e "${YELLOW}⚠️  clickhouse-client not found, trying HTTP interface...${NC}"

    if command -v curl &> /dev/null; then
        HTTP_ERRORS=""
        while IFS= read -r line; do
            if [ ! -z "$line" ] && [[ ! "$line" =~ ^-- ]]; then
                CURL_OUTPUT=$(curl -sS "http://${CLICKHOUSE_HOST}:${CLICKHOUSE_PORT}/" \
                    --data-binary "$line" \
                    ${CLICKHOUSE_USER:+--user ${CLICKHOUSE_USER}:${CLICKHOUSE_PASSWORD}} 2>&1)
                CURL_EXIT_CODE=$?
                if [ $CURL_EXIT_CODE -ne 0 ]; then
                    HTTP_ERRORS="${HTTP_ERRORS}\nQuery failed: $line\nError: $CURL_OUTPUT\n"
                fi
            fi
        done < scripts/seed-clickhouse.sql

        if [ -z "$HTTP_ERRORS" ]; then
            echo -e "${GREEN}✅ ClickHouse seeded (via HTTP)${NC}"
        else
            echo -e "${RED}❌ Failed to seed ClickHouse via HTTP${NC}"
            echo -e "${RED}Error details:${NC}"
            echo -e "$HTTP_ERRORS"
            exit 1
        fi
    else
        echo -e "${RED}❌ Neither clickhouse-client nor curl found${NC}"
        exit 1
    fi
fi

echo ""
echo -e "${GREEN}🎉 Database seeding completed successfully!${NC}"
echo ""
echo -e "${YELLOW}📊 Database Summary:${NC}"
echo ""

# Show PostgreSQL counts
echo -e "${YELLOW}PostgreSQL (Transactional):${NC}"
PGPASSWORD=${POSTGRES_PASSWORD} psql -h ${POSTGRES_HOST} -p ${POSTGRES_PORT} -U ${POSTGRES_USER} -d ${POSTGRES_DB} -c "
    SELECT 'Organizations: ' || COUNT(*) FROM organizations
    UNION ALL SELECT 'Users: ' || COUNT(*) FROM users
    UNION ALL SELECT 'Dashboards: ' || COUNT(*) FROM dashboards
    UNION ALL SELECT 'Widgets: ' || COUNT(*) FROM widgets;
" -t 2>/dev/null || echo "  (Unable to fetch counts)"

echo ""

# Show ClickHouse counts
echo -e "${YELLOW}ClickHouse (Analytical):${NC}"
# Check for clickhouse-client in standard locations
CH_CLIENT=""
if command -v clickhouse-client &> /dev/null; then
    CH_CLIENT="clickhouse-client"
elif [ -f "$HOME/bin/clickhouse-client" ]; then
    CH_CLIENT="$HOME/bin/clickhouse-client"
elif [ -f "/opt/homebrew/Caskroom/clickhouse/"*"/clickhouse-macos-aarch64" ]; then
    CH_CLIENT="$(ls /opt/homebrew/Caskroom/clickhouse/*/clickhouse-macos-aarch64 2>/dev/null | head -1) client"
fi

if [ -n "$CH_CLIENT" ]; then
    $CH_CLIENT --host ${CLICKHOUSE_HOST} --port ${CLICKHOUSE_PORT_NATIVE:-9000} --user ${CLICKHOUSE_USER} ${CLICKHOUSE_PASSWORD:+--password $CLICKHOUSE_PASSWORD} --query "
        SELECT 'Vulnerabilities: ' || toString(count(*)) FROM analytics.vulnerabilities
        UNION ALL SELECT 'Assets: ' || toString(count(*)) FROM analytics.assets
        UNION ALL SELECT 'Scan Results: ' || toString(count(*)) FROM analytics.scan_results
        UNION ALL SELECT 'Compliance Events: ' || toString(count(*)) FROM analytics.compliance_events;
    " 2>/dev/null || echo "  (Unable to fetch counts)"
else
    echo "  (Install clickhouse-client for detailed stats)"
fi

echo ""
echo -e "${GREEN}✅ Ready to use! Start the API server with: cd packages/api && npm run dev${NC}"
