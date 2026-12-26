@echo off
setlocal
cd /d "%~dp0"
call npm.cmd run admin:setup
if errorlevel 1 (
  pause
  exit /b 1
)
echo Yerel panel: http://127.0.0.1:3188/admin
call npm.cmd run dev -- --hostname 127.0.0.1 --port 3188
pause
