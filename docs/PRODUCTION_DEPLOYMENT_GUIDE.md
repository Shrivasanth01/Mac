# MM School Management System (School ERP) — Production Deployment & Infrastructure Guide

## 1. System Architecture Overview

The MM School Management System is designed as a secure, high-concurrency, containerized multi-tier application.

```
+-----------------------------------------------------------------------------------+
|                            INTERNET CLIENT TRAFFIC                                |
+-----------------------------------------------------------------------------------+
                                          |
                         HTTP (Port 80) -> 301 Redirect to HTTPS
                         HTTPS (Port 443) [TLS 1.2 / 1.3 Strict Ciphers]
                                          |
                                          v
+-----------------------------------------------------------------------------------+
|                        REVERSE PROXY (Nginx 1.27 Alpine)                          |
|  - TLS Termination, Request Sanitization, and Response Gzip Compression           |
|  - 15MB Request Payload Cap (Defends against resource exhaustion DoS)             |
|  - Security Headers (HSTS, CSP, X-Frame-Options: DENY, X-Content-Type: nosniff)  |
+-----------------------------------------------------------------------------------+
                  |                                               |
                  | /api/v1/*, /docs, /redoc                      | / (All Next.js UI Pages)
                  v                                               v
+------------------------------------+         +------------------------------------+
|    BACKEND API (FastAPI)           |         |    FRONTEND UI (Next.js 16)        |
| - Python 3.12-slim                 |         | - Node 20-alpine                   |
| - Gunicorn + UvicornWorker (Multi) |         | - Standalone minimal runner (<120MB)|
| - Non-root user: appuser (uid 1001)|         | - Non-root user: nextjs (uid 1001) |
| - Sliding-window Rate Limiter      |         | - Healthcheck: GET /login          |
| - Deep Healthcheck: /api/v1/health |         | - Internal Port: 3000              |
| - Internal Port: 8000              |         +------------------------------------+
+------------------------------------+
                  |
                  | Private Network: school_erp_internal
                  | (Port 5432 is strictly internal, NEVER exposed to host)
                  v
+------------------------------------+
|    DATABASE (PostgreSQL 16)        |
| - Image: postgres:16-alpine        |
| - Volume: postgres_data            |
| - Connection Pool: QueuePool       |
|   (pool_size=20, max_overflow=10)  |
| - Healthcheck: pg_isready          |
+------------------------------------+
```

---

## 2. Container Configuration

### 2.1 Backend Container (`backend/Dockerfile`)
- **Base Image**: `python:3.12-slim`.
- **Security Context**: Runs under dedicated non-root user `appuser:appgroup` (UID/GID 1001).
- **Process Manager**: Gunicorn multi-worker ASGI server with `uvicorn.workers.UvicornWorker`.
- **Worker Concurrency**: Calculated dynamically based on available vCPUs:
  $$\text{workers} = \min(\max(2 \times \text{CPUs} + 1, 2), 8)$$
- **Healthcheck**: Probes `http://localhost:8000/api/v1/health` every 30 seconds.
- **Entrypoint**: `backend/entrypoint.sh` validates PostgreSQL connectivity, verifies production `SECRET_KEY` entropy, and sets directory permissions.

### 2.2 Frontend Container (`frontend/Dockerfile`)
- **Base Image**: `node:20-alpine`.
- **Multi-Stage Build**:
  - `deps`: Installs cached production dependencies.
  - `builder`: Compiles Next.js with standalone mode enabled (`NEXT_OUTPUT_STANDALONE=true`).
  - `runner`: Lightweight Alpine runner copying only `.next/standalone`, `.next/static`, and `public`.
- **Security Context**: Runs under non-root user `nextjs:nodejs` (UID/GID 1001).
- **Healthcheck**: Probes `http://localhost:3000/login` every 30 seconds.

### 2.3 Reverse Proxy Container (`docker/nginx/nginx.conf`)
- Routes API traffic (`/api/v1/`), Swagger UI (`/docs`), and OpenAPI schemas to FastAPI.
- Routes UI pages (`/`) to Next.js.
- Enforces 15MB request payload limit (`client_max_body_size 15M;`).
- Injects HTTP security headers on all responses.

