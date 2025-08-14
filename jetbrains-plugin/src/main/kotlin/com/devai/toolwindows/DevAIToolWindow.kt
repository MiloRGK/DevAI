package com.devai.toolwindows

import com.devai.services.DevAIProjectService
import com.devai.core.models.*
import com.intellij.openapi.components.service
import com.intellij.openapi.project.Project
import com.intellij.ui.components.*
import com.intellij.ui.table.JBTable
import com.intellij.util.ui.JBUI
import kotlinx.coroutines.*
import java.awt.*
import java.awt.event.ActionEvent
import java.awt.event.ActionListener
import javax.swing.*
import javax.swing.table.DefaultTableModel
import javax.swing.tree.DefaultMutableTreeNode
import javax.swing.tree.DefaultTreeModel

class DevAIToolWindow(private val project: Project) {
    
    private val devaiService = project.service<DevAIProjectService>()
    private val coroutineScope = CoroutineScope(Dispatchers.Main + SupervisorJob())
    
    fun createContextPanel(): JComponent {
        val panel = JPanel(BorderLayout())
        
        // Status panel at top
        val statusPanel = createStatusPanel()
        panel.add(statusPanel, BorderLayout.NORTH)
        
        // Split pane for context tree and details
        val splitPane = JSplitPane(JSplitPane.HORIZONTAL_SPLIT)
        
        // Context tree on left
        val contextTree = createContextTree()
        val treeScrollPane = JBScrollPane(contextTree)
        treeScrollPane.preferredSize = Dimension(300, 400)
        splitPane.leftComponent = treeScrollPane
        
        // Context details on right
        val detailsPanel = createContextDetailsPanel()
        splitPane.rightComponent = detailsPanel
        
        splitPane.dividerLocation = 300
        panel.add(splitPane, BorderLayout.CENTER)
        
        // Action buttons at bottom
        val buttonPanel = createActionButtons()
        panel.add(buttonPanel, BorderLayout.SOUTH)
        
        return panel
    }
    
    private fun createStatusPanel(): JComponent {
        val panel = JPanel(FlowLayout(FlowLayout.LEFT))
        panel.border = JBUI.Borders.empty(5)
        
        val statusLabel = JLabel("Status: Loading...")
        val watcherLabel = JLabel("Watcher: Off")
        val lastUpdateLabel = JLabel("Last Update: Never")
        
        panel.add(statusLabel)
        panel.add(Box.createHorizontalStrut(20))
        panel.add(watcherLabel)
        panel.add(Box.createHorizontalStrut(20))
        panel.add(lastUpdateLabel)
        
        // Update status periodically
        coroutineScope.launch {
            while (isActive) {
                try {
                    val stats = devaiService.getProjectStats()
                    SwingUtilities.invokeLater {
                        statusLabel.text = if (stats.isInitialized) "Status: Ready" else "Status: Not Initialized"
                        watcherLabel.text = if (stats.isWatching) "Watcher: Active" else "Watcher: Inactive"
                        lastUpdateLabel.text = "Last Update: ${formatTimestamp(stats.lastUpdate)}"
                    }
                } catch (e: Exception) {
                    SwingUtilities.invokeLater {
                        statusLabel.text = "Status: Error"
                    }
                }
                delay(2000) // Update every 2 seconds
            }
        }
        
        return panel
    }
    
    private fun createContextTree(): JTree {
        val root = DefaultMutableTreeNode("Project Context")
        val model = DefaultTreeModel(root)
        val tree = JTree(model)
        
        // Load initial context
        coroutineScope.launch {
            try {
                val context = devaiService.getProjectContext()
                SwingUtilities.invokeLater {
                    updateContextTree(model, root, context)
                }
            } catch (e: Exception) {
                SwingUtilities.invokeLater {
                    root.add(DefaultMutableTreeNode("Error loading context"))
                    model.reload()
                }
            }
        }
        
        return tree
    }
    
    private fun updateContextTree(model: DefaultTreeModel, root: DefaultMutableTreeNode, context: ProjectContext?) {
        root.removeAllChildren()
        
        if (context == null) {
            root.add(DefaultMutableTreeNode("No context available"))
            model.reload()
            return
        }
        
        // Project info
        context.project?.let { project ->
            val projectNode = DefaultMutableTreeNode("Project: ${project.name}")
            projectNode.add(DefaultMutableTreeNode("Type: ${project.type}"))
            projectNode.add(DefaultMutableTreeNode("Language: ${project.primaryLanguage}"))
            
            val techNode = DefaultMutableTreeNode("Technologies")
            project.technologies.forEach { tech ->
                techNode.add(DefaultMutableTreeNode(tech))
            }
            projectNode.add(techNode)
            
            root.add(projectNode)
        }
        
        // Patterns
        context.patterns?.let { patterns ->
            val patternsNode = DefaultMutableTreeNode("Patterns (${patterns.size})")
            patterns.keys.forEach { patternType ->
                patternsNode.add(DefaultMutableTreeNode(patternType))
            }
            root.add(patternsNode)
        }
        
        // Rules
        context.rules?.let { rules ->
            val rulesNode = DefaultMutableTreeNode("Rules (${rules.size})")
            rules.keys.forEach { ruleType ->
                rulesNode.add(DefaultMutableTreeNode(ruleType))
            }
            root.add(rulesNode)
        }
        
        // Metrics
        context.metrics?.let { metrics ->
            val metricsNode = DefaultMutableTreeNode("Metrics")
            metrics.forEach { (key, value) ->
                metricsNode.add(DefaultMutableTreeNode("$key: $value"))
            }
            root.add(metricsNode)
        }
        
        model.reload()
    }
    
