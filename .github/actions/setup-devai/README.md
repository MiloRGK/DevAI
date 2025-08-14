# Setup DevAI Action

A comprehensive GitHub Action for installing and configuring DevAI CLI in your workflows.

## Usage

### Basic Setup

```yaml
- name: Setup DevAI
  uses: ./.github/actions/setup-devai
  with:
    version: 'latest'
```

### Advanced Configuration

```yaml
- name: Setup DevAI
  uses: ./.github/actions/setup-devai
  with:
    version: '1.2.3'
    node-version: '18'
    cache: 'true'
    team-id: ${{ secrets.DEVAI_TEAM_ID }}
    api-key: ${{ secrets.DEVAI_API_KEY }}
    config-file: '.devai/config.json'
```

### Team Context Workflow

```yaml
jobs:
  team-sync:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      
      - name: Setup DevAI
        uses: ./.github/actions/setup-devai
        with:
          team-id: 'my-team'
          api-key: ${{ secrets.DEVAI_API_KEY }}
          
      - name: Sync Team Context
        run: devai team sync
```

## Inputs

| Input | Description | Required | Default |
|-------|-------------|----------|---------|
| `version` | DevAI version to install | No | `latest` |
| `node-version` | Node.js version to use | No | `18` |
| `cache` | Enable caching for faster runs | No | `true` |
| `team-id` | Team ID for context operations | No | `''` |
| `api-key` | DevAI API key | No | `''` |
| `config-file` | Path to configuration file | No | `''` |
| `install-only` | Skip configuration setup | No | `false` |

## Outputs

| Output | Description |
|--------|-------------|
| `devai-version` | Installed DevAI version |
| `cache-hit` | Whether cache was used |
| `config-path` | Path to configuration file |

## Features

### 🚀 **Fast Installation**
- Automatic caching of DevAI and Node.js dependencies
- Optimized for CI/CD environments
- Version pinning for reproducible builds

### ⚙️ **Intelligent Configuration**
- Automatic GitHub Actions environment detection
- Team context integration
- API key management
- Custom configuration file support

### 📊 **CI/CD Optimized**
- GitHub-specific environment variables
- Workflow metadata integration
- Verbose logging for debugging
- JSON output formatting

### 🔧 **Flexible Setup**
- Install-only mode for custom configurations
- Multiple Node.js version support
- Custom cache strategies
- Validation and health checks

## Configuration File

Create a `.devai/config.json` file in your repository:

```json
{
  "team": {
    "id": "my-team",
    "autoSync": true,
    "conflictResolution": "majority"
  },
  "ci": {
    "enabled": true,
    "platform": "github-actions",
    "verbose": true
  },
  "patterns": {
    "autoDetect": true,
    "confidence": 0.8
  },
  "output": {
    "format": "json",
    "includeMetrics": true
  }
}
```

## Environment Variables

The action automatically sets these environment variables for DevAI:

- `GITHUB_REPOSITORY` - Current repository
- `GITHUB_RUN_ID` - Workflow run ID
- `GITHUB_SHA` - Commit SHA
- `GITHUB_REF` - Git reference

## Caching Strategy

When `cache: true` (default), the action caches:

- DevAI CLI installation
- Node.js dependencies
- DevAI configuration
- Pattern and rule caches

Cache key format: `devai-{os}-{version}-{node-version}`

## Examples

### Context Analysis on PR

```yaml
name: PR Context Analysis
on:
  pull_request:
    branches: [main]

jobs:
  analyze:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      
      - name: Setup DevAI
        uses: ./.github/actions/setup-devai
        with:
          version: 'latest'
          cache: 'true'
          
      - name: Analyze PR Context
        run: |
          devai scan --type=pr
          devai patterns validate --against-team
```

### Release Context Snapshot

```yaml
name: Release Context
on:
  release:
    types: [published]

jobs:
  snapshot:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      
      - name: Setup DevAI
        uses: ./.github/actions/setup-devai
        with:
          api-key: ${{ secrets.DEVAI_API_KEY }}
          team-id: ${{ secrets.DEVAI_TEAM_ID }}
          
      - name: Create Context Snapshot
        run: |
          devai snapshot create --version=${{ github.event.release.tag_name }}
          devai marketplace publish --public
```

### Multi-Team Sync

```yaml
name: Multi-Team Sync
on:
  schedule:
    - cron: '0 */6 * * *'  # Every 6 hours

jobs:
  sync:
    runs-on: ubuntu-latest
    strategy:
      matrix:
        team: [frontend, backend, mobile, devops]
    steps:
      - uses: actions/checkout@v4
      
      - name: Setup DevAI
        uses: ./.github/actions/setup-devai
        with:
          team-id: ${{ matrix.team }}
          api-key: ${{ secrets.DEVAI_API_KEY }}
          
      - name: Sync Team Context
        run: devai team sync --auto-resolve
```

## Troubleshooting

### Common Issues

**Installation Fails:**
```yaml
- name: Debug DevAI Installation
  if: failure()
  run: |
    npm list -g
    which devai || echo "DevAI not found"
    node --version
```

**Configuration Problems:**
```yaml
- name: Debug DevAI Config
  run: |
    devai config list
    devai config validate
    ls -la ~/.devai/
```

**Cache Issues:**
```yaml
- name: Setup DevAI (no cache)
  uses: ./.github/actions/setup-devai
  with:
    cache: 'false'
```

### Debug Mode

Enable verbose logging:

```yaml
- name: Setup DevAI (debug)
  uses: ./.github/actions/setup-devai
  with:
    version: 'latest'
  env:
    DEVAI_DEBUG: 'true'
    ACTIONS_STEP_DEBUG: 'true'
```

## Security

### API Keys

Store sensitive information in GitHub Secrets:

```yaml
env:
  DEVAI_API_KEY: ${{ secrets.DEVAI_API_KEY }}
  DEVAI_TEAM_TOKEN: ${{ secrets.DEVAI_TEAM_TOKEN }}
```

### Permissions

Minimal required permissions:

```yaml
permissions:
  contents: read      # Read repository content
  actions: read       # Access workflow artifacts
  pull-requests: write # Comment on PRs (optional)
```

## Contributing

To improve this action:

1. Fork the repository
2. Make changes to `.github/actions/setup-devai/`
3. Test with different configurations
4. Submit a pull request

## Version Compatibility

| Action Version | DevAI CLI Version | Node.js Version |
|----------------|-------------------|-----------------|
| v1.x | 1.x - 2.x | 16, 18, 20 |
| v2.x | 2.x - 3.x | 18, 20 |

## Support

- 📖 [DevAI Documentation](https://docs.devai.dev)
- 🐛 [Report Issues](https://github.com/your-org/devai/issues)
- 💬 [Discord Community](https://discord.gg/devai)
- 📧 [Email Support](mailto:support@devai.dev)