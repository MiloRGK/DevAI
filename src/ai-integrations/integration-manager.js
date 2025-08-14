import { CodeiumIntegration } from './codeium-integration.js';
import { CodeWhispererIntegration } from './codewisperer-integration.js';
import { TabNineIntegration } from './tabnine-integration.js';
import { EventEmitter } from 'events';

export class IntegrationManager extends EventEmitter {
  constructor(options = {}) {
    super();
    
    this.integrations = new Map();
    this.activeIntegrations = new Set();
    this.contextCache = new Map();
    this.options = options;
    
    // Register available integrations
    this.registerIntegration('codeium', CodeiumIntegration);
    this.registerIntegration('codewhisperer', CodeWhispererIntegration);
    this.registerIntegration('tabnine', TabNineIntegration);
  }

  registerIntegration(name, IntegrationClass) {
    this.integrations.set(name, IntegrationClass);
  }

  async enableIntegration(name, options = {}) {
    if (!this.integrations.has(name)) {
      throw new Error(`Unknown integration: ${name}`);
    }

    const IntegrationClass = this.integrations.get(name);
    const integration = new IntegrationClass(options);
    
    try {
      // Test the integration
      await integration.healthCheck();
      
      this.activeIntegrations.add(integration);
      console.log(`✅ ${name} integration enabled`);
      
      this.emit('integrationEnabled', { name, integration });
      
      return integration;
    } catch (error) {
      console.error(`❌ Failed to enable ${name} integration: ${error.message}`);
      throw error;
    }
  }

  async disableIntegration(name) {
    const integration = this.getIntegration(name);
    if (integration) {
      this.activeIntegrations.delete(integration);
      console.log(`🔌 ${name} integration disabled`);
      
      this.emit('integrationDisabled', { name, integration });
    }
  }

  getIntegration(name) {
    return Array.from(this.activeIntegrations).find(integration => integration.name === name);
  }

  getActiveIntegrations() {
    return Array.from(this.activeIntegrations);
  }

  async sendContextToAll(context, options = {}) {
    const results = [];
    
    for (const integration of this.activeIntegrations) {
      try {
        const result = await integration.sendContext(context, options);
        results.push(result);
        
        this.emit('contextSent', {
          integration: integration.name,
          success: result.success,
          tokensUsed: result.tokensUsed
        });
      } catch (error) {
        const errorResult = {
          success: false,
          integration: integration.name,
          error: error.message
        };
        results.push(errorResult);
        
        this.emit('contextSendError', {
          integration: integration.name,
          error: error.message
        });
      }
    }
    
    return results;
  }

  async sendContextToIntegration(integrationName, context, options = {}) {
    const integration = this.getIntegration(integrationName);
    if (!integration) {
      throw new Error(`Integration ${integrationName} not found or not active`);
    }

    return integration.sendContext(context, options);
  }

  // Smart context optimization based on integration capabilities
  async optimizeContextForIntegrations(context) {
    const optimizations = new Map();
    
    for (const integration of this.activeIntegrations) {
      const capabilities = integration.getCapabilities();
      const optimized = integration.optimizeContextForModel(context, {
        maxTokens: capabilities.maxTokens,
        priority: capabilities.contextPriority
      });
      
      optimizations.set(integration.name, optimized);
    }
    
    return optimizations;
  }

  // Batch context updates for efficiency
  async batchContextUpdate(contexts) {
    const updatePromises = [];
    
    for (const [contextKey, context] of Object.entries(contexts)) {
      for (const integration of this.activeIntegrations) {
        updatePromises.push(
          integration.sendContext(context).then(result => ({
            contextKey,
            integration: integration.name,
            result
          })).catch(error => ({
            contextKey,
            integration: integration.name,
            error: error.message
          }))
        );
      }
    }
    
    const results = await Promise.allSettled(updatePromises);
    
    // Group results by integration
    const groupedResults = {};
    results.forEach(result => {
      if (result.status === 'fulfilled') {
        const { integration, contextKey, result: integrationResult, error } = result.value;
        if (!groupedResults[integration]) groupedResults[integration] = {};
        groupedResults[integration][contextKey] = integrationResult || { error };
      }
    });
    
    return groupedResults;
  }

  // Health monitoring for all integrations
  async healthCheckAll() {
    const healthResults = [];
    
    for (const integration of this.activeIntegrations) {
      try {
        const health = await integration.healthCheck();
        healthResults.push(health);
      } catch (error) {
        healthResults.push({
          status: 'unhealthy',
          integration: integration.name,
          error: error.message
        });
      }
    }
    
    return healthResults;
  }