---

## 3. Environment Configuration & Secret Management

Copy the production template before deploying:
```bash
cp backend/.env.production.example backend/.env.production
```

### Essential Production Variables (`backend/.env.production`):

| Variable | Requirement | Description |
|---|---|---|
| `ENVIRONMENT` | `production` | Enables strict secret validation and CORS origin restrictions |
| `SECRET_KEY` | $\ge 32$ chars | Cryptographic key for signing JWTs. Generate with `openssl rand -hex 32` |
| `POSTGRES_DB` | e.g. `school_erp` | PostgreSQL production database name |
| `POSTGRES_USER` | e.g. `school_erp_user` | PostgreSQL application user |
| `POSTGRES_PASSWORD` | Strong password | PostgreSQL database user password |
| `DATABASE_URL` | `postgresql://...` | Full connection URI matching credentials |
| `BACKEND_CORS_ORIGINS` | JSON string array | List of authorized client domains e.g. `["https://school.domain.edu.in"]` |
| `UPLOAD_DIR` | `/app/uploads` | Path to persistent document storage directory |
| `BACKUP_DIR` | `/app/backups` | Path to persistent database backup snapshots |
| `BACKUP_RETENTION_DAYS`| `14` | Automatic purge threshold for old backup snapshots |

> [!CAUTION]
> In `production` mode, the backend will refuse to start if `SECRET_KEY` is set to the development default or is shorter than 32 characters.

---

## 4. Database Setup & Dual-Architecture

The MM School Management System features a dual-database architecture:
- **Local Development / Pytest**: Default SQLite engine with WAL journaling (`PRAGMA journal_mode=WAL`), foreign key enforcement (`PRAGMA foreign_keys=ON`), and online atomic backups (`sqlite3.Connection.backup()`).
- **Production Deployment**: PostgreSQL 16 managed via `SQLAlchemy` and `QueuePool` with:
  - `POSTGRES_POOL_SIZE = 20`
  - `POSTGRES_MAX_OVERFLOW = 10`
  - `pool_pre_ping = True` (detects stale/dropped connections)
  - `pool_recycle = 1800` (recycles connections every 30 minutes)

### Safe Migration from SQLite to PostgreSQL
A dedicated migration utility is included in `backend/scripts/migrate_sqlite_to_pg.py`:
```bash
# 1. Run dry-run audit (verifies tables and record counts without writing to Postgres)
python backend/scripts/migrate_sqlite_to_pg.py --sqlite-path backend/school_erp.db --dry-run

# 2. Execute migration with financial sum verification
python backend/scripts/migrate_sqlite_to_pg.py \
  --sqlite-path backend/school_erp.db \
  --pg-url "postgresql://school_erp_user:password@localhost:5432/school_erp" \
  --execute
```

---

## 5. HTTPS & SSL/TLS Configuration

### 5.1 Let's Encrypt / Certbot Setup
When a public domain (e.g. `erp.myschool.edu.in`) is assigned:
1. Point your domain DNS `A` record to your server's public IP.
2. Provision certificates via Certbot:
   ```bash
   certbot certonly --webroot -w /var/www/certbot -d erp.myschool.edu.in
   ```
3. Map certificates to the Nginx volume:
   - `/etc/letsencrypt/live/erp.myschool.edu.in/fullchain.pem` $\rightarrow$ `nginx_certs/fullchain.pem`
   - `/etc/letsencrypt/live/erp.myschool.edu.in/privkey.pem` $\rightarrow$ `nginx_certs/privkey.pem`
