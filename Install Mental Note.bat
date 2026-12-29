@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js is required. Install it from https://nodejs.org then run this again. & pause & exit /b 1)
call npm install || (pause & exit /b 1)
call npm run dist || call npm run dist-safe
for %%f in ("dist\*Setup*.exe") do start "" "%%f"
pause
