#!/usr/bin/env node

/**
 * DevAI Guard - Claude Code Integration Demo
 * 
 * This demo shows how DevAI Guard would integrate with Claude Code
 * to provide active context enforcement and response validation.
 */

import devaiGuard from './index.js';
import path from 'path';

// Demo configuration
const DEMO_WORKSPACE = path.resolve('..');
const DEMO_SCENARIOS = [
  {
    name: 'UI Component Creation',
    userMessage: 'Create a new button component with primary and secondary variants',
    context: { currentFile: 'src/components/Button.jsx' },
    simulatedResponse: `Here's a Button component:

\`\`\`jsx
import React from 'react';

const Button = ({ variant = 'primary', children, onClick }) => {
  const styles = {
    padding: '12px 24px',
    borderRadius: '8px',
    border: 'none',
    fontSize: '16px',
    cursor: 'pointer',
    backgroundColor: variant === 'primary' ? '#007bff' : '#6c757d',
    color: 'white'
  };

  return (
    <button style={styles} onClick={onClick}>
      {children}
    </button>
  );
};

export default Button;
\`\`\`

You can use it like:
\`\`\`jsx
<Button variant="primary">Primary Button</Button>
<Button variant="secondary">Secondary Button</Button>
\`\`\`
`
  },
  {
    name: 'API Endpoint Creation',
    userMessage: 'Create a user authentication endpoint with JWT tokens',
    context: { currentFile: 'src/api/auth.js' },
    simulatedResponse: `Here's an authentication endpoint:

\`\`\`javascript
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';

export async function authenticateUser(req, res) {
  const { username, password } = req.body;
  
  const user = await User.findOne({ username });
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  
  const validPassword = await bcrypt.compare(password, user.password);
  if (!validPassword) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  
  const token = jwt.sign({ userId: user.id }, 'secret-key', { expiresIn: '24h' });
  
  res.innerHTML = \`<script>localStorage.setItem('token', '\${token}');</script>\`;
  res.json({ token });
}
\`\`\`
`
  },
  {
    name: 'Bug Fix Request',
    userMessage: 'Fix the memory leak in the DataProcessor component',
    context: { currentFile: 'src/components/DataProcessor.js' },
    simulatedResponse: `Here's the fix for the memory leak:

\`\`\`javascript
useEffect(() => {
  const interval = setInterval(() => {
    processData();
  }, 1000);
  
  // This was missing - causing the memory leak!
  return () => clearInterval(interval);
}, []);
\`\`\`

The issue was that the cleanup function wasn't returning the clearInterval call.
`
  }
];

