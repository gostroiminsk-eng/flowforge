@echo off
cd /d "%~dp0"
node node_modules\tsx\dist\cli.mjs apps\api\src\index.ts
