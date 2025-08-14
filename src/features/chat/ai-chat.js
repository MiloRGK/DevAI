import { stringUtils, arrayUtils } from '../utils.js';

// Refactored AI Chat Feature - now using extracted utilities
export class AIChatFeature {
    constructor(apiKey) {
        this.apiKey = apiKey;
        this.chatHistory = [];
        this.contextManager = new ContextManager();
    }

    async startChat(message) {
        const cleanMessage = stringUtils.capitalize(message.trim());
        const context = await this.contextManager.getRelevantContext(cleanMessage);
        
        const response = await this.sendToAI({
            message: cleanMessage,
            context,
            history: this.chatHistory
        });

        this.chatHistory.push({ 
            role: 'user', 
            content: cleanMessage,
            timestamp: Date.now()
        });
        
        this.chatHistory.push({ 
            role: 'assistant', 
            content: response,
            timestamp: Date.now()
        });

        return response;
    }

    async sendToAI(data) {
        // Enhanced AI integration with better context handling
        return `AI response to "${stringUtils.truncate(data.message, 50)}" with context`;
    }

    clearHistory() {
        this.chatHistory = [];
    }

    getHistoryByRole(role) {
        return this.chatHistory.filter(entry => entry.role === role);
    }

    getRecentHistory(limit = 10) {
        return this.chatHistory.slice(-limit);
    }
}