# Database Seeding Guide

Complete guide for seeding the Secure Dashboard Platform with sample data.

---

## Quick Start (Automated)

The easiest way to set up everything from scratch:

```bash
# Complete setup (start Docker, fix auth, initialize schemas, seed data)
npm run setup
```

This single command will:
1. Start all Docker containers
2. Fix ClickHouse authentication
3. Initialize database schemas
4. Seed sample data

---

## Step-by-Step Setup

If you prefer to run each step manually:

### 1. Start Infrastructure

```bash
npm run docker:up
```

Wait for containers to be healthy (about 10-30 seconds):
```bash
npm run docker:ps
```

### 2. Fix ClickHouse Authentication

ClickHouse requires creating the admin user manually:

```bash
npm run db:fix-clickhouse
```

This creates the `admin` user with password `password` and grants all permissions.

### 3. Initialize Database Schemas

```bash
npm run db:init
```

This creates all tables in both PostgreSQL and ClickHouse.

### 4. Seed Sample Data

```bash
npm run db:seed
```

This populates both databases with realistic sample data.

---

## What Gets Seeded

### PostgreSQL (Transactional Data)

| Table | Records | Description |
|-------|---------|-------------|
| **organizations** | 3 | Sample organizations (Acme, Tech Startup, Finance Corp) |
| **users** | 4 | Admin, analyst, security user, viewer |
| **teams** | 3 | Security, Compliance, Engineering teams |
| **dashboards** | 2 | Security Overview, Compliance Tracker |
| **widgets** | 3 | Charts, metrics, tables |
| **templates** | 3 | System templates for common use cases |
| **abac_policies** | 3 | Access control policies |
| **data_sources** | 2 | ClickHouse connections |
| **shares** | 2 | Dashboard sharing examples |
| **embed_tokens** | 1 | Embed token example |
| **user_preferences** | 3 | User settings |
| **audit_logs** | 3 | Audit trail examples |
| **notifications** | 2 | User notifications |

#### Sample Users

| Email | Password | Organization | Roles | Description |
|-------|----------|--------------|-------|-------------|
| admin@example.com | (bcrypt hash) | Acme Corporation | admin, user | Full admin access |
| analyst@example.com | (bcrypt hash) | Acme Corporation | user | Regular user |
| security@example.com | (bcrypt hash) | Acme Corporation | security, user | Security team member |
| viewer@example.com | (bcrypt hash) | Tech Startup Inc | user | Read-only viewer |

**Note:** Password is pre-hashed. For testing, you'll need to implement actual authentication.

### ClickHouse (Analytical Data)

| Table | Records | Description |
|-------|---------|-------------|
| **vulnerabilities** | 1,000 | Security vulnerabilities across severity levels |
| **security_scores** | 500 | Security posture scores over time |
| **assets** | 200 | Servers, workstations, network devices |
| **scan_results** | 2,000 | Vulnerability scan results |
| **compliance_events** | 1,500 | Compliance framework assessments |

#### Data Characteristics

**Vulnerabilities:**
- Severity: Critical (25%), High (25%), Medium (25%), Low (25%)
- Status: Open (25%), In Progress (25%), Resolved (25%), Closed (25%)
- Types: SQL Injection, XSS, CSRF, Buffer Overflow, Authentication Bypass
- CVE IDs: CVE-2024-10000 through CVE-2024-11000
- Time range: Last 365 days

**Assets:**
- Types: Servers, workstations, network devices, databases, applications
- Operating Systems: Windows, Linux, MacOS
- Environments: Production, staging, development, testing
- Criticality levels: Critical, High, Medium, Low

**Compliance:**
- Frameworks: GDPR, HIPAA, PCI-DSS, SOC2, ISO27001
- Status: Pass, Fail, Warning, Not Applicable
- Time range: Last 90 days

---

## Manual Seeding (Alternative)

If you prefer to run SQL directly:

### PostgreSQL

```bash
# Option 1: Direct SQL
docker exec -i dashboard-postgres psql -U admin -d vulnerabilities < scripts/seed-postgres.sql

# Option 2: Interactive
docker exec -it dashboard-postgres psql -U admin -d vulnerabilities
\i scripts/seed-postgres.sql
```

### ClickHouse

```bash
# Option 1: Direct SQL
docker exec -i dashboard-clickhouse clickhouse-client --user admin --password password --multiquery < scripts/seed-clickhouse.sql

# Option 2: Interactive
docker exec -it dashboard-clickhouse clickhouse-client --user admin --password password
USE analytics;
-- Paste SQL from scripts/seed-clickhouse.sql
```

---

## Troubleshooting

### ClickHouse Authentication Error

**Error:** `Authentication failed: password is incorrect`

**Solution:**
```bash
# Fix authentication
npm run db:fix-clickhouse

# Or manually
docker exec dashboard-clickhouse clickhouse-client --query "
    DROP USER IF EXISTS admin;
    CREATE USER admin IDENTIFIED BY 'password';
    GRANT ALL ON *.* TO admin WITH GRANT OPTION;
"
```

### Table Already Exists

**Error:** `ERROR: relation "..." already exists`

**Solution:** Drop and recreate schemas:

```bash
# PostgreSQL
docker exec dashboard-postgres psql -U admin -d vulnerabilities -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"

# Then re-initialize
npm run db:init
```

### Container Not Running

**Error:** `Error: Cannot connect to container`

**Solution:**
```bash
# Check status
npm run docker:ps

# Restart if needed
npm run docker:down
npm run docker:up

# Check logs
npm run docker:logs
```

### Seed Data Already Exists

The seed scripts use `INSERT` which will fail if data exists. To re-seed:

