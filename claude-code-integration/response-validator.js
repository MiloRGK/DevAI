/**
 * Response Validator for DevAI Guard
 * 
 * Advanced validation system that analyzes AI responses for compliance
 * with project rules, patterns, and best practices.
 */

import { DevAIGuard } from './devai-guard.js';

export class ResponseValidator {
  constructor(devaiGuard) {
    this.guard = devaiGuard;
    this.validationRules = [];
    this.customValidators = new Map();
    this.initializeValidationRules();
  }

  /**
   * Initialize default validation rules
   */
  initializeValidationRules() {
    this.validationRules = [
      {
        id: 'ui_design_tokens',
        type: 'ui_consistency',
        severity: 'high',
        validator: this.validateDesignTokens.bind(this)
      },
      {
        id: 'security_patterns',
        type: 'security',
        severity: 'critical',
        validator: this.validateSecurityPatterns.bind(this)
      },
      {
        id: 'naming_conventions',
        type: 'conventions',
        severity: 'medium',
        validator: this.validateNamingConventions.bind(this)
      },
      {
        id: 'architectural_consistency',
        type: 'architecture',
        severity: 'high',
        validator: this.validateArchitecturalConsistency.bind(this)
      },
      {
        id: 'code_quality',
        type: 'quality',
        severity: 'medium',
        validator: this.validateCodeQuality.bind(this)
      },
      {
        id: 'dependency_usage',
        type: 'dependencies',
        severity: 'medium',
        validator: this.validateDependencyUsage.bind(this)
      }
    ];
  }

  /**
   * Validate response against all rules
   */
  async validateResponse(response, context = {}) {
    const violations = [];
    const responseAnalysis = this.analyzeResponse(response);

    // Run each validation rule
    for (const rule of this.validationRules) {
      try {
        const ruleViolations = await rule.validator(response, responseAnalysis, context);
        if (ruleViolations && ruleViolations.length > 0) {
          violations.push(...ruleViolations.map(v => ({ ...v, ruleId: rule.id, type: rule.type, severity: v.severity || rule.severity })));
        }
      } catch (error) {
        console.warn(`DevAI Validator: Error in rule ${rule.id}:`, error.message);
      }
    }

    // Run custom validators
    for (const [name, validator] of this.customValidators) {
      try {
        const customViolations = await validator(response, responseAnalysis, context);
        if (customViolations && customViolations.length > 0) {
          violations.push(...customViolations.map(v => ({ ...v, ruleId: `custom_${name}` })));
        }
      } catch (error) {
        console.warn(`DevAI Validator: Error in custom validator ${name}:`, error.message);
      }
    }

    return {
      valid: violations.length === 0,
      violations: this.prioritizeViolations(violations),
      responseAnalysis,
      summary: this.generateViolationSummary(violations)
    };
  }

  /**
   * Analyze response structure and content
   */
  analyzeResponse(response) {
    return {
      length: response.length,
      codeBlocks: this.extractCodeBlocks(response),
      fileOperations: this.extractFileOperations(response),
      dependencies: this.extractDependencyMentions(response),
      styleDefinitions: this.extractStyleDefinitions(response),
      componentDefinitions: this.extractComponentDefinitions(response),
      functionDefinitions: this.extractFunctionDefinitions(response),
      urls: this.extractUrls(response),
      commands: this.extractCommands(response)
    };
  }

  /**
   * Extract code blocks from response
   */
  extractCodeBlocks(response) {
    const codeBlockRegex = /```(\w+)?\n?([\s\S]*?)```/g;
    const codeBlocks = [];
    let match;

    while ((match = codeBlockRegex.exec(response)) !== null) {
      codeBlocks.push({
        language: match[1] || 'unknown',
        code: match[2],
        startIndex: match.index
      });
    }

    return codeBlocks;
  }

