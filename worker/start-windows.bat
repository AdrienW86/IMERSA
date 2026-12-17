@echo off
rem Lance le programme de calcul Immersa et le relance s'il s'arrête.
cd /d "%~dp0"
:loop
python immersa_worker.py
echo Programme arrete, redemarrage dans 30 secondes...
timeout /t 30 /nobreak >nul
goto loop
