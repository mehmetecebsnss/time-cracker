@echo off
title Building PersonalOS
cd /d "%~dp0"

echo ========================================
echo   Building PersonalOS for Production
echo ========================================
echo.

echo Step 1/2: Building React application...
call npm run build
if errorlevel 1 (
    echo.
    echo ERROR: Build failed!
    pause
    exit /b 1
)

echo.
echo Step 2/2: Packaging Electron application...
call npm run build:electron
if errorlevel 1 (
    echo.
    echo ERROR: Electron packaging failed!
    pause
    exit /b 1
)

echo.
echo ========================================
echo   BUILD SUCCESSFUL!
echo ========================================
echo.
echo Your PersonalOS application is ready!
echo Location: build\PersonalOS Setup.exe
echo.
echo You can now:
echo 1. Run the installer from build folder
echo 2. Install PersonalOS on your computer
echo 3. Create desktop shortcut during installation
echo.
pause
