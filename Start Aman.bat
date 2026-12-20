@echo off
setlocal
cd /d "%~dp0"
title Aman - Muslim Digital Protector

if not exist "node_modules\electron\dist\electron.exe" (
  echo Installing Aman's dependencies for the first time...
  call npm install
  if errorlevel 1 (
    echo.
    echo Could not install dependencies. Make sure Node.js is installed and try again.
    pause
    exit /b 1
  )
)

start "" "%~dp0node_modules\electron\dist\electron.exe" "." %*
endlocal
