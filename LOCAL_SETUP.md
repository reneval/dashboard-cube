# Local Database Setup Guide

Complete guide for running the Dashboard Platform with **locally installed** PostgreSQL and ClickHouse (no Docker required).

---

## Why Use Local Databases?

- **Better Performance**: Native installations can be faster than Docker
- **Easier Debugging**: Direct access to database tools and logs
- **System Integration**: Integrate with existing database installations
- **Resource Efficiency**: No Docker overhead
- **Development Flexibility**: Use your preferred database GUI tools

---

## Prerequisites

### Required Software

- Node.js 20+
- PostgreSQL 15+
- ClickHouse (latest)
- Redis (optional, can use Docker for Redis only)

---

## Installation Instructions

### 1. Install PostgreSQL

#### macOS (Homebrew)
```bash
brew install postgresql@15
brew services start postgresql@15

# Create database
createdb vulnerabilities
```

#### Ubuntu/Debian
```bash
sudo apt update
sudo apt install postgresql-15
sudo systemctl start postgresql
sudo systemctl enable postgresql

# Create database
sudo -u postgres createdb vulnerabilities
```

#### Windows
1. Download installer from [postgresql.org](https://www.postgresql.org/download/windows/)
2. Run installer (keep default port 5432)
3. Use pgAdmin to create database `vulnerabilities`

#### Verify Installation
```bash
psql --version
# Should output: psql (PostgreSQL) 15.x

# Test connection
psql -U postgres -c '\l'
```

---

### 2. Install ClickHouse

#### macOS (Homebrew)
```bash
brew install clickhouse
brew services start clickhouse

# Or run manually
clickhouse-server --config-file=/opt/homebrew/etc/clickhouse-server/config.xml
```

#### Ubuntu/Debian
```bash
sudo apt-get install -y apt-transport-https ca-certificates dirmngr
sudo apt-key adv --keyserver hkp://keyserver.ubuntu.com:80 --recv 8919F6BD2B48D754

echo "deb https://packages.clickhouse.com/deb stable main" | sudo tee /etc/apt/sources.list.d/clickhouse.list
sudo apt-get update

sudo apt-get install -y clickhouse-server clickhouse-client

sudo systemctl start clickhouse-server
sudo systemctl enable clickhouse-server
```

#### Windows
Use WSL2 or Docker (ClickHouse doesn't have native Windows support)

#### Verify Installation
```bash
clickhouse-client --query "SELECT version()"
# Should output: 25.x.x.x or similar

# Test connection
clickhouse-client
# Should connect to ClickHouse prompt
```

---

### 3. Install Redis (Optional)

If you want to run Redis locally instead of Docker:

#### macOS
```bash
brew install redis
brew services start redis
```

#### Ubuntu/Debian
```bash
sudo apt install redis
sudo systemctl start redis
sudo systemctl enable redis
```

#### Windows
Use WSL2 or keep Redis in Docker

---

## Configuration

### 1. Copy Environment File

```bash
# Use the local database configuration
cp .env.local-example .env

# Edit .env with your actual database credentials
nano .env  # or use your preferred editor
```

### 2. Update Database Credentials

Edit `.env` with your local database settings:

```bash
# PostgreSQL
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_USER=postgres          # Your PostgreSQL username
POSTGRES_PASSWORD=yourpassword  # Your PostgreSQL password
POSTGRES_DB=vulnerabilities

# ClickHouse
CLICKHOUSE_HOST=localhost
CLICKHOUSE_PORT=8123
CLICKHOUSE_PORT_NATIVE=9000
CLICKHOUSE_USER=default         # Usually 'default' for local installations
CLICKHOUSE_PASSWORD=            # Leave empty if no password

# Redis (if local)
REDIS_URL=redis://localhost:6379
REDIS_PASSWORD=                 # Leave empty if no password
```

### 3. Configure ClickHouse User (If Needed)

If you want to use a specific user instead of 'default':

```bash
# Connect to ClickHouse
clickhouse-client

# Create user (in ClickHouse prompt)
CREATE USER admin IDENTIFIED BY 'password';
GRANT ALL ON *.* TO admin WITH GRANT OPTION;
```

Then update `.env`:
```bash
CLICKHOUSE_USER=admin
CLICKHOUSE_PASSWORD=password
```

---

## Database Setup

### Quick Setup (Automated)

```bash
# One command to initialize and seed everything
npm run setup-local
```

This will:
1. Create database if it doesn't exist
2. Initialize schemas
3. Seed sample data

### Step-by-Step Setup

#### 1. Initialize Schemas

```bash
npm run db:init-local
```

This creates all tables in both PostgreSQL and ClickHouse.

#### 2. Seed Sample Data

```bash
npm run db:seed-local
```

This populates databases with realistic sample data.

---

## Verification

### Check PostgreSQL

```bash
# Check if tables exist
psql -U postgres -d vulnerabilities -c "\dt"

# Count records
psql -U postgres -d vulnerabilities -c "
  SELECT 'Organizations' as table, COUNT(*) FROM organizations
  UNION ALL SELECT 'Users', COUNT(*) FROM users
  UNION ALL SELECT 'Dashboards', COUNT(*) FROM dashboards;
"
```

### Check ClickHouse

```bash
# Check if tables exist
clickhouse-client --query "SHOW TABLES FROM analytics"

# Count records
clickhouse-client --query "
  SELECT 'Vulnerabilities', count(*) FROM analytics.vulnerabilities
  UNION ALL SELECT 'Assets', count(*) FROM analytics.assets;
"
```

---

## Running the Application

### 1. Start API Server

```bash
cd packages/api
npm run dev
```

The API will connect to your local databases automatically.

### 2. Start Frontend

```bash
cd packages/dashboard-builder
npm run dev
```

### 3. Start Cube.js (Optional)

If using Cube.js locally:

```bash
cd packages/data-layer
npm run dev
```

Or keep Cube.js in Docker:
```bash
docker compose up cube -d
```

---

## Troubleshooting

### PostgreSQL Connection Error

**Error**: `FATAL: password authentication failed`

**Solution**:
1. Check your password in `.env`
2. Verify PostgreSQL is running: `brew services list` (macOS) or `sudo systemctl status postgresql` (Linux)
3. Check `pg_hba.conf` allows local connections:
   ```bash
   # Find pg_hba.conf location
   psql -U postgres -c "SHOW hba_file"

   # Ensure this line exists:
   # local   all   all   md5
   ```

---

### ClickHouse Connection Error

**Error**: `Connection refused` or `Authentication failed`

**Solution**:
1. Check ClickHouse is running:
   ```bash
   clickhouse-client --query "SELECT 1"
   ```

2. Check ClickHouse HTTP interface:
   ```bash
   curl http://localhost:8123/ping
   # Should return: Ok.
   ```

3. Verify user permissions:
   ```bash
   clickhouse-client --query "SHOW GRANTS FOR default"
   ```

---

### Database Doesn't Exist

**Error**: `database "vulnerabilities" does not exist`

**Solution**:
```bash
# PostgreSQL
createdb -U postgres vulnerabilities

# Or
psql -U postgres -c "CREATE DATABASE vulnerabilities"

# ClickHouse
clickhouse-client --query "CREATE DATABASE analytics"
```

---

### Permission Denied

**Error**: `permission denied for table ...`

**Solution**:
```bash
# PostgreSQL - grant permissions
psql -U postgres -d vulnerabilities -c "
  GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO your_user;
  GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO your_user;
"

# ClickHouse - grant permissions
clickhouse-client --query "GRANT ALL ON analytics.* TO default"
```

---

## Switching Between Docker and Local

You can easily switch between Docker and local databases:

### Use Docker Databases
```bash
# Start Docker containers
npm run docker:up

# Update .env to use Docker hosts
# Then run
npm run setup
```

### Use Local Databases
```bash
# Stop Docker containers (optional)
npm run docker:down

# Update .env to use localhost
# Then run
npm run setup-local
```

---

## Performance Tips

### PostgreSQL Optimization

Add to `postgresql.conf` (find with `SHOW config_file;`):
```conf
shared_buffers = 256MB
effective_cache_size = 1GB
maintenance_work_mem = 64MB
work_mem = 16MB
```

Restart PostgreSQL after changes.

### ClickHouse Optimization

Add to `config.xml` (usually `/etc/clickhouse-server/config.xml`):
```xml
<max_memory_usage>10000000000</max_memory_usage>
<max_threads>4</max_threads>
```

Restart ClickHouse after changes.

---

## GUI Tools Recommendations

### PostgreSQL
- **pgAdmin** - Full-featured PostgreSQL GUI
- **DBeaver** - Universal database tool
- **Postico** (macOS) - Beautiful PostgreSQL client
- **TablePlus** - Modern database client

### ClickHouse
- **DBeaver** - Supports ClickHouse via JDBC
- **DataGrip** (JetBrains) - Professional database IDE
- **Tabix** - Web-based ClickHouse UI
- **ClickHouse CLI** - Built-in command-line interface

---

## Backup and Restore

### PostgreSQL Backup
```bash
# Backup
pg_dump -U postgres vulnerabilities > backup.sql

# Restore
psql -U postgres vulnerabilities < backup.sql
```

### ClickHouse Backup
```bash
# Backup
clickhouse-client --query "BACKUP DATABASE analytics TO Disk('default', 'backup')"

# Or export to SQL
clickhouse-client --query "SELECT * FROM analytics.vulnerabilities" --format=Native > backup.native

# Restore
clickhouse-client --query "RESTORE DATABASE analytics FROM Disk('default', 'backup')"
```

---

## Uninstallation

### macOS (Homebrew)
```bash
brew services stop postgresql@15
brew services stop clickhouse
brew services stop redis

brew uninstall postgresql@15
brew uninstall clickhouse
brew uninstall redis
```

### Ubuntu/Debian
```bash
sudo systemctl stop postgresql
sudo systemctl stop clickhouse-server
sudo systemctl stop redis

sudo apt remove postgresql-15 clickhouse-server redis
```

---

## NPM Scripts Reference (Local)

| Command | Description |
|---------|-------------|
| `npm run db:init-local` | Initialize database schemas |
| `npm run db:seed-local` | Seed sample data |
| `npm run setup-local` | Full automated local setup |

---

## Comparison: Docker vs Local

| Feature | Docker | Local |
|---------|--------|-------|
| **Setup Time** | Fast (download images) | Slower (install packages) |
| **Performance** | Good | Better (native) |
| **Resources** | More RAM usage | Less overhead |
| **Isolation** | Excellent | Shares system resources |
| **Portability** | Excellent | Platform-dependent |
| **Debugging** | Container logs | Direct access |
| **GUI Tools** | Need port forwarding | Direct connection |
| **Best For** | Quick start, CI/CD | Long-term development |

---

## Next Steps

After setup:

1. **Test API**: Run `./test-endpoints.sh`
2. **Explore Data**: Use database GUI tools
3. **Start Developing**: Make changes and see them reflected immediately
4. **Monitor Performance**: Use `pg_stat_activity` (PostgreSQL) or `system.query_log` (ClickHouse)

---

## Additional Resources

- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [ClickHouse Documentation](https://clickhouse.com/docs)
- [Redis Documentation](https://redis.io/docs/)
- Project README: `README.md`
- Developer Guide: `DEVELOPER_GUIDE.md`
- Seeding Guide: `SEEDING.md`

---

## Support

Having issues with local setup?

1. Check database logs:
   - PostgreSQL: `/usr/local/var/log/postgres.log` (macOS) or `/var/log/postgresql/` (Linux)
   - ClickHouse: `/var/log/clickhouse-server/` or check with `journalctl -u clickhouse-server`

2. Verify services are running:
   ```bash
   # macOS
   brew services list

   # Linux
   sudo systemctl status postgresql
   sudo systemctl status clickhouse-server
   ```

3. File an issue: [GitHub Issues](https://github.com/your-org/dashboard-ui/issues)
