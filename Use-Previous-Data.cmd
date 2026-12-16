@echo off
setlocal
cd /d "%~dp0"
echo This copies local DockProof records into this fresh project, then opens Hindsight setup.
echo Your original project will be left unchanged.
node copy-records.mjs
if errorlevel 1 (
  pause
  exit /b 1
)
call Connect-Hindsight.cmd
