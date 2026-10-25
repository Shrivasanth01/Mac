@echo off
echo ===================================================
echo   School Management System - Premium School ERP
echo   Starting Backend (port 8000) and Frontend (port 3000)...
echo ===================================================
start "School ERP Backend (FastAPI)" cmd /c "start-backend.bat"
start "School ERP Frontend (Next.js)" cmd /c "start-frontend.bat"
echo Services launched!
echo Access ERP at: http://localhost:3000
echo Backend API at: http://localhost:8000/api/v1/docs
