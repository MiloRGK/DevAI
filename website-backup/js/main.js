// DevAI Website - Live Demo Implementation
class DevAIDemo {
    constructor() {
        this.isWatching = false;
        this.devaiStats = {
            totalFiles: 0,
            linesOfCode: 0,
            totalDirectories: 0,
            technologiesCount: 0,
            lastScan: null,
            rules: {
                architectural: 0,
                patterns: 0,
                dependencies: 0,
                security: 0
            }
        };
        
        this.activityLog = [];
        this.fileChanges = new Map();
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.startStatsAnimation();
        this.updateSystemStatus('ready', 'System Ready');
        this.loadInitialStats();
        
        // Auto-refresh every 30 seconds
        setInterval(() => {
            if (this.isWatching) {
                this.checkForUpdates();
            }
        }, 30000);
    }

    setupEventListeners() {
        // Mobile navigation toggle
        const navToggle = document.querySelector('.nav-toggle');
        const navMenu = document.querySelector('.nav-menu');
        
        if (navToggle) {
            navToggle.addEventListener('click', () => {
                navMenu.classList.toggle('active');
            });
        }

        // Smooth scrolling for navigation links
        document.querySelectorAll('a[href^="#"]').forEach(anchor => {
            anchor.addEventListener('click', function (e) {
                e.preventDefault();
                const target = document.querySelector(this.getAttribute('href'));
                if (target) {
                    target.scrollIntoView({
                        behavior: 'smooth',
                        block: 'start'
                    });
                }
            });
        });
    }

    // Statistics Animation
    startStatsAnimation() {
        const animateValue = (element, start, end, duration = 2000) => {
            let startTimestamp = null;
            const step = (timestamp) => {
                if (!startTimestamp) startTimestamp = timestamp;
                const progress = Math.min((timestamp - startTimestamp) / duration, 1);
                const value = Math.floor(progress * (end - start) + start);
                element.textContent = value.toLocaleString();
                if (progress < 1) {
                    window.requestAnimationFrame(step);
                }
            };
            window.requestAnimationFrame(step);
        };

        // Animate hero stats
        setTimeout(() => {
            const filesElement = document.getElementById('files-scanned');
            const rulesElement = document.getElementById('rules-generated');
            const patternsElement = document.getElementById('patterns-detected');

            if (filesElement) animateValue(filesElement, 0, 56);
            if (rulesElement) animateValue(rulesElement, 0, 24);
            if (patternsElement) animateValue(patternsElement, 0, 187);
        }, 500);
    }

    // Demo Control Functions
    async runFullScan() {
        this.updateSystemStatus('scanning', 'Scanning Codebase...');
        this.addActivity('Starting full codebase scan');
        
        try {
            // Simulate DevAI scan process
            await this.simulateDevAIScan();
            
            // Update all metrics
            this.updateScanResults();
            this.updateSystemStatus('operational', 'Scan Complete');
            this.addActivity('Full scan completed successfully');
            
        } catch (error) {
            console.error('Scan failed:', error);
            this.updateSystemStatus('error', 'Scan Failed');
            this.addActivity('Scan failed: ' + error.message, 'error');
        }
    }

    async simulateDevAIScan() {
        // Simulate the actual DevAI scanning process
        const steps = [
            'Initializing scanner...',
            'Loading ignore patterns...',
            'Discovering files...',
            'Analyzing codebase structure...',
            'Extracting patterns...',
            'Generating architectural rules...',
            'Analyzing dependencies...',
            'Detecting security patterns...',
            'Saving context data...',
            'Generating CLAUDE.md...'
        ];

        for (const step of steps) {
            this.addActivity(step);
            await this.delay(300 + Math.random() * 700);
        }

        // Simulate actual file system scan
        await this.performRealScan();
    }

