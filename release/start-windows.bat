@echo off
setlocal
title Zaika - Food Delivery Demo
cd /d "%~dp0server"
set "NODE=%~dp0runtime\node.exe"
if not exist "%NODE%" set "NODE=node"
"%NODE%" -v >nul 2>&1
if errorlevel 1 (
  echo Node.js was not found. Install it from https://nodejs.org and run this again.
  pause
  exit /b 1
)
if "%PORT%"=="" set PORT=8080
echo.
echo  Starting Zaika... keep this window open during the demo.
echo  If Windows Firewall asks, click "Allow" so phones on your Wi-Fi can connect.
echo.
start "" /b cmd /c "timeout /t 8 >nul & start http://localhost:%PORT%"
"%NODE%" src\server.js
echo.
echo The server stopped. Press any key to close.
pause >nul
