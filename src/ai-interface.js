import fs from 'fs/promises';
import path from 'path';

export class AIInterface {
  constructor(contextDir) {
    this.contextDir = contextDir;
    this.cache = new Map();
    this.lastUpdate = null;
  }

  async getProjectContext(options = {}) {
    const {
      includeRules = true,
      includeMetrics = true,
      includePatterns = true,
      ruleCategories = [],
      maxFiles = 100
    } = options;

    try {
      const context = {
        timestamp: new Date().toISOString(),
        project: await this.getProjectSummary(),
        architecture: await this.getArchitecturalGuidance()
      };

      if (includeRules) {
        context.rules = await this.getRelevantRules(ruleCategories);
      }

      if (includeMetrics) {
        context.metrics = await this.getCodeMetrics();
      }

      if (includePatterns) {
        context.patterns = await this.getCommonPatterns();
      }

      context.recommendations = this.generateRecommendations(context);
      
      return context;
    } catch (error) {
      console.error('Error getting project context:', error);
      return this.getFallbackContext();
    }
  }

  async getProjectSummary() {
    const indexPath = path.join(this.contextDir, 'index.json');
    const overviewPath = path.join(this.contextDir, 'summaries', 'project-overview.md');
    
    try {
      const [index, overview] = await Promise.all([
        fs.readFile(indexPath, 'utf8').then(JSON.parse),
        fs.readFile(overviewPath, 'utf8')
      ]);

      return {
        name: index.project.name,
        type: this.inferProjectType(overview),
        scale: this.inferProjectScale(index.project.summary),
        technologies: index.project.summary.technologies,
        stats: index.project.summary,
        lastScanned: index.project.scanTime,
        overview: this.extractKeyInsights(overview)
      };
    } catch (error) {
      return { error: 'Project summary not available' };
    }
  }

  async getArchitecturalGuidance() {
    const archPath = path.join(this.contextDir, 'summaries', 'architecture.md');
    
    try {
      const archContent = await fs.readFile(archPath, 'utf8');
      return {
        structure: this.extractDirectoryGuidance(archContent),
        patterns: this.extractPatternGuidance(archContent),
        components: this.extractComponentGuidance(archContent)
      };
    } catch (error) {
      return { error: 'Architectural guidance not available' };
    }
  }

  async getRelevantRules(categories = []) {
    const rulesDir = path.join(this.contextDir, 'rules');
    
    try {
      const ruleFiles = await fs.readdir(rulesDir);
      const relevantFiles = categories.length > 0 
        ? ruleFiles.filter(file => categories.some(cat => file.includes(cat)))
        : ruleFiles;

      const rules = {};
      
      for (const file of relevantFiles) {
        const category = path.basename(file, '.json');
        const rulePath = path.join(rulesDir, file);
        const ruleContent = await fs.readFile(rulePath, 'utf8');
        rules[category] = JSON.parse(ruleContent);
      }

      return this.processRulesForAI(rules);
    } catch (error) {
      return { error: 'Rules not available' };
    }
  }

  async getCodeMetrics() {
    const mapPath = path.join(this.contextDir, 'codebase-map.json');
    
    try {
      const codebaseMap = JSON.parse(await fs.readFile(mapPath, 'utf8'));
      
      return {
        files: {
          total: codebaseMap.metrics.totalFiles,
          byLanguage: codebaseMap.metrics.languages
        },
        complexity: this.calculateComplexityInsights(codebaseMap.files),
        dependencies: this.summarizeDependencies(codebaseMap.dependencies),
        hotspots: this.identifyHotspots(codebaseMap.files)
      };
    } catch (error) {
      return { error: 'Code metrics not available' };
    }
  }

  async getCommonPatterns() {
    const mapPath = path.join(this.contextDir, 'codebase-map.json');
    
    try {
      const codebaseMap = JSON.parse(await fs.readFile(mapPath, 'utf8'));
      
      return {
        imports: this.getTopPatterns(codebaseMap.patterns.imports, 10),
        exports: this.getTopPatterns(codebaseMap.patterns.exports, 10),
        functions: this.getTopPatterns(codebaseMap.patterns.functions, 15),
        components: this.getTopPatterns(codebaseMap.patterns.components, 10)
      };
    } catch (error) {
      return { error: 'Patterns not available' };
    }
  }

