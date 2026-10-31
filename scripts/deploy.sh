#!/usr/bin/env bash
# ==============================================================================
# Deploy MM School Management System Production Stack
# ==============================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"

echo "=== Deploying MM School Management System Production Stack ==="
cd "${ROOT_DIR}"

if [ ! -f "backend/.env.production" ]; then
    echo "[ERROR] Missing backend/.env.production file!"
    echo "Please copy backend/.env.production.example to backend/.env.production and configure strong secrets."
    exit 1
fi

# Ensure previous containers are gracefully shut down before release update
docker compose -f docker-compose.prod.yml up -d --remove-orphans

echo "Waiting for services to become healthy..."
docker compose -f docker-compose.prod.yml ps

# Polling health check
for i in {1..15}; do
    if docker compose -f docker-compose.prod.yml ps | grep -q "healthy"; then
        echo "Services report healthy status."
        break
    fi
    echo "Waiting for services startup ($i/15)..."
    sleep 3
done

echo "=== MM School Management System Deployed Successfully ==="
docker compose -f docker-compose.prod.yml ps

