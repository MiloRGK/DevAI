// Context Learning System - Learn from AI interactions and improve context
import fs from 'fs/promises';
import path from 'path';

export class ContextLearning {
  constructor(outputDir) {
    this.outputDir = outputDir;
    this.learningDataFile = path.join(outputDir, 'learning-data.json');
    this.feedbackFile = path.join(outputDir, 'ai-feedback.json');
    this.patterns = new Map();
    this.improvements = [];
  }

  // Track AI interaction patterns
  async trackInteraction(interaction) {
    const data = await this.loadLearningData();
    
    const interactionData = {
      timestamp: new Date().toISOString(),
      contextUsed: interaction.contextUsed,
      aiPlatform: interaction.aiPlatform || 'unknown',
      workType: interaction.workType || 'general',
      success: interaction.success || false,
      userFeedback: interaction.userFeedback,
      contextSize: interaction.contextSize || 0,
      responseQuality: interaction.responseQuality || 'unknown'
    };

    data.interactions.push(interactionData);
    
    // Keep only last 1000 interactions
    if (data.interactions.length > 1000) {
      data.interactions = data.interactions.slice(-1000);
    }

    await this.saveLearningData(data);
    await this.analyzePatterns();
  }

  // Learn from user corrections and feedback
  async recordUserCorrection(correction) {
    const data = await this.loadLearningData();
    
    const correctionData = {
      timestamp: new Date().toISOString(),
      originalContext: correction.originalContext,
      improvedContext: correction.improvedContext,
      workType: correction.workType,
      reason: correction.reason,
      severity: correction.severity || 'minor'
    };

    data.corrections.push(correctionData);
    
    // Apply learning from correction
    await this.applyCorrectionLearning(correctionData);
    await this.saveLearningData(data);
  }

  // Analyze patterns to improve context generation
  async analyzePatterns() {
    const data = await this.loadLearningData();
    
    // Success patterns by work type
    const successByWorkType = this.analyzeSuccessPatterns(data.interactions);
    
    // Context size optimization
    const optimalContextSizes = this.analyzeContextSizePatterns(data.interactions);
    
    // AI platform preferences
    const platformPreferences = this.analyzePlatformPatterns(data.interactions);
    
    // Generate improvements
    const improvements = this.generateImprovements({
      successByWorkType,
      optimalContextSizes,
      platformPreferences
    });

    this.improvements = improvements;
    await this.saveImprovements(improvements);
  }

  analyzeSuccessPatterns(interactions) {
    const patterns = {};
    
    interactions.forEach(interaction => {
      const workType = interaction.workType || 'general';
      if (!patterns[workType]) {
        patterns[workType] = {
          total: 0,
          successful: 0,
          contexts: new Map()
        };
      }
      
      patterns[workType].total++;
      if (interaction.success) {
        patterns[workType].successful++;
      }

      // Track successful context patterns
      if (interaction.success && interaction.contextUsed) {
        const contextKey = JSON.stringify(interaction.contextUsed.sections || []);
        const contextCount = patterns[workType].contexts.get(contextKey) || 0;
        patterns[workType].contexts.set(contextKey, contextCount + 1);
      }
    });

    return patterns;
  }

  analyzeContextSizePatterns(interactions) {
    const sizePatterns = {};
    
    interactions.forEach(interaction => {
      if (!interaction.contextSize || !interaction.responseQuality) return;
      
      const sizeRange = this.getContextSizeRange(interaction.contextSize);
      const platform = interaction.aiPlatform || 'unknown';
      
      if (!sizePatterns[platform]) {
        sizePatterns[platform] = {};
      }
      
      if (!sizePatterns[platform][sizeRange]) {
        sizePatterns[platform][sizeRange] = {
          total: 0,
          highQuality: 0,
          averageSize: 0
        };
      }
      
      sizePatterns[platform][sizeRange].total++;
      sizePatterns[platform][sizeRange].averageSize += interaction.contextSize;
      
      if (interaction.responseQuality === 'high') {
        sizePatterns[platform][sizeRange].highQuality++;
      }
    });

    // Calculate averages
    Object.values(sizePatterns).forEach(platformData => {
      Object.values(platformData).forEach(sizeData => {
        if (sizeData.total > 0) {
          sizeData.averageSize = Math.round(sizeData.averageSize / sizeData.total);
          sizeData.qualityRatio = sizeData.highQuality / sizeData.total;
        }
      });
    });

    return sizePatterns;
  }

