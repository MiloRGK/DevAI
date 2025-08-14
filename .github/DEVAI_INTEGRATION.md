# DevAI GitHub Actions Integration Guide

This guide shows you how to integrate DevAI's powerful context analysis into your GitHub Actions workflows.

## 🚀 Quick Start

### 1. Basic Context Analysis

Add this workflow to analyze context on every PR:

```yaml
# .github/workflows/devai-context.yml
name: DevAI Context Analysis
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
        
      - name: Analyze Context
        run: devai scan --output=analysis.json
        
      - name: Comment on PR
        uses: ./.github/actions/context-pr-comment
        with:
          analysis-file: analysis.json
```

### 2. Team Context Synchronization

Keep your team's context patterns in sync:

```yaml
# .github/workflows/team-sync.yml
name: Team Context Sync
on:
  schedule:
    - cron: '0 */6 * * *'  # Every 6 hours
  workflow_dispatch:

jobs:
  sync:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      
      - name: Setup DevAI
        uses: ./.github/actions/setup-devai
        with:
          team-id: ${{ secrets.DEVAI_TEAM_ID }}
          api-key: ${{ secrets.DEVAI_API_KEY }}
          
      - name: Sync Team Context
        run: devai team sync --auto-resolve
```

### 3. Release Context Snapshots

Create context snapshots for every release:

```yaml
# .github/workflows/release-context.yml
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
        
      - name: Create Snapshot
        run: |
          devai snapshot create --version=${{ github.event.release.tag_name }}
          
      - name: Upload to Release
        uses: actions/upload-release-asset@v1
        with:
          upload_url: ${{ github.event.release.upload_url }}
          asset_path: .devai/snapshots/devai-snapshot-*.json
          asset_name: devai-context-snapshot.json
          asset_content_type: application/json
```

## 🛠 Available Actions

### Setup DevAI Action

**Path**: `.github/actions/setup-devai`

Installs and configures DevAI CLI for GitHub Actions.

**Inputs:**
- `version`: DevAI version (default: `latest`)
- `team-id`: Team ID for context operations
- `api-key`: DevAI API key for authenticated features
- `cache`: Enable caching (default: `true`)

**Example:**
```yaml
- name: Setup DevAI
  uses: ./.github/actions/setup-devai
  with:
    version: '1.2.3'
    team-id: 'frontend-team'
    api-key: ${{ secrets.DEVAI_API_KEY }}
```

### Context PR Comment Action

**Path**: `.github/actions/context-pr-comment`

Creates intelligent PR comments with context analysis results.

**Inputs:**
- `analysis-file`: Path to DevAI analysis JSON file
- `comment-mode`: `create`, `update`, or `replace` (default: `update`)
- `health-threshold`: Health score threshold for warnings (default: `70`)
- `show-suggestions`: Show improvement suggestions (default: `true`)

**Example:**
```yaml
- name: Comment Analysis Results
  uses: ./.github/actions/context-pr-comment
  with:
    analysis-file: devai-analysis.json
    health-threshold: 80
    show-suggestions: true
```

## 📋 Workflow Templates

### Complete PR Analysis Workflow

```yaml
name: Complete DevAI PR Analysis

on:
  pull_request:
    branches: [main, develop]
    types: [opened, synchronize, reopened]

env:
  NODE_VERSION: '18'

jobs:
  devai-analysis:
    name: DevAI Context Analysis
    runs-on: ubuntu-latest
    timeout-minutes: 15
    
    permissions:
      contents: read
      pull-requests: write
      checks: write
      
    steps:
      - name: Checkout Code
        uses: actions/checkout@v4
        with:
          fetch-depth: 0  # Full history for better analysis
          
      - name: Setup DevAI
        uses: ./.github/actions/setup-devai
        with:
          version: 'latest'
          cache: true
          team-id: ${{ secrets.DEVAI_TEAM_ID }}
          api-key: ${{ secrets.DEVAI_API_KEY }}
          
      - name: Run Context Analysis
        id: analysis
        run: |
          devai scan --type=pr --output=pr-analysis.json
          
          # Extract metrics for status checks
          HEALTH_SCORE=$(jq -r '.health.overall // 0' pr-analysis.json)
          PATTERN_COUNT=$(jq -r '.patterns | length // 0' pr-analysis.json)
          
          echo "health-score=$HEALTH_SCORE" >> $GITHUB_OUTPUT
          echo "pattern-count=$PATTERN_COUNT" >> $GITHUB_OUTPUT
          
      - name: Validate Against Team Patterns
        run: |
          devai validate --against-team --output=validation.json
          
      - name: Create Status Check
        uses: actions/github-script@v7
        with:
          script: |
            const healthScore = ${{ steps.analysis.outputs.health-score }};
            const state = healthScore >= 80 ? 'success' : healthScore >= 60 ? 'pending' : 'failure';
            
            github.rest.repos.createCommitStatus({
              owner: context.repo.owner,
              repo: context.repo.repo,
              sha: context.sha,
              state: state,
              description: `Health Score: ${healthScore}%`,
              context: 'DevAI Context Analysis'
            });
            
      - name: Comment on PR
        uses: ./.github/actions/context-pr-comment
        with:
          analysis-file: pr-analysis.json
          health-threshold: 70
          include-details: true
          
      - name: Upload Analysis Artifacts
        uses: actions/upload-artifact@v3
        with:
          name: devai-pr-analysis
          path: |
            pr-analysis.json
            validation.json
          retention-days: 30
```

