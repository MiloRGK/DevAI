/**
 * Claude Code Integration with DevAI Guard
 * 
 * This module provides seamless integration between Claude Code and DevAI Guard
 * for automatic context enforcement and response validation.
 */

import { DevAIGuard } from './devai-guard.js';
import fs from 'fs/promises';
import path from 'path';

export class ClaudeDevAIIntegration {
  constructor() {
    this.guard = new DevAIGuard();
    this.initialized = false;
    this.currentWorkspace = null;
    this.sessionStats = {
      requestsEnhanced: 0,
      violationsDetected: 0,
      suggestionsGiven: 0,
      startTime: Date.now()
    };
  }

  /**
   * Initialize DevAI Guard for the current workspace
   */
  async initialize(workspacePath) {
    try {
      this.currentWorkspace = workspacePath;
      const detected = await this.guard.detectDevAI(workspacePath);
      
      if (detected) {
        this.initialized = true;
        console.log('🤖 Claude Code + DevAI: Integration active');
        return {
          success: true,
          message: 'DevAI Guard activated for this project',
          stats: this.guard.getStats()
        };
      } else {
        console.log('ℹ️  Claude Code: No DevAI context detected - running in standard mode');
        return {
          success: false,
          message: 'No DevAI context found in this workspace',
          suggestion: 'Run `devai init` to set up DevAI context for this project'
        };
      }
    } catch (error) {
      console.error('Claude Code + DevAI: Initialization failed:', error);
      return {
        success: false,
        message: 'Failed to initialize DevAI integration',
        error: error.message
      };
    }
  }

  /**
   * Process user message before sending to Claude
   * This is the main hook point for Claude Code
   */
  async processUserMessage(message, context = {}) {
    if (!this.initialized) {
      return { enhancedMessage: message, contextApplied: false };
    }

    try {
      // Extract context from Claude Code environment
      const requestContext = this.extractClaudeCodeContext(context);
      
      // Enhance message with DevAI context
      const enhancedMessage = await this.guard.enhanceUserRequest(message, requestContext);
      
      const wasEnhanced = enhancedMessage !== message;
      if (wasEnhanced) {
        this.sessionStats.requestsEnhanced++;
      }

      return {
        enhancedMessage,
        contextApplied: wasEnhanced,
        requestType: this.guard.analyzeRequestType(message, requestContext)
      };
    } catch (error) {
      console.error('DevAI Guard: Error processing message:', error);
      return { enhancedMessage: message, contextApplied: false, error: error.message };
    }
  }

  /**
   * Validate Claude's response against DevAI rules
   */
  async validateResponse(response, requestContext = {}) {
    if (!this.initialized) {
      return { valid: true, violations: [], suggestions: [] };
    }

    try {
      const validation = await this.guard.validateResponse(response, requestContext);
      
      if (validation.violations.length > 0) {
        this.sessionStats.violationsDetected += validation.violations.length;
        this.sessionStats.suggestionsGiven += validation.suggestions.length;
        
        console.warn(`⚠️  DevAI Guard: Found ${validation.violations.length} violations in response`);
      }

      return validation;
    } catch (error) {
      console.error('DevAI Guard: Error validating response:', error);
      return { valid: true, violations: [], suggestions: [], error: error.message };
    }
  }

  /**
   * Extract relevant context from Claude Code's environment
   */
  extractClaudeCodeContext(context) {
    const requestContext = {
      currentFile: null,
      openFiles: [],
      workspaceRoot: this.currentWorkspace,
      timestamp: new Date().toISOString()
    };

    // Extract current file if available
    if (context.activeFile) {
      requestContext.currentFile = context.activeFile;
    } else if (context.filePath) {
      requestContext.currentFile = context.filePath;
    }

    // Extract open files if available
    if (context.openFiles && Array.isArray(context.openFiles)) {
      requestContext.openFiles = context.openFiles;
    }

    // Extract selection/cursor context
    if (context.selection) {
      requestContext.selection = context.selection;
    }

    return requestContext;
  }

