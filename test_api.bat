@echo off
echo === Health ===
curl -s http://localhost:3001/health
echo.

echo === Register ===
curl -s -X POST http://localhost:3001/api/auth/register -H "Content-Type: application/json" -d "{\"email\":\"demo@flowforge.io\",\"password\":\"demo123\"}"
echo.

echo === Login ===
curl -s -X POST http://localhost:3001/api/auth/login -H "Content-Type: application/json" -d "{\"email\":\"demo@flowforge.io\",\"password\":\"demo123\"}"
echo.
