import fs from 'fs/promises';
import path from 'path';

export class ContextManager {
  constructor(outputDir) {
    this.outputDir = outputDir;
  }

  async saveContext(codebaseMap, rules) {
    await this.ensureDirectoryExists(this.outputDir);

    // Save main codebase map
    await this.saveCodebaseMap(codebaseMap);
    
    // Save rules by category
    await this.saveRules(rules);
    
    // Generate AI-friendly summaries
    await this.generateAISummaries(codebaseMap, rules);
    
    // Create index file for easy reference
    await this.createIndex(codebaseMap, rules);
  }

  async saveCodebaseMap(codebaseMap) {
    const filePath = path.join(this.outputDir, 'codebase-map.json');
    
    // Data is already serializable from the Scanner
    const serializable = {
      ...codebaseMap,
      patterns: {
        imports: codebaseMap.patterns.imports || {},
        exports: codebaseMap.patterns.exports || {},
        functions: codebaseMap.patterns.functions || {},
        classes: codebaseMap.patterns.classes || {},
        components: codebaseMap.patterns.components || {}
      },
      metrics: {
        ...codebaseMap.metrics,
        languages: codebaseMap.metrics.languages || {}
      },
      technologies: codebaseMap.technologies || []
    };

    await fs.writeFile(filePath, JSON.stringify(serializable, null, 2));
  }

  async saveRules(rules) {
    // Save each rule category separately
    for (const [category, categoryRules] of Object.entries(rules)) {
      const filePath = path.join(this.outputDir, 'rules', `${category}.json`);
      await this.ensureDirectoryExists(path.dirname(filePath));
      await fs.writeFile(filePath, JSON.stringify(categoryRules, null, 2));
    }

    // Save combined rules file
    const allRulesPath = path.join(this.outputDir, 'all-rules.json');
    await fs.writeFile(allRulesPath, JSON.stringify(rules, null, 2));
  }

  async generateAISummaries(codebaseMap, rules) {
    const summariesDir = path.join(this.outputDir, 'summaries');
    await this.ensureDirectoryExists(summariesDir);

    // Project overview summary
    const projectOverview = this.generateProjectOverview(codebaseMap, rules);
    await fs.writeFile(
      path.join(summariesDir, 'project-overview.md'),
      projectOverview
    );

    // Technical stack summary
    const techStack = this.generateTechStackSummary(codebaseMap);
    await fs.writeFile(
      path.join(summariesDir, 'tech-stack.md'),
      techStack
    );

    // Architecture summary
    const architecture = this.generateArchitectureSummary(codebaseMap, rules);
    await fs.writeFile(
      path.join(summariesDir, 'architecture.md'),
      architecture
    );

    // Development guidelines
    const guidelines = this.generateDevelopmentGuidelines(rules);
    await fs.writeFile(
      path.join(summariesDir, 'development-guidelines.md'),
      guidelines
    );

    // Quick reference for AI
    const aiQuickRef = this.generateAIQuickReference(codebaseMap, rules);
    await fs.writeFile(
      path.join(summariesDir, 'ai-quick-reference.md'),
      aiQuickRef
    );
  }

  generateProjectOverview(codebaseMap, rules) {
    const techList = (codebaseMap.technologies || []).join(', ');
    const fileCount = codebaseMap.files.length;
    const lineCount = codebaseMap.metrics.totalLines;
    const languages = Object.entries(codebaseMap.metrics.languages || {})
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([lang, count]) => `${lang} (${count} files)`)
      .join(', ');