  /**
   * Generate violation report for Claude Code UI
   */
  generateViolationReport(violations) {
    if (violations.length === 0) {
      return { hasViolations: false, message: '✅ Response follows project guidelines' };
    }

    const criticalViolations = violations.filter(v => v.severity === 'critical');
    const highViolations = violations.filter(v => v.severity === 'high');
    const mediumViolations = violations.filter(v => v.severity === 'medium');

    let report = '⚠️  DevAI Guard detected issues with this response:\n\n';

    if (criticalViolations.length > 0) {
      report += '🚨 **Critical Issues:**\n';
      criticalViolations.forEach((v, i) => {
        report += `${i + 1}. ${v.message}\n`;
        if (v.suggestion) report += `   💡 ${v.suggestion}\n`;
      });
      report += '\n';
    }

    if (highViolations.length > 0) {
      report += '⚠️  **High Priority Issues:**\n';
      highViolations.forEach((v, i) => {
        report += `${i + 1}. ${v.message}\n`;
        if (v.suggestion) report += `   💡 ${v.suggestion}\n`;
      });
      report += '\n';
    }

    if (mediumViolations.length > 0) {
      report += 'ℹ️  **Recommendations:**\n';
      mediumViolations.forEach((v, i) => {
        report += `${i + 1}. ${v.message}\n`;
        if (v.suggestion) report += `   💡 ${v.suggestion}\n`;
      });
    }

    return {
      hasViolations: true,
      message: report,
      criticalCount: criticalViolations.length,
      highCount: highViolations.length,
      mediumCount: mediumViolations.length,
      totalCount: violations.length
    };
  }

  /**
   * Get session statistics
   */
  getSessionStats() {
    const sessionDuration = Date.now() - this.sessionStats.startTime;
    
    return {
      ...this.sessionStats,
      sessionDuration,
      guardStats: this.guard.getStats(),
      effectiveness: {
        enhancementRate: this.sessionStats.requestsEnhanced > 0 ? 
          (this.sessionStats.requestsEnhanced / (this.sessionStats.requestsEnhanced + this.sessionStats.violationsDetected)) * 100 : 0,
        averageViolationsPerRequest: this.sessionStats.requestsEnhanced > 0 ?
          this.sessionStats.violationsDetected / this.sessionStats.requestsEnhanced : 0
      }
    };
  }

  /**
   * Enable/disable DevAI Guard enforcement
   */
  setEnforcementMode(enabled) {
    if (this.initialized) {
      this.guard.setEnforcement(enabled);
      return { success: true, enabled };
    }
    return { success: false, message: 'DevAI Guard not initialized' };
  }

  /**
   * Refresh DevAI context (useful when project files change)
   */
  async refreshContext() {
    if (this.initialized) {
      await this.guard.refreshContext();
      return { success: true, message: 'DevAI context refreshed' };
    }
    return { success: false, message: 'DevAI Guard not initialized' };
  }

  /**
   * Check if DevAI context is available for current file
   */
  async getFileContext(filePath) {
    if (!this.initialized || !filePath) {
      return { hasContext: false };
    }

    try {
      // Get relative path from workspace root
      const relativePath = path.relative(this.currentWorkspace, filePath);
      
      // Load codebase map to find file information
      const mapPath = path.join(this.currentWorkspace, '.devai', 'codebase-map.json');
      const mapData = JSON.parse(await fs.readFile(mapPath, 'utf8'));
      
      const fileInfo = mapData.files.find(f => f.path === relativePath);
      
      if (fileInfo) {
        return {
          hasContext: true,
          fileInfo: {
            language: fileInfo.language,
            complexity: fileInfo.complexity,
            functions: fileInfo.functions?.slice(0, 5) || [],
            components: fileInfo.components?.slice(0, 3) || [],
            dependencies: fileInfo.dependencies?.slice(0, 5) || []
          }
        };
      }

      return { hasContext: false, message: 'File not found in DevAI context' };
    } catch (error) {
      console.warn('DevAI Guard: Could not load file context:', error.message);
      return { hasContext: false, error: error.message };
    }
  }

  /**
   * Generate context summary for display
   */
  getContextSummary() {
    if (!this.initialized) {
      return { available: false, message: 'DevAI context not available' };
    }

    const guardStats = this.guard.getStats();
    const contextData = this.guard.devaiContext;
    
    if (!contextData) {
      return { available: false, message: 'DevAI context could not be loaded' };
    }

    const summary = {
      available: true,
      project: {
        name: contextData.projectInfo.project?.name || 'Unknown',
        type: contextData.projectInfo.project?.type || 'Unknown',
        technologies: contextData.projectInfo.project?.technologies?.slice(0, 5) || [],
        fileCount: contextData.projectInfo.project?.summary?.files || 0
      },
      rules: {
        total: guardStats.contextRules,
        categories: Object.keys(this.guard.contextRules)
      },
      patterns: {
        components: Object.keys(contextData.patterns?.components || {}).length,
        functions: Object.keys(contextData.patterns?.functions || {}).length,
        imports: Object.keys(contextData.patterns?.imports || {}).length
      },
      lastScan: contextData.projectInfo.project?.scanTime || 'Unknown'
    };

    return summary;
  }

  /**
   * Clean up resources
   */
  cleanup() {
    this.initialized = false;
    this.currentWorkspace = null;
    this.guard = new DevAIGuard(); // Reset guard
    console.log('🧹 Claude Code + DevAI: Cleaned up integration');
  }
}