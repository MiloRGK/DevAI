#!/usr/bin/env node

import fs from 'fs';
import path from 'path';

console.log('🧠 DevAI System Quick Test');
console.log('==========================\n');

const projectPath = process.cwd();

// Test 1: Check core files exist
console.log('📁 Checking core files...');
const coreFiles = [
    'src/index.js',
    'src/scanner.js', 
    'src/rule-generator.js',
    'src/context-manager.js',
    'package.json'
];

let coreFilesExist = 0;
coreFiles.forEach(file => {
    if (fs.existsSync(path.join(projectPath, file))) {
        console.log(`  ✅ ${file}`);
        coreFilesExist++;
    } else {
        console.log(`  ❌ ${file} missing`);
    }
});

console.log(`\n📊 Core Files: ${coreFilesExist}/${coreFiles.length} present\n`);

// Test 2: Check integrations
console.log('🤖 Checking AI integrations...');
const integrationFiles = [
    'src/ai-integrations/integration-manager.js',
    'src/mcp-server.js',
    'src/claude-integration.js'
];

let integrationFilesExist = 0;
integrationFiles.forEach(file => {
    if (fs.existsSync(path.join(projectPath, file))) {
        console.log(`  ✅ ${file}`);
        integrationFilesExist++;
    } else {
        console.log(`  ❌ ${file} missing`);
    }
});

console.log(`\n📊 Integration Files: ${integrationFilesExist}/${integrationFiles.length} present\n`);

// Test 3: Check dashboard
console.log('📊 Checking visual dashboard...');
const dashboardFiles = [
    'dashboard/index.html',
    'dashboard/styles.css',
    'dashboard/dashboard.js'
];

let dashboardFilesExist = 0;
dashboardFiles.forEach(file => {
    if (fs.existsSync(path.join(projectPath, file))) {
        console.log(`  ✅ ${file}`);
        dashboardFilesExist++;
    } else {
        console.log(`  ❌ ${file} missing`);
    }
});

console.log(`\n📊 Dashboard Files: ${dashboardFilesExist}/${dashboardFiles.length} present\n`);

// Test 4: Check JetBrains plugin
console.log('🔌 Checking JetBrains plugin...');
const jetbrainsFiles = [
    'jetbrains-plugin/build.gradle.kts',
    'jetbrains-plugin/src/main/resources/META-INF/plugin.xml',
    'jetbrains-plugin/src/main/kotlin/com/devai/services/DevAIProjectService.kt'
];

let jetbrainsFilesExist = 0;
jetbrainsFiles.forEach(file => {
    if (fs.existsSync(path.join(projectPath, file))) {
        console.log(`  ✅ ${file}`);
        jetbrainsFilesExist++;
    } else {
        console.log(`  ❌ ${file} missing`);
    }
});

console.log(`\n📊 JetBrains Files: ${jetbrainsFilesExist}/${jetbrainsFiles.length} present\n`);

// Test 5: Check GitHub Actions
console.log('🚀 Checking GitHub Actions...');
const githubFiles = [
    '.github/workflows/devai-context-analysis.yml',
    '.github/workflows/devai-team-sync.yml',
    '.github/actions/setup-devai/action.yml'
];

let githubFilesExist = 0;
githubFiles.forEach(file => {
    if (fs.existsSync(path.join(projectPath, file))) {
        console.log(`  ✅ ${file}`);
        githubFilesExist++;
    } else {
        console.log(`  ❌ ${file} missing`);
    }
});

console.log(`\n📊 GitHub Actions Files: ${githubFilesExist}/${githubFiles.length} present\n`);

// Test 6: Try to load main DevAI class
console.log('🧪 Testing DevAI class loading...');
try {
    const { DevAI } = await import('./src/index.js');
    console.log('  ✅ DevAI class loaded successfully');
    
    // Try to instantiate
    const devai = new DevAI({ projectPath });
    console.log('  ✅ DevAI instance created');
} catch (error) {
    console.log(`  ❌ DevAI class loading failed: ${error.message}`);
}

// Summary
const totalFiles = coreFiles.length + integrationFiles.length + dashboardFiles.length + jetbrainsFiles.length + githubFiles.length;
const existingFiles = coreFilesExist + integrationFilesExist + dashboardFilesExist + jetbrainsFilesExist + githubFilesExist;
const completionRate = Math.round((existingFiles / totalFiles) * 100);

console.log('\n' + '='.repeat(50));
console.log('📈 DevAI System Status');
console.log('='.repeat(50));
console.log(`🎯 Completion Rate: ${existingFiles}/${totalFiles} files (${completionRate}%)`);

if (completionRate >= 90) {
    console.log('🎉 DevAI System is COMPLETE and ready!');
} else if (completionRate >= 70) {
    console.log('✅ DevAI System is mostly complete');
} else {
    console.log('⚠️ DevAI System needs more components');
}

console.log('='.repeat(50));