/**
 * DevAI Guard - Active Context Enforcement for Claude Code
 * 
 * This system automatically detects DevAI projects and actively enforces 
 * context usage instead of relying on passive context files.
 */

import fs from 'fs/promises';
import path from 'path';

export class DevAIGuard {
  constructor() {
    this.devaiContext = null;
    this.projectPath = null;
    this.isDevAIProject = false;
    this.contextRules = {};
    this.violationCount = 0;
    this.enforcementEnabled = true;
  }

  /**
   * Automatically detect if current project has DevAI context
   */
  async detectDevAI(projectPath = process.cwd()) {
    this.projectPath = projectPath;
    
    try {
      // Check for DevAI indicators
      const devaiDir = path.join(projectPath, '.devai');
      const claudeFile = path.join(projectPath, 'CLAUDE.md');
      
      const devaiExists = await this.fileExists(devaiDir);
      const claudeExists = await this.fileExists(claudeFile);
      
      this.isDevAIProject = devaiExists && claudeExists;
      
      if (this.isDevAIProject) {
        console.log('🤖 DevAI Guard: DevAI project detected - Context enforcement activated');
        await this.loadDevAIContext();
        return true;
      }
      
      return false;
    } catch (error) {
      console.warn('DevAI Guard: Error detecting DevAI project:', error.message);
      return false;
    }
  }

  /**
   * Load DevAI rules and context from project
   */
  async loadDevAIContext() {
    if (!this.isDevAIProject) return;

    try {
      // Load all DevAI context files
      const contextData = {
        rules: {},
        patterns: {},
        projectInfo: {},
        claudeContext: ''
      };

      // Load rules from .devai/rules/
      const rulesDir = path.join(this.projectPath, '.devai', 'rules');
      try {
        const ruleFiles = await fs.readdir(rulesDir);
        for (const ruleFile of ruleFiles) {
          if (ruleFile.endsWith('.json')) {
            const rulePath = path.join(rulesDir, ruleFile);
            const ruleContent = await fs.readFile(rulePath, 'utf8');
            const ruleType = path.basename(ruleFile, '.json');
            contextData.rules[ruleType] = JSON.parse(ruleContent);
          }
        }
      } catch (error) {
        console.warn('DevAI Guard: Could not load rules directory');
      }

      // Load project index
      try {
        const indexPath = path.join(this.projectPath, '.devai', 'index.json');
        const indexContent = await fs.readFile(indexPath, 'utf8');
        contextData.projectInfo = JSON.parse(indexContent);
      } catch (error) {
        console.warn('DevAI Guard: Could not load project index');
      }

      // Load CLAUDE.md context
      try {
        const claudePath = path.join(this.projectPath, 'CLAUDE.md');
        contextData.claudeContext = await fs.readFile(claudePath, 'utf8');
      } catch (error) {
        console.warn('DevAI Guard: Could not load CLAUDE.md');
      }

      // Load codebase map for patterns
      try {
        const mapPath = path.join(this.projectPath, '.devai', 'codebase-map.json');
        const mapContent = await fs.readFile(mapPath, 'utf8');
        const codebaseMap = JSON.parse(mapContent);
        contextData.patterns = codebaseMap.patterns || {};
      } catch (error) {
        console.warn('DevAI Guard: Could not load codebase map');
      }

      this.devaiContext = contextData;
      this.contextRules = this.processRulesForEnforcement(contextData.rules);
      
      console.log(`🛡️ DevAI Guard: Loaded context with ${Object.keys(this.contextRules).length} rule categories`);
    } catch (error) {
      console.error('DevAI Guard: Error loading DevAI context:', error);
    }
  }

  /**
   * Process rules into enforcement-ready format
   */
  processRulesForEnforcement(rules) {
    const enforcementRules = {};
    
    // Process architectural rules
    if (rules.architectural) {
      enforcementRules.architecture = rules.architectural.map(rule => ({
        pattern: rule.pattern,
        description: rule.description,
        severity: rule.severity || 'medium',
        autoFixable: rule.autoFixable || false
      }));
    }

    // Process UI consistency rules
    if (rules.ui_consistency) {
      enforcementRules.uiConsistency = rules.ui_consistency.map(rule => ({
        type: rule.type,
        tokens: rule.tokens,
        patterns: rule.patterns,
        description: rule.description,
        severity: 'high' // UI consistency is critical
      }));
    }

    // Process security rules
    if (rules.security) {
      enforcementRules.security = rules.security.map(rule => ({
        pattern: rule.pattern,
        description: rule.description,
        severity: 'critical',
        autoFixable: false
      }));
    }

    // Process naming conventions
    if (rules.conventions) {
      enforcementRules.conventions = rules.conventions.map(rule => ({
        type: rule.type,
        patterns: rule.patterns,
        description: rule.description,
        severity: 'medium'
      }));
    }

    return enforcementRules;
  }

