@echo off
setlocal
title M3 Studio
pushd "%~dp0"
where.exe node.exe >nul 2>&1
if errorlevel 1 (
  echo M3 Studio needs Node.js 22 or newer on this computer.
  echo Install Node.js from https://nodejs.org and reopen this file.
  pause
  exit /b 1
)
node.exe "tools\serve.mjs" --open
if errorlevel 1 pause
popd
endlocal
