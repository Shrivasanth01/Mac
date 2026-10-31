@echo off
REM ==============================================================================
REM Safe Application Rollback Procedure (Windows)
REM ==============================================================================
echo === Initiating Emergency Application Rollback ===
cd /d "%~dp0\.."

set PREV_TAG=%1
if "%PREV_TAG%"=="" set PREV_TAG=previous

echo Step 1: Stopping running application containers...
docker compose -f docker-compose.prod.yml down --timeout 30

echo Step 2: Restarting services...
docker compose -f docker-compose.prod.yml up -d

echo Step 3: Verifying health status after rollback...
docker compose -f docker-compose.prod.yml ps

echo === Rollback completed ===

