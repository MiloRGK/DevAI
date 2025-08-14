import fs from 'fs/promises';
import path from 'path';
import { glob } from 'glob';
import { CodebaseScanner } from './scanner.js';
import { RuleGenerator } from './rule-generator.js';
import { ContextManager } from './context-manager.js';

export class MonorepoManager {
  constructor(rootPath, options = {}) {
    this.rootPath = rootPath;
    this.outputDir = options.outputDir || path.join(rootPath, '.devai');
    this.projects = new Map();
    this.sharedContext = null;
    this.crossProjectRules = null;
    
    // Monorepo detection patterns
    this.monorepoPatterns = {
      lerna: 'lerna.json',
      nx: ['nx.json', 'workspace.json'],
      rush: 'rush.json',
      yarn: ['yarn.lock', 'package.json'],
      npm: ['package.json', 'package-lock.json'],
      pnpm: ['pnpm-workspace.yaml', 'pnpm-lock.yaml'],
      bazel: ['WORKSPACE', 'BUILD.bazel'],
      gradle: ['build.gradle', 'settings.gradle'],
      maven: 'pom.xml',
      cargo: 'Cargo.toml'
    };
  }

  async detectMonorepo() {
    const detectionResults = {
      isMonorepo: false,
      type: null,
      projects: [],
      workspaceConfig: null,
      managementTool: null
    };

    // Check for monorepo configuration files
    for (const [tool, patterns] of Object.entries(this.monorepoPatterns)) {
      const patternList = Array.isArray(patterns) ? patterns : [patterns];
      
      for (const pattern of patternList) {
        const configPath = path.join(this.rootPath, pattern);
        
        try {
          await fs.access(configPath);
          detectionResults.isMonorepo = true;
          detectionResults.managementTool = tool;
          detectionResults.workspaceConfig = await this.loadWorkspaceConfig(configPath);
          break;
        } catch (error) {
          // File doesn't exist, continue checking
        }
      }
      
      if (detectionResults.isMonorepo) break;
    }

    // Detect projects within the monorepo
    if (detectionResults.isMonorepo) {
      detectionResults.projects = await this.discoverProjects(detectionResults.managementTool);
      detectionResults.type = this.inferMonorepoType(detectionResults);
    }

    return detectionResults;
  }

