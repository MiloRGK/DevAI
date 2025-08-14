/**
 * DevAI Guard - Claude Code Integration Entry Point
 * 
 * This is the main entry point for integrating DevAI Guard with Claude Code.
 * It provides a simple API for Claude Code to use DevAI's context enforcement.
 */

import { ClaudeDevAIIntegration } from './claude-integration.js';
import { ResponseValidator } from './response-validator.js';

// Global integration instance
let integrationInstance = null;
let validator = null;

/**
 * Initialize DevAI Guard integration
 */
export async function initializeDevAI(workspacePath) {
  try {
    integrationInstance = new ClaudeDevAIIntegration();
    const result = await integrationInstance.initialize(workspacePath);
    
    if (result.success) {
      validator = new ResponseValidator(integrationInstance.guard);
      console.log('🤖 DevAI Guard: Successfully initialized for Claude Code');
    }
    
    return result;
  } catch (error) {
    console.error('DevAI Guard: Initialization failed:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Process user message before sending to Claude
 */
export async function enhanceUserMessage(message, context = {}) {
  if (!integrationInstance) {
    return { enhancedMessage: message, contextApplied: false, error: 'DevAI not initialized' };
  }
  
  return await integrationInstance.processUserMessage(message, context);
}

/**
 * Validate Claude's response
 */
export async function validateResponse(response, context = {}) {
  if (!validator) {
    return { valid: true, violations: [], message: 'DevAI validation not available' };
  }
  
  return await validator.validateResponse(response, context);
}

/**
 * Get DevAI context summary for current workspace
 */
export function getContextSummary() {
  if (!integrationInstance) {
    return { available: false, message: 'DevAI not initialized' };
  }
  
  return integrationInstance.getContextSummary();
}

/**
 * Get context for specific file
 */
export async function getFileContext(filePath) {
  if (!integrationInstance) {
    return { hasContext: false, message: 'DevAI not initialized' };
  }
  
  return await integrationInstance.getFileContext(filePath);
}

/**
 * Get session statistics
 */
export function getSessionStats() {
  if (!integrationInstance) {
    return { available: false };
  }
  
  return integrationInstance.getSessionStats();
}

/**
 * Enable or disable enforcement
 */
export function setEnforcement(enabled) {
  if (!integrationInstance) {
    return { success: false, message: 'DevAI not initialized' };
  }
  
  return integrationInstance.setEnforcementMode(enabled);
}

/**
 * Refresh DevAI context
 */
export async function refreshContext() {
  if (!integrationInstance) {
    return { success: false, message: 'DevAI not initialized' };
  }
  
  return await integrationInstance.refreshContext();
}

/**
 * Check if DevAI is active
 */
export function isDevAIActive() {
  return integrationInstance && integrationInstance.initialized;
}

/**
 * Generate human-readable violation report
 */
export function formatViolationReport(violations) {
  if (!integrationInstance) {
    return { hasViolations: false, message: 'DevAI not available' };
  }
  
  return integrationInstance.generateViolationReport(violations);
}

/**
 * Cleanup integration
 */
export function cleanup() {
  if (integrationInstance) {
    integrationInstance.cleanup();
    integrationInstance = null;
    validator = null;
  }
}

/**
 * Claude Code Hook - Process Request
 * 
 * This is the main hook that Claude Code would call before processing any user request
 */
export async function processClaudeCodeRequest(userMessage, claudeContext = {}) {
  const result = {
    originalMessage: userMessage,
    enhancedMessage: userMessage,
    contextApplied: false,
    devaiActive: isDevAIActive(),
    timestamp: new Date().toISOString()
  };

  if (isDevAIActive()) {
    try {
      const enhancement = await enhanceUserMessage(userMessage, claudeContext);
      result.enhancedMessage = enhancement.enhancedMessage;
      result.contextApplied = enhancement.contextApplied;
      result.requestType = enhancement.requestType;
      
      if (enhancement.error) {
        result.error = enhancement.error;
      }
    } catch (error) {
      result.error = error.message;
      console.error('DevAI Guard: Error processing request:', error);
    }
  }

  return result;
}

/**
 * Claude Code Hook - Validate Response
 * 
 * This is the hook that Claude Code would call after receiving Claude's response
 */
export async function processClaudeCodeResponse(response, requestContext = {}) {
  const result = {
    response,
    valid: true,
    violations: [],
    suggestions: [],
    devaiActive: isDevAIActive(),
    timestamp: new Date().toISOString()
  };

  if (isDevAIActive()) {
    try {
      const validation = await validateResponse(response, requestContext);
      result.valid = validation.valid;
      result.violations = validation.violations || [];
      result.suggestions = validation.suggestions || [];
      result.summary = validation.summary;
      
      if (validation.error) {
        result.error = validation.error;
      }
    } catch (error) {
      result.error = error.message;
      console.error('DevAI Guard: Error validating response:', error);
    }
  }

  return result;
}

/**
 * Utility - Create DevAI status for UI
 */
export function createDevAIStatus() {
  const status = {
    available: isDevAIActive(),
    timestamp: new Date().toISOString()
  };

  if (status.available) {
    const stats = getSessionStats();
    const summary = getContextSummary();
    
    status.project = summary.project;
    status.rules = summary.rules;
    status.session = {
      requestsEnhanced: stats.requestsEnhanced,
      violationsDetected: stats.violationsDetected,
      effectiveness: stats.effectiveness
    };
  } else {
    status.message = 'DevAI context not available for this workspace';
    status.suggestion = 'Run `devai init` to set up DevAI context';
  }

  return status;
}

/**
 * Export all main functions for different use cases
 */
export default {
  // Main integration functions
  initialize: initializeDevAI,
  enhanceMessage: enhanceUserMessage,
  validateResponse,
  
  // Context functions  
  getContextSummary,
  getFileContext,
  refreshContext,
  
  // Control functions
  setEnforcement,
  isActive: isDevAIActive,
  cleanup,
  
  // Utility functions
  getSessionStats,
  formatViolationReport,
  createStatus: createDevAIStatus,
  
  // Claude Code specific hooks
  processRequest: processClaudeCodeRequest,
  processResponse: processClaudeCodeResponse
};