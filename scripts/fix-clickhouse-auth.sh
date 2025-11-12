#!/bin/bash

# Fix ClickHouse Authentication
# This script creates the admin user in ClickHouse and grants necessary permissions

set -e

echo "🔧 Fixing ClickHouse authentication..."

# Check if ClickHouse container is running
if ! docker ps | grep -q dashboard-clickhouse; then
    echo "❌ ClickHouse container is not running. Start it with: npm run docker:up"
    exit 1
fi

echo "Creating admin user in ClickHouse..."

# Create admin user with default client (no auth)
docker exec dashboard-clickhouse clickhouse-client --query "
    DROP USER IF EXISTS admin;
    CREATE USER admin IDENTIFIED BY 'password';
    GRANT ALL ON *.* TO admin WITH GRANT OPTION;
    GRANT CREATE USER ON *.* TO admin WITH GRANT OPTION;
    GRANT ALTER ON *.* TO admin WITH GRANT OPTION;
" 2>&1 | grep -v "Code: 511" || true

echo "Testing connection with admin user..."
if docker exec dashboard-clickhouse clickhouse-client --user admin --password password --query "SELECT 'Authentication successful!' as status"; then
    echo "✅ ClickHouse authentication fixed!"
    echo ""
    echo "You can now connect with:"
    echo "  User: admin"
    echo "  Password: password"
else
    echo "❌ Authentication test failed"
    exit 1
fi
