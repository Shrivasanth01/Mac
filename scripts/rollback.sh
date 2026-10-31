#!/usr/bin/env bash
# ==============================================================================
# Safe Application Rollback Procedure
# ==============================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"

echo "=== Initiating Emergency Application Rollback ==="
cd "${ROOT_DIR}"

PREVIOUS_TAG="${1:-previous}"

echo "Step 1: Stopping running application containers..."
docker compose -f docker-compose.prod.yml down --timeout 30

echo "Step 2: Reverting container images to tag: ${PREVIOUS_TAG}..."
if docker image inspect "school_erp_backend:${PREVIOUS_TAG}" >/dev/null 2>&1; then
    docker tag "school_erp_backend:${PREVIOUS_TAG}" "school_erp_backend:latest"
    docker tag "school_erp_frontend:${PREVIOUS_TAG}" "school_erp_frontend:latest"
    echo "Images retagged successfully."
fi

echo "Step 3: Restarting services with previous release..."
docker compose -f docker-compose.prod.yml up -d

echo "Step 4: Verifying health status after rollback..."
sleep 5
docker compose -f docker-compose.prod.yml ps

echo "=== Rollback completed ==="