    async performRealScan() {
        try {
            // Try to read actual DevAI generated files
            const contextData = await this.loadDevAIContext();
            if (contextData) {
                this.devaiStats = {
                    ...this.devaiStats,
                    ...contextData,
                    lastScan: new Date()
                };
                this.addActivity('Loaded real DevAI context data');
            } else {
                // Fallback to simulated data
                this.generateSimulatedStats();
            }
        } catch (error) {
            console.warn('Could not load real DevAI data, using simulation:', error);
            this.generateSimulatedStats();
        }
    }

    async loadDevAIContext() {
        // Attempt to load real DevAI data
        // This would work if running on a local server with file access
        const paths = [
            '../.devai/codebase-map.json',
            '../.devai/all-rules.json',
            '../CLAUDE.md'
        ];

        try {
            // In a real implementation, this would fetch actual DevAI files
            // For now, we'll simulate the data structure
            return null;
        } catch (error) {
            return null;
        }
    }

    generateSimulatedStats() {
        // Generate realistic stats based on our actual DevAI project
        this.devaiStats = {
            totalFiles: 56 + Math.floor(Math.random() * 10),
            linesOfCode: 15420 + Math.floor(Math.random() * 1000),
            totalDirectories: 27 + Math.floor(Math.random() * 5),
            technologiesCount: 8 + Math.floor(Math.random() * 3),
            lastScan: new Date(),
            rules: {
                architectural: 6 + Math.floor(Math.random() * 4),
                patterns: 12 + Math.floor(Math.random() * 6),
                dependencies: 8 + Math.floor(Math.random() * 4),
                security: 3 + Math.floor(Math.random() * 3)
            }
        };
    }

    toggleFileWatcher() {
        this.isWatching = !this.isWatching;
        const watcherIcon = document.getElementById('watcher-icon');
        const watcherText = document.getElementById('watcher-text');
        const watcherStatus = document.getElementById('file-watcher-status');
        const healthStatus = document.getElementById('watcher-health-status');

        if (this.isWatching) {
            watcherIcon.className = 'fas fa-eye-slash';
            watcherText.textContent = 'Stop Watching';
            watcherStatus.textContent = 'Active';
            healthStatus.textContent = 'Monitoring';
            healthStatus.style.background = 'var(--success)';
            
            this.updateSystemStatus('watching', 'File Watcher Active');
            this.addActivity('File watcher started - monitoring for changes');
            this.startFileWatching();
        } else {
            watcherIcon.className = 'fas fa-eye';
            watcherText.textContent = 'Start Watching';
            watcherStatus.textContent = 'Stopped';
            healthStatus.textContent = 'Standby';
            healthStatus.style.background = 'var(--warning)';
            
            this.updateSystemStatus('ready', 'File Watcher Stopped');
            this.addActivity('File watcher stopped');
        }
    }

    startFileWatching() {
        // Simulate file changes detection
        const simulateFileChange = () => {
            if (!this.isWatching) return;

            const files = [
                'src/index.js',
                'src/scanner.js',
                'src/rule-generator.js',
                'website/index.html',
                'website/js/main.js',
                'package.json',
                'README.md',
                'src/context-manager.js',
                'CLAUDE.md'
            ];

            const changeTypes = ['modified', 'created', 'deleted'];
            const file = files[Math.floor(Math.random() * files.length)];
            const changeType = changeTypes[Math.floor(Math.random() * changeTypes.length)];

            this.handleFileChange(file, changeType);

            // Schedule next change (random interval between 10-60 seconds)
            setTimeout(simulateFileChange, 10000 + Math.random() * 50000);
        };

        // Start simulating changes
        setTimeout(simulateFileChange, 5000);
    }

    handleFileChange(filePath, changeType) {
        const timestamp = new Date();
        
        // Add to activity log
        this.addActivity(`File ${changeType}: ${filePath}`);
        
        // Update file changes display
        this.addFileChange({
            path: filePath,
            type: changeType,
            timestamp: timestamp
        });

        // Simulate incremental rule updates
        if (changeType === 'modified') {
            this.simulateIncrementalUpdate();
        }
    }

