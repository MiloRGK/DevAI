#!/usr/bin/env node

/**
 * DevAI MCP Server - Exposes DevAI functionality to MCP-compatible AI tools (Claude, etc.)
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { 
  CallToolRequestSchema, 
  ListToolsRequestSchema,
  ListResourcesRequestSchema,
  ReadResourceRequestSchema
} from '@modelcontextprotocol/sdk/types.js';
import { DevAI } from './index.js';
import { AIInterface } from './ai-interface.js';
import path from 'path';
import fs from 'fs';

class DevAIMCPServer {
  constructor() {
    this.server = new Server(
      {
        name: "devai-context-manager",
        version: "1.0.0",
      },
      {
        capabilities: {
          resources: {},
          tools: {},
        },
      }
    );

    this.setupHandlers();
    this.projectPath = process.cwd();
    this.outputDir = path.join(this.projectPath, '.devai');
    this.devai = null;
    this.aiInterface = null;
  }

  async initialize() {
    // Initialize DevAI if context exists, otherwise provide setup guidance
    if (fs.existsSync(this.outputDir)) {
      this.devai = new DevAI({ projectPath: this.projectPath, outputDir: this.outputDir });
      this.aiInterface = new AIInterface(this.outputDir);
    }
  }

  setupHandlers() {
    // List available tools
    this.server.setRequestHandler(ListToolsRequestSchema, async () => {
      return {
        tools: [
          {
            name: "get_project_context",
            description: "Get comprehensive project context including architecture, patterns, and rules",
            inputSchema: {
              type: "object",
              properties: {
                includeRules: {
                  type: "boolean",
                  description: "Include project rules and conventions",
                  default: true
                },
                includeMetrics: {
                  type: "boolean", 
                  description: "Include code metrics and statistics",
                  default: true
                },
                includePatterns: {
                  type: "boolean",
                  description: "Include common code patterns",
                  default: true
                },
                ruleCategories: {
                  type: "array",
                  items: { type: "string" },
                  description: "Specific rule categories to include (architectural, patterns, dependencies, conventions, complexity, security, performance, testing)"
                }
              }
            }
          },
          {
            name: "get_quick_reference",
            description: "Get AI-optimized quick reference for the project",
            inputSchema: {
              type: "object",
              properties: {}
            }
          },
          {
            name: "search_project",
            description: "Search project for files, functions, components, or concepts",
            inputSchema: {
              type: "object",
              properties: {
                query: {
                  type: "string",
                  description: "Search query (file names, function names, component names, etc.)"
                },
                type: {
                  type: "string",
                  enum: ["all", "files", "functions", "components", "rules"],
                  description: "Type of items to search for",
                  default: "all"
                },
                limit: {
                  type: "number",
                  description: "Maximum number of results to return",
                  default: 20
                }
              },
              required: ["query"]
            }
          },
          {
            name: "get_file_context",
            description: "Get detailed context for a specific file including dependencies, structure, and recommendations",
            inputSchema: {
              type: "object",
              properties: {
                filePath: {
                  type: "string",
                  description: "Path to the file (relative to project root)"
                }
              },
              required: ["filePath"]
            }
          },
          {
            name: "initialize_project_context",
            description: "Initialize DevAI context for the current project (run initial scan)",
            inputSchema: {
              type: "object",
              properties: {}
            }
          },
          {
            name: "update_project_context", 
            description: "Update project context by performing a fresh scan",
            inputSchema: {
              type: "object",
              properties: {}
            }
          }
        ]
      };
    });

    // Handle tool calls
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;

      try {
        switch (name) {
          case "get_project_context":
            return await this.getProjectContext(args);
          case "get_quick_reference":
            return await this.getQuickReference();
          case "search_project":
            return await this.searchProject(args);
          case "get_file_context":
            return await this.getFileContext(args);
          case "initialize_project_context":
            return await this.initializeProjectContext();
          case "update_project_context":
            return await this.updateProjectContext();
          default:
            throw new Error(`Unknown tool: ${name}`);
        }
      } catch (error) {
        return {
          content: [
            {
              type: "text",
              text: `Error: ${error.message}`
            }
          ]
        };
      }
    });

    // List available resources
    this.server.setRequestHandler(ListResourcesRequestSchema, async () => {
      await this.initialize();
      
      if (!this.aiInterface) {
        return { resources: [] };
      }

      return {
        resources: [
          {
            uri: "devai://project-overview",
            name: "Project Overview",
            description: "High-level project summary and statistics",
            mimeType: "text/markdown"
          },
          {
            uri: "devai://architecture-guide", 
            name: "Architecture Guide",
            description: "Project architecture patterns and organization",
            mimeType: "text/markdown"
          },
          {
            uri: "devai://development-guidelines",
            name: "Development Guidelines", 
            description: "Coding conventions and best practices for this project",
            mimeType: "text/markdown"
          },
          {
            uri: "devai://ai-quick-reference",
            name: "AI Quick Reference",
            description: "Essential context optimized for AI assistants",
            mimeType: "text/markdown"
          }
        ]
      };
    });

    // Read resources
    this.server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
      const uri = request.params.uri;
      
      await this.initialize();
      
      if (!this.aiInterface) {
        return {
          contents: [
            {
              uri,
              mimeType: "text/plain",
              text: "DevAI context not initialized. Run 'devai init' first."
            }
          ]
        };
      }

      try {
        let content = "";
        
        switch (uri) {
          case "devai://project-overview":
            content = await fs.promises.readFile(
              path.join(this.outputDir, 'summaries', 'project-overview.md'), 
              'utf8'
            );
            break;
          case "devai://architecture-guide":
            content = await fs.promises.readFile(
              path.join(this.outputDir, 'summaries', 'architecture.md'),
              'utf8'
            );
            break;
          case "devai://development-guidelines":
            content = await fs.promises.readFile(
              path.join(this.outputDir, 'summaries', 'development-guidelines.md'),
              'utf8'
            );
            break;
          case "devai://ai-quick-reference":
            content = await fs.promises.readFile(
              path.join(this.outputDir, 'summaries', 'ai-quick-reference.md'),
              'utf8'
            );
            break;
          default:
            throw new Error(`Unknown resource: ${uri}`);
        }

        return {
          contents: [
            {
              uri,
              mimeType: "text/markdown",
              text: content
            }
          ]
        };
      } catch (error) {
        return {
          contents: [
            {
              uri,
              mimeType: "text/plain", 
              text: `Error reading resource: ${error.message}`
            }
          ]
        };
      }
    });
  }

  // Tool implementations
  async getProjectContext(args) {
    await this.initialize();
    
    if (!this.aiInterface) {
      return {
        content: [
          {
            type: "text",
            text: "DevAI context not initialized. Use initialize_project_context tool first."
          }
        ]
      };
    }

    const context = await this.aiInterface.getProjectContext(args);
    
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(context, null, 2)
        }
      ]
    };
  }

  async getQuickReference() {
    await this.initialize();
    
    if (!this.aiInterface) {
      return {
        content: [
          {
            type: "text",
            text: "DevAI context not initialized. Use initialize_project_context tool first."
          }
        ]
      };
    }

    const quickRef = await this.aiInterface.getQuickReference();
    
    // Convert to formatted text
    let formatted = "# AI Quick Reference\n\n";
    
    Object.entries(quickRef).forEach(([section, items]) => {
      if (Array.isArray(items) && items.length > 0) {
        formatted += `## ${section}\n`;
        items.forEach(item => {
          formatted += `- ${item}\n`;
        });
        formatted += "\n";
      }
    });

    return {
      content: [
        {
          type: "text",
          text: formatted
        }
      ]
    };
  }

  async searchProject(args) {
    await this.initialize();
    
    if (!this.aiInterface) {
      return {
        content: [
          {
            type: "text",
            text: "DevAI context not initialized. Use initialize_project_context tool first."
          }
        ]
      };
    }

    const results = await this.aiInterface.searchContext(args.query, {
      type: args.type || 'all',
      limit: args.limit || 20
    });

    if (results.error) {
      return {
        content: [
          {
            type: "text",
            text: `Search error: ${results.error}`
          }
        ]
      };
    }

    let formatted = `# Search Results for "${args.query}"\n\n`;
    
    if (results.length === 0) {
      formatted += "No results found.\n";
    } else {
      results.forEach(result => {
        const relevance = Math.round(result.relevance);
        formatted += `## ${result.item.name || result.item.path} (${relevance}% match)\n`;
        formatted += `**Type:** ${result.type}\n`;
        
        if (result.type === 'file') {
          formatted += `**Path:** ${result.item.path}\n`;
          formatted += `**Language:** ${result.item.language}\n`;
          formatted += `**Size:** ${result.item.lines} lines\n`;
        } else if (result.type === 'function' || result.type === 'component') {
          formatted += `**File:** ${result.item.file}:${result.item.line}\n`;
        }
        
        formatted += "\n";
      });
    }

    return {
      content: [
        {
          type: "text",
          text: formatted
        }
      ]
    };
  }

  async getFileContext(args) {
    await this.initialize();
    
    if (!this.aiInterface) {
      return {
        content: [
          {
            type: "text",
            text: "DevAI context not initialized. Use initialize_project_context tool first."
          }
        ]
      };
    }

    const context = await this.aiInterface.getFileContext(args.filePath);
    
    if (context.error) {
      return {
        content: [
          {
            type: "text",
            text: `File context error: ${context.error}`
          }
        ]
      };
    }

    let formatted = `# File Context: ${args.filePath}\n\n`;
    
    // File info
    formatted += "## File Information\n";
    formatted += `- **Language:** ${context.file.language}\n`;
    formatted += `- **Size:** ${context.file.size} lines\n`;
    formatted += `- **Complexity:** ${context.file.complexity}\n`;
    formatted += `- **Last Modified:** ${context.file.lastModified}\n\n`;

    // Structure
    if (context.structure.functions.length > 0) {
      formatted += "## Functions\n";
      context.structure.functions.forEach(func => {
        formatted += `- **${func.name}** (line ${func.line})\n`;
      });
      formatted += "\n";
    }

    if (context.structure.components.length > 0) {
      formatted += "## Components\n";
      context.structure.components.forEach(comp => {
        formatted += `- **${comp.name}** (line ${comp.line})\n`;
      });
      formatted += "\n";
    }

    // Dependencies
    if (context.relationships.dependencies.length > 0) {
      formatted += "## Dependencies\n";
      context.relationships.dependencies.forEach(dep => {
        formatted += `- ${dep}\n`;
      });
      formatted += "\n";
    }

    // Recommendations
    if (context.recommendations.length > 0) {
      formatted += "## Recommendations\n";
      context.recommendations.forEach(rec => {
        const priority = rec.priority === 'high' ? '🔴' : rec.priority === 'medium' ? '🟡' : '🟢';
        formatted += `${priority} ${rec.message}\n`;
      });
    }

    return {
      content: [
        {
          type: "text", 
          text: formatted
        }
      ]
    };
  }

  async initializeProjectContext() {
    try {
      this.devai = new DevAI({ projectPath: this.projectPath, outputDir: this.outputDir });
      await this.devai.initialize();
      this.aiInterface = new AIInterface(this.outputDir);

      return {
        content: [
          {
            type: "text",
            text: "✅ DevAI context initialized successfully! Project has been scanned and context files generated."
          }
        ]
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: `❌ Failed to initialize context: ${error.message}`
          }
        ]
      };
    }
  }

  async updateProjectContext() {
    await this.initialize();
    
    if (!this.devai) {
      return await this.initializeProjectContext();
    }

    try {
      await this.devai.performFullScan();
      
      return {
        content: [
          {
            type: "text",
            text: "✅ Project context updated successfully!"
          }
        ]
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: `❌ Failed to update context: ${error.message}`
          }
        ]
      };
    }
  }

  async start() {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
  }
}

// Start the server
if (import.meta.url === `file://${process.argv[1]}`) {
  const server = new DevAIMCPServer();
  server.start().catch(console.error);
}

export { DevAIMCPServer };