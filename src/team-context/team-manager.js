import fs from 'fs/promises';
import path from 'path';
import { EventEmitter } from 'events';

export class TeamContextManager extends EventEmitter {
  constructor(options = {}) {
    super();
    
    this.teamId = options.teamId || 'default';
    this.members = new Map();
    this.sharedPatterns = new Map();
    this.teamRules = new Map();
    this.consensusThreshold = options.consensusThreshold || 0.7;
    this.conflictResolution = options.conflictResolution || 'majority';
    
    this.contextSyncInterval = options.syncInterval || 300000; // 5 minutes
    this.syncTimer = null;
    
    // Team collaboration features
    this.collaborationFeatures = {
      onboardingMode: options.onboardingMode || false,
      mentorshipMode: options.mentorshipMode || false,
      codeReviewIntegration: options.codeReviewIntegration || false,
      realTimeSync: options.realTimeSync || true
    };
    
    // Conflict tracking
    this.conflicts = [];
    this.resolutions = [];
  }

  // Team member management
  async addTeamMember(memberId, memberInfo) {
    const member = {
      id: memberId,
      name: memberInfo.name,
      role: memberInfo.role || 'developer',
      experience: memberInfo.experience || 'intermediate',
      preferences: memberInfo.preferences || {},
      patterns: new Map(),
      joinedAt: new Date().toISOString(),
      lastActive: new Date().toISOString(),
      contributionScore: 0,
      mentorshipRole: memberInfo.mentorshipRole || null // 'mentor', 'mentee', null
    };
    
    this.members.set(memberId, member);
    
    this.emit('memberAdded', { memberId, member });
    console.log(`👥 Added team member: ${member.name} (${member.role})`);
    
    return member;
  }

  async removeTeamMember(memberId) {
    const member = this.members.get(memberId);
    if (member) {
      this.members.delete(memberId);
      this.emit('memberRemoved', { memberId, member });
      console.log(`👋 Removed team member: ${member.name}`);
    }
  }

  // Individual context management
  async updateMemberContext(memberId, individualContext) {
    const member = this.members.get(memberId);
    if (!member) {
      throw new Error(`Team member ${memberId} not found`);
    }
    
    // Store individual patterns
    member.patterns = this.extractPatternsFromContext(individualContext);
    member.lastActive = new Date().toISOString();
    
    // Update contribution score
    member.contributionScore = this.calculateContributionScore(individualContext);
    
    // Merge into team patterns
    await this.mergeIntoTeamPatterns(memberId, member.patterns);
    
    this.emit('memberContextUpdated', { memberId, patterns: member.patterns });
    
    // Trigger team pattern recalculation
    await this.recalculateTeamPatterns();
    
    console.log(`🔄 Updated context for ${member.name}`);
  }

  extractPatternsFromContext(context) {
    const patterns = new Map();
    
    // Extract coding patterns
    if (context.patterns) {
      // Naming conventions
      if (context.patterns.functions) {
        patterns.set('function_naming', this.analyzeFunctionNaming(context.patterns.functions));
      }
      
      // Import preferences
      if (context.patterns.imports) {
        patterns.set('import_style', this.analyzeImportStyle(context.patterns.imports));
      }
      
      // Component patterns (for React/Vue projects)
      if (context.patterns.components) {
        patterns.set('component_structure', this.analyzeComponentStructure(context.patterns.components));
      }
    }
    
    // Extract architectural patterns
    if (context.rules && context.rules.architectural) {
      patterns.set('architecture_preferences', context.rules.architectural);
    }
    
    // Extract technology preferences
    if (context.project && context.project.technologies) {
      patterns.set('technology_stack', context.project.technologies);
    }
    
    return patterns;
  }

  analyzeFunctionNaming(functions) {
    const namingStyles = {
      camelCase: 0,
      snake_case: 0,
      kebab_case: 0,
      PascalCase: 0
    };
    
    Object.keys(functions).forEach(funcName => {
      if (/^[a-z][a-zA-Z0-9]*$/.test(funcName)) namingStyles.camelCase++;
      else if (/^[a-z][a-z0-9_]*$/.test(funcName)) namingStyles.snake_case++;
      else if (/^[a-z][a-z0-9-]*$/.test(funcName)) namingStyles.kebab_case++;
      else if (/^[A-Z][a-zA-Z0-9]*$/.test(funcName)) namingStyles.PascalCase++;
    });
    
    const total = Object.values(namingStyles).reduce((a, b) => a + b, 0);
    const preferences = {};
    
    Object.entries(namingStyles).forEach(([style, count]) => {
      preferences[style] = total > 0 ? count / total : 0;
    });
    
    return preferences;
  }

