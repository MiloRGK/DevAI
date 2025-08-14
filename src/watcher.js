import chokidar from 'chokidar';
import { EventEmitter } from 'events';
import path from 'path';

export class FileWatcher extends EventEmitter {
  constructor(projectPath, options = {}) {
    super();
    this.projectPath = projectPath;
    this.options = {
      ignoreInitial: true,
      ignored: [
        '**/node_modules/**',
        '**/.git/**',
        '**/dist/**',
        '**/build/**',
        '**/.devai/**',
        '**/*.log',
        '**/.DS_Store',
        '**/coverage/**',
        '**/.nyc_output/**',
        '**/*.min.js',
        '**/*.bundle.js',
        ...options.ignored || []
      ],
      ...options
    };
    this.watcher = null;
    this.isWatching = false;
    this.debounceMap = new Map();
    this.debounceDelay = options.debounceDelay || 300;
  }

  start() {
    if (this.isWatching) {
      console.warn('FileWatcher is already running');
      return;
    }

    this.watcher = chokidar.watch(this.projectPath, this.options);

    this.watcher
      .on('add', (filePath) => this.handleFileEvent(filePath, 'add'))
      .on('change', (filePath) => this.handleFileEvent(filePath, 'change'))
      .on('unlink', (filePath) => this.handleFileEvent(filePath, 'unlink'))
      .on('addDir', (dirPath) => this.handleFileEvent(dirPath, 'addDir'))
      .on('unlinkDir', (dirPath) => this.handleFileEvent(dirPath, 'unlinkDir'))
      .on('error', (error) => this.emit('error', error))
      .on('ready', () => {
        this.isWatching = true;
        this.emit('ready');
        console.log('📁 File watcher initialized and ready');
      });

    return this;
  }

  stop() {
    if (this.watcher) {
      this.watcher.close();
      this.watcher = null;
      this.isWatching = false;
      this.debounceMap.clear();
      console.log('📁 File watcher stopped');
    }
  }

  handleFileEvent(filePath, eventType) {
    const relativePath = path.relative(this.projectPath, filePath);
    
    // Skip if the file should be ignored
    if (this.shouldIgnoreFile(relativePath)) {
      return;
    }

    // Debounce rapid file changes
    this.debounceFileEvent(relativePath, eventType);
  }

  debounceFileEvent(filePath, eventType) {
    const key = `${filePath}:${eventType}`;
    
    // Clear existing timeout for this file/event combination
    if (this.debounceMap.has(key)) {
      clearTimeout(this.debounceMap.get(key));
    }

    // Set new timeout
    const timeout = setTimeout(() => {
      this.debounceMap.delete(key);
      this.processFileEvent(filePath, eventType);
    }, this.debounceDelay);

    this.debounceMap.set(key, timeout);
  }

  processFileEvent(filePath, eventType) {
    const eventInfo = {
      path: filePath,
      fullPath: path.join(this.projectPath, filePath),
      type: eventType,
      timestamp: new Date().toISOString(),
      extension: path.extname(filePath),
      isDirectory: eventType === 'addDir' || eventType === 'unlinkDir'
    };

    // Add context about the change
    eventInfo.context = this.analyzeFileContext(filePath, eventType);

    // Emit the processed event
    this.emit('change', filePath, eventType, eventInfo);
    
    // Emit specific event types for more granular listening
    this.emit(eventType, filePath, eventInfo);

    // Log the event with context
    this.logFileEvent(eventInfo);
  }

  analyzeFileContext(filePath, eventType) {
    const context = {
      category: this.categorizeFile(filePath),
      priority: this.calculatePriority(filePath, eventType),
      affectedSystems: this.identifyAffectedSystems(filePath),
      suggestedActions: this.suggestActions(filePath, eventType)
    };

    return context;
  }

  categorizeFile(filePath) {
    const extension = path.extname(filePath);
    const basename = path.basename(filePath);
    const dirname = path.dirname(filePath);

    // Configuration files
    if (['package.json', 'tsconfig.json', 'webpack.config.js', '.env'].includes(basename) ||
        basename.startsWith('.') && ['gitignore', 'eslintrc', 'prettierrc'].some(c => basename.includes(c))) {
      return 'configuration';
    }

    // Test files
    if (filePath.includes('test') || filePath.includes('spec') || filePath.includes('__tests__')) {
      return 'test';
    }

    // Source code
    if (['.js', '.jsx', '.ts', '.tsx', '.py', '.java', '.go', '.rs'].includes(extension)) {
      if (dirname.includes('components')) return 'component';
      if (dirname.includes('utils') || dirname.includes('helpers')) return 'utility';
      if (dirname.includes('services')) return 'service';
      if (dirname.includes('api')) return 'api';
      if (basename.includes('index')) return 'entry-point';
      return 'source-code';
    }

    // Documentation
    if (['.md', '.txt', '.rst'].includes(extension)) {
      return 'documentation';
    }

    // Assets
    if (['.css', '.scss', '.sass', '.less'].includes(extension)) {
      return 'stylesheet';
    }

    if (['.png', '.jpg', '.jpeg', '.gif', '.svg', '.ico'].includes(extension)) {
      return 'asset';
    }

    return 'other';
  }

