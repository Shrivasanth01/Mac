#!/usr/bin/env bash
# ==============================================================================
# Build MM School Management System Production Container Images
# ==============================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"

echo "=== Building MM School Management System Production Containers ==="
cd "${ROOT_DIR}"

# Build all production container images using docker-compose.prod.yml
docker compose -f docker-compose.prod.yml build --no-cache

echo "=== Container images built successfully ==="
docker images | grep school_erp || true

