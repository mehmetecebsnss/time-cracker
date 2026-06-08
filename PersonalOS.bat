@echo off
title PersonalOS
cd /d "%~dp0"

REM Sessiz başlat - gereksiz mesaj gösterme
if not exist "node_modules\" call npm install >nul 2>&1

REM Cache temizle (her seferinde güncel olsun)
if exist "%APPDATA%\PersonalOS\Cache\" rmdir /s /q "%APPDATA%\PersonalOS\Cache\" >nul 2>&1
if exist "%APPDATA%\PersonalOS\GPUCache\" rmdir /s /q "%APPDATA%\PersonalOS\GPUCache\" >nul 2>&1

REM Development mode - her zaman güncel kod
start "" npm run dev

REM Pencereyi kapat
timeout /t 2 >nul
exit
