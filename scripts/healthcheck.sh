#!/usr/bin/env bash
# ==============================================================================
# Healthcheck Probe for MM School Management System
# ==============================================================================
set -euo pipefail

TARGET_HOST="${1:-http://localhost}"

echo "=== Probing MM School Management System Health at ${TARGET_HOST} ==="

echo "1. Checking Nginx Reverse Proxy / Health probe..."
curl -s -o /dev/null -w "%{http_code}\n" "${TARGET_HOST}/nginx-health" || echo "Nginx probe failed"

echo "2. Checking Deep Backend & Database Health..."
curl -s "${TARGET_HOST}/api/v1/health" | python3 -m json.tool || curl -s "http://localhost:8000/api/v1/health" | python3 -m json.tool

echo ""
echo "=== Health Inspection Completed ==="

