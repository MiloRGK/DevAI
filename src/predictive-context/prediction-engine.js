import { EventEmitter } from 'events';
import fs from 'fs/promises';
import path from 'path';

export class PredictiveContextEngine extends EventEmitter {
  constructor(options = {}) {
    super();
    
    this.projectPath = options.projectPath;
    this.outputDir = options.outputDir || path.join(this.projectPath, '.devai');
    this.learningEnabled = options.learningEnabled !== false;
    
    // Prediction models
    this.intentionModel = new IntentionPredictor();
    this.contextModel = new ContextPredictor(); 
    this.patternModel = new PatternPredictor();
    
    // Historical data
    this.interactionHistory = [];
    this.fileChangeHistory = [];
    this.contextUsageHistory = [];
    
    // Prediction cache
    this.predictionCache = new Map();
    this.cacheTimeout = 5 * 60 * 1000; // 5 minutes
    
    // Learning parameters
    this.confidenceThreshold = options.confidenceThreshold || 0.75;
    this.maxHistorySize = options.maxHistorySize || 1000;
    
    // Feature extractors
    this.featureExtractors = {
      temporal: new TemporalFeatureExtractor(),
      semantic: new SemanticFeatureExtractor(),
      structural: new StructuralFeatureExtractor(),
      behavioral: new BehavioralFeatureExtractor()
    };
  }

  // Main prediction methods
  async predictNextAction(currentContext) {
    const cacheKey = `next_action_${JSON.stringify(currentContext).slice(0, 100)}`;
    const cached = this.getCachedPrediction(cacheKey);
    if (cached) return cached;

    const features = await this.extractFeatures(currentContext);
    const predictions = {
      nextFileToEdit: await this.predictNextFile(features),
      nextComponent: await this.predictNextComponent(features),
      nextFunction: await this.predictNextFunction(features),
      nextImport: await this.predictNextImport(features),
      contextNeeds: await this.predictContextNeeds(features)
    };

    const confidence = this.calculateOverallConfidence(predictions);
    const result = { predictions, confidence, features };
    
    this.cachePrediction(cacheKey, result);
    
    this.emit('predictionMade', {
      type: 'nextAction',
      predictions,
      confidence,
      timestamp: new Date().toISOString()
    });

    return result;
  }

  async predictContextNeeds(features) {
    const predictions = [];
    
    // Predict based on current activity
    const currentActivity = this.analyzeCurrentActivity(features);
    
    switch (currentActivity.type) {
      case 'component_creation':
        predictions.push({
          type: 'component_patterns',
          reason: 'Creating component - need similar component examples',
          confidence: 0.85,
          suggestedContext: await this.getComponentPatterns()
        });
        break;
        
      case 'api_development':
        predictions.push({
          type: 'api_patterns',
          reason: 'Working on API - need endpoint and middleware patterns',
          confidence: 0.80,
          suggestedContext: await this.getAPIPatterns()
        });
        break;
        
      case 'testing':
        predictions.push({
          type: 'test_patterns',
          reason: 'Writing tests - need testing conventions and examples',
          confidence: 0.75,
          suggestedContext: await this.getTestPatterns()
        });
        break;
        
      case 'refactoring':
        predictions.push({
          type: 'architecture_patterns',
          reason: 'Refactoring detected - need architectural guidance',
          confidence: 0.70,
          suggestedContext: await this.getArchitecturalPatterns()
        });
        break;
    }

    // Predict based on missing context patterns
    const missingPatterns = await this.identifyMissingPatterns(features);
    predictions.push(...missingPatterns);

    return predictions.sort((a, b) => b.confidence - a.confidence);
  }

  async predictOptimalContextSize(aiTool, taskType) {
    const historicalData = this.getHistoricalContextUsage(aiTool, taskType);
    
    const optimalSize = this.contextModel.predictOptimalSize({
      aiTool,
      taskType,
      historicalData,
      currentCodebase: await this.getCurrentCodebaseMetrics()
    });

    return {
      recommendedTokens: optimalSize.tokens,
      contextSections: optimalSize.sections,
      priorityOrder: optimalSize.priorityOrder,
      reasoning: optimalSize.reasoning,
      confidence: optimalSize.confidence
    };
  }

