import path from 'path';

export class RuleGenerator {
  constructor() {
    this.ruleTypes = [
      'architectural',
      'patterns',
      'dependencies',
      'conventions',
      'complexity',
      'security',
      'performance',
      'testing'
    ];
  }

  async generateRules(codebaseMap) {
    const rules = {};
    
    for (const ruleType of this.ruleTypes) {
      rules[ruleType] = await this.generateRuleType(ruleType, codebaseMap);
    }

    return rules;
  }

  async generateRuleType(ruleType, codebaseMap) {
    switch (ruleType) {
      case 'architectural':
        return this.generateArchitecturalRules(codebaseMap);
      case 'patterns':
        return this.generatePatternRules(codebaseMap);
      case 'dependencies':
        return this.generateDependencyRules(codebaseMap);
      case 'conventions':
        return this.generateConventionRules(codebaseMap);
      case 'complexity':
        return this.generateComplexityRules(codebaseMap);
      case 'security':
        return this.generateSecurityRules(codebaseMap);
      case 'performance':
        return this.generatePerformanceRules(codebaseMap);
      case 'testing':
        return this.generateTestingRules(codebaseMap);
      default:
        return [];
    }
  }

  generateArchitecturalRules(codebaseMap) {
    const rules = [];
    
    // Analyze directory structure
    const directories = codebaseMap.directories || [];
    const hasSourceDir = directories.some(d => d.includes('src'));
    const hasLibDir = directories.some(d => d.includes('lib'));
    const hasComponentsDir = directories.some(d => d.includes('components'));
    const hasUtilsDir = directories.some(d => d.includes('utils') || d.includes('helpers'));
    
    if (hasSourceDir) {
      rules.push({
        type: 'directory_structure',
        rule: 'Source code should be organized in the src/ directory',
        pattern: 'src/**/*',
        description: 'Main application code is located in src/ directory'
      });
    }

    if (hasComponentsDir) {
      rules.push({
        type: 'component_organization',
        rule: 'UI components should be organized in components/ directory',
        pattern: '**/components/**/*',
        description: 'Reusable UI components are structured in components directory'
      });
    }

    if (hasUtilsDir) {
      rules.push({
        type: 'utility_organization',
        rule: 'Utility functions should be organized in utils/ or helpers/ directory',
        pattern: '**/utils/**/* || **/helpers/**/*',
        description: 'Shared utility functions and helpers are organized separately'
      });
    }

    // Analyze file organization patterns
    const filesByDir = this.groupFilesByDirectory(codebaseMap.files || []);
    
    for (const [dir, files] of Object.entries(filesByDir)) {
      if (files.length > 1) {
        const commonPatterns = this.findCommonPatterns(files);
        if (commonPatterns.length > 0) {
          rules.push({
            type: 'file_organization',
            rule: `Files in ${dir} follow consistent patterns: ${commonPatterns.join(', ')}`,
            pattern: `${dir}/**/*`,
            description: `Directory ${dir} has consistent file organization`
          });
        }
      }
    }

    return rules;
  }

  generatePatternRules(codebaseMap) {
    const rules = [];
    
    // Analyze import patterns
    const importPatterns = Object.entries(codebaseMap.patterns.imports || {})
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);

    if (importPatterns.length > 0) {
      rules.push({
        type: 'import_patterns',
        rule: 'Common import patterns detected',
        patterns: importPatterns.map(([module, count]) => ({
          module,
          frequency: count,
          usage: count > 5 ? 'high' : count > 2 ? 'medium' : 'low'
        })),
        description: 'Frequently used modules and libraries'
      });
    }

    // Analyze naming conventions
    const functions = Object.keys(codebaseMap.patterns.functions || {});
    const namingPatterns = this.analyzeNamingPatterns(functions);
    
    if (namingPatterns.length > 0) {
      rules.push({
        type: 'naming_conventions',
        rule: 'Function naming patterns',
        patterns: namingPatterns,
        description: 'Consistent naming conventions used in the codebase'
      });
    }

