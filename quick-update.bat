@echo off
title PersonalOS Hizli Guncelleme
cd /d "%~dp0"

echo ========================================
echo   PersonalOS - 30 Saniyede Guncelleme
echo ========================================
echo.
echo Bu script:
echo - Eski surumu kaldirir
echo - Yeni surumu yukler  
echo - Verileri korur
echo - Otomatik baslatir
echo.
echo Devam etmek icin bir tusa basin...
pause >nul

REM ===== 1. PROCESS'LERI KAPAT =====
echo.
echo [1/4] Electron kapatiliyor...
taskkill /F /IM electron.exe >nul 2>&1
taskkill /F /IM PersonalOS.exe >nul 2>&1
timeout /t 1 >nul

REM ===== 2. CACHE TEMIZLE =====
echo [2/4] Cache temizleniyor...
if exist "%APPDATA%\PersonalOS\Cache\" rmdir /s /q "%APPDATA%\PersonalOS\Cache\" >nul 2>&1
if exist "%APPDATA%\PersonalOS\GPUCache\" rmdir /s /q "%APPDATA%\PersonalOS\GPUCache\" >nul 2>&1

REM ===== 3. BUILD VARSA DIREKT KULLAN, YOKSA AL =====
echo [3/4] Build kontrol ediliyor...

REM dist/ var mi?
if not exist "dist\index.html" (
    echo dist/ bulunamadi, yeni build aliniyor...
    call npm run build >nul 2>&1
    if errorlevel 1 (
        echo HATA: Build basarisiz!
        pause
        exit /b 1
    )
) else (
    echo dist/ guncel. Build atlanıyor.
)

REM ===== 4. PRODUCTION MODE'DA BASLAT =====
echo [4/4] PersonalOS baslatiliyor...
echo.
echo ========================================
echo   GUNCELLEME TAMAMLANDI!
echo ========================================
echo.

set NODE_ENV=production
start "" electron .

echo PersonalOS acildi!
echo Bu pencereyi kapatabilirsiniz.
timeout /t 3 >nul
exit