  async predictTeamConflicts(memberContexts) {
    const conflicts = [];
    const patterns = new Map();
    
    // Analyze pattern differences between team members
    for (const [memberId, context] of Object.entries(memberContexts)) {
      for (const [patternType, patternData] of Object.entries(context.patterns || {})) {
        if (!patterns.has(patternType)) {
          patterns.set(patternType, new Map());
        }
        patterns.get(patternType).set(memberId, patternData);
      }
    }

    // Predict conflicts based on pattern divergence
    for (const [patternType, memberPatterns] of patterns) {
      const divergence = this.calculatePatternDivergence(memberPatterns);
      
      if (divergence.score > 0.6) {
        conflicts.push({
          type: patternType,
          severity: this.mapDivergenceToSeverity(divergence.score),
          affectedMembers: divergence.outliers,
          resolution: await this.suggestConflictResolution(patternType, memberPatterns),
          confidence: divergence.confidence
        });
      }
    }

    return conflicts.sort((a, b) => b.severity - a.severity);
  }

  // Feature extraction
  async extractFeatures(currentContext) {
    const features = {
      temporal: await this.featureExtractors.temporal.extract(currentContext, this.interactionHistory),
      semantic: await this.featureExtractors.semantic.extract(currentContext),
      structural: await this.featureExtractors.structural.extract(currentContext, this.projectPath),
      behavioral: await this.featureExtractors.behavioral.extract(this.interactionHistory)
    };

    return features;
  }

  // Intent prediction
  async predictUserIntent(partialQuery, context) {
    const features = {
      queryFeatures: this.analyzeQuery(partialQuery),
      contextFeatures: await this.extractContextFeatures(context),
      temporalFeatures: this.extractTemporalFeatures(),
      behavioralFeatures: this.extractBehavioralFeatures()
    };

    const intentPredictions = await this.intentionModel.predict(features);
    
    return {
      intents: intentPredictions.intents.map(intent => ({
        type: intent.type,
        confidence: intent.confidence,
        suggestedCompletion: intent.completion,
        contextRecommendation: intent.contextRec
      })),
      primaryIntent: intentPredictions.primary,
      confidence: intentPredictions.confidence
    };
  }

  // Learning and adaptation
  async learnFromInteraction(interaction) {
    if (!this.learningEnabled) return;

    // Add to history
    this.interactionHistory.push({
      ...interaction,
      timestamp: new Date().toISOString(),
      features: await this.extractFeatures(interaction.context)
    });

    // Trim history if too large
    if (this.interactionHistory.length > this.maxHistorySize) {
      this.interactionHistory = this.interactionHistory.slice(-this.maxHistorySize);
    }

    // Update models
    await this.updatePredictionModels(interaction);

    // Invalidate relevant cache entries
    this.invalidateCache(['next_action', 'context_needs', 'intent']);
  }

  async updatePredictionModels(interaction) {
    const { success, quality, context, userFeedback } = interaction;
    
    // Update intention model if we have feedback
    if (userFeedback && userFeedback.actualIntent) {
      this.intentionModel.updateModel(context, userFeedback.actualIntent, success);
    }

    // Update context model based on usage effectiveness
    if (quality && quality.contextRelevance) {
      this.contextModel.updateModel(context, quality.contextRelevance);
    }

    // Update pattern model based on successful patterns
    if (success && interaction.patterns) {
      this.patternModel.updateModel(interaction.patterns, success);
    }

    // Save updated models
    await this.saveModels();
  }

  // Prediction helper methods
  async predictNextFile(features) {
    const { temporal, structural, behavioral } = features;
    
    // Recent file pattern
    const recentFiles = temporal.recentFiles || [];
    const fileTransitions = this.analyzeFileTransitions(recentFiles);
    
    // Structural patterns
    const relatedFiles = await this.findRelatedFiles(structural.currentFile, structural.projectStructure);
    
    // Behavioral patterns
    const userFilePatterns = this.extractUserFilePatterns(behavioral);
    
    // Combine predictions
    const predictions = [];
    
    // File transition prediction
    if (fileTransitions.nextFile) {
      predictions.push({
        file: fileTransitions.nextFile,
        reason: 'Recent transition pattern',
        confidence: fileTransitions.confidence,
        type: 'transition'
      });
    }
    
    // Related file prediction
    relatedFiles.forEach(file => {
      predictions.push({
        file: file.path,
        reason: file.relationship,
        confidence: file.confidence,
        type: 'related'
      });
    });
    
    // User pattern prediction
    userFilePatterns.forEach(pattern => {
      predictions.push({
        file: pattern.file,
        reason: 'User behavior pattern',
        confidence: pattern.confidence,
        type: 'behavioral'
      });
    });
    
    return predictions.sort((a, b) => b.confidence - a.confidence).slice(0, 5);
  }

