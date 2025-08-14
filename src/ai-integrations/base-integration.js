export class BaseAIIntegration {
  constructor(name, options = {}) {
    this.name = name;
    this.maxTokens = options.maxTokens || 8000;
    this.contextPriority = options.contextPriority || 'balanced';
    this.supportsStreaming = options.supportsStreaming || false;
    this.supportsCodeCompletion = options.supportsCodeCompletion || true;
    this.supportsChat = options.supportsChat || true;
  }

  // Smart context sizing based on AI model capabilities
  optimizeContextForModel(context, options = {}) {
    const targetTokens = options.maxTokens || this.maxTokens;
    const priority = options.priority || this.contextPriority;
    
    return this.smartTruncateContext(context, targetTokens, priority);
  }

  smartTruncateContext(context, maxTokens, priority) {
    // Estimate token usage (rough approximation: 1 token ≈ 4 characters)
    const estimateTokens = (text) => Math.ceil(text.length / 4);
    
    const contextSections = {
      // High priority - always include
      essential: {
        projectType: context.project?.type || 'Unknown',
        primaryLanguage: context.project?.primaryLanguage || 'Unknown',
        frameworks: context.project?.technologies?.slice(0, 3) || [],
        scale: context.project?.scale || 'Unknown'
      },
      
      // Medium priority - include if space allows
      important: {
        patterns: this.getTopPatterns(context.patterns, 8),
        architecture: this.getKeyArchitecturalRules(context.rules?.architectural, 5),
        conventions: this.getKeyConventions(context.rules?.conventions, 5)
      },
      
      // Low priority - include remaining space
      supplementary: {
        metrics: context.metrics,
        fullPatterns: context.patterns,
        allRules: context.rules,
        recommendations: context.recommendations
      }
    };

    let optimizedContext = { ...contextSections.essential };
    let currentTokens = estimateTokens(JSON.stringify(optimizedContext));

    // Add important sections if space allows
    for (const [key, value] of Object.entries(contextSections.important)) {
      const sectionTokens = estimateTokens(JSON.stringify(value));
      if (currentTokens + sectionTokens < maxTokens * 0.7) { // Leave 30% buffer
        optimizedContext[key] = value;
        currentTokens += sectionTokens;
      }
    }

    // Add supplementary sections with remaining space
    const remainingTokens = Math.max(0, maxTokens * 0.9 - currentTokens);
    if (remainingTokens > 100) {
      optimizedContext.additional = this.selectSupplementaryContext(
        contextSections.supplementary,
        remainingTokens
      );
    }

    return {
      context: optimizedContext,
      tokensUsed: currentTokens,
      tokensAvailable: maxTokens,
      optimization: 'smart-truncated'
    };
  }

  getTopPatterns(patterns, limit) {
    if (!patterns) return {};
    
    const result = {};
    Object.entries(patterns).forEach(([type, items]) => {
      if (Array.isArray(items)) {
        result[type] = items.slice(0, limit);
      } else if (typeof items === 'object') {
        // Convert Map-like objects to top entries
        const sorted = Object.entries(items)
          .sort((a, b) => b[1] - a[1])
          .slice(0, limit)
          .map(([name, usage]) => ({ name, usage }));
        result[type] = sorted;
      }
    });
    
    return result;
  }

  getKeyArchitecturalRules(rules, limit) {
    if (!Array.isArray(rules)) return [];
    
    return rules
      .filter(rule => rule.type === 'directory_structure' || rule.type === 'component_organization')
      .slice(0, limit)
      .map(rule => ({
        type: rule.type,
        description: rule.description || rule.rule
      }));
  }

  getKeyConventions(rules, limit) {
    if (!Array.isArray(rules)) return [];
    
    return rules
      .filter(rule => rule.type === 'file_naming' || rule.type === 'naming_conventions')
      .slice(0, limit)
      .map(rule => ({
        type: rule.type,
        summary: this.summarizeConvention(rule)
      }));
  }

  summarizeConvention(rule) {
    if (rule.conventions) {
      return rule.conventions
        .slice(0, 3)
        .map(c => `${c.type}: ${c.usage}`)
        .join(', ');
    }
    return rule.description || rule.rule || 'Convention detected';
  }

  selectSupplementaryContext(supplementary, maxTokens) {
    const estimateTokens = (obj) => Math.ceil(JSON.stringify(obj).length / 4);
    const result = {};
    let usedTokens = 0;

    // Prioritize most useful supplementary data
    const priorityOrder = ['metrics', 'recommendations', 'fullPatterns', 'allRules'];
    
    for (const key of priorityOrder) {
      if (supplementary[key]) {
        const tokens = estimateTokens(supplementary[key]);
        if (usedTokens + tokens < maxTokens) {
          result[key] = supplementary[key];
          usedTokens += tokens;
        }
      }
    }

    return result;
  }

  // Context formatting for different AI tools
  formatForAI(optimizedContext) {
    throw new Error('formatForAI must be implemented by subclass');
  }

  // Send context to AI tool
  async sendContext(context, options = {}) {
    throw new Error('sendContext must be implemented by subclass');
  }

  // Generic context validation
  validateContext(context) {
    const required = ['project', 'patterns'];
    const missing = required.filter(key => !context[key]);
    
    if (missing.length > 0) {
      throw new Error(`Missing required context: ${missing.join(', ')}`);
    }
    
    return true;
  }

  // Common utility methods
  async healthCheck() {
    try {
      await this.ping();
      return { status: 'healthy', integration: this.name };
    } catch (error) {
      return { status: 'unhealthy', integration: this.name, error: error.message };
    }
  }

  async ping() {
    // Default ping - override in subclasses
    return Promise.resolve();
  }

  getCapabilities() {
    return {
      maxTokens: this.maxTokens,
      supportsStreaming: this.supportsStreaming,
      supportsCodeCompletion: this.supportsCodeCompletion,
      supportsChat: this.supportsChat,
      contextPriority: this.contextPriority
    };
  }
}