  analyzeImportStyle(imports) {
    const styles = {
      namedImports: 0,
      defaultImports: 0,
      namespaceImports: 0,
      dynamicImports: 0
    };
    
    // This is a simplified analysis - in practice, you'd analyze actual import statements
    Object.keys(imports).forEach(importName => {
      if (importName.startsWith('{')) styles.namedImports++;
      else if (importName.includes('*')) styles.namespaceImports++;
      else styles.defaultImports++;
    });
    
    const total = Object.values(styles).reduce((a, b) => a + b, 0);
    const preferences = {};
    
    Object.entries(styles).forEach(([style, count]) => {
      preferences[style] = total > 0 ? count / total : 0;
    });
    
    return preferences;
  }

  analyzeComponentStructure(components) {
    return {
      averageComplexity: this.calculateAverageComplexity(components),
      commonPatterns: this.findCommonComponentPatterns(components),
      preferredStructure: this.inferPreferredStructure(components)
    };
  }

  calculateContributionScore(context) {
    let score = 0;
    
    // Base score from code metrics
    if (context.metrics) {
      score += Math.min(context.metrics.totalFiles / 100, 50); // Up to 50 points for file count
      score += Math.min(context.metrics.totalLines / 10000, 30); // Up to 30 points for line count
    }
    
    // Bonus for good patterns
    if (context.rules) {
      Object.values(context.rules).forEach(ruleCategory => {
        if (Array.isArray(ruleCategory)) {
          score += ruleCategory.length * 2; // 2 points per rule
        }
      });
    }
    
    // Bonus for consistency
    if (context.patterns) {
      const consistencyScore = this.assessPatternConsistency(context.patterns);
      score += consistencyScore * 20;
    }
    
    return Math.min(score, 100); // Cap at 100
  }

  assessPatternConsistency(patterns) {
    // Simple heuristic for pattern consistency
    let totalPatterns = 0;
    let consistentPatterns = 0;
    
    Object.values(patterns).forEach(patternGroup => {
      if (typeof patternGroup === 'object' && patternGroup !== null) {
        const entries = Object.entries(patternGroup);
        totalPatterns += entries.length;
        
        // Check if one pattern dominates (>70% usage)
        const total = entries.reduce((sum, [_, count]) => sum + count, 0);
        const dominant = entries.find(([_, count]) => count / total > 0.7);
        if (dominant) consistentPatterns += entries.length;
      }
    });
    
    return totalPatterns > 0 ? consistentPatterns / totalPatterns : 0;
  }

  // Team pattern merging and consensus
  async mergeIntoTeamPatterns(memberId, memberPatterns) {
    for (const [patternType, patternData] of memberPatterns) {
      if (!this.sharedPatterns.has(patternType)) {
        this.sharedPatterns.set(patternType, new Map());
      }
      
      const teamPattern = this.sharedPatterns.get(patternType);
      teamPattern.set(memberId, {
        data: patternData,
        weight: this.calculateMemberWeight(memberId),
        timestamp: new Date().toISOString()
      });
    }
  }

  calculateMemberWeight(memberId) {
    const member = this.members.get(memberId);
    if (!member) return 1;
    
    let weight = 1;
    
    // Experience-based weight
    const experienceWeights = {
      junior: 0.7,
      intermediate: 1.0,
      senior: 1.3,
      lead: 1.5,
      architect: 1.7
    };
    weight *= experienceWeights[member.experience] || 1.0;
    
    // Role-based weight
    const roleWeights = {
      intern: 0.5,
      developer: 1.0,
      senior_developer: 1.2,
      tech_lead: 1.4,
      architect: 1.6,
      principal: 1.8
    };
    weight *= roleWeights[member.role] || 1.0;
    
    // Contribution-based weight
    weight *= (member.contributionScore / 100) || 0.1;
    
    return Math.max(weight, 0.1); // Minimum weight of 0.1
  }

