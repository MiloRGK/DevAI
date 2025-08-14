import { BaseAIIntegration } from './base-integration.js';
import https from 'https';

export class CodeWhispererIntegration extends BaseAIIntegration {
  constructor(options = {}) {
    super('codewhisperer', {
      maxTokens: 6000, // Amazon CodeWhisperer context limit
      contextPriority: 'aws-focused',
      supportsStreaming: false,
      supportsCodeCompletion: true,
      supportsChat: false,
      ...options
    });
    
    this.accessToken = options.accessToken || process.env.AWS_ACCESS_TOKEN;
    this.region = options.region || process.env.AWS_REGION || 'us-east-1';
    this.endpoint = `https://codewhisperer.${this.region}.amazonaws.com`;
  }

  formatForAI(optimizedContext) {
    // Format context for CodeWhisperer's completion engine
    const context = optimizedContext.context;
    
    let formatted = {
      projectContext: {
        type: context.projectType,
        language: context.primaryLanguage,
        frameworks: context.frameworks || [],
        scale: context.scale
      },
      codePatterns: {},
      conventions: {}
    };

    // Add code patterns
    if (context.patterns) {
      formatted.codePatterns = {
        commonImports: context.patterns.imports?.slice(0, 10) || [],
        frequentFunctions: context.patterns.functions?.slice(0, 8) || [],
        components: context.patterns.components?.slice(0, 6) || []
      };
    }

    // Add conventions
    if (context.conventions) {
      formatted.conventions = context.conventions.reduce((acc, conv) => {
        acc[conv.type] = conv.summary;
        return acc;
      }, {});
    }

    // Add AWS-specific optimizations
    if (this.detectAWSUsage(context)) {
      formatted.awsPatterns = this.extractAWSPatterns(context);
    }

    return formatted;
  }

  async sendContext(context, options = {}) {
    const optimizedContext = this.optimizeContextForModel(context, options);
    const formattedContext = this.formatForAI(optimizedContext);
    
    try {
      // Send context to CodeWhisperer service
      const response = await this.makeAPIRequest('/api/v1/context', {
        method: 'POST',
        body: {
          context: formattedContext,
          metadata: {
            tokensUsed: optimizedContext.tokensUsed,
            timestamp: new Date().toISOString()
          }
        }
      });
      
      return {
        success: true,
        integration: 'codewhisperer',
        tokensUsed: optimizedContext.tokensUsed,
        response
      };
    } catch (error) {
      return {
        success: false,
        integration: 'codewhisperer',
        error: error.message
      };
    }
  }