  async predictNextComponent(features) {
    const predictions = [];
    
    // Analyze current component context
    const currentComponent = features.structural.currentComponent;
    if (currentComponent) {
      // Predict child components
      const childPredictions = await this.predictChildComponents(currentComponent);
      predictions.push(...childPredictions);
      
      // Predict sibling components
      const siblingPredictions = await this.predictSiblingComponents(currentComponent);
      predictions.push(...siblingPredictions);
    }
    
    // Predict based on incomplete patterns
    const incompletePredictions = await this.predictIncompleteComponents(features);
    predictions.push(...incompletePredictions);
    
    return predictions.sort((a, b) => b.confidence - a.confidence).slice(0, 5);
  }

  async predictNextFunction(features) {
    const predictions = [];
    
    // Helper function predictions
    const helperPredictions = await this.predictHelperFunctions(features);
    predictions.push(...helperPredictions);
    
    // Event handler predictions  
    const eventHandlerPredictions = await this.predictEventHandlers(features);
    predictions.push(...eventHandlerPredictions);
    
    // Utility function predictions
    const utilityPredictions = await this.predictUtilityFunctions(features);
    predictions.push(...utilityPredictions);
    
    return predictions.sort((a, b) => b.confidence - a.confidence).slice(0, 5);
  }

  async predictNextImport(features) {
    const predictions = [];
    
    // Predict based on current file analysis
    const currentFile = features.structural.currentFile;
    if (currentFile) {
      const usageAnalysis = await this.analyzeCurrentFileUsage(currentFile);
      
      // Predict missing imports based on usage
      const missingImports = this.detectMissingImports(usageAnalysis);
      predictions.push(...missingImports.map(imp => ({
        import: imp.module,
        reason: `Used but not imported: ${imp.usage}`,
        confidence: imp.confidence,
        type: 'missing'
      })));
      
      // Predict likely imports based on patterns
      const patternImports = await this.predictImportsFromPatterns(usageAnalysis);
      predictions.push(...patternImports);
    }
    
    return predictions.sort((a, b) => b.confidence - a.confidence).slice(0, 5);
  }

  // Analysis methods
  analyzeCurrentActivity(features) {
    const { temporal, structural, behavioral } = features;
    
    // Analyze recent file changes
    const recentChanges = temporal.recentChanges || [];
    const fileTypes = recentChanges.map(change => this.getFileType(change.file));
    
    // Detect patterns in changes
    if (fileTypes.includes('component') && recentChanges.length > 2) {
      return { type: 'component_creation', confidence: 0.8 };
    }
    
    if (fileTypes.includes('test') || recentChanges.some(c => c.file.includes('test'))) {
      return { type: 'testing', confidence: 0.85 };
    }
    
    if (fileTypes.includes('api') || recentChanges.some(c => c.file.includes('api'))) {
      return { type: 'api_development', confidence: 0.8 };
    }
    
    // Analyze code complexity changes
    if (structural.complexityIncrease > 20) {
      return { type: 'feature_development', confidence: 0.75 };
    }
    
    if (structural.complexityDecrease > 10) {
      return { type: 'refactoring', confidence: 0.7 };
    }
    
    return { type: 'general_development', confidence: 0.5 };
  }

