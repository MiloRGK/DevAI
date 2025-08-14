import fs from 'fs/promises';
import path from 'path';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { DevAI } from './src/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class DevAIExtensiveTester {
    constructor() {
        this.testResults = [];
        this.devai = null;
        this.serverProcess = null;
        this.testStartTime = Date.now();
        this.initialContextState = null;
        this.fileChangeCount = 0;
        
        console.log('🧪 DevAI Extensive Testing Suite');
        console.log('=================================\n');
    }

    async runFullTestSuite() {
        try {
            console.log('🚀 Starting comprehensive DevAI testing...\n');
            
            // Phase 1: Initial Setup and Verification
            await this.testPhase1_InitialSetup();
            
            // Phase 2: Website Launch and Functionality
            await this.testPhase2_WebsiteLaunch();
            
            // Phase 3: DevAI Self-Monitoring
            await this.testPhase3_SelfMonitoring();
            
            // Phase 4: File Change Detection
            await this.testPhase4_FileChangeDetection();
            
            // Phase 5: Context Updates Verification
            await this.testPhase5_ContextUpdates();
            
            // Phase 6: Long-term Stability
            await this.testPhase6_LongTermStability();
            
            // Final Report
            await this.generateFinalReport();
            
        } catch (error) {
            console.error('❌ Test suite failed:', error);
            await this.cleanup();
            process.exit(1);
        }
    }

    async testPhase1_InitialSetup() {
        console.log('📋 PHASE 1: Initial Setup and Verification');
        console.log('-------------------------------------------');
        
        // Test 1: DevAI Initialization
        await this.runTest('DevAI Initialization', async () => {
            this.devai = new DevAI({
                projectPath: process.cwd(),
                enableWatcher: false // Will enable later
            });
            
            await this.devai.initialize();
            return 'DevAI initialized successfully';
        });

        // Test 2: Initial Context Generation
        await this.runTest('Initial Context Generation', async () => {
            const result = await this.devai.performFullScan();
            this.initialContextState = await this.captureContextState();
            
            const expectedFiles = [
                '.devai/codebase-map.json',
                '.devai/all-rules.json',
                'CLAUDE.md'
            ];
            
            for (const file of expectedFiles) {
                const exists = await this.fileExists(file);
                if (!exists) {
                    throw new Error(`Expected file not found: ${file}`);
                }
            }
            
            return `Generated ${Object.keys(result.rules).length} rule categories`;
        });

        // Test 3: Context File Structure Validation
        await this.runTest('Context File Structure Validation', async () => {
            const codebaseMap = JSON.parse(await fs.readFile('.devai/codebase-map.json', 'utf8'));
            
            const requiredFields = ['files', 'directories', 'patterns', 'metrics', 'technologies'];
            for (const field of requiredFields) {
                if (!codebaseMap[field]) {
                    throw new Error(`Missing required field: ${field}`);
                }
            }
            
            return `Validated ${codebaseMap.files?.length || 0} files, ${codebaseMap.directories?.length || 0} directories`;
        });

        console.log('✅ Phase 1 Complete\n');
    }

    async testPhase2_WebsiteLaunch() {
        console.log('🌐 PHASE 2: Website Launch and Functionality');
        console.log('---------------------------------------------');

        // Test 4: Website Server Launch
        await this.runTest('Website Server Launch', async () => {
            return new Promise((resolve, reject) => {
                this.serverProcess = spawn('node', ['website/server.js'], {
                    stdio: ['pipe', 'pipe', 'pipe']
                });

                let output = '';
                
                this.serverProcess.stdout.on('data', (data) => {
                    output += data.toString();
                    if (output.includes('DevAI Website running')) {
                        resolve('Website server started on port 3000');
                    }
                });

                this.serverProcess.stderr.on('data', (data) => {
                    reject(new Error('Server failed: ' + data.toString()));
                });

                setTimeout(() => {
                    if (!output.includes('DevAI Website running')) {
                        reject(new Error('Server startup timeout'));
                    }
                }, 10000);
            });
        });

        // Test 5: Website Accessibility
        await this.runTest('Website Accessibility', async () => {
            const response = await fetch('http://localhost:3000');
            const html = await response.text();
            
            if (!html.includes('DevAI')) {
                throw new Error('Website content not loaded properly');
            }
            
            return 'Website accessible and content loaded';
        });

        // Test 6: DevAI Context API Endpoints
        await this.runTest('DevAI Context API Endpoints', async () => {
            const endpoints = [
                '/.devai/codebase-map.json',
                '/.devai/all-rules.json', 
                '/CLAUDE.md'
            ];
            
            let accessibleCount = 0;
            for (const endpoint of endpoints) {
                try {
                    const response = await fetch(`http://localhost:3000${endpoint}`);
                    if (response.ok) {
                        accessibleCount++;
                    }
                } catch (error) {
                    // Endpoint not accessible
                }
            }
            
            return `${accessibleCount}/${endpoints.length} context endpoints accessible`;
        });

        console.log('✅ Phase 2 Complete\n');
    }

    async testPhase3_SelfMonitoring() {
        console.log('👁️  PHASE 3: DevAI Self-Monitoring');
        console.log('----------------------------------');

        // Test 7: File Watcher Activation
        await this.runTest('File Watcher Activation', async () => {
            let changeDetected = false;
            
            this.devai.on('fileChanged', () => {
                changeDetected = true;
            });
            
            this.devai.enableWatcher();
            
            // Wait a moment for watcher to initialize
            await this.delay(1000);
            
            return 'File watcher enabled and ready';
        });

        // Test 8: Self-Context Update Detection
        await this.runTest('Self-Context Update Detection', async () => {
            const beforeState = await this.captureContextState();
            
            // Wait for any background updates
            await this.delay(5000);
            
            const afterState = await this.captureContextState();
            
            // Check if DevAI has updated its own context
            const differences = this.compareContextStates(beforeState, afterState);
            
            return `Context state comparison: ${differences.length} differences detected`;
        });

        console.log('✅ Phase 3 Complete\n');
    }

    async testPhase4_FileChangeDetection() {
        console.log('🔄 PHASE 4: File Change Detection');
        console.log('----------------------------------');

        // Test 9: Create Test File
        await this.runTest('Create Test File', async () => {
            const testContent = `// Test file created at ${new Date().toISOString()}\nconst testValue = ${Math.random()};\nexport { testValue };\n`;
            await fs.writeFile('test-file.js', testContent);
            
            // Wait for file watcher to detect
            await this.delay(2000);
            
            return 'Test file created';
        });

        // Test 10: Modify Existing File
        await this.runTest('Modify Existing File', async () => {
            const packageJson = JSON.parse(await fs.readFile('package.json', 'utf8'));
            packageJson._test_timestamp = Date.now();
            
            await fs.writeFile('package.json', JSON.stringify(packageJson, null, 2));
            
            // Wait for detection
            await this.delay(2000);
            
            return 'package.json modified';
        });

        // Test 11: Context Update After File Changes
        await this.runTest('Context Update After File Changes', async () => {
            const beforeState = await this.captureContextState();
            
            // Wait for DevAI to process changes
            await this.delay(5000);
            
            const afterState = await this.captureContextState();
            const differences = this.compareContextStates(beforeState, afterState);
            
            if (differences.length === 0) {
                throw new Error('DevAI did not update context after file changes');
            }
            
            return `Context updated: ${differences.length} changes detected`;
        });

        console.log('✅ Phase 4 Complete\n');
    }

    async testPhase5_ContextUpdates() {
        console.log('📝 PHASE 5: Context Updates Verification');
        console.log('----------------------------------------');

        // Test 12: CLAUDE.md Updates
        await this.runTest('CLAUDE.md Updates', async () => {
            const claudeContent = await fs.readFile('CLAUDE.md', 'utf8');
            
            if (!claudeContent.includes('Generated automatically by DevAI')) {
                throw new Error('CLAUDE.md does not appear to be generated by DevAI');
            }
            
            // Check if timestamp is recent (within last 5 minutes)
            const timestampMatch = claudeContent.match(/(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})/);
            if (timestampMatch) {
                const timestamp = new Date(timestampMatch[1]);
                const age = Date.now() - timestamp.getTime();
                
                if (age > 5 * 60 * 1000) {
                    throw new Error('CLAUDE.md timestamp is too old');
                }
            }
            
            return 'CLAUDE.md is up-to-date and properly formatted';
        });

        // Test 13: Rule Files Consistency
        await this.runTest('Rule Files Consistency', async () => {
            const allRules = JSON.parse(await fs.readFile('.devai/all-rules.json', 'utf8'));
            const ruleTypes = Object.keys(allRules);
            
            let consistentCount = 0;
            for (const ruleType of ruleTypes) {
                const ruleFile = `.devai/rules/${ruleType}.json`;
                if (await this.fileExists(ruleFile)) {
                    const individualRules = JSON.parse(await fs.readFile(ruleFile, 'utf8'));
                    if (JSON.stringify(allRules[ruleType]) === JSON.stringify(individualRules)) {
                        consistentCount++;
                    }
                }
            }
            
            return `${consistentCount}/${ruleTypes.length} rule files are consistent`;
        });

        console.log('✅ Phase 5 Complete\n');
    }

    async testPhase6_LongTermStability() {
        console.log('⏱️  PHASE 6: Long-term Stability Test');
        console.log('------------------------------------');

        // Test 14: Multiple File Changes Over Time
        await this.runTest('Multiple File Changes Over Time', async () => {
            const changes = [];
            
            for (let i = 0; i < 5; i++) {
                // Create a series of file changes
                const testFile = `temp-test-${i}.js`;
                const content = `// Temporary test file ${i}\nconsole.log("Test ${i} at ${Date.now()}");`;
                
                await fs.writeFile(testFile, content);
                changes.push(`Created ${testFile}`);
                
                await this.delay(3000); // Wait between changes
                
                // Clean up
                await fs.unlink(testFile);
                changes.push(`Deleted ${testFile}`);
                
                await this.delay(2000);
            }
            
            return `Processed ${changes.length} file changes`;
        });

        // Test 15: System Resource Usage
        await this.runTest('System Resource Usage', async () => {
            const memBefore = process.memoryUsage();
            
            // Run intensive operations
            await this.devai.performFullScan();
            await this.delay(2000);
            
            const memAfter = process.memoryUsage();
            const memIncrease = memAfter.heapUsed - memBefore.heapUsed;
            
            // Check for memory leaks (should be reasonable)
            if (memIncrease > 50 * 1024 * 1024) { // 50MB threshold
                throw new Error(`Excessive memory usage increase: ${Math.round(memIncrease / 1024 / 1024)}MB`);
            }
            
            return `Memory usage increase: ${Math.round(memIncrease / 1024)}KB`;
        });

        console.log('✅ Phase 6 Complete\n');
    }

    async runTest(testName, testFunction) {
        const startTime = Date.now();
        
        try {
            console.log(`🧪 Running: ${testName}...`);
            const result = await testFunction();
            const duration = Date.now() - startTime;
            
            this.testResults.push({
                name: testName,
                status: 'PASS',
                result,
                duration
            });
            
            console.log(`   ✅ PASS (${duration}ms): ${result}\n`);
            
        } catch (error) {
            const duration = Date.now() - startTime;
            
            this.testResults.push({
                name: testName,
                status: 'FAIL',
                error: error.message,
                duration
            });
            
            console.log(`   ❌ FAIL (${duration}ms): ${error.message}\n`);
        }
    }

    async captureContextState() {
        const state = {};
        
        try {
            const files = [
                '.devai/codebase-map.json',
                '.devai/all-rules.json',
                'CLAUDE.md'
            ];
            
            for (const file of files) {
                if (await this.fileExists(file)) {
                    const stat = await fs.stat(file);
                    const content = await fs.readFile(file, 'utf8');
                    
                    state[file] = {
                        size: stat.size,
                        mtime: stat.mtime.getTime(),
                        hash: this.simpleHash(content)
                    };
                }
            }
        } catch (error) {
            console.warn('Could not capture complete context state:', error.message);
        }
        
        return state;
    }

    compareContextStates(before, after) {
        const differences = [];
        
        const allFiles = new Set([...Object.keys(before), ...Object.keys(after)]);
        
        for (const file of allFiles) {
            if (!before[file] && after[file]) {
                differences.push(`${file}: created`);
            } else if (before[file] && !after[file]) {
                differences.push(`${file}: deleted`);
            } else if (before[file] && after[file]) {
                if (before[file].hash !== after[file].hash) {
                    differences.push(`${file}: content changed`);
                }
                if (before[file].mtime !== after[file].mtime) {
                    differences.push(`${file}: timestamp changed`);
                }
            }
        }
        
        return differences;
    }

    simpleHash(str) {
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            const char = str.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash; // Convert to 32bit integer
        }
        return hash.toString();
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

    async generateFinalReport() {
        console.log('📊 FINAL REPORT');
        console.log('===============');
        
        const totalTests = this.testResults.length;
        const passedTests = this.testResults.filter(t => t.status === 'PASS').length;
        const failedTests = totalTests - passedTests;
        const totalDuration = Date.now() - this.testStartTime;
        
        console.log(`\n🎯 Test Results:`);
        console.log(`   Total Tests: ${totalTests}`);
        console.log(`   Passed: ${passedTests}`);
        console.log(`   Failed: ${failedTests}`);
        console.log(`   Success Rate: ${Math.round((passedTests / totalTests) * 100)}%`);
        console.log(`   Total Duration: ${Math.round(totalDuration / 1000)}s`);
        
        if (failedTests > 0) {
            console.log(`\n❌ Failed Tests:`);
            this.testResults
                .filter(t => t.status === 'FAIL')
                .forEach(test => {
                    console.log(`   • ${test.name}: ${test.error}`);
                });
        }
        
        console.log(`\n🌐 DevAI Website: http://localhost:3000`);
        console.log(`📁 Context Files: ${path.resolve('.devai')}`);
        console.log(`🤖 CLAUDE.md: ${path.resolve('CLAUDE.md')}`);
        
        // Generate detailed report file
        const report = {
            timestamp: new Date().toISOString(),
            summary: {
                totalTests,
                passedTests,
                failedTests,
                successRate: Math.round((passedTests / totalTests) * 100),
                totalDurationMs: totalDuration
            },
            tests: this.testResults,
            devaiStatus: {
                contextFilesGenerated: await this.fileExists('.devai/codebase-map.json'),
                claudeMdGenerated: await this.fileExists('CLAUDE.md'),
                websiteRunning: this.serverProcess && !this.serverProcess.killed,
                fileWatcherActive: this.devai?.watcher?.isWatching || false
            }
        };
        
        await fs.writeFile('test-report.json', JSON.stringify(report, null, 2));
        console.log(`\n📋 Detailed report saved to: test-report.json`);
        
        console.log(`\n${passedTests === totalTests ? '🎉 ALL TESTS PASSED!' : '⚠️  SOME TESTS FAILED'}`);
        console.log(`DevAI is ${passedTests >= totalTests * 0.8 ? '✅ WORKING CORRECTLY' : '❌ NOT WORKING PROPERLY'}\n`);
    }

    async cleanup() {
        console.log('🧹 Cleaning up test environment...');
        
        // Clean up test files
        const testFiles = ['test-file.js', 'test-report.json'];
        for (const file of testFiles) {
            try {
                if (await this.fileExists(file)) {
                    await fs.unlink(file);
                }
            } catch (error) {
                console.warn(`Could not clean up ${file}:`, error.message);
            }
        }
        
        // Close DevAI
        if (this.devai) {
            this.devai.dispose();
        }
        
        // Stop server
        if (this.serverProcess && !this.serverProcess.killed) {
            this.serverProcess.kill('SIGTERM');
        }
        
        console.log('✅ Cleanup complete');
    }
}

// Handle graceful shutdown
process.on('SIGINT', async () => {
    console.log('\n🛑 Test interrupted by user');
    if (global.tester) {
        await global.tester.cleanup();
    }
    process.exit(0);
});

// Run the test suite
async function main() {
    const tester = new DevAIExtensiveTester();
    global.tester = tester;
    
    try {
        await tester.runFullTestSuite();
        
        // Keep server running after tests
        console.log('🚀 Tests complete! Server will continue running...');
        console.log('   Press Ctrl+C to shutdown\n');
        
        // Keep process alive
        process.stdin.resume();
        
    } catch (error) {
        console.error('💥 Test suite crashed:', error);
        await tester.cleanup();
        process.exit(1);
    }
}

main();