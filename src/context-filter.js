// Intelligent Context Filtering - Show AI only relevant context
export class ContextFilter {
  constructor() {
    this.contextTypes = {
      'new-feature': ['architectural', 'patterns', 'conventions'],
      'bug-fix': ['security', 'complexity', 'testing'],
      'refactoring': ['patterns', 'complexity', 'performance'],
      'ui-component': ['conventions', 'ui_consistency'],
      'api-endpoint': ['security', 'patterns', 'dependencies'],
      'database': ['dependencies', 'security', 'performance']
    };
  }

  // Analyze current context to determine what type of work is being done
  detectWorkType(recentFiles = [], currentFile = '') {
    const indicators = {
      'new-feature': ['/components/', '/pages/', '/features/', 'index.js', 'App.'],
      'bug-fix': ['.test.', '.spec.', 'debug', 'fix', 'issue'],
      'refactoring': ['refactor', 'cleanup', 'optimize'],
      'ui-component': ['.css', '.scss', '.styled', 'component', 'Button', 'Modal'],
      'api-endpoint': ['/api/', '/routes/', '/controllers/', 'endpoint', 'service'],
      'database': ['/models/', '/schema/', '/migrations/', 'db', 'database']
    };

    const allFiles = [...recentFiles, currentFile].join(' ').toLowerCase();
    
    let maxScore = 0;
    let detectedType = 'new-feature';

    Object.entries(indicators).forEach(([type, keywords]) => {
      const score = keywords.reduce((sum, keyword) => 
        sum + (allFiles.includes(keyword) ? 1 : 0), 0
      );
      if (score > maxScore) {
        maxScore = score;
        detectedType = type;
      }
    });

    return { type: detectedType, confidence: maxScore / indicators[detectedType].length };
  }

  // Filter context based on detected work type and AI platform
  filterContextForWork(fullContext, workType, aiPlatform = 'claude') {
    const relevantRuleTypes = this.contextTypes[workType] || ['architectural', 'patterns'];
    
    // Base context that's always useful
    const baseContext = {
      projectType: fullContext.projectType,
      technologies: fullContext.technologies,
      scale: fullContext.scale
    };

    // Filtered rules based on work type
    const relevantRules = {};
    relevantRuleTypes.forEach(ruleType => {
      if (fullContext.rules && fullContext.rules[ruleType]) {
        relevantRules[ruleType] = fullContext.rules[ruleType];
      }
    });

    // Platform-specific optimizations
    const optimized = this.optimizeForPlatform({
      ...baseContext,
      rules: relevantRules,
      workContext: {
        type: workType,
        relevantFiles: this.getRelevantFiles(fullContext.files, workType)
      }
    }, aiPlatform);

    return optimized;
  }

  getRelevantFiles(allFiles = [], workType) {
    const relevantPatterns = {
      'ui-component': [/\.(css|scss|styled|jsx|tsx)$/i, /component/i],
      'api-endpoint': [/\/(api|routes|controllers)\//i, /\.(service|controller)\.js$/i],
      'database': [/\/(models|schema|migrations)\//i, /\.model\./i],
      'testing': [/\.(test|spec)\./i, /__tests__/i]
    };

    const patterns = relevantPatterns[workType] || [/.*/];
    
    return allFiles
      .filter(file => patterns.some(pattern => pattern.test(file.path)))
      .slice(0, 10) // Limit to most relevant files
      .map(file => ({
        path: file.path,
        purpose: this.identifyFilePurpose(file.path),
        keyPatterns: this.extractKeyPatterns(file)
      }));
  }

  identifyFilePurpose(filePath) {
    if (filePath.includes('component')) return 'UI Component';
    if (filePath.includes('/api/')) return 'API Endpoint';  
    if (filePath.includes('service')) return 'Business Logic';
    if (filePath.includes('util')) return 'Utility';
    if (filePath.includes('config')) return 'Configuration';
    return 'Source Code';
  }

  extractKeyPatterns(file) {
    const patterns = [];
    
    if (file.imports?.length > 0) {
      patterns.push(`Uses: ${file.imports.slice(0, 3).map(i => i.module).join(', ')}`);
    }
    
    if (file.functions?.length > 0) {
      patterns.push(`Functions: ${file.functions.slice(0, 2).map(f => f.name).join(', ')}`);
    }
    
    if (file.components?.length > 0) {
      patterns.push(`Components: ${file.components.slice(0, 2).map(c => c.name).join(', ')}`);
    }
    
    return patterns.slice(0, 2); // Keep it concise
  }

  optimizeForPlatform(context, platform) {
    const platformLimits = {
      claude: 200000,
      gpt4: 32000,
      copilot: 8000
    };

    const limit = platformLimits[platform] || 100000;
    const contextStr = JSON.stringify(context);
    
    if (contextStr.length <= limit) {
      return context;
    }

    // Progressively trim context to fit limits
    const trimmed = { ...context };
    
    // Remove least important sections first
    if (contextStr.length > limit && trimmed.rules?.performance) {
      delete trimmed.rules.performance;
    }
    if (contextStr.length > limit && trimmed.rules?.testing) {
      delete trimmed.rules.testing;
    }
    
    return trimmed;
  }

  // Generate contextual prompts for AI
  generateContextualPrompt(workType, context) {
    const prompts = {
      'ui-component': `
Create a UI component following these project patterns:
- ${context.rules?.ui_consistency?.[0]?.description || 'Follow established UI patterns'}
- Use design tokens: ${this.extractDesignTokens(context)}
- Follow naming: ${context.rules?.conventions?.[0]?.conventions?.[0]?.type || 'established naming'}
      `,
      'api-endpoint': `
Create an API endpoint following these patterns:
- Security: ${context.rules?.security?.[0]?.description || 'Follow security best practices'}
- Dependencies: ${context.rules?.dependencies?.[0]?.dependencies?.slice(0,3).join(', ') || 'Use established dependencies'}
- Error handling: Follow existing patterns
      `,
      'bug-fix': `
Fix this issue while maintaining:
- Code complexity under ${context.rules?.complexity?.[0]?.thresholds?.medium || 20}
- Security patterns: ${context.rules?.security?.[0]?.description || 'No security issues'}
- Test coverage: ${context.rules?.testing?.[0]?.description || 'Add tests'}
      `
    };

    return prompts[workType] || 'Follow established project patterns and conventions.';
  }

  extractDesignTokens(context) {
    return context.rules?.ui_consistency
      ?.find(rule => rule.type === 'design_system')
      ?.tokens?.colors?.slice(0, 2)?.join(', ') || 'project colors';
  }
}