  async getFileContext(filePath) {
    const mapPath = path.join(this.contextDir, 'codebase-map.json');
    
    try {
      const codebaseMap = JSON.parse(await fs.readFile(mapPath, 'utf8'));
      const file = codebaseMap.files.find(f => f.path === filePath || f.path.endsWith(filePath));
      
      if (!file) {
        return { error: `File ${filePath} not found in context` };
      }

      const relatedFiles = this.findRelatedFiles(file, codebaseMap.files);
      const usage = this.analyzeFileUsage(file, codebaseMap);
      
      return {
        file: {
          path: file.path,
          language: file.language,
          size: file.lines,
          complexity: file.complexity,
          lastModified: file.lastModified
        },
        structure: {
          imports: file.imports,
          exports: file.exports,
          functions: file.functions,
          classes: file.classes,
          components: file.components
        },
        relationships: {
          dependencies: file.dependencies,
          relatedFiles: relatedFiles.slice(0, 10),
          usage: usage
        },
        recommendations: this.generateFileRecommendations(file, codebaseMap)
      };
    } catch (error) {
      return { error: 'File context not available' };
    }
  }

  async getQuickReference() {
    const quickRefPath = path.join(this.contextDir, 'summaries', 'ai-quick-reference.md');
    
    try {
      const content = await fs.readFile(quickRefPath, 'utf8');
      return this.parseQuickReference(content);
    } catch (error) {
      return { error: 'Quick reference not available' };
    }
  }

  async searchContext(query, options = {}) {
    const {
      type = 'all', // 'files', 'functions', 'components', 'rules', 'all'
      limit = 20
    } = options;

    const mapPath = path.join(this.contextDir, 'codebase-map.json');
    
    try {
      const codebaseMap = JSON.parse(await fs.readFile(mapPath, 'utf8'));
      const results = [];

      const lowerQuery = query.toLowerCase();

      if (type === 'all' || type === 'files') {
        const fileMatches = codebaseMap.files
          .filter(f => f.path.toLowerCase().includes(lowerQuery))
          .map(f => ({ type: 'file', item: f, relevance: this.calculateRelevance(f.path, query) }));
        results.push(...fileMatches);
      }

      if (type === 'all' || type === 'functions') {
        codebaseMap.files.forEach(file => {
          file.functions.forEach(func => {
            if (func.name.toLowerCase().includes(lowerQuery)) {
              results.push({
                type: 'function',
                item: { ...func, file: file.path },
                relevance: this.calculateRelevance(func.name, query)
              });
            }
          });
        });
      }

      if (type === 'all' || type === 'components') {
        codebaseMap.files.forEach(file => {
          file.components.forEach(comp => {
            if (comp.name.toLowerCase().includes(lowerQuery)) {
              results.push({
                type: 'component',
                item: { ...comp, file: file.path },
                relevance: this.calculateRelevance(comp.name, query)
              });
            }
          });
        });
      }

      return results
        .sort((a, b) => b.relevance - a.relevance)
        .slice(0, limit);
    } catch (error) {
      return { error: 'Search not available' };
    }
  }

  // AI-specific helper methods
  generateRecommendations(context) {
    const recommendations = [];

    // Based on project type
    if (context.project.type === 'React Application') {
      recommendations.push({
        type: 'framework',
        title: 'React Best Practices',
        description: 'Follow React patterns for component organization and state management'
      });
    }

    // Based on complexity
    if (context.metrics && context.metrics.complexity) {
      const avgComplexity = context.metrics.complexity.average;
      if (avgComplexity > 15) {
        recommendations.push({
          type: 'complexity',
          title: 'Reduce Code Complexity',
          description: 'Consider breaking down complex functions and modules'
        });
      }
    }

    // Based on patterns
    if (context.patterns && context.patterns.imports) {
      const hasLodash = context.patterns.imports.some(p => p.module === 'lodash');
      if (hasLodash) {
        recommendations.push({
          type: 'performance',
          title: 'Optimize Lodash Usage',
          description: 'Consider tree-shaking or selective imports for better bundle size'
        });
      }
    }

    return recommendations;
  }

