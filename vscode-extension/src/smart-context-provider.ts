import * as vscode from 'vscode';
import * as path from 'path';
import { DevAIManager } from './devaiManager';

export class SmartContextProvider {
    private devaiManager: DevAIManager;
    private contextCache = new Map<string, any>();
    private workTypeDetector: WorkTypeDetector;

    constructor(devaiManager: DevAIManager) {
        this.devaiManager = devaiManager;
        this.workTypeDetector = new WorkTypeDetector();
    }

    async provideSmartContext(): Promise<string> {
        const activeEditor = vscode.window.activeTextEditor;
        if (!activeEditor) {
            return this.getGenericContext();
        }

        const currentFile = path.relative(this.devaiManager.projectPath, activeEditor.document.uri.fsPath);
        const workType = this.workTypeDetector.detectWorkType([currentFile], currentFile);
        
        // Get cached or generate context
        const cacheKey = `${currentFile}-${workType.type}`;
        if (this.contextCache.has(cacheKey)) {
            return this.contextCache.get(cacheKey);
        }

        const context = await this.generateContextForWorkType(workType, currentFile);
        this.contextCache.set(cacheKey, context);
        
        // Clear cache after 5 minutes
        setTimeout(() => this.contextCache.delete(cacheKey), 5 * 60 * 1000);
        
        return context;
    }

    private async generateContextForWorkType(workType: any, currentFile: string): Promise<string> {
        const fullContext = await this.devaiManager.getProjectContext();
        
        switch (workType.type) {
            case 'ui-component':
                return this.generateUIComponentContext(fullContext, currentFile);
            case 'api-endpoint':
                return this.generateAPIContext(fullContext, currentFile);
            case 'bug-fix':
                return this.generateBugFixContext(fullContext, currentFile);
            case 'refactoring':
                return this.generateRefactoringContext(fullContext, currentFile);
            default:
                return this.generateGenericContext(fullContext, currentFile);
        }
    }

    private generateUIComponentContext(fullContext: any, currentFile: string): string {
        return `# 🎨 UI Component Context for ${path.basename(currentFile)}

## Design System
${this.extractDesignSystem(fullContext)}

## Component Patterns
${this.extractComponentPatterns(fullContext)}

## Styling Guidelines
${this.extractStylingGuidelines(fullContext)}

## Recommended Next Steps
- Follow established color scheme: ${this.extractColors(fullContext)}
- Use consistent spacing: ${this.extractSpacing(fullContext)}
- Maintain component structure patterns
`;
    }

    private generateAPIContext(fullContext: any, currentFile: string): string {
        return `# 🔌 API Endpoint Context for ${path.basename(currentFile)}

## Security Patterns
${this.extractSecurityPatterns(fullContext)}

## Dependencies
${this.extractAPIDependencies(fullContext)}

## Error Handling
${this.extractErrorPatterns(fullContext)}

## Recommended Practices
- Follow established authentication patterns
- Use consistent error response format
- Maintain proper input validation
`;
    }

    private generateBugFixContext(fullContext: any, currentFile: string): string {
        return `# 🐛 Bug Fix Context for ${path.basename(currentFile)}

## Testing Patterns
${this.extractTestingPatterns(fullContext)}

## Common Issues
${this.extractComplexityPatterns(fullContext)}

## Security Considerations
${this.extractSecurityPatterns(fullContext)}

## Debugging Guidelines
- Maintain code complexity under ${this.getComplexityThreshold(fullContext)}
- Add appropriate error handling
- Include relevant tests
`;
    }

    private getGenericContext(): string {
        return `# 📋 Project Context

*Initialize DevAI context first to get project-specific assistance*

Run: \`DevAI: Initialize Project Context\` from the command palette.
`;
    }

    private generateGenericContext(fullContext: any, currentFile: string): string {
        return `# 📋 General Context for ${path.basename(currentFile)}

## Project Overview
- Type: ${fullContext.project?.type || 'Unknown'}
- Technologies: ${(fullContext.project?.technologies || []).join(', ')}
- Scale: ${fullContext.project?.scale || 'Unknown'}

## Common Patterns
${this.extractCommonPatterns(fullContext)}

## Best Practices
${this.extractBestPractices(fullContext)}
`;
    }

    // Helper methods to extract specific context elements
    private extractDesignSystem(context: any): string {
        const uiRules = context.rules?.ui_consistency || [];
        const designSystem = uiRules.find((rule: any) => rule.type === 'design_system');
        
        if (!designSystem) return 'No design system detected';
        
        const colors = designSystem.tokens?.colors?.slice(0, 3) || [];
        const spacing = designSystem.tokens?.spacing?.slice(0, 3) || [];
        
        return `Colors: ${colors.join(', ')}\nSpacing: ${spacing.join(', ')}`;
    }