  /**
   * Enhance user request with relevant DevAI context
   */
  async enhanceUserRequest(userMessage, requestContext = {}) {
    if (!this.isDevAIProject || !this.devaiContext) {
      return userMessage; // Pass through if no DevAI context
    }

    const requestType = this.analyzeRequestType(userMessage, requestContext);
    const relevantContext = this.extractRelevantContext(requestType, requestContext);
    
    // Only inject context if it's likely to be helpful
    if (relevantContext && this.shouldInjectContext(requestType, userMessage)) {
      const contextualizedMessage = this.buildContextualizedMessage(userMessage, relevantContext, requestType);
      
      console.log(`🎯 DevAI Guard: Enhanced ${requestType.type} request with ${relevantContext.sections.length} context sections`);
      return contextualizedMessage;
    }

    return userMessage;
  }

  /**
   * Analyze what type of request the user is making
   */
  analyzeRequestType(message, context) {
    const messageLower = message.toLowerCase();
    const currentFile = context.currentFile || '';
    
    const typeIndicators = {
      uiComponent: [
        'component', 'ui', 'button', 'modal', 'form', 'style', 'css', 'design',
        'layout', 'responsive', 'theme', 'color', 'spacing'
      ],
      apiEndpoint: [
        'api', 'endpoint', 'route', 'server', 'backend', 'database', 'auth',
        'middleware', 'request', 'response'
      ],
      bugFix: [
        'bug', 'fix', 'error', 'issue', 'broken', 'not working', 'debug',
        'problem', 'exception'
      ],
      refactoring: [
        'refactor', 'cleanup', 'optimize', 'improve', 'restructure',
        'organize', 'simplify'
      ],
      newFeature: [
        'add', 'create', 'new', 'implement', 'feature', 'functionality',
        'build'
      ],
      testing: [
        'test', 'spec', 'unit', 'integration', 'jest', 'mocha', 'cypress'
      ]
    };

    // Score each type based on keywords
    let bestMatch = { type: 'general', confidence: 0 };
    
    for (const [type, keywords] of Object.entries(typeIndicators)) {
      const score = keywords.reduce((sum, keyword) => {
        return sum + (messageLower.includes(keyword) ? 1 : 0);
      }, 0);
      
      // Boost score based on current file context
      let fileBoost = 0;
      if (currentFile) {
        if (type === 'uiComponent' && (currentFile.includes('/components/') || currentFile.includes('.css'))) fileBoost = 2;
        if (type === 'apiEndpoint' && (currentFile.includes('/api/') || currentFile.includes('/routes/'))) fileBoost = 2;
        if (type === 'testing' && (currentFile.includes('.test.') || currentFile.includes('.spec.'))) fileBoost = 2;
      }
      
      const finalScore = score + fileBoost;
      if (finalScore > bestMatch.confidence) {
        bestMatch = {
          type,
          confidence: finalScore,
          keywords: keywords.filter(k => messageLower.includes(k))
        };
      }
    }

    return bestMatch;
  }

  /**
   * Extract relevant context based on request type
   */
  extractRelevantContext(requestType, requestContext) {
    if (!this.devaiContext) return null;

    const context = {
      sections: [],
      rules: [],
      patterns: [],
      examples: []
    };

    // Add relevant rules based on request type
    switch (requestType.type) {
      case 'uiComponent':
        if (this.contextRules.uiConsistency) {
          context.rules.push(...this.contextRules.uiConsistency.slice(0, 3));
          context.sections.push('UI Consistency Rules');
        }
        if (this.devaiContext.patterns.components) {
          context.patterns.push('Component Patterns');
          context.sections.push('Component Patterns');
        }
        break;

      case 'apiEndpoint':
        if (this.contextRules.security) {
          context.rules.push(...this.contextRules.security.slice(0, 2));
          context.sections.push('Security Guidelines');
        }
        if (this.contextRules.architecture) {
          context.rules.push(...this.contextRules.architecture.slice(0, 2));
          context.sections.push('Architectural Patterns');
        }
        break;

      case 'bugFix':
        if (this.contextRules.security) {
          context.rules.push(...this.contextRules.security.slice(0, 1));
          context.sections.push('Security Considerations');
        }
        if (this.devaiContext.rules.complexity) {
          context.rules.push(...this.devaiContext.rules.complexity.slice(0, 1));
          context.sections.push('Complexity Guidelines');
        }
        break;

      case 'refactoring':
        if (this.contextRules.architecture) {
          context.rules.push(...this.contextRules.architecture.slice(0, 3));
          context.sections.push('Architectural Guidelines');
        }
        if (this.contextRules.conventions) {
          context.rules.push(...this.contextRules.conventions.slice(0, 2));
          context.sections.push('Code Conventions');
        }
        break;

      default:
        // For general requests, provide overview
        if (this.devaiContext.projectInfo.project) {
          context.sections.push('Project Overview');
        }
        if (this.contextRules.conventions) {
          context.rules.push(...this.contextRules.conventions.slice(0, 2));
          context.sections.push('General Conventions');
        }
    }

    // Add current file context if available
    if (requestContext.currentFile && this.devaiContext.patterns) {
      context.sections.push('File Context');
    }

    return context.sections.length > 0 ? context : null;
  }

