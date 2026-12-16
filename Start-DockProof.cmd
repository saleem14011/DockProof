@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>nul
if errorlevel 1 (
  echo Install Node.js 22.13 or newer from https://nodejs.org/ and reopen this file.
  pause
  exit /b 1
)
echo Keep this window open while using DockProof. Press Ctrl+C to stop.
node launch.mjs
if errorlevel 1 pause
