# DevAI Installation Guide

## 📦 Installation Methods

### Method 1: NPM Package (Recommended)

**Global Installation:**
```bash
npm install -g devai-context-manager
```

**Verify Installation:**
```bash
devai --version
devai help
```

### Method 2: Local Project Installation

```bash
cd your-project
npm install devai-context-manager --save-dev
```

**Usage with npx:**
```bash
npx devai init
npx devai scan
```

### Method 3: Direct from Source

```bash
git clone https://github.com/devai-tools/devai-context-manager.git
cd devai-context-manager
npm install
npm link    # Makes 'devai' command available globally
```

## 🚀 Quick Setup for Any Project

### Step 1: Navigate to Your Project
```bash
cd path/to/your-project
```

### Step 2: Initialize DevAI
```bash
devai init
```

This will:
- ✅ Scan your entire codebase
- ✅ Generate analysis rules (8 different types)
- ✅ Create `.devai/` directory with context files
- ✅ Generate `CLAUDE.md` with AI-friendly summary
- ✅ Start file watching (if desired)

### Step 3: Verify Setup
```bash
devai report
```

You should see output like:
```
# DevAI Context Report

## Project Status
- **Name**: your-project
- **Files Tracked**: 156
- **Lines of Code**: 12,450
- **Last Updated**: 2025-08-14T10:30:15.123Z

## Available Context Files
- **overview**: summaries/project-overview.md
- **techStack**: summaries/tech-stack.md
- **architecture**: summaries/architecture.md
...
```

## 📁 What Gets Created

After running `devai init`, you'll have:

```
your-project/
├── .devai/                    # Context directory
│   ├── index.json            # File index and metadata
│   ├── codebase-map.json     # Complete project analysis
│   ├── all-rules.json        # Combined rules file
│   ├── rules/                # Individual rule categories
│   │   ├── architectural.json
│   │   ├── patterns.json
│   │   ├── dependencies.json
│   │   ├── conventions.json
│   │   ├── complexity.json
│   │   ├── security.json
│   │   ├── performance.json
│   │   └── testing.json
│   └── summaries/            # AI-friendly summaries
│       ├── project-overview.md
│       ├── tech-stack.md
│       ├── architecture.md
│       ├── development-guidelines.md
│       └── ai-quick-reference.md
├── CLAUDE.md                  # Auto-generated AI context
└── [your existing files...]
```

## ⚙️ Configuration (Optional)

Create `.devaiconfig.json` in your project root to customize:

```json
{
  "ignore": [
    "node_modules/**",
    ".git/**", 
    "dist/**",
    "*.log",
    "tmp/**"
  ],
  "include": [
    "src/**",
    "lib/**",
    "test/**"
  ],
  "maxFileSize": "1MB",
  "languages": ["javascript", "typescript", "python"],
  "complexityThreshold": 20,
  "updateOnSave": true
}
```

## 🎯 Testing Installation

Create a simple test to verify DevAI is working:

### Test Script
```javascript
// test-devai.js
console.log('DevAI Test Project');

function testFunction() {
  return 'Hello DevAI!';
}

export { testFunction };
```

### Run Test
```bash
echo "console.log('DevAI Test');" > test-file.js
devai scan
devai report
rm test-file.js
```

You should see DevAI detect and process the file change.

## 🔧 Commands Reference

| Command | Description | Example |
|---------|-------------|---------|
| `devai init` | Initialize DevAI in project | `devai init` |
| `devai scan` | Perform full codebase scan | `devai scan` |
| `devai watch` | Start real-time monitoring | `devai watch` |
| `devai report` | Show context summary | `devai report` |
| `devai help` | Show all commands | `devai help` |

## 🐛 Troubleshooting

### Issue: "devai: command not found"
**Solution:** Install globally or use npx
```bash
npm install -g devai-context-manager
# OR
npx devai-context-manager init
```

### Issue: "Permission denied" on Linux/Mac
**Solution:** Use sudo or fix npm permissions
```bash
sudo npm install -g devai-context-manager
# OR fix npm permissions (recommended)
mkdir ~/.npm-global
npm config set prefix '~/.npm-global'
echo 'export PATH=~/.npm-global/bin:$PATH' >> ~/.bashrc
source ~/.bashrc
```

### Issue: DevAI not detecting file changes
**Solution:** Check file watcher is running
```bash
devai watch
# Should show: "DevAI is now watching for file changes..."
```

### Issue: Context files not updating
**Solution:** Force rescan
```bash
devai scan
```

### Issue: Large project taking too long
**Solution:** Add ignore patterns
```json
{
  "ignore": [
    "node_modules/**",
    "dist/**", 
    "build/**",
    "coverage/**",
    "*.min.js"
  ]
}
```

## ✅ Verification Checklist

After installation, verify these work:

- [ ] `devai --version` shows version number
- [ ] `devai init` creates `.devai/` directory  
- [ ] `devai scan` processes your files
- [ ] `devai report` shows project summary
- [ ] `CLAUDE.md` is created and updated
- [ ] File changes trigger context updates (with `devai watch`)

## 🆘 Need Help?

- 📖 **Full Documentation**: [README.md](README.md)
- 🐛 **Issues**: [GitHub Issues](https://github.com/devai-tools/devai-context-manager/issues)
- 💬 **Discussions**: [GitHub Discussions](https://github.com/devai-tools/devai-context-manager/discussions)

## Next Steps

Once installed:
1. Read [README.md](README.md) for complete feature overview
2. Configure your AI tools to use the generated context
3. Start coding with enhanced AI assistance!

---

**You're all set!** 🎉 DevAI is now maintaining context for your project.