  analyzePlatformPatterns(interactions) {
    const platformData = {};
    
    interactions.forEach(interaction => {
      const platform = interaction.aiPlatform || 'unknown';
      if (!platformData[platform]) {
        platformData[platform] = {
          total: 0,
          successful: 0,
          averageContextSize: 0,
          workTypes: new Map()
        };
      }
      
      platformData[platform].total++;
      platformData[platform].averageContextSize += interaction.contextSize || 0;
      
      if (interaction.success) {
        platformData[platform].successful++;
      }

      // Track work type success per platform
      const workType = interaction.workType || 'general';
      const workTypeData = platformData[platform].workTypes.get(workType) || { total: 0, successful: 0 };
      workTypeData.total++;
      if (interaction.success) workTypeData.successful++;
      platformData[platform].workTypes.set(workType, workTypeData);
    });

    // Calculate success rates
    Object.values(platformData).forEach(data => {
      if (data.total > 0) {
        data.successRate = data.successful / data.total;
        data.averageContextSize = Math.round(data.averageContextSize / data.total);
      }
    });

    return platformData;
  }

  generateImprovements(analysisResults) {
    const improvements = [];
    
    // Context size improvements
    Object.entries(analysisResults.optimalContextSizes).forEach(([platform, sizeData]) => {
      const bestSize = this.findOptimalContextSize(sizeData);
      if (bestSize) {
        improvements.push({
          type: 'context_size_optimization',
          platform,
          recommendation: `Optimal context size for ${platform}: ${bestSize.range} (${bestSize.averageSize} chars)`,
          data: bestSize,
          confidence: bestSize.qualityRatio
        });
      }
    });

    // Work type optimizations
    Object.entries(analysisResults.successByWorkType).forEach(([workType, data]) => {
      if (data.total >= 5) { // Need minimum data
        const successRate = data.successful / data.total;
        const bestContext = this.findBestContextForWorkType(data.contexts);
        
        if (successRate < 0.7 && bestContext) {
          improvements.push({
            type: 'work_type_context_improvement',
            workType,
            recommendation: `Improve ${workType} context by including: ${bestContext.sections.join(', ')}`,
            currentSuccessRate: successRate,
            suggestedContext: bestContext
          });
        }
      }
    });

    // Platform-specific improvements
    Object.entries(analysisResults.platformPreferences).forEach(([platform, data]) => {
      if (data.total >= 5) {
        const lowPerformanceWorkTypes = [];
        data.workTypes.forEach((workTypeData, workType) => {
          if (workTypeData.total >= 3 && workTypeData.successful / workTypeData.total < 0.6) {
            lowPerformanceWorkTypes.push(workType);
          }
        });

        if (lowPerformanceWorkTypes.length > 0) {
          improvements.push({
            type: 'platform_specific_improvement',
            platform,
            recommendation: `Optimize context for ${platform} on work types: ${lowPerformanceWorkTypes.join(', ')}`,
            affectedWorkTypes: lowPerformanceWorkTypes,
            overallSuccessRate: data.successRate
          });
        }
      }
    });

    return improvements;
  }

  async applyCorrectionLearning(correction) {
    // Learn from user corrections to improve context generation
    const pattern = {
      workType: correction.workType,
      originalIssue: this.extractIssuePattern(correction.originalContext),
      improvement: this.extractImprovementPattern(correction.improvedContext),
      weight: this.getSeverityWeight(correction.severity)
    };

    this.patterns.set(`correction_${Date.now()}`, pattern);
  }

  // Apply learned improvements to context generation
  async optimizeContextForInteraction(baseContext, interaction) {
    const workType = interaction.workType || 'general';
    const platform = interaction.aiPlatform || 'claude';
    
    let optimizedContext = { ...baseContext };

    // Apply size optimization
    const sizeImprovement = this.improvements.find(imp => 
      imp.type === 'context_size_optimization' && imp.platform === platform
    );
    
    if (sizeImprovement && sizeImprovement.confidence > 0.6) {
      optimizedContext = await this.applySizeOptimization(optimizedContext, sizeImprovement.data);
    }

    // Apply work type optimization
    const workTypeImprovement = this.improvements.find(imp => 
      imp.type === 'work_type_context_improvement' && imp.workType === workType
    );
    
    if (workTypeImprovement) {
      optimizedContext = await this.applyWorkTypeOptimization(optimizedContext, workTypeImprovement);
    }

    // Apply platform-specific optimization
    const platformImprovement = this.improvements.find(imp => 
      imp.type === 'platform_specific_improvement' && 
      imp.platform === platform && 
      imp.affectedWorkTypes.includes(workType)
    );
    
    if (platformImprovement) {
      optimizedContext = await this.applyPlatformOptimization(optimizedContext, platformImprovement);
    }

    return optimizedContext;
  }

