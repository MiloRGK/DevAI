// Performance-critical code with various patterns
export class DataProcessor {
    constructor() {
        this.cache = new Map();
        this.listeners = [];
    }
    
    // Potential performance issue: function binding in render-like method
    renderData(data) {
        return data.map(item => {
            return this.processItem.bind(this)(item); // Should be flagged
        });
    }
    
    // Good performance pattern: memoization
    getProcessedData(key) {
        if (this.cache.has(key)) {
            return this.cache.get(key);
        }
        
        const processed = this.expensiveOperation(key);
        this.cache.set(key, processed);
        return processed;
    }
    
    // Potential memory leak: event listeners not cleaned up
    addListener(callback) {
        this.listeners.push(callback);
    }
    
    expensiveOperation(data) {
        // Simulate expensive operation
        return data.split('').reverse().join('');
    }
}