**PostgreSQL:**
```bash
docker exec dashboard-postgres psql -U admin -d vulnerabilities -c "
    TRUNCATE TABLE notifications, embed_tokens, shares, widgets, dashboards, templates,
      user_preferences, teams, users, abac_policies, data_sources, audit_logs, organizations CASCADE;
"
```

**ClickHouse:**
```bash
docker exec dashboard-clickhouse clickhouse-client --user admin --password password --query "
    TRUNCATE TABLE analytics.vulnerabilities;
    TRUNCATE TABLE analytics.security_scores;
    TRUNCATE TABLE analytics.assets;
    TRUNCATE TABLE analytics.scan_results;
    TRUNCATE TABLE analytics.compliance_events;
"
```

Then run seed again:
```bash
npm run db:seed
```

---

## Verifying Seeded Data

### Check Record Counts

```bash
# PostgreSQL
docker exec dashboard-postgres psql -U admin -d vulnerabilities -c "
    SELECT 'Organizations' as table, COUNT(*) FROM organizations
    UNION ALL SELECT 'Users', COUNT(*) FROM users
    UNION ALL SELECT 'Dashboards', COUNT(*) FROM dashboards
    UNION ALL SELECT 'Widgets', COUNT(*) FROM widgets;
"

# ClickHouse
docker exec dashboard-clickhouse clickhouse-client --user admin --password password --query "
    SELECT 'Vulnerabilities', count(*) FROM analytics.vulnerabilities
    UNION ALL SELECT 'Assets', count(*) FROM analytics.assets
    UNION ALL SELECT 'Scan Results', count(*) FROM analytics.scan_results;
"
```

### Query Sample Data

**PostgreSQL:**
```bash
# View dashboards
docker exec dashboard-postgres psql -U admin -d vulnerabilities -c "
    SELECT id, name, organization_id, created_by FROM dashboards;
"

# View users
docker exec dashboard-postgres psql -U admin -d vulnerabilities -c "
    SELECT id, email, organization_id, roles FROM users;
"
```

**ClickHouse:**
```bash
# Vulnerabilities by severity
docker exec dashboard-clickhouse clickhouse-client --user admin --password password --query "
    SELECT severity, count(*) as count
    FROM analytics.vulnerabilities
    GROUP BY severity
    ORDER BY count DESC;
"

# Top assets by vulnerability count
docker exec dashboard-clickhouse clickhouse-client --user admin --password password --query "
    SELECT asset_id, count(*) as vuln_count
    FROM analytics.vulnerabilities
    WHERE status = 'Open'
    GROUP BY asset_id
    ORDER BY vuln_count DESC
    LIMIT 10;
"
```

---

## Custom Seeding

### Adding Your Own Data

1. **Modify seed files:**
   - Edit `scripts/seed-postgres.sql` for transactional data
   - Edit `scripts/seed-clickhouse.sql` for analytical data

2. **Create custom seed script:**
```sql
-- scripts/seed-custom.sql
INSERT INTO organizations (id, name, domain) VALUES
('org-custom', 'My Company', 'mycompany.com');
```

3. **Run custom seed:**
```bash
docker exec -i dashboard-postgres psql -U admin -d vulnerabilities < scripts/seed-custom.sql
```

### Generating Large Datasets

For performance testing with millions of records:

```sql
-- ClickHouse: Generate 10 million vulnerabilities
INSERT INTO analytics.vulnerabilities
SELECT
    concat('vuln-', toString(number)) as id,
    concat('org-', toString(number % 100)) as organization_id,
    -- ... other fields
FROM numbers(10000000);
```

---

## Production Considerations

**⚠️ IMPORTANT:** These seed scripts are for **development/testing only**.

For production:

1. **Never use seed data in production**
2. **Change all passwords** in `.env`
3. **Use proper user authentication** (not bcrypt hashes)
4. **Implement proper backup/restore** procedures
5. **Use migrations** for schema changes
6. **Audit all access** to databases

---

## Scripts Reference

| Command | Description |
|---------|-------------|
| `npm run setup` | Complete automated setup |
| `npm run docker:up` | Start Docker containers |
| `npm run docker:down` | Stop Docker containers |
| `npm run docker:ps` | Show container status |
| `npm run docker:logs` | View container logs |
| `npm run db:fix-clickhouse` | Fix ClickHouse auth |
| `npm run db:init` | Initialize schemas |
| `npm run db:seed` | Seed sample data |

---

## Files Reference

| File | Purpose |
|------|---------|
| `scripts/seed-postgres.sql` | PostgreSQL seed data |
| `scripts/seed-clickhouse.sql` | ClickHouse seed data |
| `scripts/seed-databases.sh` | Automated seeding script |
| `scripts/fix-clickhouse-auth.sh` | ClickHouse auth fix |
| `packages/api/src/models/schema.sql` | PostgreSQL schema |
| `packages/data-layer/schema/clickhouse-schema.sql` | ClickHouse schema |

---

## Next Steps

After seeding:

1. **Start API server:**
   ```bash
   cd packages/api
   npm run dev
   ```

2. **Test endpoints:**
   ```bash
   ./test-endpoints.sh
   ```

3. **Start frontend:**
   ```bash
   cd packages/dashboard-builder
   npm run dev
   ```

4. **Explore data:**
   - PostgreSQL: http://localhost:5432
   - ClickHouse: http://localhost:8123
   - API: http://localhost:3000
   - Frontend: http://localhost:5173

---

## Support

If you encounter issues:

1. Check logs: `npm run docker:logs`
2. Verify containers: `npm run docker:ps`
3. Review documentation: `README.md`, `DEVELOPER_GUIDE.md`
4. File issue: https://github.com/your-org/dashboard-ui/issues
