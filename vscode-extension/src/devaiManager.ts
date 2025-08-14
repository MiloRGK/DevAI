import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';
import { spawn, ChildProcess } from 'child_process';

export class DevAIManager {
    public projectPath: string;
    private devaiProcess: ChildProcess | null = null;
    private watcherActive: boolean = false;
    private statusBarItem: vscode.StatusBarItem;

    constructor(projectPath: string) {
        this.projectPath = projectPath;
        this.statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
        this.statusBarItem.command = 'devai.getContext';
        this.updateStatusBar();
    }

    async initialize(): Promise<void> {
        return new Promise((resolve, reject) => {
            const devaiCommand = this.getDevAICommand();
            const process = spawn(devaiCommand, ['init'], { 
                cwd: this.projectPath,
                shell: true 
            });

            let output = '';
            let errorOutput = '';

            process.stdout?.on('data', (data) => {
                output += data.toString();
                this.showProgress(output);
            });

            process.stderr?.on('data', (data) => {
                errorOutput += data.toString();
            });

            process.on('close', (code) => {
                if (code === 0) {
                    vscode.window.showInformationMessage('DevAI: Project initialized successfully!');
                    this.updateStatusBar();
                    resolve();
                } else {
                    const error = new Error(`DevAI initialization failed: ${errorOutput}`);
                    reject(error);
                }
            });

            process.on('error', (error) => {
                reject(new Error(`Failed to start DevAI: ${error.message}`));
            });
        });
    }

    async scan(): Promise<void> {
        return new Promise((resolve, reject) => {
            const devaiCommand = this.getDevAICommand();
            const process = spawn(devaiCommand, ['scan'], { 
                cwd: this.projectPath,
                shell: true 
            });

            let output = '';
            let errorOutput = '';

            process.stdout?.on('data', (data) => {
                output += data.toString();
                this.showProgress(output);
            });

            process.stderr?.on('data', (data) => {
                errorOutput += data.toString();
            });

            process.on('close', (code) => {
                if (code === 0) {
                    vscode.window.showInformationMessage('DevAI: Project scan completed!');
                    this.updateStatusBar();
                    resolve();
                } else {
                    const error = new Error(`DevAI scan failed: ${errorOutput}`);
                    reject(error);
                }
            });

            process.on('error', (error) => {
                reject(new Error(`Failed to start DevAI scan: ${error.message}`));
            });
        });
    }

