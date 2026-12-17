@echo off
setlocal
cd /d "%~dp0"
echo Kami Castle - dialogue local. Fermer cette fenetre arrete la maison.
if /I "%~1"=="rapide" set "KAMI_RAPIDE=1"
node scripts\lancer-planetes.mjs
if errorlevel 1 pause
