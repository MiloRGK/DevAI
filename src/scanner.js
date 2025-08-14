import fs from 'fs/promises';
import path from 'path';
import { glob } from 'glob';
import ignore from 'ignore';

export class CodebaseScanner {
  constructor(projectPath) {
    this.projectPath = projectPath;
    this.ignorePatterns = null; // Will be loaded async
  }

  async loadIgnorePatterns() {
    const ig = ignore();
    
    // Default ignore patterns
    ig.add([
      'node_modules/**',
      '.git/**',
      'dist/**',
      'build/**',
      '*.log',
      '.env*',
      '.DS_Store',
      'coverage/**',
      '.nyc_output/**',
      '*.min.js',
      '*.bundle.js'
    ]);

    // Load .gitignore if exists
    try {
      const gitignorePath = path.join(this.projectPath, '.gitignore');
      const gitignoreContent = await fs.readFile(gitignorePath, 'utf8');
      ig.add(gitignoreContent.split('\n').filter(line => line.trim()));
    } catch (error) {
      // .gitignore doesn't exist, continue with defaults
    }

    return ig;
  }

  async scan() {
    const startTime = Date.now();
    
    // Load ignore patterns if not already loaded
    if (!this.ignorePatterns) {
      this.ignorePatterns = await this.loadIgnorePatterns();
    }

    // Check if incremental scan is possible
    const lastScanData = await this.loadLastScanData();
    const useIncremental = lastScanData && await this.shouldUseIncrementalScan(lastScanData);
    
    const codebaseMap = {
      projectPath: this.projectPath,
      scanTime: new Date().toISOString(),
      files: [],
      directories: [],
      dependencies: {},
      technologies: new Set(),
      patterns: {
        imports: new Map(),
        exports: new Map(),
        functions: new Map(),
        classes: new Map(),
        components: new Map()
      },
      metrics: {
        totalFiles: 0,
        totalLines: 0,
        languages: new Map()
      }
    };

    // Find all files
    const allFiles = await glob('**/*', { 
      cwd: this.projectPath,
      dot: true,
      nodir: true 
    });

    const relevantFiles = allFiles.filter(file => 
      !this.ignorePatterns.ignores(file)
    );

    // Determine files to scan (incremental or full)
    const filesToScan = useIncremental 
      ? await this.getChangedFiles(lastScanData, relevantFiles)
      : relevantFiles;

    console.log(`📊 Scanning strategy: ${useIncremental ? 'incremental' : 'full'} (${filesToScan.length}/${relevantFiles.length} files)`);

    // Parallel file scanning for performance
    const concurrency = Math.min(10, Math.max(2, Math.floor(filesToScan.length / 4)));
    const scanResults = await this.scanFilesInParallel(filesToScan, concurrency);
    
    // Process results
    for (const fileInfo of scanResults) {
      if (fileInfo) {
        codebaseMap.files.push(fileInfo);
        this.updateMetrics(codebaseMap.metrics, fileInfo);
        this.extractPatterns(codebaseMap.patterns, fileInfo);
        this.detectTechnologies(codebaseMap.technologies, fileInfo);
      }
    }

    // Merge with cached data for incremental scans
    if (useIncremental && lastScanData) {
      const mergedData = await this.mergeWithCachedData(codebaseMap, lastScanData);
      Object.assign(codebaseMap, mergedData);
    }

    // Extract directory structure
    codebaseMap.directories = this.extractDirectoryStructure(codebaseMap.files);
    
    // Load dependencies
    codebaseMap.dependencies = await this.extractDependencies();

    const scanDuration = Date.now() - startTime;
    codebaseMap.scanDuration = scanDuration;

    // Convert Sets and Maps to plain objects for serialization
    codebaseMap.technologies = Array.from(codebaseMap.technologies);
    codebaseMap.patterns.imports = Object.fromEntries(codebaseMap.patterns.imports);
    codebaseMap.patterns.exports = Object.fromEntries(codebaseMap.patterns.exports);
    codebaseMap.patterns.functions = Object.fromEntries(codebaseMap.patterns.functions);
    codebaseMap.patterns.classes = Object.fromEntries(codebaseMap.patterns.classes);
    codebaseMap.patterns.components = Object.fromEntries(codebaseMap.patterns.components);
    codebaseMap.metrics.languages = Object.fromEntries(codebaseMap.metrics.languages);

    // Save scan cache for future incremental scans
    await this.saveScanCache(codebaseMap);

    return codebaseMap;
  }