  // Integration statistics
  getIntegrationStats() {
    const stats = {
      total: this.integrations.size,
      active: this.activeIntegrations.size,
      available: Array.from(this.integrations.keys()),
      active_details: []
    };
    
    for (const integration of this.activeIntegrations) {
      const capabilities = integration.getCapabilities();
      stats.active_details.push({
        name: integration.name,
        maxTokens: capabilities.maxTokens,
        supportsStreaming: capabilities.supportsStreaming,
        supportsCodeCompletion: capabilities.supportsCodeCompletion,
        supportsChat: capabilities.supportsChat,
        contextPriority: capabilities.contextPriority
      });
    }
    
    return stats;
  }

  // Auto-detection of available integrations
  async autoDetectIntegrations() {
    const detectionResults = [];
    
    for (const [name, IntegrationClass] of this.integrations) {
      try {
        const testIntegration = new IntegrationClass();
        await testIntegration.ping();
        
        detectionResults.push({
          name,
          available: true,
          canAutoEnable: true
        });
      } catch (error) {
        detectionResults.push({
          name,
          available: false,
          error: error.message,
          canAutoEnable: false
        });
      }
    }
    
    return detectionResults;
  }

  // Context caching for performance
  setCachedContext(key, context, ttl = 300000) { // 5 minutes default TTL
    this.contextCache.set(key, {
      context,
      timestamp: Date.now(),
      ttl
    });
  }

  getCachedContext(key) {
    const cached = this.contextCache.get(key);
    if (!cached) return null;
    
    if (Date.now() - cached.timestamp > cached.ttl) {
      this.contextCache.delete(key);
      return null;
    }
    
    return cached.context;
  }

  clearContextCache() {
    this.contextCache.clear();
  }

  // Integration-specific context routing
  async routeContextByTask(context, task = 'completion') {
    const routingMap = {
      completion: ['codeium', 'tabnine', 'codewhisperer'],
      explanation: ['tabnine', 'codewhisperer'],
      security: ['codewhisperer'],
      aws: ['codewhisperer'],
      general: ['codeium', 'tabnine']
    };
    
    const preferredIntegrations = routingMap[task] || routingMap.general;
    const results = [];
    
    for (const integrationName of preferredIntegrations) {
      const integration = this.getIntegration(integrationName);
      if (integration) {
        try {
          const result = await integration.sendContext(context);
          results.push({ integration: integrationName, result });
        } catch (error) {
          results.push({ 
            integration: integrationName, 
            error: error.message 
          });
        }
      }
    }
    
    return results;
  }

  // File change propagation to all integrations
  async propagateFileChange(filePath, eventType, fileContext) {
    const propagationPromises = [];
    
    for (const integration of this.activeIntegrations) {
      if (typeof integration.onFileChange === 'function') {
        propagationPromises.push(
          integration.onFileChange(filePath, eventType, fileContext)
            .then(() => ({ integration: integration.name, success: true }))
            .catch(error => ({ 
              integration: integration.name, 
              success: false, 
              error: error.message 
            }))
        );
      }
    }
    
    const results = await Promise.allSettled(propagationPromises);
    
    this.emit('fileChangePropagated', {
      filePath,
      eventType,
      results: results.map(r => r.status === 'fulfilled' ? r.value : r.reason)
    });
    
    return results;
  }

  // Configuration management
  async loadConfiguration(config) {
    const { integrations = {} } = config;
    
    for (const [name, integrationConfig] of Object.entries(integrations)) {
      if (integrationConfig.enabled) {
        try {
          await this.enableIntegration(name, integrationConfig.options || {});
        } catch (error) {
          console.warn(`Failed to auto-enable ${name}: ${error.message}`);
        }
      }
    }
  }

  getConfiguration() {
    const config = {
      integrations: {}
    };
    
    for (const integration of this.activeIntegrations) {
      config.integrations[integration.name] = {
        enabled: true,
        capabilities: integration.getCapabilities(),
        options: {} // Don't expose sensitive options
      };
    }
    
    return config;
  }

  // Performance metrics
  getPerformanceMetrics() {
    return {
      contextCacheSize: this.contextCache.size,
      activeIntegrationsCount: this.activeIntegrations.size,
      lastHealthCheck: this.lastHealthCheck,
      eventCounts: this.eventCounts || {}
    };
  }

  // Cleanup
  async shutdown() {
    console.log('🔄 Shutting down Integration Manager...');
    
    // Disable all integrations
    const integrationNames = Array.from(this.activeIntegrations).map(i => i.name);
    for (const name of integrationNames) {
      await this.disableIntegration(name);
    }
    
    // Clear cache
    this.clearContextCache();
    
    // Remove all listeners
    this.removeAllListeners();
    
    console.log('✅ Integration Manager shutdown complete');
  }
}