@echo off
REM ==============================================================================
REM Healthcheck Probe for MM School Management System (Windows)
REM ==============================================================================
echo === Probing MM School Management System Health ===

powershell -Command "try { $res = Invoke-RestMethod -Uri http://localhost:8000/api/v1/health; $res | ConvertTo-Json -Depth 4 } catch { Write-Host 'Health probe failed:' $_ }"

echo === Health Inspection Completed ===

