#!/bin/bash

# Seed 10 Million Records in ClickHouse
# This script provides an easy way to populate ClickHouse with customizable record counts
# Usage: ./seed-clickhouse-10m.sh [OPTIONS]
#   --vuln-count N        Number of vulnerabilities (default: 5000000)
#   --scan-count N        Number of scan results (default: 2000000)
#   --compliance-count N  Number of compliance events (default: 1500000)
#   --score-count N       Number of security scores (default: 1000000)
#   --asset-count N       Number of assets (default: 500000)
#   --help                Show this help message

set -e  # Exit on error

# Default values
VULN_COUNT=5000000
SCAN_COUNT=2000000
COMPLIANCE_COUNT=1500000
SCORE_COUNT=1000000
ASSET_COUNT=500000

# Parse command-line arguments
while [[ $# -gt 0 ]]; do
    case $1 in
        --vuln-count)
            VULN_COUNT="$2"
            shift 2
            ;;
        --scan-count)
            SCAN_COUNT="$2"
            shift 2
            ;;
        --compliance-count)
            COMPLIANCE_COUNT="$2"
            shift 2
            ;;
        --score-count)
            SCORE_COUNT="$2"
            shift 2
            ;;
        --asset-count)
            ASSET_COUNT="$2"
            shift 2
            ;;
        --help|-h)
            echo "Usage: $0 [OPTIONS]"
            echo ""
            echo "Options:"
            echo "  --vuln-count N        Number of vulnerabilities (default: 5000000)"
            echo "  --scan-count N        Number of scan results (default: 2000000)"
            echo "  --compliance-count N  Number of compliance events (default: 1500000)"
            echo "  --score-count N       Number of security scores (default: 1000000)"
            echo "  --asset-count N       Number of assets (default: 500000)"
            echo "  --help, -h            Show this help message"
            echo ""
            echo "Example:"
            echo "  $0 --vuln-count 10000000 --asset-count 1000000"
            exit 0
            ;;
        *)
            echo "Unknown option: $1"
            echo "Use --help for usage information"
            exit 1
            ;;
    esac
done

# Calculate total
TOTAL_COUNT=$((VULN_COUNT + SCAN_COUNT + COMPLIANCE_COUNT + SCORE_COUNT + ASSET_COUNT))

echo "🚀 Starting ClickHouse seeding process..."
echo ""

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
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
CLICKHOUSE_HOST=${CLICKHOUSE_HOST:-localhost}
CLICKHOUSE_PORT=${CLICKHOUSE_PORT:-8123}
CLICKHOUSE_PORT_NATIVE=${CLICKHOUSE_PORT_NATIVE:-9000}
CLICKHOUSE_DB=${CLICKHOUSE_DB:-analytics}
CLICKHOUSE_USER=${CLICKHOUSE_USER:-default}

echo -e "${YELLOW}📋 Configuration:${NC}"
echo "  ClickHouse: ${CLICKHOUSE_USER}@${CLICKHOUSE_HOST}:${CLICKHOUSE_PORT_NATIVE}"
echo "  Database: ${CLICKHOUSE_DB}"
echo ""
echo -e "${YELLOW}📊 Record Distribution:${NC}"
echo "  Assets:             $(printf "%'d" $ASSET_COUNT)"
echo "  Vulnerabilities:    $(printf "%'d" $VULN_COUNT)"
echo "  Security Scores:    $(printf "%'d" $SCORE_COUNT)"
echo "  Scan Results:       $(printf "%'d" $SCAN_COUNT)"
echo "  Compliance Events:  $(printf "%'d" $COMPLIANCE_COUNT)"
echo "  ─────────────────────────────────"
echo "  Total Records:      $(printf "%'d" $TOTAL_COUNT)"
echo ""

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

