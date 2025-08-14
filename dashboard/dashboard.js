// DevAI Dashboard JavaScript

class DevAIDashboard {
    constructor() {
        this.data = {
            project: null,
            context: null,
            patterns: [],
            team: null,
            integrations: [],
            analytics: null
        };
        
        this.charts = {};
        this.ws = null;
        this.updateInterval = null;
        
        this.init();
    }
    
    async init() {
        this.setupEventListeners();
        this.initializeWebSocket();
        await this.loadInitialData();
        this.startPeriodicUpdates();
        this.hideLoadingOverlay();
    }
    
    setupEventListeners() {
        // Navigation
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', (e) => {
                const tab = e.currentTarget.dataset.tab;
                this.switchTab(tab);
            });
        });
        
        // Quick actions
        window.updateContext = () => this.updateContext();
        window.toggleWatcher = () => this.toggleWatcher();
        window.syncTeam = () => this.syncTeam();
        window.exportContext = () => this.exportContext();
        
        // Context map controls
        window.expandAll = () => this.expandAllNodes();
        window.collapseAll = () => this.collapseAllNodes();
        window.changeViewMode = () => this.changeContextView();
        
        // Team controls
        window.syncTeamContext = () => this.syncTeamContext();
        
        // Pattern search
        const patternSearch = document.getElementById('patternSearch');
        if (patternSearch) {
            patternSearch.addEventListener('input', (e) => {
                this.filterPatterns(e.target.value);
            });
        }
        
        const patternCategory = document.getElementById('patternCategory');
        if (patternCategory) {
            patternCategory.addEventListener('change', (e) => {
                this.filterPatternsByCategory(e.target.value);
            });
        }
    }
    
    initializeWebSocket() {
        const wsPort = this.getWebSocketPort();
        this.ws = new WebSocket(`ws://localhost:${wsPort}`);
        
        this.ws.onopen = () => {
            console.log('WebSocket connected to DevAI');
            this.updateStatus('connected');
        };
        
        this.ws.onmessage = (event) => {
            const message = JSON.parse(event.data);
            this.handleWebSocketMessage(message);
        };
        
        this.ws.onclose = () => {
            console.log('WebSocket disconnected');
            this.updateStatus('disconnected');
            // Attempt to reconnect after 5 seconds
            setTimeout(() => this.initializeWebSocket(), 5000);
        };
        
        this.ws.onerror = (error) => {
            console.error('WebSocket error:', error);
            this.updateStatus('error');
        };
    }
    
    getWebSocketPort() {
        // Check for port in URL params, localStorage, or default
        const urlParams = new URLSearchParams(window.location.search);
        const port = urlParams.get('port') || 
                    localStorage.getItem('devai-ws-port') || 
                    '3333';
        return port;
    }
    
    handleWebSocketMessage(message) {
        switch (message.type) {
            case 'contextUpdate':
                this.handleContextUpdate(message.data);
                break;
            case 'fileChange':
                this.handleFileChange(message.data);
                break;
            case 'teamUpdate':
                this.handleTeamUpdate(message.data);
                break;
            case 'integrationStatus':
                this.handleIntegrationUpdate(message.data);
                break;
            case 'activity':
                this.addActivity(message.data);
                break;
            default:
                console.log('Unknown message type:', message.type);
        }
    }
    
    async loadInitialData() {
        try {
            // Load project context
            const projectData = await this.fetchProjectData();
            if (projectData) {
                this.data.project = projectData;
                this.updateProjectInfo(projectData);
                this.updateQuickStats(projectData);
            }
            
            // Load patterns
            const patterns = await this.fetchPatterns();
            if (patterns) {
                this.data.patterns = patterns;
                this.renderPatterns(patterns);
            }
            
            // Load team data
            const teamData = await this.fetchTeamData();
            if (teamData) {
                this.data.team = teamData;
                this.renderTeamData(teamData);
            }
            
            // Load integrations
            const integrations = await this.fetchIntegrations();
            if (integrations) {
                this.data.integrations = integrations;
                this.renderIntegrations(integrations);
            }
            
            // Initialize charts
            this.initializeCharts();
            
        } catch (error) {
            console.error('Error loading initial data:', error);
            this.showNotification('Failed to load dashboard data', 'error');
        }
    }
    
    async fetchProjectData() {
        try {
            const response = await fetch('/api/project');
            if (response.ok) {
                return await response.json();
            }
        } catch (error) {
            console.error('Error fetching project data:', error);
        }
        
        // Fallback to mock data for demo
        return this.getMockProjectData();
    }
    
    async fetchPatterns() {
        try {
            const response = await fetch('/api/patterns');
            if (response.ok) {
                return await response.json();
            }
        } catch (error) {
            console.error('Error fetching patterns:', error);
        }
        
        return this.getMockPatterns();
    }
    
    async fetchTeamData() {
        try {
            const response = await fetch('/api/team');
            if (response.ok) {
                return await response.json();
            }
        } catch (error) {
            console.error('Error fetching team data:', error);
        }
        
        return this.getMockTeamData();
    }
    
    async fetchIntegrations() {
        try {
            const response = await fetch('/api/integrations');
            if (response.ok) {
                return await response.json();
            }
        } catch (error) {
            console.error('Error fetching integrations:', error);
        }
        
        return this.getMockIntegrations();
    }
    
    // Mock data for demo purposes
    getMockProjectData() {
        return {
            name: 'DevAI Context Manager',
            type: 'Node.js Application',
            primaryLanguage: 'JavaScript',
            technologies: ['Node.js', 'React', 'TypeScript', 'Express', 'MongoDB'],
            fileCount: 247,
            lineCount: 15420,
            patternCount: 23,
            ruleCount: 18,
            health: {
                consistency: 87,
                coverage: 92,
                quality: 85
            }
        };
    }
    
    getMockPatterns() {
        return [
            {
                id: 'naming-camelcase',
                name: 'CamelCase Function Naming',
                category: 'naming',
                confidence: 'high',
                usage: 94,
                description: 'Functions use camelCase naming convention',
                examples: ['getUserData', 'handleFileChange', 'validateInput']
            },
            {
                id: 'error-handling-trycatch',
                name: 'Try-Catch Error Handling',
                category: 'structure',
                confidence: 'medium',
                usage: 78,
                description: 'Async operations wrapped in try-catch blocks',
                examples: ['try { await api.call() } catch (e) { ... }']
            },
            {
                id: 'component-functional',
                name: 'Functional React Components',
                category: 'architecture',
                confidence: 'high',
                usage: 91,
                description: 'React components use functional pattern with hooks',
                examples: ['const Component = () => { ... }']
            }
        ];
    }
    
    getMockTeamData() {
        return {
            members: [
                { name: 'Alex Chen', role: 'Senior Developer', status: 'online', avatar: 'AC' },
                { name: 'Sarah Johnson', role: 'Tech Lead', status: 'online', avatar: 'SJ' },
                { name: 'Mike Rodriguez', role: 'Developer', status: 'offline', avatar: 'MR' }
            ],
            consensus: {
                'naming': 87,
                'structure': 92,
                'architecture': 78,
                'testing': 65
            },
            conflicts: [],
            metrics: {
                activeMembers: 3,
                averageContribution: 85,
                patternAlignment: 87,
                mentorshipPairs: 1
            }
        };
    }
    
    getMockIntegrations() {
        return [
            { name: 'GitHub Copilot', status: 'active', icon: 'fab fa-github' },
            { name: 'Codeium', status: 'inactive', icon: 'fas fa-robot' },
            { name: 'TabNine', status: 'active', icon: 'fas fa-brain' }
        ];
    }
    
    updateProjectInfo(projectData) {
        document.getElementById('projectName').textContent = projectData.name;
        
        // Update technology stack
        const techList = document.getElementById('techList');
        if (techList && projectData.technologies) {
            techList.innerHTML = projectData.technologies
                .map(tech => `<span class="tech-tag">${tech}</span>`)
                .join('');
        }
    }
    
    updateQuickStats(projectData) {
        document.getElementById('fileCount').textContent = this.formatNumber(projectData.fileCount);
        document.getElementById('lineCount').textContent = this.formatNumber(projectData.lineCount);
        document.getElementById('patternCount').textContent = this.formatNumber(projectData.patternCount);
        document.getElementById('ruleCount').textContent = this.formatNumber(projectData.ruleCount);
        
        if (projectData.health) {
            document.getElementById('consistencyScore').textContent = `${projectData.health.consistency}%`;
            document.getElementById('coverageScore').textContent = `${projectData.health.coverage}%`;
            document.getElementById('qualityScore').textContent = `${projectData.health.quality}%`;
        }
    }
    
    renderPatterns(patterns) {
        const patternsGrid = document.getElementById('patternsGrid');
        if (!patternsGrid) return;
        
        patternsGrid.innerHTML = patterns.map(pattern => `
            <div class="pattern-card" data-category="${pattern.category}">
                <div class="pattern-header">
                    <div class="pattern-title">${pattern.name}</div>
                    <div class="pattern-confidence ${pattern.confidence}">${pattern.confidence}</div>
                </div>
                <div class="pattern-description">${pattern.description}</div>
                <div class="pattern-usage">Usage: ${pattern.usage}%</div>
                ${pattern.examples ? `
                    <div class="pattern-examples">
                        <strong>Examples:</strong>
                        <ul>
                            ${pattern.examples.map(ex => `<li><code>${ex}</code></li>`).join('')}
                        </ul>
                    </div>
                ` : ''}
            </div>
        `).join('');
    }
    
    renderTeamData(teamData) {
        // Render team members
        const teamMembers = document.getElementById('teamMembers');
        if (teamMembers && teamData.members) {
            teamMembers.innerHTML = teamData.members.map(member => `
                <div class="member-item">
                    <div class="member-info">
                        <div class="member-avatar">${member.avatar}</div>
                        <div class="member-details">
                            <div class="member-name">${member.name}</div>
                            <div class="member-role">${member.role}</div>
                        </div>
                    </div>
                    <div class="member-status ${member.status}">${member.status}</div>
                </div>
            `).join('');
        }
        
        // Render team metrics
        const teamMetrics = document.getElementById('teamMetrics');
        if (teamMetrics && teamData.metrics) {
            teamMetrics.innerHTML = `
                <div class="metric">
                    <div class="metric-label">Active Members</div>
                    <div class="metric-value">${teamData.metrics.activeMembers}</div>
                </div>
                <div class="metric">
                    <div class="metric-label">Avg Contribution</div>
                    <div class="metric-value">${teamData.metrics.averageContribution}%</div>
                </div>
                <div class="metric">
                    <div class="metric-label">Pattern Alignment</div>
                    <div class="metric-value">${teamData.metrics.patternAlignment}%</div>
                </div>
                <div class="metric">
                    <div class="metric-label">Mentorship Pairs</div>
                    <div class="metric-value">${teamData.metrics.mentorshipPairs}</div>
                </div>
            `;
        }
    }
    
    renderIntegrations(integrations) {
        const integrationList = document.getElementById('integrationList');
        if (!integrationList) return;
        
        integrationList.innerHTML = integrations.map(integration => `
            <div class="integration-item">
                <div class="integration-name">
                    <i class="${integration.icon}"></i>
                    ${integration.name}
                </div>
                <div class="integration-status ${integration.status}">${integration.status}</div>
            </div>
        `).join('');
    }
    
    initializeCharts() {
        // Health Chart
        const healthCtx = document.getElementById('healthChart');
        if (healthCtx && this.data.project?.health) {
            this.charts.health = new Chart(healthCtx, {
                type: 'doughnut',
                data: {
                    labels: ['Consistency', 'Coverage', 'Quality'],
                    datasets: [{
                        data: [
                            this.data.project.health.consistency,
                            this.data.project.health.coverage,
                            this.data.project.health.quality
                        ],
                        backgroundColor: ['#6366f1', '#8b5cf6', '#10b981'],
                        borderColor: '#1e293b',
                        borderWidth: 2
                    }]
                },
                options: {
                    responsive: true,
                    plugins: {
                        legend: {
                            position: 'bottom',
                            labels: { color: '#f1f5f9' }
                        }
                    }
                }
            });
        }
        
        // Consensus Chart
        const consensusCtx = document.getElementById('consensusChart');
        if (consensusCtx && this.data.team?.consensus) {
            this.charts.consensus = new Chart(consensusCtx, {
                type: 'bar',
                data: {
                    labels: Object.keys(this.data.team.consensus),
                    datasets: [{
                        label: 'Consensus %',
                        data: Object.values(this.data.team.consensus),
                        backgroundColor: '#6366f1',
                        borderColor: '#4f46e5',
                        borderWidth: 1
                    }]
                },
                options: {
                    responsive: true,
                    scales: {
                        y: { 
                            beginAtZero: true,
                            max: 100,
                            ticks: { color: '#f1f5f9' },
                            grid: { color: '#475569' }
                        },
                        x: { 
                            ticks: { color: '#f1f5f9' },
                            grid: { color: '#475569' }
                        }
                    },
                    plugins: {
                        legend: {
                            labels: { color: '#f1f5f9' }
                        }
                    }
                }
            });
        }
    }
    
    switchTab(tabName) {
        // Update navigation
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.remove('active');
        });
        document.querySelector(`.nav-item[data-tab="${tabName}"]`).classList.add('active');
        
        // Update content
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('active');
        });
        document.getElementById(`${tabName}-tab`).classList.add('active');
        
        // Load tab-specific data if needed
        this.loadTabData(tabName);
    }
    
    async loadTabData(tabName) {
        switch (tabName) {
            case 'context':
                this.renderContextTree();
                break;
            case 'analytics':
                this.loadAnalytics();
                break;
        }
    }
    
    renderContextTree() {
        const contextTree = document.getElementById('contextTree');
        if (!contextTree || !this.data.project) return;
        
        const treeData = {
            name: this.data.project.name,
            children: [
                {
                    name: 'Technologies',
                    children: this.data.project.technologies?.map(tech => ({ name: tech })) || []
                },
                {
                    name: 'Patterns',
                    children: this.data.patterns?.map(pattern => ({ name: pattern.name })) || []
                },
                {
                    name: 'Files',
                    children: [
                        { name: `${this.data.project.fileCount} total files` },
                        { name: `${this.data.project.lineCount} lines of code` }
                    ]
                }
            ]
        };
        
        this.renderTreeNode(contextTree, treeData, 0);
    }
    
    renderTreeNode(container, node, depth) {
        const nodeDiv = document.createElement('div');
        nodeDiv.className = 'tree-node';
        nodeDiv.style.marginLeft = `${depth * 20}px`;
        
        nodeDiv.innerHTML = `
            <div class="tree-node-content">
                ${node.children ? '<i class="fas fa-chevron-right"></i>' : '<i class="fas fa-file"></i>'}
                <span>${node.name}</span>
            </div>
        `;
        
        container.appendChild(nodeDiv);
        
        if (node.children) {
            const childrenDiv = document.createElement('div');
            childrenDiv.className = 'tree-node-children';
            childrenDiv.style.display = 'none';
            
            node.children.forEach(child => {
                this.renderTreeNode(childrenDiv, child, depth + 1);
            });
            
            container.appendChild(childrenDiv);
            
            nodeDiv.addEventListener('click', () => {
                const isExpanded = childrenDiv.style.display !== 'none';
                childrenDiv.style.display = isExpanded ? 'none' : 'block';
                const icon = nodeDiv.querySelector('i');
                icon.className = isExpanded ? 'fas fa-chevron-right' : 'fas fa-chevron-down';
            });
        }
    }
    
    // Action handlers
    async updateContext() {
        this.showNotification('Updating context...', 'info');
        try {
            const response = await fetch('/api/update-context', { method: 'POST' });
            if (response.ok) {
                this.showNotification('Context updated successfully', 'success');
                await this.loadInitialData();
            } else {
                this.showNotification('Failed to update context', 'error');
            }
        } catch (error) {
            this.showNotification('Error updating context', 'error');
        }
    }
    
    async toggleWatcher() {
        try {
            const response = await fetch('/api/toggle-watcher', { method: 'POST' });
            if (response.ok) {
                const data = await response.json();
                this.updateWatcherStatus(data.watching);
                this.showNotification(
                    data.watching ? 'File watcher enabled' : 'File watcher disabled',
                    'success'
                );
            }
        } catch (error) {
            this.showNotification('Error toggling watcher', 'error');
        }
    }
    
    async syncTeam() {
        this.showNotification('Syncing team context...', 'info');
        try {
            const response = await fetch('/api/sync-team', { method: 'POST' });
            if (response.ok) {
                this.showNotification('Team context synchronized', 'success');
                const teamData = await this.fetchTeamData();
                if (teamData) {
                    this.data.team = teamData;
                    this.renderTeamData(teamData);
                }
            }
        } catch (error) {
            this.showNotification('Error syncing team context', 'error');
        }
    }
    
    exportContext() {
        const contextData = {
            project: this.data.project,
            patterns: this.data.patterns,
            timestamp: new Date().toISOString()
        };
        
        const blob = new Blob([JSON.stringify(contextData, null, 2)], {
            type: 'application/json'
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `devai-context-${Date.now()}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        this.showNotification('Context exported successfully', 'success');
    }
    
    // Filter functions
    filterPatterns(searchTerm) {
        const patternCards = document.querySelectorAll('.pattern-card');
        patternCards.forEach(card => {
            const title = card.querySelector('.pattern-title').textContent.toLowerCase();
            const description = card.querySelector('.pattern-description').textContent.toLowerCase();
            const matches = title.includes(searchTerm.toLowerCase()) || 
                          description.includes(searchTerm.toLowerCase());
            card.style.display = matches ? 'block' : 'none';
        });
    }
    
    filterPatternsByCategory(category) {
        const patternCards = document.querySelectorAll('.pattern-card');
        patternCards.forEach(card => {
            if (category === 'all' || card.dataset.category === category) {
                card.style.display = 'block';
            } else {
                card.style.display = 'none';
            }
        });
    }
    
    // Status updates
    updateStatus(status) {
        const statusDot = document.getElementById('statusDot');
        const statusText = document.getElementById('statusText');
        
        statusDot.className = 'fas fa-circle';
        statusDot.classList.add(status);
        
        switch (status) {
            case 'connected':
                statusText.textContent = 'Connected';
                break;
            case 'disconnected':
                statusText.textContent = 'Disconnected';
                break;
            case 'error':
                statusText.textContent = 'Error';
                break;
        }
    }
    
    updateWatcherStatus(isWatching) {
        const watcherDot = document.getElementById('watcherDot');
        const watcherText = document.getElementById('watcherText');
        
        watcherDot.className = 'fas fa-eye';
        watcherDot.classList.add(isWatching ? 'active' : 'inactive');
        watcherText.textContent = `Watcher: ${isWatching ? 'Active' : 'Inactive'}`;
    }
    
    // Activity tracking
    addActivity(activity) {
        const activityList = document.getElementById('activityList');
        if (!activityList) return;
        
        const activityItem = document.createElement('div');
        activityItem.className = 'activity-item';
        activityItem.innerHTML = `
            <i class="fas fa-${activity.icon || 'info-circle'} activity-icon"></i>
            <div class="activity-content">
                <div class="activity-text">${activity.message}</div>
                <div class="activity-time">${this.formatTimestamp(activity.timestamp)}</div>
            </div>
        `;
        
        activityList.insertBefore(activityItem, activityList.firstChild);
        
        // Keep only last 10 activities
        const items = activityList.querySelectorAll('.activity-item');
        if (items.length > 10) {
            items[items.length - 1].remove();
        }
    }
    
    // Notification system
    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.innerHTML = `
            <div class="notification-content">
                <strong>${type.charAt(0).toUpperCase() + type.slice(1)}</strong>
                <p>${message}</p>
            </div>
        `;
        
        const container = document.getElementById('notifications');
        container.appendChild(notification);
        
        // Auto-remove after 5 seconds
        setTimeout(() => {
            notification.remove();
        }, 5000);
    }
    
    // Utility functions
    formatNumber(num) {
        if (num >= 1000000) {
            return (num / 1000000).toFixed(1) + 'M';
        } else if (num >= 1000) {
            return (num / 1000).toFixed(1) + 'K';
        }
        return num.toString();
    }
    
    formatTimestamp(timestamp) {
        const date = new Date(timestamp);
        const now = new Date();
        const diff = now - date;
        
        if (diff < 60000) return 'Just now';
        if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
        if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
        return `${Math.floor(diff / 86400000)}d ago`;
    }
    
    startPeriodicUpdates() {
        this.updateInterval = setInterval(async () => {
            try {
                const projectData = await this.fetchProjectData();
                if (projectData) {
                    this.updateQuickStats(projectData);
                }
            } catch (error) {
                console.error('Error in periodic update:', error);
            }
        }, 30000); // Update every 30 seconds
    }
    
    hideLoadingOverlay() {
        const overlay = document.getElementById('loadingOverlay');
        if (overlay) {
            overlay.style.display = 'none';
        }
    }
    
    // Cleanup
    destroy() {
        if (this.ws) {
            this.ws.close();
        }
        if (this.updateInterval) {
            clearInterval(this.updateInterval);
        }
        Object.values(this.charts).forEach(chart => {
            if (chart && typeof chart.destroy === 'function') {
                chart.destroy();
            }
        });
    }
}

// Initialize dashboard when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.dashboard = new DevAIDashboard();
});

// Handle page unload
window.addEventListener('beforeunload', () => {
    if (window.dashboard) {
        window.dashboard.destroy();
    }
});