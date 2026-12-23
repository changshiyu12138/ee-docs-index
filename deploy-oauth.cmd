@echo off
cd /d "%~dp0"
powershell -ExecutionPolicy Bypass -File "%~dp0worker\setup.ps1"
echo.
pause
