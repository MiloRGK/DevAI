import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';
import { DevAIManager } from './devaiManager';
import { ContextProvider } from './contextProvider';
import { CopilotIntegration } from './copilotIntegration';

let devaiManager: DevAIManager;
let contextProvider: ContextProvider;
let copilotIntegration: CopilotIntegration;

export async function activate(context: vscode.ExtensionContext) {
    console.log('DevAI Context Manager is now active!');

    const workspaceFolders = vscode.workspace.workspaceFolders;
    if (!workspaceFolders) {
        vscode.window.showWarningMessage('DevAI: No workspace folder found');
        return;
    }

    const projectPath = workspaceFolders[0].uri.fsPath;
    devaiManager = new DevAIManager(projectPath);
    contextProvider = new ContextProvider(devaiManager);
    copilotIntegration = new CopilotIntegration(devaiManager);

    // Register commands
    context.subscriptions.push(
        vscode.commands.registerCommand('devai.initialize', async () => {
            await initializeDevAI();
        }),

        vscode.commands.registerCommand('devai.scan', async () => {
            await scanProject();
        }),

        vscode.commands.registerCommand('devai.getContext', async () => {
            await showProjectContext();
        }),

        vscode.commands.registerCommand('devai.searchProject', async () => {
            await searchProject();
        }),

        vscode.commands.registerCommand('devai.getFileContext', async (uri?: vscode.Uri) => {
            await showFileContext(uri);
        }),

        vscode.commands.registerCommand('devai.toggleWatcher', async () => {
            await toggleWatcher();
        })
    );

    // Register tree data providers
    vscode.window.registerTreeDataProvider('devaiOverview', contextProvider.getOverviewProvider());
    vscode.window.registerTreeDataProvider('devaiPatterns', contextProvider.getPatternsProvider());
    vscode.window.registerTreeDataProvider('devaiRules', contextProvider.getRulesProvider());

    // Update context when it exists
    await updateContextStatus();

    // Auto-initialize if enabled and no context exists
    const config = vscode.workspace.getConfiguration('devai');
    if (config.get('autoScan') && !devaiManager.contextExists()) {
        vscode.window.showInformationMessage(
            'DevAI: No context found. Initialize project context?',
            'Initialize'
        ).then(selection => {
            if (selection === 'Initialize') {
                initializeDevAI();
            }
        });
    }

    // Set up file watcher if enabled
    if (config.get('watchFiles') && devaiManager.contextExists()) {
        devaiManager.startWatcher();
    }

    // Set up Copilot integration if enabled
    if (config.get('copilotIntegration')) {
        copilotIntegration.setup(context);
    }

    // Register status bar item
    const statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
    statusBarItem.command = 'devai.getContext';
    context.subscriptions.push(statusBarItem);
    updateStatusBar(statusBarItem);
}

async function initializeDevAI() {
    const progress = await vscode.window.withProgress({
        location: vscode.ProgressLocation.Notification,
        title: "DevAI: Initializing project context...",
        cancellable: false
    }, async (progress) => {
        progress.report({ increment: 0 });

        try {
            await devaiManager.initialize();
            progress.report({ increment: 100, message: "Complete!" });
            
            vscode.window.showInformationMessage('DevAI: Project context initialized successfully!');
            await updateContextStatus();
            
            // Start watcher if enabled
            const config = vscode.workspace.getConfiguration('devai');
            if (config.get('watchFiles')) {
                devaiManager.startWatcher();
            }
        } catch (error) {
            vscode.window.showErrorMessage(`DevAI: Failed to initialize - ${error}`);
        }
    });
}

async function scanProject() {
    const progress = await vscode.window.withProgress({
        location: vscode.ProgressLocation.Notification,
        title: "DevAI: Scanning project...",
        cancellable: false
    }, async (progress) => {
        progress.report({ increment: 0 });

        try {
            await devaiManager.scan();
            progress.report({ increment: 100, message: "Complete!" });
            
            vscode.window.showInformationMessage('DevAI: Project scan complete!');
            await updateContextStatus();
        } catch (error) {
            vscode.window.showErrorMessage(`DevAI: Scan failed - ${error}`);
        }
    });
}

async function showProjectContext() {
    if (!devaiManager.contextExists()) {
        vscode.window.showWarningMessage('DevAI: No context found. Initialize first.');
        return;
    }

    try {
        const context = await devaiManager.getProjectContext();
        const panel = vscode.window.createWebviewPanel(
            'devaiContext',
            'DevAI Project Context',
            vscode.ViewColumn.Two,
            { enableScripts: true }
        );

        panel.webview.html = generateContextHTML(context);
    } catch (error) {
        vscode.window.showErrorMessage(`DevAI: Failed to get context - ${error}`);
    }
}

