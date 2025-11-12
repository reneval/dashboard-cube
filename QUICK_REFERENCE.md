# Quick Reference Guide

## 🚀 Setup Comparison

| Task | Docker | Local |
|------|--------|-------|
| **Prerequisites** | Docker Desktop | PostgreSQL 15+, ClickHouse |
| **Install** | `docker compose up -d` | `brew install postgresql@15 clickhouse` |
| **Configure** | Use `.env` (default) | Copy `.env.local-example` to `.env` |
| **Initialize** | `npm run db:init` | `npm run db:init-local` |
| **Seed Data** | `npm run db:seed` | `npm run db:seed-local` |
| **Full Setup** | `npm run setup` | `npm run setup-local` |

---

## 📝 NPM Scripts Cheatsheet

### Setup Commands

```bash
# Docker (One command to rule them all)
npm run setup              # Start Docker + Init + Seed

# Local (One command)
npm run setup-local        # Init + Seed local databases

# Step by step - Docker
npm run docker:up          # 1. Start containers
npm run db:fix-clickhouse  # 2. Fix ClickHouse auth
npm run db:init            # 3. Initialize schemas
npm run db:seed            # 4. Seed data

# Step by step - Local
npm run db:init-local      # 1. Initialize schemas
npm run db:seed-local      # 2. Seed data
```

### Development Commands

```bash
npm run dev                # Start all services
npm run dev:frontend       # Frontend only (port 5173)
npm run dev:api            # API only (port 3000)
npm run dev:cube           # Cube.js only (port 4000)

npm run build              # Build all packages
npm run lint               # Lint all packages
npm run test               # Run all tests
npm run test:coverage      # Run tests with coverage
```

### Docker Commands

```bash
npm run docker:up          # Start all containers
npm run docker:down        # Stop all containers
npm run docker:ps          # Show container status
npm run docker:logs        # View container logs
```

### Database Commands

```bash
# Docker
npm run db:init            # Initialize schemas
npm run db:seed            # Seed sample data
npm run db:fix-clickhouse  # Fix ClickHouse auth

# Local
npm run db:init-local      # Initialize schemas
npm run db:seed-local      # Seed sample data
```

---

## 🔌 Database Connections

### Docker Databases

```bash
# PostgreSQL
Host: localhost
Port: 5432
User: admin
Password: password
Database: vulnerabilities

# ClickHouse
Host: localhost
HTTP Port: 8123
Native Port: 9000
User: admin
Password: password
Database: analytics

# Redis
Host: localhost
Port: 6379
Password: redis_password
```

### Local Databases

```bash
# PostgreSQL
Host: localhost
Port: 5432
User: postgres (or your username)
Password: (your password)
Database: vulnerabilities

# ClickHouse
Host: localhost
HTTP Port: 8123
Native Port: 9000
User: default (or custom)
Password: (empty or custom)
Database: analytics

# Redis
Host: localhost
Port: 6379
Password: (optional)
```

---

## 🛠️ Direct Database Access

### Docker

```bash
# PostgreSQL
docker exec -it dashboard-postgres psql -U admin -d vulnerabilities

# ClickHouse
docker exec -it dashboard-clickhouse clickhouse-client --user admin --password password

# Redis
docker exec -it dashboard-redis redis-cli
AUTH redis_password
```

### Local

```bash
# PostgreSQL
psql -U postgres -d vulnerabilities

# ClickHouse
clickhouse-client

# Redis
redis-cli
```

---

## 📊 Verify Setup

### Check Services

```bash
# Docker
npm run docker:ps

# Local (macOS)
brew services list

# Local (Linux)
sudo systemctl status postgresql
sudo systemctl status clickhouse-server
sudo systemctl status redis
```

### Check Data

```bash
# PostgreSQL (Docker)
docker exec dashboard-postgres psql -U admin -d vulnerabilities -c "
  SELECT COUNT(*) FROM dashboards;
"

# PostgreSQL (Local)
psql -U postgres -d vulnerabilities -c "
  SELECT COUNT(*) FROM dashboards;
"

# ClickHouse (Docker)
docker exec dashboard-clickhouse clickhouse-client --user admin --password password --query "
  SELECT count(*) FROM analytics.vulnerabilities;
"

# ClickHouse (Local)
clickhouse-client --query "
  SELECT count(*) FROM analytics.vulnerabilities;
"
```

---

## 🐛 Troubleshooting Quick Fixes

### Docker Issues

```bash
# Containers not starting
docker compose down
docker compose up -d

# ClickHouse auth error
npm run db:fix-clickhouse

# View logs
npm run docker:logs

# Restart specific service
docker compose restart postgres
```

### Local Issues