### Multi-Environment Context Sync

```yaml
name: Multi-Environment Context Sync

on:
  schedule:
    - cron: '0 2 * * *'  # Daily at 2 AM
  workflow_dispatch:
    inputs:
      environments:
        description: 'Environments to sync (comma-separated)'
        default: 'dev,staging,prod'

jobs:
  sync-environments:
    runs-on: ubuntu-latest
    strategy:
      matrix:
        environment: ${{ fromJson(format('[{0}]', github.event.inputs.environments || '"dev","staging","prod"')) }}
      fail-fast: false
      
    environment: ${{ matrix.environment }}
    
    steps:
      - uses: actions/checkout@v4
      
      - name: Setup DevAI
        uses: ./.github/actions/setup-devai
        with:
          team-id: ${{ secrets[format('DEVAI_TEAM_ID_{0}', matrix.environment)] }}
          api-key: ${{ secrets[format('DEVAI_API_KEY_{0}', matrix.environment)] }}
          
      - name: Sync Environment Context
        run: |
          echo "🌍 Syncing context for environment: ${{ matrix.environment }}"
          devai team sync --environment=${{ matrix.environment }}
```

### Security Context Scanning

```yaml
name: DevAI Security Context Scan

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]
  schedule:
    - cron: '0 0 * * 0'  # Weekly

jobs:
  security-scan:
    runs-on: ubuntu-latest
    
    permissions:
      contents: read
      security-events: write
      
    steps:
      - uses: actions/checkout@v4
      
      - name: Setup DevAI
        uses: ./.github/actions/setup-devai
        
      - name: Security Context Analysis
        run: |
          devai security-scan --output=security-report.json
          
      - name: Check for Security Issues
        id: security-check
        run: |
          HIGH_ISSUES=$(jq -r '.issues | map(select(.severity == "high")) | length' security-report.json)
          CRITICAL_ISSUES=$(jq -r '.issues | map(select(.severity == "critical")) | length' security-report.json)
          
          echo "high-issues=$HIGH_ISSUES" >> $GITHUB_OUTPUT
          echo "critical-issues=$CRITICAL_ISSUES" >> $GITHUB_OUTPUT
          
          if [ "$CRITICAL_ISSUES" -gt 0 ]; then
            echo "❌ Critical security issues found in context patterns!"
            exit 1
          fi
          
      - name: Upload SARIF Report
        if: always()
        uses: github/codeql-action/upload-sarif@v2
        with:
          sarif_file: security-report.sarif
```

## 🔧 Configuration

### Secrets Setup

Configure these secrets in your repository:

| Secret | Description | Required |
|--------|-------------|----------|
| `DEVAI_API_KEY` | DevAI API key for authenticated operations | For team features |
| `DEVAI_TEAM_ID` | Your team identifier | For team sync |
| `DEVAI_TEAM_TOKEN` | Team-specific authentication token | For team management |
| `DEVAI_MARKETPLACE_TOKEN` | Context marketplace publishing token | For marketplace |

### Repository Variables

Set these repository variables for configuration:

| Variable | Description | Example |
|----------|-------------|---------|
| `DEVAI_TEAMS` | JSON array of team IDs | `["frontend", "backend"]` |
| `DEVAI_HEALTH_THRESHOLD` | Default health threshold | `75` |
| `DEVAI_AUTO_SYNC` | Enable automatic team sync | `true` |

### DevAI Configuration File

Create `.devai/config.json` in your repository:

```json
{
  "version": "1.0",
  "team": {
    "autoSync": true,
    "conflictResolution": "majority",
    "notifications": {
      "slack": {
        "webhook": "SLACK_WEBHOOK_URL",
        "channel": "#dev-team"
      }
    }
  },
  "ci": {
    "enabled": true,
    "healthThreshold": 75,
    "failOnLowScore": false,
    "commentOnPR": true
  },
  "patterns": {
    "autoDetect": true,
    "confidenceThreshold": 0.8,
    "excludePatterns": [
      "test/**",
      "*.spec.js"
    ]
  }
}
```

## 📊 Monitoring and Reporting

