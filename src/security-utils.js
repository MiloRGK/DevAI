// Security utility with potential issues for testing
export class SecurityUtils {
    // Potential security issue: eval usage
    executeCode(code) {
        return eval(code); // DevAI should detect this
    }
    
    // Potential XSS vulnerability
    renderHTML(userInput) {
        document.getElementById('content').innerHTML = userInput; // Should be detected
    }
    
    // Environment variable exposure
    getConfig() {
        return {
            apiKey: process.env.API_KEY,
            dbPassword: process.env.DB_PASSWORD // Should be flagged
        };
    }
    
    // Good security practice
    sanitizeInput(input) {
        return input.replace(/<script[^>]*>.*?</script>/gi, '');
    }
}