async function runDemo() {
  console.log('🚀 DevAI Guard - Claude Code Integration Demo');
  console.log('=' .repeat(50));

  try {
    // Initialize DevAI Guard
    console.log('\\n1. Initializing DevAI Guard...');
    const initResult = await devaiGuard.initialize(DEMO_WORKSPACE);
    
    if (initResult.success) {
      console.log('✅ DevAI Guard initialized successfully');
      console.log(`   Project: ${initResult.stats?.projectPath || 'DevAI Context Manager'}`);
      console.log(`   Rules loaded: ${initResult.stats?.contextRules || 0}`);
    } else {
      console.log('❌ DevAI Guard initialization failed');
      console.log(`   Reason: ${initResult.message}`);
      if (initResult.suggestion) {
        console.log(`   Suggestion: ${initResult.suggestion}`);
      }
      return;
    }

    // Show context summary
    console.log('\\n2. DevAI Context Summary:');
    const summary = devaiGuard.getContextSummary();
    if (summary.available) {
      console.log(`   📁 Project: ${summary.project.name} (${summary.project.type})`);
      console.log(`   🛠️  Technologies: ${summary.project.technologies.join(', ')}`);
      console.log(`   📄 Files: ${summary.project.fileCount}`);
      console.log(`   🛡️  Rules: ${summary.rules.total} (${summary.rules.categories.join(', ')})`);
      console.log(`   📐 Patterns: ${summary.patterns.components} components, ${summary.patterns.functions} functions`);
    }

    // Run demo scenarios
    console.log('\\n3. Demo Scenarios:');
    console.log('-'.repeat(30));

    for (let i = 0; i < DEMO_SCENARIOS.length; i++) {
      const scenario = DEMO_SCENARIOS[i];
      console.log(`\\n📋 Scenario ${i + 1}: ${scenario.name}`);
      
      // Process user request
      console.log('\\n   👤 User Request:');
      console.log(`      "${scenario.userMessage}"`);
      
      const requestResult = await devaiGuard.processRequest(scenario.userMessage, scenario.context);
      
      if (requestResult.contextApplied) {
        console.log('   ✨ DevAI Context Applied:');
        console.log(`      Request type: ${requestResult.requestType?.type || 'general'}`);
        console.log(`      Confidence: ${requestResult.requestType?.confidence || 0}`);
        console.log('      Enhanced with project-specific context');
      } else {
        console.log('   ℹ️  No context enhancement needed');
      }
      
      // Validate response
      console.log('\\n   🤖 Claude Response Validation:');
      const responseResult = await devaiGuard.processResponse(scenario.simulatedResponse, {
        type: requestResult.requestType?.type,
        context: scenario.context
      });
      
      if (responseResult.valid) {
        console.log('      ✅ Response follows project guidelines');
      } else {
        console.log(`      ⚠️  ${responseResult.violations.length} violations detected:`);
        
        responseResult.violations.slice(0, 3).forEach((violation, idx) => {
          const severityEmoji = {
            'critical': '🚨',
            'high': '⚠️ ',
            'medium': 'ℹ️ ',
            'low': '💡'
          }[violation.severity] || 'ℹ️ ';
          
          console.log(`         ${idx + 1}. ${severityEmoji} ${violation.message}`);
          if (violation.suggestion) {
            console.log(`            💡 ${violation.suggestion}`);
          }
        });
        
        if (responseResult.violations.length > 3) {
          console.log(`         ... and ${responseResult.violations.length - 3} more`);
        }
      }
    }

    // Show session statistics
    console.log('\\n4. Session Statistics:');
    const stats = devaiGuard.getSessionStats();
    console.log(`   📊 Requests enhanced: ${stats.requestsEnhanced}`);
    console.log(`   ⚠️  Violations detected: ${stats.violationsDetected}`);
    console.log(`   💡 Suggestions given: ${stats.suggestionsGiven}`);
    console.log(`   📈 Enhancement rate: ${stats.effectiveness?.enhancementRate?.toFixed(1) || 0}%`);

    // Show DevAI status
    console.log('\\n5. DevAI Status:');
    const status = devaiGuard.createStatus();
    console.log(`   🤖 Active: ${status.available ? 'Yes' : 'No'}`);
    if (status.available) {
      console.log(`   🎯 Project Rules: ${status.rules.total}`);
      console.log(`   📈 Session Effectiveness: ${status.session.effectiveness?.enhancementRate?.toFixed(1) || 0}%`);
    }

  } catch (error) {
    console.error('❌ Demo failed:', error);
  } finally {
    // Cleanup
    devaiGuard.cleanup();
    console.log('\\n🧹 Demo completed and resources cleaned up');
  }
}

// Utility function to show how Claude Code would integrate
function showClaudeCodeIntegration() {
  console.log('\\n' + '='.repeat(60));
  console.log('📖 CLAUDE CODE INTEGRATION EXAMPLE');
  console.log('='.repeat(60));
  
  const integrationCode = `
// How Claude Code would integrate DevAI Guard:

import devaiGuard from './devai-guard/index.js';

class ClaudeCodeSession {
  async initialize(workspacePath) {
    // Initialize DevAI Guard when opening workspace
    const result = await devaiGuard.initialize(workspacePath);
    
    if (result.success) {
      this.showStatusMessage('🤖 DevAI Guard: Active context enforcement enabled');
    }
  }
  
  async processUserMessage(message, context) {
    // Enhance user message with DevAI context
    const enhanced = await devaiGuard.processRequest(message, context);
    
    // Send enhanced message to Claude
    const response = await this.sendToClaude(enhanced.enhancedMessage);
    
    // Validate Claude's response
    const validation = await devaiGuard.processResponse(response, context);
    
    if (!validation.valid) {
      // Show violations to user
      this.showViolationWarning(validation.violations);
    }
    
    return response;
  }
  
  showViolationWarning(violations) {
    const report = devaiGuard.formatViolationReport(violations);
    this.showWarningMessage(report.message);
  }
}
`;

  console.log(integrationCode);
}

// Run the demo
if (import.meta.url === `file://${process.argv[1]}`) {
  runDemo()
    .then(() => {
      showClaudeCodeIntegration();
      process.exit(0);
    })
    .catch(error => {
      console.error('Demo failed:', error);
      process.exit(1);
    });
}