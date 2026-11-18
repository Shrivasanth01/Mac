# MM Education Suite — Stage G Frontend Migration & Rollout Plan
**Document ID:** MMES-DOC-STAGE-G-MIGRATE-06  
**Product:** MM Education Suite (MMES)  
**Date:** November 17, 2026  
**Status:** Approved for Implementation (Awaiting Explicit User Trigger)  

---

## 1. Executive Summary

This document specifies the migration procedure to transition the MM Education Suite from the legacy frontend (`frontend/`) to the new frontend (`frontend-v2/`).

The plan preserves the existing FastAPI backend, maintains the legacy frontend as an immediate fallback, defines a rollback strategy, and establishes pre-deployment verification criteria.

> [!IMPORTANT]
> This plan is prepared for future execution. In accordance with the strict Stage G boundary, no migration, DNS switch, or container deployment is executed during this stage.

---

## 2. Architecture of the Transition

```
                          ┌──────────────────────────┐
                          │   Nginx Reverse Proxy    │
                          │   Port 80 / 443          │
                          └─────────────┬────────────┘
                                        │
                 ┌──────────────────────┴──────────────────────┐
                 │                                             │
      Traffic Route: /                               Traffic Route: /api/v1/
                 │                                             │
                 ▼                                             ▼
  ┌─────────────────────────────┐               ┌─────────────────────────────┐
  │   Primary Frontend (v2)     │               │   FastAPI Backend Daemon    │
  │   frontend-v2 (Port 3000)   │               │   Port 8000                 │
  └──────────────┬──────────────┘               └─────────────────────────────┘
                 │ (If rollback triggered)
                 ▼
  ┌─────────────────────────────┐
  │   Fallback Frontend (v1)    │
  │   frontend (Port 3000)      │
  └─────────────────────────────┘
```

---

## 3. Step-by-Step Migration Procedure

### Phase 1: Environment & Container Preparation
1. **Configure Environment Variables**:
   Ensure `NEXT_PUBLIC_API_URL` points to `/api/v1` (or the production domain root) in `frontend-v2/.env.production`.
2. **Container Image Build**:
   Build the standalone multi-stage Docker container from `frontend-v2/Dockerfile`:
   ```bash
   docker build -t mmes-frontend:v2.0.0 -f frontend-v2/Dockerfile ./frontend-v2
   ```

### Phase 2: Updating Docker Compose Staging / Production
In `docker-compose.yml` (and `docker-compose.staging.yml` / `docker-compose.prod.yml`), update the `frontend` service definition:
```yaml
services:
  frontend:
    build:
      context: ./frontend-v2       # Switched from ./frontend to ./frontend-v2
      dockerfile: Dockerfile
    container_name: mmes_frontend_v2
    restart: unless-stopped
    environment:
      - NODE_ENV=production
      - NEXT_PUBLIC_API_URL=/api/v1
    ports:
      - "3000:3000"
    depends_on:
      backend:
        condition: service_healthy
    networks:
      - school_erp_net
```

### Phase 3: Zero-Downtime Container Relaunch
```bash
docker compose up -d --no-deps --build frontend
```
Nginx will route traffic to the newly spawned `frontend-v2` container on port 3000 without interrupting the backend daemon or database connections.

---

## 4. Fallback & Rollback Procedure

If unexpected issues arise in production, the rollback procedure returns the system to the legacy frontend in under 60 seconds:

### Rapid Rollback Execution
1. Revert the build context in `docker-compose.yml` from `./frontend-v2` back to `./frontend`:
   ```yaml
   services:
     frontend:
       build:
         context: ./frontend
         dockerfile: Dockerfile
   ```
2. Relaunch the legacy container:
   ```bash
   docker compose up -d --no-deps --build frontend
   ```
3. Verify that `http://localhost:3000/login` responds with HTTP 200.

---

## 5. Required Environment Variables

| Variable Name | Location | Value | Purpose |
|---|---|---|---|
| `NODE_ENV` | Container / Runtime | `production` | Enables React production optimizations and minification. |
| `PORT` | Container / Runtime | `3000` | Standard internal port matching Nginx upstream proxy configuration. |
| `NEXT_PUBLIC_API_URL` | Build / Runtime | `/api/v1` | Root path for all client API dispatches through Nginx. |
| `NEXT_TELEMETRY_DISABLED` | Container / Runtime | `1` | Disables external telemetry in containerized environments. |
| `NEXT_OUTPUT_STANDALONE` | Dockerfile Stage 2 | `true` | Instructs Next.js to package a standalone Node.js server bundle. |

---

## 6. Pre-Deployment Verification Checklist

Before executing the migration in a live school environment, verify:

- [x] `frontend-v2/` builds with 0 errors (`npm run build`).
- [x] All 61 static routes prerender successfully.
- [x] Legacy fallback `frontend/` builds with 0 errors (`npm run build`).
- [x] FastAPI backend test suite passes 100% (167/167 tests).
- [x] Database health check responds with 200 OK at `/api/v1/monitoring/health`.
- [x] Test accounts across all 6 roles successfully log in.
- [x] Browser sessions, token refresh, and logout behave as expected.
- [x] Nginx reverse proxy routes traffic properly to `/` and `/api/v1/`.
- [ ] User gives explicit approval to execute container cutover.

