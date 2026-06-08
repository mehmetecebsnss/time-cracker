@echo off
title PersonalOS - Ilk Kurulum
cd /d "%~dp0"

echo ========================================
echo   PersonalOS - Ilk Kurulum
echo ========================================
echo.
echo Bu script:
echo 1. Bagimliliklari yukler (npm install)
echo 2. Ilk build'i alir
echo 3. Masaustune kisayol olusturur
echo 4. PersonalOS'u baslatir
echo.
echo Tahmini sure: 2-3 dakika
echo.
pause

echo.
echo [1/4] Node.js bagimliliklari yukleniyor...
call npm install
if errorlevel 1 (
    echo HATA: npm install basarisiz!
    pause
    exit /b 1
)

echo.
echo [2/4] Ilk build aliniyor...
call npm run build
if errorlevel 1 (
    echo HATA: Build basarisiz!
    pause
    exit /b 1
)

echo.
echo [3/4] Masaustune kisayol olusturuluyor...
REM VBScript ile kısayol oluştur
echo Set oWS = WScript.CreateObject("WScript.Shell") > CreateShortcut.vbs
echo sLinkFile = "%USERPROFILE%\Desktop\PersonalOS.lnk" >> CreateShortcut.vbs
echo Set oLink = oWS.CreateShortcut(sLinkFile) >> CreateShortcut.vbs
echo oLink.TargetPath = "%~dp0PersonalOS.bat" >> CreateShortcut.vbs
echo oLink.WorkingDirectory = "%~dp0" >> CreateShortcut.vbs
echo oLink.IconLocation = "%~dp0assets\icon.ico" >> CreateShortcut.vbs
echo oLink.Description = "PersonalOS - Time Operating System" >> CreateShortcut.vbs
echo oLink.Save >> CreateShortcut.vbs
cscript //nologo CreateShortcut.vbs >nul 2>&1
del CreateShortcut.vbs

echo.
echo [4/4] PersonalOS baslatiliyor...
start "" "%~dp0PersonalOS.bat"

echo.
echo ========================================
echo   KURULUM TAMAMLANDI!
echo ========================================
echo.
echo - Masaustundeki "PersonalOS" kisayolunu kullanin
echo - Her acilisinizda otomatik guncellenecek
echo - Verileriniz korunacak
echo.
echo PersonalOS acildi! Bu pencereyi kapatabilirsiniz.
timeout /t 5
exit

