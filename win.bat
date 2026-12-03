@echo off
chcp 65001 >nul
title Personal Workbench Launcher

echo ==============================================
echo            Personal Workbench
echo   Double-click to start.  Run again = restart.
echo ==============================================
echo.

where node >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Node.js not found. Install Node.js first, then read README.md
    pause
    exit /b 1
)

cd /d "%~dp0"
node scripts\start.mjs

echo.
echo Services stopped. Press any key to close.
pause
