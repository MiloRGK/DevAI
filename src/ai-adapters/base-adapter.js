// Base AI Adapter - Support multiple AI platforms
export class BaseAIAdapter {
  constructor(options = {}) {
    this.maxContextSize = options.maxContextSize || 100000;
    this.platform = options.platform;
  }

  // Each AI platform has different context size limits
  optimizeContextForAI(context) {
    switch (this.platform) {
      case 'claude':
        return this.optimizeForClaude(context);
      case 'gpt4':
        return this.optimizeForGPT4(context);
      case 'copilot':
        return this.optimizeForCopilot(context);
      default:
        return this.optimizeGeneric(context);
    }
  }

  optimizeForClaude(context) {
    // Claude handles longer contexts well, focus on structure
    return {
      format: 'markdown',
      sections: ['quick-context', 'rules', 'patterns', 'architecture'],
      maxSize: 200000
    };
  }

  optimizeForGPT4(context) {
    // GPT-4 prefers concise, well-structured context
    return {
      format: 'json',
      sections: ['essentials', 'patterns', 'conventions'],
      maxSize: 32000
    };
  }

  optimizeForCopilot(context) {
    // Copilot needs immediate, local context
    return {
      format: 'comments',
      sections: ['current-file-patterns', 'related-imports'],
      maxSize: 8000
    };
  }
}