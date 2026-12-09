@echo off
cd /d "%~dp0"
if not exist "dist\index.html" (
  call npm.cmd run build
)
call .\node_modules\.bin\electron.cmd .
