@echo off
cd /d "%~dp0apps\web"
node "%~dp0\node_modules\vite\bin\vite.js" --host
