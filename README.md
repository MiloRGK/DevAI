# DevAI Context Manager

> **Never let AI get lost in your codebase again.** DevAI scans your projects, generates comprehensive context maps, and ensures AI assistants always understand your code patterns, architecture, and conventions.

Inspired by [gigamind.dev](https://gigamind.dev), DevAI creates a knowledge graph of your codebase to dramatically improve AI code generation accuracy and prevent hallucinations on complex projects.

## 🎯 Why DevAI?

**Problem**: AI assistants often struggle with large codebases, missing context about:
- Project architecture and patterns
- Naming conventions and code style
- Existing utilities and components
- Dependencies and relationships
- Domain-specific rules and constraints

**Solution**: DevAI automatically maintains a comprehensive context map that AI tools can access, ensuring they always have the right information to generate accurate, consistent code.

## ✨ Key Features

### 🔍 **Comprehensive Codebase Scanning**
- Analyzes files, dependencies, functions, classes, and components
- Extracts imports, exports, and relationship patterns  
- Calculates complexity metrics and identifies hotspots
- Supports JavaScript, TypeScript, Python, Java, Go, Rust, and more

### 📋 **Multi-Angle Rule Generation**
- **Architectural**: Directory structure, component organization
- **Patterns**: Import/export patterns, naming conventions  
- **Dependencies**: Production/dev dependencies, internal relationships
- **Conventions**: File naming, code style, directory patterns
- **Complexity**: Code complexity analysis and guidelines
- **Security**: Security pattern detection and recommendations
- **Performance**: Bundle analysis and optimization suggestions
- **Testing**: Test coverage patterns and framework detection

### 🤖 **AI Integration**
- **MCP Server**: Direct integration with Claude and compatible AI tools
- **CLAUDE.md**: Auto-generated context file for Claude Code  
- **VS Code Extension**: GitHub Copilot enhancement with project context
- **API Server**: REST endpoints for custom AI tool integration
- **Real-time Updates**: File watcher keeps context fresh as code evolves

### 👀 **Real-time Monitoring**
- Intelligent file watching with change categorization
- Incremental context updates for performance
- Priority-based change handling (config files = high priority)
- Debounced updates to prevent spam

## 🚀 Quick Start

### Installation

**Option 1: npm (Recommended)**
```bash
npm install -g devai-context-manager
```

**Option 2: Quick Install Script**
```bash
# Linux/Mac
curl -fsSL https://raw.githubusercontent.com/your-repo/devai/main/install.sh | bash

# Windows (PowerShell)
iwr https://raw.githubusercontent.com/your-repo/devai/main/install.ps1 | iex
```

**Option 3: VS Code Extension**
Search for "DevAI Context Manager" in VS Code Extensions

### Basic Usage

```bash
# Navigate to your project
cd your-project

# Initialize DevAI context
devai init

# Get AI-friendly quick reference  
devai context quick

# Search your codebase
devai search "Button component"

# Get context for specific file
devai file src/components/App.js

# Start real-time monitoring
devai watch
```

## 🤖 How AI Actually Uses This

Here's the complete integration story:

### 1. **Installation & Setup**
```bash
# Install globally
npm install -g devai-context-manager

# Or use installation script
curl -fsSL https://install.devai.dev | bash
```

### 2. **MCP Integration (Claude)**
Add to your Claude MCP configuration:
```json
{
  "mcpServers": {
    "devai": {
      "command": "devai-mcp-server",
      "args": ["--project", "."]
    }
  }
}
```

Claude then automatically gets access to:
- `get_project_context` - Full project understanding
- `search_project` - Find anything in your codebase
- `get_file_context` - Detailed file analysis
- `get_quick_reference` - Essential project info

### 3. **CLAUDE.md Auto-Generation**
DevAI automatically creates `CLAUDE.md` in your project root:

```markdown
# Your Project - AI Context

## 🎯 Quick Context
- **Project Type**: React Application
- **Technologies**: React, TypeScript, Tailwind CSS
- **Scale**: Medium project (127 files, 15,420 lines)

## 📋 Essential Rules
- Components organized in `src/components/` directory
- Use PascalCase for component names (89.2% adherence)  
- Prefer functional components with hooks

## 🔍 Common Patterns
- `import React from 'react'` (used 45 times)
- `useState`, `useEffect` hooks (high usage)
- Consistent use of TypeScript interfaces
```

### 4. **VS Code Extension**
Install the DevAI extension for:
- Enhanced GitHub Copilot suggestions with project context
- Command palette integration (`Ctrl+Shift+P` → "DevAI")
- Right-click context menus for files
- Automatic context updates as you code

### 5. **API Integration**
For other AI tools:
```bash
# Start API server
devai serve --port 3001

# Access from any tool
curl http://localhost:3001/context
curl http://localhost:3001/search?q=authentication
```

## 📊 Real Examples

### Before DevAI
```
User: "Create a button component"

AI: function Button() {
  return <button>Click me</button>
}
```

### After DevAI
```
User: "Create a button component"

AI: // Following your project's component structure and TypeScript patterns
import React from 'react';
import { ButtonProps } from '../types/components';
import { cn } from '../utils/classNames';

export const Button: React.FC<ButtonProps> = ({ 
  children, 
  variant = 'primary',
  size = 'medium',
  className,
  ...props 
}) => {
  return (
    <button 
      className={cn(
        'btn',
        `btn--${variant}`,
        `btn--${size}`,
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
};
```

## 🔧 Command Reference

```bash
# Core Commands
devai init                     # Initialize project context
devai scan                     # Perform full codebase scan
devai watch                    # Monitor file changes

# Context Access
devai context quick            # AI-optimized overview
devai context full             # Complete project context
devai context rules            # Show all project rules
devai context patterns         # Show common patterns
devai context metrics          # Show code metrics

# Search & Discovery
devai search <query>           # Search files, functions, components
devai file <path>              # Get detailed file context

# Management
devai status                   # Show DevAI status
devai clean                    # Remove context data
devai help                     # Show help
```

## 🏗️ Output Structure

DevAI creates organized context files:

```
.devai/
├── index.json                 # Main index and metadata
├── codebase-map.json         # Complete codebase analysis
├── all-rules.json            # All generated rules
├── rules/                    # Rules by category
│   ├── architectural.json
│   ├── patterns.json
│   └── ...
└── summaries/               # AI-friendly summaries
    ├── project-overview.md
    ├── ai-quick-reference.md
    └── development-guidelines.md

CLAUDE.md                     # Auto-generated context for Claude
```

## 🔒 Privacy & Performance

- **100% Local**: No data leaves your machine
- **Respects .gitignore**: Automatically excludes ignored files  
- **Fast Incremental Updates**: Only re-analyzes changed files
- **Smart Caching**: Optimized for large projects
- **Configurable**: Adjust scanning depth and patterns

## 🆚 Why This Solves the AI Context Problem

| Issue | Without DevAI | With DevAI |
|-------|--------------|------------|
| AI suggests wrong patterns | ❌ Frequent | ✅ Rare |
| Inconsistent naming | ❌ Common | ✅ Consistent |
| Missing project context | ❌ Always | ✅ Never |
| Outdated understanding | ❌ Manual updates | ✅ Auto-updated |
| Large codebase confusion | ❌ Gets lost | ✅ Stays oriented |

## 🚀 Get Started Now

1. **Install**: `npm install -g devai-context-manager`
2. **Initialize**: `devai init` in your project  
3. **Integrate**: Add MCP config for Claude or install VS Code extension
4. **Code**: AI now understands your project patterns!

---

**DevAI Context Manager** - Because AI shouldn't have to guess your codebase patterns.

*⭐ Star this repo if DevAI improves your AI coding experience!*