    private fun createContextDetailsPanel(): JComponent {
        val panel = JPanel(BorderLayout())
        panel.border = JBUI.Borders.empty(10)
        
        val textArea = JBTextArea()
        textArea.isEditable = false
        textArea.text = "Select an item from the context tree to view details."
        
        val scrollPane = JBScrollPane(textArea)
        panel.add(scrollPane, BorderLayout.CENTER)
        
        return panel
    }
    
    private fun createActionButtons(): JComponent {
        val panel = JPanel(FlowLayout(FlowLayout.LEFT))
        panel.border = JBUI.Borders.empty(5)
        
        val initButton = JButton("Initialize")
        initButton.addActionListener { initializeContext() }
        
        val updateButton = JButton("Update")
        updateButton.addActionListener { updateContext() }
        
        val watcherButton = JButton("Toggle Watcher")
        watcherButton.addActionListener { toggleWatcher() }
        
        panel.add(initButton)
        panel.add(updateButton)
        panel.add(watcherButton)
        
        return panel
    }
    
    fun createAnalyticsPanel(): JComponent {
        val panel = JPanel(BorderLayout())
        
        // Metrics table
        val tableModel = DefaultTableModel(arrayOf("Metric", "Value"), 0)
        val table = JBTable(tableModel)
        val scrollPane = JBScrollPane(table)
        
        panel.add(scrollPane, BorderLayout.CENTER)
        
        // Load analytics data
        coroutineScope.launch {
            try {
                val stats = devaiService.getProjectStats()
                SwingUtilities.invokeLater {
                    tableModel.addRow(arrayOf("File Count", stats.fileCount))
                    tableModel.addRow(arrayOf("Line Count", stats.lineCount))
                    tableModel.addRow(arrayOf("Technologies", stats.technologies.joinToString(", ")))
                    tableModel.addRow(arrayOf("Active Integrations", stats.activeIntegrations.joinToString(", ")))
                    tableModel.addRow(arrayOf("Has Team Context", if (stats.hasTeamContext) "Yes" else "No"))
                }
            } catch (e: Exception) {
                SwingUtilities.invokeLater {
                    tableModel.addRow(arrayOf("Error", "Failed to load analytics"))
                }
            }
        }
        
        return panel
    }
    
    fun createTeamPanel(): JComponent {
        val panel = JPanel(BorderLayout())
        
        val textArea = JBTextArea()
        textArea.isEditable = false
        textArea.text = "Team context features will be displayed here.\nSync with team to see collaboration metrics."
        
        val scrollPane = JBScrollPane(textArea)
        panel.add(scrollPane, BorderLayout.CENTER)
        
        val buttonPanel = JPanel(FlowLayout())
        val syncButton = JButton("Sync Team Context")
        syncButton.addActionListener { syncTeamContext() }
        
        val reportButton = JButton("Generate Team Report")
        reportButton.addActionListener { generateTeamReport() }
        
        buttonPanel.add(syncButton)
        buttonPanel.add(reportButton)
        
        panel.add(buttonPanel, BorderLayout.SOUTH)
        
        return panel
    }
    
    fun createSettingsPanel(): JComponent {
        val panel = JPanel(GridBagLayout())
        val gbc = GridBagConstraints()
        gbc.insets = JBUI.insets(5)
        gbc.anchor = GridBagConstraints.WEST
        
        // Auto-watch setting
        gbc.gridx = 0
        gbc.gridy = 0
        panel.add(JLabel("Auto-watch files:"), gbc)
        
        gbc.gridx = 1
        val autoWatchCheckbox = JCheckBox("Enable automatic file watching")
        panel.add(autoWatchCheckbox, gbc)
        
        // Integration settings
        gbc.gridx = 0
        gbc.gridy = 1
        panel.add(JLabel("AI Integrations:"), gbc)
        
        gbc.gridx = 1
        val integrationsPanel = JPanel(FlowLayout(FlowLayout.LEFT, 0, 0))
        integrationsPanel.add(JCheckBox("Codeium"))
        integrationsPanel.add(JCheckBox("CodeWhisperer"))
        integrationsPanel.add(JCheckBox("TabNine"))
        panel.add(integrationsPanel, gbc)
        
        // Sync interval
        gbc.gridx = 0
        gbc.gridy = 2
        panel.add(JLabel("Sync Interval (minutes):"), gbc)
        
        gbc.gridx = 1
        val syncSpinner = JSpinner(SpinnerNumberModel(5, 1, 60, 1))
        panel.add(syncSpinner, gbc)
        
        return panel
    }
    