  async identifyMissingPatterns(features) {
    const missing = [];
    const { structural } = features;
    
    // Check for missing error handling
    if (structural.hasAsyncCode && !structural.hasErrorHandling) {
      missing.push({
        type: 'error_handling',
        reason: 'Async code without error handling detected',
        confidence: 0.8,
        suggestedContext: await this.getErrorHandlingPatterns()
      });
    }
    
    // Check for missing type definitions
    if (structural.hasTypeScript && structural.missingTypes > 3) {
      missing.push({
        type: 'type_definitions',
        reason: 'TypeScript usage with missing type definitions',
        confidence: 0.75,
        suggestedContext: await this.getTypePatterns()
      });
    }
    
    // Check for missing documentation
    if (structural.publicFunctions > 5 && structural.documentedFunctions < structural.publicFunctions * 0.5) {
      missing.push({
        type: 'documentation',
        reason: 'Many public functions lack documentation',
        confidence: 0.7,
        suggestedContext: await this.getDocumentationPatterns()
      });
    }
    
    return missing;
  }

  calculatePatternDivergence(memberPatterns) {
    const patterns = Array.from(memberPatterns.values());
    if (patterns.length < 2) return { score: 0, confidence: 0 };
    
    let totalDivergence = 0;
    let comparisons = 0;
    const outliers = [];
    
    // Compare each pattern with every other pattern
    for (let i = 0; i < patterns.length; i++) {
      for (let j = i + 1; j < patterns.length; j++) {
        const divergence = this.calculateSinglePatternDivergence(patterns[i], patterns[j]);
        totalDivergence += divergence;
        comparisons++;
        
        if (divergence > 0.8) {
          outliers.push([i, j]);
        }
      }
    }
    
    const avgDivergence = comparisons > 0 ? totalDivergence / comparisons : 0;
    
    return {
      score: avgDivergence,
      outliers: outliers.map(([i, j]) => [
        this.getMemberIdFromIndex(memberPatterns, i),
        this.getMemberIdFromIndex(memberPatterns, j)
      ]),
      confidence: Math.min(comparisons / 10, 1) // Higher confidence with more comparisons
    };
  }

  calculateSinglePatternDivergence(pattern1, pattern2) {
    if (typeof pattern1 !== 'object' || typeof pattern2 !== 'object') {
      return pattern1 === pattern2 ? 0 : 1;
    }
    
    const keys1 = Object.keys(pattern1);
    const keys2 = Object.keys(pattern2);
    const allKeys = new Set([...keys1, ...keys2]);
    
    let divergence = 0;
    for (const key of allKeys) {
      const val1 = pattern1[key];
      const val2 = pattern2[key];
      
      if (val1 === undefined || val2 === undefined) {
        divergence += 0.5; // Missing key
      } else if (typeof val1 === 'number' && typeof val2 === 'number') {
        divergence += Math.abs(val1 - val2) / Math.max(val1, val2, 1);
      } else if (val1 !== val2) {
        divergence += 1;
      }
    }
    
    return Math.min(divergence / allKeys.size, 1);
  }

  async suggestConflictResolution(patternType, memberPatterns) {
    const resolutionStrategies = {
      naming_conventions: 'Establish team naming standards document',
      import_style: 'Configure ESLint/Prettier for consistent imports',
      component_structure: 'Create component templates and guidelines',
      error_handling: 'Standardize error handling patterns across team'
    };
    
    const baseStrategy = resolutionStrategies[patternType] || 'Schedule team discussion to align patterns';
    
    // Analyze which pattern is most common
    const patterns = Array.from(memberPatterns.values());
    const mostCommon = this.findMostCommonPattern(patterns);
    
    return {
      strategy: baseStrategy,
      recommendedPattern: mostCommon.pattern,
      adoption: mostCommon.adoption,
      steps: [
        'Identify team consensus on preferred pattern',
        'Document the agreed-upon standard', 
        'Update existing code gradually',
        'Add linting rules to enforce standard'
      ]
    };
  }

  // Cache management
  getCachedPrediction(key) {
    const cached = this.predictionCache.get(key);
    if (cached && Date.now() - cached.timestamp < this.cacheTimeout) {
      return cached.data;
    }
    this.predictionCache.delete(key);
    return null;
  }
  
  cachePrediction(key, data) {
    this.predictionCache.set(key, {
      data,
      timestamp: Date.now()
    });
  }
  
  invalidateCache(patterns) {
    const keys = Array.from(this.predictionCache.keys());
    keys.forEach(key => {
      if (patterns.some(pattern => key.includes(pattern))) {
        this.predictionCache.delete(key);
      }
    });
  }

