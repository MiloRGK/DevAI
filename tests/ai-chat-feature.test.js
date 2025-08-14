import { describe, test, expect } from '@jest/globals';
import { AIChatFeature } from '../src/features/chat/ai-chat.js';

describe('AIChatFeature', () => {
    let chatFeature;
    
    beforeEach(() => {
        chatFeature = new AIChatFeature('test-api-key');
    });
    
    test('should initialize with empty history', () => {
        expect(chatFeature.chatHistory).toHaveLength(0);
    });
    
    test('should start chat and maintain history', async () => {
        const response = await chatFeature.startChat('Hello');
        
        expect(chatFeature.chatHistory).toHaveLength(2);
        expect(chatFeature.chatHistory[0].role).toBe('user');
        expect(chatFeature.chatHistory[1].role).toBe('assistant');
    });
    
    test('should clear history', () => {
        chatFeature.chatHistory.push({ role: 'user', content: 'test' });
        chatFeature.clearHistory();
        
        expect(chatFeature.chatHistory).toHaveLength(0);
    });
});