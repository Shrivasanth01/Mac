#!/usr/bin/env bash
# ==============================================================================
# Execute Safe Atomic Database Backup (Containerized or Local)
# ==============================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"

echo "=== Initiating MM School Management System Safe Backup ==="
cd "${ROOT_DIR}"

if command -v docker &> /dev/null && docker compose -f docker-compose.prod.yml ps | grep -q "school_erp_backend"; then
    echo "Executing backup inside production backend container..."
    docker compose -f docker-compose.prod.yml exec -T backend python3 -c "
from app.services.backup_service import backup_service
res = backup_service.create_backup(backup_type='cli_manual', triggered_by='operator')
print('Backup created:', res['filename'], 'SHA-256:', res['sha256'])
"
else
    echo "Executing local backup via python environment..."
    python3 -c "
import sys, os
sys.path.insert(0, 'backend')
from app.services.backup_service import backup_service
res = backup_service.create_backup(backup_type='cli_local', triggered_by='operator')
print('Backup created:', res['filename'], 'SHA-256:', res['sha256'])
"
fi

echo "=== Backup Routine Completed ==="

