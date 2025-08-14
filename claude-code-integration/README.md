# DevAI Guard - Claude Code Integration

DevAI Guard solves the fundamental problem of AI context enforcement by actively ensuring that AI tools like Claude Code actually follow project guidelines instead of just providing passive context files.

## 🎯 The Problem DevAI Guard Solves

**The Core Issue**: DevAI generates excellent context files (CLAUDE.md, rules, patterns) but has no way to ensure AI tools actually use them consistently. This leads to:

- AI responses that ignore established project patterns
- Inconsistent code generation across sessions
- Security vulnerabilities from not following project rules
- UI inconsistencies when AI doesn't use design tokens
- Architectural violations when AI doesn't understand project structure

**DevAI Guard's Solution**: Active context enforcement that:
- Automatically detects DevAI projects
- Enhances user requests with relevant project context
- Validates AI responses against project rules
- Provides real-time violation warnings and suggestions

## 🏗️ Architecture

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Claude Code   │ ←→ │   DevAI Guard    │ ←→ │  DevAI Context  │
│                 │    │                  │    │                 │
│ • User Messages │    │ • Request Enhance│    │ • Rules (JSON)  │
│ • AI Responses  │    │ • Response Valid │    │ • Patterns      │
│ • File Context  │    │ • Violation Det  │    │ • CLAUDE.md     │
└─────────────────┘    └──────────────────┘    └─────────────────┘
```

### Core Components

1. **DevAIGuard** (`devai-guard.js`) - Core enforcement engine
2. **ClaudeDevAIIntegration** (`claude-integration.js`) - Claude Code wrapper
3. **ResponseValidator** (`response-validator.js`) - Advanced validation system
4. **Main API** (`index.js`) - Public integration interface

## 🚀 Quick Start

### For Claude Code Integration

```javascript
import devaiGuard from './devai-guard/index.js';

// Initialize for workspace
const result = await devaiGuard.initialize('/path/to/project');

if (result.success) {
  console.log('🤖 DevAI Guard: Active for this project');
}
```

### Processing User Requests

```javascript
// Before sending to Claude
const enhanced = await devaiGuard.processRequest(userMessage, {
  currentFile: 'src/components/Button.jsx',
  openFiles: ['src/components/Button.jsx', 'src/styles/theme.css']
});

// Send enhanced.enhancedMessage to Claude instead of original
```

### Validating Responses

```javascript
// After receiving Claude's response
const validation = await devaiGuard.processResponse(claudeResponse, {
  type: 'uiComponent',
  context: { currentFile: 'src/components/Button.jsx' }
});

if (!validation.valid) {
  // Show violations to user
  console.warn('DevAI violations detected:', validation.violations);
}
```

## 🛡️ Validation Rules

DevAI Guard validates responses against multiple rule categories:

### UI Consistency
- ✅ Design token usage instead of hardcoded colors
- ✅ Consistent spacing patterns
- ✅ Component structure adherence
- ❌ Hardcoded CSS values: `color: #007bff`
- ✅ Design tokens: `color: var(--primary-color)`

### Security Patterns
- 🚨 XSS vulnerabilities (`dangerouslySetInnerHTML`, `innerHTML`)
- 🚨 Code injection risks (`eval()`, `document.write()`)
- 🚨 Secret exposure in code
- 🚨 Insecure API patterns

### Architectural Consistency
- ✅ Directory structure adherence
- ✅ Import/export patterns
- ✅ Component organization
- ✅ Dependency management

### Code Quality
- ✅ Naming conventions (camelCase, PascalCase)
- ✅ Complexity thresholds
- ✅ Duplicate code detection
- ✅ Function size limits

## 🎯 Context Enhancement

DevAI Guard intelligently enhances user requests based on:

### Request Type Detection
```javascript
// Automatically detects request types:
"Create a button component" → UI Component context
"Add user authentication" → API Endpoint + Security context  
"Fix the memory leak" → Bug Fix + Testing context
"Refactor the data layer" → Architecture + Patterns context
```

### Smart Context Injection
```javascript
// Original message:
"Create a modal component"

// Enhanced message (automatically added):
--- DevAI Context (uiComponent) ---
📋 Project: E-commerce App (React/TypeScript)
🛠️ Technologies: React, TypeScript, Styled Components

🛡️ Project Rules to Follow:
1. Use design tokens from theme.js for colors and spacing
2. Follow BEM naming convention for CSS classes  
3. All components must be fully accessible (ARIA)

📐 Established Patterns:
- Follow existing component patterns in codebase
--- End DevAI Context ---

Create a modal component
```

