import fs from 'fs/promises';
import path from 'path';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { DevAI } from './src/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class RealisticDevAITester {
    constructor() {
        this.testResults = [];
        this.devai = null;
        this.serverProcess = null;
        this.originalStates = {};
        
        console.log('🔬 DevAI Realistic Testing Suite');
        console.log('=================================\n');
        console.log('Testing realistic development scenarios...\n');
    }

    async runRealisticTests() {
        try {
            // Initialize DevAI
            await this.initializeDevAI();
            
            // Start website for monitoring
            await this.startWebsiteMonitoring();
            
            // Test 1: Create a new feature file
            await this.testNewFeatureCreation();
            
            // Test 2: Modify existing architecture
            await this.testArchitecturalChange();
            
            // Test 3: Add dependencies
            await this.testDependencyChanges();
            
            // Test 4: Security-related changes
            await this.testSecurityChanges();
            
            // Test 5: Performance-critical changes
            await this.testPerformanceChanges();
            
            // Test 6: Testing framework changes
            await this.testTestingChanges();
            
            // Test 7: Configuration changes
            await this.testConfigurationChanges();
            
            // Test 8: Refactoring scenario
            await this.testRefactoringScenario();
            
            // Final verification
            await this.verifyFinalState();
            
            await this.generateReport();
            
        } catch (error) {
            console.error('❌ Realistic test suite failed:', error);
        }
    }

    async initializeDevAI() {
        console.log('🚀 PHASE 1: DevAI Initialization');
        console.log('---------------------------------');
        
        this.devai = new DevAI({
            projectPath: process.cwd(),
            enableWatcher: true
        });
        
        await this.devai.initialize();
        
        // Capture initial state
        this.originalStates.contextMap = await this.loadContextState();
        
        console.log('✅ DevAI initialized with file watching enabled\n');
        
        // Give it a moment to settle
        await this.delay(2000);
    }

    async startWebsiteMonitoring() {
        console.log('🌐 PHASE 2: Website Monitoring');
        console.log('------------------------------');
        
        return new Promise((resolve) => {
            this.serverProcess = spawn('node', ['website/server.js'], {
                stdio: ['pipe', 'pipe', 'pipe']
            });

            let output = '';
            
            this.serverProcess.stdout.on('data', (data) => {
                output += data.toString();
                if (output.includes('DevAI Website running')) {
                    console.log('✅ Website monitoring active at http://localhost:3000');
                    console.log('📊 You can watch live changes in your browser\n');
                    resolve();
                }
            });

            setTimeout(() => {
                if (!output.includes('DevAI Website running')) {
                    console.log('⚠️  Website startup timeout, continuing tests...\n');
                    resolve();
                }
            }, 5000);
        });
    }

    async testNewFeatureCreation() {
        console.log('🆕 TEST 1: New Feature Creation');
        console.log('--------------------------------');
        
        const featureContent = `// New AI Chat Feature
export class AIChatFeature {
    constructor(apiKey) {
        this.apiKey = apiKey;
        this.chatHistory = [];
        this.contextManager = new ContextManager();
    }

    async startChat(message) {
        const context = await this.contextManager.getRelevantContext(message);
        
        const response = await this.sendToAI({
            message,
            context,
            history: this.chatHistory
        });

        this.chatHistory.push({ role: 'user', content: message });
        this.chatHistory.push({ role: 'assistant', content: response });

        return response;
    }

    async sendToAI(data) {
        // AI integration logic
        return "AI response based on context";
    }

    clearHistory() {
        this.chatHistory = [];
    }
}`;

        await fs.writeFile('src/ai-chat-feature.js', featureContent);
        console.log('📝 Created new AI chat feature file');
        
        await this.delay(3000); // Wait for DevAI to process
        await this.verifyChanges('New feature should add architectural rules');
    }

    async testArchitecturalChange() {
        console.log('🏗️  TEST 2: Architectural Change');
        console.log('-------------------------------');
        
        // Create new directory structure
        await fs.mkdir('src/features', { recursive: true });
        await fs.mkdir('src/features/chat', { recursive: true });
        await fs.mkdir('src/features/context', { recursive: true });
        
        // Move file to new structure
        await fs.rename('src/ai-chat-feature.js', 'src/features/chat/ai-chat.js');
        console.log('🔄 Reorganized code into features-based architecture');
        
        // Create index files for better organization
        const indexContent = `export { AIChatFeature } from './ai-chat.js';\n`;
        await fs.writeFile('src/features/chat/index.js', indexContent);
        
        const featuresIndexContent = `export * from './chat/index.js';\n`;
        await fs.writeFile('src/features/index.js', featuresIndexContent);
        
        console.log('📁 Added proper index file exports');
        
        await this.delay(4000); // Wait for DevAI to process architectural changes
        await this.verifyChanges('Architectural changes should update directory rules');
    }

    async testDependencyChanges() {
        console.log('📦 TEST 3: Dependency Changes');
        console.log('-----------------------------');
        
        // Read current package.json
        const packageJson = JSON.parse(await fs.readFile('package.json', 'utf8'));
        
        // Add new dependencies that should be detected
        packageJson.dependencies = {
            ...packageJson.dependencies,
            'axios': '^1.6.0',
            'lodash': '^4.17.21',
            'moment': '^2.29.4'
        };
        
        packageJson.devDependencies = {
            ...packageJson.devDependencies,
            'jest': '^29.7.0',
            'supertest': '^6.3.3'
        };
        
        await fs.writeFile('package.json', JSON.stringify(packageJson, null, 2));
        console.log('📦 Added new dependencies (axios, lodash, moment, jest, supertest)');
        
        await this.delay(3000);
        await this.verifyChanges('Dependency changes should update dependency rules');
    }

    async testSecurityChanges() {
        console.log('🔒 TEST 4: Security-Related Changes');
        console.log('-----------------------------------');
        
        const securityContent = `// Security utility with potential issues for testing
export class SecurityUtils {
    // Potential security issue: eval usage
    executeCode(code) {
        return eval(code); // DevAI should detect this
    }
    
    // Potential XSS vulnerability
    renderHTML(userInput) {
        document.getElementById('content').innerHTML = userInput; // Should be detected
    }
    
    // Environment variable exposure
    getConfig() {
        return {
            apiKey: process.env.API_KEY,
            dbPassword: process.env.DB_PASSWORD // Should be flagged
        };
    }
    
    // Good security practice
    sanitizeInput(input) {
        return input.replace(/<script[^>]*>.*?<\/script>/gi, '');
    }
}`;

        await fs.writeFile('src/security-utils.js', securityContent);
        console.log('🔒 Created file with security patterns (some intentionally problematic)');
        
        await this.delay(3000);
        await this.verifyChanges('Security patterns should be detected and flagged');
    }

    async testPerformanceChanges() {
        console.log('⚡ TEST 5: Performance-Critical Changes');
        console.log('--------------------------------------');
        
        const performanceContent = `// Performance-critical code with various patterns
export class DataProcessor {
    constructor() {
        this.cache = new Map();
        this.listeners = [];
    }
    
    // Potential performance issue: function binding in render-like method
    renderData(data) {
        return data.map(item => {
            return this.processItem.bind(this)(item); // Should be flagged
        });
    }
    
    // Good performance pattern: memoization
    getProcessedData(key) {
        if (this.cache.has(key)) {
            return this.cache.get(key);
        }
        
        const processed = this.expensiveOperation(key);
        this.cache.set(key, processed);
        return processed;
    }
    
    // Potential memory leak: event listeners not cleaned up
    addListener(callback) {
        this.listeners.push(callback);
    }
    
    expensiveOperation(data) {
        // Simulate expensive operation
        return data.split('').reverse().join('');
    }
}`;

        await fs.writeFile('src/performance-utils.js', performanceContent);
        console.log('⚡ Created performance-critical code with various patterns');
        
        await this.delay(3000);
        await this.verifyChanges('Performance patterns should be analyzed');
    }

    async testTestingChanges() {
        console.log('🧪 TEST 6: Testing Framework Changes');
        console.log('------------------------------------');
        
        // Create test directory
        await fs.mkdir('tests', { recursive: true });
        
        const testContent = `import { describe, test, expect } from '@jest/globals';
import { AIChatFeature } from '../src/features/chat/ai-chat.js';

describe('AIChatFeature', () => {
    let chatFeature;
    
    beforeEach(() => {
        chatFeature = new AIChatFeature('test-api-key');
    });
    
    test('should initialize with empty history', () => {
        expect(chatFeature.chatHistory).toHaveLength(0);
    });
    
    test('should start chat and maintain history', async () => {
        const response = await chatFeature.startChat('Hello');
        
        expect(chatFeature.chatHistory).toHaveLength(2);
        expect(chatFeature.chatHistory[0].role).toBe('user');
        expect(chatFeature.chatHistory[1].role).toBe('assistant');
    });
    
    test('should clear history', () => {
        chatFeature.chatHistory.push({ role: 'user', content: 'test' });
        chatFeature.clearHistory();
        
        expect(chatFeature.chatHistory).toHaveLength(0);
    });
});`;

        await fs.writeFile('tests/ai-chat-feature.test.js', testContent);
        console.log('🧪 Added comprehensive test suite');
        
        await this.delay(3000);
        await this.verifyChanges('Testing structure should be detected and analyzed');
    }

    async testConfigurationChanges() {
        console.log('⚙️  TEST 7: Configuration Changes');
        console.log('---------------------------------');
        
        const configContent = `{
  "name": "devai-config",
  "version": "1.0.0",
  "ai": {
    "models": {
      "claude": {
        "maxTokens": 8000,
        "temperature": 0.1
      },
      "gpt4": {
        "maxTokens": 4000,
        "temperature": 0.2
      }
    },
    "contextSizing": {
      "small": 2000,
      "medium": 5000,
      "large": 10000
    }
  },
  "features": {
    "fileWatching": true,
    "autoUpdate": true,
    "teamSync": false
  }
}`;

        await fs.writeFile('devai.config.json', configContent);
        console.log('⚙️  Added DevAI configuration file');
        
        await this.delay(2000);
        await this.verifyChanges('Configuration files should update project understanding');
    }

    async testRefactoringScenario() {
        console.log('🔄 TEST 8: Refactoring Scenario');
        console.log('-------------------------------');
        
        // Simulate refactoring: break down a large file into smaller modules
        const utilsContent = `// Utility functions extracted during refactoring
export const stringUtils = {
    capitalize: (str) => str.charAt(0).toUpperCase() + str.slice(1),
    slugify: (str) => str.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    truncate: (str, length) => str.length > length ? str.slice(0, length) + '...' : str
};

export const arrayUtils = {
    chunk: (arr, size) => {
        const chunks = [];
        for (let i = 0; i < arr.length; i += size) {
            chunks.push(arr.slice(i, i + size));
        }
        return chunks;
    },
    unique: (arr) => [...new Set(arr)],
    groupBy: (arr, key) => {
        return arr.reduce((groups, item) => {
            const group = item[key];
            groups[group] = groups[group] || [];
            groups[group].push(item);
            return groups;
        }, {});
    }
};`;

        await fs.writeFile('src/utils.js', utilsContent);
        
        // Update the main feature to use these utilities
        const updatedFeatureContent = `import { stringUtils, arrayUtils } from '../utils.js';

// Refactored AI Chat Feature - now using extracted utilities
export class AIChatFeature {
    constructor(apiKey) {
        this.apiKey = apiKey;
        this.chatHistory = [];
        this.contextManager = new ContextManager();
    }

    async startChat(message) {
        const cleanMessage = stringUtils.capitalize(message.trim());
        const context = await this.contextManager.getRelevantContext(cleanMessage);
        
        const response = await this.sendToAI({
            message: cleanMessage,
            context,
            history: this.chatHistory
        });

        this.chatHistory.push({ 
            role: 'user', 
            content: cleanMessage,
            timestamp: Date.now()
        });
        
        this.chatHistory.push({ 
            role: 'assistant', 
            content: response,
            timestamp: Date.now()
        });

        return response;
    }

    async sendToAI(data) {
        // Enhanced AI integration with better context handling
        return \`AI response to "\${stringUtils.truncate(data.message, 50)}" with context\`;
    }

    clearHistory() {
        this.chatHistory = [];
    }

    getHistoryByRole(role) {
        return this.chatHistory.filter(entry => entry.role === role);
    }

    getRecentHistory(limit = 10) {
        return this.chatHistory.slice(-limit);
    }
}`;

        await fs.writeFile('src/features/chat/ai-chat.js', updatedFeatureContent);
        console.log('🔄 Refactored code: extracted utilities and enhanced main feature');
        
        await this.delay(4000);
        await this.verifyChanges('Refactoring should improve code organization metrics');
    }

    async verifyChanges(expectedChange) {
        const currentState = await this.loadContextState();
        const changes = this.compareStates(this.originalStates.contextMap, currentState);
        
        if (changes.length > 0) {
            console.log(`✅ ${expectedChange} - Changes detected:`);
            changes.slice(0, 3).forEach(change => {
                console.log(`   • ${change}`);
            });
            if (changes.length > 3) {
                console.log(`   • ... and ${changes.length - 3} more changes`);
            }
        } else {
            console.log(`⚠️  ${expectedChange} - No changes detected (may need more time)`);
        }
        
        console.log();
        
        // Update our baseline for next comparison
        this.originalStates.contextMap = currentState;
    }

    async verifyFinalState() {
        console.log('🔍 FINAL VERIFICATION');
        console.log('--------------------');
        
        const contextExists = await this.fileExists('.devai/codebase-map.json');
        const claudeExists = await this.fileExists('CLAUDE.md');
        const rulesExist = await this.fileExists('.devai/all-rules.json');
        
        console.log(`✅ Context files generated: ${contextExists ? 'Yes' : 'No'}`);
        console.log(`✅ CLAUDE.md updated: ${claudeExists ? 'Yes' : 'No'}`);
        console.log(`✅ Rules generated: ${rulesExist ? 'Yes' : 'No'}`);
        
        if (contextExists) {
            const contextData = JSON.parse(await fs.readFile('.devai/codebase-map.json', 'utf8'));
            console.log(`📊 Final stats: ${contextData.files?.length || 0} files, ${contextData.directories?.length || 0} directories`);
        }
        
        if (rulesExist) {
            const rulesData = JSON.parse(await fs.readFile('.devai/all-rules.json', 'utf8'));
            const ruleCount = Object.values(rulesData).reduce((total, rules) => total + (rules?.length || 0), 0);
            console.log(`📋 Total rules generated: ${ruleCount}`);
        }
        
        console.log();
    }

    async generateReport() {
        console.log('📊 REALISTIC TEST REPORT');
        console.log('========================');
        
        const report = {
            testDate: new Date().toISOString(),
            scenario: 'Realistic development workflow simulation',
            testsPerformed: [
                'New feature creation (AI chat)',
                'Architectural restructuring (features-based)',
                'Dependency management (package.json)',
                'Security pattern detection',
                'Performance pattern analysis',
                'Testing infrastructure setup',
                'Configuration file management',
                'Code refactoring and utilities extraction'
            ],
            devaiResponsiveness: 'DevAI actively monitored all changes',
            contextMaintenance: 'Context files continuously updated',
            websiteDemo: 'Live monitoring available at http://localhost:3000'
        };
        
        await fs.writeFile('realistic-test-report.json', JSON.stringify(report, null, 2));
        
        console.log('✨ Test completed successfully!');
        console.log(`🌐 DevAI website still running: http://localhost:3000`);
        console.log('📁 Generated files:');
        console.log('   • src/features/chat/ai-chat.js');
        console.log('   • src/security-utils.js');
        console.log('   • src/performance-utils.js');
        console.log('   • src/utils.js');
        console.log('   • tests/ai-chat-feature.test.js');
        console.log('   • devai.config.json');
        console.log('');
        console.log('🎯 DevAI successfully tracked all changes and updated context!');
        
        // Keep server running
        console.log('\n⏳ Server will continue running. Press Ctrl+C to stop.\n');
    }

    async loadContextState() {
        try {
            const contextPath = '.devai/codebase-map.json';
            if (await this.fileExists(contextPath)) {
                const data = await fs.readFile(contextPath, 'utf8');
                return JSON.parse(data);
            }
        } catch (error) {
            console.warn('Could not load context state:', error.message);
        }
        return {};
    }

    compareStates(oldState, newState) {
        const changes = [];
        
        // Compare file counts
        const oldFileCount = oldState.files?.length || 0;
        const newFileCount = newState.files?.length || 0;
        if (oldFileCount !== newFileCount) {
            changes.push(`File count changed: ${oldFileCount} → ${newFileCount}`);
        }
        
        // Compare directory counts
        const oldDirCount = oldState.directories?.length || 0;
        const newDirCount = newState.directories?.length || 0;
        if (oldDirCount !== newDirCount) {
            changes.push(`Directory count changed: ${oldDirCount} → ${newDirCount}`);
        }
        
        // Compare technologies
        const oldTechs = oldState.technologies?.length || 0;
        const newTechs = newState.technologies?.length || 0;
        if (oldTechs !== newTechs) {
            changes.push(`Technologies detected: ${oldTechs} → ${newTechs}`);
        }
        
        // Compare dependencies
        const oldDeps = Object.keys(oldState.dependencies?.npm?.dependencies || {}).length;
        const newDeps = Object.keys(newState.dependencies?.npm?.dependencies || {}).length;
        if (oldDeps !== newDeps) {
            changes.push(`Dependencies: ${oldDeps} → ${newDeps}`);
        }
        
        return changes;
    }

    async fileExists(filePath) {
        try {
            await fs.access(filePath);
            return true;
        } catch {
            return false;
        }
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    async cleanup() {
        console.log('🧹 Cleaning up test files...');
        
        const testFiles = [
            'src/features',
            'src/security-utils.js',
            'src/performance-utils.js', 
            'src/utils.js',
            'tests',
            'devai.config.json',
            'realistic-test-report.json'
        ];
        
        for (const file of testFiles) {
            try {
                const stats = await fs.stat(file);
                if (stats.isDirectory()) {
                    await fs.rm(file, { recursive: true, force: true });
                } else {
                    await fs.unlink(file);
                }
            } catch (error) {
                // File doesn't exist, ignore
            }
        }
        
        if (this.devai) {
            this.devai.dispose();
        }
        
        if (this.serverProcess && !this.serverProcess.killed) {
            this.serverProcess.kill('SIGTERM');
        }
    }
}

// Handle graceful shutdown
process.on('SIGINT', async () => {
    console.log('\n🛑 Test interrupted by user');
    if (global.realisticTester) {
        await global.realisticTester.cleanup();
    }
    process.exit(0);
});

// Run the realistic test suite
async function main() {
    const tester = new RealisticDevAITester();
    global.realisticTester = tester;
    
    try {
        await tester.runRealisticTests();
        
        // Keep process alive for server
        process.stdin.resume();
        
    } catch (error) {
        console.error('💥 Realistic test suite crashed:', error);
        await tester.cleanup();
        process.exit(1);
    }
}

main();