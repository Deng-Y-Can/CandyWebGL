@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
 echo Install Node.js 20+ or run python -m http.server 8080 --bind 127.0.0.1
 pause
 exit /b 1
)
node server.mjs
pause
