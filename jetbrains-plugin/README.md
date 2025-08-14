# DevAI Context Manager - JetBrains Plugin

The DevAI Context Manager brings intelligent AI context awareness to all JetBrains IDEs, ensuring your AI assistants never get lost in your codebase.

## 🚀 Features

- **Smart Context Generation** - Automatically analyzes your codebase patterns, naming conventions, and architectural decisions
- **Multi-AI Integration** - Works seamlessly with GitHub Copilot, CodeWhisperer, TabNine, Codeium, and more
- **Real-time Updates** - Context stays fresh as your codebase evolves with intelligent file watching
- **Team Collaboration** - Share context patterns across your development team with conflict resolution
- **AI Coaching** - Get suggestions for better AI interactions and coding patterns
- **Visual Dashboard** - See your project context, metrics, and team collaboration at a glance
- **Monorepo Support** - Handles complex project structures with cross-project insights

## 📋 Prerequisites

1. **DevAI CLI** - Install the DevAI command-line tool globally:
   ```bash
   npm install -g devai
   ```

2. **Node.js** - Version 16 or higher
3. **JetBrains IDE** - Version 2023.2 or later (IntelliJ IDEA, WebStorm, PyCharm, etc.)

## 🔧 Installation

### From JetBrains Marketplace (Recommended)

1. Open your JetBrains IDE
2. Go to **File** → **Settings** → **Plugins**
3. Click **Marketplace** tab
4. Search for "DevAI Context Manager"
5. Click **Install** and restart your IDE

### Manual Installation