```bash
# PostgreSQL not connecting
# Check if running
brew services list                  # macOS
sudo systemctl status postgresql    # Linux

# Start if stopped
brew services start postgresql@15   # macOS
sudo systemctl start postgresql     # Linux

# ClickHouse not connecting
brew services start clickhouse      # macOS
sudo systemctl start clickhouse-server  # Linux

# Reset local databases
dropdb vulnerabilities && createdb vulnerabilities
clickhouse-client --query "DROP DATABASE analytics; CREATE DATABASE analytics"
npm run db:init-local
```

---

## 🔄 Switching Between Docker and Local

### Switch to Docker

```bash
# 1. Update .env to use Docker hosts
POSTGRES_HOST=localhost
CLICKHOUSE_HOST=localhost
# (ports stay the same)

# 2. Start Docker
npm run docker:up

# 3. Initialize if needed
npm run db:init
npm run db:seed
```

### Switch to Local

```bash
# 1. Stop Docker (optional)
npm run docker:down

# 2. Update .env for local
POSTGRES_USER=postgres
CLICKHOUSE_USER=default
CLICKHOUSE_PASSWORD=

# 3. Initialize
npm run db:init-local
npm run db:seed-local
```

---

## 📍 Port Reference

| Service | Docker Port | Local Port | URL |
|---------|-------------|------------|-----|
| Frontend | - | 5173 | http://localhost:5173 |
| API | - | 3000 | http://localhost:3000 |
| Cube.js | 4000 | 4000 | http://localhost:4000 |
| PostgreSQL | 5432 | 5432 | localhost:5432 |
| ClickHouse HTTP | 8123 | 8123 | http://localhost:8123 |
| ClickHouse Native | 9000 | 9000 | localhost:9000 |
| Redis | 6379 | 6379 | localhost:6379 |

---

## 📚 Documentation Links

| Document | Description |
|----------|-------------|
| [README.md](README.md) | Project overview and quick start |
| [LOCAL_SETUP.md](LOCAL_SETUP.md) | **Detailed local database setup** |
| [SEEDING.md](SEEDING.md) | Database seeding guide |
| [DEVELOPER_GUIDE.md](DEVELOPER_GUIDE.md) | Complete development guide |
| [API.md](API.md) | API documentation |
| [TESTING.md](TESTING.md) | Testing guide |

---

## 🎯 Common Tasks

### Create New Dashboard
```bash
curl -X POST http://localhost:3000/api/dashboards \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name": "My Dashboard", "widgets": []}'
```

### Run Tests
```bash
npm run test                    # All tests
npm run test --workspace=@dashboard/api  # API tests only
npm run test:coverage          # With coverage report
```

### Reset Everything
```bash
# Docker
npm run docker:down
docker volume rm dashboard-ui_postgres_data dashboard-ui_clickhouse_data dashboard-ui_redis_data
npm run setup

# Local
dropdb vulnerabilities && createdb vulnerabilities
clickhouse-client --query "DROP DATABASE analytics; CREATE DATABASE analytics"
npm run setup-local
```

---

## 🆘 Quick Help

**Issue**: Can't connect to database
```bash
# Check if running
npm run docker:ps              # Docker
brew services list             # Local (macOS)

# Check logs
npm run docker:logs            # Docker
tail -f /usr/local/var/log/postgres.log  # Local PostgreSQL (macOS)
```

**Issue**: Port already in use
```bash
# Find process using port
lsof -ti:5432                  # PostgreSQL
lsof -ti:8123                  # ClickHouse
lsof -ti:3000                  # API

# Kill process
kill -9 $(lsof -ti:3000)
```

**Issue**: Fresh start needed
```bash
# Nuclear option - reset everything
npm run docker:down
rm -rf node_modules package-lock.json
npm install
npm run setup
```

---

## 📋 Checklist for New Developers

- [ ] Install Node.js 20+
- [ ] Choose setup method (Docker or Local)
- [ ] Install prerequisites (Docker Desktop OR PostgreSQL + ClickHouse)
- [ ] Clone repository
- [ ] Run `npm install`
- [ ] Copy `.env.example` or `.env.local-example` to `.env`
- [ ] Run `npm run setup` or `npm run setup-local`
- [ ] Verify with `npm run docker:ps` or check local services
- [ ] Start dev servers with `npm run dev`
- [ ] Test API with `./test-endpoints.sh`
- [ ] Read `DEVELOPER_GUIDE.md` for detailed workflows

---

## 🎓 Learning Path

1. **Day 1**: Setup and run the platform
2. **Day 2**: Explore the codebase structure
3. **Day 3**: Read DEVELOPER_GUIDE.md
4. **Day 4**: Make your first contribution
5. **Day 5**: Write tests for your changes

---

**Need more help?** Check the full documentation or file an issue on GitHub!