    // Action handlers
    private fun initializeContext() {
        coroutineScope.launch {
            try {
                val success = devaiService.initializeDevAI()
                SwingUtilities.invokeLater {
                    if (success) {
                        showNotification("DevAI initialized successfully")
                    } else {
                        showNotification("Failed to initialize DevAI")
                    }
                }
            } catch (e: Exception) {
                SwingUtilities.invokeLater {
                    showNotification("Error initializing DevAI: ${e.message}")
                }
            }
        }
    }
    
    private fun updateContext() {
        coroutineScope.launch {
            try {
                val success = devaiService.updateContext()
                SwingUtilities.invokeLater {
                    if (success) {
                        showNotification("Context updated successfully")
                    } else {
                        showNotification("Failed to update context")
                    }
                }
            } catch (e: Exception) {
                SwingUtilities.invokeLater {
                    showNotification("Error updating context: ${e.message}")
                }
            }
        }
    }
    
    private fun toggleWatcher() {
        if (devaiService.isWatching()) {
            devaiService.stopWatching()
            showNotification("File watcher stopped")
        } else {
            devaiService.startWatching()
            showNotification("File watcher started")
        }
    }
    
    private fun syncTeamContext() {
        coroutineScope.launch {
            try {
                val success = devaiService.syncTeamContext("default-team")
                SwingUtilities.invokeLater {
                    if (success) {
                        showNotification("Team context synchronized")
                    } else {
                        showNotification("Failed to sync team context")
                    }
                }
            } catch (e: Exception) {
                SwingUtilities.invokeLater {
                    showNotification("Error syncing team context: ${e.message}")
                }
            }
        }
    }
    
    private fun generateTeamReport() {
        coroutineScope.launch {
            try {
                val report = devaiService.getTeamReport()
                SwingUtilities.invokeLater {
                    if (report != null) {
                        showTeamReport(report)
                    } else {
                        showNotification("No team report available")
                    }
                }
            } catch (e: Exception) {
                SwingUtilities.invokeLater {
                    showNotification("Error generating team report: ${e.message}")
                }
            }
        }
    }
    
    private fun showTeamReport(report: TeamReport) {
        val dialog = JDialog()
        dialog.title = "Team Report"
        dialog.setSize(600, 400)
        dialog.isModal = true
        
        val textArea = JBTextArea()
        textArea.isEditable = false
        textArea.text = formatTeamReport(report)
        
        dialog.add(JBScrollPane(textArea))
        dialog.setLocationRelativeTo(null)
        dialog.isVisible = true
    }
    
    private fun formatTeamReport(report: TeamReport): String {
        return """
            Team Report for ${report.teamId}
            ================================
            
            Members: ${report.memberCount}
            
            Pattern Consensus:
            ${report.patternConsensus.entries.joinToString("\n") { (pattern, info) ->
                "  $pattern: ${(info.level * 100).toInt()}% consensus"
            }}
            
            Collaboration Metrics:
            - Active Members: ${report.collaborationMetrics.activeMembers}
            - Average Contribution: ${String.format("%.1f", report.collaborationMetrics.averageContribution)}
            - Pattern Alignment: ${String.format("%.1f%%", report.collaborationMetrics.patternAlignment * 100)}
            - Mentorship Pairs: ${report.collaborationMetrics.mentorshipPairs}
            
            Conflicts: ${report.conflicts.size}
            ${report.conflicts.joinToString("\n") { conflict ->
                "  - ${conflict.type}: ${conflict.severity} severity"
            }}
            
            Recommendations: ${report.recommendations.size}
            ${report.recommendations.joinToString("\n") { rec ->
                "  - ${rec.priority.uppercase()}: ${rec.message}"
            }}
        """.trimIndent()
    }
    
    private fun showNotification(message: String) {
        // In a real implementation, you would use IntelliJ's notification system
        println("DevAI: $message")
    }
    
    private fun formatTimestamp(timestamp: Long): String {
        if (timestamp == 0L) return "Never"
        
        val now = System.currentTimeMillis()
        val diff = now - timestamp
        
        return when {
            diff < 60000 -> "Just now"
            diff < 3600000 -> "${diff / 60000}m ago"
            diff < 86400000 -> "${diff / 3600000}h ago"
            else -> "${diff / 86400000}d ago"
        }
    }
}