#!/usr/bin/env node

import { DevAI } from './index.js';
import { AIInterface } from './ai-interface.js';
import path from 'path';
import fs from 'fs';

class DevAICLI {
  constructor() {
    this.projectPath = process.cwd();
    this.outputDir = path.join(this.projectPath, '.devai');
    this.devai = new DevAI({ projectPath: this.projectPath, outputDir: this.outputDir });
    this.aiInterface = new AIInterface(this.outputDir);
  }

  async run() {
    const args = process.argv.slice(2);
    const command = args[0];
    const subcommand = args[1];

    try {
      switch (command) {
        case 'init':
          await this.handleInit();
          break;
        case 'scan':
          await this.handleScan();
          break;
        case 'watch':
          await this.handleWatch();
          break;
        case 'context':
          await this.handleContext(subcommand, args.slice(2));
          break;
        case 'search':
          await this.handleSearch(args.slice(1));
          break;
        case 'file':
          await this.handleFile(args.slice(1));
          break;
        case 'report':
          await this.handleReport();
          break;
        case 'status':
          await this.handleStatus();
          break;
        case 'clean':
          await this.handleClean();
          break;
        case '--help':
        case 'help':
        default:
          this.showHelp();
          break;
      }
    } catch (error) {
      console.error('❌ Error:', error.message);
      process.exit(1);
    }
  }

  async handleInit() {
    console.log('🚀 Initializing DevAI Context Manager...');
    console.log(`📁 Project: ${path.basename(this.projectPath)}`);
    console.log(`💾 Output: ${this.outputDir}`);
    console.log();

    await this.devai.initialize();
    
    console.log();
    console.log('✅ Initialization complete!');
    console.log();
    console.log('Next steps:');
    console.log('  devai context quick    - Get AI-friendly project overview');
    console.log('  devai watch            - Monitor file changes');
    console.log('  devai search <term>    - Search project context');
    console.log('  devai file <path>      - Get file-specific context');
  }

  async handleScan() {
    console.log('🔍 Scanning project...');
    await this.devai.performFullScan();
    console.log('✅ Scan complete!');
  }

  async handleWatch() {
    console.log('👀 Starting file watcher...');
    console.log('Press Ctrl+C to stop watching');
    console.log();
    
    this.devai.setupWatcher();
    
    // Keep the process alive
    process.on('SIGINT', () => {
      console.log('\n👋 Stopping file watcher...');
      process.exit(0);
    });

    // Prevent the process from exiting
    setInterval(() => {}, 1000);
  }

  async handleContext(subcommand, args) {
    if (!this.contextExists()) {
      console.log('❌ No context found. Run "devai init" first.');
      return;
    }

    switch (subcommand) {
      case 'quick':
        await this.showQuickContext();
        break;
      case 'full':
        await this.showFullContext(args);
        break;
      case 'rules':
        await this.showRules(args);
        break;
      case 'patterns':
        await this.showPatterns();
        break;
      case 'metrics':
        await this.showMetrics();
        break;
      default:
        console.log('Context commands:');
        console.log('  devai context quick     - Quick AI-friendly overview');
        console.log('  devai context full      - Complete project context');
        console.log('  devai context rules     - Show all rules');
        console.log('  devai context patterns  - Show common patterns');
        console.log('  devai context metrics   - Show code metrics');
    }
  }

  async handleSearch(args) {
    if (!this.contextExists()) {
      console.log('❌ No context found. Run "devai init" first.');
      return;
    }

    const query = args.join(' ');
    if (!query) {
      console.log('Usage: devai search <query>');
      console.log('Example: devai search Button component');
      return;
    }

    console.log(`🔍 Searching for: "${query}"`);
    console.log();

    const results = await this.aiInterface.searchContext(query);
    
    if (results.error) {
      console.log('❌', results.error);
      return;
    }

    if (results.length === 0) {
      console.log('No results found.');
      return;
    }

    results.slice(0, 10).forEach((result, index) => {
      const icon = this.getResultIcon(result.type);
      const relevance = Math.round(result.relevance);
      
      console.log(`${icon} ${result.item.name || result.item.path} (${relevance}% match)`);
      
      if (result.type === 'file') {
        console.log(`   📁 ${result.item.path} | ${result.item.language} | ${result.item.lines} lines`);
      } else if (result.type === 'function') {
        console.log(`   📄 ${result.item.file}:${result.item.line}`);
      } else if (result.type === 'component') {
        console.log(`   🧩 ${result.item.file}:${result.item.line} | ${result.item.type}`);
      }
      
      if (index < results.length - 1) console.log();
    });

    if (results.length > 10) {
      console.log(`\n... and ${results.length - 10} more results`);
    }
  }

