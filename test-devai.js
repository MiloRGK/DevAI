#!/usr/bin/env node

/**
 * DevAI System Test Runner
 * Tests all major components of the DevAI system
 */

import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class DevAITester {
    constructor() {
        this.results = {
            core: {},
            integrations: {},
            dashboard: {},
            jetbrains: {},
            github: {}
        };
        this.projectPath = process.cwd();
        console.log('🧠 DevAI System Test Runner');
        console.log('='.repeat(50));
    }

    async runTests() {
        try {
            console.log('\n🔍 Testing DevAI System Components...\n');
            
            await this.testCoreComponents();
            await this.testIntegrations();
            await this.testDashboard();
            await this.testJetBrainsPlugin();
            await this.testGitHubActions();
            
            this.generateTestReport();
            
        } catch (error) {
            console.error('❌ Test runner failed:', error.message);
            process.exit(1);
        }
    }

    async testCoreComponents() {
        console.log('🚀 Testing Core DevAI Components...');
        
        // Test 1: DevAI Class Initialization
        console.log('  📝 Testing DevAI class initialization...');
        try {
            const { DevAI } = await import('./src/index.js');
            const devai = new DevAI({ projectPath: this.projectPath });
            await devai.initialize();
            
            this.results.core.initialization = '✅ PASS';
            console.log('    ✅ DevAI initialization successful');
        } catch (error) {
            this.results.core.initialization = `❌ FAIL: ${error.message}`;
            console.log(`    ❌ DevAI initialization failed: ${error.message}`);
        }

        // Test 2: Scanner Functionality
        console.log('  🔍 Testing Scanner functionality...');
        try {
            const { Scanner } = await import('./src/scanner.js');
            const scanner = new Scanner(this.projectPath);
            
            const analysis = await scanner.scanProject();
            
            if (analysis && analysis.files && analysis.patterns) {
                this.results.core.scanner = '✅ PASS';
                console.log('    ✅ Scanner analysis successful');
                console.log(`    📊 Found ${analysis.files.length} files, ${Object.keys(analysis.patterns).length} patterns`);
            } else {
                this.results.core.scanner = '❌ FAIL: Invalid analysis structure';
                console.log('    ❌ Scanner returned invalid analysis');
            }
        } catch (error) {
            this.results.core.scanner = `❌ FAIL: ${error.message}`;
            console.log(`    ❌ Scanner failed: ${error.message}`);
        }

        // Test 3: Rule Generator
        console.log('  📋 Testing Rule Generator...');
        try {
            const { RuleGenerator } = await import('./src/rule-generator.js');
            const ruleGenerator = new RuleGenerator();
            
            // Mock analysis data for testing
            const mockAnalysis = {
                patterns: {
                    functions: { 'testFunction': { name: 'testFunction', type: 'function' } },
                    imports: { 'testImport': { name: 'testImport', type: 'import' } }
                },
                metrics: { totalFiles: 10, totalLines: 1000 }
            };
            
            const rules = await ruleGenerator.generateRules(mockAnalysis);
            
            if (rules && Object.keys(rules).length > 0) {
                this.results.core.ruleGenerator = '✅ PASS';
                console.log('    ✅ Rule generation successful');
                console.log(`    📜 Generated ${Object.keys(rules).length} rule categories`);
            } else {
                this.results.core.ruleGenerator = '❌ FAIL: No rules generated';
                console.log('    ❌ Rule generation failed');
            }
        } catch (error) {
            this.results.core.ruleGenerator = `❌ FAIL: ${error.message}`;
            console.log(`    ❌ Rule generator failed: ${error.message}`);
        }

        // Test 4: Context Manager
        console.log('  🗂️  Testing Context Manager...');
        try {
            const { ContextManager } = await import('./src/context-manager.js');
            const contextManager = new ContextManager(this.projectPath);
            
            const context = await contextManager.buildContext();
            
            if (context && context.project && context.patterns) {
                this.results.core.contextManager = '✅ PASS';
                console.log('    ✅ Context building successful');
                console.log(`    🎯 Context includes: ${Object.keys(context).join(', ')}`);
            } else {
                this.results.core.contextManager = '❌ FAIL: Invalid context structure';
                console.log('    ❌ Context building failed');
            }
        } catch (error) {
            this.results.core.contextManager = `❌ FAIL: ${error.message}`;
            console.log(`    ❌ Context manager failed: ${error.message}`);
        }
    }

    async testIntegrations() {
        console.log('\n🤖 Testing AI Integrations...');

        // Test AI Integration Manager
        console.log('  🔗 Testing Integration Manager...');
        try {
            const { IntegrationManager } = await import('./src/ai-integrations/integration-manager.js');
            const integrationManager = new IntegrationManager(this.projectPath);
            
            // Test loading integrations
            const integrations = await integrationManager.loadIntegrations();
            
            this.results.integrations.manager = '✅ PASS';
            console.log('    ✅ Integration manager initialized');
            console.log(`    🔌 Available integrations: ${Object.keys(integrations).join(', ')}`);
        } catch (error) {
            this.results.integrations.manager = `❌ FAIL: ${error.message}`;
            console.log(`    ❌ Integration manager failed: ${error.message}`);
        }

        // Test MCP Server
        console.log('  📡 Testing MCP Server...');
        try {
            const { MCPServer } = await import('./src/mcp-server.js');
            const mcpServer = new MCPServer(this.projectPath);
            
            // Test server initialization without actually starting
            const tools = mcpServer.getAvailableTools();
            
            if (tools && tools.length > 0) {
                this.results.integrations.mcp = '✅ PASS';
                console.log('    ✅ MCP server tools available');
                console.log(`    🛠️  Available tools: ${tools.map(t => t.name).join(', ')}`);
            } else {
                this.results.integrations.mcp = '❌ FAIL: No tools available';
                console.log('    ❌ MCP server has no tools');
            }
        } catch (error) {
            this.results.integrations.mcp = `❌ FAIL: ${error.message}`;
            console.log(`    ❌ MCP server failed: ${error.message}`);
        }

        // Test Claude Integration
        console.log('  🧠 Testing Claude Integration...');
        try {
            const { ClaudeIntegration } = await import('./src/claude-integration.js');
            const claudeIntegration = new ClaudeIntegration(this.projectPath);
            
            // Test CLAUDE.md generation
            await claudeIntegration.generateClaudeFile();
            
            const claudeFilePath = path.join(this.projectPath, 'CLAUDE.md');
            if (fs.existsSync(claudeFilePath)) {
                this.results.integrations.claude = '✅ PASS';
                console.log('    ✅ CLAUDE.md generated successfully');
            } else {
                this.results.integrations.claude = '❌ FAIL: CLAUDE.md not created';
                console.log('    ❌ CLAUDE.md generation failed');
            }
        } catch (error) {
            this.results.integrations.claude = `❌ FAIL: ${error.message}`;
            console.log(`    ❌ Claude integration failed: ${error.message}`);
        }
    }

    async testDashboard() {
        console.log('\n📊 Testing Visual Dashboard...');

        // Test Dashboard Files
        console.log('  🌐 Testing Dashboard Files...');
        const dashboardFiles = [
            'dashboard/index.html',
            'dashboard/styles.css',
            'dashboard/dashboard.js'
        ];

        let filesExist = 0;
        dashboardFiles.forEach(file => {
            if (fs.existsSync(path.join(this.projectPath, file))) {
                filesExist++;
                console.log(`    ✅ ${file} exists`);
            } else {
                console.log(`    ❌ ${file} missing`);
            }
        });

        if (filesExist === dashboardFiles.length) {
            this.results.dashboard.files = '✅ PASS';
            console.log('    ✅ All dashboard files present');
        } else {
            this.results.dashboard.files = `❌ FAIL: ${filesExist}/${dashboardFiles.length} files found`;
        }

        // Test Dashboard HTML Structure
        console.log('  📄 Testing Dashboard HTML structure...');
        try {
            const htmlPath = path.join(this.projectPath, 'dashboard/index.html');
            const htmlContent = fs.readFileSync(htmlPath, 'utf8');
            
            const requiredElements = [
                'dashboard-container',
                'sidebar',
                'content-area',
                'overview-tab',
                'context-tab'
            ];

            const foundElements = requiredElements.filter(element => 
                htmlContent.includes(element)
            );

            if (foundElements.length === requiredElements.length) {
                this.results.dashboard.structure = '✅ PASS';
                console.log('    ✅ Dashboard HTML structure valid');
            } else {
                this.results.dashboard.structure = `❌ FAIL: Missing elements`;
                console.log(`    ❌ Missing elements: ${requiredElements.filter(e => !foundElements.includes(e)).join(', ')}`);
            }
        } catch (error) {
            this.results.dashboard.structure = `❌ FAIL: ${error.message}`;
            console.log(`    ❌ Dashboard structure test failed: ${error.message}`);
        }
    }

    async testJetBrainsPlugin() {
        console.log('\n🔌 Testing JetBrains Plugin...');

        // Test Plugin Files
        console.log('  📁 Testing Plugin Files...');
        const pluginFiles = [
            'jetbrains-plugin/build.gradle.kts',
            'jetbrains-plugin/src/main/resources/META-INF/plugin.xml',
            'jetbrains-plugin/src/main/kotlin/com/devai/services/DevAIProjectService.kt',
            'jetbrains-plugin/src/main/kotlin/com/devai/core/DevAIManager.kt'
        ];

        let pluginFilesExist = 0;
        pluginFiles.forEach(file => {
            if (fs.existsSync(path.join(this.projectPath, file))) {
                pluginFilesExist++;
                console.log(`    ✅ ${file} exists`);
            } else {
                console.log(`    ❌ ${file} missing`);
            }
        });

        if (pluginFilesExist === pluginFiles.length) {
            this.results.jetbrains.files = '✅ PASS';
            console.log('    ✅ All plugin files present');
        } else {
            this.results.jetbrains.files = `❌ FAIL: ${pluginFilesExist}/${pluginFiles.length} files found`;
        }

        // Test Plugin Configuration
        console.log('  ⚙️ Testing Plugin Configuration...');
        try {
            const pluginXmlPath = path.join(this.projectPath, 'jetbrains-plugin/src/main/resources/META-INF/plugin.xml');
            const pluginXmlContent = fs.readFileSync(pluginXmlPath, 'utf8');
            
            const requiredElements = [
                'com.devai.context-manager',
                'DevAI Context Manager',
                'DevAIApplicationService',
                'DevAIProjectService'
            ];

            const foundElements = requiredElements.filter(element => 
                pluginXmlContent.includes(element)
            );

            if (foundElements.length === requiredElements.length) {
                this.results.jetbrains.config = '✅ PASS';
                console.log('    ✅ Plugin configuration valid');
            } else {
                this.results.jetbrains.config = `❌ FAIL: Missing configuration`;
            }
        } catch (error) {
            this.results.jetbrains.config = `❌ FAIL: ${error.message}`;
            console.log(`    ❌ Plugin configuration test failed: ${error.message}`);
        }
    }

    async testGitHubActions() {
        console.log('\n🚀 Testing GitHub Actions...');

        // Test Workflow Files
        console.log('  📋 Testing Workflow Files...');
        const workflowFiles = [
            '.github/workflows/devai-context-analysis.yml',
            '.github/workflows/devai-team-sync.yml',
            '.github/workflows/devai-release-context.yml'
        ];

        let workflowFilesExist = 0;
        workflowFiles.forEach(file => {
            if (fs.existsSync(path.join(this.projectPath, file))) {
                workflowFilesExist++;
                console.log(`    ✅ ${file} exists`);
            } else {
                console.log(`    ❌ ${file} missing`);
            }
        });

        if (workflowFilesExist === workflowFiles.length) {
            this.results.github.workflows = '✅ PASS';
            console.log('    ✅ All workflow files present');
        } else {
            this.results.github.workflows = `❌ FAIL: ${workflowFilesExist}/${workflowFiles.length} files found`;
        }

        // Test Custom Actions
        console.log('  🛠️ Testing Custom Actions...');
        const actionFiles = [
            '.github/actions/setup-devai/action.yml',
            '.github/actions/context-pr-comment/action.yml'
        ];

        let actionFilesExist = 0;
        actionFiles.forEach(file => {
            if (fs.existsSync(path.join(this.projectPath, file))) {
                actionFilesExist++;
                console.log(`    ✅ ${file} exists`);
            } else {
                console.log(`    ❌ ${file} missing`);
            }
        });

        if (actionFilesExist === actionFiles.length) {
            this.results.github.actions = '✅ PASS';
            console.log('    ✅ All custom actions present');
        } else {
            this.results.github.actions = `❌ FAIL: ${actionFilesExist}/${actionFiles.length} files found`;
        }
    }

    generateTestReport() {
        console.log('\n' + '='.repeat(60));
        console.log('📊 DevAI System Test Report');
        console.log('='.repeat(60));

        // Core Components
        console.log('\n🚀 Core Components:');
        Object.entries(this.results.core).forEach(([component, result]) => {
            console.log(`  ${component}: ${result}`);
        });

        // AI Integrations
        console.log('\n🤖 AI Integrations:');
        Object.entries(this.results.integrations).forEach(([integration, result]) => {
            console.log(`  ${integration}: ${result}`);
        });

        // Visual Dashboard
        console.log('\n📊 Visual Dashboard:');
        Object.entries(this.results.dashboard).forEach(([component, result]) => {
            console.log(`  ${component}: ${result}`);
        });

        // JetBrains Plugin
        console.log('\n🔌 JetBrains Plugin:');
        Object.entries(this.results.jetbrains).forEach(([component, result]) => {
            console.log(`  ${component}: ${result}`);
        });

        // GitHub Actions
        console.log('\n🚀 GitHub Actions:');
        Object.entries(this.results.github).forEach(([component, result]) => {
            console.log(`  ${component}: ${result}`);
        });

        // Calculate overall success rate
        const allResults = [
            ...Object.values(this.results.core),
            ...Object.values(this.results.integrations),
            ...Object.values(this.results.dashboard),
            ...Object.values(this.results.jetbrains),
            ...Object.values(this.results.github)
        ];

        const passCount = allResults.filter(result => result.includes('✅')).length;
        const totalCount = allResults.length;
        const successRate = Math.round((passCount / totalCount) * 100);

        console.log('\n' + '='.repeat(60));
        console.log(`🎯 Overall Test Results: ${passCount}/${totalCount} passed (${successRate}%)`);
        
        if (successRate >= 80) {
            console.log('🎉 DevAI System is ready for use!');
        } else if (successRate >= 60) {
            console.log('⚠️  DevAI System has some issues but is functional');
        } else {
            console.log('❌ DevAI System needs significant fixes');
        }

        console.log('='.repeat(60));

        // Save detailed report to file
        this.saveDetailedReport();
    }

    saveDetailedReport() {
        const reportData = {
            timestamp: new Date().toISOString(),
            results: this.results,
            summary: this.calculateSummary()
        };

        const reportPath = path.join(this.projectPath, 'devai-test-report.json');
        fs.writeFileSync(reportPath, JSON.stringify(reportData, null, 2));
        
        console.log(`\n📄 Detailed test report saved to: ${reportPath}`);
    }

    calculateSummary() {
        const allResults = [
            ...Object.values(this.results.core),
            ...Object.values(this.results.integrations),
            ...Object.values(this.results.dashboard),
            ...Object.values(this.results.jetbrains),
            ...Object.values(this.results.github)
        ];

        const passCount = allResults.filter(result => result.includes('✅')).length;
        const failCount = allResults.filter(result => result.includes('❌')).length;
        const totalCount = allResults.length;

        return {
            total: totalCount,
            passed: passCount,
            failed: failCount,
            successRate: Math.round((passCount / totalCount) * 100)
        };
    }
}

// Run the tests
if (import.meta.url === `file://${__filename}`) {
    const tester = new DevAITester();
    tester.runTests().catch(error => {
        console.error('❌ Test execution failed:', error);
        process.exit(1);
    });
}

export default DevAITester;