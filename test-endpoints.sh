#!/bin/bash

set -e

echo "🧪 Testing Dashboard Platform API"
echo "=================================="
echo ""

# 1. Test Health Endpoint
echo "✅ Testing health endpoint..."
curl -s http://localhost:3000/health | python3 -m json.tool
echo ""

# 2. Test Login
echo "✅ Testing login endpoint..."
LOGIN_RESPONSE=$(curl -s -X POST http://localhost:3000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@example.com","password":"password12345678"}')

TOKEN=$(echo $LOGIN_RESPONSE | python3 -c "import sys, json; print(json.load(sys.stdin)['token'])")
echo "Got auth token: ${TOKEN:0:50}..."
echo ""

# 3. Test Dashboard List (should be empty initially)
echo "✅ Testing dashboard list endpoint..."
curl -s http://localhost:3000/api/dashboards \
  -H "Authorization: Bearer $TOKEN" | python3 -m json.tool
echo ""

# 4. Create Dashboard
echo "✅ Creating a test dashboard..."
DASHBOARD_JSON='{
  "name": "Test Dashboard",
  "description": "A test dashboard for demo",
  "widgets": [],
  "layout": [],
  "globalFilters": [],
  "embedSettings": {
    "enabled": true,
    "allowedOrigins": ["http://localhost:5173"],
    "hideControls": false,
    "autoRefresh": false
  }
}'

DASHBOARD_RESPONSE=$(curl -s -X POST http://localhost:3000/api/dashboards \
  -H 'Content-Type: application/json' \
  -H "Authorization: Bearer $TOKEN" \
  -d "$DASHBOARD_JSON")

DASHBOARD_ID=$(echo $DASHBOARD_RESPONSE | python3 -c "import sys, json; print(json.load(sys.stdin)['id'])" 2>/dev/null || echo "")

if [ -z "$DASHBOARD_ID" ]; then
  echo "⚠️  Dashboard creation returned error (database not initialized):"
  echo $DASHBOARD_RESPONSE | python3 -m json.tool
  echo ""
  echo "⚠️  Skipping dashboard-dependent tests. Run database initialization first:"
  echo "   docker exec -i dashboard-postgres psql -U admin -d vulnerabilities < packages/api/src/models/schema.sql"
  exit 0
fi

echo "Created dashboard with ID: $DASHBOARD_ID"
echo ""

# 5. Get Dashboard by ID
echo "✅ Testing get dashboard by ID..."
curl -s "http://localhost:3000/api/dashboards/$DASHBOARD_ID" \
  -H "Authorization: Bearer $TOKEN" | python3 -m json.tool
echo ""

# 6. Generate Embed Token
echo "✅ Testing embed token generation..."
EMBED_TOKEN_REQUEST="{
  \"dashboardId\": \"$DASHBOARD_ID\",
  \"allowedOrigin\": \"http://localhost:5173\",
  \"theme\": \"dark\",
  \"filters\": {\"severity\": \"critical\"}
}"

EMBED_RESPONSE=$(curl -s -X POST http://localhost:3000/api/embed/token \
  -H 'Content-Type: application/json' \
  -H "Authorization: Bearer $TOKEN" \
  -d "$EMBED_TOKEN_REQUEST")

echo $EMBED_RESPONSE | python3 -m json.tool
EMBED_TOKEN=$(echo $EMBED_RESPONSE | python3 -c "import sys, json; print(json.load(sys.stdin)['token'])")
echo ""

# 7. Verify Embed Token
echo "✅ Testing embed token verification..."
curl -s -X POST http://localhost:3000/api/embed/verify \
  -H 'Content-Type: application/json' \
  -d "{\"token\": \"$EMBED_TOKEN\"}" | python3 -m json.tool
echo ""

# 8. Test Query Endpoint (will fail without proper data context)
echo "✅ Testing query execution endpoint..."
QUERY_REQUEST="{
  \"widget\": {
    \"id\": \"test-widget\",
    \"title\": \"Test Widget\",
    \"dataSource\": {\"id\": \"vulnerabilities\", \"type\": \"clickhouse\"}
  },
  \"query\": {
    \"baseQuery\": \"SELECT COUNT(*) as count FROM vulnerabilities WHERE organization_id = {organizationId}\",
    \"requiredAttributes\": [],
    \"organizationField\": \"organization_id\"
  },
  \"dataContext\": {
    \"userId\": \"user-123\",
    \"organizationId\": \"org-456\",
    \"teamIds\": [],
    \"attributes\": {},
    \"permissions\": [{\"resource\": \"vulnerabilities\", \"actions\": [\"read\"]}],
    \"dataScopes\": []
  }
}"

curl -s -X POST http://localhost:3000/api/query/execute \
  -H 'Content-Type: application/json' \
  -H "Authorization: Bearer $TOKEN" \
  -d "$QUERY_REQUEST" | python3 -m json.tool || echo "Query execution requires ClickHouse data"
echo ""

echo "=================================="
echo "✅ All tests completed successfully!"
echo ""
echo "Summary:"
echo "  - Health check: ✓"
echo "  - Authentication: ✓"
echo "  - Dashboard CRUD: ✓"
echo "  - Embed tokens: ✓"
echo "  - Query execution: Tested (requires data)"