  async loadWorkspaceConfig(configPath) {
    try {
      const content = await fs.readFile(configPath, 'utf8');
      const ext = path.extname(configPath);
      
      if (ext === '.json') {
        return JSON.parse(content);
      } else if (ext === '.yaml' || ext === '.yml') {
        // Simple YAML parsing for workspace patterns
        const lines = content.split('\n');
        const packages = [];
        let inPackages = false;
        
        for (const line of lines) {
          const trimmed = line.trim();
          if (trimmed === 'packages:') {
            inPackages = true;
            continue;
          }
          if (inPackages && trimmed.startsWith('- ')) {
            packages.push(trimmed.substring(2).replace(/['"]/g, ''));
          } else if (inPackages && trimmed && !trimmed.startsWith('#')) {
            inPackages = false;
          }
        }
        
        return { packages };
      }
      
      return { raw: content };
    } catch (error) {
      console.warn(`Failed to load workspace config ${configPath}:`, error.message);
      return null;
    }
  }

  async discoverProjects(managementTool) {
    const projects = [];
    
    switch (managementTool) {
      case 'lerna':
        projects.push(...await this.discoverLernaProjects());
        break;
      case 'nx':
        projects.push(...await this.discoverNxProjects());
        break;
      case 'yarn':
      case 'npm':
      case 'pnpm':
        projects.push(...await this.discoverWorkspaceProjects());
        break;
      case 'bazel':
        projects.push(...await this.discoverBazelProjects());
        break;
      case 'gradle':
        projects.push(...await this.discoverGradleProjects());
        break;
      case 'maven':
        projects.push(...await this.discoverMavenProjects());
        break;
      case 'cargo':
        projects.push(...await this.discoverCargoProjects());
        break;
      default:
        projects.push(...await this.discoverGenericProjects());
    }
    
    return projects;
  }

  async discoverLernaProjects() {
    const lernaConfig = JSON.parse(await fs.readFile(path.join(this.rootPath, 'lerna.json'), 'utf8'));
    const packages = lernaConfig.packages || ['packages/*'];
    
    return this.findProjectsByPatterns(packages);
  }

  async discoverNxProjects() {
    try {
      const nxConfig = JSON.parse(await fs.readFile(path.join(this.rootPath, 'nx.json'), 'utf8'));
      const workspaceConfig = JSON.parse(await fs.readFile(path.join(this.rootPath, 'workspace.json'), 'utf8'));
      
      return Object.entries(workspaceConfig.projects).map(([name, config]) => ({
        name,
        path: config.root || config,
        type: this.inferProjectType(config),
        framework: 'nx'
      }));
    } catch (error) {
      return this.discoverGenericProjects();
    }
  }

  async discoverWorkspaceProjects() {
    try {
      const packageJson = JSON.parse(await fs.readFile(path.join(this.rootPath, 'package.json'), 'utf8'));
      const workspaces = packageJson.workspaces || [];
      
      const patterns = Array.isArray(workspaces) ? workspaces : workspaces.packages || [];
      
      // Also check for pnpm-workspace.yaml
      try {
        const pnpmWorkspace = await fs.readFile(path.join(this.rootPath, 'pnpm-workspace.yaml'), 'utf8');
        const pnpmPackages = this.parsePnpmWorkspace(pnpmWorkspace);
        patterns.push(...pnpmPackages);
      } catch (error) {
        // No pnpm workspace file
      }
      
      return this.findProjectsByPatterns(patterns);
    } catch (error) {
      return this.discoverGenericProjects();
    }
  }

  async discoverBazelProjects() {
    const projects = [];
    
    // Find BUILD files
    const buildFiles = await glob('**/BUILD*', { cwd: this.rootPath, ignore: ['node_modules/**'] });
    
    for (const buildFile of buildFiles) {
      const projectPath = path.dirname(buildFile);
      if (projectPath !== '.') {
        projects.push({
          name: path.basename(projectPath),
          path: projectPath,
          type: 'bazel',
          framework: 'bazel'
        });
      }
    }
    
    return projects;
  }

  async discoverGradleProjects() {
    try {
      const settingsGradle = await fs.readFile(path.join(this.rootPath, 'settings.gradle'), 'utf8');
      const projects = [];
      
      // Parse include statements
      const includePattern = /include\s*['"](.*?)['"]/g;
      let match;
      
      while ((match = includePattern.exec(settingsGradle)) !== null) {
        const projectName = match[1];
        const projectPath = projectName.replace(':', '/');
        
        projects.push({
          name: projectName,
          path: projectPath,
          type: 'gradle',
          framework: 'gradle'
        });
      }
      
      return projects;
    } catch (error) {
      return this.discoverGenericProjects();
    }
  }

  async discoverMavenProjects() {
    const projects = [];
    
    // Find pom.xml files
    const pomFiles = await glob('**/pom.xml', { cwd: this.rootPath, ignore: ['node_modules/**'] });
    
    for (const pomFile of pomFiles) {
      const projectPath = path.dirname(pomFile);
      
      try {
        const pomContent = await fs.readFile(path.join(this.rootPath, pomFile), 'utf8');
        const artifactIdMatch = pomContent.match(/<artifactId>(.*?)<\/artifactId>/);
        const name = artifactIdMatch ? artifactIdMatch[1] : path.basename(projectPath);
        
        projects.push({
          name,
          path: projectPath,
          type: 'maven',
          framework: 'maven'
        });
      } catch (error) {
        console.warn(`Failed to parse ${pomFile}:`, error.message);
      }
    }
    
    return projects;
  }

  async discoverCargoProjects() {
    try {
      const cargoToml = await fs.readFile(path.join(this.rootPath, 'Cargo.toml'), 'utf8');
      const projects = [];
      
      // Parse workspace members
      const workspaceMatch = cargoToml.match(/\[workspace\]\s*members\s*=\s*\[(.*?)\]/s);
      
      if (workspaceMatch) {
        const members = workspaceMatch[1]
          .split(',')
          .map(m => m.trim().replace(/['"]/g, ''))
          .filter(m => m);
        
        for (const member of members) {
          projects.push({
            name: path.basename(member),
            path: member,
            type: 'rust',
            framework: 'cargo'
          });
        }
      }
      
      return projects;
    } catch (error) {
      return this.discoverGenericProjects();
    }
  }

  async discoverGenericProjects() {
    const projects = [];
    
    // Look for common project indicators
    const projectIndicators = [
      'package.json',
      'Cargo.toml',
      'go.mod',
      'requirements.txt',
      'setup.py',
      'pom.xml',
      'build.gradle'
    ];
    
    for (const indicator of projectIndicators) {
      const files = await glob(`**/${indicator}`, { 
        cwd: this.rootPath, 
        ignore: ['node_modules/**', '**/node_modules/**', '.git/**'] 
      });
      
      for (const file of files) {
        const projectPath = path.dirname(file);
        if (projectPath !== '.' && !projects.some(p => p.path === projectPath)) {
          projects.push({
            name: path.basename(projectPath),
            path: projectPath,
            type: this.inferProjectTypeFromFile(indicator),
            framework: 'generic'
          });
        }
      }
    }
    
    return projects;
  }

  async findProjectsByPatterns(patterns) {
    const projects = [];
    
    for (const pattern of patterns) {
      const matchedPaths = await glob(pattern, { 
        cwd: this.rootPath,
        onlyDirectories: true 
      });
      
      for (const matchedPath of matchedPaths) {
        const projectName = path.basename(matchedPath);
        
        // Check if this directory actually contains a project
        const hasProjectFiles = await this.hasProjectFiles(matchedPath);
        
        if (hasProjectFiles) {
          projects.push({
            name: projectName,
            path: matchedPath,
            type: await this.detectProjectType(matchedPath),
            framework: 'workspace'
          });
        }
      }
    }
    
    return projects;
  }

  async hasProjectFiles(projectPath) {
    const fullPath = path.join(this.rootPath, projectPath);
    const projectFiles = [
      'package.json', 'index.js', 'index.ts', 'src/',
      'Cargo.toml', 'main.rs', 'lib.rs',
      'go.mod', 'main.go',
      'requirements.txt', 'setup.py', '__init__.py',
      'pom.xml', 'build.gradle',
      'README.md', 'README.rst'
    ];
    
    for (const file of projectFiles) {
      try {
        await fs.access(path.join(fullPath, file));
        return true;
      } catch (error) {
        // File doesn't exist, continue
      }
    }
    
    return false;
  }

  async detectProjectType(projectPath) {
    const fullPath = path.join(this.rootPath, projectPath);
    
    try {
      // Check package.json for JavaScript/TypeScript projects
      const packageJsonPath = path.join(fullPath, 'package.json');
      const packageJson = JSON.parse(await fs.readFile(packageJsonPath, 'utf8'));
      
      if (packageJson.dependencies?.react) return 'react';
      if (packageJson.dependencies?.vue) return 'vue';
      if (packageJson.dependencies?.angular || packageJson.dependencies?.['@angular/core']) return 'angular';
      if (packageJson.dependencies?.express) return 'node-api';
      if (packageJson.dependencies?.next) return 'nextjs';
      if (packageJson.scripts?.dev || packageJson.scripts?.start) return 'web-app';
      
      return 'javascript';
    } catch (error) {
      // Not a JavaScript project
    }
    
    // Check for other project types
    const typeChecks = [
      { file: 'Cargo.toml', type: 'rust' },
      { file: 'go.mod', type: 'go' },
      { file: 'requirements.txt', type: 'python' },
      { file: 'setup.py', type: 'python' },
      { file: 'pom.xml', type: 'java' },
      { file: 'build.gradle', type: 'java' }
    ];
    
    for (const check of typeChecks) {
      try {
        await fs.access(path.join(fullPath, check.file));
        return check.type;
      } catch (error) {
        // File doesn't exist, continue
      }
    }
    
    return 'unknown';
  }

  inferProjectType(config) {
    if (config.projectType) return config.projectType;
    if (config.targets?.build?.executor?.includes('react')) return 'react';
    if (config.targets?.build?.executor?.includes('angular')) return 'angular';
    if (config.targets?.build?.executor?.includes('node')) return 'node';
    return 'unknown';
  }

  inferProjectTypeFromFile(filename) {
    const typeMap = {
      'package.json': 'javascript',
      'Cargo.toml': 'rust',
      'go.mod': 'go',
      'requirements.txt': 'python',
      'setup.py': 'python',
      'pom.xml': 'java',
      'build.gradle': 'java'
    };
    
    return typeMap[filename] || 'unknown';
  }

  inferMonorepoType(detectionResults) {
    const { managementTool, projects } = detectionResults;
    
    // Analyze project types
    const projectTypes = projects.map(p => p.type);
    const uniqueTypes = [...new Set(projectTypes)];
    
    if (uniqueTypes.length === 1) {
      return `${managementTool}-${uniqueTypes[0]}`;
    } else if (uniqueTypes.every(type => ['react', 'vue', 'angular', 'javascript', 'typescript'].includes(type))) {
      return `${managementTool}-frontend`;
    } else if (uniqueTypes.some(type => ['node-api', 'express', 'fastify'].includes(type))) {
      return `${managementTool}-fullstack`;
    }
    
    return `${managementTool}-polyglot`;
  }

  parsePnpmWorkspace(content) {
    const lines = content.split('\n');
    const packages = [];
    let inPackages = false;
    
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed === 'packages:') {
        inPackages = true;
        continue;
      }
      if (inPackages && trimmed.startsWith('- ')) {
        packages.push(trimmed.substring(2).replace(/['"]/g, ''));
      } else if (inPackages && trimmed && !trimmed.startsWith('#')) {
        inPackages = false;
      }
    }
    
    return packages;
  }

  // Scanning and analysis methods
  async scanAllProjects() {
    const monorepoInfo = await this.detectMonorepo();
    
    if (!monorepoInfo.isMonorepo) {
      throw new Error('Not a monorepo or unable to detect monorepo structure');
    }
    
    console.log(`📦 Detected ${monorepoInfo.type} monorepo with ${monorepoInfo.projects.length} projects`);
    
    const projectContexts = new Map();
    
    // Scan each project individually
    for (const project of monorepoInfo.projects) {
      console.log(`🔍 Scanning project: ${project.name}`);
      
      const projectPath = path.join(this.rootPath, project.path);
      const scanner = new CodebaseScanner(projectPath);
      const ruleGenerator = new RuleGenerator();
      
      try {
        const codebaseMap = await scanner.scan();
        const rules = await ruleGenerator.generateRules(codebaseMap);
        
        const projectContext = {
          project,
          codebaseMap,
          rules,
          scanTime: new Date().toISOString()
        };
        
        projectContexts.set(project.name, projectContext);
        this.projects.set(project.name, projectContext);
        
        console.log(`✅ ${project.name}: ${codebaseMap.files.length} files, ${codebaseMap.metrics.totalLines} lines`);
      } catch (error) {
        console.error(`❌ Failed to scan ${project.name}:`, error.message);
      }
    }
    
    // Generate cross-project analysis
    console.log('🔗 Analyzing cross-project patterns...');
    this.sharedContext = await this.generateSharedContext(projectContexts);
    this.crossProjectRules = await this.generateCrossProjectRules(projectContexts);
    
    // Save all contexts
    await this.saveMonorepoContext(monorepoInfo, projectContexts);
    
    return {
      monorepoInfo,
      projectContexts: Object.fromEntries(projectContexts),
      sharedContext: this.sharedContext,
      crossProjectRules: this.crossProjectRules
    };
  }

  async generateSharedContext(projectContexts) {
    const sharedPatterns = {
      commonDependencies: new Map(),
      sharedUtilities: new Map(),
      crossProjectImports: [],
      consistentPatterns: {},
      architectureAlignment: {}
    };
    
    // Analyze common dependencies
    for (const [projectName, context] of projectContexts) {
      const dependencies = context.codebaseMap.dependencies?.npm?.dependencies || {};
      
      Object.entries(dependencies).forEach(([dep, version]) => {
        if (!sharedPatterns.commonDependencies.has(dep)) {
          sharedPatterns.commonDependencies.set(dep, { projects: [], versions: new Set() });
        }
        
        const depInfo = sharedPatterns.commonDependencies.get(dep);
        depInfo.projects.push(projectName);
        depInfo.versions.add(version);
      });
    }
    
    // Find shared utilities (functions/classes used across projects)
    const allFunctions = new Map();
    const allClasses = new Map();
    
    for (const [projectName, context] of projectContexts) {
      // Collect all functions and classes
      context.codebaseMap.files.forEach(file => {
        file.functions.forEach(func => {
          const key = func.name;
          if (!allFunctions.has(key)) allFunctions.set(key, []);
          allFunctions.get(key).push({ project: projectName, file: file.path });
        });
        
        file.classes.forEach(cls => {
          const key = cls.name;
          if (!allClasses.has(key)) allClasses.set(key, []);
          allClasses.get(key).push({ project: projectName, file: file.path });
        });
      });
    }
    
    // Identify potentially shared utilities
    allFunctions.forEach((locations, functionName) => {
      if (locations.length > 1 && locations.map(l => l.project).length > 1) {
        sharedPatterns.sharedUtilities.set(functionName, {
          type: 'function',
          locations,
          suggestion: 'Consider extracting to shared package'
        });
      }
    });
    
    allClasses.forEach((locations, className) => {
      if (locations.length > 1 && locations.map(l => l.project).length > 1) {
        sharedPatterns.sharedUtilities.set(className, {
          type: 'class',
          locations,
          suggestion: 'Consider extracting to shared package'
        });
      }
    });
    
    return sharedPatterns;
  }

  async generateCrossProjectRules(projectContexts) {
    const crossProjectRules = {
      consistency: [],
      dependencies: [],
      architecture: [],
      duplication: []
    };
    
    // Analyze consistency across projects
    const namingPatterns = new Map();
    const architecturePatterns = new Map();
    
    for (const [projectName, context] of projectContexts) {
      // Collect naming patterns
      if (context.rules.conventions) {
        context.rules.conventions.forEach(rule => {
          if (!namingPatterns.has(rule.type)) namingPatterns.set(rule.type, []);
          namingPatterns.get(rule.type).push({ project: projectName, rule });
        });
      }
      
      // Collect architecture patterns
      if (context.rules.architectural) {
        context.rules.architectural.forEach(rule => {
          if (!architecturePatterns.has(rule.type)) architecturePatterns.set(rule.type, []);
          architecturePatterns.get(rule.type).push({ project: projectName, rule });
        });
      }
    }
    
    // Generate consistency rules
    namingPatterns.forEach((projectRules, ruleType) => {
      if (projectRules.length > 1) {
        const patterns = projectRules.map(pr => pr.rule.description || pr.rule.rule);
        const uniquePatterns = [...new Set(patterns)];
        
        if (uniquePatterns.length > 1) {
          crossProjectRules.consistency.push({
            type: 'naming_inconsistency',
            ruleType,
            projects: projectRules.map(pr => pr.project),
            patterns: uniquePatterns,
            suggestion: `Standardize ${ruleType} across all projects`
          });
        }
      }
    });
    
    // Generate dependency rules
    const versionConflicts = [];
    this.sharedContext.commonDependencies.forEach((depInfo, depName) => {
      if (depInfo.versions.size > 1) {
        versionConflicts.push({
          dependency: depName,
          versions: Array.from(depInfo.versions),
          projects: depInfo.projects,
          suggestion: 'Align dependency versions across projects'
        });
      }
    });
    
    if (versionConflicts.length > 0) {
      crossProjectRules.dependencies.push({
        type: 'version_conflicts',
        conflicts: versionConflicts,
        totalConflicts: versionConflicts.length
      });
    }
    
    return crossProjectRules;
  }

  async saveMonorepoContext(monorepoInfo, projectContexts) {
    const monorepoOutputDir = path.join(this.outputDir, 'monorepo');
    await fs.mkdir(monorepoOutputDir, { recursive: true });
    
    // Save monorepo overview
    const overview = {
      monorepoInfo,
      projectSummary: Array.from(projectContexts.entries()).map(([name, context]) => ({
        name,
        type: context.project.type,
        path: context.project.path,
        fileCount: context.codebaseMap.files.length,
        lineCount: context.codebaseMap.metrics.totalLines,
        technologies: Array.from(context.codebaseMap.technologies || [])
      })),
      sharedContext: {
        commonDependencies: Object.fromEntries(
          Array.from(this.sharedContext.commonDependencies.entries()).map(([dep, info]) => [
            dep, 
            { projects: info.projects, versions: Array.from(info.versions) }
          ])
        ),
        sharedUtilities: Object.fromEntries(this.sharedContext.sharedUtilities),
        totalSharedDependencies: this.sharedContext.commonDependencies.size
      },
      crossProjectRules: this.crossProjectRules,
      scanTime: new Date().toISOString()
    };
    
    await fs.writeFile(
      path.join(monorepoOutputDir, 'overview.json'),
      JSON.stringify(overview, null, 2)
    );
    
    // Save individual project contexts
    const projectsDir = path.join(monorepoOutputDir, 'projects');
    await fs.mkdir(projectsDir, { recursive: true });
    
    for (const [projectName, context] of projectContexts) {
      const projectDir = path.join(projectsDir, projectName);
      await fs.mkdir(projectDir, { recursive: true });
      
      const contextManager = new ContextManager(projectDir);
      await contextManager.saveContext(context.codebaseMap, context.rules);
    }
    
    // Generate monorepo AI summary
    await this.generateMonorepoAISummary(overview, monorepoOutputDir);
    
    console.log(`💾 Monorepo context saved to ${monorepoOutputDir}`);
  }

  async generateMonorepoAISummary(overview, outputDir) {
    const { monorepoInfo, projectSummary, sharedContext, crossProjectRules } = overview;
    
    let summary = `# ${path.basename(this.rootPath)} - Monorepo Context\n\n`;
    summary += `*Auto-generated monorepo analysis*\n\n`;
    
    summary += `## 📦 Monorepo Overview\n`;
    summary += `- **Type**: ${monorepoInfo.type}\n`;
    summary += `- **Management Tool**: ${monorepoInfo.managementTool}\n`;
    summary += `- **Total Projects**: ${projectSummary.length}\n`;
    summary += `- **Total Files**: ${projectSummary.reduce((sum, p) => sum + p.fileCount, 0)}\n`;
    summary += `- **Total Lines**: ${projectSummary.reduce((sum, p) => sum + p.lineCount, 0)}\n\n`;
    
    summary += `## 🏗️ Project Structure\n`;
    projectSummary.forEach(project => {
      summary += `### ${project.name}\n`;
      summary += `- **Type**: ${project.type}\n`;
      summary += `- **Path**: \`${project.path}\`\n`;
      summary += `- **Size**: ${project.fileCount} files, ${project.lineCount} lines\n`;
      summary += `- **Technologies**: ${project.technologies.join(', ') || 'None detected'}\n\n`;
    });
    
    summary += `## 🔗 Shared Dependencies\n`;
    const topDeps = Object.entries(sharedContext.commonDependencies)
      .sort((a, b) => b[1].projects.length - a[1].projects.length)
      .slice(0, 10);
      
    if (topDeps.length > 0) {
      topDeps.forEach(([dep, info]) => {
        summary += `- **${dep}**: Used in ${info.projects.length} projects`;
        if (info.versions.length > 1) {
          summary += ` ⚠️ (${info.versions.length} different versions)`;
        }
        summary += `\n`;
      });
    } else {
      summary += `- No shared dependencies detected\n`;
    }
    summary += `\n`;
    
    summary += `## ⚠️ Consistency Issues\n`;
    if (crossProjectRules.consistency.length > 0) {
      crossProjectRules.consistency.forEach(issue => {
        summary += `- **${issue.ruleType}**: Inconsistent across ${issue.projects.length} projects\n`;
        summary += `  - Suggestion: ${issue.suggestion}\n`;
      });
    } else {
      summary += `- No major consistency issues detected\n`;
    }
    summary += `\n`;
    
    summary += `## 🎯 Recommendations\n`;
    const recommendations = this.generateMonorepoRecommendations(overview);
    recommendations.forEach(rec => {
      summary += `- ${rec}\n`;
    });
    
    summary += `\n---\n`;
    summary += `*Generated by DevAI Context Manager on ${overview.scanTime}*\n`;
    
    await fs.writeFile(path.join(outputDir, 'monorepo-summary.md'), summary);
  }

  generateMonorepoRecommendations(overview) {
    const recommendations = [];
    const { sharedContext, crossProjectRules, projectSummary } = overview;
    
    // Dependency recommendations
    const versionConflicts = crossProjectRules.dependencies?.[0]?.conflicts?.length || 0;
    if (versionConflicts > 0) {
      recommendations.push(`Resolve ${versionConflicts} dependency version conflicts for better consistency`);
    }
    
    // Architecture recommendations
    const architectureIssues = crossProjectRules.consistency?.filter(c => c.type === 'naming_inconsistency').length || 0;
    if (architectureIssues > 0) {
      recommendations.push(`Standardize naming conventions across ${architectureIssues} inconsistent areas`);
    }
    
    // Shared utilities recommendations
    const sharedUtilsCount = Object.keys(sharedContext.sharedUtilities || {}).length;
    if (sharedUtilsCount > 3) {
      recommendations.push(`Consider extracting ${sharedUtilsCount} duplicated utilities into shared packages`);
    }
    
    // Project organization recommendations
    const projectTypes = [...new Set(projectSummary.map(p => p.type))];
    if (projectTypes.length > 3) {
      recommendations.push('Consider organizing projects by domain or feature for better maintainability');
    }
    
    if (recommendations.length === 0) {
      recommendations.push('Monorepo is well-organized with good consistency across projects');
    }
    
    return recommendations;
  }

  // Public API methods
  async getProjectContext(projectName) {
    const project = this.projects.get(projectName);
    if (!project) {
      throw new Error(`Project ${projectName} not found`);
    }
    
    return {
      project: project.project,
      context: project.codebaseMap,
      rules: project.rules,
      sharedContext: this.sharedContext,
      crossProjectRules: this.crossProjectRules
    };
  }

  async getAllProjects() {
    return Array.from(this.projects.keys());
  }

  async getSharedContext() {
    return this.sharedContext;
  }

  async getCrossProjectRules() {
    return this.crossProjectRules;
  }

  async updateProject(projectName) {
    const projectContext = this.projects.get(projectName);
    if (!projectContext) {
      throw new Error(`Project ${projectName} not found`);
    }
    
    const projectPath = path.join(this.rootPath, projectContext.project.path);
    const scanner = new CodebaseScanner(projectPath);
    const ruleGenerator = new RuleGenerator();
    
    const codebaseMap = await scanner.scan();
    const rules = await ruleGenerator.generateRules(codebaseMap);
    
    projectContext.codebaseMap = codebaseMap;
    projectContext.rules = rules;
    projectContext.scanTime = new Date().toISOString();
    
    // Regenerate shared context and cross-project rules
    this.sharedContext = await this.generateSharedContext(this.projects);
    this.crossProjectRules = await this.generateCrossProjectRules(this.projects);
    
    console.log(`✅ Updated project ${projectName}`);
  }
}