    return `# Project Overview

## Statistics
- **Total Files**: ${fileCount}
- **Total Lines**: ${lineCount}
- **Primary Languages**: ${languages}
- **Technologies**: ${techList}
- **Last Scanned**: ${codebaseMap.scanTime}

## Directory Structure
\`\`\`
${this.generateDirectoryTree(codebaseMap.directories)}
\`\`\`

## Key Insights
${this.generateKeyInsights(codebaseMap, rules)}

## Architecture Notes
${this.extractArchitecturalNotes(rules)}
`;
  }

  generateTechStackSummary(codebaseMap) {
    const dependencies = codebaseMap.dependencies.npm || {};
    const prodDeps = Object.keys(dependencies.dependencies || {});
    const devDeps = Object.keys(dependencies.devDependencies || {});
    const technologies = codebaseMap.technologies || [];

    return `# Technology Stack

## Core Technologies
${technologies.map(tech => `- ${tech}`).join('\n')}

## Production Dependencies
${prodDeps.length > 0 ? prodDeps.map(dep => `- ${dep}`).join('\n') : 'None detected'}

## Development Dependencies
${devDeps.length > 0 ? devDeps.slice(0, 10).map(dep => `- ${dep}`).join('\n') : 'None detected'}
${devDeps.length > 10 ? `\n... and ${devDeps.length - 10} more` : ''}

## Language Distribution
${Object.entries(codebaseMap.metrics.languages || {})
  .sort((a, b) => b[1] - a[1])
  .map(([lang, count]) => `- **${lang}**: ${count} files`)
  .join('\n')}
`;
  }

  generateArchitectureSummary(codebaseMap, rules) {
    const architecturalRules = rules.architectural || [];
    const patternRules = rules.patterns || [];

    return `# Architecture Summary

## Directory Organization
${architecturalRules
  .filter(rule => rule.type === 'directory_structure')
  .map(rule => `- ${rule.description}`)
  .join('\n')}

## Component Organization
${architecturalRules
  .filter(rule => rule.type === 'component_organization')
  .map(rule => `- ${rule.description}`)
  .join('\n')}

## Common Patterns
${patternRules
  .filter(rule => rule.type === 'import_patterns')
  .map(rule => 
    rule.patterns.map(p => `- **${p.module}**: ${p.usage} usage (${p.frequency} imports)`)
    .join('\n')
  )
  .join('\n')}

## File Organization Patterns
${architecturalRules
  .filter(rule => rule.type === 'file_organization')
  .map(rule => `- ${rule.rule}`)
  .join('\n')}
`;
  }

  generateDevelopmentGuidelines(rules) {
    const conventionRules = rules.conventions || [];
    const complexityRules = rules.complexity || [];
    const securityRules = rules.security || [];

    return `# Development Guidelines

## Naming Conventions
${conventionRules
  .filter(rule => rule.type === 'file_naming')
  .map(rule => 
    rule.conventions.map(c => `- **${c.type}**: ${c.usage} usage`)
    .join('\n')
  )
  .join('\n')}

## Code Complexity Guidelines
${complexityRules
  .filter(rule => rule.type === 'complexity_analysis')
  .map(rule => `
- **Low Complexity**: < ${rule.thresholds.low}
- **Medium Complexity**: ${rule.thresholds.low} - ${rule.thresholds.medium}
- **High Complexity**: > ${rule.thresholds.medium}
- **Current Average**: ${rule.metrics.average.toFixed(1)}
`)
  .join('\n')}

## Security Considerations
${securityRules.length > 0 ? 
  securityRules.map(rule => `- ${rule.description}`).join('\n') :
  '- No specific security patterns detected'
}

## Testing Guidelines
${rules.testing ? 
  rules.testing.map(rule => `- ${rule.description}`).join('\n') :
  '- Consider adding comprehensive test coverage'
}
`;
  }

  generateAIQuickReference(codebaseMap, rules) {
    const topImports = Object.entries(codebaseMap.patterns.imports || {})
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);

    const topFunctions = Object.entries(codebaseMap.patterns.functions || {})
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);

    return `# AI Quick Reference

## 🎯 Project Context
- **Type**: ${this.inferProjectType(codebaseMap)}
- **Primary Language**: ${this.getPrimaryLanguage(codebaseMap)}
- **Framework**: ${this.getPrimaryFramework(codebaseMap)}
- **Scale**: ${this.getProjectScale(codebaseMap)}

## 📚 Most Used Imports
${topImports.map(([module, count]) => `- \`${module}\` (${count} times)`).join('\n')}