async function searchProject() {
    if (!devaiManager.contextExists()) {
        vscode.window.showWarningMessage('DevAI: No context found. Initialize first.');
        return;
    }

    const query = await vscode.window.showInputBox({
        prompt: 'Search project context',
        placeholder: 'Enter search term (file names, functions, components, etc.)'
    });

    if (!query) return;

    try {
        const results = await devaiManager.searchContext(query);
        
        if (results.length === 0) {
            vscode.window.showInformationMessage(`DevAI: No results found for "${query}"`);
            return;
        }

        const quickPick = vscode.window.createQuickPick();
        quickPick.title = `DevAI Search Results for "${query}"`;
        quickPick.items = results.map(result => ({
            label: result.item.name || result.item.path || 'Unknown',
            description: `${result.type} (${Math.round(result.relevance)}% match)`,
            detail: result.type === 'file' ? result.item.path : 
                   result.type === 'function' || result.type === 'component' ? 
                   `${result.item.file}:${result.item.line}` : '',
            result
        }));

        quickPick.onDidChangeSelection(async (selection) => {
            if (selection[0]) {
                const selected = selection[0] as any;
                await handleSearchSelection(selected.result);
                quickPick.hide();
            }
        });

        quickPick.show();
    } catch (error) {
        vscode.window.showErrorMessage(`DevAI: Search failed - ${error}`);
    }
}

async function handleSearchSelection(result: any) {
    if (result.type === 'file') {
        const uri = vscode.Uri.file(path.join(devaiManager.projectPath, result.item.path));
        await vscode.window.showTextDocument(uri);
    } else if (result.type === 'function' || result.type === 'component') {
        const uri = vscode.Uri.file(path.join(devaiManager.projectPath, result.item.file));
        const document = await vscode.workspace.openTextDocument(uri);
        const editor = await vscode.window.showTextDocument(document);
        
        // Jump to line
        const line = Math.max(0, result.item.line - 1);
        const position = new vscode.Position(line, 0);
        editor.selection = new vscode.Selection(position, position);
        editor.revealRange(new vscode.Range(position, position));
    }
}

async function showFileContext(uri?: vscode.Uri) {
    if (!devaiManager.contextExists()) {
        vscode.window.showWarningMessage('DevAI: No context found. Initialize first.');
        return;
    }

    let filePath: string;
    
    if (uri) {
        filePath = path.relative(devaiManager.projectPath, uri.fsPath);
    } else {
        const activeEditor = vscode.window.activeTextEditor;
        if (!activeEditor) {
            vscode.window.showWarningMessage('DevAI: No active file');
            return;
        }
        filePath = path.relative(devaiManager.projectPath, activeEditor.document.uri.fsPath);
    }

    try {
        const context = await devaiManager.getFileContext(filePath);
        
        const panel = vscode.window.createWebviewPanel(
            'devaiFileContext',
            `DevAI: ${path.basename(filePath)}`,
            vscode.ViewColumn.Two,
            { enableScripts: true }
        );

        panel.webview.html = generateFileContextHTML(context, filePath);
    } catch (error) {
        vscode.window.showErrorMessage(`DevAI: Failed to get file context - ${error}`);
    }
}

async function toggleWatcher() {
    if (!devaiManager.contextExists()) {
        vscode.window.showWarningMessage('DevAI: No context found. Initialize first.');
        return;
    }

    const isWatching = devaiManager.isWatching();
    
    if (isWatching) {
        devaiManager.stopWatcher();
        vscode.window.showInformationMessage('DevAI: File watcher stopped');
    } else {
        devaiManager.startWatcher();
        vscode.window.showInformationMessage('DevAI: File watcher started');
    }
}

async function updateContextStatus() {
    const contextExists = devaiManager.contextExists();
    vscode.commands.executeCommand('setContext', 'devai.contextExists', contextExists);
    
    if (contextExists) {
        contextProvider.refresh();
    }
}

function updateStatusBar(statusBarItem: vscode.StatusBarItem) {
    if (devaiManager.contextExists()) {
        statusBarItem.text = "$(robot) DevAI";
        statusBarItem.tooltip = "Click to view DevAI project context";
        statusBarItem.show();
    } else {
        statusBarItem.text = "$(robot) DevAI (No Context)";
        statusBarItem.tooltip = "Click to initialize DevAI context";
        statusBarItem.show();
    }
}

