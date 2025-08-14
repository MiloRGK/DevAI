import { BaseAIIntegration } from './base-integration.js';
import http from 'http';

export class CodeiumIntegration extends BaseAIIntegration {
  constructor(options = {}) {
    super('codeium', {
      maxTokens: 4000, // Codeium has smaller context window
      contextPriority: 'code-focused',
      supportsStreaming: true,
      supportsCodeCompletion: true,
      supportsChat: false,
      ...options
    });
    
    this.apiKey = options.apiKey || process.env.CODEIUM_API_KEY;
    this.port = options.port || 42100; // Codeium Language Server port
    this.serverUrl = options.serverUrl || `http://localhost:${this.port}`;
  }

  formatForAI(optimizedContext) {
    // Format context for Codeium's code completion
    const context = optimizedContext.context;
    
    let formatted = `// DevAI Project Context\n`;
    formatted += `// Project: ${context.projectType} (${context.scale})\n`;
    formatted += `// Language: ${context.primaryLanguage}\n`;
    
    if (context.frameworks?.length > 0) {
      formatted += `// Frameworks: ${context.frameworks.join(', ')}\n`;
    }
    
    formatted += `\n// Common Patterns:\n`;
    
    // Add import patterns
    if (context.patterns?.imports) {
      formatted += `// Imports:\n`;
      context.patterns.imports.slice(0, 5).forEach(imp => {
        formatted += `//   ${imp.name} (used ${imp.usage} times)\n`;
      });
    }
    
    // Add function patterns  
    if (context.patterns?.functions) {
      formatted += `// Functions:\n`;
      context.patterns.functions.slice(0, 5).forEach(func => {
        formatted += `//   ${func.name} (${func.usage} occurrences)\n`;
      });
    }
    
    // Add naming conventions
    if (context.conventions) {
      formatted += `\n// Naming Conventions:\n`;
      context.conventions.forEach(conv => {
        formatted += `//   ${conv.type}: ${conv.summary}\n`;
      });
    }
    
    // Add architectural notes
    if (context.architecture) {
      formatted += `\n// Architecture:\n`;
      context.architecture.forEach(rule => {
        formatted += `//   ${rule.description}\n`;
      });
    }
    
    formatted += `\n// End DevAI Context\n\n`;
    
    return formatted;
  }

  async sendContext(context, options = {}) {
    const optimizedContext = this.optimizeContextForModel(context, options);
    const formattedContext = this.formatForAI(optimizedContext);
    
    try {
      // Send context via Codeium Language Server Protocol
      const response = await this.sendLSPRequest('devai/setContext', {
        context: formattedContext,
        metadata: {
          tokensUsed: optimizedContext.tokensUsed,
          optimization: optimizedContext.optimization
        }
      });
      
      return {
        success: true,
        integration: 'codeium',
        tokensUsed: optimizedContext.tokensUsed,
        response
      };
    } catch (error) {
      return {
        success: false,
        integration: 'codeium',
        error: error.message
      };
    }
  }

  async sendLSPRequest(method, params) {
    const request = {
      jsonrpc: '2.0',
      id: Date.now(),
      method,
      params
    };

    return new Promise((resolve, reject) => {
      const postData = JSON.stringify(request);
      
      const options = {
        hostname: 'localhost',
        port: this.port,
        path: '/jsonrpc',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(postData),
          ...(this.apiKey && { 'Authorization': `Bearer ${this.apiKey}` })
        }
      };

      const req = http.request(options, (res) => {
        let data = '';
        res.on('data', (chunk) => data += chunk);
        res.on('end', () => {
          try {
            const response = JSON.parse(data);
            if (response.error) {
              reject(new Error(response.error.message));
            } else {
              resolve(response.result);
            }
          } catch (error) {
            reject(new Error(`Failed to parse response: ${error.message}`));
          }
        });
      });

      req.on('error', reject);
      req.write(postData);
      req.end();
    });
  }

  async ping() {
    try {
      await this.sendLSPRequest('devai/ping', {});
      return true;
    } catch (error) {
      throw new Error(`Codeium server not responding: ${error.message}`);
    }
  }

  // Codeium-specific methods
  async getCompletions(code, cursor, context = null) {
    const params = {
      document: {
        text: code,
        language: this.detectLanguage(code)
      },
      position: cursor,
      ...(context && { context: this.formatForAI({ context }) })
    };

    return this.sendLSPRequest('textDocument/completion', params);
  }

  async explainCode(code, context = null) {
    const params = {
      code,
      ...(context && { context: this.formatForAI({ context }) })
    };

    return this.sendLSPRequest('codeium/explain', params);
  }

  detectLanguage(code) {
    // Simple language detection
    if (code.includes('import React') || code.includes('useState')) return 'javascript';
    if (code.includes('def ') || code.includes('import ')) return 'python';
    if (code.includes('package ') || code.includes('public class')) return 'java';
    if (code.includes('func ') || code.includes('package main')) return 'go';
    return 'plaintext';
  }

  // Integration with DevAI watcher
  async onFileChange(filePath, eventType, fileContext) {
    if (eventType === 'change' && this.isRelevantFile(filePath)) {
      // Update Codeium with new file context
      const contextSummary = this.createFileContextSummary(fileContext);
      
      await this.sendLSPRequest('devai/updateFileContext', {
        file: filePath,
        context: contextSummary,
        eventType
      });
    }
  }

  isRelevantFile(filePath) {
    const relevantExtensions = ['.js', '.jsx', '.ts', '.tsx', '.py', '.java', '.go', '.rs'];
    return relevantExtensions.some(ext => filePath.endsWith(ext));
  }

  createFileContextSummary(fileContext) {
    return {
      functions: fileContext.functions?.map(f => f.name) || [],
      classes: fileContext.classes?.map(c => c.name) || [],
      imports: fileContext.imports?.map(i => i.module) || [],
      complexity: fileContext.complexity,
      language: fileContext.language
    };
  }
}