@echo off
REM ==============================================================================
REM Execute Safe Atomic Database Backup (Windows)
REM ==============================================================================
echo === Initiating MM School Management System Safe Backup ===
cd /d "%~dp0\..\backend"

if exist "venv\Scripts\python.exe" (
    venv\Scripts\python.exe -c "from app.services.backup_service import backup_service; res = backup_service.create_backup(backup_type='cli_local', triggered_by='operator'); print('Backup created:', res['filename'], 'SHA-256:', res['sha256'])"
) else (
    python -c "from app.services.backup_service import backup_service; res = backup_service.create_backup(backup_type='cli_local', triggered_by='operator'); print('Backup created:', res['filename'], 'SHA-256:', res['sha256'])"
)

echo === Backup Routine Completed ===