    simulateIncrementalUpdate() {
        // Simulate DevAI updating rules based on file changes
        const ruleTypes = Object.keys(this.devaiStats.rules);
        const randomRule = ruleTypes[Math.floor(Math.random() * ruleTypes.length)];
        
        if (Math.random() < 0.3) { // 30% chance to update rules
            this.devaiStats.rules[randomRule]++;
            this.updateRulesDisplay();
            this.addActivity(`Updated ${randomRule} rules`);
        }
    }

    addFileChange(change) {
        const changesGrid = document.getElementById('changes-grid');
        if (!changesGrid) return;

        // Remove "no changes" message
        const noChanges = changesGrid.querySelector('.no-changes');
        if (noChanges) {
            noChanges.remove();
        }

        // Create change item
        const changeItem = document.createElement('div');
        changeItem.className = 'file-change-item';
        changeItem.innerHTML = `
            <div class="file-name">${change.path}</div>
            <div class="file-details">
                <span class="change-type">${change.type.toUpperCase()}</span>
                <span class="change-time">${change.timestamp.toLocaleTimeString()}</span>
            </div>
        `;

        // Add to beginning of grid
        changesGrid.insertBefore(changeItem, changesGrid.firstChild);

        // Keep only last 10 changes
        const items = changesGrid.querySelectorAll('.file-change-item');
        if (items.length > 10) {
            items[items.length - 1].remove();
        }

        // Animate new item
        changeItem.style.opacity = '0';
        changeItem.style.transform = 'translateY(-10px)';
        setTimeout(() => {
            changeItem.style.transition = 'all 0.3s ease';
            changeItem.style.opacity = '1';
            changeItem.style.transform = 'translateY(0)';
        }, 100);
    }

    updateScanResults() {
        const elements = {
            'total-files': this.devaiStats.totalFiles,
            'lines-of-code': this.devaiStats.linesOfCode.toLocaleString(),
            'total-directories': this.devaiStats.totalDirectories,
            'technologies-count': this.devaiStats.technologiesCount,
            'last-scan': this.devaiStats.lastScan ? this.devaiStats.lastScan.toLocaleTimeString() : 'Never'
        };

        Object.entries(elements).forEach(([id, value]) => {
            const element = document.getElementById(id);
            if (element) {
                // Animate value change
                element.style.transform = 'scale(1.1)';
                element.style.color = 'var(--primary-color)';
                element.textContent = value;
                
                setTimeout(() => {
                    element.style.transform = 'scale(1)';
                    element.style.color = '';
                }, 300);
            }
        });

        this.updateRulesDisplay();
        this.updateContextFiles();
    }

    updateRulesDisplay() {
        Object.entries(this.devaiStats.rules).forEach(([type, count]) => {
            const element = document.getElementById(`${type.replace('_', '-')}-rules`);
            if (element) {
                element.textContent = count;
            }
        });
    }

    updateContextFiles() {
        const contextFilesElement = document.getElementById('context-files');
        if (contextFilesElement) {
            // Simulate number of generated context files
            const fileCount = 8 + Object.values(this.devaiStats.rules).reduce((a, b) => a + b, 0);
            contextFilesElement.textContent = fileCount;
        }
    }

    updateSystemStatus(status, text) {
        const statusIndicator = document.getElementById('system-status');
        if (!statusIndicator) return;

        const dot = statusIndicator.querySelector('.status-dot');
        const statusText = statusIndicator.querySelector('.status-text');

        // Remove existing status classes
        dot.classList.remove('error', 'warning');
        
        switch (status) {
            case 'operational':
            case 'ready':
            case 'watching':
                dot.style.background = 'var(--success)';
                break;
            case 'scanning':
                dot.style.background = 'var(--warning)';
                break;
            case 'error':
                dot.classList.add('error');
                break;
        }

        statusText.textContent = text;
    }