  calculatePriority(filePath, eventType) {
    let priority = 1; // Default priority

    // High priority files
    const highPriorityFiles = ['package.json', 'index.js', 'index.ts', 'main.js', 'main.ts', 'app.js', 'app.ts'];
    if (highPriorityFiles.some(file => filePath.endsWith(file))) {
      priority = 3;
    }

    // Configuration files are medium-high priority
    const configFiles = ['tsconfig.json', 'webpack.config.js', '.env'];
    if (configFiles.some(file => filePath.endsWith(file))) {
      priority = 2.5;
    }

    // Source code changes are medium priority
    const sourceExtensions = ['.js', '.jsx', '.ts', '.tsx', '.py'];
    if (sourceExtensions.some(ext => filePath.endsWith(ext))) {
      priority = 2;
    }

    // Test files are lower priority for immediate context updates
    if (filePath.includes('test') || filePath.includes('spec')) {
      priority = 1.5;
    }

    // Deletions might be more significant
    if (eventType === 'unlink') {
      priority += 0.5;
    }

    return Math.min(priority, 3); // Cap at 3
  }

  identifyAffectedSystems(filePath) {
    const systems = [];
    
    if (filePath.includes('components')) systems.push('UI Components');
    if (filePath.includes('api') || filePath.includes('services')) systems.push('Backend Services');
    if (filePath.includes('utils') || filePath.includes('helpers')) systems.push('Utilities');
    if (filePath.includes('test')) systems.push('Testing');
    if (filePath.includes('config')) systems.push('Configuration');
    if (filePath.endsWith('package.json')) systems.push('Dependencies', 'Build System');
    if (filePath.includes('styles') || filePath.endsWith('.css') || filePath.endsWith('.scss')) systems.push('Styling');

    return systems.length > 0 ? systems : ['General'];
  }

  suggestActions(filePath, eventType) {
    const actions = [];
    const category = this.categorizeFile(filePath);

    switch (eventType) {
      case 'add':
        actions.push('analyze-new-file', 'update-imports-map');
        if (category === 'component') actions.push('update-component-registry');
        if (category === 'configuration') actions.push('validate-config', 'update-build-rules');
        if (category === 'test') actions.push('update-test-coverage');
        break;

      case 'change':
        actions.push('re-analyze-file', 'update-dependencies');
        if (category === 'source-code') actions.push('check-syntax', 'update-complexity-metrics');
        if (category === 'configuration') actions.push('validate-config', 'regenerate-build-cache');
        if (category === 'component') actions.push('update-component-props');
        break;

      case 'unlink':
        actions.push('remove-from-index', 'check-dangling-imports');
        if (category === 'component') actions.push('update-component-registry');
        if (category === 'source-code') actions.push('find-dependent-files');
        break;

      case 'addDir':
        actions.push('analyze-directory-structure', 'update-path-mappings');
        break;

      case 'unlinkDir':
        actions.push('cleanup-directory-references', 'update-path-mappings');
        break;
    }

    return actions;
  }

  shouldIgnoreFile(filePath) {
    // Additional custom ignore logic
    const ignorePatterns = [
      /\.tmp$/,
      /\.temp$/,
      /~$/,
      /\.swp$/,
      /\.swo$/,
      /^\./,  // Hidden files at root
      /node_modules/,
      /\.git/
    ];

    return ignorePatterns.some(pattern => pattern.test(filePath));
  }

  logFileEvent(eventInfo) {
    const { path: filePath, type, context, timestamp } = eventInfo;
    const priorityIndicator = '●'.repeat(Math.ceil(context.priority));
    const systemsText = context.affectedSystems.join(', ');
    
    console.log(`${priorityIndicator} [${type.toUpperCase()}] ${filePath}`);
    console.log(`   └─ ${context.category} | ${systemsText} | ${timestamp.split('T')[1].split('.')[0]}`);
    
    if (context.priority >= 2.5) {
      console.log(`   └─ High priority change detected - consider full re-analysis`);
    }
  }

  // Public methods for external integration
  addIgnorePattern(pattern) {
    if (!this.options.ignored.includes(pattern)) {
      this.options.ignored.push(pattern);
    }
  }

  removeIgnorePattern(pattern) {
    const index = this.options.ignored.indexOf(pattern);
    if (index > -1) {
      this.options.ignored.splice(index, 1);
    }
  }

  getWatchedFiles() {
    return this.watcher ? this.watcher.getWatched() : {};
  }

  isFileWatched(filePath) {
    if (!this.watcher) return false;
    const watched = this.getWatchedFiles();
    const dir = path.dirname(filePath);
    const filename = path.basename(filePath);
    return watched[dir] && watched[dir].includes(filename);
  }

  // Batch processing for multiple rapid changes
  enableBatchMode(batchWindow = 1000) {
    this.batchMode = true;
    this.batchWindow = batchWindow;
    this.batchQueue = [];
    this.batchTimeout = null;
  }

  disableBatchMode() {
    this.batchMode = false;
    if (this.batchTimeout) {
      clearTimeout(this.batchTimeout);
      this.processBatch();
    }
  }

  processBatch() {
    if (this.batchQueue.length > 0) {
      this.emit('batch', this.batchQueue);
      this.batchQueue = [];
    }
    this.batchTimeout = null;
  }

  // Health monitoring
  getStats() {
    return {
      isWatching: this.isWatching,
      watchedCount: Object.keys(this.getWatchedFiles()).length,
      debounceQueueSize: this.debounceMap.size,
      options: this.options
    };
  }
}