  async scanFile(filePath, eventType = 'scan') {
    const fullPath = path.join(this.projectPath, filePath);
    
    try {
      const stats = await fs.stat(fullPath);
      if (!stats.isFile()) return null;

      const extension = path.extname(filePath);
      const content = await this.readFileContent(fullPath, extension);
      
      const fileInfo = {
        path: filePath,
        fullPath,
        extension,
        size: stats.size,
        lastModified: stats.mtime,
        language: this.detectLanguage(extension),
        content: content?.content || '',
        lines: content?.lines || 0,
        imports: content?.imports || [],
        exports: content?.exports || [],
        functions: content?.functions || [],
        classes: content?.classes || [],
        components: content?.components || [],
        dependencies: content?.dependencies || [],
        complexity: content?.complexity || 0
      };

      return fileInfo;
    } catch (error) {
      console.warn(`Could not scan file ${filePath}:`, error.message);
      return null;
    }
  }

  async readFileContent(fullPath, extension) {
    try {
      // Only read text files
      if (this.isBinaryFile(extension)) {
        return { content: '[Binary file]', lines: 0 };
      }

      const content = await fs.readFile(fullPath, 'utf8');
      const lines = content.split('\n').length;
      
      const analysis = this.analyzeCode(content, extension);
      
      return {
        content,
        lines,
        ...analysis
      };
    } catch (error) {
      return { content: '[Unreadable file]', lines: 0 };
    }
  }

  analyzeCode(content, extension) {
    const language = this.detectLanguage(extension);
    
    return {
      imports: this.extractImports(content, language),
      exports: this.extractExports(content, language),
      functions: this.extractFunctions(content, language),
      classes: this.extractClasses(content, language),
      components: this.extractComponents(content, language),
      dependencies: this.extractFileDependencies(content),
      complexity: this.calculateComplexity(content)
    };
  }