    addActivity(message, type = 'info') {
        const activityLog = document.getElementById('activity-log');
        if (!activityLog) return;

        const timestamp = new Date().toLocaleTimeString();
        const activityItem = document.createElement('div');
        activityItem.className = 'activity-item';
        
        if (type === 'error') {
            activityItem.style.background = 'rgba(239, 68, 68, 0.1)';
            activityItem.style.borderLeft = '3px solid var(--error)';
        }

        activityItem.innerHTML = `
            <span class="activity-time">${timestamp}</span>
            <span class="activity-text">${message}</span>
        `;

        // Add to beginning of log
        activityLog.insertBefore(activityItem, activityLog.firstChild);

        // Keep only last 20 activities
        const items = activityLog.querySelectorAll('.activity-item');
        if (items.length > 20) {
            items[items.length - 1].remove();
        }

        // Auto-scroll to top
        const activityCard = activityLog.closest('.demo-card-content');
        if (activityCard) {
            activityCard.scrollTop = 0;
        }
    }

    async checkForUpdates() {
        // Simulate checking for real DevAI updates
        this.addActivity('Checking for context updates...');
        
        // Try to load real data
        const newData = await this.loadDevAIContext();
        if (newData && JSON.stringify(newData) !== JSON.stringify(this.devaiStats)) {
            this.devaiStats = { ...this.devaiStats, ...newData };
            this.updateScanResults();
            this.addActivity('Context updated from real DevAI data');
        }
    }

    async loadInitialStats() {
        // Load any existing DevAI data on page load
        this.addActivity('Loading initial DevAI context...');
        await this.performRealScan();
        this.updateScanResults();
    }

    viewGeneratedFiles() {
        // Show modal or new tab with generated files
        const files = [
            '.devai/codebase-map.json',
            '.devai/all-rules.json', 
            '.devai/rules/architectural.json',
            '.devai/rules/patterns.json',
            '.devai/summaries/project-overview.md',
            'CLAUDE.md'
        ];

        const fileList = files.map(file => `• ${file}`).join('\n');
        alert(`Generated DevAI Files:\n\n${fileList}\n\nThese files provide comprehensive context for AI tools and are automatically updated as your codebase evolves.`);
    }

    clearActivity() {
        const activityLog = document.getElementById('activity-log');
        if (activityLog) {
            activityLog.innerHTML = `
                <div class="activity-item">
                    <span class="activity-time">--:--:--</span>
                    <span class="activity-text">Activity log cleared</span>
                </div>
            `;
        }
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// Global functions for button clicks
function scrollToDemo() {
    document.getElementById('demo')?.scrollIntoView({
        behavior: 'smooth'
    });
}

function runFullScan() {
    if (window.devaiDemo) {
        window.devaiDemo.runFullScan();
    }
}

function toggleFileWatcher() {
    if (window.devaiDemo) {
        window.devaiDemo.toggleFileWatcher();
    }
}

function viewGeneratedFiles() {
    if (window.devaiDemo) {
        window.devaiDemo.viewGeneratedFiles();
    }
}

function clearActivity() {
    if (window.devaiDemo) {
        window.devaiDemo.clearActivity();
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.devaiDemo = new DevAIDemo();
    
    // Add some visual polish
    addScrollAnimations();
    addParallaxEffect();
});

// Additional animations and effects
function addScrollAnimations() {
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
            }
        });
    }, observerOptions);

    // Observe all feature cards and demo cards
    document.querySelectorAll('.feature-card, .demo-card, .health-card, .step').forEach(el => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(30px)';
        el.style.transition = 'all 0.6s ease';
        observer.observe(el);
    });
}

function addParallaxEffect() {
    window.addEventListener('scroll', () => {
        const scrolled = window.pageYOffset;
        const hero = document.querySelector('.hero');
        
        if (hero) {
            hero.style.transform = `translateY(${scrolled * 0.3}px)`;
        }
    });
}

// Auto-update page title with live stats
setInterval(() => {
    if (window.devaiDemo && window.devaiDemo.devaiStats.totalFiles > 0) {
        document.title = `DevAI - ${window.devaiDemo.devaiStats.totalFiles} Files Scanned`;
    }
}, 5000);