  // Model persistence
  async saveModels() {
    const modelsDir = path.join(this.outputDir, 'models');
    await fs.mkdir(modelsDir, { recursive: true });
    
    const models = {
      intention: this.intentionModel.serialize(),
      context: this.contextModel.serialize(),
      pattern: this.patternModel.serialize()
    };
    
    await fs.writeFile(
      path.join(modelsDir, 'prediction-models.json'),
      JSON.stringify(models, null, 2)
    );
  }
  
  async loadModels() {
    try {
      const modelsPath = path.join(this.outputDir, 'models', 'prediction-models.json');
      const modelsData = JSON.parse(await fs.readFile(modelsPath, 'utf8'));
      
      this.intentionModel.deserialize(modelsData.intention);
      this.contextModel.deserialize(modelsData.context);
      this.patternModel.deserialize(modelsData.pattern);
    } catch (error) {
      console.warn('Could not load prediction models, using defaults:', error.message);
    }
  }

  // Utility methods
  calculateOverallConfidence(predictions) {
    const confidences = Object.values(predictions)
      .flat()
      .map(p => p.confidence || 0)
      .filter(c => c > 0);
    
    if (confidences.length === 0) return 0;
    
    return confidences.reduce((sum, conf) => sum + conf, 0) / confidences.length;
  }
  
  mapDivergenceToSeverity(score) {
    if (score > 0.8) return 'high';
    if (score > 0.5) return 'medium';
    return 'low';
  }
  
  getMemberIdFromIndex(memberPatterns, index) {
    return Array.from(memberPatterns.keys())[index];
  }
  
  findMostCommonPattern(patterns) {
    // Simplified - find pattern that appears most frequently
    const patternCounts = new Map();
    
    patterns.forEach(pattern => {
      const key = JSON.stringify(pattern);
      patternCounts.set(key, (patternCounts.get(key) || 0) + 1);
    });
    
    const mostCommon = Array.from(patternCounts.entries())
      .sort((a, b) => b[1] - a[1])[0];
    
    return {
      pattern: JSON.parse(mostCommon[0]),
      adoption: mostCommon[1] / patterns.length
    };
  }

  // Cleanup
  dispose() {
    this.predictionCache.clear();
    this.interactionHistory = [];
    this.fileChangeHistory = [];
    this.contextUsageHistory = [];
  }
}

// Helper predictor classes
class IntentionPredictor {
  constructor() {
    this.patterns = new Map();
  }
  
  async predict(features) {
    // Simplified intention prediction
    return {
      intents: [
        { type: 'code_generation', confidence: 0.7, completion: 'Generate code', contextRec: 'patterns' },
        { type: 'explanation', confidence: 0.6, completion: 'Explain code', contextRec: 'documentation' },
        { type: 'refactoring', confidence: 0.5, completion: 'Refactor code', contextRec: 'architecture' }
      ],
      primary: 'code_generation',
      confidence: 0.7
    };
  }
  
  updateModel(context, actualIntent, success) {
    // Update model based on actual user intent
    const key = this.generateContextKey(context);
    if (!this.patterns.has(key)) {
      this.patterns.set(key, { intents: new Map(), total: 0 });
    }
    
    const pattern = this.patterns.get(key);
    pattern.intents.set(actualIntent, (pattern.intents.get(actualIntent) || 0) + (success ? 1 : 0.5));
    pattern.total++;
  }
  
  generateContextKey(context) {
    return `${context.fileType}_${context.complexity}_${context.recentAction}`;
  }
  
  serialize() {
    return Object.fromEntries(
      Array.from(this.patterns.entries()).map(([key, value]) => [
        key,
        { intents: Object.fromEntries(value.intents), total: value.total }
      ])
    );
  }
  
  deserialize(data) {
    this.patterns = new Map(
      Object.entries(data).map(([key, value]) => [
        key,
        { intents: new Map(Object.entries(value.intents)), total: value.total }
      ])
    );
  }
}

class ContextPredictor {
  constructor() {
    this.sizeOptimizations = new Map();
  }
  
