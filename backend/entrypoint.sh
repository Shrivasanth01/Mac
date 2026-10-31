#!/bin/sh
set -e

echo "[ENTRYPOINT] Initializing MM School Management System backend container..."

# 1. Database readiness check (if PostgreSQL is configured)
if echo "$DATABASE_URL" | grep -q "postgresql://"; then
    echo "[ENTRYPOINT] Detected PostgreSQL connection string. Verifying database connectivity..."
    python3 - << 'EOF'
import sys
import time
import os
from sqlalchemy import create_engine, text

db_url = os.getenv("DATABASE_URL")
max_retries = int(os.getenv("DB_WAIT_RETRIES", "30"))
retry_interval = int(os.getenv("DB_WAIT_INTERVAL", "2"))

for attempt in range(1, max_retries + 1):
    try:
        engine = create_engine(db_url, pool_pre_ping=True)
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        print(f"[ENTRYPOINT] Database connected successfully on attempt {attempt}.")
        sys.exit(0)
    except Exception as e:
        print(f"[ENTRYPOINT] Attempt {attempt}/{max_retries}: Database not ready yet ({e}). Retrying in {retry_interval}s...")
        time.sleep(retry_interval)

print("[ENTRYPOINT] ERROR: Timed out waiting for database connection.")
sys.exit(1)
EOF
fi

# 2. Ensure application directories exist with proper write permissions
mkdir -p "${UPLOAD_DIR:-/app/uploads}"
mkdir -p "${BACKUP_DIR:-/app/backups}"

# 3. Startup validation for production
if [ "$ENVIRONMENT" = "production" ]; then
    echo "[ENTRYPOINT] Validating production security configuration..."
    python3 - << 'EOF'
import sys
import os
from app.core.config import settings

if settings.SECRET_KEY == "super-secret-jwt-key-school-erp-2026-production-ready" or len(settings.SECRET_KEY) < 32:
    print("[ENTRYPOINT] CRITICAL ERROR: Insecure SECRET_KEY configured in production!", file=sys.stderr)
    sys.exit(1)

print("[ENTRYPOINT] Production security checks passed.")
EOF
fi

echo "[ENTRYPOINT] Executing service command: $@"
exec "$@"