# Warning about data volume
echo -e "${YELLOW}⚠️  WARNING: This will insert $(printf "%'d" $TOTAL_COUNT) records into ClickHouse${NC}"
echo ""
echo -e "${YELLOW}   This operation will:${NC}"
echo "     • Take several minutes to complete"
echo "     • Use significant disk space (estimate: $(( (TOTAL_COUNT / 1000000) * 500 )) MB - $(( (TOTAL_COUNT / 1000000) * 1000 )) MB compressed)"
echo "     • Generate realistic test data with weighted random distributions"
echo "     • Clear existing data in all tables (TRUNCATE)"
echo ""

# Ask for confirmation
read -p "$(echo -e ${BLUE}Are you sure you want to proceed? [y/N]: ${NC})" -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo -e "${YELLOW}❌ Operation cancelled${NC}"
    exit 0
fi

echo ""
echo -e "${GREEN}🌱 Starting data insertion...${NC}"
echo ""

# Create temporary SQL file with custom values
TEMP_SQL_FILE=$(mktemp "${TMPDIR:-/tmp}/seed-clickhouse-XXXXXX.sql")
trap "rm -f $TEMP_SQL_FILE" EXIT

echo -e "${BLUE}Preparing customized SQL script...${NC}"

# Replace the numbers() calls in the SQL file with custom counts
sed -e "s/FROM numbers(500000)/FROM numbers($ASSET_COUNT)/g" \
    -e "s/FROM numbers(5000000)/FROM numbers($VULN_COUNT)/g" \
    -e "s/FROM numbers(1000000)/FROM numbers($SCORE_COUNT)/g" \
    -e "s/FROM numbers(2000000)/FROM numbers($SCAN_COUNT)/g" \
    -e "s/FROM numbers(1500000)/FROM numbers($COMPLIANCE_COUNT)/g" \
    -e "s/'1\/5: Inserting 500,000 assets...'/concat('1\/5: Inserting ', toString($ASSET_COUNT), ' assets...')/g" \
    -e "s/'2\/5: Inserting 5,000,000 vulnerabilities...'/concat('2\/5: Inserting ', toString($VULN_COUNT), ' vulnerabilities...')/g" \
    -e "s/'3\/5: Inserting 1,000,000 security scores...'/concat('3\/5: Inserting ', toString($SCORE_COUNT), ' security scores...')/g" \
    -e "s/'4\/5: Inserting 2,000,000 scan results...'/concat('4\/5: Inserting ', toString($SCAN_COUNT), ' scan results...')/g" \
    -e "s/'5\/5: Inserting 1,500,000 compliance events...'/concat('5\/5: Inserting ', toString($COMPLIANCE_COUNT), ' compliance events...')/g" \
    "$SCRIPT_DIR/seed-clickhouse-10m.sql" > "$TEMP_SQL_FILE"

# Determine which client to use
CH_CLIENT=""
if command -v clickhouse-client &> /dev/null; then
    CH_CLIENT="clickhouse-client"
elif [ -f "$HOME/bin/clickhouse-client" ]; then
    CH_CLIENT="$HOME/bin/clickhouse-client"
elif [ -f "/opt/homebrew/Caskroom/clickhouse/"*"/clickhouse-macos-aarch64" ]; then
    CH_CLIENT="$(ls /opt/homebrew/Caskroom/clickhouse/*/clickhouse-macos-aarch64 2>/dev/null | head -1) client"
fi

START_TIME=$(date +%s)