    async getProjectContext(): Promise<any> {
        if (!this.contextExists()) {
            throw new Error('No DevAI context found. Initialize project first.');
        }

        try {
            // Read AI quick reference for immediate context
            const quickRefPath = path.join(this.projectPath, '.devai', 'summaries', 'ai-quick-reference.md');
            const quickRef = await fs.promises.readFile(quickRefPath, 'utf8');

            // Read project overview
            const overviewPath = path.join(this.projectPath, '.devai', 'summaries', 'project-overview.md');
            const overview = await fs.promises.readFile(overviewPath, 'utf8');

            // Read some key rules
            const archRulesPath = path.join(this.projectPath, '.devai', 'rules', 'architectural.json');
            const archRules = JSON.parse(await fs.promises.readFile(archRulesPath, 'utf8'));

            // Read index for metadata
            const indexPath = path.join(this.projectPath, '.devai', 'index.json');
            const indexData = JSON.parse(await fs.promises.readFile(indexPath, 'utf8'));

            return {
                quickReference: quickRef,
                projectOverview: overview,
                architecturalRules: archRules,
                project: indexData.project,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            throw new Error(`Failed to load project context: ${error}`);
        }
    }

    async getFileContext(filePath: string): Promise<any> {
        if (!this.contextExists()) {
            throw new Error('No DevAI context found. Initialize project first.');
        }

        try {
            // Read codebase map to find file info
            const codebaseMapPath = path.join(this.projectPath, '.devai', 'codebase-map.json');
            const codebaseMap = JSON.parse(await fs.promises.readFile(codebaseMapPath, 'utf8'));

            // Find the specific file
            const fileInfo = codebaseMap.files.find((f: any) => f.path === filePath);
            if (!fileInfo) {
                throw new Error(`File ${filePath} not found in DevAI context`);
            }

            // Get related files and patterns
            const relatedFiles = this.findRelatedFiles(fileInfo, codebaseMap.files);
            const applicableRules = await this.getApplicableRules(fileInfo);

            return {
                file: {
                    path: fileInfo.path,
                    language: fileInfo.language,
                    size: fileInfo.lines,
                    complexity: fileInfo.complexity,
                    lastModified: fileInfo.lastModified
                },
                structure: {
                    functions: fileInfo.functions || [],
                    components: fileInfo.components || [],
                    classes: fileInfo.classes || []
                },
                relationships: {
                    imports: fileInfo.imports || [],
                    dependencies: fileInfo.dependencies || [],
                    relatedFiles: relatedFiles
                },
                applicableRules,
                recommendations: this.generateFileRecommendations(fileInfo, applicableRules)
            };
        } catch (error) {
            throw new Error(`Failed to get file context: ${error}`);
        }
    }

    async searchContext(query: string): Promise<any[]> {
        if (!this.contextExists()) {
            throw new Error('No DevAI context found. Initialize project first.');
        }

        try {
            const codebaseMapPath = path.join(this.projectPath, '.devai', 'codebase-map.json');
            const codebaseMap = JSON.parse(await fs.promises.readFile(codebaseMapPath, 'utf8'));

            const results: any[] = [];
            const queryLower = query.toLowerCase();

            // Search files
            codebaseMap.files.forEach((file: any) => {
                if (file.path.toLowerCase().includes(queryLower)) {
                    results.push({
                        type: 'file',
                        item: file,
                        relevance: this.calculateRelevance(file.path, query)
                    });
                }
            });

            // Search functions
            codebaseMap.files.forEach((file: any) => {
                (file.functions || []).forEach((func: any) => {
                    if (func.name.toLowerCase().includes(queryLower)) {
                        results.push({
                            type: 'function',
                            item: { ...func, file: file.path },
                            relevance: this.calculateRelevance(func.name, query)
                        });
                    }
                });
            });

            // Search components
            codebaseMap.files.forEach((file: any) => {
                (file.components || []).forEach((comp: any) => {
                    if (comp.name.toLowerCase().includes(queryLower)) {
                        results.push({
                            type: 'component',
                            item: { ...comp, file: file.path },
                            relevance: this.calculateRelevance(comp.name, query)
                        });
                    }
                });
            });

            // Sort by relevance
            return results.sort((a, b) => b.relevance - a.relevance).slice(0, 20);
        } catch (error) {
            throw new Error(`Search failed: ${error}`);
        }
    }

    startWatcher(): void {
        if (this.watcherActive) {
            return;
        }

        const devaiCommand = this.getDevAICommand();
        this.devaiProcess = spawn(devaiCommand, ['watch'], { 
            cwd: this.projectPath,
            shell: true,
            detached: true
        });

        this.devaiProcess.stdout?.on('data', (data) => {
            const output = data.toString();
            if (output.includes('Context updated')) {
                this.showContextUpdateNotification();
            }
        });

        this.devaiProcess.on('close', () => {
            this.watcherActive = false;
            this.devaiProcess = null;
            this.updateStatusBar();
        });

        this.watcherActive = true;
        this.updateStatusBar();
        vscode.window.showInformationMessage('DevAI: File watcher started');
    }

    stopWatcher(): void {
        if (this.devaiProcess) {
            this.devaiProcess.kill();
            this.devaiProcess = null;
        }
        this.watcherActive = false;
        this.updateStatusBar();
        vscode.window.showInformationMessage('DevAI: File watcher stopped');
    }

    isWatching(): boolean {
        return this.watcherActive;
    }

    contextExists(): boolean {
        const devaiDir = path.join(this.projectPath, '.devai');
        const claudeFile = path.join(this.projectPath, 'CLAUDE.md');
        return fs.existsSync(devaiDir) && fs.existsSync(claudeFile);
    }

    dispose(): void {
        this.stopWatcher();
        this.statusBarItem.dispose();
    }

    private getDevAICommand(): string {
        // Try different ways to find devai command
        const commands = ['devai', 'npx devai-context-manager', 'node src/index.js'];
        
        // For development, use local devai
        const localDevAI = path.join(this.projectPath, 'node_modules', '.bin', 'devai');
        if (fs.existsSync(localDevAI)) {
            return localDevAI;
        }
        
        // Try global installation
        return 'devai';
    }

    private showProgress(output: string): void {
        const lines = output.split('\n');
        const lastLine = lines[lines.length - 2] || lines[lines.length - 1];
        if (lastLine && lastLine.trim()) {
            // Extract progress info from output
            if (lastLine.includes('Scanned') && lastLine.includes('files')) {
                // Show progress in status bar or notification
                this.statusBarItem.text = `$(loading~spin) DevAI: ${lastLine.trim()}`;
            }
        }
    }

    private updateStatusBar(): void {
        if (this.contextExists()) {
            if (this.watcherActive) {
                this.statusBarItem.text = "$(eye) DevAI Active";
                this.statusBarItem.tooltip = "DevAI is watching for changes - Click for context";
                this.statusBarItem.backgroundColor = undefined;
            } else {
                this.statusBarItem.text = "$(robot) DevAI Ready";
                this.statusBarItem.tooltip = "DevAI context available - Click to view";
                this.statusBarItem.backgroundColor = undefined;
            }
        } else {
            this.statusBarItem.text = "$(robot) DevAI";
            this.statusBarItem.tooltip = "No DevAI context - Click to initialize";
            this.statusBarItem.backgroundColor = new vscode.ThemeColor('statusBarItem.warningBackground');
        }
        this.statusBarItem.show();
    }

    private showContextUpdateNotification(): void {
        const config = vscode.workspace.getConfiguration('devai');
        if (config.get('showNotifications')) {
            vscode.window.showInformationMessage(
                'DevAI: Context updated with latest changes',
                'View Context'
            ).then(selection => {
                if (selection === 'View Context') {
                    vscode.commands.executeCommand('devai.getContext');
                }
            });
        }
    }

    private findRelatedFiles(fileInfo: any, allFiles: any[]): string[] {
        const related: string[] = [];
        
        // Find files that import this file
        allFiles.forEach(file => {
            if (file.dependencies && file.dependencies.some((dep: string) => {
                const resolvedDep = path.resolve(path.dirname(file.path), dep);
                return resolvedDep.includes(fileInfo.path.replace(/\.[^/.]+$/, ''));
            })) {
                related.push(file.path);
            }
        });

        // Find files in same directory
        const fileDir = path.dirname(fileInfo.path);
        allFiles.forEach(file => {
            if (path.dirname(file.path) === fileDir && file.path !== fileInfo.path) {
                related.push(file.path);
            }
        });

        return related.slice(0, 5); // Limit to 5 related files
    }

    private async getApplicableRules(fileInfo: any): Promise<any[]> {
        const rules: any[] = [];
        
        try {
            const rulesDir = path.join(this.projectPath, '.devai', 'rules');
            const ruleFiles = await fs.promises.readdir(rulesDir);
            
            for (const ruleFile of ruleFiles) {
                if (ruleFile.endsWith('.json')) {
                    const rulePath = path.join(rulesDir, ruleFile);
                    const ruleData = JSON.parse(await fs.promises.readFile(rulePath, 'utf8'));
                    
                    // Filter rules applicable to this file
                    const applicableRules = ruleData.filter((rule: any) => {
                        return this.isRuleApplicableToFile(rule, fileInfo);
                    });
                    
                    if (applicableRules.length > 0) {
                        rules.push(...applicableRules.slice(0, 3)); // Max 3 rules per category
                    }
                }
            }
        } catch (error) {
            // Continue without rules if there's an error
        }
        
        return rules.slice(0, 10); // Max 10 total rules
    }

    private isRuleApplicableToFile(rule: any, fileInfo: any): boolean {
        // Check if rule pattern matches file
        if (rule.pattern) {
            const pattern = rule.pattern.replace(/\*\*/g, '.*').replace(/\*/g, '[^/]*');
            const regex = new RegExp(pattern);
            if (regex.test(fileInfo.path)) {
                return true;
            }
        }
        
        // Check by file type/language
        if (rule.type === 'ui_consistency' && (fileInfo.language === 'javascript' || fileInfo.language === 'typescript')) {
            return true;
        }
        
        return false;
    }

    private generateFileRecommendations(fileInfo: any, rules: any[]): any[] {
        const recommendations: any[] = [];
        
        // Complexity recommendation
        if (fileInfo.complexity > 20) {
            recommendations.push({
                priority: 'high',
                message: `Consider refactoring - complexity score is ${fileInfo.complexity} (recommended: <20)`
            });
        }
        
        // Size recommendation
        if (fileInfo.lines > 500) {
            recommendations.push({
                priority: 'medium',
                message: `Large file detected (${fileInfo.lines} lines) - consider splitting into smaller modules`
            });
        }
        
        // Rule-based recommendations
        rules.forEach(rule => {
            if (rule.type === 'security_patterns') {
                recommendations.push({
                    priority: 'high',
                    message: `Follow security best practices: ${rule.description}`
                });
            }
        });
        
        return recommendations.slice(0, 5); // Max 5 recommendations
    }

    private calculateRelevance(text: string, query: string): number {
        const textLower = text.toLowerCase();
        const queryLower = query.toLowerCase();
        
        // Exact match gets highest score
        if (textLower === queryLower) {
            return 100;
        }
        
        // Starts with query gets high score
        if (textLower.startsWith(queryLower)) {
            return 80;
        }
        
        // Contains query gets medium score
        if (textLower.includes(queryLower)) {
            return 60;
        }
        
        // Fuzzy match gets lower score
        let score = 0;
        let queryIndex = 0;
        for (let i = 0; i < textLower.length && queryIndex < queryLower.length; i++) {
            if (textLower[i] === queryLower[queryIndex]) {
                score += 1;
                queryIndex++;
            }
        }
        
        return Math.floor((score / queryLower.length) * 40);
    }
}