  async handleFile(args) {
    if (!this.contextExists()) {
      console.log('❌ No context found. Run "devai init" first.');
      return;
    }

    const filePath = args[0];
    if (!filePath) {
      console.log('Usage: devai file <path>');
      console.log('Example: devai file src/components/Button.js');
      return;
    }

    console.log(`📄 File Context: ${filePath}`);
    console.log();

    const context = await this.aiInterface.getFileContext(filePath);
    
    if (context.error) {
      console.log('❌', context.error);
      return;
    }

    // File info
    console.log('📊 File Information:');
    console.log(`   Language: ${context.file.language}`);
    console.log(`   Size: ${context.file.size} lines`);
    console.log(`   Complexity: ${context.file.complexity}`);
    console.log();

    // Structure
    if (context.structure.functions.length > 0) {
      console.log('🔧 Functions:');
      context.structure.functions.slice(0, 5).forEach(func => {
        console.log(`   • ${func.name} (line ${func.line})`);
      });
      if (context.structure.functions.length > 5) {
        console.log(`   ... and ${context.structure.functions.length - 5} more`);
      }
      console.log();
    }

    if (context.structure.components.length > 0) {
      console.log('🧩 Components:');
      context.structure.components.forEach(comp => {
        console.log(`   • ${comp.name} (line ${comp.line})`);
      });
      console.log();
    }

    // Relationships
    if (context.relationships.dependencies.length > 0) {
      console.log('🔗 Dependencies:');
      context.relationships.dependencies.slice(0, 5).forEach(dep => {
        console.log(`   • ${dep}`);
      });
      console.log();
    }

    // Recommendations
    if (context.recommendations.length > 0) {
      console.log('💡 Recommendations:');
      context.recommendations.forEach(rec => {
        const priority = rec.priority === 'high' ? '🔴' : rec.priority === 'medium' ? '🟡' : '🟢';
        console.log(`   ${priority} ${rec.message}`);
      });
    }
  }

  async handleReport() {
    if (!this.contextExists()) {
      console.log('❌ No context found. Run "devai init" first.');
      return;
    }

    const report = await this.devai.generateReport();
    console.log(report);
  }

  async handleStatus() {
    console.log('📊 DevAI Status');
    console.log();

    const hasContext = this.contextExists();
    console.log(`Context Available: ${hasContext ? '✅' : '❌'}`);
    console.log(`Project Path: ${this.projectPath}`);
    console.log(`Output Directory: ${this.outputDir}`);
    
    if (hasContext) {
      try {
        const indexPath = path.join(this.outputDir, 'index.json');
        const index = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
        
        console.log();
        console.log('📈 Context Stats:');
        console.log(`   Files: ${index.project.summary.files}`);
        console.log(`   Directories: ${index.project.summary.directories}`);
        console.log(`   Lines: ${index.project.summary.lines}`);
        console.log(`   Technologies: ${index.project.summary.technologies.join(', ')}`);
        console.log(`   Last Scan: ${new Date(index.project.scanTime).toLocaleString()}`);
      } catch (error) {
        console.log('❌ Error reading context stats');
      }
    } else {
      console.log();
      console.log('Run "devai init" to create project context.');
    }
  }

  async handleClean() {
    if (!this.contextExists()) {
      console.log('No context to clean.');
      return;
    }

    console.log('🧹 Cleaning DevAI context...');
    
    try {
      fs.rmSync(this.outputDir, { recursive: true, force: true });
      console.log('✅ Context cleaned successfully.');
    } catch (error) {
      console.log('❌ Error cleaning context:', error.message);
    }
  }

