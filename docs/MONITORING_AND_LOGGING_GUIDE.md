# MM School Management System — Monitoring, Logging & Observability Guide
**Phase 10.4 — Production Observability Architecture**

This guide documents the enterprise-grade monitoring, structured logging, system health probes, real-time metrics collection, alert management, and error tracking implemented in **Phase 10.4**.

---

## 1. Architectural Overview

```
                      +------------------------------------------+
                      |         Incoming HTTP Request            |
                      +------------------------------------------+
                                           |
                                           v
    +-----------------------------------------------------------------------------+
    |                    StructuredLoggingMiddleware                              |
    |  - Extract or generate X-Request-ID (UUIDv4)                                |
    |  - ContextVar tracing (request_id_var)                                      |
    |  - Request parameter sanitization & sensitive data redaction                |
    |  - Duration timer & metrics collection                                      |
    +-----------------------------------------------------------------------------+
               |                                                   |
               v                                                   v
+-------------------------------+               +---------------------------------+
|  Structured Logger & Filters  |               |  SystemMetricsCollector         |
|  - JSON Formatter (ISO 8601)  |               |  - Rolling 1000-sample latency  |
|  - SensitiveDataFilter        |               |  - p50 / p95 / max calculation  |
|  - Rotating log file (10MB/5) |               |  - Real-time 4xx / 5xx tracking |
|  - Optional Sentry DSN hook   |               |  - Slow query / request buffer  |
+-------------------------------+               +---------------------------------+
               |                                                   |
               v                                                   v
       [ logs/school_erp.log ]                         [ AlertManager / Cooldown ]
                                                                   |
                                                                   v
                                                       [ In-App Admin Alerts ]
```

---

## 2. Centralized Structured Logging

### 2.1 File Location & Rotation
- **Log File:** `backend/logs/school_erp.log`
- **Rotation Policy:** `RotatingFileHandler` with 10MB per file, retaining up to 5 historical rotated archives (`school_erp.log.1`, `school_erp.log.2`, etc.).
- **Console Stream:** In development environments (`ENVIRONMENT=development`), formatted logs stream synchronously to `sys.stdout`.

### 2.2 JSON Log Format
Each structured log line adheres to the following JSON schema:
```json
{
  "timestamp": "2026-10-31T20:30:15.123456Z",
  "level": "INFO",
  "logger": "app.core.middleware",
  "request_id": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "method": "GET",
  "path": "/api/v1/students",
  "status_code": 200,
  "duration_ms": 14.85,
  "client_ip": "127.0.0.1",
  "user_id": 12,
  "message": "GET /api/v1/students -> 200 OK (14.85ms)",
  "environment": "production"
}
```

### 2.3 Sensitive Data Redaction
The logger includes an automated `SensitiveDataFilter` that sanitizes records before writing to disk or streaming:
- Redacts keys containing: `password`, `token`, `secret`, `authorization`, `credit_card`, `access_token`, `refresh_token`, `aadhar`, `ssn`.
- Redacts authorization headers (`Bearer eyJ...` -> `Bearer [REDACTED]`).
- Replaces values with mask strings like `[REDACTED]`.

### 2.4 Distributed Tracing via `ContextVar`
Every incoming request receives an `X-Request-ID` header (or generates a new UUIDv4 if omitted). This request identifier is stored in a Python `contextvars.ContextVar`, allowing any downstream service, repository, or database query to log context-aware messages without having to thread the request object through the call stack:
```python
from app.core.logging_config import get_request_id, logger

logger.info("Executing fee invoice recalculation", extra={"invoice_id": 42})
# Automatically outputs "request_id": "<active-request-uuid>"
```

---

## 3. Health & Readiness Probes

The system provides standardized health and readiness endpoints for Docker container orchestrators (Kubernetes, AWS ECS, Docker Compose):

| Endpoint | Probing Type | Authentication | Description |
| :--- | :--- | :--- | :--- |
| `GET /health` | Liveness | Public | Instant 200 OK verifying ASGI event loop responsiveness. |
| `GET /ready` | Readiness | Public | Validates database connectivity (`SELECT 1`) and storage volumes write capability. |
| `GET /api/v1/health` | Liveness | Public | Synonymous with `/health` under API v1 prefix. |
| `GET /api/v1/ready` | Readiness | Public | Detailed readiness check with component breakdown (database, uploads, backups). |