## 🔧 Common Functions
${topFunctions.map(([func, count]) => `- \`${func}\` (${count} occurrences)`).join('\n')}

## 📁 Key Directories
${codebaseMap.directories
  .filter(dir => this.isKeyDirectory(dir))
  .map(dir => `- \`${dir}/\``)
  .join('\n')}

## ⚡ Quick Rules
${this.extractQuickRules(rules)}

## 🚫 Things to Avoid
${this.extractAntiPatterns(rules)}

## ✅ Best Practices
${this.extractBestPractices(rules)}

---
*Generated automatically by DevAI Context Manager*
`;
  }

  async createIndex(codebaseMap, rules) {
    const indexContent = {
      project: {
        name: path.basename(codebaseMap.projectPath),
        scanTime: codebaseMap.scanTime,
        scanDuration: codebaseMap.scanDuration,
        summary: {
          files: codebaseMap.files.length,
          directories: codebaseMap.directories.length,
          lines: codebaseMap.metrics.totalLines,
          technologies: codebaseMap.technologies || []
        }
      },
      files: {
        codebaseMap: 'codebase-map.json',
        allRules: 'all-rules.json',
        summaries: {
          overview: 'summaries/project-overview.md',
          techStack: 'summaries/tech-stack.md',
          architecture: 'summaries/architecture.md',
          guidelines: 'summaries/development-guidelines.md',
          aiQuickRef: 'summaries/ai-quick-reference.md'
        },
        rules: Object.keys(rules).reduce((acc, category) => {
          acc[category] = `rules/${category}.json`;
          return acc;
        }, {})
      },
      usage: {
        aiContext: 'Load summaries/ai-quick-reference.md for quick project context',
        fullAnalysis: 'Load codebase-map.json for complete project analysis',
        specificRules: 'Load individual rule files from rules/ directory',
        guidelines: 'Load summaries/development-guidelines.md for coding standards'
      }
    };

    await fs.writeFile(
      path.join(this.outputDir, 'index.json'),
      JSON.stringify(indexContent, null, 2)
    );
  }

  async updateContext(updatedMap, updatedRules, filePath) {
    // Update specific parts of the context based on changed file
    
    // Update the codebase map
    await this.saveCodebaseMap(updatedMap);
    
    // Update affected rules
    for (const [category, categoryRules] of Object.entries(updatedRules)) {
      const rulePath = path.join(this.outputDir, 'rules', `${category}.json`);
      await fs.writeFile(rulePath, JSON.stringify(categoryRules, null, 2));
    }
    
    // Update summaries if significant changes
    if (this.isSignificantChange(filePath)) {
      await this.generateAISummaries(updatedMap, updatedRules);
    }
  }

  async generateReport() {
    try {
      const indexPath = path.join(this.outputDir, 'index.json');
      const index = JSON.parse(await fs.readFile(indexPath, 'utf8'));
      
      const quickRefPath = path.join(this.outputDir, index.files.summaries.aiQuickRef);
      const quickRef = await fs.readFile(quickRefPath, 'utf8');
      
      return `# DevAI Context Report

## Project Status
- **Name**: ${index.project.name}
- **Files Tracked**: ${index.project.summary.files}
- **Lines of Code**: ${index.project.summary.lines}
- **Last Updated**: ${index.project.scanTime}

## Available Context Files
${Object.entries(index.files.summaries)
  .map(([key, file]) => `- **${key}**: ${file}`)
  .join('\n')}

