@echo off
setlocal
cd /d "%~dp0"
title Marketing AI Agents (jangan tutup tetingkap ini semasa guna)

rem Guna Node mudah alih dalam runtime\ jika ada, jika tidak guna Node sistem
if exist "%~dp0runtime\node.exe" (
  set "PATH=%~dp0runtime;%PATH%"
)
where node >nul 2>&1
if errorlevel 1 (
  echo Node.js tidak dijumpai. Jalankan Install.cmd dahulu.
  pause & exit /b 1
)
if not exist "node_modules\@anthropic-ai\sdk" (
  echo Memasang kebergantungan...
  call npm install --omit=dev --no-audit --no-fund
)
set "PORT=8795"
if exist ".env" for /f "usebackq tokens=1,* delims==" %%a in (".env") do if /i "%%a"=="PORT" if not "%%b"=="" set "PORT=%%b"
echo Membuka http://localhost:%PORT% ...
start "" "http://localhost:%PORT%"
node server.js
echo.
echo Pelayan berhenti. Tutup tetingkap ini atau tekan sebarang kekunci.
pause >nul