1. Download the latest `DevAI-Context-Manager.zip` from the [Releases page](https://github.com/your-org/devai/releases)
2. Open your JetBrains IDE
3. Go to **File** → **Settings** → **Plugins**
4. Click the gear icon → **Install Plugin from Disk**
5. Select the downloaded ZIP file
6. Restart your IDE

## 🎯 Quick Start

### 1. Initialize Your Project

After installation, you'll see a new **DevAI** menu in your IDE:

1. Open your project in the IDE
2. Go to **DevAI** → **Initialize Project Context**
3. Wait for the initial scan to complete
4. Your project is now ready for AI-powered development!

### 2. View Context Dashboard

- Open the **DevAI Context** tool window (usually on the right side)
- Explore the different tabs:
  - **Context**: View project patterns, rules, and metrics
  - **Analytics**: See project statistics and insights
  - **Team**: Collaborate with team members (optional)
  - **Settings**: Configure integrations and preferences

### 3. Enable AI Integrations

1. Go to **DevAI** → **Settings** or use the Settings tab in the tool window
2. Enable your preferred AI tools:
   - ✅ Codeium
   - ✅ Amazon CodeWhisperer  
   - ✅ TabNine
3. Configure API keys if required
4. Start coding - your AI assistants now understand your project!

## 💡 Usage Examples

### Explain Code with Context

1. Select any piece of code in your editor
2. Right-click → **Get AI Context for File** or **Explain with Context**
3. Get AI explanations that understand your project's patterns and conventions

### Quick Context View

- Press **Ctrl+Alt+C** to see a quick context overlay
- View current file's patterns, related files, and suggestions

### Toggle File Watcher

- Press **Ctrl+Alt+W** to enable/disable real-time context updates
- Automatically updates context as you modify files

### Team Collaboration

1. Go to **DevAI** → **Sync Team Context**
2. Enter your team ID
3. Share coding patterns and standards across your team
4. Resolve conflicts when team members have different preferences

## ⚙️ Configuration

### Settings Location

- **IDE Level**: **File** → **Settings** → **Tools** → **DevAI Context Manager**
- **Project Level**: DevAI tool window → **Settings** tab

### Key Settings

| Setting | Description | Default |
|---------|-------------|---------|
| Auto-watch files | Enable automatic file monitoring | ✅ Enabled |
| Sync Interval | How often to sync with team | 5 minutes |
| AI Integrations | Which AI tools to enable | None |
| Team ID | Your team identifier for sharing | Empty |
| Context Cache TTL | How long to cache context | 30 minutes |

### Team Settings

```json
{
  "teamId": "my-dev-team",
  "conflictResolution": "majority",
  "enableTeamSync": true,
  "syncInterval": 5
}
```

## 🔌 AI Tool Integration

### Supported AI Tools

| AI Tool | Status | Setup Required |
|---------|--------|----------------|
| GitHub Copilot | ✅ Auto-detected | None |
| Amazon CodeWhisperer | ✅ Supported | API Configuration |
| TabNine | ✅ Supported | API Key |
| Codeium | ✅ Supported | API Key |
| Custom APIs | ⚠️ Beta | Webhook URL |

### Configuration Examples

**Codeium Integration:**
```kotlin
// Settings automatically passed to DevAI core
codeiumSettings = mapOf(
  "apiKey" to "your-api-key",
  "enableContextInjection" to true,
  "maxContextTokens" to 4000
)
```

**CodeWhisperer Integration:**
```kotlin
codewhispererSettings = mapOf(
  "region" to "us-east-1",
  "profile" to "default",
  "enableContextOptimization" to true
)
```

## 📊 Understanding the Dashboard

### Context Tab
- **Project Info**: Type, language, technologies
- **Patterns**: Detected coding patterns and conventions  
- **Rules**: Architectural and coding rules
- **Metrics**: File count, complexity, etc.

### Analytics Tab
- File and line counts
- Technology stack analysis
- Active AI integrations
- Team context status

### Team Tab
- Member collaboration metrics
- Pattern consensus levels
- Conflict resolution status
- Team recommendations

## 🛠️ Troubleshooting

### Common Issues

**"DevAI not found" Error:**
```bash
# Install DevAI globally
npm install -g devai

# Verify installation
devai --version
```

**Plugin Not Loading:**
- Check IDE compatibility (2023.2+)
- Restart IDE after installation
- Check IDE logs for errors

**Context Not Updating:**
- Ensure file watcher is enabled
- Check project permissions
- Verify DevAI service is running

**Team Sync Issues:**
- Verify team ID is correct
- Check network connectivity
- Ensure team members use same DevAI version

### Debug Mode

Enable debug logging in **Settings** → **Advanced** → **Enable Debug Logging**

View logs:
- **IDE Logs**: **Help** → **Show Log in Explorer**
- **DevAI Logs**: Check `.devai/logs/` in your project

## 🚀 Advanced Usage

### Monorepo Projects

DevAI automatically detects monorepo structures:
- Lerna projects
- Nx workspaces
- Yarn workspaces
- Custom monorepos

Configure workspace detection:
```javascript
// .devai/config.js
module.exports = {
  monorepo: {
    type: 'nx', // or 'lerna', 'yarn', 'custom'
    workspaces: ['packages/*', 'apps/*'],
    crossProjectAnalysis: true
  }
}
```

### Custom Rules and Patterns

Create custom analysis rules:
```javascript
// .devai/rules/custom.js
module.exports = {
  name: 'Custom Team Rules',
  patterns: {
    functionNaming: 'camelCase',
    componentStructure: 'functional',
    errorHandling: 'required'
  }
}
```

### API Integration

Integrate with custom AI tools:
```kotlin
// Register custom AI integration
devaiService.enableIntegration("custom-ai", mapOf(
  "webhookUrl" to "https://your-api.com/ai",
  "contextFormat" to "markdown",
  "maxTokens" to 8000
))
```

## 📝 Contributing

We welcome contributions! See our [Contributing Guide](../CONTRIBUTING.md) for details.

### Development Setup

1. Clone the repository
2. Open in IntelliJ IDEA
3. Run the plugin: **Run** → **Run 'Plugin'**
4. Test in the generated IDE instance

### Building

```bash
# Build the plugin
./gradlew buildPlugin

# Generated plugin will be in build/distributions/
```

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](../LICENSE) file for details.

## 🆘 Support

- **Documentation**: [Full Documentation](https://docs.devai.dev)
- **Issues**: [GitHub Issues](https://github.com/your-org/devai/issues)
- **Discord**: [Join our community](https://discord.gg/devai)
- **Email**: support@devai.dev

## 🗺️ Roadmap

- [ ] Visual context flow diagrams
- [ ] AI conversation history
- [ ] Custom pattern templates
- [ ] Integration with more AI tools
- [ ] Advanced team analytics
- [ ] Context marketplace

---

**Transform your AI coding experience from generic to project-perfect!** 🚀