  /**
   * Determine if context should be injected
   */
  shouldInjectContext(requestType, message) {
    // Don't inject for simple questions or greetings
    const simplePatterns = [
      /^(hi|hello|thanks|thank you)/i,
      /^(what|how|why|when|where)\s/i,
      /\?$/ // Questions often don't need full context
    ];

    for (const pattern of simplePatterns) {
      if (pattern.test(message.trim())) {
        return false;
      }
    }

    // Don't inject if message is very short (likely not a code request)
    if (message.trim().split(' ').length < 4) {
      return false;
    }

    // Inject for medium to high confidence request types
    return requestType.confidence >= 1;
  }

  /**
   * Build contextualized message with relevant DevAI context
   */
  buildContextualizedMessage(originalMessage, relevantContext, requestType) {
    let contextHeader = `\n--- DevAI Context (${requestType.type}) ---\n`;
    
    // Add project info for context
    if (this.devaiContext.projectInfo.project) {
      const project = this.devaiContext.projectInfo.project;
      contextHeader += `📋 Project: ${project.name || 'Unknown'} (${project.type || 'Unknown'})\n`;
      if (project.technologies && project.technologies.length > 0) {
        contextHeader += `🛠️ Technologies: ${project.technologies.slice(0, 5).join(', ')}\n`;
      }
    }

    // Add relevant rules
    if (relevantContext.rules.length > 0) {
      contextHeader += `\n🛡️ Project Rules to Follow:\n`;
      relevantContext.rules.forEach((rule, index) => {
        if (index < 3) { // Limit to 3 most relevant rules
          contextHeader += `${index + 1}. ${rule.description || rule.pattern}\n`;
        }
      });
    }

    // Add patterns if relevant
    if (relevantContext.patterns.length > 0) {
      contextHeader += `\n📐 Established Patterns:\n`;
      relevantContext.patterns.forEach(pattern => {
        contextHeader += `- Follow existing ${pattern.toLowerCase()} in codebase\n`;
      });
    }

    contextHeader += `--- End DevAI Context ---\n\n`;
    
    return contextHeader + originalMessage;
  }

  /**
   * Validate AI response against project rules
   */
  async validateResponse(response, requestContext = {}) {
    if (!this.isDevAIProject || !this.enforcementEnabled) {
      return { valid: true, violations: [] };
    }

    const violations = [];
    
    // Check for UI consistency violations
    if (requestContext.type === 'uiComponent' && this.contextRules.uiConsistency) {
      const uiViolations = this.checkUIConsistency(response);
      violations.push(...uiViolations);
    }

    // Check for security violations
    const securityViolations = this.checkSecurityPatterns(response);
    violations.push(...securityViolations);

    // Check for architectural violations
    const archViolations = this.checkArchitecturalPatterns(response);
    violations.push(...archViolations);

    // Check for naming convention violations
    const namingViolations = this.checkNamingConventions(response);
    violations.push(...namingViolations);

    this.violationCount += violations.length;

    return {
      valid: violations.length === 0,
      violations,
      suggestions: violations.map(v => this.generateSuggestion(v))
    };
  }

  /**
   * Check UI consistency violations
   */
  checkUIConsistency(response) {
    const violations = [];
    
    if (!this.contextRules.uiConsistency) return violations;

    for (const rule of this.contextRules.uiConsistency) {
      if (rule.type === 'design_system' && rule.tokens) {
        // Check for hardcoded colors instead of design tokens
        const colorPattern = /#[0-9a-f]{6}|rgb\(|rgba\(/gi;
        const hardcodedColors = response.match(colorPattern);
        
        if (hardcodedColors && hardcodedColors.length > 0) {
          violations.push({
            type: 'ui_consistency',
            severity: 'high',
            message: 'Hardcoded colors detected instead of design tokens',
            details: `Found: ${hardcodedColors.slice(0, 3).join(', ')}`,
            suggestion: 'Use CSS variables like var(--primary-color) instead'
          });
        }

        // Check for hardcoded spacing
        const spacingPattern = /margin:\s*\d+px|padding:\s*\d+px/gi;
        const hardcodedSpacing = response.match(spacingPattern);
        
        if (hardcodedSpacing && hardcodedSpacing.length > 2) {
          violations.push({
            type: 'ui_consistency',
            severity: 'medium',
            message: 'Multiple hardcoded spacing values detected',
            details: `Found: ${hardcodedSpacing.slice(0, 2).join(', ')}`,
            suggestion: 'Use spacing variables like var(--spacing-md) instead'
          });
        }
      }
    }

    return violations;
  }

