import { BaseAIIntegration } from './base-integration.js';
import http from 'http';
import https from 'https';

export class TabNineIntegration extends BaseAIIntegration {
  constructor(options = {}) {
    super('tabnine', {
      maxTokens: 5000, // TabNine context limit
      contextPriority: 'completion-focused',
      supportsStreaming: true,
      supportsCodeCompletion: true,
      supportsChat: true,
      ...options
    });
    
    this.apiKey = options.apiKey || process.env.TABNINE_API_KEY;
    this.port = options.port || 5555; // TabNine local server port
    this.serverUrl = options.serverUrl || `http://localhost:${this.port}`;
    this.cloudUrl = 'https://api.tabnine.com';
    this.useCloud = options.useCloud || false;
  }

  formatForAI(optimizedContext) {
    // Format context for TabNine's completion engine
    const context = optimizedContext.context;
    
    const formatted = {
      project_info: {
        type: context.projectType,
        language: context.primaryLanguage,
        frameworks: context.frameworks || [],
        scale: context.scale
      },
      code_patterns: {
        imports: this.formatImportPatterns(context.patterns?.imports),
        functions: this.formatFunctionPatterns(context.patterns?.functions),
        classes: this.formatClassPatterns(context.patterns?.classes),
        variables: this.formatVariablePatterns(context.patterns?.variables)
      },
      naming_conventions: this.formatConventions(context.conventions),
      architecture_rules: this.formatArchitectureRules(context.architecture),
      context_metadata: {
        tokens_used: context.tokensUsed,
        confidence: this.calculateContextConfidence(context)
      }
    };

    return formatted;
  }

  formatImportPatterns(imports) {
    if (!imports || imports.length === 0) return [];
    
    return imports.map(imp => ({
      module: imp.name,
      frequency: imp.usage,
      category: this.categorizeImport(imp.name),
      typical_usage: this.getTypicalUsage(imp.name)
    }));
  }

  formatFunctionPatterns(functions) {
    if (!functions || functions.length === 0) return [];
    
    return functions.map(func => ({
      name: func.name,
      frequency: func.usage,
      pattern: this.analyzeFunctionPattern(func.name),
      category: this.categorizeFunctionName(func.name)
    }));
  }

  formatClassPatterns(classes) {
    if (!classes || classes.length === 0) return [];
    
    return classes.map(cls => ({
      name: cls.name,
      frequency: cls.usage,
      naming_style: this.analyzeNamingStyle(cls.name),
      category: this.categorizeClassName(cls.name)
    }));
  }

  formatVariablePatterns(variables) {
    if (!variables || variables.length === 0) return [];
    
    return variables.map(variable => ({
      name: variable.name,
      frequency: variable.usage,
      naming_convention: this.analyzeVariableNaming(variable.name),
      scope: this.inferVariableScope(variable.name)
    }));
  }

  formatConventions(conventions) {
    if (!conventions || conventions.length === 0) return {};
    
    const formatted = {};
    conventions.forEach(conv => {
      formatted[conv.type] = {
        description: conv.summary,
        confidence: this.calculateConventionConfidence(conv),
        examples: this.generateConventionExamples(conv)
      };
    });
    
    return formatted;
  }

  formatArchitectureRules(architecture) {
    if (!architecture || architecture.length === 0) return [];
    
    return architecture.map(rule => ({
      type: rule.type,
      description: rule.description,
      impact: this.assessRuleImact(rule),
      examples: this.generateArchitectureExamples(rule)
    }));
  }

  async sendContext(context, options = {}) {
    const optimizedContext = this.optimizeContextForModel(context, options);
    const formattedContext = this.formatForAI(optimizedContext);
    
    try {
      const endpoint = this.useCloud ? this.cloudUrl : this.serverUrl;
      const response = await this.makeTabNineRequest(endpoint + '/api/v1/context', {
        method: 'POST',
        body: {
          context: formattedContext,
          version: '1.0',
          timestamp: new Date().toISOString()
        }
      });
      
      return {
        success: true,
        integration: 'tabnine',
        tokensUsed: optimizedContext.tokensUsed,
        response
      };
    } catch (error) {
      return {
        success: false,
        integration: 'tabnine',
        error: error.message
      };
    }
  }

  async makeTabNineRequest(url, options = {}) {
    const { method = 'GET', body = null, headers = {} } = options;
    const isHttps = url.startsWith('https://');
    const httpModule = isHttps ? https : http;
    
    const requestOptions = {
      method,
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'DevAI-Context-Manager/1.0',
        ...(this.apiKey && { 'Authorization': `Bearer ${this.apiKey}` }),
        ...headers
      }
    };

