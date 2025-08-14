import fs from 'fs/promises';
import path from 'path';

export class ClaudeIntegration {
  constructor(contextDir, projectPath) {
    this.contextDir = contextDir;
    this.projectPath = projectPath;
  }

  async generateClaudeFile() {
    try {
      const context = await this.gatherContext();
      const claudeContent = this.formatForClaude(context);
      
      const claudeFilePath = path.join(this.projectPath, 'CLAUDE.md');
      await fs.writeFile(claudeFilePath, claudeContent);
      
      console.log(`✅ CLAUDE.md generated at ${claudeFilePath}`);
      return claudeFilePath;
    } catch (error) {
      console.error('Error generating CLAUDE.md:', error);
      throw error;
    }
  }

  async gatherContext() {
    const context = {};
    
    // Load project overview
    try {
      const overviewPath = path.join(this.contextDir, 'summaries', 'project-overview.md');
      context.overview = await fs.readFile(overviewPath, 'utf8');
    } catch (error) {
      context.overview = 'Project overview not available';
    }

    // Load quick reference
    try {
      const quickRefPath = path.join(this.contextDir, 'summaries', 'ai-quick-reference.md');
      context.quickReference = await fs.readFile(quickRefPath, 'utf8');
    } catch (error) {
      context.quickReference = 'Quick reference not available';
    }

    // Load architecture guide
    try {
      const archPath = path.join(this.contextDir, 'summaries', 'architecture.md');
      context.architecture = await fs.readFile(archPath, 'utf8');
    } catch (error) {
      context.architecture = 'Architecture guide not available';
    }

    // Load development guidelines
    try {
      const guidelinesPath = path.join(this.contextDir, 'summaries', 'development-guidelines.md');
      context.guidelines = await fs.readFile(guidelinesPath, 'utf8');
    } catch (error) {
      context.guidelines = 'Development guidelines not available';
    }

    // Load key rules
    try {
      const rulesPath = path.join(this.contextDir, 'all-rules.json');
      const rulesContent = await fs.readFile(rulesPath, 'utf8');
      context.rules = JSON.parse(rulesContent);
    } catch (error) {
      context.rules = {};
    }

    // Load codebase map for key insights
    try {
      const mapPath = path.join(this.contextDir, 'codebase-map.json');
      const mapContent = await fs.readFile(mapPath, 'utf8');
      context.codebaseMap = JSON.parse(mapContent);
    } catch (error) {
      context.codebaseMap = null;
    }

    return context;
  }

  formatForClaude(context) {
    const timestamp = new Date().toISOString();
    const projectName = path.basename(this.projectPath);

    let content = `# ${projectName} - AI Context

*Generated automatically by DevAI Context Manager on ${timestamp}*

This file provides essential context about the project to help AI assistants understand the codebase structure, patterns, and conventions. This context is automatically maintained and updated as the project evolves.

---

## 🎯 Quick Context

### Project Type
${this.inferProjectType(context)}

### Key Technologies
${this.extractTechnologies(context)}

### Project Scale
${this.extractProjectScale(context)}

---

## 📋 Essential Rules

When working with this codebase, always follow these patterns and conventions:

### Architecture Patterns
${this.extractArchitecturalRules(context)}

### Naming Conventions
${this.extractNamingRules(context)}

### Code Organization
${this.extractOrganizationRules(context)}

---

## 🔍 Common Patterns

### Frequently Used Imports
${this.extractTopImports(context)}

### Common Functions & Components
${this.extractCommonElements(context)}

### File Structure Patterns
${this.extractFilePatterns(context)}

---

## ⚡ Development Guidelines

${this.extractGuidelines(context)}

---

## 🚫 Things to Avoid

${this.extractAntiPatterns(context)}

---

## 🧩 Project Structure

${this.extractProjectStructure(context)}

---

## 💡 AI Assistant Guidelines

When helping with this project:

1. **Always follow the established patterns** - Don't introduce new patterns without good reason
2. **Respect the naming conventions** - Use consistent naming as shown in the examples above
3. **Consider the project scale** - Solutions should match the complexity level of this project
4. **Check for existing utilities** - Before creating new functions, check if similar functionality exists
5. **Maintain consistency** - New code should feel like it belongs with the existing codebase

### Context Freshness
- Last updated: ${timestamp}
- To refresh this context: \`devai init\` or \`devai context update\`
- For specific file context: \`devai file <path>\`
- To search project: \`devai search <term>\`

---

*This context is maintained by [DevAI Context Manager](https://github.com/your-repo/devai)*
`;

    return content;
  }

