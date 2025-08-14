import { EventEmitter } from 'events';

export class AIContextCoach extends EventEmitter {
  constructor(options = {}) {
    super();
    
    this.interactions = [];
    this.patterns = new Map();
    this.recommendations = new Map();
    this.learningEnabled = options.learningEnabled !== false;
    this.confidenceThreshold = options.confidenceThreshold || 0.75;
    
    // Interaction quality metrics
    this.qualityMetrics = {
      contextRelevance: 0,
      responseAccuracy: 0,
      taskCompletion: 0,
      userSatisfaction: 0
    };
    
    // Pattern recognition for common issues
    this.issuePatterns = {
      missingContext: {
        pattern: /(?:doesn't|don't) (?:understand|know|recognize)/i,
        weight: 0.8,
        suggestions: [
          'Include more project context in your request',
          'Specify the technology stack you\'re using',
          'Mention the file or component you\'re working with'
        ]
      },
      wrongPatterns: {
        pattern: /(?:that's not|incorrect|wrong) (?:pattern|style|convention)/i,
        weight: 0.9,
        suggestions: [
          'Update your project context with devai scan',
          'Ensure your coding conventions are documented',
          'Provide examples of preferred patterns'
        ]
      },
      genericResponse: {
        pattern: /(?:generic|basic|simple) (?:example|solution|code)/i,
        weight: 0.7,
        suggestions: [
          'Be more specific about your requirements',
          'Include context about existing patterns',
          'Mention constraints or preferences'
        ]
      },
      inconsistentStyle: {
        pattern: /(?:doesn't match|inconsistent with) (?:our|the) (?:style|codebase)/i,
        weight: 0.85,
        suggestions: [
          'Run devai init to capture current code style',
          'Update CLAUDE.md with style preferences',
          'Include style guide references'
        ]
      }
    };
  }

  // Record AI interaction for analysis
  recordInteraction(interaction) {
    const analysisData = {
      id: Date.now().toString(),
      timestamp: new Date().toISOString(),
      userQuery: interaction.userQuery,
      aiResponse: interaction.aiResponse,
      contextUsed: interaction.contextUsed || {},
      userFeedback: null,
      qualityScore: null,
      issues: this.detectIssues(interaction),
      suggestions: []
    };

    this.interactions.push(analysisData);
    
    // Analyze immediately for real-time coaching
    this.analyzeInteraction(analysisData);
    
    // Emit event for real-time coaching
    this.emit('interactionRecorded', analysisData);
    
    return analysisData.id;
  }

  // Detect common issues in AI interactions
  detectIssues(interaction) {
    const issues = [];
    const { userQuery, aiResponse } = interaction;
    
    // Check for pattern matches in user feedback or response content
    const textToAnalyze = `${userQuery} ${aiResponse}`.toLowerCase();
    
    for (const [issueType, config] of Object.entries(this.issuePatterns)) {
      if (config.pattern.test(textToAnalyze)) {
        issues.push({
          type: issueType,
          confidence: config.weight,
          suggestions: config.suggestions
        });
      }
    }

    // Additional heuristic checks
    issues.push(...this.performHeuristicAnalysis(interaction));
    
    return issues;
  }

  performHeuristicAnalysis(interaction) {
    const issues = [];
    const { userQuery, aiResponse, contextUsed } = interaction;
    
    // Check if context was minimal but query was complex
    const queryComplexity = this.assessQueryComplexity(userQuery);
    const contextRichness = this.assessContextRichness(contextUsed);
    
    if (queryComplexity > 0.7 && contextRichness < 0.4) {
      issues.push({
        type: 'insufficient_context',
        confidence: 0.8,
        suggestions: [
          'Complex requests benefit from rich project context',
          'Consider running devai context quick before asking',
          'Include specific file or component references'
        ]
      });
    }

    // Check for overly generic responses
    const responseSpecificity = this.assessResponseSpecificity(aiResponse);
    if (responseSpecificity < 0.3) {
      issues.push({
        type: 'generic_response',
        confidence: 0.7,
        suggestions: [
          'Provide more specific requirements in your query',
          'Include examples of what you want',
          'Specify constraints and preferences'
        ]
      });
    }

    // Check for missing project-specific patterns
    if (this.hasMissingProjectPatterns(userQuery, aiResponse, contextUsed)) {
      issues.push({
        type: 'missing_project_patterns',
        confidence: 0.85,
        suggestions: [
          'Update project context to include recent patterns',
          'Ensure DevAI has scanned your latest code changes',
          'Mention specific patterns you want to follow'
        ]
      });
    }

    return issues;
  }

  // Analyze interaction and provide coaching
  analyzeInteraction(interaction) {
    const { issues } = interaction;
    
    if (issues.length > 0) {
      // Generate contextual recommendations
      const recommendations = this.generateRecommendations(interaction);
      interaction.suggestions = recommendations;
      
      // Learn from patterns
      if (this.learningEnabled) {
        this.updatePatternLearning(interaction);
      }
      
      // Emit coaching suggestions
      this.emit('coachingSuggestion', {
        interactionId: interaction.id,
        issues,
        recommendations,
        urgency: this.assessUrgency(issues)
      });
    }
  }

  generateRecommendations(interaction) {
    const { userQuery, issues, contextUsed } = interaction;
    const recommendations = [];
    
    // Context-specific recommendations
    if (this.isContextLight(contextUsed)) {
      recommendations.push({
        type: 'context_enhancement',
        priority: 'high',
        message: 'Consider using more project context for better AI responses',
        action: 'Run `devai context quick` to get AI-optimized project overview',
        expectedImprovement: 'More accurate, project-specific responses'
      });
    }

    // Query optimization recommendations
    const queryImprovements = this.suggestQueryImprovements(userQuery);
    recommendations.push(...queryImprovements);

    // Learning from similar interactions
    const similarInteractions = this.findSimilarInteractions(interaction);
    if (similarInteractions.length > 0) {
      const successfulPatterns = similarInteractions.filter(i => i.qualityScore > 0.8);
      if (successfulPatterns.length > 0) {
        recommendations.push({
          type: 'pattern_learning',
          priority: 'medium',
          message: 'Based on similar successful interactions:',
          patterns: successfulPatterns.map(p => ({
            query: p.userQuery.substring(0, 100) + '...',
            success_factors: this.extractSuccessFactors(p)
          }))
        });
      }
    }

    return recommendations;
  }

  // Assess various aspects of interactions
  assessQueryComplexity(query) {
    let complexity = 0;
    
    // Length factor
    complexity += Math.min(query.length / 500, 0.3);
    
    // Technical terms
    const technicalTerms = [
      'component', 'function', 'class', 'interface', 'API', 'database',
      'authentication', 'validation', 'optimization', 'refactor'
    ];
    const techTermCount = technicalTerms.filter(term => 
      query.toLowerCase().includes(term)
    ).length;
    complexity += Math.min(techTermCount / 10, 0.4);
    
    // Specificity indicators
    const specificityIndicators = [
      'specific', 'custom', 'particular', 'exactly', 'precisely'
    ];
    const specificityCount = specificityIndicators.filter(indicator => 
      query.toLowerCase().includes(indicator)
    ).length;
    complexity += Math.min(specificityCount / 5, 0.3);
    
    return Math.min(complexity, 1);
  }

  assessContextRichness(contextUsed) {
    if (!contextUsed || typeof contextUsed !== 'object') return 0;
    
    let richness = 0;
    
    // Check for project information
    if (contextUsed.project) {
      richness += 0.2;
      if (contextUsed.project.technologies && contextUsed.project.technologies.length > 0) {
        richness += 0.1;
      }
    }

    // Check for patterns
    if (contextUsed.patterns) {
      richness += 0.3;
      const patternTypes = Object.keys(contextUsed.patterns).length;
      richness += Math.min(patternTypes / 10, 0.2);
    }

    // Check for rules
    if (contextUsed.rules) {
      richness += 0.2;
      const ruleTypes = Object.keys(contextUsed.rules).length;
      richness += Math.min(ruleTypes / 8, 0.1);
    }

    return Math.min(richness, 1);
  }

  assessResponseSpecificity(response) {
    let specificity = 0;
    
    // Check for code examples
    if (response.includes('```') || response.includes('`')) {
      specificity += 0.3;
    }
    
    // Check for specific technical details
    const specificPatterns = [
      /import.*from/g,
      /function\s+\w+/g,
      /class\s+\w+/g,
      /const\s+\w+\s*=/g,
      /\.[\w-]+\s*\{/g // CSS classes
    ];
    
    const specificMatches = specificPatterns.reduce((count, pattern) => {
      const matches = response.match(pattern);
      return count + (matches ? matches.length : 0);
    }, 0);
    
    specificity += Math.min(specificMatches / 10, 0.4);
    
    // Check for project-specific references
    const projectReferences = [
      'your project', 'your codebase', 'following your pattern',
      'based on your', 'matching your'
    ];
    
    const projectRefCount = projectReferences.filter(ref => 
      response.toLowerCase().includes(ref)
    ).length;
    
    specificity += Math.min(projectRefCount / 5, 0.3);
    
    return Math.min(specificity, 1);
  }

  hasMissingProjectPatterns(query, response, contextUsed) {
    // Simple heuristic: if query mentions specific patterns but response is generic
    const queryMentionsPatterns = /(?:pattern|style|convention|standard)/i.test(query);
    const responseHasGenericCode = /function\s+example|class\s+Sample|const\s+temp/i.test(response);
    const contextHasPatterns = contextUsed && contextUsed.patterns && Object.keys(contextUsed.patterns).length > 0;
    
    return queryMentionsPatterns && responseHasGenericCode && !contextHasPatterns;
  }

  isContextLight(contextUsed) {
    return this.assessContextRichness(contextUsed) < 0.3;
  }

  suggestQueryImprovements(query) {
    const improvements = [];
    
    // Check for vague language
    const vaguePhrases = ['some', 'a few', 'something', 'anything', 'somehow'];
    const hasVagueLanguage = vaguePhrases.some(phrase => 
      query.toLowerCase().includes(phrase)
    );
    
    if (hasVagueLanguage) {
      improvements.push({
        type: 'query_specificity',
        priority: 'medium',
        message: 'Make your request more specific',
        suggestion: 'Replace vague terms with concrete details about what you want',
        example: 'Instead of "something for authentication", try "JWT authentication middleware for Express.js"'
      });
    }
    
    // Check for missing context clues
    const contextClues = ['component', 'function', 'file', 'class', 'API'];
    const hasContextClues = contextClues.some(clue => 
      query.toLowerCase().includes(clue)
    );
    
    if (!hasContextClues && query.length > 50) {
      improvements.push({
        type: 'context_clues',
        priority: 'low',
        message: 'Include context about what you\'re working on',
        suggestion: 'Mention the type of code element (component, function, etc.)',
        example: 'Add "React component" or "API endpoint" to help AI understand the context'
      });
    }
    
    return improvements;
  }

  findSimilarInteractions(targetInteraction, limit = 5) {
    return this.interactions
      .filter(interaction => interaction.id !== targetInteraction.id)
      .map(interaction => ({
        ...interaction,
        similarity: this.calculateSimilarity(targetInteraction, interaction)
      }))
      .filter(interaction => interaction.similarity > 0.5)
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, limit);
  }

  calculateSimilarity(interaction1, interaction2) {
    // Simple similarity based on common words and patterns
    const words1 = interaction1.userQuery.toLowerCase().split(/\s+/);
    const words2 = interaction2.userQuery.toLowerCase().split(/\s+/);
    
    const commonWords = words1.filter(word => words2.includes(word));
    const similarity = commonWords.length / Math.max(words1.length, words2.length);
    
    return similarity;
  }

  extractSuccessFactors(interaction) {
    const factors = [];
    
    if (interaction.contextUsed && Object.keys(interaction.contextUsed).length > 3) {
      factors.push('Rich project context was used');
    }
    
    if (interaction.userQuery.length > 100) {
      factors.push('Detailed query with specific requirements');
    }
    
    if (interaction.issues.length === 0) {
      factors.push('No common issues detected');
    }
    
    return factors;
  }

  assessUrgency(issues) {
    const highUrgencyTypes = ['wrong_patterns', 'missing_project_patterns'];
    const mediumUrgencyTypes = ['insufficient_context', 'inconsistent_style'];
    
    const hasHighUrgency = issues.some(issue => 
      highUrgencyTypes.includes(issue.type) && issue.confidence > 0.8
    );
    
    if (hasHighUrgency) return 'high';
    
    const hasMediumUrgency = issues.some(issue => 
      mediumUrgencyTypes.includes(issue.type) && issue.confidence > 0.7
    );
    
    if (hasMediumUrgency) return 'medium';
    
    return 'low';
  }

  updatePatternLearning(interaction) {
    const { userQuery, issues } = interaction;
    
    // Extract patterns from successful interactions
    issues.forEach(issue => {
      const patternKey = `${issue.type}_pattern`;
      
      if (!this.patterns.has(patternKey)) {
        this.patterns.set(patternKey, {
          occurrences: 0,
          contexts: [],
          solutions: []
        });
      }
      
      const pattern = this.patterns.get(patternKey);
      pattern.occurrences++;
      pattern.contexts.push({
        query: userQuery.substring(0, 200),
        timestamp: new Date().toISOString()
      });
    });
  }

  // User feedback methods
  recordUserFeedback(interactionId, feedback) {
    const interaction = this.interactions.find(i => i.id === interactionId);
    if (interaction) {
      interaction.userFeedback = feedback;
      interaction.qualityScore = this.calculateQualityScore(feedback);
      
      // Update learning based on feedback
      if (this.learningEnabled) {
        this.updateLearningFromFeedback(interaction);
      }
      
      this.emit('feedbackReceived', { interactionId, feedback });
    }
  }

  calculateQualityScore(feedback) {
    // Simple scoring based on common feedback patterns
    if (typeof feedback === 'object') {
      const { helpful, accurate, relevant, complete } = feedback;
      return (helpful + accurate + relevant + complete) / 4;
    }
    
    if (typeof feedback === 'string') {
      const positiveWords = ['good', 'great', 'perfect', 'helpful', 'accurate'];
      const negativeWords = ['wrong', 'bad', 'incorrect', 'unhelpful', 'generic'];
      
      const positive = positiveWords.filter(word => 
        feedback.toLowerCase().includes(word)
      ).length;
      const negative = negativeWords.filter(word => 
        feedback.toLowerCase().includes(word)
      ).length;
      
      return Math.max(0, Math.min(1, 0.5 + (positive - negative) * 0.2));
    }
    
    return 0.5; // Neutral score for unknown feedback
  }

  updateLearningFromFeedback(interaction) {
    const { qualityScore, issues, suggestions } = interaction;
    
    // Adjust confidence in issue patterns based on feedback
    issues.forEach(issue => {
      const patternKey = issue.type;
      if (qualityScore < 0.5) {
        // Lower confidence in patterns that led to poor interactions
        if (this.issuePatterns[patternKey]) {
          this.issuePatterns[patternKey].weight = Math.max(
            0.1,
            this.issuePatterns[patternKey].weight - 0.1
          );
        }
      } else if (qualityScore > 0.8) {
        // Increase confidence in patterns that led to good interactions
        if (this.issuePatterns[patternKey]) {
          this.issuePatterns[patternKey].weight = Math.min(
            1.0,
            this.issuePatterns[patternKey].weight + 0.05
          );
        }
      }
    });
  }

  // Analytics and reporting
  generateCoachingReport() {
    const totalInteractions = this.interactions.length;
    const interactionsWithIssues = this.interactions.filter(i => i.issues.length > 0).length;
    
    const issueTypes = {};
    this.interactions.forEach(interaction => {
      interaction.issues.forEach(issue => {
        issueTypes[issue.type] = (issueTypes[issue.type] || 0) + 1;
      });
    });
    
    const avgQualityScore = this.interactions
      .filter(i => i.qualityScore !== null)
      .reduce((sum, i, _, arr) => sum + i.qualityScore / arr.length, 0);

    return {
      summary: {
        totalInteractions,
        interactionsWithIssues,
        issueRate: totalInteractions ? interactionsWithIssues / totalInteractions : 0,
        averageQualityScore: avgQualityScore || 0
      },
      topIssues: Object.entries(issueTypes)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([type, count]) => ({ type, count, percentage: (count / totalInteractions) * 100 })),
      improvementTrends: this.analyzeImprovementTrends(),
      recommendations: this.generateGlobalRecommendations()
    };
  }

  analyzeImprovementTrends() {
    // Analyze trends over time
    const recentInteractions = this.interactions.slice(-20);
    const olderInteractions = this.interactions.slice(0, -20);
    
    const recentAvgQuality = this.calculateAverageQuality(recentInteractions);
    const olderAvgQuality = this.calculateAverageQuality(olderInteractions);
    
    return {
      qualityTrend: recentAvgQuality - olderAvgQuality,
      recentQuality: recentAvgQuality,
      historicalQuality: olderAvgQuality
    };
  }

  calculateAverageQuality(interactions) {
    const withScores = interactions.filter(i => i.qualityScore !== null);
    return withScores.length ? 
      withScores.reduce((sum, i) => sum + i.qualityScore, 0) / withScores.length : 0;
  }

  generateGlobalRecommendations() {
    const report = [];
    const totalInteractions = this.interactions.length;
    
    // Context usage analysis
    const contextLightInteractions = this.interactions.filter(i => 
      this.isContextLight(i.contextUsed)
    ).length;
    
    if (contextLightInteractions / totalInteractions > 0.5) {
      report.push({
        type: 'context_usage',
        priority: 'high',
        message: 'Many interactions lack rich project context',
        action: 'Regularly update project context with `devai scan`',
        impact: 'Higher quality, more accurate AI responses'
      });
    }
    
    // Query quality analysis
    const lowComplexityQueries = this.interactions.filter(i => 
      this.assessQueryComplexity(i.userQuery) < 0.3
    ).length;
    
    if (lowComplexityQueries / totalInteractions > 0.6) {
      report.push({
        type: 'query_quality',
        priority: 'medium',
        message: 'Consider providing more detailed requests',
        action: 'Include specific requirements, constraints, and examples',
        impact: 'More targeted and useful AI responses'
      });
    }
    
    return report;
  }

  // Cleanup and maintenance
  cleanup(maxAge = 7 * 24 * 60 * 60 * 1000) { // 7 days default
    const cutoffTime = Date.now() - maxAge;
    
    const initialCount = this.interactions.length;
    this.interactions = this.interactions.filter(interaction => 
      new Date(interaction.timestamp).getTime() > cutoffTime
    );
    
    const removedCount = initialCount - this.interactions.length;
    console.log(`🧹 Cleaned up ${removedCount} old interactions`);
    
    return removedCount;
  }
}