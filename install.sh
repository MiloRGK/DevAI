#!/bin/bash

# DevAI Context Manager Installation Script
set -e

echo "🚀 Installing DevAI Context Manager..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is required but not installed."
    echo "Please install Node.js from https://nodejs.org/"
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node --version | cut -d'v' -f2)
REQUIRED_VERSION="16.0.0"

if [ "$(printf '%s\n' "$REQUIRED_VERSION" "$NODE_VERSION" | sort -V | head -n1)" != "$REQUIRED_VERSION" ]; then
    echo "❌ Node.js v16+ required. Current version: v$NODE_VERSION"
    exit 1
fi

echo "✅ Node.js v$NODE_VERSION detected"

# Install globally via npm
if command -v npm &> /dev/null; then
    echo "📦 Installing DevAI via npm..."
    npm install -g devai-context-manager
else
    echo "❌ npm not found. Please ensure npm is installed with Node.js"
    exit 1
fi

# Verify installation
if command -v devai &> /dev/null; then
    echo "✅ DevAI installed successfully!"
    echo ""
    echo "🎉 Quick Start:"
    echo "  cd your-project"
    echo "  devai init"
    echo "  devai context quick"
    echo ""
    echo "📚 For more commands: devai help"
else
    echo "❌ Installation failed. Please check the error messages above."
    exit 1
fi