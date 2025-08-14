#!/usr/bin/env node

/**
 * Simple test to verify DevAI Guard functionality
 */

import { DevAIGuard } from './devai-guard.js';
import path from 'path';

async function testDevAIGuard() {
  console.log('🧪 Testing DevAI Guard...\n');

  try {
    // Test DevAI detection
    const guard = new DevAIGuard();
    const projectPath = path.resolve('..');
    
    console.log('1. Testing DevAI detection...');
    const detected = await guard.detectDevAI(projectPath);
    
    if (detected) {
      console.log('✅ DevAI project detected successfully');
      console.log(`   Project path: ${guard.projectPath}`);
      console.log(`   Context rules loaded: ${Object.keys(guard.contextRules).length}`);
    } else {
      console.log('❌ DevAI project not detected');
      return false;
    }

    // Test request enhancement
    console.log('\n2. Testing request enhancement...');
    const testMessage = 'Create a button component with primary and secondary styles';
    const enhanced = await guard.enhanceUserRequest(testMessage, {
      currentFile: 'src/components/Button.jsx'
    });
    
    if (enhanced !== testMessage) {
      console.log('✅ Request successfully enhanced with context');
      console.log(`   Original length: ${testMessage.length} chars`);
      console.log(`   Enhanced length: ${enhanced.length} chars`);
    } else {
      console.log('ℹ️  Request not enhanced (may be expected)');
    }

    // Test response validation  
    console.log('\n3. Testing response validation...');
    const testResponse = `
Here's a button component:

\`\`\`jsx
const Button = ({ variant, children }) => {
  return (
    <button 
      style={{ 
        backgroundColor: '#007bff',
        color: 'white',
        padding: '12px 24px'
      }}
      dangerouslySetInnerHTML={{ __html: children }}
    >
    </button>
  );
};
\`\`\`
    `;

    const validation = await guard.validateResponse(testResponse, {
      type: 'uiComponent'
    });

    console.log(`   Response valid: ${validation.valid}`);
    console.log(`   Violations found: ${validation.violations.length}`);
    
    if (validation.violations.length > 0) {
      console.log('   Sample violations:');
      validation.violations.slice(0, 2).forEach((v, i) => {
        console.log(`     ${i + 1}. [${v.severity}] ${v.message}`);
      });
    }

    // Test guard statistics
    console.log('\n4. Guard statistics:');
    const stats = guard.getStats();
    console.log(`   Active: ${stats.isActive}`);
    console.log(`   Context rules: ${stats.contextRules}`);
    console.log(`   Violations detected: ${stats.violationCount}`);

    console.log('\n✅ DevAI Guard test completed successfully!');
    return true;

  } catch (error) {
    console.error('\n❌ DevAI Guard test failed:', error.message);
    return false;
  }
}

// Run test if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  testDevAIGuard()
    .then(success => {
      process.exit(success ? 0 : 1);
    })
    .catch(error => {
      console.error('Test error:', error);
      process.exit(1);
    });
}

export { testDevAIGuard };