  generateFileRecommendations(file, codebaseMap) {
    const recommendations = [];

    // Complexity recommendations
    if (file.complexity > 20) {
      recommendations.push({
        type: 'refactor',
        priority: 'high',
        message: 'High complexity detected - consider breaking into smaller functions'
      });
    }

    // Size recommendations
    if (file.lines > 300) {
      recommendations.push({
        type: 'organization',
        priority: 'medium',
        message: 'Large file detected - consider splitting into modules'
      });
    }

    // Import recommendations
    if (file.imports.length > 10) {
      recommendations.push({
        type: 'dependencies',
        priority: 'low',
        message: 'Many imports detected - verify all are necessary'
      });
    }

    return recommendations;
  }

  processRulesForAI(rules) {
    const processed = {};

    for (const [category, categoryRules] of Object.entries(rules)) {
      processed[category] = {
        summary: this.summarizeRules(categoryRules),
        keyRules: categoryRules.slice(0, 5), // Top 5 most important
        total: categoryRules.length
      };
    }

    return processed;
  }

  // Utility methods
  inferProjectType(overview) {
    if (overview.includes('React')) return 'React Application';
    if (overview.includes('Vue')) return 'Vue.js Application';
    if (overview.includes('Angular')) return 'Angular Application';
    if (overview.includes('Express')) return 'Node.js API';
    if (overview.includes('Python')) return 'Python Application';
    return 'General Application';
  }

  inferProjectScale(stats) {
    if (stats.files < 10) return 'Small';
    if (stats.files < 50) return 'Medium';
    if (stats.files < 200) return 'Large';
    return 'Enterprise';
  }

  extractKeyInsights(overview) {
    const insights = [];
    const lines = overview.split('\n');
    
    let inInsights = false;
    for (const line of lines) {
      if (line.includes('## Key Insights')) {
        inInsights = true;
        continue;
      }
      if (inInsights && line.startsWith('##')) break;
      if (inInsights && line.startsWith('-')) {
        insights.push(line.substring(2).trim());
      }
    }
    
    return insights;
  }

  extractDirectoryGuidance(archContent) {
    const guidance = [];
    const sections = archContent.split('##');
    
    const orgSection = sections.find(s => s.includes('Directory Organization'));
    if (orgSection) {
      const lines = orgSection.split('\n');
      for (const line of lines) {
        if (line.startsWith('-')) {
          guidance.push(line.substring(2).trim());
        }
      }
    }
    
    return guidance;
  }

  extractPatternGuidance(archContent) {
    const patterns = [];
    const sections = archContent.split('##');
    
    const patternSection = sections.find(s => s.includes('Common Patterns'));
    if (patternSection) {
      const lines = patternSection.split('\n');
      for (const line of lines) {
        if (line.startsWith('-')) {
          patterns.push(line.substring(2).trim());
        }
      }
    }
    
    return patterns;
  }

  extractComponentGuidance(archContent) {
    const guidance = [];
    const sections = archContent.split('##');
    
    const compSection = sections.find(s => s.includes('Component Organization'));
    if (compSection) {
      const lines = compSection.split('\n');
      for (const line of lines) {
        if (line.startsWith('-')) {
          guidance.push(line.substring(2).trim());
        }
      }
    }
    
    return guidance;
  }

  calculateComplexityInsights(files) {
    const complexities = files.map(f => f.complexity).filter(c => c > 0);
    
    if (complexities.length === 0) return { average: 0, distribution: [] };
    
    const average = complexities.reduce((a, b) => a + b, 0) / complexities.length;
    const sortedFiles = files
      .filter(f => f.complexity > 0)
      .sort((a, b) => b.complexity - a.complexity);

    return {
      average: Math.round(average * 10) / 10,
      highest: sortedFiles.slice(0, 5).map(f => ({
        file: f.path,
        complexity: f.complexity
      })),
      distribution: {
        low: complexities.filter(c => c <= 10).length,
        medium: complexities.filter(c => c > 10 && c <= 20).length,
        high: complexities.filter(c => c > 20).length
      }
    };
  }

  summarizeDependencies(dependencies) {
    const summary = { production: [], development: [], total: 0 };
    
    if (dependencies.npm) {
      summary.production = Object.keys(dependencies.npm.dependencies || {});
      summary.development = Object.keys(dependencies.npm.devDependencies || {});
      summary.total = summary.production.length + summary.development.length;
    }
    
    return summary;
  }

  identifyHotspots(files) {
    // Files that are frequently imported or have high complexity
    const importCounts = new Map();
    
    files.forEach(file => {
      file.dependencies.forEach(dep => {
        if (dep.startsWith('./') || dep.startsWith('../')) {
          importCounts.set(dep, (importCounts.get(dep) || 0) + 1);
        }
      });
    });

    const hotspots = Array.from(importCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([file, count]) => ({ file, usage: count }));

    return hotspots;
  }

