@echo off
title School ERP - Backend
echo Starting School ERP FastAPI Backend...
cd /d "%~dp0..\backend"
call venv\Scripts\activate.bat
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
pause