  async makeAPIRequest(path, options = {}) {
    const { method = 'GET', body = null, headers = {} } = options;
    
    const requestOptions = {
      method,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.accessToken}`,
        'User-Agent': 'DevAI-Context-Manager/1.0',
        ...headers
      }
    };

    const url = new URL(path, this.endpoint);
    
    return new Promise((resolve, reject) => {
      const req = https.request(url, requestOptions, (res) => {
        let data = '';
        res.on('data', (chunk) => data += chunk);
        res.on('end', () => {
          try {
            if (res.statusCode >= 400) {
              reject(new Error(`API request failed: ${res.statusCode} ${data}`));
              return;
            }
            
            const response = data ? JSON.parse(data) : {};
            resolve(response);
          } catch (error) {
            reject(new Error(`Failed to parse response: ${error.message}`));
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
      await this.makeAPIRequest('/api/v1/health');
      return true;
    } catch (error) {
      throw new Error(`CodeWhisperer service unavailable: ${error.message}`);
    }
  }

  // CodeWhisperer-specific methods
  async generateCode(prompt, context = null, language = 'javascript') {
    const params = {
      prompt,
      language,
      maxTokens: 1000,
      ...(context && { context: this.formatForAI({ context }) })
    };

    return this.makeAPIRequest('/api/v1/generate', {
      method: 'POST',
      body: params
    });
  }

  async getCompletions(code, cursor, context = null) {
    const params = {
      code,
      cursor,
      language: this.detectLanguage(code),
      ...(context && { context: this.formatForAI({ context }) })
    };

    return this.makeAPIRequest('/api/v1/completions', {
      method: 'POST',
      body: params
    });
  }

  async scanSecurity(code, context = null) {
    const params = {
      code,
      ...(context && { context: this.formatForAI({ context }) })
    };

    return this.makeAPIRequest('/api/v1/security-scan', {
      method: 'POST',
      body: params
    });
  }

  detectLanguage(code) {
    // Language detection for CodeWhisperer
    const patterns = {
      javascript: [/import .* from/, /const .* =/, /function.*{/, /=>/],
      typescript: [/interface /, /type /, /: string/, /: number/],
      python: [/def /, /import /, /from .* import/, /class .*:/],
      java: [/public class/, /import java\./, /public static void/],
      go: [/package /, /func /, /import "/, /var .* =/],
      rust: [/fn /, /let /, /use /, /impl /],
      csharp: [/using /, /namespace /, /public class/, /private .* {/]
    };

    for (const [lang, langPatterns] of Object.entries(patterns)) {
      if (langPatterns.some(pattern => pattern.test(code))) {
        return lang;
      }
    }

    return 'plaintext';
  }

  detectAWSUsage(context) {
    const awsIndicators = [
      'aws-sdk', 'boto3', 'lambda', 'dynamodb', 's3', 'cloudformation',
      'serverless', 'sam', 'cdk', 'amplify'
    ];

    // Check imports and dependencies
    if (context.patterns?.imports) {
      return context.patterns.imports.some(imp => 
        awsIndicators.some(indicator => imp.name.includes(indicator))
      );
    }

    return false;
  }

  extractAWSPatterns(context) {
    const awsPatterns = {
      services: [],
      sdkUsage: [],
      infrastructurePatterns: []
    };

    // Extract AWS service usage patterns
    if (context.patterns?.imports) {
      context.patterns.imports.forEach(imp => {
        if (imp.name.includes('aws-sdk')) {
          awsPatterns.sdkUsage.push({
            service: this.extractAWSService(imp.name),
            usage: imp.usage
          });
        }
      });
    }

    // Extract common AWS patterns from function names
    if (context.patterns?.functions) {
      context.patterns.functions.forEach(func => {
        if (this.isAWSFunction(func.name)) {
          awsPatterns.services.push({
            function: func.name,
            service: this.inferAWSService(func.name),
            usage: func.usage
          });
        }
      });
    }

    return awsPatterns;
  }

  extractAWSService(importName) {
    const serviceMap = {
      'dynamodb': 'DynamoDB',
      's3': 'S3',
      'lambda': 'Lambda',
      'sns': 'SNS',
      'sqs': 'SQS',
      'cloudformation': 'CloudFormation',
      'iam': 'IAM'
    };

    for (const [key, service] of Object.entries(serviceMap)) {
      if (importName.toLowerCase().includes(key)) {
        return service;
      }
    }

    return 'AWS SDK';
  }

  isAWSFunction(functionName) {
    const awsFunctionPatterns = [
      /^put.*/, /^get.*/, /^delete.*/, /^list.*/, /^create.*/,
      /.*Handler$/, /.*Lambda$/, /.*DynamoDB$/, /.*S3$/
    ];

    return awsFunctionPatterns.some(pattern => pattern.test(functionName));
  }

  inferAWSService(functionName) {
    const servicePatterns = {
      DynamoDB: [/.*DynamoDB.*/, /put.*Item/, /get.*Item/, /scan.*/, /query.*/],
      S3: [/.*S3.*/, /upload.*/, /download.*/, /.*Bucket.*/],
      Lambda: [/.*Handler/, /.*Lambda.*/, /invoke.*/],
      SNS: [/publish.*/, /.*Topic.*/, /.*SNS.*/],
      SQS: [/.*Queue.*/, /send.*Message/, /.*SQS.*/]
    };

    for (const [service, patterns] of Object.entries(servicePatterns)) {
      if (patterns.some(pattern => pattern.test(functionName))) {
        return service;
      }
    }

    return 'General AWS';
  }

  // Integration with DevAI watcher
  async onFileChange(filePath, eventType, fileContext) {
    if (eventType === 'change' && this.isAWSRelevantFile(filePath)) {
      // Update CodeWhisperer with AWS-specific context
      const awsContext = this.extractFileAWSContext(fileContext);
      
      if (Object.keys(awsContext).length > 0) {
        await this.makeAPIRequest('/api/v1/aws-context', {
          method: 'POST',
          body: {
            file: filePath,
            awsContext,
            eventType
          }
        });
      }
    }
  }

  isAWSRelevantFile(filePath) {
    const awsFiles = [
      'serverless.yml', 'template.yaml', 'sam.yaml',
      'cloudformation.json', 'cdk.json'
    ];
    
    const relevantExtensions = ['.js', '.jsx', '.ts', '.tsx', '.py', '.java'];
    
    return awsFiles.some(file => filePath.includes(file)) ||
           relevantExtensions.some(ext => filePath.endsWith(ext));
  }

  extractFileAWSContext(fileContext) {
    const awsContext = {};
    
    // Check for AWS imports
    const awsImports = fileContext.imports?.filter(imp => 
      imp.module.includes('aws') || imp.module.includes('boto')
    ) || [];
    
    if (awsImports.length > 0) {
      awsContext.imports = awsImports;
    }

    // Check for AWS function patterns
    const awsFunctions = fileContext.functions?.filter(func => 
      this.isAWSFunction(func.name)
    ) || [];
    
    if (awsFunctions.length > 0) {
      awsContext.functions = awsFunctions;
    }

    return awsContext;
  }
}