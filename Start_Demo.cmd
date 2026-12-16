@echo off
where node.exe >nul 2>&1
if errorlevel 1 (
  echo Node.js is required to open the offline demo.
  pause
  exit /b 1
)
node "%~dp0serve-demo.mjs"
if errorlevel 1 pause