    // Analyze component patterns (for React/Vue projects)
    const components = Object.keys(codebaseMap.patterns.components || {});
    if (components.length > 0) {
      const componentPatterns = this.analyzeComponentPatterns(components, codebaseMap.files);
      rules.push({
        type: 'component_patterns',
        rule: 'Component structure patterns',
        patterns: componentPatterns,
        description: 'Common patterns in component organization and naming'
      });
    }

    return rules;
  }

  generateDependencyRules(codebaseMap) {
    const rules = [];
    
    if (codebaseMap.dependencies.npm) {
      const { dependencies, devDependencies } = codebaseMap.dependencies.npm;
      
      // Production dependencies
      if (Object.keys(dependencies).length > 0) {
        rules.push({
          type: 'production_dependencies',
          rule: 'Production dependencies should be used appropriately',
          dependencies: Object.keys(dependencies),
          description: 'Core libraries and frameworks used in production'
        });
      }

      // Development dependencies
      if (Object.keys(devDependencies).length > 0) {
        rules.push({
          type: 'development_dependencies',
          rule: 'Development dependencies for build and testing',
          dependencies: Object.keys(devDependencies),
          description: 'Tools used for development, testing, and building'
        });
      }

      // Detect framework-specific rules
      if (dependencies.react || devDependencies.react) {
        rules.push({
          type: 'react_ecosystem',
          rule: 'React ecosystem dependencies detected',
          framework: 'React',
          relatedPackages: Object.keys({...dependencies, ...devDependencies})
            .filter(pkg => pkg.includes('react') || pkg.includes('jsx')),
          description: 'React-based application with related ecosystem packages'
        });
      }

      if (dependencies.vue || devDependencies.vue) {
        rules.push({
          type: 'vue_ecosystem',
          rule: 'Vue.js ecosystem dependencies detected',
          framework: 'Vue.js',
          relatedPackages: Object.keys({...dependencies, ...devDependencies})
            .filter(pkg => pkg.includes('vue')),
          description: 'Vue.js-based application with related ecosystem packages'
        });
      }
    }

    // Analyze internal dependencies
    const internalDeps = this.analyzeInternalDependencies(codebaseMap.files);
    if (internalDeps.length > 0) {
      rules.push({
        type: 'internal_dependencies',
        rule: 'Internal module dependency patterns',
        dependencies: internalDeps,
        description: 'How modules depend on each other within the codebase'
      });
    }

    return rules;
  }

  generateConventionRules(codebaseMap) {
    const rules = [];
    
    // File naming conventions
    const fileNames = codebaseMap.files.map(f => path.basename(f.path));
    const namingConventions = this.analyzeFileNamingConventions(fileNames);
    
    rules.push({
      type: 'file_naming',
      rule: 'File naming conventions',
      conventions: namingConventions,
      description: 'Consistent file naming patterns used in the project'
    });

    // Code style conventions
    const codeStyleRules = this.analyzeCodeStyle(codebaseMap.files);
    if (codeStyleRules.length > 0) {
      rules.push({
        type: 'code_style',
        rule: 'Code style conventions',
        conventions: codeStyleRules,
        description: 'Consistent code formatting and style patterns'
      });
    }

    // Directory naming conventions
    const directoryConventions = this.analyzeDirectoryConventions(codebaseMap.directories);
    if (directoryConventions.length > 0) {
      rules.push({
        type: 'directory_naming',
        rule: 'Directory naming conventions',
        conventions: directoryConventions,
        description: 'Consistent directory naming and organization patterns'
      });
    }

    // UI/Design consistency patterns
    const uiPatterns = this.analyzeUIConsistency(codebaseMap.files);
    if (uiPatterns.length > 0) {
      rules.push({
        type: 'ui_consistency',
        rule: 'UI and design consistency patterns',
        patterns: uiPatterns,
        description: 'Design system usage, color schemes, spacing, and component patterns'
      });
    }

    return rules;
  }

  generateComplexityRules(codebaseMap) {
    const rules = [];
    
    // Analyze file complexity
    const complexityMetrics = this.analyzeComplexity(codebaseMap.files);
    
    rules.push({
      type: 'complexity_analysis',
      rule: 'Code complexity guidelines',
      metrics: complexityMetrics,
      thresholds: {
        low: 10,
        medium: 20,
        high: 30
      },
      description: 'Code complexity analysis and recommended thresholds'
    });

    // File size analysis
    const fileSizeMetrics = this.analyzeFileSizes(codebaseMap.files);
    rules.push({
      type: 'file_size_guidelines',
      rule: 'File size recommendations',
      metrics: fileSizeMetrics,
      description: 'Guidelines for maintaining appropriate file sizes'
    });

    return rules;
  }

  generateSecurityRules(codebaseMap) {
    const rules = [];
    
    // Check for security-related patterns
    const securityPatterns = this.detectSecurityPatterns(codebaseMap.files);
    
    if (securityPatterns.length > 0) {
      rules.push({
        type: 'security_patterns',
        rule: 'Security considerations detected',
        patterns: securityPatterns,
        description: 'Security-related code patterns that require attention'
      });
    }

    // Check for sensitive file patterns
    const sensitiveFiles = this.detectSensitiveFiles(codebaseMap.files);
    if (sensitiveFiles.length > 0) {
      rules.push({
        type: 'sensitive_files',
        rule: 'Sensitive files detected',
        files: sensitiveFiles,
        description: 'Files that may contain sensitive information'
      });
    }

    return rules;
  }

  generatePerformanceRules(codebaseMap) {
    const rules = [];
    
    // Analyze bundle size implications
    const bundleAnalysis = this.analyzeBundleImplications(codebaseMap);
    if (bundleAnalysis.suggestions.length > 0) {
      rules.push({
        type: 'performance_optimization',
        rule: 'Performance optimization opportunities',
        analysis: bundleAnalysis,
        description: 'Potential performance improvements identified'
      });
    }

    // Check for performance anti-patterns
    const antiPatterns = this.detectPerformanceAntiPatterns(codebaseMap.files);
    if (antiPatterns.length > 0) {
      rules.push({
        type: 'performance_antipatterns',
        rule: 'Performance anti-patterns detected',
        patterns: antiPatterns,
        description: 'Code patterns that may impact performance'
      });
    }

    return rules;
  }

  generateTestingRules(codebaseMap) {
    const rules = [];
    
    // Detect test files and patterns
    const testFiles = codebaseMap.files.filter(f => 
      f.path.includes('test') || 
      f.path.includes('spec') || 
      f.path.includes('__tests__')
    );

    if (testFiles.length > 0) {
      rules.push({
        type: 'testing_structure',
        rule: 'Testing file organization',
        testFiles: testFiles.map(f => f.path),
        coverage: (testFiles.length / codebaseMap.files.length) * 100,
        description: 'Test file organization and coverage patterns'
      });

      // Analyze testing frameworks
      const testingFrameworks = this.detectTestingFrameworks(testFiles);
      if (testingFrameworks.length > 0) {
        rules.push({
          type: 'testing_frameworks',
          rule: 'Testing frameworks in use',
          frameworks: testingFrameworks,
          description: 'Testing tools and frameworks used in the project'
        });
      }
    } else {
      rules.push({
        type: 'testing_missing',
        rule: 'No test files detected',
        recommendation: 'Consider adding tests for better code quality',
        description: 'Testing infrastructure appears to be missing'
      });
    }

    return rules;
  }

  // Helper methods
  groupFilesByDirectory(files) {
    const grouped = {};
    for (const file of files) {
      const dir = path.dirname(file.path);
      if (!grouped[dir]) grouped[dir] = [];
      grouped[dir].push(file);
    }
    return grouped;
  }

  findCommonPatterns(files) {
    const patterns = [];
    
    // Check file extension patterns
    const extensions = [...new Set(files.map(f => f.extension))];
    if (extensions.length <= 2) {
      patterns.push(`consistent file types: ${extensions.join(', ')}`);
    }

    // Check naming patterns
    const names = files.map(f => path.basename(f.path, f.extension));
    const hasIndexFiles = names.some(n => n === 'index');
    if (hasIndexFiles) {
      patterns.push('uses index files for directory exports');
    }

    return patterns;
  }

  analyzeNamingPatterns(names) {
    const patterns = [];
    
    const camelCaseCount = names.filter(n => /^[a-z][a-zA-Z0-9]*$/.test(n)).length;
    const kebabCaseCount = names.filter(n => /^[a-z][a-z0-9-]*$/.test(n)).length;
    const snakeCaseCount = names.filter(n => /^[a-z][a-z0-9_]*$/.test(n)).length;
    
    const total = names.length;
    
    if (camelCaseCount / total > 0.7) {
      patterns.push({ type: 'camelCase', usage: 'primary', percentage: (camelCaseCount / total * 100).toFixed(1) });
    }
    if (kebabCaseCount / total > 0.7) {
      patterns.push({ type: 'kebab-case', usage: 'primary', percentage: (kebabCaseCount / total * 100).toFixed(1) });
    }
    if (snakeCaseCount / total > 0.7) {
      patterns.push({ type: 'snake_case', usage: 'primary', percentage: (snakeCaseCount / total * 100).toFixed(1) });
    }

    return patterns;
  }

  analyzeComponentPatterns(components, files) {
    const patterns = [];
    
    // Check if components follow PascalCase
    const pascalCaseComponents = components.filter(c => /^[A-Z][a-zA-Z0-9]*$/.test(c));
    if (pascalCaseComponents.length / components.length > 0.8) {
      patterns.push({
        type: 'naming',
        pattern: 'PascalCase component names',
        adherence: (pascalCaseComponents.length / components.length * 100).toFixed(1) + '%'
      });
    }

    // Check component file organization
    const componentFiles = files.filter(f => 
      f.components.length > 0 || 
      f.path.includes('component') || 
      /^[A-Z]/.test(path.basename(f.path))
    );

    if (componentFiles.length > 0) {
      const hasComponentDir = componentFiles.some(f => f.path.includes('components'));
      if (hasComponentDir) {
        patterns.push({
          type: 'organization',
          pattern: 'Components organized in dedicated directory',
          location: 'components/'
        });
      }
    }

    return patterns;
  }

  analyzeInternalDependencies(files) {
    const dependencies = [];
    
    for (const file of files) {
      for (const dep of file.dependencies) {
        if (dep.startsWith('./') || dep.startsWith('../')) {
          dependencies.push({
            from: file.path,
            to: dep,
            type: 'relative'
          });
        }
      }
    }

    return dependencies.slice(0, 20); // Limit to top 20 for readability
  }

  analyzeFileNamingConventions(fileNames) {
    const conventions = [];
    
    const kebabCase = fileNames.filter(n => /^[a-z][a-z0-9-]*\.[a-z]+$/.test(n)).length;
    const camelCase = fileNames.filter(n => /^[a-z][a-zA-Z0-9]*\.[a-z]+$/.test(n)).length;
    const pascalCase = fileNames.filter(n => /^[A-Z][a-zA-Z0-9]*\.[a-z]+$/.test(n)).length;
    
    const total = fileNames.length;
    
    if (kebabCase / total > 0.5) {
      conventions.push({ type: 'kebab-case', usage: (kebabCase / total * 100).toFixed(1) + '%' });
    }
    if (camelCase / total > 0.5) {
      conventions.push({ type: 'camelCase', usage: (camelCase / total * 100).toFixed(1) + '%' });
    }
    if (pascalCase / total > 0.3) {
      conventions.push({ type: 'PascalCase', usage: (pascalCase / total * 100).toFixed(1) + '%' });
    }

    return conventions;
  }

  analyzeCodeStyle(files) {
    const conventions = [];
    
    // This would require more sophisticated analysis of actual code content
    // For now, return basic patterns
    
    const jsFiles = files.filter(f => f.language === 'javascript' || f.language === 'typescript');
    if (jsFiles.length > 0) {
      conventions.push({
        type: 'semicolons',
        pattern: 'Analyze semicolon usage in JavaScript/TypeScript files',
        recommendation: 'Use consistent semicolon style'
      });
      
      conventions.push({
        type: 'quotes',
        pattern: 'Analyze quote style in JavaScript/TypeScript files',
        recommendation: 'Use consistent quote style (single vs double)'
      });
    }

    return conventions;
  }

  analyzeDirectoryConventions(directories) {
    const conventions = [];
    
    const kebabCase = directories.filter(d => /^[a-z][a-z0-9-]*$/.test(path.basename(d))).length;
    const camelCase = directories.filter(d => /^[a-z][a-zA-Z0-9]*$/.test(path.basename(d))).length;
    
    const total = directories.length;
    
    if (kebabCase / total > 0.7) {
      conventions.push({ type: 'kebab-case', usage: 'primary' });
    }
    if (camelCase / total > 0.7) {
      conventions.push({ type: 'camelCase', usage: 'primary' });
    }

    return conventions;
  }

  analyzeComplexity(files) {
    const complexities = files.map(f => f.complexity).filter(c => c > 0);
    
    return {
      average: complexities.reduce((a, b) => a + b, 0) / complexities.length || 0,
      max: Math.max(...complexities) || 0,
      min: Math.min(...complexities) || 0,
      distribution: {
        low: complexities.filter(c => c <= 10).length,
        medium: complexities.filter(c => c > 10 && c <= 20).length,
        high: complexities.filter(c => c > 20).length
      }
    };
  }

  analyzeFileSizes(files) {
    const sizes = files.map(f => f.lines).filter(s => s > 0);
    
    return {
      averageLines: sizes.reduce((a, b) => a + b, 0) / sizes.length || 0,
      maxLines: Math.max(...sizes) || 0,
      distribution: {
        small: sizes.filter(s => s <= 100).length,
        medium: sizes.filter(s => s > 100 && s <= 300).length,
        large: sizes.filter(s => s > 300).length
      }
    };
  }

  detectSecurityPatterns(files) {
    const patterns = [];
    
    // This is a simplified security pattern detection
    for (const file of files) {
      if (file.content.includes('eval(') || file.content.includes('innerHTML')) {
        patterns.push({
          file: file.path,
          pattern: 'Potential XSS vulnerability',
          line: 'detected in content'
        });
      }
      
      if (file.content.includes('process.env') && !file.path.includes('config')) {
        patterns.push({
          file: file.path,
          pattern: 'Environment variable usage outside config',
          recommendation: 'Centralize environment variable access'
        });
      }
    }

    return patterns;
  }

  detectSensitiveFiles(files) {
    return files.filter(f => 
      f.path.includes('.env') || 
      f.path.includes('secret') || 
      f.path.includes('password') ||
      f.path.includes('key') ||
      f.path.includes('token')
    ).map(f => f.path);
  }

  analyzeBundleImplications(codebaseMap) {
    const suggestions = [];
    
    // Check for large dependencies
    if (codebaseMap.dependencies.npm) {
      const largeDeps = ['lodash', 'moment', 'date-fns'];
      for (const dep of largeDeps) {
        if (codebaseMap.dependencies.npm.dependencies[dep]) {
          suggestions.push({
            type: 'large_dependency',
            dependency: dep,
            suggestion: `Consider tree-shaking or alternatives for ${dep}`
          });
        }
      }
    }

    return { suggestions };
  }

  detectPerformanceAntiPatterns(files) {
    const antiPatterns = [];
    
    for (const file of files) {
      // Check for potential React performance issues
      if (file.language === 'javascript' || file.language === 'typescript') {
        if (file.content.includes('render()') && file.content.includes('bind(this')) {
          antiPatterns.push({
            file: file.path,
            pattern: 'Function binding in render method',
            impact: 'Causes unnecessary re-renders'
          });
        }
      }
    }

    return antiPatterns;
  }

  detectTestingFrameworks(testFiles) {
    const frameworks = new Set();
    
    for (const file of testFiles) {
      for (const imp of file.imports) {
        if (imp.module.includes('jest')) frameworks.add('Jest');
        if (imp.module.includes('mocha')) frameworks.add('Mocha');
        if (imp.module.includes('jasmine')) frameworks.add('Jasmine');
        if (imp.module.includes('cypress')) frameworks.add('Cypress');
        if (imp.module.includes('playwright')) frameworks.add('Playwright');
        if (imp.module.includes('testing-library')) frameworks.add('Testing Library');
      }
    }

    return Array.from(frameworks);
  }

  analyzeUIConsistency(files) {
    const patterns = [];
    
    // Find CSS files and analyze design tokens
    const cssFiles = files.filter(f => f.extension === '.css' || f.extension === '.scss' || f.extension === '.less');
    const jsFiles = files.filter(f => f.extension === '.js' || f.extension === '.jsx' || f.extension === '.ts' || f.extension === '.tsx');
    
    // Analyze CSS Variables/Design Tokens
    const designTokens = this.extractDesignTokens(cssFiles);
    if (designTokens.colors.length > 0 || designTokens.spacing.length > 0 || designTokens.fonts.length > 0) {
      patterns.push({
        type: 'design_system',
        tokens: designTokens,
        description: 'CSS custom properties and design tokens usage',
        recommendation: 'Ensure all components use these defined design tokens'
      });
    }

    // Analyze component styling patterns
    const componentStyles = this.analyzeComponentStyling(jsFiles, cssFiles);
    if (componentStyles.length > 0) {
      patterns.push({
        type: 'component_styling',
        patterns: componentStyles,
        description: 'Component styling patterns and consistency'
      });
    }

    // Analyze layout patterns
    const layoutPatterns = this.analyzeLayoutPatterns(cssFiles);
    if (layoutPatterns.length > 0) {
      patterns.push({
        type: 'layout_patterns',
        patterns: layoutPatterns,
        description: 'Layout and spacing consistency patterns'
      });
    }

    // Analyze class naming patterns
    const classPatterns = this.analyzeCSSClassPatterns(cssFiles, jsFiles);
    if (classPatterns.length > 0) {
      patterns.push({
        type: 'css_naming',
        patterns: classPatterns,
        description: 'CSS class naming conventions and methodology'
      });
    }

    return patterns;
  }

  extractDesignTokens(cssFiles) {
    const tokens = {
      colors: [],
      spacing: [],
      fonts: [],
      shadows: [],
      borders: []
    };

    for (const file of cssFiles) {
      const content = file.content || '';
      
      // Extract CSS custom properties (--variable-name)
      const colorMatches = content.match(/--[\w-]*color[\w-]*:\s*[^;]+/gi) || [];
      const spacingMatches = content.match(/--[\w-]*(spacing|padding|margin|gap)[\w-]*:\s*[^;]+/gi) || [];
      const fontMatches = content.match(/--[\w-]*font[\w-]*:\s*[^;]+/gi) || [];
      const shadowMatches = content.match(/--[\w-]*shadow[\w-]*:\s*[^;]+/gi) || [];
      const borderMatches = content.match(/--[\w-]*border[\w-]*:\s*[^;]+/gi) || [];

      tokens.colors.push(...colorMatches);
      tokens.spacing.push(...spacingMatches);
      tokens.fonts.push(...fontMatches);
      tokens.shadows.push(...shadowMatches);
      tokens.borders.push(...borderMatches);
    }

    // Remove duplicates and clean up
    Object.keys(tokens).forEach(key => {
      tokens[key] = [...new Set(tokens[key])].slice(0, 10); // Limit for readability
    });

    return tokens;
  }

  analyzeComponentStyling(jsFiles, cssFiles) {
    const patterns = [];
    
    // Check for styled-components usage
    const styledComponentsUsage = jsFiles.filter(f => 
      f.content.includes('styled-components') || 
      f.content.includes('styled.') ||
      f.content.includes('css`')
    ).length;

    if (styledComponentsUsage > 0) {
      patterns.push({
        type: 'styled_components',
        usage: styledComponentsUsage,
        description: `${styledComponentsUsage} files use styled-components or CSS-in-JS`
      });
    }

    // Check for CSS modules
    const cssModulesUsage = jsFiles.filter(f => 
      f.content.includes('.module.css') || 
      f.content.includes('styles.') ||
      (f.imports || []).some(imp => imp.module.includes('.module.css'))
    ).length;

    if (cssModulesUsage > 0) {
      patterns.push({
        type: 'css_modules',
        usage: cssModulesUsage,
        description: `${cssModulesUsage} files use CSS modules pattern`
      });
    }

    // Check for utility classes (Tailwind-like)
    const utilityClassPatterns = jsFiles.filter(f => 
      f.content.match(/className=["'][^"']*\b(flex|grid|p-\d+|m-\d+|text-|bg-|border-)/g)
    ).length;

    if (utilityClassPatterns > 0) {
      patterns.push({
        type: 'utility_classes',
        usage: utilityClassPatterns,
        description: `${utilityClassPatterns} files use utility class patterns (Tailwind-like)`
      });
    }

    return patterns;
  }

  analyzeLayoutPatterns(cssFiles) {
    const patterns = [];
    
    for (const file of cssFiles) {
      const content = file.content || '';
      
      // Check for CSS Grid usage
      if (content.includes('display: grid') || content.includes('grid-template')) {
        patterns.push({
          type: 'css_grid',
          file: file.path,
          description: 'Uses CSS Grid for layouts'
        });
      }

      // Check for Flexbox usage
      if (content.includes('display: flex') || content.includes('flex-direction')) {
        patterns.push({
          type: 'flexbox',
          file: file.path,
          description: 'Uses Flexbox for layouts'
        });
      }

      // Check for container patterns
      const containerPattern = content.match(/\.container\s*\{[^}]*max-width[^}]*\}/g);
      if (containerPattern) {
        patterns.push({
          type: 'container_pattern',
          file: file.path,
          description: 'Defines container width patterns'
        });
      }
    }

    return patterns.slice(0, 10); // Limit for readability
  }

  analyzeCSSClassPatterns(cssFiles, jsFiles) {
    const patterns = [];
    
    // Analyze class naming methodology
    const allClasses = [];
    
    for (const file of cssFiles) {
      const content = file.content || '';
      const classMatches = content.match(/\.[\w-]+(?=\s*\{)/g) || [];
      allClasses.push(...classMatches.map(c => c.substring(1))); // Remove leading dot
    }

    if (allClasses.length > 0) {
      // Check for BEM methodology
      const bemClasses = allClasses.filter(c => c.includes('__') || c.includes('--'));
      const bemPercentage = (bemClasses.length / allClasses.length * 100).toFixed(1);
      
      if (bemPercentage > 30) {
        patterns.push({
          type: 'bem_methodology',
          usage: `${bemPercentage}%`,
          description: 'Uses BEM (Block Element Modifier) naming methodology'
        });
      }

      // Check for camelCase classes
      const camelCaseClasses = allClasses.filter(c => /^[a-z][a-zA-Z]*$/.test(c));
      if (camelCaseClasses.length / allClasses.length > 0.5) {
        patterns.push({
          type: 'camelcase_classes',
          usage: `${(camelCaseClasses.length / allClasses.length * 100).toFixed(1)}%`,
          description: 'Prefers camelCase class naming'
        });
      }

      // Check for kebab-case classes
      const kebabCaseClasses = allClasses.filter(c => /^[a-z][a-z0-9-]*$/.test(c) && c.includes('-'));
      if (kebabCaseClasses.length / allClasses.length > 0.5) {
        patterns.push({
          type: 'kebab_case_classes',
          usage: `${(kebabCaseClasses.length / allClasses.length * 100).toFixed(1)}%`,
          description: 'Prefers kebab-case class naming'
        });
      }
    }

    return patterns;
  }

  async updateRules(updatedMap, filePath, eventType) {
    // For incremental updates, regenerate only affected rule types
    const affectedRuleTypes = this.determineAffectedRuleTypes(filePath, eventType);
    
    // Ensure updatedMap has proper structure
    if (!updatedMap || !updatedMap.patterns) {
      console.warn('Invalid codebase map structure for rule updates');
      return {};
    }
    
    const updatedRules = {};
    for (const ruleType of affectedRuleTypes) {
      try {
        updatedRules[ruleType] = await this.generateRuleType(ruleType, updatedMap);
      } catch (error) {
        console.warn(`Failed to update ${ruleType} rules:`, error.message);
      }
    }

    return updatedRules;
  }

  determineAffectedRuleTypes(filePath, eventType) {
    // Simple heuristic - for demo purposes
    const allRuleTypes = [...this.ruleTypes];
    
    // If it's a test file, focus on testing rules
    if (filePath.includes('test') || filePath.includes('spec')) {
      return ['testing', 'conventions'];
    }
    
    // If it's a config file, focus on dependencies and conventions
    if (filePath.includes('config') || filePath.includes('package.json')) {
      return ['dependencies', 'conventions'];
    }
    
    // For other files, update most rule types
    return allRuleTypes.slice(0, 4); // Limit for performance
  }
}