  getTopPatterns(patterns, limit) {
    return Object.entries(patterns)
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([name, count]) => ({ name, usage: count }));
  }

  findRelatedFiles(file, allFiles) {
    const related = [];
    
    // Files that import this file
    const importers = allFiles.filter(f => 
      f.dependencies.some(dep => dep.includes(file.path.replace(/\.[^.]*$/, '')))
    );
    
    // Files this file imports
    const imported = allFiles.filter(f => 
      file.dependencies.some(dep => f.path.includes(dep.replace('./', '')))
    );
    
    // Files in the same directory
    const sameDir = allFiles.filter(f => 
      f.path !== file.path && 
      path.dirname(f.path) === path.dirname(file.path)
    );

    related.push(
      ...importers.map(f => ({ file: f.path, relation: 'imported-by' })),
      ...imported.map(f => ({ file: f.path, relation: 'imports' })),
      ...sameDir.map(f => ({ file: f.path, relation: 'same-directory' }))
    );

    return related;
  }

  analyzeFileUsage(file, codebaseMap) {
    const usage = {
      importedBy: 0,
      exports: file.exports.length,
      functions: file.functions.length,
      classes: file.classes.length,
      components: file.components.length
    };

    // Count how many files import this one
    codebaseMap.files.forEach(f => {
      if (f.dependencies.some(dep => dep.includes(file.path.replace(/\.[^.]*$/, '')))) {
        usage.importedBy++;
      }
    });

    return usage;
  }

  parseQuickReference(content) {
    const sections = {};
    const lines = content.split('\n');
    
    let currentSection = null;
    let currentItems = [];

    for (const line of lines) {
      if (line.startsWith('## ')) {
        if (currentSection) {
          sections[currentSection] = currentItems;
        }
        currentSection = line.substring(3).trim();
        currentItems = [];
      } else if (line.startsWith('- ') && currentSection) {
        currentItems.push(line.substring(2).trim());
      }
    }

    if (currentSection) {
      sections[currentSection] = currentItems;
    }

    return sections;
  }

  calculateRelevance(text, query) {
    const lowerText = text.toLowerCase();
    const lowerQuery = query.toLowerCase();
    
    if (lowerText === lowerQuery) return 100;
    if (lowerText.startsWith(lowerQuery)) return 80;
    if (lowerText.includes(lowerQuery)) return 60;
    
    // Fuzzy matching score
    const distance = this.levenshteinDistance(lowerText, lowerQuery);
    const maxLength = Math.max(lowerText.length, lowerQuery.length);
    return Math.max(0, (maxLength - distance) / maxLength * 40);
  }

  levenshteinDistance(str1, str2) {
    const matrix = [];

    for (let i = 0; i <= str2.length; i++) {
      matrix[i] = [i];
    }

    for (let j = 0; j <= str1.length; j++) {
      matrix[0][j] = j;
    }

    for (let i = 1; i <= str2.length; i++) {
      for (let j = 1; j <= str1.length; j++) {
        if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1,
            matrix[i][j - 1] + 1,
            matrix[i - 1][j] + 1
          );
        }
      }
    }

    return matrix[str2.length][str1.length];
  }

  summarizeRules(rules) {
    if (!Array.isArray(rules)) return 'No rules available';
    
    const types = [...new Set(rules.map(r => r.type))];
    const total = rules.length;
    
    return `${total} rules covering: ${types.join(', ')}`;
  }

  getFallbackContext() {
    return {
      timestamp: new Date().toISOString(),
      error: 'Context not available - run initial scan first',
      recommendations: [
        {
          type: 'setup',
          title: 'Initialize Context',
          description: 'Run "node src/index.js init" to generate project context'
        }
      ]
    };
  }

  // Cache management
  async updateCache(key, data) {
    this.cache.set(key, {
      data,
      timestamp: Date.now()
    });
  }

  getCached(key, maxAge = 300000) { // 5 minutes default
    const cached = this.cache.get(key);
    if (!cached) return null;
    
    if (Date.now() - cached.timestamp > maxAge) {
      this.cache.delete(key);
      return null;
    }
    
    return cached.data;
  }

  clearCache() {
    this.cache.clear();
  }
}