package com.devai.actions

import com.devai.services.DevAIProjectService
import com.intellij.openapi.actionSystem.AnAction
import com.intellij.openapi.actionSystem.AnActionEvent
import com.intellij.openapi.actionSystem.CommonDataKeys
import com.intellij.openapi.components.service
import com.intellij.openapi.editor.Editor
import com.intellij.openapi.progress.ProgressIndicator
import com.intellij.openapi.progress.ProgressManager
import com.intellij.openapi.progress.Task
import com.intellij.openapi.project.Project
import com.intellij.openapi.ui.DialogWrapper
import com.intellij.notification.NotificationGroupManager
import com.intellij.notification.NotificationType
import com.intellij.ui.components.JBScrollPane
import com.intellij.ui.components.JBTextArea
import kotlinx.coroutines.runBlocking
import javax.swing.JComponent
import java.awt.Dimension

class ExplainCodeAction : AnAction() {
    
    override fun actionPerformed(e: AnActionEvent) {
        val project = e.project ?: return
        val editor = e.getData(CommonDataKeys.EDITOR) ?: return
        val selectedText = editor.selectionModel.selectedText
        
        if (selectedText.isNullOrBlank()) {
            showNotification(
                project,
                "Please select some code to explain",
                NotificationType.WARNING
            )
            return
        }
        
        val devaiService = project.service<DevAIProjectService>()
        
        if (!devaiService.isInitialized()) {
            showNotification(
                project,
                "DevAI is not initialized. Please initialize the context first.",
                NotificationType.WARNING
            )
            return
        }
        
        val currentFile = e.getData(CommonDataKeys.VIRTUAL_FILE)
        val filePath = currentFile?.let { file ->
            project.basePath?.let { basePath ->
                file.path.removePrefix(basePath).removePrefix("/")
            }
        }
        
        ProgressManager.getInstance().run(object : Task.Backgroundable(project, "Explaining Code with Context", true) {
            override fun run(indicator: ProgressIndicator) {
                indicator.text = "Getting project context..."
                indicator.fraction = 0.2
                
                runBlocking {
                    try {
                        indicator.text = "Analyzing code with AI..."
                        indicator.fraction = 0.7
                        
                        val explanation = if (filePath != null) {
                            devaiService.explainCodeWithContext(selectedText, filePath)
                        } else {
                            "Could not get file context - using basic explanation:\n\n$selectedText"
                        }
                        
                        indicator.text = "Explanation ready"
                        indicator.fraction = 1.0
                        
                        if (explanation != null) {
                            showExplanationDialog(project, selectedText, explanation)
                        } else {
                            showNotification(
                                project,
                                "Failed to generate code explanation. Please try again.",
                                NotificationType.ERROR
                            )
                        }
                    } catch (e: Exception) {
                        showNotification(
                            project,
                            "Error explaining code: ${e.message}",
                            NotificationType.ERROR
                        )
                    }
                }
            }
        })
    }
    
    override fun update(e: AnActionEvent) {
        val project = e.project
        val editor = e.getData(CommonDataKeys.EDITOR)
        val hasSelection = editor?.selectionModel?.hasSelection() == true
        
        e.presentation.isEnabled = project != null && editor != null && hasSelection
        
        if (!hasSelection) {
            e.presentation.text = "Explain with Context (No Selection)"
        } else {
            e.presentation.text = "Explain with Context"
        }
    }
    
    private fun showExplanationDialog(project: Project, code: String, explanation: String) {
        val dialog = object : DialogWrapper(project) {
            init {
                title = "Code Explanation with Project Context"
                init()
            }
            
            override fun createCenterPanel(): JComponent {
                val panel = javax.swing.JPanel(java.awt.BorderLayout())
                panel.preferredSize = Dimension(800, 600)
                
                // Code section
                val codeArea = JBTextArea()
                codeArea.text = code
                codeArea.isEditable = false
                codeArea.background = java.awt.Color.LIGHT_GRAY
                codeArea.rows = 8
                
                val codeScrollPane = JBScrollPane(codeArea)
                codeScrollPane.border = javax.swing.BorderFactory.createTitledBorder("Selected Code")
                
                // Explanation section
                val explanationArea = JBTextArea()
                explanationArea.text = explanation
                explanationArea.isEditable = false
                explanationArea.lineWrap = true
                explanationArea.wrapStyleWord = true
                
                val explanationScrollPane = JBScrollPane(explanationArea)
                explanationScrollPane.border = javax.swing.BorderFactory.createTitledBorder("AI Explanation with Project Context")
                
                // Split pane
                val splitPane = javax.swing.JSplitPane(javax.swing.JSplitPane.VERTICAL_SPLIT)
                splitPane.topComponent = codeScrollPane
                splitPane.bottomComponent = explanationScrollPane
                splitPane.dividerLocation = 200
                
                panel.add(splitPane, java.awt.BorderLayout.CENTER)
                
                return panel
            }
            
            override fun createActions() = arrayOf(okAction)
        }
        
        dialog.show()
    }
    
    private fun showNotification(project: Project, content: String, type: NotificationType) {
        NotificationGroupManager.getInstance()
            .getNotificationGroup("DevAI.Notifications")
            .createNotification("DevAI Context Manager", content, type)
            .notify(project)
    }
}