#!/usr/bin/env node

import { CodebaseScanner } from './scanner.js';
import { RuleGenerator } from './rule-generator.js';
import { FileWatcher } from './watcher.js';
import { ContextManager } from './context-manager.js';
import { ClaudeIntegration } from './claude-integration.js';
import { EventEmitter } from 'events';
import path from 'path';
import fs from 'fs';

class DevAI extends EventEmitter {
  constructor(options = {}) {
    super();
    this.projectPath = options.projectPath || process.cwd();
    this.outputDir = options.outputDir || path.join(this.projectPath, '.devai');
    this.scanner = new CodebaseScanner(this.projectPath);
    this.ruleGenerator = new RuleGenerator();
    this.contextManager = new ContextManager(this.outputDir);
    this.watcher = new FileWatcher(this.projectPath);
    this.claudeIntegration = new ClaudeIntegration(this.outputDir, this.projectPath);
  }

  async initialize() {
    console.log('🚀 Initializing DevAI Context Manager...');
    
    // Create output directory
    if (!fs.existsSync(this.outputDir)) {
      fs.mkdirSync(this.outputDir, { recursive: true });
    }

    // Initial scan
    await this.performFullScan();

    // Set up file watcher for real-time updates
    this.setupWatcher();

    console.log('✅ DevAI initialized successfully!');
    console.log(`📁 Context files saved to: ${this.outputDir}`);
  }

  async performFullScan() {
    console.log('🔍 Scanning codebase...');
    const codebaseMap = await this.scanner.scan();
    
    console.log('📋 Generating analysis rules...');
    const rules = await this.ruleGenerator.generateRules(codebaseMap);
    
    console.log('💾 Saving context data...');
    await this.contextManager.saveContext(codebaseMap, rules);
    
    console.log('🤖 Generating CLAUDE.md for AI integration...');
    try {
      await this.claudeIntegration.generateClaudeFile();
    } catch (error) {
      console.warn('Warning: Could not generate CLAUDE.md:', error.message);
    }
    
    console.log(`📊 Scanned ${codebaseMap.files.length} files across ${codebaseMap.directories.length} directories`);
  }

  setupWatcher() {
    this.watcher.on('change', async (filePath, eventType) => {
      console.log(`📝 File ${eventType}: ${filePath}`);
      this.emit('fileChanged', filePath, eventType);
      await this.handleFileChange(filePath, eventType);
    });

    this.watcher.start();
    console.log('👀 File watcher started - monitoring for changes...');
  }

  enableWatcher() {
    this.setupWatcher();
  }

  hasSignificantChanges(updatedRules) {
    // Only consider it significant if there are actual new rules or substantial changes
    const totalRules = Object.values(updatedRules).reduce((total, rules) => total + (rules?.length || 0), 0);
    
    // Consider it significant if:
    // 1. More than 2 new rules were generated
    // 2. Or if architectural/security rules changed (high impact)
    return totalRules > 2 || 
           updatedRules.architectural?.length > 0 || 
           updatedRules.security?.length > 0 ||
           updatedRules.dependencies?.length > 0;
  }

  dispose() {
    if (this.watcher) {
      this.watcher.stop();
    }
  }

  async handleFileChange(filePath, eventType) {
    try {
      // Ignore DevAI's own output files to prevent infinite loops
      if (filePath.includes('CLAUDE.md') || 
          filePath.includes('.devai') || 
          filePath.includes('realistic-test.js') ||
          filePath.includes('extensive-test.js')) {
        console.log(`📝 Ignoring DevAI output file: ${filePath}`);
        return;
      }

      // For file changes, we need to do a partial rescan to get proper context
      console.log(`🔄 Processing ${eventType} for ${filePath}`);
      
      // Perform a quick rescan to get updated codebase map
      const updatedMap = await this.scanner.scan();
      
      // Generate updated rules based on the change
      const updatedRules = await this.ruleGenerator.updateRules(updatedMap, filePath, eventType);
      
      // Update context files
      if (this.contextManager.updateContext) {
        await this.contextManager.updateContext(updatedMap, updatedRules, filePath);
      }
      
      // Only regenerate CLAUDE.md if there are actual rule changes
      if (Object.keys(updatedRules).length > 0 && this.hasSignificantChanges(updatedRules)) {
        try {
          await this.claudeIntegration.generateClaudeFile();
          console.log('✅ CLAUDE.md updated due to significant changes');
        } catch (error) {
          console.warn('Warning: Could not update CLAUDE.md:', error.message);
        }
      } else if (Object.keys(updatedRules).length > 0) {
        console.log('📝 Minor changes detected, CLAUDE.md update skipped');
      }
      
    } catch (error) {
      console.warn(`Warning: Could not process file change ${filePath}:`, error.message);
    }
  }

  async generateReport() {
    return this.contextManager.generateReport();
  }
}

// CLI interface
if (import.meta.url === `file://${process.argv[1]}`) {
  const devai = new DevAI();
  
  const command = process.argv[2];
  
  switch (command) {
    case 'init':
      await devai.initialize();
      break;
    case 'scan':
      await devai.performFullScan();
      break;
    case 'watch':
      devai.setupWatcher();
      console.log('👀 Watching for file changes... Press Ctrl+C to stop.');
      break;
    case 'report':
      const report = await devai.generateReport();
      console.log(report);
      break;
    default:
      console.log(`
DevAI Context Manager - Help AI understand your codebase

Usage:
  node src/index.js <command>

Commands:
  init     Initialize DevAI and perform initial scan
  scan     Perform full codebase scan
  watch    Watch for file changes and update context
  report   Generate context report

Examples:
  node src/index.js init
  node src/index.js scan
  node src/index.js watch
      `);
  }
}

export { DevAI };