  async recalculateTeamPatterns() {
    const consolidatedPatterns = new Map();
    
    for (const [patternType, memberContributions] of this.sharedPatterns) {
      const consensus = await this.buildConsensus(patternType, memberContributions);
      consolidatedPatterns.set(patternType, consensus);
    }
    
    const previousPatterns = new Map(this.teamRules);
    this.teamRules = consolidatedPatterns;
    
    // Detect conflicts and changes
    const conflicts = this.detectConflicts(previousPatterns, consolidatedPatterns);
    if (conflicts.length > 0) {
      this.conflicts.push(...conflicts);
      this.emit('patternsConflict', conflicts);
    }
    
    this.emit('teamPatternsUpdated', {
      patterns: Object.fromEntries(consolidatedPatterns),
      conflicts
    });
  }

  async buildConsensus(patternType, memberContributions) {
    const contributions = Array.from(memberContributions.values());
    
    if (contributions.length === 1) {
      return contributions[0].data;
    }
    
    switch (this.conflictResolution) {
      case 'majority':
        return this.buildMajorityConsensus(contributions);
      case 'weighted':
        return this.buildWeightedConsensus(contributions);
      case 'senior_override':
        return this.buildSeniorOverrideConsensus(contributions, memberContributions);
      default:
        return this.buildMajorityConsensus(contributions);
    }
  }

  buildMajorityConsensus(contributions) {
    // For pattern preferences, merge by majority vote
    const consensus = {};
    
    // Get all possible keys from all contributions
    const allKeys = new Set();
    contributions.forEach(contrib => {
      if (typeof contrib.data === 'object' && contrib.data !== null) {
        Object.keys(contrib.data).forEach(key => allKeys.add(key));
      }
    });
    
    // For each key, find the majority preference
    for (const key of allKeys) {
      const values = contributions
        .map(contrib => contrib.data[key])
        .filter(value => value !== undefined);
      
      if (values.length === 0) continue;
      
      if (typeof values[0] === 'number') {
        // For numeric values, use weighted average
        consensus[key] = values.reduce((sum, val) => sum + val, 0) / values.length;
      } else {
        // For non-numeric values, use most common
        const valueCount = {};
        values.forEach(value => {
          const key = JSON.stringify(value);
          valueCount[key] = (valueCount[key] || 0) + 1;
        });
        
        const mostCommon = Object.entries(valueCount)
          .sort(([,a], [,b]) => b - a)[0];
        
        if (mostCommon) {
          consensus[key] = JSON.parse(mostCommon[0]);
        }
      }
    }
    
    return consensus;
  }

  buildWeightedConsensus(contributions) {
    const consensus = {};
    const totalWeight = contributions.reduce((sum, contrib) => sum + contrib.weight, 0);
    
    // Get all possible keys
    const allKeys = new Set();
    contributions.forEach(contrib => {
      if (typeof contrib.data === 'object' && contrib.data !== null) {
        Object.keys(contrib.data).forEach(key => allKeys.add(key));
      }
    });
    
    // Weighted average for each key
    for (const key of allKeys) {
      let weightedSum = 0;
      let weightSum = 0;
      
      contributions.forEach(contrib => {
        if (contrib.data[key] !== undefined && typeof contrib.data[key] === 'number') {
          weightedSum += contrib.data[key] * contrib.weight;
          weightSum += contrib.weight;
        }
      });
      
      if (weightSum > 0) {
        consensus[key] = weightedSum / weightSum;
      }
    }
    
    return consensus;
  }

  buildSeniorOverrideConsensus(contributions, memberContributions) {
    // Find the most senior member's contribution
    let seniorContribution = null;
    let maxSeniority = -1;
    
    for (const [memberId, contribution] of memberContributions) {
      const member = this.members.get(memberId);
      const seniority = this.calculateSeniority(member);
      
      if (seniority > maxSeniority) {
        maxSeniority = seniority;
        seniorContribution = contribution.data;
      }
    }
    
    return seniorContribution || contributions[0].data;
  }

  calculateSeniority(member) {
    const experienceScore = {
      junior: 1,
      intermediate: 2,
      senior: 3,
      lead: 4,
      architect: 5
    }[member.experience] || 1;
    
    const roleScore = {
      intern: 0,
      developer: 1,
      senior_developer: 2,
      tech_lead: 3,
      architect: 4,
      principal: 5
    }[member.role] || 1;
    
    return experienceScore + roleScore;
  }

  detectConflicts(previousPatterns, newPatterns) {
    const conflicts = [];
    
    for (const [patternType, newPattern] of newPatterns) {
      const previousPattern = previousPatterns.get(patternType);
      
      if (previousPattern) {
        const conflict = this.comparePatterns(patternType, previousPattern, newPattern);
        if (conflict) {
          conflicts.push(conflict);
        }
      }
    }
    
    return conflicts;
  }