## 📊 Real-Time Monitoring

### Violation Detection
```javascript
// Example violation report
{
  "valid": false,
  "violations": [
    {
      "type": "ui_consistency",
      "severity": "high", 
      "message": "Hardcoded color detected: #007bff",
      "suggestion": "Use CSS custom properties like var(--primary-color)"
    },
    {
      "type": "security",
      "severity": "critical",
      "message": "Use of innerHTML poses XSS risk", 
      "suggestion": "Use textContent or create elements safely"
    }
  ]
}
```

### Session Statistics
```javascript
const stats = devaiGuard.getSessionStats();
// {
//   requestsEnhanced: 15,
//   violationsDetected: 3,
//   suggestionsGiven: 7,
//   effectiveness: { enhancementRate: 83.3 }
// }
```

## 🔧 Configuration

### Enable/Disable Enforcement
```javascript
devaiGuard.setEnforcement(false); // Disable validation
devaiGuard.setEnforcement(true);  // Re-enable validation
```

### Custom Validation Rules
```javascript
import { ResponseValidator } from './response-validator.js';

const validator = new ResponseValidator(devaiGuard);

// Add custom validator
validator.addCustomValidator('myRule', (response, analysis, context) => {
  const violations = [];
  
  if (response.includes('TODO')) {
    violations.push({
      message: 'TODO comments should be resolved',
      severity: 'medium',
      suggestion: 'Complete implementation or create issue'
    });
  }
  
  return violations;
});
```

## 📝 File Context

Get DevAI context for specific files:

```javascript
const fileContext = await devaiGuard.getFileContext('src/components/Button.jsx');

// {
//   hasContext: true,
//   fileInfo: {
//     language: 'typescript',
//     complexity: 8,
//     functions: ['Button', 'handleClick'],
//     components: ['Button'],
//     dependencies: ['react', './Button.styles']
//   }
// }
```

## 🎮 Demo

Run the interactive demo:

```bash
cd claude-code-integration
node demo.js
```

The demo shows:
- ✅ DevAI project detection
- ✅ Context enhancement examples
- ✅ Violation detection scenarios
- ✅ Session statistics
- ✅ Integration patterns

## 🔄 Integration Workflow

### Claude Code Integration Pattern

```javascript
class ClaudeCodeSession {
  async processMessage(userMessage, context) {
    // 1. Initialize DevAI Guard (once per workspace)
    if (!this.devaiInitialized) {
      await devaiGuard.initialize(this.workspacePath);
      this.devaiInitialized = true;
    }
    
    // 2. Enhance user message
    const enhanced = await devaiGuard.processRequest(userMessage, context);
    
    // 3. Send to Claude
    const response = await this.sendToClaude(enhanced.enhancedMessage);
    
    // 4. Validate response
    const validation = await devaiGuard.processResponse(response, context);
    
    // 5. Show violations (if any)
    if (!validation.valid) {
      this.showViolationWarnings(validation.violations);
    }
    
    return response;
  }
  
  showViolationWarnings(violations) {
    const critical = violations.filter(v => v.severity === 'critical');
    const high = violations.filter(v => v.severity === 'high');
    
    if (critical.length > 0) {
      this.showModal('🚨 Critical Issues Detected', 
        'The AI response contains security vulnerabilities or critical issues.');
    } else if (high.length > 0) {
      this.showNotification('⚠️ Project Guidelines Violated',
        'The AI response doesn\'t follow established project patterns.');
    }
  }
}
```

## 🎯 Benefits for Claude Code Users

### Automatic Context Application
- ✅ No need to manually copy/paste project context
- ✅ Context is automatically tailored to request type
- ✅ Always uses latest project rules and patterns

### Real-Time Quality Assurance
- ✅ Instant feedback on code quality issues  
- ✅ Security vulnerability detection
- ✅ Consistency enforcement across sessions

### Learning and Improvement
- ✅ Tracks what contexts work best
- ✅ Learns from user corrections
- ✅ Adapts to project evolution

### Seamless Experience
- ✅ Works transparently in background
- ✅ No disruption to normal workflow
- ✅ Optional enforcement (can be disabled)

## 🔮 Future Enhancements

- **VS Code Extension**: Direct integration with VS Code
- **Browser Extension**: Web-based AI tool support
- **MCP Server**: Model Context Protocol integration
- **Team Analytics**: Cross-developer consistency tracking
- **Rule Learning**: AI-powered rule discovery
- **Multi-Project**: Monorepo and workspace support

---

**DevAI Guard transforms passive context into active enforcement, ensuring your AI tools consistently follow your project's established patterns and guidelines.**