function generateContextHTML(context: any): string {
    return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>DevAI Project Context</title>
        <style>
            body { font-family: var(--vscode-font-family); padding: 20px; }
            .section { margin-bottom: 20px; }
            .metric { display: inline-block; margin: 5px 10px; padding: 5px 10px; background: var(--vscode-badge-background); border-radius: 3px; }
            .code { font-family: var(--vscode-editor-font-family); background: var(--vscode-textCodeBlock-background); padding: 2px 4px; border-radius: 2px; }
            .list-item { margin: 5px 0; }
            .high-priority { color: var(--vscode-errorForeground); }
            .medium-priority { color: var(--vscode-warningForeground); }
            .low-priority { color: var(--vscode-foreground); }
        </style>
    </head>
    <body>
        <h1>🎯 DevAI Project Context</h1>
        
        <div class="section">
            <h2>📊 Project Overview</h2>
            <div class="metric">Type: ${context.project?.type || 'Unknown'}</div>
            <div class="metric">Scale: ${context.project?.scale || 'Unknown'}</div>
            <div class="metric">Files: ${context.project?.stats?.files || 0}</div>
            <div class="metric">Lines: ${context.project?.stats?.lines || 0}</div>
        </div>

        <div class="section">
            <h2>⚡ Technologies</h2>
            ${context.project?.technologies?.map((tech: string) => `<div class="metric">${tech}</div>`).join('') || 'None detected'}
        </div>

        <div class="section">
            <h2>📦 Common Imports</h2>
            ${context.patterns?.imports?.slice(0, 8).map((imp: any) => 
                `<div class="list-item"><span class="code">${imp.name}</span> (${imp.usage} times)</div>`
            ).join('') || 'No patterns detected'}
        </div>

        <div class="section">
            <h2>🔧 Common Functions</h2>
            ${context.patterns?.functions?.slice(0, 8).map((func: any) => 
                `<div class="list-item"><span class="code">${func.name}</span> (${func.usage} occurrences)</div>`
            ).join('') || 'No patterns detected'}
        </div>

        <div class="section">
            <h2>💡 Recommendations</h2>
            ${context.recommendations?.map((rec: any) => 
                `<div class="list-item ${rec.priority === 'high' ? 'high-priority' : rec.priority === 'medium' ? 'medium-priority' : 'low-priority'}">
                    <strong>${rec.title}:</strong> ${rec.description}
                 </div>`
            ).join('') || 'No recommendations'}
        </div>

        <div class="section">
            <p><em>Last updated: ${context.timestamp}</em></p>
        </div>
    </body>
    </html>
    `;
}

function generateFileContextHTML(context: any, filePath: string): string {
    return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>DevAI File Context</title>
        <style>
            body { font-family: var(--vscode-font-family); padding: 20px; }
            .section { margin-bottom: 20px; }
            .metric { display: inline-block; margin: 5px 10px; padding: 5px 10px; background: var(--vscode-badge-background); border-radius: 3px; }
            .code { font-family: var(--vscode-editor-font-family); background: var(--vscode-textCodeBlock-background); padding: 2px 4px; border-radius: 2px; }
            .list-item { margin: 5px 0; }
            .high-priority { color: var(--vscode-errorForeground); }
            .medium-priority { color: var(--vscode-warningForeground); }
            .low-priority { color: var(--vscode-foreground); }
        </style>
    </head>
    <body>
        <h1>📄 File Context: ${filePath}</h1>
        
        <div class="section">
            <h2>📊 File Information</h2>
            <div class="metric">Language: ${context.file?.language || 'Unknown'}</div>
            <div class="metric">Size: ${context.file?.size || 0} lines</div>
            <div class="metric">Complexity: ${context.file?.complexity || 0}</div>
        </div>

        ${context.structure?.functions?.length > 0 ? `
        <div class="section">
            <h2>🔧 Functions</h2>
            ${context.structure.functions.map((func: any) => 
                `<div class="list-item"><span class="code">${func.name}</span> (line ${func.line})</div>`
            ).join('')}
        </div>` : ''}

        ${context.structure?.components?.length > 0 ? `
        <div class="section">
            <h2>🧩 Components</h2>
            ${context.structure.components.map((comp: any) => 
                `<div class="list-item"><span class="code">${comp.name}</span> (line ${comp.line})</div>`
            ).join('')}
        </div>` : ''}

        ${context.relationships?.dependencies?.length > 0 ? `
        <div class="section">
            <h2>🔗 Dependencies</h2>
            ${context.relationships.dependencies.map((dep: string) => 
                `<div class="list-item"><span class="code">${dep}</span></div>`
            ).join('')}
        </div>` : ''}

        ${context.recommendations?.length > 0 ? `
        <div class="section">
            <h2>💡 Recommendations</h2>
            ${context.recommendations.map((rec: any) => 
                `<div class="list-item ${rec.priority === 'high' ? 'high-priority' : rec.priority === 'medium' ? 'medium-priority' : 'low-priority'}">
                    ${rec.message}
                 </div>`
            ).join('')}
        </div>` : ''}
    </body>
    </html>
    `;
}

export function deactivate() {
    if (devaiManager) {
        devaiManager.dispose();
    }
}