  // Generate learning report
  async generateLearningReport() {
    const data = await this.loadLearningData();
    
    return {
      summary: {
        totalInteractions: data.interactions.length,
        totalCorrections: data.corrections.length,
        overallSuccessRate: this.calculateOverallSuccessRate(data.interactions),
        improvementsGenerated: this.improvements.length
      },
      platformPerformance: this.analyzePlatformPatterns(data.interactions),
      workTypePerformance: this.analyzeSuccessPatterns(data.interactions),
      recentImprovements: this.improvements.slice(-5),
      recommendations: this.generateRecommendations()
    };
  }

  // Helper methods
  async loadLearningData() {
    try {
      const data = await fs.readFile(this.learningDataFile, 'utf8');
      return JSON.parse(data);
    } catch (error) {
      return {
        interactions: [],
        corrections: [],
        patterns: {},
        version: '1.0'
      };
    }
  }

  async saveLearningData(data) {
    await fs.writeFile(this.learningDataFile, JSON.stringify(data, null, 2));
  }

  async saveImprovements(improvements) {
    const improvementsFile = path.join(this.outputDir, 'context-improvements.json');
    await fs.writeFile(improvementsFile, JSON.stringify(improvements, null, 2));
  }

  getContextSizeRange(size) {
    if (size < 5000) return 'small';
    if (size < 20000) return 'medium';
    if (size < 50000) return 'large';
    return 'extra_large';
  }

  findOptimalContextSize(sizeData) {
    let bestRange = null;
    let bestScore = 0;

    Object.entries(sizeData).forEach(([range, data]) => {
      if (data.total >= 3) { // Need minimum data
        const score = data.qualityRatio;
        if (score > bestScore) {
          bestScore = score;
          bestRange = { range, ...data };
        }
      }
    });

    return bestRange;
  }

  findBestContextForWorkType(contextsMap) {
    let bestContext = null;
    let bestScore = 0;

    contextsMap.forEach((count, contextKey) => {
      if (count > bestScore) {
        bestScore = count;
        try {
          bestContext = {
            sections: JSON.parse(contextKey),
            usage: count
          };
        } catch (error) {
          // Skip invalid JSON
        }
      }
    });

    return bestContext;
  }

  calculateOverallSuccessRate(interactions) {
    if (interactions.length === 0) return 0;
    const successful = interactions.filter(i => i.success).length;
    return successful / interactions.length;
  }

  extractIssuePattern(context) {
    // Analyze what might be causing issues in the context
    return {
      tooVerbose: context.length > 50000,
      missingPatterns: !context.includes('patterns'),
      noExamples: !context.includes('example')
    };
  }

  extractImprovementPattern(context) {
    // Analyze what improvements were made
    return {
      addedExamples: context.includes('example'),
      clearedStructure: context.includes('##'),
      focusedContent: context.length < 30000
    };
  }

  getSeverityWeight(severity) {
    const weights = {
      'minor': 1,
      'moderate': 2,
      'major': 3,
      'critical': 4
    };
    return weights[severity] || 1;
  }

  generateRecommendations() {
    return [
      'Collect more user feedback to improve context accuracy',
      'Track AI response quality for better optimization',
      'Monitor platform-specific performance patterns',
      'Adjust context size based on AI platform capabilities'
    ];
  }

  async applySizeOptimization(context, optimization) {
    // Apply size optimization based on learned patterns
    if (optimization.averageSize < 10000) {
      // Reduce context for platforms that work better with smaller context
      return this.reduceContextSize(context, 0.7);
    }
    return context;
  }

  async applyWorkTypeOptimization(context, optimization) {
    // Apply work type specific optimizations
    if (optimization.suggestedContext) {
      context.prioritySections = optimization.suggestedContext.sections;
    }
    return context;
  }

  async applyPlatformOptimization(context, optimization) {
    // Apply platform-specific optimizations
    context.platformOptimized = optimization.platform;
    return context;
  }

  reduceContextSize(context, factor) {
    // Intelligently reduce context size while maintaining key information
    const reduced = { ...context };
    
    // Keep essential sections, reduce others
    if (reduced.rules) {
      Object.keys(reduced.rules).forEach(ruleType => {
        if (reduced.rules[ruleType].length > 3) {
          reduced.rules[ruleType] = reduced.rules[ruleType].slice(0, 3);
        }
      });
    }
    
    return reduced;
  }
}