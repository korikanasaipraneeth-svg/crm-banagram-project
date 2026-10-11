$ErrorActionPreference = 'Stop'
$RootDir = "C:\Users\korik\OneDrive\Desktop\ARSP-CRM"
Set-Location $RootDir

# Create Standard Directories
New-Item -ItemType Directory -Force -Path "audits"
New-Item -ItemType Directory -Force -Path "scripts\backend_scripts"
New-Item -ItemType Directory -Force -Path "scripts\frontend_scripts"
New-Item -ItemType Directory -Force -Path "scripts\root_scripts"
New-Item -ItemType Directory -Force -Path "docker"

Write-Host "Moving Audit Reports..."
Get-ChildItem -Path . -Filter "*.csv" -File -Depth 0 | Move-Item -Destination "audits\" -Force
Get-ChildItem -Path . -Filter "*.md" -Exclude "README.md" -File -Depth 0 | Move-Item -Destination "audits\" -Force

Write-Host "Moving Root Scripts..."
Get-ChildItem -Path . -Filter "*.js" -Exclude "postcss.config.js" -File -Depth 0 | Move-Item -Destination "scripts\root_scripts\" -Force
Get-ChildItem -Path . -Filter "*.cjs" -Exclude "ecosystem.config.cjs" -File -Depth 0 | Move-Item -Destination "scripts\root_scripts\" -Force
Get-ChildItem -Path . -Filter "*.ps1" -File -Depth 0 | Move-Item -Destination "scripts\root_scripts\" -Force
Get-ChildItem -Path . -Filter "*.txt" -File -Depth 0 | Move-Item -Destination "scripts\root_scripts\" -Force

Write-Host "Moving Backend Scripts..."
Get-ChildItem -Path "backend\" -Filter "*.cjs" -Exclude "init_schema.cjs" -File -Depth 0 | Move-Item -Destination "scripts\backend_scripts\" -Force
Get-ChildItem -Path "backend\" -Filter "test_*.js" -File -Depth 0 | Move-Item -Destination "scripts\backend_scripts\" -Force
Get-ChildItem -Path "backend\" -Filter "test_*.ts" -File -Depth 0 | Move-Item -Destination "scripts\backend_scripts\" -Force

Write-Host "Moving Frontend Scripts..."
Get-ChildItem -Path "frontend\" -Filter "*.cjs" -File -Depth 0 | Move-Item -Destination "scripts\frontend_scripts\" -Force
Get-ChildItem -Path "frontend\" -Filter "*.txt" -File -Depth 0 | Move-Item -Destination "scripts\frontend_scripts\" -Force

Write-Host "Removing Root Duplicate Frontend Configs..."
# The root shouldn't have these if it's a monorepo root. They belong in frontend/.
$duplicateConfigs = @("index.html", "vite.config.ts", "tailwind.config.js", "postcss.config.js", "tsconfig.json")
foreach ($file in $duplicateConfigs) {
    if (Test-Path $file) {
        Remove-Item -Force $file
    }
}

Write-Host "Organizing Docker files..."
if (Test-Path "Dockerfile") { Move-Item "Dockerfile" "docker\Dockerfile.root" -Force }
if (Test-Path "nginx.conf") { Move-Item "nginx.conf" "docker\nginx.conf.root" -Force }

Write-Host "Project Structure Cleaned!"
