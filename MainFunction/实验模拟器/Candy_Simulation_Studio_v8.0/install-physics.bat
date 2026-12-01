@echo off
cd /d "%~dp0"
call npm install --no-audit --no-fund
if errorlevel 1 goto failed
node backend/install-rapier.mjs
if errorlevel 1 goto failed
echo Rapier installed. Open the scene editor and select WASM mode.
pause
exit /b 0
:failed
echo Installation failed. JS basic mode remains available.
pause
exit /b 1
