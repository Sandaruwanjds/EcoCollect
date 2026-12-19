# EcoCollect — Windows Setup Script
# Creates Python virtual environment, installs backend & frontend dependencies.

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot

Write-Host "=== EcoCollect Setup ===" -ForegroundColor Green

Write-Host "`n[1/2] Setting up Python backend..." -ForegroundColor Cyan
Set-Location "$Root\backend"
if (-not (Test-Path ".venv")) {
    python -m venv .venv
}
.\.venv\Scripts\python.exe -m pip install --upgrade pip
.\.venv\Scripts\python.exe -m pip install -r requirements.txt

Write-Host "`n[2/2] Installing React frontend dependencies..." -ForegroundColor Cyan
Set-Location "$Root\frontend"
npm install

Set-Location $Root
Write-Host "`nSetup complete! Run .\scripts\start.ps1 to launch EcoCollect." -ForegroundColor Green
