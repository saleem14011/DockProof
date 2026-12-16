@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>nul
if errorlevel 1 (
  echo Install Node.js 22.13 or newer from https://nodejs.org/ and reopen this file.
  pause
  exit /b 1
)
echo Hindsight Cloud - This session uses your credits. Use fictional data only.
echo Your key stays in this process and is never written to the project.
echo Close an earlier DockProof server first. Ctrl+C stops the server.
powershell.exe -NoProfile -Command "$k=Read-Host 'Paste Hindsight API key (hidden)' -AsSecureString; if($k.Length -eq 0){exit 1}; $env:HINDSIGHT_API_KEY=([PSCredential]::new('dockproof',$k)).GetNetworkCredential().Password.Trim(); $env:HINDSIGHT_BASE_URL='https://api.hindsight.ai'; node launch.mjs; exit $LASTEXITCODE"
if errorlevel 1 pause
