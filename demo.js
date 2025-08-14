#!/usr/bin/env node

import { DevAI } from './src/index.js';

console.log('🚀 DevAI Live Demo');
console.log('=================\n');

async function runDemo() {
    try {
        // Initialize DevAI
        console.log('📊 Initializing DevAI...');
        const devai = new DevAI({
            projectPath: process.cwd(),
            enableWatcher: false  // Disable for demo
        });

        await devai.initialize();
        console.log('✅ DevAI initialized successfully!\n');

        // Perform full scan
        console.log('🔍 Scanning project for patterns...');
        const result = await devai.performFullScan();
        
        console.log('✅ Scan completed!\n');

        // Display results
        console.log('📈 Scan Results:');
        console.log('================');
        console.log(`📁 Files analyzed: ${result.metrics.totalFiles || 'N/A'}`);
        console.log(`📝 Lines of code: ${result.metrics.totalLines || 'N/A'}`);
        console.log(`🧩 Patterns detected: ${Object.keys(result.patterns || {}).length}`);
        console.log(`📋 Rules generated: ${Object.keys(result.rules || {}).length}`);
        
        // Show top patterns
        if (result.patterns && Object.keys(result.patterns).length > 0) {
            console.log('\n🎯 Top Patterns Detected:');
            console.log('==========================');
            
            Object.entries(result.patterns).slice(0, 5).forEach(([category, data]) => {
                console.log(`  🔹 ${category}: ${Object.keys(data).length} items`);
                
                // Show a few examples
                const examples = Object.keys(data).slice(0, 3);
                if (examples.length > 0) {
                    examples.forEach(example => {
                        console.log(`    └─ ${example}`);
                    });
                }
            });
        }

        // Show generated rules
        if (result.rules && Object.keys(result.rules).length > 0) {
            console.log('\n📜 Generated Rules:');
            console.log('===================');
            
            Object.entries(result.rules).forEach(([category, rules]) => {
                console.log(`  📌 ${category}: ${Array.isArray(rules) ? rules.length : 'N/A'} rules`);
                
                if (Array.isArray(rules) && rules.length > 0) {
                    rules.slice(0, 2).forEach(rule => {
                        console.log(`    └─ ${rule.description || rule.name || rule}`);
                    });
                }
            });
        }

        // Test AI integration capabilities
        console.log('\n🤖 Testing AI Integrations:');
        console.log('============================');
        
        try {
            // Test Claude integration
            console.log('  🧠 Claude Integration: Testing...');
            await devai.claudeIntegration.generateClaudeFile();
            console.log('  🧠 Claude Integration: ✅ CLAUDE.md generated');
        } catch (error) {
            console.log(`  🧠 Claude Integration: ❌ ${error.message}`);
        }

        // Test context building
        console.log('\n🗂️ Context Management:');
        console.log('======================');
        
        try {
            const context = await devai.contextManager.buildContext();
            console.log('  ✅ Context built successfully');
            console.log(`  📊 Context sections: ${Object.keys(context).join(', ')}`);
            
            if (context.project) {
                console.log(`  🏷️ Project type: ${context.project.type || 'Unknown'}`);
                console.log(`  💻 Primary language: ${context.project.primaryLanguage || 'Unknown'}`);
                console.log(`  🛠️ Technologies: ${(context.project.technologies || []).join(', ') || 'None detected'}`);
            }
        } catch (error) {
            console.log(`  ❌ Context building failed: ${error.message}`);
        }

        console.log('\n🎉 Demo completed successfully!');
        console.log('\n💡 Next Steps:');
        console.log('==============');
        console.log('1. Check generated CLAUDE.md file');
        console.log('2. Review .devai/ directory for analysis results');
        console.log('3. Open dashboard/index.html for visual interface');
        console.log('4. Install JetBrains plugin for IDE integration');
        console.log('5. Set up GitHub Actions for CI/CD integration');

    } catch (error) {
        console.error('❌ Demo failed:', error.message);
        console.error('Stack:', error.stack);
    }
}

// Run the demo
runDemo();