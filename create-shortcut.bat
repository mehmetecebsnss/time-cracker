@echo off
cd /d "%~dp0"

echo Masaustune kisayol olusturuluyor...

REM VBScript ile kısayol oluştur
echo Set oWS = WScript.CreateObject("WScript.Shell") > CreateShortcut.vbs
echo sLinkFile = "%USERPROFILE%\Desktop\PersonalOS.lnk" >> CreateShortcut.vbs
echo Set oLink = oWS.CreateShortcut(sLinkFile) >> CreateShortcut.vbs
echo oLink.TargetPath = "%~dp0PersonalOS.bat" >> CreateShortcut.vbs
echo oLink.WorkingDirectory = "%~dp0" >> CreateShortcut.vbs
echo oLink.IconLocation = "%~dp0assets\icon.ico" >> CreateShortcut.vbs
echo oLink.Description = "PersonalOS - Time Operating System" >> CreateShortcut.vbs
echo oLink.Save >> CreateShortcut.vbs

cscript //nologo CreateShortcut.vbs
del CreateShortcut.vbs

echo.
echo Basarili! Masaustunde "PersonalOS" kisayolu olusturuldu.
echo.
pause