  async showQuickContext() {
    const quickRef = await this.aiInterface.getQuickReference();
    
    if (quickRef.error) {
      console.log('❌', quickRef.error);
      return;
    }

    console.log('⚡ Quick AI Context');
    console.log('='.repeat(50));
    console.log();

    Object.entries(quickRef).forEach(([section, items]) => {
      if (Array.isArray(items) && items.length > 0) {
        const icon = this.getSectionIcon(section);
        console.log(`${icon} ${section}`);
        items.slice(0, 3).forEach(item => {
          console.log(`   • ${item}`);
        });
        if (items.length > 3) {
          console.log(`   ... and ${items.length - 3} more`);
        }
        console.log();
      }
    });
  }

  async showFullContext(args) {
    const options = this.parseContextOptions(args);
    const context = await this.aiInterface.getProjectContext(options);
    
    if (context.error) {
      console.log('❌', context.error);
      return;
    }

    console.log('🔍 Full Project Context');
    console.log('='.repeat(50));
    console.log();

    // Project info
    console.log('📊 Project Overview:');
    console.log(`   Name: ${context.project.name}`);
    console.log(`   Type: ${context.project.type}`);
    console.log(`   Scale: ${context.project.scale}`);
    console.log(`   Technologies: ${context.project.technologies.join(', ')}`);
    console.log();

    // Architecture
    if (context.architecture && context.architecture.structure) {
      console.log('🏗️  Architecture:');
      context.architecture.structure.forEach(item => {
        console.log(`   • ${item}`);
      });
      console.log();
    }

    // Top patterns
    if (context.patterns) {
      console.log('🔄 Common Patterns:');
      if (context.patterns.imports) {
        console.log('   Imports:');
        context.patterns.imports.slice(0, 5).forEach(imp => {
          console.log(`     • ${imp.name} (${imp.usage} times)`);
        });
      }
      if (context.patterns.functions) {
        console.log('   Functions:');
        context.patterns.functions.slice(0, 5).forEach(func => {
          console.log(`     • ${func.name} (${func.usage} times)`);
        });
      }
      console.log();
    }

    // Recommendations
    if (context.recommendations && context.recommendations.length > 0) {
      console.log('💡 AI Recommendations:');
      context.recommendations.forEach(rec => {
        console.log(`   • ${rec.title}: ${rec.description}`);
      });
    }
  }

  async showRules(args) {
    const categories = args.length > 0 ? args : [];
    const rules = await this.aiInterface.getRelevantRules(categories);
    
    if (rules.error) {
      console.log('❌', rules.error);
      return;
    }

    console.log('📋 Project Rules');
    console.log('='.repeat(50));
    console.log();

    Object.entries(rules).forEach(([category, categoryData]) => {
      console.log(`📁 ${category.charAt(0).toUpperCase() + category.slice(1)}`);
      console.log(`   Summary: ${categoryData.summary}`);
      console.log(`   Total Rules: ${categoryData.total}`);
      
      if (categoryData.keyRules && categoryData.keyRules.length > 0) {
        console.log('   Key Rules:');
        categoryData.keyRules.slice(0, 3).forEach(rule => {
          console.log(`     • ${rule.rule || rule.description || 'Rule description not available'}`);
        });
      }
      console.log();
    });
  }

  async showPatterns() {
    const patterns = await this.aiInterface.getCommonPatterns();
    
    if (patterns.error) {
      console.log('❌', patterns.error);
      return;
    }

    console.log('🔄 Common Patterns');
    console.log('='.repeat(50));
    console.log();

    if (patterns.imports && patterns.imports.length > 0) {
      console.log('📦 Most Used Imports:');
      patterns.imports.forEach((imp, index) => {
        console.log(`   ${index + 1}. ${imp.name} (${imp.usage} times)`);
      });
      console.log();
    }

    if (patterns.functions && patterns.functions.length > 0) {
      console.log('🔧 Common Functions:');
      patterns.functions.slice(0, 10).forEach((func, index) => {
        console.log(`   ${index + 1}. ${func.name} (${func.usage} times)`);
      });
      console.log();
    }

    if (patterns.components && patterns.components.length > 0) {
      console.log('🧩 Components:');
      patterns.components.forEach((comp, index) => {
        console.log(`   ${index + 1}. ${comp.name} (${comp.usage} times)`);
      });
      console.log();
    }
  }

