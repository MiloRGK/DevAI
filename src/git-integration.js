// Git Integration - Track changes and collaborate on context
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

export class GitIntegration {
  constructor(projectPath) {
    this.projectPath = projectPath;
  }

  async getChangedFiles(sinceDays = 7) {
    try {
      const { stdout } = await execAsync(
        `git log --since="${sinceDays} days ago" --name-only --pretty=format: | sort | uniq`,
        { cwd: this.projectPath }
      );
      return stdout.split('\n').filter(f => f.trim());
    } catch (error) {
      return [];
    }
  }

  async getCurrentBranch() {
    try {
      const { stdout } = await execAsync('git branch --show-current', { cwd: this.projectPath });
      return stdout.trim();
    } catch (error) {
      return 'main';
    }
  }

  async getRecentCommits(limit = 10) {
    try {
      const { stdout } = await execAsync(
        `git log --oneline -n ${limit} --pretty=format:"%h %s %an %ar"`,
        { cwd: this.projectPath }
      );
      return stdout.split('\n').map(line => {
        const [hash, ...rest] = line.split(' ');
        return { hash, message: rest.join(' ') };
      });
    } catch (error) {
      return [];
    }
  }

  async getFileLastModified(filePath) {
    try {
      const { stdout } = await execAsync(
        `git log -1 --format="%at" -- "${filePath}"`,
        { cwd: this.projectPath }
      );
      return new Date(parseInt(stdout.trim()) * 1000);
    } catch (error) {
      return new Date();
    }
  }

  // Generate branch-specific context for feature development
  async generateBranchContext() {
    const branch = await this.getCurrentBranch();
    const changedFiles = await this.getChangedFiles();
    const recentCommits = await this.getRecentCommits();

    return {
      branch,
      recentActivity: {
        changedFiles: changedFiles.slice(0, 20),
        commits: recentCommits
      },
      contextPriority: changedFiles.map(file => ({
        file,
        priority: 'high', // Files changed recently = high priority context
        lastModified: await this.getFileLastModified(file)
      }))
    };
  }

  // Check if DevAI context should be committed to repo
  shouldCommitContext() {
    // Only commit essential context, not full analysis
    return {
      include: ['CLAUDE.md', '.devai/summaries/', '.devai/index.json'],
      exclude: ['.devai/codebase-map.json'] // Too large, changes frequently
    };
  }
}