@echo off
REM ==============================================================================
REM Deploy MM School Management System Production Stack (Windows)
REM ==============================================================================
echo === Deploying MM School Management System Production Stack ===
cd /d "%~dp0\.."

if not exist "backend\.env.production" (
    echo [ERROR] Missing backend\.env.production file!
    echo Please copy backend\.env.production.example to backend\.env.production and configure strong secrets.
    exit /b 1
)

docker compose -f docker-compose.prod.yml up -d --remove-orphans
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Deployment failed.
    exit /b %ERRORLEVEL%
)

echo === Services Status ===
docker compose -f docker-compose.prod.yml ps

