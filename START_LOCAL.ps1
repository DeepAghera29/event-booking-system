# Quick Start Script for Local Testing
# Run this from the project root directory

Write-Host "🚀 Event Booking System - Local Startup" -ForegroundColor Cyan
Write-Host "=======================================" -ForegroundColor Cyan
Write-Host ""

# Check if we're in the right directory
if (-not (Test-Path "backend") -or -not (Test-Path "frontend")) {
    Write-Host "❌ Error: Run this script from the event-booking-system root directory" -ForegroundColor Red
    exit 1
}

Write-Host "✅ Project structure verified" -ForegroundColor Green
Write-Host ""

# Check Node.js
Write-Host "📦 Checking Node.js..." -ForegroundColor Yellow
$nodeVersion = node --version
Write-Host "   Node.js version: $nodeVersion" -ForegroundColor Gray

# Start Backend
Write-Host ""
Write-Host "🔧 Starting Backend Server..." -ForegroundColor Yellow
Write-Host "   Location: http://localhost:3000" -ForegroundColor Gray

Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd backend; Write-Host '🔧 BACKEND SERVER' -ForegroundColor Cyan; npm run start:dev"

Start-Sleep -Seconds 3

# Start Frontend
Write-Host ""
Write-Host "🎨 Starting Frontend Server..." -ForegroundColor Yellow
Write-Host "   Location: http://localhost:5173" -ForegroundColor Gray

Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd frontend; Write-Host '🎨 FRONTEND SERVER' -ForegroundColor Magenta; npm run dev"

Write-Host ""
Write-Host "=======================================" -ForegroundColor Cyan
Write-Host "✅ Servers Starting!" -ForegroundColor Green
Write-Host ""
Write-Host "📍 Access Points:" -ForegroundColor Cyan
Write-Host "   Backend:  http://localhost:3000" -ForegroundColor White
Write-Host "   Frontend: http://localhost:5173" -ForegroundColor White
Write-Host ""
Write-Host "📖 Next Steps:" -ForegroundColor Cyan
Write-Host "   1. Wait 10-15 seconds for servers to start" -ForegroundColor White
Write-Host "   2. Open browser: http://localhost:5173" -ForegroundColor White
Write-Host "   3. Follow RUN_LOCAL_TEST.md for testing guide" -ForegroundColor White
Write-Host ""
Write-Host "🛑 To stop:" -ForegroundColor Cyan
Write-Host "   Close both PowerShell windows" -ForegroundColor White
Write-Host ""
Write-Host "Press any key to open browser..." -ForegroundColor Yellow
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")

Start-Process "http://localhost:5173"
