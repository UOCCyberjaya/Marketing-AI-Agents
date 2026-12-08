@echo off
setlocal
cd /d "%~dp0"
title Pasang Marketing AI Agents
echo ==========================================
echo   Marketing Flow . AI Agents - Pemasangan
echo ==========================================
echo.

rem 1) Node.js (guna yang ada, atau muat turun versi mudah alih ke runtime\)
set "NODE_EXE="
for /f "tokens=1,* delims==" %%a in ('powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0tools\Get-Node.ps1"') do if /i "%%a"=="NODE" set "NODE_EXE=%%b"
if not defined NODE_EXE (
  echo Gagal mendapatkan Node.js. Pasang dari https://nodejs.org kemudian jalankan Install.cmd semula.
  pause & exit /b 1
)
for %%d in ("%NODE_EXE%") do set "NODE_DIR=%%~dpd"
set "PATH=%NODE_DIR%;%PATH%"
echo Node.js: %NODE_EXE%
"%NODE_EXE%" -v

rem 2) Kebergantungan (hanya @anthropic-ai/sdk)
echo.
echo Memasang kebergantungan...
call "%NODE_DIR%npm.cmd" install --omit=dev --no-audit --no-fund
if errorlevel 1 ( echo npm install gagal. Semak sambungan internet. & pause & exit /b 1 )

rem 3) Fail .env (kunci API boleh juga dimasukkan melalui skrin Tetapan)
if not exist ".env" copy /y ".env.example" ".env" >nul
if not exist "data" mkdir data

rem 4) Pintasan di Desktop
powershell -NoProfile -ExecutionPolicy Bypass -Command "$s=(New-Object -ComObject WScript.Shell).CreateShortcut([IO.Path]::Combine([Environment]::GetFolderPath('Desktop'),'Marketing AI Agents.lnk')); $s.TargetPath='%~dp0Start.cmd'; $s.WorkingDirectory='%~dp0'; $s.Description='Marketing Flow with AI Agents'; $s.Save()" >nul 2>&1

echo.
echo Pemasangan selesai. Pintasan "Marketing AI Agents" ada di Desktop.
echo Langkah seterusnya: app akan dibuka; pergi ke tab Tetapan, isi profil dan kunci API.
echo.
pause
call "%~dp0Start.cmd"
