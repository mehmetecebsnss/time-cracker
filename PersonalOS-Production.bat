@echo off
title PersonalOS - Production Mode
cd /d "%~dp0"

echo ========================================
echo   PersonalOS - Production Mode
echo ========================================
echo.

REM Check if dist exists
if not exist "dist\" (
    echo Building application for first time...
    call npm run build
    if errorlevel 1 (
        echo Build failed!
        pause
        exit /b 1
    )
)

echo Starting PersonalOS...
echo.

REM Set production mode
set NODE_ENV=production

REM Start Electron directly with dist files
electron .