  /**
   * Check security pattern violations
   */
  checkSecurityPatterns(response) {
    const violations = [];
    
    // Check for common security anti-patterns
    const securityChecks = [
      {
        pattern: /dangerouslySetInnerHTML/gi,
        message: 'Potential XSS vulnerability with dangerouslySetInnerHTML',
        severity: 'critical'
      },
      {
        pattern: /eval\(/gi,
        message: 'Use of eval() is a security risk',
        severity: 'critical'
      },
      {
        pattern: /document\.write/gi,
        message: 'document.write() can be a security risk',
        severity: 'high'
      },
      {
        pattern: /innerHTML\s*=/gi,
        message: 'Direct innerHTML assignment can lead to XSS',
        severity: 'high'
      }
    ];

    for (const check of securityChecks) {
      const matches = response.match(check.pattern);
      if (matches) {
        violations.push({
          type: 'security',
          severity: check.severity,
          message: check.message,
          details: `Found ${matches.length} occurrence(s)`,
          suggestion: 'Use safer alternatives and proper sanitization'
        });
      }
    }

    return violations;
  }

  /**
   * Check architectural pattern violations
   */
  checkArchitecturalPatterns(response) {
    const violations = [];
    
    if (!this.contextRules.architecture) return violations;

    // Check if response follows established directory structure
    const directoryMentions = response.match(/\/[a-zA-Z-_]+\//g) || [];
    const projectDirs = this.devaiContext.projectInfo.project?.directories || [];
    
    for (const mention of directoryMentions) {
      const cleanDir = mention.slice(1, -1); // Remove slashes
      if (!projectDirs.includes(cleanDir) && !['src', 'components', 'utils', 'api', 'pages'].includes(cleanDir)) {
        violations.push({
          type: 'architecture',
          severity: 'medium',
          message: `Non-standard directory mentioned: ${mention}`,
          details: `Project uses: ${projectDirs.slice(0, 3).join(', ')}`,
          suggestion: 'Use existing project directory structure'
        });
      }
    }

    return violations;
  }

  /**
   * Check naming convention violations
   */
  checkNamingConventions(response) {
    const violations = [];
    
    if (!this.contextRules.conventions) return violations;

    // Check function naming patterns
    const functionMatches = response.match(/function\s+([a-zA-Z_$][a-zA-Z0-9_$]*)/g) || [];
    const constMatches = response.match(/const\s+([a-zA-Z_$][a-zA-Z0-9_$]*)\s*=/g) || [];
    
    const allFunctions = [...functionMatches, ...constMatches];
    
    for (const funcMatch of allFunctions) {
      const funcName = funcMatch.split(/\s+/)[1].replace('=', '');
      
      // Check camelCase for functions (basic check)
      if (!/^[a-z][a-zA-Z0-9]*$/.test(funcName) && funcName !== 'constructor') {
        violations.push({
          type: 'conventions',
          severity: 'medium',
          message: `Function name '${funcName}' doesn't follow camelCase convention`,
          suggestion: 'Use camelCase for function names (e.g., handleClick, getData)'
        });
      }
    }

    return violations;
  }

  /**
   * Generate suggestion for violation
   */
  generateSuggestion(violation) {
    const suggestions = {
      ui_consistency: 'Follow established design system patterns and use CSS variables',
      security: 'Use secure coding practices and proper input sanitization',
      architecture: 'Follow the existing project structure and patterns',
      conventions: 'Follow the project\'s established naming conventions'
    };

    return violation.suggestion || suggestions[violation.type] || 'Follow project guidelines';
  }

  /**
   * Get enforcement statistics
   */
  getStats() {
    return {
      isActive: this.isDevAIProject,
      projectPath: this.projectPath,
      contextRules: Object.keys(this.contextRules).length,
      violationCount: this.violationCount,
      enforcementEnabled: this.enforcementEnabled
    };
  }

  /**
   * Helper method to check file existence
   */
  async fileExists(filePath) {
    try {
      await fs.access(filePath);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Enable or disable enforcement
   */
  setEnforcement(enabled) {
    this.enforcementEnabled = enabled;
    console.log(`🛡️ DevAI Guard: Enforcement ${enabled ? 'enabled' : 'disabled'}`);
  }

  /**
   * Refresh context from files
   */
  async refreshContext() {
    if (this.isDevAIProject) {
      await this.loadDevAIContext();
      console.log('🔄 DevAI Guard: Context refreshed');
    }
  }
}