  comparePatterns(patternType, oldPattern, newPattern) {
    // Simple conflict detection - in practice, this would be more sophisticated
    const oldStr = JSON.stringify(oldPattern);
    const newStr = JSON.stringify(newPattern);
    
    if (oldStr !== newStr) {
      return {
        type: patternType,
        previousPattern: oldPattern,
        newPattern: newPattern,
        severity: this.assessConflictSeverity(oldPattern, newPattern),
        timestamp: new Date().toISOString()
      };
    }
    
    return null;
  }

  assessConflictSeverity(oldPattern, newPattern) {
    // Simple heuristic - count significant differences
    const oldKeys = Object.keys(oldPattern || {});
    const newKeys = Object.keys(newPattern || {});
    
    const addedKeys = newKeys.filter(key => !oldKeys.includes(key));
    const removedKeys = oldKeys.filter(key => !newKeys.includes(key));
    const changedKeys = oldKeys.filter(key => 
      newKeys.includes(key) && JSON.stringify(oldPattern[key]) !== JSON.stringify(newPattern[key])
    );
    
    const totalChanges = addedKeys.length + removedKeys.length + changedKeys.length;
    const totalKeys = Math.max(oldKeys.length, newKeys.length) || 1;
    
    const changeRatio = totalChanges / totalKeys;
    
    if (changeRatio > 0.7) return 'high';
    if (changeRatio > 0.3) return 'medium';
    return 'low';
  }

  // Onboarding and mentorship features
  async generateOnboardingContext(newMemberId) {
    const member = this.members.get(newMemberId);
    if (!member) {
      throw new Error(`Member ${newMemberId} not found`);
    }
    
    const onboardingContext = {
      teamOverview: this.generateTeamOverview(),
      codeStandards: this.generateCodeStandards(),
      commonPatterns: Object.fromEntries(this.teamRules),
      mentorAssignment: this.assignMentor(newMemberId),
      learningPath: this.generateLearningPath(member),
      keyContacts: this.getKeyContacts()
    };
    
    this.emit('onboardingContextGenerated', { memberId: newMemberId, context: onboardingContext });
    
    return onboardingContext;
  }

  generateTeamOverview() {
    const totalMembers = this.members.size;
    const roleDistribution = {};
    const experienceDistribution = {};
    
    for (const member of this.members.values()) {
      roleDistribution[member.role] = (roleDistribution[member.role] || 0) + 1;
      experienceDistribution[member.experience] = (experienceDistribution[member.experience] || 0) + 1;
    }
    
    return {
      totalMembers,
      roleDistribution,
      experienceDistribution,
      teamId: this.teamId
    };
  }

  generateCodeStandards() {
    const standards = {};
    
    for (const [patternType, pattern] of this.teamRules) {
      standards[patternType] = {
        standard: pattern,
        consensus: this.calculateConsensusLevel(patternType),
        examples: this.generateExamples(patternType, pattern)
      };
    }
    
    return standards;
  }

  assignMentor(menteeId) {
    const mentee = this.members.get(menteeId);
    if (!mentee) return null;
    
    // Find available mentors
    const potentialMentors = Array.from(this.members.values())
      .filter(member => 
        member.id !== menteeId &&
        (member.mentorshipRole === 'mentor' || this.calculateSeniority(member) >= 4) &&
        this.getMenteeCount(member.id) < 3 // Max 3 mentees per mentor
      )
      .sort((a, b) => this.calculateSeniority(b) - this.calculateSeniority(a));
    
    if (potentialMentors.length > 0) {
      const mentor = potentialMentors[0];
      mentor.mentorshipRole = 'mentor';
      mentee.mentorshipRole = 'mentee';
      
      return {
        mentorId: mentor.id,
        mentorName: mentor.name,
        mentorRole: mentor.role,
        mentorExperience: mentor.experience
      };
    }
    
    return null;
  }

  getMenteeCount(mentorId) {
    return Array.from(this.members.values())
      .filter(member => member.mentorshipRole === 'mentee')
      .length; // Simplified - should track actual mentor-mentee relationships
  }