## Quick Reference
${quickRef.split('# AI Quick Reference')[1] || 'Loading...'}
`;
    } catch (error) {
      return 'Context report not available. Run initial scan first.';
    }
  }

  // Helper methods
  async ensureDirectoryExists(dirPath) {
    try {
      await fs.access(dirPath);
    } catch {
      await fs.mkdir(dirPath, { recursive: true });
    }
  }

  generateDirectoryTree(directories) {
    return directories
      .slice(0, 15) // Limit for readability
      .map(dir => `├── ${dir}/`)
      .join('\n');
  }

  generateKeyInsights(codebaseMap, rules) {
    const insights = [];
    
    if ((codebaseMap.technologies || []).includes('React')) {
      insights.push('- React-based application');
    }
    if ((codebaseMap.technologies || []).includes('TypeScript')) {
      insights.push('- TypeScript for type safety');
    }
    if (rules.testing && rules.testing.length > 0) {
      insights.push('- Includes testing infrastructure');
    }
    
    return insights.join('\n') || '- No specific insights detected';
  }

  extractArchitecturalNotes(rules) {
    const architecturalRules = rules.architectural || [];
    return architecturalRules
      .map(rule => `- ${rule.description}`)
      .join('\n') || '- No specific architectural patterns detected';
  }

  inferProjectType(codebaseMap) {
    if ((codebaseMap.technologies || []).includes('React')) return 'React Application';
    if ((codebaseMap.technologies || []).includes('Vue.js')) return 'Vue.js Application';
    if ((codebaseMap.technologies || []).includes('Express.js')) return 'Node.js API';
    if ((codebaseMap.technologies || []).includes('Python')) return 'Python Application';
    return 'General Software Project';
  }

  getPrimaryLanguage(codebaseMap) {
    const languages = codebaseMap.metrics.languages || {};
    return Object.entries(languages)
      .sort((a, b) => b[1] - a[1])[0]?.[0] || 'Unknown';
  }

  getPrimaryFramework(codebaseMap) {
    const techs = codebaseMap.technologies || [];
    const frameworks = ['React', 'Vue.js', 'Angular', 'Express.js', 'Django', 'Flask'];
    return techs.find(tech => frameworks.includes(tech)) || 'None detected';
  }

  getProjectScale(codebaseMap) {
    const files = codebaseMap.files.length;
    if (files < 10) return 'Small';
    if (files < 50) return 'Medium';
    if (files < 200) return 'Large';
    return 'Enterprise';
  }

  isKeyDirectory(dir) {
    const keyDirs = ['src', 'lib', 'components', 'utils', 'services', 'pages', 'api'];
    return keyDirs.some(key => dir.includes(key));
  }

  extractQuickRules(rules) {
    const quickRules = [];
    
    Object.values(rules).forEach(categoryRules => {
      if (Array.isArray(categoryRules)) {
        categoryRules.forEach(rule => {
          if (rule.rule && rule.rule.length < 100) {
            quickRules.push(`- ${rule.rule}`);
          }
        });
      }
    });
    
    return quickRules.slice(0, 5).join('\n') || '- No specific rules identified';
  }

  extractAntiPatterns(rules) {
    const antiPatterns = [];
    
    if (rules.security) {
      rules.security.forEach(rule => {
        if (rule.type === 'security_patterns') {
          antiPatterns.push(`- Avoid: ${rule.patterns[0]?.pattern || 'security vulnerabilities'}`);
        }
      });
    }
    
    if (rules.performance) {
      rules.performance.forEach(rule => {
        if (rule.type === 'performance_antipatterns') {
          antiPatterns.push(`- Avoid: ${rule.patterns[0]?.pattern || 'performance issues'}`);
        }
      });
    }
    
    return antiPatterns.slice(0, 3).join('\n') || '- No specific anti-patterns detected';
  }

  extractBestPractices(rules) {
    const practices = [];
    
    if (rules.conventions) {
      rules.conventions.forEach(rule => {
        if (rule.type === 'file_naming') {
          practices.push(`- Use consistent file naming (${rule.conventions[0]?.type || 'detected pattern'})`);
        }
      });
    }
    
    if (rules.testing) {
      practices.push('- Maintain test coverage');
    }
    
    return practices.slice(0, 3).join('\n') || '- Follow established project patterns';
  }

  isSignificantChange(filePath) {
    // Consider changes significant if they affect key files
    const significantPatterns = [
      'package.json',
      'tsconfig.json',
      'webpack.config',
      'config/',
      'src/index',
      'src/main'
    ];
    
    return significantPatterns.some(pattern => filePath.includes(pattern));
  }
}