@echo off
setlocal
cd /d "%~dp0"
echo Open http://127.0.0.1:8000/index.html in your browser.
where py >nul 2>&1
if %errorlevel%==0 (
  py -3 -m http.server 8000 --bind 127.0.0.1
) else (
  python -m http.server 8000 --bind 127.0.0.1
)
pause