  generateLearningPath(member) {
    const path = [];
    
    // Based on team patterns and member's current knowledge
    const teamTechnologies = this.getTeamTechnologies();
    const memberExperience = member.experience;
    
    if (memberExperience === 'junior') {
      path.push(
        'Familiarize with team coding standards',
        'Learn core technology stack',
        'Practice with simple feature implementations'
      );
    } else if (memberExperience === 'intermediate') {
      path.push(
        'Deep dive into architectural patterns',
        'Lead feature development',
        'Mentor junior developers'
      );
    }
    
    // Add technology-specific learning
    teamTechnologies.forEach(tech => {
      if (!member.preferences.technologies?.includes(tech)) {
        path.push(`Learn ${tech} as used by the team`);
      }
    });
    
    return path;
  }

  getTeamTechnologies() {
    const techCounts = new Map();
    
    for (const member of this.members.values()) {
      const memberPatterns = member.patterns.get('technology_stack');
      if (memberPatterns) {
        memberPatterns.forEach(tech => {
          techCounts.set(tech, (techCounts.get(tech) || 0) + 1);
        });
      }
    }
    
    // Return technologies used by majority of team
    const majorityThreshold = Math.ceil(this.members.size * 0.5);
    return Array.from(techCounts.entries())
      .filter(([_, count]) => count >= majorityThreshold)
      .map(([tech, _]) => tech);
  }

  getKeyContacts() {
    const contacts = [];
    
    // Team leads
    for (const member of this.members.values()) {
      if (['tech_lead', 'architect', 'principal'].includes(member.role)) {
        contacts.push({
          name: member.name,
          role: member.role,
          contact_reason: 'Technical guidance and architecture decisions'
        });
      }
    }
    
    // Mentors
    for (const member of this.members.values()) {
      if (member.mentorshipRole === 'mentor') {
        contacts.push({
          name: member.name,
          role: member.role,
          contact_reason: 'Mentorship and learning support'
        });
      }
    }
    
    return contacts;
  }

  // Analytics and reporting
  generateTeamReport() {
    return {
      teamOverview: this.generateTeamOverview(),
      patternConsensus: this.analyzePatternConsensus(),
      collaborationMetrics: this.calculateCollaborationMetrics(),
      conflictAnalysis: this.analyzeConflicts(),
      improvementSuggestions: this.generateImprovementSuggestions()
    };
  }

  analyzePatternConsensus() {
    const analysis = {};
    
    for (const [patternType, _] of this.teamRules) {
      analysis[patternType] = {
        consensusLevel: this.calculateConsensusLevel(patternType),
        participatingMembers: this.getPatternParticipants(patternType),
        stability: this.calculatePatternStability(patternType)
      };
    }
    
    return analysis;
  }

  calculateConsensusLevel(patternType) {
    const contributions = this.sharedPatterns.get(patternType);
    if (!contributions) return 0;
    
    const totalMembers = this.members.size;
    const contributingMembers = contributions.size;
    
    return contributingMembers / totalMembers;
  }

  getPatternParticipants(patternType) {
    const contributions = this.sharedPatterns.get(patternType);
    if (!contributions) return [];
    
    return Array.from(contributions.keys()).map(memberId => {
      const member = this.members.get(memberId);
      return member ? member.name : memberId;
    });
  }

  calculatePatternStability(patternType) {
    // Measure how often this pattern changes - simplified implementation
    const recentConflicts = this.conflicts.filter(conflict => 
      conflict.type === patternType &&
      new Date(conflict.timestamp) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) // Last 30 days
    );
    