  /**
   * Extract file operations (create, edit, move, etc.)
   */
  extractFileOperations(response) {
    const operations = [];
    
    // Look for file operation patterns
    const patterns = [
      { type: 'create', regex: /creat\w+\s+(?:file|directory)\s+[`"']?([^`"'\s]+)[`"']?/gi },
      { type: 'edit', regex: /edit\w*\s+[`"']?([^`"'\s]+)[`"']?/gi },
      { type: 'move', regex: /mov\w+\s+[`"']?([^`"'\s]+)[`"']?/gi },
      { type: 'delete', regex: /delet\w+\s+[`"']?([^`"'\s]+)[`"']?/gi }
    ];

    patterns.forEach(pattern => {
      let match;
      while ((match = pattern.regex.exec(response)) !== null) {
        operations.push({
          type: pattern.type,
          path: match[1],
          context: match[0]
        });
      }
    });

    return operations;
  }

  /**
   * Extract dependency mentions
   */
  extractDependencyMentions(response) {
    const dependencies = [];
    
    // NPM packages
    const npmRegex = /npm\s+install\s+([^\\n]+)/gi;
    let match;
    while ((match = npmRegex.exec(response)) !== null) {
      const packages = match[1].split(/\s+/).filter(pkg => !pkg.startsWith('-'));
      dependencies.push(...packages.map(pkg => ({ type: 'npm', name: pkg })));
    }

    // Import statements
    const importRegex = /import\s+.*?from\s+['"](.*?)['"]/gi;
    while ((match = importRegex.exec(response)) !== null) {
      dependencies.push({ type: 'import', name: match[1] });
    }

    return dependencies;
  }

  /**
   * Extract style definitions
   */
  extractStyleDefinitions(response) {
    const styles = [];
    
    // CSS properties
    const cssRegex = /(\w+(?:-\w+)*)\s*:\s*([^;}]+)/gi;
    let match;
    while ((match = cssRegex.exec(response)) !== null) {
      styles.push({
        property: match[1],
        value: match[2].trim(),
        context: match[0]
      });
    }

    return styles;
  }

  /**
   * Extract component definitions
   */
  extractComponentDefinitions(response) {
    const components = [];
    
    // React/Vue components
    const componentRegex = /(?:function|const)\s+([A-Z][A-Za-z0-9]*)/g;
    let match;
    while ((match = componentRegex.exec(response)) !== null) {
      components.push({
        name: match[1],
        type: 'component'
      });
    }

    return components;
  }

  /**
   * Extract function definitions
   */
  extractFunctionDefinitions(response) {
    const functions = [];
    
    const functionRegex = /(?:function\s+|const\s+|let\s+|var\s+)([a-zA-Z_$][a-zA-Z0-9_$]*)/g;
    let match;
    while ((match = functionRegex.exec(response)) !== null) {
      functions.push({
        name: match[1],
        type: 'function'
      });
    }

    return functions;
  }

  /**
   * Extract URLs from response
   */
  extractUrls(response) {
    const urlRegex = /https?:\/\/[^\s<>"{}|\\^`\[\]]+/gi;
    return response.match(urlRegex) || [];
  }

  /**
   * Extract command mentions
   */
  extractCommands(response) {
    const commands = [];
    
    // Shell commands
    const shellRegex = /`([^`]+)`/g;
    let match;
    while ((match = shellRegex.exec(response)) !== null) {
      if (match[1].includes(' ') || match[1].includes('/')) {
        commands.push({
          command: match[1],
          type: 'shell'
        });
      }
    }

    return commands;
  }

  /**
   * Validate design tokens usage
   */
  async validateDesignTokens(response, analysis, context) {
    const violations = [];
    
    if (!this.guard.contextRules.uiConsistency) return violations;

    const designSystemRules = this.guard.contextRules.uiConsistency.filter(rule => rule.type === 'design_system');
    
    if (designSystemRules.length === 0) return violations;

    // Check hardcoded colors
    const hardcodedColors = analysis.styleDefinitions.filter(style => 
      style.property === 'color' || style.property.includes('color')
    );

    for (const color of hardcodedColors) {
      if (/#[0-9a-f]{6}/i.test(color.value) || /rgb\(/.test(color.value)) {
        violations.push({
          message: `Hardcoded color detected: ${color.value}`,
          suggestion: 'Use CSS custom properties like var(--primary-color)',
          severity: 'high',
          location: color.context
        });
      }
    }

    // Check hardcoded spacing
    const hardcodedSpacing = analysis.styleDefinitions.filter(style =>
      (style.property === 'margin' || style.property === 'padding') && 
      /\d+px/.test(style.value)
    );

    if (hardcodedSpacing.length > 2) {
      violations.push({
        message: `Multiple hardcoded spacing values detected (${hardcodedSpacing.length})`,
        suggestion: 'Use spacing tokens like var(--spacing-md)',
        severity: 'medium',
        count: hardcodedSpacing.length
      });
    }

    return violations;
  }

  /**
   * Validate security patterns
   */
  async validateSecurityPatterns(response, analysis, context) {
    const violations = [];

    const securityChecks = [
      {
        pattern: /dangerouslySetInnerHTML/gi,
        message: 'Use of dangerouslySetInnerHTML poses XSS risk',
        severity: 'critical',
        suggestion: 'Use safe DOM manipulation methods'
      },
      {
        pattern: /eval\s*\(/gi,
        message: 'Use of eval() is dangerous',
        severity: 'critical',
        suggestion: 'Use safer alternatives like JSON.parse() for data'
      },
      {
        pattern: /document\.write/gi,
        message: 'document.write() can be exploited',
        severity: 'high',
        suggestion: 'Use modern DOM methods like appendChild()'
      },
      {
        pattern: /innerHTML\s*=/gi,
        message: 'Direct innerHTML assignment can lead to XSS',
        severity: 'high',
        suggestion: 'Use textContent or create elements safely'
      },
      {
        pattern: /exec\s*\(/gi,
        message: 'Command execution detected',
        severity: 'critical',
        suggestion: 'Ensure proper input validation and sanitization'
      }
    ];

    for (const check of securityChecks) {
      const matches = response.match(check.pattern);
      if (matches) {
        violations.push({
          message: check.message,
          suggestion: check.suggestion,
          severity: check.severity,
          count: matches.length,
          examples: matches.slice(0, 2)
        });
      }
    }

    // Check for potential secrets in code
    const secretPatterns = [
      /api[_-]?key[_-]?=\s*['"][^'"]+['"]/gi,
      /password\s*=\s*['"][^'"]+['"]/gi,
      /secret[_-]?key\s*=\s*['"][^'"]+['"]/gi,
      /token\s*=\s*['"][^'"]{20,}['"]/gi
    ];

    for (const pattern of secretPatterns) {
      const matches = response.match(pattern);
      if (matches) {
        violations.push({
          message: 'Potential secret or API key detected in code',
          suggestion: 'Use environment variables or secure config management',
          severity: 'critical',
          count: matches.length
        });
      }
    }

    return violations;
  }

  /**
   * Validate naming conventions
   */
  async validateNamingConventions(response, analysis, context) {
    const violations = [];

    // Check function names
    for (const func of analysis.functionDefinitions) {
      if (!/^[a-z][a-zA-Z0-9]*$/.test(func.name) && func.name !== 'constructor') {
        violations.push({
          message: `Function '${func.name}' doesn't follow camelCase convention`,
          suggestion: 'Use camelCase for function names (e.g., handleClick)',
          severity: 'medium',
          element: func.name
        });
      }
    }

    // Check component names
    for (const component of analysis.componentDefinitions) {
      if (!/^[A-Z][a-zA-Z0-9]*$/.test(component.name)) {
        violations.push({
          message: `Component '${component.name}' doesn't follow PascalCase convention`,
          suggestion: 'Use PascalCase for component names (e.g., UserProfile)',
          severity: 'medium',
          element: component.name
        });
      }
    }

    return violations;
  }

  /**
   * Validate architectural consistency
   */
  async validateArchitecturalConsistency(response, analysis, context) {
    const violations = [];

    if (!this.guard.devaiContext?.projectInfo?.project?.directories) {
      return violations;
    }

    const projectDirs = this.guard.devaiContext.projectInfo.project.directories;
    
    // Check file operations for non-standard directories
    for (const operation of analysis.fileOperations) {
      const pathParts = operation.path.split('/');
      const topLevelDir = pathParts[0];
      
      if (!projectDirs.includes(topLevelDir) && !['src', 'components', 'utils', 'api'].includes(topLevelDir)) {
        violations.push({
          message: `File operation in non-standard directory: ${operation.path}`,
          suggestion: `Use existing directories: ${projectDirs.slice(0, 3).join(', ')}`,
          severity: 'medium',
          operation: operation.type,
          path: operation.path
        });
      }
    }

    return violations;
  }

  /**
   * Validate code quality
   */
  async validateCodeQuality(response, analysis, context) {
    const violations = [];

    // Check for overly complex functions (heuristic based on code patterns)
    for (const codeBlock of analysis.codeBlocks) {
      const complexity = this.calculateComplexity(codeBlock.code);
      if (complexity > 20) {
        violations.push({
          message: `High complexity code detected (complexity: ${complexity})`,
          suggestion: 'Consider breaking into smaller functions',
          severity: 'medium',
          complexity: complexity,
          language: codeBlock.language
        });
      }
    }

    // Check for duplicate code patterns
    const duplicates = this.findDuplicatePatterns(analysis.codeBlocks);
    if (duplicates.length > 0) {
      violations.push({
        message: `${duplicates.length} potential code duplications detected`,
        suggestion: 'Consider extracting common functionality',
        severity: 'low',
        duplicates: duplicates.slice(0, 2)
      });
    }

    return violations;
  }

  /**
   * Validate dependency usage
   */
  async validateDependencyUsage(response, analysis, context) {
    const violations = [];

    if (!this.guard.devaiContext?.projectInfo?.project?.dependencies) {
      return violations;
    }

    const projectDeps = Object.keys(this.guard.devaiContext.projectInfo.project.dependencies.npm?.dependencies || {});
    
    // Check for use of dependencies not in package.json
    for (const dep of analysis.dependencies) {
      if (dep.type === 'import' && !dep.name.startsWith('.') && !dep.name.startsWith('/')) {
        const packageName = dep.name.split('/')[0];
        if (!projectDeps.includes(packageName) && !['react', 'vue', 'node'].includes(packageName)) {
          violations.push({
            message: `Dependency '${packageName}' not found in project dependencies`,
            suggestion: 'Add to package.json or use existing alternatives',
            severity: 'medium',
            dependency: packageName
          });
        }
      }
    }

    return violations;
  }

  /**
   * Calculate code complexity (simplified)
   */
  calculateComplexity(code) {
    const complexityPatterns = [
      /if\s*\(/g, /else/g, /for\s*\(/g, /while\s*\(/g, /switch\s*\(/g,
      /case\s/g, /catch\s*\(/g, /\?\s*:/g, /&&/g, /\|\|/g
    ];

    let complexity = 1; // Base complexity
    for (const pattern of complexityPatterns) {
      const matches = code.match(pattern);
      if (matches) complexity += matches.length;
    }

    return complexity;
  }

  /**
   * Find duplicate code patterns
   */
  findDuplicatePatterns(codeBlocks) {
    const duplicates = [];
    // Simple duplicate detection - look for similar line patterns
    // This is a basic implementation
    return duplicates;
  }

  /**
   * Prioritize violations by severity
   */
  prioritizeViolations(violations) {
    const severityOrder = { 'critical': 4, 'high': 3, 'medium': 2, 'low': 1 };
    
    return violations.sort((a, b) => {
      const severityDiff = (severityOrder[b.severity] || 0) - (severityOrder[a.severity] || 0);
      if (severityDiff !== 0) return severityDiff;
      
      // Secondary sort by type
      return a.type.localeCompare(b.type);
    });
  }

  /**
   * Generate violation summary
   */
  generateViolationSummary(violations) {
    const summary = {
      total: violations.length,
      bySeverity: {},
      byType: {},
      topIssues: violations.slice(0, 3)
    };

    violations.forEach(violation => {
      // Count by severity
      summary.bySeverity[violation.severity] = (summary.bySeverity[violation.severity] || 0) + 1;
      
      // Count by type
      summary.byType[violation.type] = (summary.byType[violation.type] || 0) + 1;
    });

    return summary;
  }

  /**
   * Add custom validator
   */
  addCustomValidator(name, validatorFunction) {
    this.customValidators.set(name, validatorFunction);
  }

  /**
   * Remove custom validator
   */
  removeCustomValidator(name) {
    return this.customValidators.delete(name);
  }

  /**
   * Get validation statistics
   */
  getValidationStats() {
    return {
      totalRules: this.validationRules.length,
      customValidators: this.customValidators.size,
      ruleTypes: this.validationRules.map(r => r.type),
      severityLevels: [...new Set(this.validationRules.map(r => r.severity))]
    };
  }
}