@echo off
cd /d "%~dp0"
python -m pip install -r backend\requirements.txt
if errorlevel 1 (
  echo CAD dependency install failed. See README.md.
  pause
  exit /b 1
)
echo STEP and IGES kernel installed. For IFC, run: python -m pip install ifcopenshell
pause