4. Uncomment the HTTPS server block in [`docker/nginx/nginx.conf`](file:///c:/Users/shriv/Documents/mm%20school/MM%20Management/docker/nginx/nginx.conf) and reload Nginx:
   ```bash
   docker compose -f docker-compose.prod.yml exec reverse-proxy nginx -s reload
   ```

---

## 6. Secure File Storage Architecture

File uploads are managed by [`StorageService`](file:///c:/Users/shriv/Documents/mm%20school/MM%20Management/backend/app/services/storage_service.py) with defense-in-depth protections:
1. **Isolated Categories**:
   - `uploads/admissions/`: Student admission files and certificates.
   - `uploads/students/`: General student documents and medical notes.
   - `uploads/profiles/`: Staff and student avatar photos.
   - `uploads/report_cards/`: Generated academic report card PDFs.
   - `uploads/exports/`: Excel/CSV statistical export reports.
2. **Path Traversal Defense**: All file paths are strictly bounded using `os.path.realpath` checks to prevent `../` directory traversal attacks.
3. **MIME-Type Whitelisting**: Prohibits executable scripts (`.exe`, `.sh`, `.php`, `.js`), allowing only safe documents (`PDF`, `DOCX`, `XLSX`, `CSV`) and images (`JPG`, `PNG`, `WEBP`).
4. **Access Control**: Uploaded private documents can **only** be downloaded via authenticated API endpoints (`/api/v1/storage/{path}`), ensuring private student records are never exposed publicly.

---

## 7. Deployment Commands

### Build Container Images:
```bash
# Linux/macOS
./scripts/build.sh

# Windows
scripts\build.bat
```

### Launch Production Stack:
```bash
# Linux/macOS
./scripts/deploy.sh

# Windows
scripts\deploy.bat
```

### View Live Container Logs:
```bash
docker compose -f docker-compose.prod.yml logs -f
# Or inspect specific service:
docker compose -f docker-compose.prod.yml logs -f backend
```

### Stop Services Gracefully:
```bash
docker compose -f docker-compose.prod.yml down
```

---

## 8. Backup & Restore Procedures

### 8.1 Execute Immediate Atomic Backup
```bash
# Via script:
./scripts/backup.sh  # (or scripts\backup.bat on Windows)

# Or via API (Admin role required):
curl -X POST http://localhost/api/v1/backups \
  -H "Authorization: Bearer <ADMIN_JWT>"
```
Backups compute an online atomic snapshot, SHA-256 cryptographic checksum, record count statistics, and write a `.meta.json` sidecar.

### 8.2 Verify Backup Integrity
```bash
curl -X POST http://localhost/api/v1/backups/school_erp_backup_20261031_180000.db/verify \
  -H "Authorization: Bearer <ADMIN_JWT>"
```

### 8.3 Safe Sandboxed Restore Simulation
Before restoring a snapshot onto live storage, verify it in an isolated temporary connection:
```bash
curl -X POST http://localhost/api/v1/backups/school_erp_backup_20261031_180000.db/simulate-restore \
  -H "Authorization: Bearer <ADMIN_JWT>"
```

---

## 9. Rollback & Disaster Recovery Procedures

If a newly deployed release exhibits unexpected runtime issues, execute the rollback script:
```bash
# Revert to previous container image tag
./scripts/rollback.sh previous
```

The rollback routine:
1. Gracefully drains connections from active containers (30s timeout).
2. Tags and activates the prior known-healthy image tag.
3. Restarts the multi-container stack.
4. Executes healthcheck verification.

---

## 10. Pre-Flight Checklist Before Public Deployment

Ensure the following tasks are completed before exposing the application to public internet traffic:

- [ ] Generated a cryptographically random `SECRET_KEY` ($\ge 32$ characters).
- [ ] Replaced all default passwords in `backend/.env.production`.
- [ ] Configured valid `BACKEND_CORS_ORIGINS` with institutional domain names.
- [ ] Ensured PostgreSQL port 5432 is not mapped or published to the host machine.
- [ ] Configured valid SMTP credentials for multi-channel email alerts.
- [ ] Pointed DNS `A` records to production server and obtained SSL certificates.
- [ ] Verified healthcheck returns HTTP 200 OK via `./scripts/healthcheck.sh`.
- [ ] Completed an atomic baseline backup prior to go-live.