  extractImports(content, language) {
    const imports = [];
    
    const patterns = {
      javascript: [
        /import\s+.*?\s+from\s+['"`]([^'"`]+)['"`]/g,
        /require\(['"`]([^'"`]+)['"`]\)/g
      ],
      typescript: [
        /import\s+.*?\s+from\s+['"`]([^'"`]+)['"`]/g,
        /import\(['"`]([^'"`]+)['"`]\)/g
      ],
      python: [
        /from\s+([^\s]+)\s+import/g,
        /import\s+([^\s]+)/g
      ]
    };

    const langPatterns = patterns[language] || patterns.javascript;
    
    for (const pattern of langPatterns) {
      let match;
      while ((match = pattern.exec(content)) !== null) {
        imports.push({
          module: match[1],
          line: content.substring(0, match.index).split('\n').length
        });
      }
    }

    return imports;
  }

  extractExports(content, language) {
    const exports = [];
    
    const patterns = {
      javascript: [
        /export\s+(?:default\s+)?(?:class|function|const|let|var)\s+([a-zA-Z_$][a-zA-Z0-9_$]*)/g,
        /export\s*\{\s*([^}]+)\s*\}/g
      ],
      typescript: [
        /export\s+(?:default\s+)?(?:class|function|const|let|var|interface|type)\s+([a-zA-Z_$][a-zA-Z0-9_$]*)/g,
        /export\s*\{\s*([^}]+)\s*\}/g
      ]
    };

    const langPatterns = patterns[language] || patterns.javascript;
    
    for (const pattern of langPatterns) {
      let match;
      while ((match = pattern.exec(content)) !== null) {
        exports.push({
          name: match[1],
          line: content.substring(0, match.index).split('\n').length
        });
      }
    }

    return exports;
  }

  extractFunctions(content, language) {
    const functions = [];
    
    const patterns = {
      javascript: [
        /(?:export\s+)?(?:async\s+)?function\s+([a-zA-Z_$][a-zA-Z0-9_$]*)\s*\(/g,
        /(?:const|let|var)\s+([a-zA-Z_$][a-zA-Z0-9_$]*)\s*=\s*(?:async\s+)?\([^)]*\)\s*=>/g
      ],
      python: [
        /def\s+([a-zA-Z_][a-zA-Z0-9_]*)\s*\(/g
      ]
    };

    const langPatterns = patterns[language] || patterns.javascript;
    
    for (const pattern of langPatterns) {
      let match;
      while ((match = pattern.exec(content)) !== null) {
        functions.push({
          name: match[1],
          line: content.substring(0, match.index).split('\n').length
        });
      }
    }

    return functions;
  }

  extractClasses(content, language) {
    const classes = [];
    
    const patterns = {
      javascript: [/(?:export\s+)?class\s+([a-zA-Z_$][a-zA-Z0-9_$]*)/g],
      typescript: [/(?:export\s+)?class\s+([a-zA-Z_$][a-zA-Z0-9_$]*)/g],
      python: [/class\s+([a-zA-Z_][a-zA-Z0-9_]*)/g]
    };

    const langPatterns = patterns[language] || patterns.javascript;
    
    for (const pattern of langPatterns) {
      let match;
      while ((match = pattern.exec(content)) !== null) {
        classes.push({
          name: match[1],
          line: content.substring(0, match.index).split('\n').length
        });
      }
    }

    return classes;
  }

  extractComponents(content, language) {
    const components = [];
    
    if (language === 'javascript' || language === 'typescript') {
      // React components
      const patterns = [
        /(?:export\s+)?(?:const|function)\s+([A-Z][a-zA-Z0-9_]*)\s*[=\(]/g,
        /React\.createClass\(\{/g
      ];
      
      for (const pattern of patterns) {
        let match;
        while ((match = pattern.exec(content)) !== null) {
          if (match[1] && /^[A-Z]/.test(match[1])) {
            components.push({
              name: match[1],
              line: content.substring(0, match.index).split('\n').length,
              type: 'react'
            });
          }
        }
      }
    }

    return components;
  }

  extractFileDependencies(content) {
    const dependencies = [];
    
    // Extract relative imports
    const relativeImports = content.match(/['"`]\.\.?\/[^'"`]*['"`]/g) || [];
    
    for (const imp of relativeImports) {
      dependencies.push(imp.slice(1, -1)); // Remove quotes
    }

    return dependencies;
  }

  calculateComplexity(content) {
    // Simple cyclomatic complexity calculation
    const complexityKeywords = [
      'if', 'else', 'for', 'while', 'do', 'switch', 'case', 
      'try', 'catch', 'finally', '&&', '||', '?'
    ];
    
    let complexity = 1; // Base complexity
    
    for (const keyword of complexityKeywords) {
      const regex = new RegExp(`\\b${keyword}\\b`, 'g');
      const matches = content.match(regex);
      if (matches) {
        complexity += matches.length;
      }
    }

    return complexity;
  }

  detectLanguage(extension) {
    const languageMap = {
      '.js': 'javascript',
      '.jsx': 'javascript',
      '.ts': 'typescript',
      '.tsx': 'typescript',
      '.py': 'python',
      '.java': 'java',
      '.cs': 'csharp',
      '.cpp': 'cpp',
      '.c': 'c',
      '.php': 'php',
      '.rb': 'ruby',
      '.go': 'go',
      '.rs': 'rust',
      '.html': 'html',
      '.css': 'css',
      '.scss': 'scss',
      '.json': 'json',
      '.xml': 'xml',
      '.yaml': 'yaml',
      '.yml': 'yaml',
      '.md': 'markdown'
    };

    return languageMap[extension.toLowerCase()] || 'unknown';
  }

  isBinaryFile(extension) {
    const binaryExtensions = [
      '.png', '.jpg', '.jpeg', '.gif', '.svg', '.ico',
      '.pdf', '.doc', '.docx', '.xls', '.xlsx',
      '.zip', '.tar', '.gz', '.exe', '.bin',
      '.woff', '.woff2', '.ttf', '.eot'
    ];

    return binaryExtensions.includes(extension.toLowerCase());
  }

  updateMetrics(metrics, fileInfo) {
    metrics.totalFiles++;
    metrics.totalLines += fileInfo.lines;
    
    const language = fileInfo.language;
    metrics.languages.set(language, (metrics.languages.get(language) || 0) + 1);
  }

  extractPatterns(patterns, fileInfo) {
    // Update import patterns
    for (const imp of fileInfo.imports) {
      patterns.imports.set(imp.module, (patterns.imports.get(imp.module) || 0) + 1);
    }

    // Update export patterns
    for (const exp of fileInfo.exports) {
      patterns.exports.set(exp.name, (patterns.exports.get(exp.name) || 0) + 1);
    }

    // Update function patterns
    for (const func of fileInfo.functions) {
      patterns.functions.set(func.name, (patterns.functions.get(func.name) || 0) + 1);
    }

    // Update class patterns
    for (const cls of fileInfo.classes) {
      patterns.classes.set(cls.name, (patterns.classes.get(cls.name) || 0) + 1);
    }

    // Update component patterns
    for (const comp of fileInfo.components) {
      patterns.components.set(comp.name, (patterns.components.get(comp.name) || 0) + 1);
    }
  }

  detectTechnologies(technologies, fileInfo) {
    // Detect based on file extensions
    const techMap = {
      '.jsx': 'React',
      '.tsx': 'React',
      '.vue': 'Vue.js',
      '.svelte': 'Svelte',
      '.ts': 'TypeScript',
      '.py': 'Python',
      '.java': 'Java',
      '.go': 'Go',
      '.rs': 'Rust',
      '.php': 'PHP'
    };

    if (techMap[fileInfo.extension]) {
      technologies.add(techMap[fileInfo.extension]);
    }

    // Detect based on imports
    for (const imp of fileInfo.imports) {
      if (imp.module.startsWith('react')) technologies.add('React');
      if (imp.module.startsWith('vue')) technologies.add('Vue.js');
      if (imp.module.startsWith('angular')) technologies.add('Angular');
      if (imp.module.startsWith('express')) technologies.add('Express.js');
      if (imp.module.startsWith('mongoose')) technologies.add('MongoDB');
    }
  }

  extractDirectoryStructure(files) {
    const directories = new Set();
    
    for (const file of files) {
      let dir = path.dirname(file.path);
      while (dir !== '.' && dir !== '/') {
        directories.add(dir);
        dir = path.dirname(dir);
      }
    }

    return Array.from(directories).sort();
  }

  async extractDependencies() {
    const dependencies = {};
    
    try {
      // Check package.json
      const packageJsonPath = path.join(this.projectPath, 'package.json');
      const packageJson = JSON.parse(await fs.readFile(packageJsonPath, 'utf8'));
      
      dependencies.npm = {
        dependencies: packageJson.dependencies || {},
        devDependencies: packageJson.devDependencies || {},
        scripts: packageJson.scripts || {}
      };
    } catch (error) {
      // No package.json found
    }

    try {
      // Check requirements.txt
      const requirementsPath = path.join(this.projectPath, 'requirements.txt');
      const requirements = await fs.readFile(requirementsPath, 'utf8');
      dependencies.python = requirements.split('\n').filter(line => line.trim());
    } catch (error) {
      // No requirements.txt found
    }

    return dependencies;
  }

  // Performance optimization methods
  async loadLastScanData() {
    try {
      const cacheFile = path.join(this.projectPath, '.devai', 'scan-cache.json');
      const data = await fs.readFile(cacheFile, 'utf8');
      return JSON.parse(data);
    } catch (error) {
      return null;
    }
  }

  async shouldUseIncrementalScan(lastScanData) {
    // Use incremental if last scan was less than 1 hour ago and we have valid cache
    const oneHourAgo = Date.now() - (60 * 60 * 1000);
    const lastScanTime = new Date(lastScanData.scanTime).getTime();
    
    return lastScanTime > oneHourAgo && lastScanData.files && lastScanData.files.length > 0;
  }

  async getChangedFiles(lastScanData, currentFiles) {
    const changedFiles = [];
    const lastScanTime = new Date(lastScanData.scanTime);
    
    for (const filePath of currentFiles) {
      try {
        const fullPath = path.join(this.projectPath, filePath);
        const stats = await fs.stat(fullPath);
        
        // Include if file is newer than last scan or not in cache
        const lastFileData = lastScanData.files.find(f => f.path === filePath);
        if (!lastFileData || stats.mtime > lastScanTime) {
          changedFiles.push(filePath);
        }
      } catch (error) {
        // If we can't stat the file, include it to be safe
        changedFiles.push(filePath);
      }
    }

    return changedFiles;
  }

  async scanFilesInParallel(files, concurrency = 5) {
    const results = [];
    
    // Process files in batches for controlled parallelism
    for (let i = 0; i < files.length; i += concurrency) {
      const batch = files.slice(i, i + concurrency);
      const batchPromises = batch.map(file => this.scanFile(file).catch(error => {
        console.warn(`Warning: Could not scan ${file}:`, error.message);
        return null;
      }));
      
      const batchResults = await Promise.all(batchPromises);
      results.push(...batchResults.filter(result => result !== null));
      
      // Progress indicator for large scans
      if (files.length > 50 && i % 20 === 0) {
        console.log(`📊 Scanned ${Math.min(i + concurrency, files.length)}/${files.length} files...`);
      }
    }
    
    return results;
  }

  async mergeWithCachedData(newData, cachedData) {
    // Start with cached data and update with new results
    const merged = { ...cachedData, ...newData };
    
    // Merge file arrays (new files override cached ones by path)
    const cachedFiles = cachedData.files || [];
    const newFiles = newData.files || [];
    
    const mergedFiles = [...cachedFiles];
    
    // Update or add new files
    for (const newFile of newFiles) {
      const existingIndex = mergedFiles.findIndex(f => f.path === newFile.path);
      if (existingIndex >= 0) {
        mergedFiles[existingIndex] = newFile;
      } else {
        mergedFiles.push(newFile);
      }
    }
    
    merged.files = mergedFiles;
    
    // Save cache for next incremental scan
    await this.saveScanCache(merged);
    
    return merged;
  }

  async saveScanCache(scanData) {
    try {
      const cacheDir = path.join(this.projectPath, '.devai');
      const cacheFile = path.join(cacheDir, 'scan-cache.json');
      
      // Ensure cache directory exists
      try {
        await fs.access(cacheDir);
      } catch {
        await fs.mkdir(cacheDir, { recursive: true });
      }
      
      // Save lightweight cache (exclude large content)
      const cacheData = {
        ...scanData,
        files: scanData.files.map(f => ({
          ...f,
          content: f.content?.length > 1000 ? '[Large content cached]' : f.content
        }))
      };
      
      await fs.writeFile(cacheFile, JSON.stringify(cacheData, null, 2));
    } catch (error) {
      console.warn('Warning: Could not save scan cache:', error.message);
    }
  }
}