    private extractComponentPatterns(context: any): string {
        const patterns = context.patterns?.components || [];
        return patterns.slice(0, 3).map((p: any) => `- ${p.name} (${p.usage} uses)`).join('\n') || 'No patterns detected';
    }

    private extractStylingGuidelines(context: any): string {
        const uiRules = context.rules?.ui_consistency || [];
        const styling = uiRules.find((rule: any) => rule.type === 'component_styling');
        
        if (!styling) return 'No styling guidelines detected';
        
        return styling.patterns?.map((p: any) => `- ${p.description}`).join('\n') || '';
    }

    private extractColors(context: any): string {
        const designSystem = context.rules?.ui_consistency?.find((rule: any) => rule.type === 'design_system');
        return designSystem?.tokens?.colors?.[0] || 'var(--primary-color)';
    }

    private extractSpacing(context: any): string {
        const designSystem = context.rules?.ui_consistency?.find((rule: any) => rule.type === 'design_system');
        return designSystem?.tokens?.spacing?.[0] || 'var(--spacing-md)';
    }

    private extractSecurityPatterns(context: any): string {
        const security = context.rules?.security || [];
        return security.slice(0, 2).map((rule: any) => `- ${rule.description}`).join('\n') || 'No security patterns detected';
    }

    private extractAPIDependencies(context: any): string {
        const deps = context.rules?.dependencies || [];
        const apiDeps = deps.find((rule: any) => rule.type === 'production_dependencies');
        return apiDeps?.dependencies?.slice(0, 5).join(', ') || 'No dependencies detected';
    }

    private extractErrorPatterns(context: any): string {
        return 'Follow established error handling patterns in the codebase';
    }

    private extractTestingPatterns(context: any): string {
        const testing = context.rules?.testing || [];
        return testing.slice(0, 2).map((rule: any) => `- ${rule.description}`).join('\n') || 'No testing patterns detected';
    }

    private extractComplexityPatterns(context: any): string {
        const complexity = context.rules?.complexity?.[0];
        if (!complexity) return 'No complexity analysis available';
        
        return `Average: ${complexity.metrics?.average?.toFixed(1) || 0}, Max: ${complexity.metrics?.max || 0}`;
    }

    private getComplexityThreshold(context: any): number {
        return context.rules?.complexity?.[0]?.thresholds?.medium || 20;
    }

    private extractCommonPatterns(context: any): string {
        const imports = context.patterns?.imports?.slice(0, 3) || [];
        const functions = context.patterns?.functions?.slice(0, 3) || [];
        
        let patterns = '';
        if (imports.length > 0) {
            patterns += `**Imports:** ${imports.map((i: any) => i.name).join(', ')}\n`;
        }
        if (functions.length > 0) {
            patterns += `**Functions:** ${functions.map((f: any) => f.name).join(', ')}\n`;
        }
        
        return patterns || 'No patterns detected';
    }

    private extractBestPractices(context: any): string {
        const practices = [];
        
        if (context.rules?.conventions) {
            const naming = context.rules.conventions.find((rule: any) => rule.type === 'file_naming');
            if (naming) {
                practices.push(`Use ${naming.conventions[0]?.type} file naming`);
            }
        }
        
        if (context.rules?.architectural) {
            practices.push('Follow established directory structure');
        }
        
        return practices.length > 0 ? practices.map(p => `- ${p}`).join('\n') : 'Follow project conventions';
    }

    clearCache(): void {
        this.contextCache.clear();
    }
}

class WorkTypeDetector {
    detectWorkType(recentFiles: string[] = [], currentFile: string = ''): { type: string; confidence: number } {
        const indicators = {
            'ui-component': ['/components/', '/ui/', '.css', '.scss', '.styled', 'Button', 'Modal', 'Card'],
            'api-endpoint': ['/api/', '/routes/', '/controllers/', 'endpoint', 'service', '.service.', '/middleware/'],
            'bug-fix': ['.test.', '.spec.', 'debug', 'fix', 'issue', 'bug'],
            'refactoring': ['refactor', 'cleanup', 'optimize', 'restructure'],
            'new-feature': ['/features/', '/pages/', 'index.', 'App.', '/views/'],
            'database': ['/models/', '/schema/', '/migrations/', 'db', 'database', '.model.']
        };

        const allFiles = [...recentFiles, currentFile].join(' ').toLowerCase();
        
        let maxScore = 0;
        let detectedType = 'new-feature';

        Object.entries(indicators).forEach(([type, keywords]) => {
            const score = keywords.reduce((sum, keyword) => 
                sum + (allFiles.includes(keyword.toLowerCase()) ? 1 : 0), 0
            );
            if (score > maxScore) {
                maxScore = score;
                detectedType = type;
            }
        });

        return { 
            type: detectedType, 
            confidence: Math.min(100, (maxScore / indicators[detectedType].length) * 100)
        };
    }
}