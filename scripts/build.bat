@echo off
REM ==============================================================================
REM Build MM School Management System Production Container Images (Windows)
REM ==============================================================================
echo === Building MM School Management System Production Containers ===
cd /d "%~dp0\.."

docker compose -f docker-compose.prod.yml build --no-cache
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Docker build failed.
    exit /b %ERRORLEVEL%
)

echo === Container images built successfully ===
docker images