    return new Promise((resolve, reject) => {
      const req = httpModule.request(url, requestOptions, (res) => {
        let data = '';
        res.on('data', (chunk) => data += chunk);
        res.on('end', () => {
          try {
            if (res.statusCode >= 400) {
              reject(new Error(`TabNine API request failed: ${res.statusCode} ${data}`));
              return;
            }
            
            const response = data ? JSON.parse(data) : {};
            resolve(response);
          } catch (error) {
            reject(new Error(`Failed to parse TabNine response: ${error.message}`));
          }
        });
      });

      req.on('error', reject);
      
      if (body) {
        req.write(JSON.stringify(body));
      }
      
      req.end();
    });
  }

  async ping() {
    try {
      const endpoint = this.useCloud ? this.cloudUrl : this.serverUrl;
      await this.makeTabNineRequest(endpoint + '/api/v1/health');
      return true;
    } catch (error) {
      throw new Error(`TabNine service unavailable: ${error.message}`);
    }
  }

  // TabNine-specific methods
  async getCompletions(code, position, context = null) {
    const params = {
      code,
      position,
      language: this.detectLanguage(code),
      max_completions: 5,
      ...(context && { project_context: this.formatForAI({ context }) })
    };

    const endpoint = this.useCloud ? this.cloudUrl : this.serverUrl;
    return this.makeTabNineRequest(endpoint + '/api/v1/completions', {
      method: 'POST',
      body: params
    });
  }

  async explainCode(code, context = null) {
    const params = {
      code,
      action: 'explain',
      ...(context && { project_context: this.formatForAI({ context }) })
    };

    const endpoint = this.cloudUrl; // Explanation only available in cloud
    return this.makeTabNineRequest(endpoint + '/api/v1/explain', {
      method: 'POST',
      body: params
    });
  }

  async generateDocstring(functionCode, context = null) {
    const params = {
      function_code: functionCode,
      language: this.detectLanguage(functionCode),
      ...(context && { project_context: this.formatForAI({ context }) })
    };

    const endpoint = this.cloudUrl; // Documentation generation in cloud
    return this.makeTabNineRequest(endpoint + '/api/v1/generate-docstring', {
      method: 'POST',
      body: params
    });
  }

  // Analysis helper methods
  categorizeImport(importName) {
    const categories = {
      'ui': ['react', 'vue', 'angular', '@mui', 'antd', 'styled-components'],
      'state': ['redux', 'mobx', 'zustand', 'recoil'],
      'routing': ['react-router', 'next/router', 'vue-router'],
      'http': ['axios', 'fetch', 'superagent', 'got'],
      'testing': ['jest', 'mocha', 'cypress', 'testing-library'],
      'utility': ['lodash', 'ramda', 'date-fns', 'moment'],
      'build': ['webpack', 'vite', 'rollup', 'babel']
    };

    for (const [category, keywords] of Object.entries(categories)) {
      if (keywords.some(keyword => importName.includes(keyword))) {
        return category;
      }
    }

    return 'other';
  }

  getTypicalUsage(importName) {
    const usagePatterns = {
      'react': 'Component creation and hooks',
      'lodash': 'Utility functions for data manipulation',
      'axios': 'HTTP requests and API calls',
      'styled-components': 'CSS-in-JS styling',
      'react-router': 'Client-side routing'
    };

    for (const [module, usage] of Object.entries(usagePatterns)) {
      if (importName.includes(module)) {
        return usage;
      }
    }

    return 'Standard module usage';
  }

  analyzeFunctionPattern(functionName) {
    const patterns = {
      'camelCase': /^[a-z][a-zA-Z0-9]*$/,
      'snake_case': /^[a-z][a-z0-9_]*$/,
      'PascalCase': /^[A-Z][a-zA-Z0-9]*$/,
      'handler': /^(on|handle)[A-Z]/,
      'getter': /^get[A-Z]/,
      'setter': /^set[A-Z]/,
      'predicate': /^(is|has|can|should)[A-Z]/,
      'async': /^(fetch|load|save|send)[A-Z]/
    };

    const matches = [];
    for (const [pattern, regex] of Object.entries(patterns)) {
      if (regex.test(functionName)) {
        matches.push(pattern);
      }
    }

    return matches.length > 0 ? matches : ['unknown'];
  }

  categorizeFunctionName(functionName) {
    const categories = {
      'event_handler': /^(on|handle)/,
      'data_access': /^(get|fetch|load|save|update|delete)/,
      'validation': /^(validate|check|verify|is|has)/,
      'transformation': /^(transform|convert|format|parse|stringify)/,
      'utility': /^(calculate|compute|generate|create)/,
      'lifecycle': /^(init|setup|cleanup|destroy)/
    };

    for (const [category, pattern] of Object.entries(categories)) {
      if (pattern.test(functionName)) {
        return category;
      }
    }

    return 'general';
  }

  analyzeNamingStyle(className) {
    if (/^[A-Z][a-zA-Z0-9]*$/.test(className)) return 'PascalCase';
    if (/^[a-z][a-zA-Z0-9]*$/.test(className)) return 'camelCase';
    if (/^[a-z][a-z0-9_]*$/.test(className)) return 'snake_case';
    if (/^[A-Z][A-Z0-9_]*$/.test(className)) return 'SCREAMING_SNAKE_CASE';
    return 'mixed';
  }

  categorizeClassName(className) {
    const patterns = {
      'component': /^[A-Z][a-zA-Z]*Component$|^[A-Z][a-zA-Z]*$/,
      'service': /Service$/,
      'controller': /Controller$/,
      'model': /Model$|Entity$/,
      'utility': /Utils?$|Helper$/,
      'error': /Error$|Exception$/,
      'config': /Config$|Settings$/
    };

    for (const [category, pattern] of Object.entries(patterns)) {
      if (pattern.test(className)) {
        return category;
      }
    }

    return 'general';
  }

  analyzeVariableNaming(variableName) {
    if (/^[a-z][a-zA-Z0-9]*$/.test(variableName)) return 'camelCase';
    if (/^[a-z][a-z0-9_]*$/.test(variableName)) return 'snake_case';
    if (/^[A-Z][A-Z0-9_]*$/.test(variableName)) return 'SCREAMING_SNAKE_CASE';
    if (/^[A-Z][a-zA-Z0-9]*$/.test(variableName)) return 'PascalCase';
    return 'mixed';
  }

  inferVariableScope(variableName) {
    if (variableName.startsWith('_')) return 'private';
    if (variableName.toUpperCase() === variableName) return 'constant';
    if (variableName.startsWith('$')) return 'special';
    return 'public';
  }

  calculateContextConfidence(context) {
    let confidence = 0;
    
    if (context.projectType && context.projectType !== 'Unknown') confidence += 20;
    if (context.primaryLanguage && context.primaryLanguage !== 'Unknown') confidence += 20;
    if (context.frameworks && context.frameworks.length > 0) confidence += 15;
    if (context.patterns && Object.keys(context.patterns).length > 0) confidence += 25;
    if (context.conventions && context.conventions.length > 0) confidence += 20;
    
    return Math.min(confidence, 100);
  }

  calculateConventionConfidence(convention) {
    // Calculate confidence based on convention consistency
    if (convention.summary && convention.summary.includes('%')) {
      const match = convention.summary.match(/(\d+(?:\.\d+)?)%/);
      if (match) {
        return parseFloat(match[1]);
      }
    }
    return 75; // Default confidence
  }

  generateConventionExamples(convention) {
    const examples = {
      'file_naming': ['UserProfile.js', 'auth-service.js', 'user_profile.py'],
      'function_naming': ['getUserData', 'handleSubmit', 'validateInput'],
      'variable_naming': ['userData', 'isLoading', 'API_KEY'],
      'class_naming': ['UserService', 'DataManager', 'EventHandler']
    };

    return examples[convention.type] || ['Example not available'];
  }

  generateArchitectureExamples(rule) {
    const examples = {
      'directory_structure': ['src/components/', 'src/services/', 'src/utils/'],
      'component_organization': ['Button.jsx', 'Modal.jsx', 'Form.jsx'],
      'file_organization': ['index.js', 'types.ts', 'constants.js']
    };

    return examples[rule.type] || ['Example not available'];
  }

  assessRuleImact(rule) {
    // Assess the impact of architectural rules
    const highImpactTypes = ['directory_structure', 'component_organization'];
    const mediumImpactTypes = ['file_organization', 'naming_conventions'];
    
    if (highImpactTypes.includes(rule.type)) return 'high';
    if (mediumImpactTypes.includes(rule.type)) return 'medium';
    return 'low';
  }

  detectLanguage(code) {
    const patterns = {
      javascript: [/import .* from/, /const .* =/, /function/, /=>/],
      typescript: [/interface /, /type /, /: string/, /: number/],
      python: [/def /, /import /, /from .* import/, /class.*:/],
      java: [/public class/, /import java\./, /public static void/],
      csharp: [/using /, /namespace /, /public class/],
      go: [/package /, /func /, /import "/],
      rust: [/fn /, /let /, /use /, /impl /],
      php: [/<\?php/, /function /, /class /, /namespace /]
    };

    for (const [lang, langPatterns] of Object.entries(patterns)) {
      if (langPatterns.some(pattern => pattern.test(code))) {
        return lang;
      }
    }

    return 'plaintext';
  }

  // Integration with DevAI watcher
  async onFileChange(filePath, eventType, fileContext) {
    if (eventType === 'change' && this.isRelevantFile(filePath)) {
      // Send incremental context update to TabNine
      const contextUpdate = {
        file: filePath,
        language: fileContext.language,
        functions: fileContext.functions?.map(f => f.name) || [],
        classes: fileContext.classes?.map(c => c.name) || [],
        complexity: fileContext.complexity,
        eventType
      };

      try {
        const endpoint = this.useCloud ? this.cloudUrl : this.serverUrl;
        await this.makeTabNineRequest(endpoint + '/api/v1/context-update', {
          method: 'POST',
          body: contextUpdate
        });
      } catch (error) {
        console.warn(`Failed to update TabNine context: ${error.message}`);
      }
    }
  }

  isRelevantFile(filePath) {
    const relevantExtensions = [
      '.js', '.jsx', '.ts', '.tsx', '.py', '.java', '.cs', '.go', '.rs', '.php'
    ];
    return relevantExtensions.some(ext => filePath.endsWith(ext));
  }
}