  async showMetrics() {
    const metrics = await this.aiInterface.getCodeMetrics();
    
    if (metrics.error) {
      console.log('❌', metrics.error);
      return;
    }

    console.log('📊 Code Metrics');
    console.log('='.repeat(50));
    console.log();

    console.log('📁 Files:');
    console.log(`   Total: ${metrics.files.total}`);
    console.log('   By Language:');
    Object.entries(metrics.files.byLanguage).forEach(([lang, count]) => {
      console.log(`     • ${lang}: ${count} files`);
    });
    console.log();

    if (metrics.complexity) {
      console.log('🧮 Complexity:');
      console.log(`   Average: ${metrics.complexity.average}`);
      console.log('   Distribution:');
      console.log(`     • Low (≤10): ${metrics.complexity.distribution.low} files`);
      console.log(`     • Medium (11-20): ${metrics.complexity.distribution.medium} files`);
      console.log(`     • High (>20): ${metrics.complexity.distribution.high} files`);
      
      if (metrics.complexity.highest && metrics.complexity.highest.length > 0) {
        console.log('   Most Complex Files:');
        metrics.complexity.highest.forEach(file => {
          console.log(`     • ${file.file} (${file.complexity})`);
        });
      }
      console.log();
    }

    if (metrics.dependencies) {
      console.log('📦 Dependencies:');
      console.log(`   Total: ${metrics.dependencies.total}`);
      console.log(`   Production: ${metrics.dependencies.production.length}`);
      console.log(`   Development: ${metrics.dependencies.development.length}`);
      console.log();
    }

    if (metrics.hotspots && metrics.hotspots.length > 0) {
      console.log('🔥 Hotspots (frequently used files):');
      metrics.hotspots.forEach(spot => {
        console.log(`   • ${spot.file} (used ${spot.usage} times)`);
      });
    }
  }

  // Utility methods
  contextExists() {
    return fs.existsSync(path.join(this.outputDir, 'index.json'));
  }

  parseContextOptions(args) {
    const options = {};
    
    args.forEach(arg => {
      if (arg.startsWith('--rules=')) {
        options.ruleCategories = arg.split('=')[1].split(',');
      }
      if (arg === '--no-patterns') {
        options.includePatterns = false;
      }
      if (arg === '--no-metrics') {
        options.includeMetrics = false;
      }
    });
    
    return options;
  }

  getResultIcon(type) {
    switch (type) {
      case 'file': return '📄';
      case 'function': return '🔧';
      case 'component': return '🧩';
      case 'class': return '🏗️';
      default: return '📋';
    }
  }

  getSectionIcon(section) {
    const icons = {
      'Project Context': '🎯',
      'Most Used Imports': '📦',
      'Common Functions': '🔧',
      'Key Directories': '📁',
      'Quick Rules': '⚡',
      'Things to Avoid': '🚫',
      'Best Practices': '✅'
    };
    
    return icons[section] || '📋';
  }

  showHelp() {
    console.log(`
DevAI Context Manager - Help AI understand your codebase

Usage: devai <command> [options]

Commands:
  init                    Initialize DevAI and perform initial scan
  scan                    Perform full codebase scan
  watch                   Watch for file changes and update context
  
  context quick           Get AI-friendly project overview
  context full            Get complete project context
  context rules [cat]     Show project rules (optional category filter)
  context patterns        Show common code patterns  
  context metrics         Show code metrics and statistics
  
  search <query>          Search project context
  file <path>             Get context for specific file
  
  report                  Generate comprehensive context report
  status                  Show DevAI status and stats
  clean                   Remove all context data
  help                    Show this help message

Examples:
  devai init                           # Initialize project context
  devai context quick                  # Get quick AI overview
  devai search "Button component"      # Search for components
  devai file src/components/App.js     # Get file context
  devai context rules architectural    # Show architectural rules
  devai watch                         # Monitor changes in real-time

For more information, visit: https://github.com/your-repo/devai
    `);
  }
}

// Run CLI if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  const cli = new DevAICLI();
  cli.run().catch(console.error);
}

export { DevAICLI };