#!/usr/bin/env node

import { DevAI } from '../src/index.js';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const devai = new DevAI();
const command = process.argv[2];

const showHelp = () => {
  console.log(`
DevAI Context Manager - Help AI understand your codebase
========================================================

Usage:
  devai <command> [options]

Commands:
  init        Initialize DevAI in current project and perform initial scan
  scan        Perform full codebase scan and update context
  watch       Watch for file changes and update context in real-time
  report      Generate and display context report
  help        Show this help message

Examples:
  devai init      # Set up DevAI in your project
  devai scan      # Rescan your project
  devai watch     # Start watching for changes
  devai report    # View current context summary

After running 'devai init', you'll find:
  - .devai/           Context files and analysis rules
  - CLAUDE.md         AI-friendly project summary

Visit https://github.com/devai-tools/devai-context-manager for more info.
  `);
};

const handleError = (error) => {
  console.error('❌ DevAI Error:', error.message);
  process.exit(1);
};

try {
  switch (command) {
    case 'init':
      console.log('🚀 Initializing DevAI in your project...');
      await devai.initialize();
      console.log(`
✅ DevAI initialized successfully!

What was created:
  📁 .devai/           - Context files and analysis rules
  📄 CLAUDE.md         - AI-friendly project summary

Next steps:
  devai watch          - Start monitoring file changes
  devai report         - View current context
      `);
      break;
      
    case 'scan':
      console.log('🔍 Scanning codebase...');
      await devai.performFullScan();
      break;
      
    case 'watch':
      console.log('👀 Starting file watcher...');
      devai.setupWatcher();
      console.log('DevAI is now watching for file changes. Press Ctrl+C to stop.');
      
      // Keep process alive
      process.stdin.setRawMode(true);
      process.stdin.resume();
      process.stdin.on('data', process.exit.bind(process, 0));
      break;
      
    case 'report':
      const report = await devai.generateReport();
      console.log(report);
      break;
      
    case 'help':
    case '--help':
    case '-h':
      showHelp();
      break;
      
    default:
      if (!command) {
        showHelp();
      } else {
        console.log(`❌ Unknown command: ${command}`);
        console.log('Run "devai help" for available commands.');
        process.exit(1);
      }
  }
} catch (error) {
  handleError(error);
}