  predictOptimalSize(params) {
    const { aiTool, taskType, historicalData } = params;
    const key = `${aiTool}_${taskType}`;
    
    // Return default if no historical data
    if (!historicalData || historicalData.length === 0) {
      return this.getDefaultOptimization(aiTool);
    }
    
    // Analyze successful interactions
    const successful = historicalData.filter(d => d.success);
    if (successful.length === 0) {
      return this.getDefaultOptimization(aiTool);
    }
    
    const avgTokens = successful.reduce((sum, d) => sum + d.tokensUsed, 0) / successful.length;
    const commonSections = this.findCommonSections(successful);
    
    return {
      tokens: Math.round(avgTokens),
      sections: commonSections,
      priorityOrder: this.calculatePriorityOrder(successful),
      reasoning: `Based on ${successful.length} successful interactions`,
      confidence: Math.min(successful.length / 10, 1)
    };
  }
  
  getDefaultOptimization(aiTool) {
    const defaults = {
      'claude': { tokens: 8000, sections: ['essential', 'patterns', 'rules'] },
      'gpt-4': { tokens: 6000, sections: ['essential', 'patterns'] },
      'codeium': { tokens: 3000, sections: ['essential'] },
      'tabnine': { tokens: 4000, sections: ['essential', 'patterns'] }
    };
    
    return defaults[aiTool] || defaults['claude'];
  }
  
  findCommonSections(interactions) {
    const sectionCounts = new Map();
    
    interactions.forEach(interaction => {
      (interaction.contextSections || []).forEach(section => {
        sectionCounts.set(section, (sectionCounts.get(section) || 0) + 1);
      });
    });
    
    return Array.from(sectionCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([section, _]) => section);
  }
  
  calculatePriorityOrder(interactions) {
    return ['essential', 'patterns', 'rules', 'architecture', 'examples'];
  }
  
  updateModel(context, relevanceScore) {
    // Update model based on context relevance
  }
  
  serialize() {
    return Object.fromEntries(this.sizeOptimizations);
  }
  
  deserialize(data) {
    this.sizeOptimizations = new Map(Object.entries(data));
  }
}

class PatternPredictor {
  constructor() {
    this.successfulPatterns = new Map();
  }
  
  updateModel(patterns, success) {
    patterns.forEach(pattern => {
      const key = JSON.stringify(pattern);
      if (!this.successfulPatterns.has(key)) {
        this.successfulPatterns.set(key, { count: 0, success: 0 });
      }
      
      const data = this.successfulPatterns.get(key);
      data.count++;
      if (success) data.success++;
    });
  }
  
  serialize() {
    return Object.fromEntries(this.successfulPatterns);
  }
  
  deserialize(data) {
    this.successfulPatterns = new Map(Object.entries(data));
  }
}

// Feature extractor classes
class TemporalFeatureExtractor {
  async extract(currentContext, history) {
    const now = Date.now();
    const recent = history.filter(h => now - new Date(h.timestamp).getTime() < 3600000); // Last hour
    
    return {
      recentFiles: recent.map(h => h.filePath).filter(Boolean),
      recentChanges: recent.map(h => ({ file: h.filePath, type: h.eventType })),
      timeOfDay: new Date().getHours(),
      dayOfWeek: new Date().getDay(),
      sessionDuration: this.calculateSessionDuration(history)
    };
  }
  
  calculateSessionDuration(history) {
    if (history.length < 2) return 0;
    
    const latest = new Date(history[history.length - 1].timestamp);
    const earliest = new Date(history[0].timestamp);
    
    return latest.getTime() - earliest.getTime();
  }
}

class SemanticFeatureExtractor {
  async extract(currentContext) {
    return {
      keywords: this.extractKeywords(currentContext),
      entities: this.extractEntities(currentContext),
      intentions: this.detectIntentions(currentContext)
    };
  }
  