  inferProjectType(context) {
    if (!context.codebaseMap) return 'Unknown project type';
    
    const technologies = context.codebaseMap.technologies || [];
    
    if (technologies.includes('React')) return '⚛️ React Application';
    if (technologies.includes('Vue.js')) return '🖖 Vue.js Application'; 
    if (technologies.includes('Angular')) return '🅰️ Angular Application';
    if (technologies.includes('Express.js')) return '🚀 Node.js API Server';
    if (technologies.includes('Python')) return '🐍 Python Application';
    if (technologies.includes('TypeScript')) return '📘 TypeScript Project';
    if (technologies.includes('JavaScript')) return '📄 JavaScript Project';
    
    return '🔧 Software Project';
  }

  extractTechnologies(context) {
    if (!context.codebaseMap) return '- Technologies not detected';
    
    const technologies = Array.from(context.codebaseMap.technologies || []);
    if (technologies.length === 0) return '- No specific technologies detected';
    
    return technologies.map(tech => `- ${tech}`).join('\n');
  }

  extractProjectScale(context) {
    if (!context.codebaseMap) return 'Unknown scale';
    
    const fileCount = context.codebaseMap.files?.length || 0;
    const lineCount = context.codebaseMap.metrics?.totalLines || 0;
    
    let scale = 'Small';
    if (fileCount > 50) scale = 'Medium';
    if (fileCount > 200) scale = 'Large';
    if (fileCount > 500) scale = 'Enterprise';
    
    return `${scale} project (${fileCount} files, ${lineCount} lines)`;
  }

  extractArchitecturalRules(context) {
    if (!context.rules?.architectural) {
      return '- No specific architectural patterns detected\n- Follow general best practices for code organization';
    }

    const archRules = context.rules.architectural;
    const rules = archRules
      .filter(rule => rule.description || rule.rule)
      .slice(0, 5)
      .map(rule => `- ${rule.description || rule.rule}`)
      .join('\n');

    return rules || '- Follow established project structure patterns';
  }

  extractNamingRules(context) {
    if (!context.rules?.conventions) {
      return '- Use consistent naming conventions\n- Follow language-specific best practices';
    }

    const conventions = context.rules.conventions;
    let rules = [];

    for (const convention of conventions) {
      if (convention.type === 'file_naming' && convention.conventions) {
        convention.conventions.forEach(conv => {
          rules.push(`- File names: Use ${conv.type} (${conv.usage} in project)`);
        });
      }
      if (convention.type === 'naming_conventions' && convention.patterns) {
        convention.patterns.forEach(pattern => {
          rules.push(`- Function names: ${pattern.type} pattern (${pattern.percentage}% usage)`);
        });
      }
    }

    return rules.length > 0 ? rules.join('\n') : '- Use consistent naming conventions throughout';
  }

  extractOrganizationRules(context) {
    if (!context.rules?.architectural) return '- Organize code in logical modules and directories';
    
    const orgRules = context.rules.architectural
      .filter(rule => 
        rule.type === 'directory_structure' || 
        rule.type === 'component_organization' ||
        rule.type === 'file_organization'
      )
      .map(rule => `- ${rule.description || rule.rule}`)
      .join('\n');

    return orgRules || '- Organize code in logical modules and directories';
  }

  extractTopImports(context) {
    if (!context.codebaseMap?.patterns?.imports) return '- No import patterns detected';
    
    const imports = Object.entries(context.codebaseMap.patterns.imports)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([module, count]) => `- \`${module}\` (used ${count} times)`)
      .join('\n');

