# DevAI Context Manager Installation Script for Windows
param(
    [switch]$Global = $false
)

Write-Host "🚀 Installing DevAI Context Manager..." -ForegroundColor Green

# Check if Node.js is installed
try {
    $nodeVersion = node --version
    Write-Host "✅ Node.js $nodeVersion detected" -ForegroundColor Green
} catch {
    Write-Host "❌ Node.js is required but not installed." -ForegroundColor Red
    Write-Host "Please install Node.js from https://nodejs.org/" -ForegroundColor Yellow
    exit 1
}

# Check Node.js version
$versionNumber = $nodeVersion -replace 'v', ''
$requiredVersion = [version]"16.0.0"
$currentVersion = [version]$versionNumber

if ($currentVersion -lt $requiredVersion) {
    Write-Host "❌ Node.js v16+ required. Current version: $nodeVersion" -ForegroundColor Red
    exit 1
}

# Install via npm
try {
    Write-Host "📦 Installing DevAI via npm..." -ForegroundColor Cyan
    if ($Global) {
        npm install -g devai-context-manager
    } else {
        npm install -g devai-context-manager
    }
} catch {
    Write-Host "❌ npm installation failed. Please check the error messages above." -ForegroundColor Red
    exit 1
}

# Verify installation
try {
    devai --version | Out-Null
    Write-Host "✅ DevAI installed successfully!" -ForegroundColor Green
    Write-Host ""
    Write-Host "🎉 Quick Start:" -ForegroundColor Yellow
    Write-Host "  cd your-project"
    Write-Host "  devai init"
    Write-Host "  devai context quick"
    Write-Host ""
    Write-Host "📚 For more commands: devai help" -ForegroundColor Cyan
} catch {
    Write-Host "❌ Installation verification failed. Please check the error messages above." -ForegroundColor Red
    exit 1
}