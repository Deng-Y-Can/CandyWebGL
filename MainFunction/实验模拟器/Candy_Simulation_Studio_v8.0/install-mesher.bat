@echo off
cd /d "%~dp0"
python -m pip install -r backend\requirements.txt gmsh==4.15.2
pause