    return Math.max(0, 1 - recentConflicts.length * 0.1); // Reduce stability by 0.1 per conflict
  }

  calculateCollaborationMetrics() {
    return {
      activeMembers: Array.from(this.members.values())
        .filter(member => 
          new Date(member.lastActive) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // Active in last 7 days
        ).length,
      averageContributionScore: this.calculateAverageContribution(),
      patternAlignment: this.calculatePatternAlignment(),
      mentorshipPairs: this.countMentorshipPairs()
    };
  }

  calculateAverageContribution() {
    if (this.members.size === 0) return 0;
    
    const totalScore = Array.from(this.members.values())
      .reduce((sum, member) => sum + member.contributionScore, 0);
    
    return totalScore / this.members.size;
  }

  calculatePatternAlignment() {
    // Measure how well team members align with team patterns
    let totalAlignment = 0;
    let comparisons = 0;
    
    for (const [patternType, teamPattern] of this.teamRules) {
      for (const member of this.members.values()) {
        const memberPattern = member.patterns.get(patternType);
        if (memberPattern) {
          const alignment = this.calculatePatternSimilarity(teamPattern, memberPattern);
          totalAlignment += alignment;
          comparisons++;
        }
      }
    }
    
    return comparisons > 0 ? totalAlignment / comparisons : 0;
  }

  calculatePatternSimilarity(pattern1, pattern2) {
    // Simple similarity calculation
    if (typeof pattern1 !== 'object' || typeof pattern2 !== 'object') {
      return pattern1 === pattern2 ? 1 : 0;
    }
    
    const keys1 = Object.keys(pattern1);
    const keys2 = Object.keys(pattern2);
    const allKeys = new Set([...keys1, ...keys2]);
    
    let matches = 0;
    for (const key of allKeys) {
      if (pattern1[key] === pattern2[key]) {
        matches++;
      } else if (typeof pattern1[key] === 'number' && typeof pattern2[key] === 'number') {
        // For numeric values, consider them similar if within 20%
        const diff = Math.abs(pattern1[key] - pattern2[key]);
        const avg = (pattern1[key] + pattern2[key]) / 2;
        if (avg > 0 && diff / avg < 0.2) {
          matches += 0.8;
        }
      }
    }
    
    return allKeys.size > 0 ? matches / allKeys.size : 0;
  }

  countMentorshipPairs() {
    return Array.from(this.members.values())
      .filter(member => member.mentorshipRole === 'mentee')
      .length;
  }

  analyzeConflicts() {
    const recentConflicts = this.conflicts.filter(conflict => 
      new Date(conflict.timestamp) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    );
    
    const conflictTypes = {};
    const severityDistribution = { low: 0, medium: 0, high: 0 };
    
    recentConflicts.forEach(conflict => {
      conflictTypes[conflict.type] = (conflictTypes[conflict.type] || 0) + 1;
      severityDistribution[conflict.severity]++;
    });
    
    return {
      totalConflicts: recentConflicts.length,
      conflictTypes,
      severityDistribution,
      resolutionRate: this.calculateResolutionRate()
    };
  }

  calculateResolutionRate() {
    const totalConflicts = this.conflicts.length;
    const resolvedConflicts = this.resolutions.length;
    
    return totalConflicts > 0 ? resolvedConflicts / totalConflicts : 1;
  }

  generateImprovementSuggestions() {
    const suggestions = [];
    const report = this.generateTeamReport();
    
    // Low participation suggestions
    Object.entries(report.patternConsensus).forEach(([pattern, data]) => {
      if (data.consensusLevel < 0.5) {
        suggestions.push({
          type: 'participation',
          priority: 'high',
          message: `Low participation in ${pattern} patterns (${(data.consensusLevel * 100).toFixed(1)}%)`,
          action: 'Encourage team discussion about coding standards',
          expectedImpact: 'Better code consistency across team'
        });
      }
    });
    
    // Conflict resolution suggestions
    if (report.conflictAnalysis.totalConflicts > 5) {
      suggestions.push({
        type: 'conflict_resolution',
        priority: 'high',
        message: `High number of pattern conflicts (${report.conflictAnalysis.totalConflicts})`,
        action: 'Schedule team meeting to align on coding standards',
        expectedImpact: 'Reduced conflicts and better collaboration'
      });
    }
    
    // Mentorship suggestions
    const juniorMembers = Array.from(this.members.values())
      .filter(member => member.experience === 'junior').length;
    const mentorshipPairs = report.collaborationMetrics.mentorshipPairs;
    
    if (juniorMembers > mentorshipPairs) {
      suggestions.push({
        type: 'mentorship',
        priority: 'medium',
        message: `${juniorMembers - mentorshipPairs} junior members without mentors`,
        action: 'Assign mentors to junior team members',
        expectedImpact: 'Faster onboarding and skill development'
      });
    }
    
    return suggestions;
  }

  // Cleanup and maintenance
  async cleanup() {
    // Remove inactive members (not active for 30+ days)
    const cutoffDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const inactiveMembers = [];
    
    for (const [memberId, member] of this.members) {
      if (new Date(member.lastActive) < cutoffDate) {
        inactiveMembers.push(memberId);
      }
    }
    
    for (const memberId of inactiveMembers) {
      await this.removeTeamMember(memberId);
    }
    
    // Clean old conflicts
    const conflictCutoff = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000); // 90 days
    this.conflicts = this.conflicts.filter(conflict => 
      new Date(conflict.timestamp) > conflictCutoff
    );
    
    console.log(`🧹 Team cleanup complete: removed ${inactiveMembers.length} inactive members`);
  }
}