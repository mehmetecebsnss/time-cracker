@echo off
title PersonalOS Güncelleme
cd /d "%~dp0"

echo ========================================
echo   PersonalOS Otomatik Guncelleme
echo ========================================
echo.
echo Verilerin korunacak, sadece uygulama guncellenecek.
echo.
pause

echo.
echo [1/5] Tum Electron processleri kapatiliyor...
taskkill /F /IM electron.exe >nul 2>&1
taskkill /F /IM PersonalOS.exe >nul 2>&1
timeout /t 2 >nul

echo [2/5] Eski build dosyalari temizleniyor...
if exist "build\" (
    rmdir /s /q "build\" 2>nul
    if exist "build\" (
        echo UYARI: build klasoru silinemedi. Lutfen manuel silin ve tekrar calistirin.
        pause
        exit /b 1
    )
)

echo [3/5] Electron cache temizleniyor...
if exist "%APPDATA%\PersonalOS\Cache\" rmdir /s /q "%APPDATA%\PersonalOS\Cache\" >nul 2>&1
if exist "%APPDATA%\PersonalOS\GPUCache\" rmdir /s /q "%APPDATA%\PersonalOS\GPUCache\" >nul 2>&1

echo [4/5] Yeni surum icin build aliniyor (React)...
call npm run build
if errorlevel 1 (
    echo.
    echo HATA: Build basarisiz!
    pause
    exit /b 1
)

echo [5/5] Electron paketi olusturuluyor...
call npm run build:electron
if errorlevel 1 (
    echo.
    echo HATA: Electron paketleme basarisiz!
    echo.
    echo Muhtemel sebep: Dosyalar kilitli. 
    echo Cozum: Bilgisayari yeniden baslatin ve tekrar calistirin.
    pause
    exit /b 1
)

echo.
echo ========================================
echo   GUNCELLEME TAMAMLANDI!
echo ========================================
echo.
echo Yeni surum hazir: build\PersonalOS Setup 1.0.0.exe
echo.
echo SONRAKI ADIM:
echo 1. build klasorunu ac
echo 2. "PersonalOS Setup 1.0.0.exe" dosyasini cift tiklayin
echo 3. Kurulum sirasinda "Ustune yaz" secenegini secin
echo 4. Verilerin otomatik olarak korunacak!
echo.
pause
explorer build

