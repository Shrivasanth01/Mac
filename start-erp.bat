@echo off
title MM School Management System (School ERP)
echo ===================================================
echo   MM School Management System - Premium School ERP
echo   Starting Backend (port 8000) and Frontend (port 3000)...
echo ===================================================

REM Launch FastAPI Backend in a separate window
start "School ERP - FastAPI Backend" cmd /k "cd /d ""%~dp0backend"" && call venv\Scripts\activate.bat && python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload"

REM Launch Next.js Frontend in a separate window
start "School ERP - Next.js Frontend" cmd /k "cd /d ""%~dp0frontend"" && npm run dev"

echo.
echo ===================================================
echo   Services launched successfully!
echo   - Web Application: http://localhost:3000
echo   - Backend API Docs: http://localhost:8000/api/v1/docs
echo ===================================================
echo.
timeout /t 5 >nul
