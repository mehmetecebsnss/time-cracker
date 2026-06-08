@echo off
title Building Time Operating System
cd /d "%~dp0"

echo ========================================
echo   Time Operating System - Build Script
echo ========================================
echo.

echo Step 1/3: Building React app...
call npm run build
if errorlevel 1 (
    echo ERROR: Build failed!
    pause
    exit /b 1
)

echo.
echo Step 2/3: Packaging Electron app...
call npm run build:electron
if errorlevel 1 (
    echo ERROR: Electron build failed!
    pause
    exit /b 1
)

echo.
echo Step 3/3: Build complete!
echo.
echo Your app is ready in the 'build' folder.
echo Look for the .exe file and create a shortcut to it.
echo.
pause
