# MM School Management System — Staging Deployment Guide
**Stage 11: Staging Architecture, Multi-Container Orchestration & UAT Deployment**

---

## 1. Overview & Purpose

The staging environment provides an exact, production-identical multi-container deployment designed for User Acceptance Testing (UAT), security verification, and release rehearsal.

```
                              [ Client / Browser ]
                                       |
                                       | Port 8080 (HTTP)
                                       v
                     +-----------------------------------+
                     |  Staging Nginx Reverse Proxy      |
                     |  (school_erp_staging_proxy)       |
                     +-----------------------------------+
                            |                     |
           /api/v1/*, /docs |                     | /* (UI Pages)
                            v                     v
    +--------------------------------+   +----------------------------------+
    | Staging Backend (FastAPI ASGI) |   | Staging Frontend (Next.js Stand.)|
    | (school_erp_staging_backend)   |   | (school_erp_staging_frontend)    |
    +--------------------------------+   +----------------------------------+
                   |
                   | PostgreSQL Port 5432 (Internal Docker Network)
                   v
    +--------------------------------+
    | Staging Database (Postgres 16) |
    | (school_erp_staging_postgres)  |
    +--------------------------------+
```

---

## 2. Key Staging Characteristics & Isolation Guarantees

1. **Strict Data Isolation:**
   - Staging utilizes its own isolated PostgreSQL 16 database (`school_erp_staging`).
   - Staging never connects to, reads from, or writes to the live production SQLite database (`school_erp.db`).
2. **Dedicated Named Volumes:**
   - Database storage: `staging_postgres_data`
   - File uploads: `staging_uploads`
   - Automated backups: `staging_backups`
3. **Dedicated Port Mapping:**
   - Reverse proxy exposes host port **`8080`** (`http://localhost:8080`), avoiding any port contention with development (`3000`/`8000`) or production (`80`/`443`).
4. **Mocked Communication:**
   - Email (`EMAIL_DEV_MODE=True`) and SMS (`SMS_DEV_MODE=True`) are isolated to prevent outbound communication to real parents or students during testing.

---

## 3. Prerequisites

- Docker Engine 24.0+ and Docker Compose v2.20+
- Host operating system: Linux (Ubuntu 22.04 LTS / Debian 12 recommended) or Windows with Docker Desktop
- Minimum resources: 2 CPU cores, 4GB RAM, 10GB free disk space

---

## 4. Staging Configuration Files

| File | Purpose |
| :--- | :--- |
| `docker-compose.staging.yml` | Multi-container stack definition (Proxy, Backend, Frontend, Postgres). |
| `backend/.env.staging` | Backend staging environment parameters, credentials, and mock adapters. |
| `docker/nginx/nginx.staging.conf` | Staging reverse proxy routing for API, docs, and UI on port 8080. |

---

## 5. Deployment Commands

### 5.1 Launch the Staging Stack
```bash
# Build and start staging containers in detached mode
docker compose -f docker-compose.staging.yml up -d --build
```

### 5.2 Verify Container Health Status
```bash
# Inspect container health states
docker compose -f docker-compose.staging.yml ps
```
*Expected status for all 4 containers (`proxy`, `backend`, `frontend`, `db`): `healthy`.*

### 5.3 View Live Logs
```bash
# Follow logs across all staging services
docker compose -f docker-compose.staging.yml logs -f

# Follow backend logs specifically
docker compose -f docker-compose.staging.yml logs -f staging_backend
```

---

## 6. Staging Access Points & Pre-Seeded UAT Accounts

Once launched, access the staging platform via:
- **Web Application Portal:** [http://localhost:8080](http://localhost:8080)
- **Interactive API Documentation:** [http://localhost:8080/docs](http://localhost:8080/docs)
- **Nginx Health Check:** [http://localhost:8080/nginx-health](http://localhost:8080/nginx-health)

### Pre-Configured UAT Test Accounts

| Persona / Role | Username | Password | Intended Workflow / Test Scope |
| :--- | :--- | :--- | :--- |
| **School Administrator** | `admin` | `admin123` | Institutional settings, classes, sections, monitoring, backups. |
| **Principal** | `principal` | `principal123` | Academic supervision, exam schedules, staff timetables. |
| **Educator / Teacher** | `teacher` | `teacher123` | Attendance submission, CBSE marks entry, homework. |
| **Student** | `student` | `student123` | Student portal, report cards, attendance calendar, timetable. |
| **Parent / Guardian** | `parent` | `parent123` | Parent portal, multi-child overview, fees, announcements. |
| **Accountant / Finance** | `accountant` | `accountant123` | Fee structures, invoice issuance, offline receipts, ledgers. |

---

## 7. Staging Backup & Disaster Recovery Verification

### 7.1 Trigger On-Demand Staging Backup
```bash
# Execute backup script within staging backend container
docker compose -f docker-compose.staging.yml exec staging_backend python -c "
from app.services.backup_service import backup_service
res = backup_service.create_backup(backup_type='staging_uat', triggered_by='uat_operator')
print('Backup created:', res['filename'], 'SHA-256:', res['sha256'])
"
```

### 7.2 Verify Backup File Integrity
```bash
docker compose -f docker-compose.staging.yml exec staging_backend python -c "
from app.services.backup_service import backup_service
backups = backup_service.list_backups()
print('Latest backup validation:', backup_service.verify_backup_integrity(backups[0]['filename']))
"
```

---

## 8. Failure Recovery & Container Restart Testing

To test automated self-healing and recovery:
```bash
# Simulate unexpected backend container crash
docker compose -f docker-compose.staging.yml restart staging_backend

# Verify recovery via health probes
curl -f http://localhost:8080/api/v1/health
```

---

## 9. Rollback & Teardown

### 9.1 Graceful Staging Shutdown
```bash
# Stop containers preserving persistent volumes
docker compose -f docker-compose.staging.yml down
```

### 9.2 Complete Staging Teardown (Purge staging data)
```bash
# Stop containers and remove staging volumes
docker compose -f docker-compose.staging.yml down -v
```
*(Notice: Purging staging volumes does not affect production or development databases).*

---

## 10. Troubleshooting Checklist

| Issue | Root Cause | Solution |
| :--- | :--- | :--- |
| **Port 8080 in use** | Another local service is bound to port 8080 | Update the port mapping in `docker-compose.staging.yml` (e.g. `8085:80`). |
| **Backend unhealthy** | Database initialization in progress | Allow up to 30 seconds for PostgreSQL 16 to complete initialization. |
| **Login returns 401** | Using production credentials in staging | Use the documented synthetic UAT credentials above. |
| **CORS Rejected** | Accessing via non-whitelisted IP or domain | Add the origin URL to `BACKEND_CORS_ORIGINS` in `backend/.env.staging`. |