### Workflow Status Badges

Add status badges to your README:

```markdown
[![DevAI Context](https://github.com/your-org/your-repo/workflows/DevAI%20Context%20Analysis/badge.svg)](https://github.com/your-org/your-repo/actions/workflows/devai-context.yml)
[![Team Sync](https://github.com/your-org/your-repo/workflows/Team%20Context%20Sync/badge.svg)](https://github.com/your-org/your-repo/actions/workflows/team-sync.yml)
```

### Context Health Dashboard

Create a workflow that generates a context health dashboard:

```yaml
name: Context Health Dashboard

on:
  schedule:
    - cron: '0 8 * * 1'  # Weekly on Monday morning

jobs:
  dashboard:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      
      - name: Setup DevAI
        uses: ./.github/actions/setup-devai
        
      - name: Generate Dashboard
        run: |
          devai dashboard generate --format=html --output=context-dashboard.html
          
      - name: Deploy Dashboard
        uses: peaceiris/actions-gh-pages@v3
        with:
          github_token: ${{ secrets.GITHUB_TOKEN }}
          publish_dir: ./
          destination_dir: dashboard
```

## 🐛 Troubleshooting

### Common Issues

**DevAI Installation Fails:**
```yaml
- name: Debug Installation
  if: failure()
  run: |
    npm list -g
    node --version
    npm --version
```

**Team Sync Issues:**
```yaml
- name: Debug Team Sync
  run: |
    devai config list
    devai team status
    devai team members
```

**Analysis Errors:**
```yaml
- name: Debug Analysis
  run: |
    devai scan --dry-run --verbose
    ls -la .devai/
```

### Performance Optimization

**Reduce Analysis Time:**
```yaml
- name: Setup DevAI (optimized)
  uses: ./.github/actions/setup-devai
  with:
    cache: true
    
- name: Quick Analysis
  run: devai scan --fast --skip-large-files
```

**Conditional Analysis:**
```yaml
- name: Check for Changes
  id: changes
  uses: dorny/paths-filter@v2
  with:
    filters: |
      code:
        - 'src/**'
        - 'lib/**'
        - '*.js'
        - '*.ts'
        
- name: Run DevAI Analysis
  if: steps.changes.outputs.code == 'true'
  run: devai scan
```

## 📚 Advanced Examples

### Custom Comment Templates

Create `.devai/templates/pr-comment.md`:

```markdown
## {{STATUS_EMOJI}} DevAI Analysis Report

**Health Score:** {{HEALTH_SCORE}}% | **Patterns:** {{PATTERN_COUNT}} | **Rules:** {{RULE_COUNT}}

### 📈 Trends
{{#if HEALTH_IMPROVED}}
✅ Health score improved by {{HEALTH_DELTA}}%
{{else}}
{{#if HEALTH_DECLINED}}
⚠️ Health score declined by {{HEALTH_DELTA}}%
{{/if}}
{{/if}}

### 🎯 Focus Areas
{{TOP_CONCERNS}}

---
*Powered by DevAI Context Manager*
```

Use in workflow:
```yaml
- name: Custom PR Comment
  uses: ./.github/actions/context-pr-comment
  with:
    analysis-file: analysis.json
    custom-template: .devai/templates/pr-comment.md
```

### Integration with Other Tools

**Slack Notifications:**
```yaml
- name: Notify Slack
  if: steps.analysis.outputs.health-score < 70
  uses: 8398a7/action-slack@v3
  with:
    status: warning
    text: |
      DevAI Health Score Alert: ${{ steps.analysis.outputs.health-score }}%
      Repository: ${{ github.repository }}
      PR: ${{ github.event.pull_request.html_url }}
  env:
    SLACK_WEBHOOK_URL: ${{ secrets.SLACK_WEBHOOK }}
```

**Jira Integration:**
```yaml
- name: Create Jira Ticket
  if: steps.analysis.outputs.health-score < 60
  uses: atlassian/gajira-create@v3
  with:
    project: DEV
    issuetype: Task
    summary: "DevAI: Low context health in ${{ github.repository }}"
    description: |
      DevAI detected low context health score: ${{ steps.analysis.outputs.health-score }}%
      
      Repository: ${{ github.repository }}
      PR: ${{ github.event.pull_request.html_url }}
      
      Please review and improve code patterns.
```

## 🎯 Best Practices

1. **Start Simple**: Begin with basic PR analysis
2. **Team Adoption**: Gradually introduce team sync features
3. **Thresholds**: Set appropriate health score thresholds for your team
4. **Caching**: Always enable caching for faster workflows
5. **Monitoring**: Set up dashboards and notifications
6. **Documentation**: Keep your DevAI config documented and versioned

---

**Ready to transform your development workflow with AI-powered context analysis!** 🚀