if [ -n "$CH_CLIENT" ]; then
    # Use native client for better performance
    echo -e "${BLUE}Using ClickHouse native client for optimal performance...${NC}"
    CH_CMD="$CH_CLIENT --host ${CLICKHOUSE_HOST} --port ${CLICKHOUSE_PORT_NATIVE:-9000} --user ${CLICKHOUSE_USER} ${CLICKHOUSE_PASSWORD:+--password $CLICKHOUSE_PASSWORD}"

    # Execute the customized seed script with progress output
    $CH_CMD --multiquery < "$TEMP_SQL_FILE"
    CH_EXIT_CODE=$?

    if [ $CH_EXIT_CODE -eq 0 ]; then
        END_TIME=$(date +%s)
        DURATION=$((END_TIME - START_TIME))
        MINUTES=$((DURATION / 60))
        SECONDS=$((DURATION % 60))

        echo ""
        echo -e "${GREEN}✅ ClickHouse seeded successfully!${NC}"
        echo -e "${GREEN}⏱️  Time taken: ${MINUTES}m ${SECONDS}s${NC}"
        echo ""

        # Show final statistics
        echo -e "${YELLOW}📊 Final Statistics:${NC}"
        $CH_CMD --query "
            SELECT
                'Total Records: ' || toString(
                    (SELECT count(*) FROM analytics.assets) +
                    (SELECT count(*) FROM analytics.vulnerabilities) +
                    (SELECT count(*) FROM analytics.security_scores) +
                    (SELECT count(*) FROM analytics.scan_results) +
                    (SELECT count(*) FROM analytics.compliance_events)
                ) as summary
            FORMAT Pretty
        "

        echo ""
        echo -e "${GREEN}🎉 $(printf "%'d" $TOTAL_COUNT) records loaded successfully!${NC}"
        echo ""
        echo -e "${YELLOW}Next steps:${NC}"
        echo "  • Start Cube.js: cd packages/data-layer && npm run dev"
        echo "  • Test queries through the Cube.js API on http://localhost:4000"
        echo "  • Run sample queries: clickhouse-client --query 'SELECT count(*) FROM analytics.vulnerabilities'"
        echo ""
    else
        echo -e "${RED}❌ Failed to seed ClickHouse${NC}"
        echo -e "${RED}Error details above${NC}"
        exit 1
    fi
else
    # HTTP interface fallback (slower but works without native client)
    echo -e "${YELLOW}⚠️  clickhouse-client not found, using HTTP interface...${NC}"
    echo -e "${YELLOW}⚠️  This will be slower than using the native client${NC}"
    echo ""

    if command -v curl &> /dev/null; then
        # Read and execute the customized SQL file via HTTP
        curl -sS "http://${CLICKHOUSE_HOST}:${CLICKHOUSE_PORT}/" \
            --data-binary @"$TEMP_SQL_FILE" \
            ${CLICKHOUSE_USER:+--user ${CLICKHOUSE_USER}:${CLICKHOUSE_PASSWORD}}

        CURL_EXIT_CODE=$?

        if [ $CURL_EXIT_CODE -eq 0 ]; then
            END_TIME=$(date +%s)
            DURATION=$((END_TIME - START_TIME))
            MINUTES=$((DURATION / 60))
            SECONDS=$((DURATION % 60))

            echo ""
            echo -e "${GREEN}✅ ClickHouse seeded successfully (via HTTP)${NC}"
            echo -e "${GREEN}⏱️  Time taken: ${MINUTES}m ${SECONDS}s${NC}"
            echo -e "${GREEN}🎉 $(printf "%'d" $TOTAL_COUNT) records loaded successfully!${NC}"
            echo ""
        else
            echo -e "${RED}❌ Failed to seed ClickHouse via HTTP${NC}"
            exit 1
        fi
    else
        echo -e "${RED}❌ Neither clickhouse-client nor curl found${NC}"
        echo -e "${RED}Please install clickhouse-client or curl to proceed${NC}"
        exit 1
    fi
fi

echo ""
echo -e "${BLUE}💡 Tip: You can query the data with:${NC}"
echo "   clickhouse-client --query 'SELECT count(*) FROM analytics.vulnerabilities'"
echo "   clickhouse-client --query 'SELECT * FROM analytics.vulnerabilities LIMIT 10 FORMAT Pretty'"
echo ""
echo -e "${YELLOW}📚 Reusable Script:${NC}"
echo "   To seed with custom counts, use options like:"
echo "   $0 --vuln-count 10000000 --asset-count 1000000"
echo "   Use --help for all options"
echo ""