    return imports || '- No common imports detected';
  }

  extractCommonElements(context) {
    if (!context.codebaseMap?.patterns) return '- No common patterns detected';
    
    const patterns = context.codebaseMap.patterns;
    let elements = [];

    // Top functions
    if (patterns.functions) {
      const topFunctions = Object.entries(patterns.functions)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([name, count]) => `- Function: \`${name}\` (${count} occurrences)`);
      elements.push(...topFunctions);
    }

    // Top components
    if (patterns.components) {
      const topComponents = Object.entries(patterns.components)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([name, count]) => `- Component: \`${name}\` (${count} occurrences)`);
      elements.push(...topComponents);
    }

    return elements.length > 0 ? elements.join('\n') : '- No common elements detected';
  }

  extractFilePatterns(context) {
    if (!context.codebaseMap?.directories) return '- No file patterns detected';
    
    const keyDirs = context.codebaseMap.directories
      .filter(dir => ['src', 'lib', 'components', 'utils', 'services', 'pages', 'api'].some(key => dir.includes(key)))
      .slice(0, 6)
      .map(dir => `- \`${dir}/\` - organized code directory`)
      .join('\n');

    return keyDirs || '- Standard directory structure';
  }

  extractGuidelines(context) {
    if (!context.guidelines || context.guidelines === 'Development guidelines not available') {
      return this.generateBasicGuidelines(context);
    }

    // Extract key points from guidelines
    const lines = context.guidelines.split('\n');
    const guidelines = [];
    let inSection = false;

    for (const line of lines) {
      if (line.startsWith('##')) {
        inSection = true;
        continue;
      }
      if (line.startsWith('-') && inSection) {
        guidelines.push(line);
        if (guidelines.length >= 8) break;
      }
    }

    return guidelines.length > 0 ? guidelines.join('\n') : this.generateBasicGuidelines(context);
  }

  generateBasicGuidelines(context) {
    const guidelines = [
      '- Write clean, readable code with clear intent',
      '- Use meaningful variable and function names',
      '- Keep functions focused and single-purpose',
      '- Add comments for complex logic'
    ];

    // Add language-specific guidelines
    if (context.codebaseMap?.technologies) {
      const techs = Array.from(context.codebaseMap.technologies);
      
      if (techs.includes('TypeScript')) {
        guidelines.push('- Use TypeScript types for better code safety');
      }
      if (techs.includes('React')) {
        guidelines.push('- Follow React component patterns and hooks best practices');
      }
      if (techs.includes('Python')) {
        guidelines.push('- Follow PEP 8 style guidelines for Python code');
      }
    }

    return guidelines.join('\n');
  }

  extractAntiPatterns(context) {
    const antiPatterns = [];

    if (context.rules?.security) {
      context.rules.security.forEach(rule => {
        if (rule.patterns) {
          rule.patterns.forEach(pattern => {
            antiPatterns.push(`- Security: ${pattern.pattern || pattern.description}`);
          });
        }
      });
    }

    if (context.rules?.performance) {
      context.rules.performance.forEach(rule => {
        if (rule.patterns) {
          rule.patterns.forEach(pattern => {
            antiPatterns.push(`- Performance: ${pattern.pattern || pattern.description}`);
          });
        }
      });
    }

    // Add generic anti-patterns if none found
    if (antiPatterns.length === 0) {
      antiPatterns.push(
        '- Don\'t ignore error handling',
        '- Avoid deeply nested code structures',
        '- Don\'t hardcode configuration values',
        '- Avoid duplicating logic across files'
      );
    }

    return antiPatterns.slice(0, 6).join('\n');
  }

  extractProjectStructure(context) {
    if (!context.codebaseMap?.directories) return 'Project structure not available';
    
    const dirs = context.codebaseMap.directories
      .filter(dir => !dir.includes('node_modules') && !dir.includes('.git'))
      .slice(0, 15)
      .sort()
      .map(dir => `├── ${dir}/`)
      .join('\n');

    return `\`\`\`\n${dirs}\n\`\`\``;
  }

  async updateClaudeFile() {
    return this.generateClaudeFile();
  }

  // Integration with main DevAI system
  static async setupAutoGeneration(devai) {
    const integration = new ClaudeIntegration(devai.outputDir, devai.projectPath);
    
    // Generate CLAUDE.md after each scan
    devai.on('scanComplete', async () => {
      try {
        await integration.generateClaudeFile();
      } catch (error) {
        console.warn('Warning: Could not update CLAUDE.md:', error.message);
      }
    });

    // Generate initial CLAUDE.md
    try {
      await integration.generateClaudeFile();
    } catch (error) {
      console.warn('Warning: Could not generate initial CLAUDE.md:', error.message);
    }

    return integration;
  }
}