  extractKeywords(context) {
    // Simple keyword extraction
    const text = JSON.stringify(context).toLowerCase();
    const keywords = text.match(/\b\w{4,}\b/g) || [];
    
    const counts = {};
    keywords.forEach(word => {
      counts[word] = (counts[word] || 0) + 1;
    });
    
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([word, count]) => ({ word, count }));
  }
  
  extractEntities(context) {
    // Simple entity extraction
    const entities = [];
    const text = JSON.stringify(context);
    
    // Find component names (PascalCase)
    const components = text.match(/\b[A-Z][a-zA-Z0-9]*Component\b/g) || [];
    entities.push(...components.map(c => ({ type: 'component', value: c })));
    
    // Find function names
    const functions = text.match(/\b[a-z][a-zA-Z0-9]*\(/g) || [];
    entities.push(...functions.map(f => ({ type: 'function', value: f.replace('(', '') })));
    
    return entities;
  }
  
  detectIntentions(context) {
    // Simple intention detection
    const intentions = [];
    const text = JSON.stringify(context).toLowerCase();
    
    if (text.includes('component') && text.includes('create')) {
      intentions.push({ type: 'create_component', confidence: 0.7 });
    }
    
    if (text.includes('test') && text.includes('write')) {
      intentions.push({ type: 'write_test', confidence: 0.6 });
    }
    
    if (text.includes('refactor') || text.includes('optimize')) {
      intentions.push({ type: 'refactor_code', confidence: 0.8 });
    }
    
    return intentions;
  }
}

class StructuralFeatureExtractor {
  async extract(currentContext, projectPath) {
    return {
      fileCount: currentContext.fileCount || 0,
      complexity: currentContext.complexity || 0,
      currentFile: currentContext.currentFile,
      currentComponent: this.extractCurrentComponent(currentContext),
      projectStructure: await this.analyzeProjectStructure(projectPath),
      hasAsyncCode: this.detectAsyncCode(currentContext),
      hasErrorHandling: this.detectErrorHandling(currentContext),
      hasTypeScript: this.detectTypeScript(currentContext),
      missingTypes: this.countMissingTypes(currentContext),
      publicFunctions: this.countPublicFunctions(currentContext),
      documentedFunctions: this.countDocumentedFunctions(currentContext)
    };
  }
  
  extractCurrentComponent(context) {
    // Extract current component being worked on
    return context.currentComponent || null;
  }
  
  async analyzeProjectStructure(projectPath) {
    // Simplified project structure analysis
    return {
      hasComponents: true,
      hasServices: true,
      hasUtils: true,
      hasSrc: true
    };
  }
  
  detectAsyncCode(context) {
    const text = JSON.stringify(context).toLowerCase();
    return text.includes('async') || text.includes('promise') || text.includes('await');
  }
  
  detectErrorHandling(context) {
    const text = JSON.stringify(context).toLowerCase();
    return text.includes('try') || text.includes('catch') || text.includes('error');
  }
  
  detectTypeScript(context) {
    return context.language === 'typescript' || context.hasTypes === true;
  }
  
  countMissingTypes(context) {
    return context.missingTypes || 0;
  }
  
  countPublicFunctions(context) {
    return context.publicFunctions || 0;
  }
  
  countDocumentedFunctions(context) {
    return context.documentedFunctions || 0;
  }
}

class BehavioralFeatureExtractor {
  async extract(history) {
    return {
      averageSessionLength: this.calculateAverageSessionLength(history),
      fileChangePatterns: this.analyzeFileChangePatterns(history),
      preferredFileTypes: this.extractPreferredFileTypes(history),
      workingHours: this.analyzeWorkingHours(history)
    };
  }
  
  calculateAverageSessionLength(history) {
    // Simplified calculation
    return history.length * 5; // Assume 5 minutes per interaction
  }
  
  analyzeFileChangePatterns(history) {
    const patterns = {};
    history.forEach(h => {
      if (h.filePath) {
        const ext = path.extname(h.filePath);
        patterns[ext] = (patterns[ext] || 0) + 1;
      }
    });
    return patterns;
  }
  
  extractPreferredFileTypes(history) {
    const types = this.analyzeFileChangePatterns(history);
    return Object.entries(types)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([type, count]) => ({ type, count }));
  }
  
  analyzeWorkingHours(history) {
    const hours = history.map(h => new Date(h.timestamp).getHours());
    const hourCounts = {};
    
    hours.forEach(hour => {
      hourCounts[hour] = (hourCounts[hour] || 0) + 1;
    });
    
    return hourCounts;
  }
}