### Sample Readiness Response (`200 OK`):
```json
{
  "status": "ready",
  "checks": {
    "database": {
      "status": "healthy",
      "engine": "sqlite",
      "latency_ms": 1.2
    },
    "storage": {
      "status": "healthy",
      "upload_dir_writable": true
    },
    "backups": {
      "status": "healthy",
      "backup_dir_writable": true
    }
  },
  "timestamp": "2026-10-31T20:30:00Z"
}
```

---

## 4. Real-Time Metrics & Observability Collector

The thread-safe `SystemMetricsCollector` (`backend/app/core/metrics.py`) tracks live operational metrics in-memory without impacting database performance:

- **Request Throughput:** Total requests served, grouped by HTTP method and status code (2xx, 3xx, 4xx, 5xx).
- **Latency Distribution:** Rolling 1000-sample latency buffer calculating instantaneous average and **95th percentile (p95)** response times.
- **Top Endpoints:** Execution counts per route to identify heavy traffic hot spots.
- **Slow Request Buffer:** Captures requests taking longer than 1,000ms (`> 1.0s`) with execution parameters, duration, and correlation ID (capped at 50 entries).
- **Recent Errors Buffer:** Stores recent 4xx/5xx errors and unhandled exceptions with sanitized stack traces and incident IDs.

---

## 5. System Alerting & Notification Engine

The `SystemAlertManager` (`backend/app/services/alert_service.py`) coordinates incident detection and administrator alerts:

### 5.1 Deduplication & Cooldown Architecture
- **Cooldown Window:** 15 minutes (`DEFAULT_COOLDOWN_SECONDS = 900`).
- Prevents notification storms when an underlying issue causes dozens of consecutive error responses.
- Generates an in-app `Notification` record for users holding the `admin` role.

### 5.2 Severity Classifications
- `INFO`: Operational milestones (e.g., successful scheduled backup, integrity check completed).
- `WARNING`: High latency spikes, recurring 4xx errors, or non-critical resource saturation.
- `CRITICAL`: Database disconnection, unhandled 500 exceptions, disk volume exhaustion.

---

## 6. Frontend Observability & Error Ingestion

### 6.1 React Error Boundaries
- **Route Error Boundary:** `frontend/src/app/error.tsx` catches client-side rendering crashes, presents a branded error card with recovery actions ("Try Again", "Go to Dashboard"), displays a unique incident ID, and reports the error stack trace to the backend.
- **Global Error Boundary:** `frontend/src/app/global-error.tsx` catches catastrophic root layout failures.

### 6.2 Client Error Ingestion Endpoint
- `POST /api/v1/monitoring/client-error` receives frontend exception payloads, records them in the structured log with client browser context, and buffers them for administrator review.

### 6.3 System Monitoring Dashboard
- **URL Route:** `/monitoring` (Available in sidebar navigation under "Overview" for Admin users).
- **Features:**
  - Real-time status cards: Database status, active engine, storage usage, uptime, total requests, error rate %, p95 latency.
  - Auto-refresh toggle: Polls metrics every 10 seconds.
  - Manual Database Integrity Check button: Runs on-demand `PRAGMA integrity_check`.
  - Live Recent Errors log and Slow Requests table with correlation IDs for rapid debugging.

---

## 7. Optional External Integrations (Sentry)

External error tracking is completely optional and disabled by default. To enable Sentry error aggregation:
1. Set the following in `backend/.env`:
   ```bash
   SENTRY_DSN="https://your_public_key@sentry.io/your_project_id"
   ENVIRONMENT="production"
   ```
2. The logging subsystem automatically registers Sentry with sensitive data filtering enabled.

---

## 8. Verification & Test Suite

The monitoring architecture has been tested with 100% pass rates:
- **Dedicated Phase 10.4 Test Suite:** `backend/tests/test_phase10_monitoring.py` (8/8 tests passing).
  - Health & readiness probes
  - Correlation `X-Request-ID` generation & propagation
  - Sensitive parameter masking
  - In-memory metrics tracking & latency calculations
  - Admin RBAC enforcement on `/monitoring` endpoints
  - Database PRAGMA integrity verification
  - Alert manager deduplication cooldown
  - Client-side error ingest API
- **Full Backend Test Suite:** 151/151 tests passing.
- **Frontend Production Build:** Verified with `next build`.

