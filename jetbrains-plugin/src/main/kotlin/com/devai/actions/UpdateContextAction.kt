package com.devai.actions

import com.devai.services.DevAIProjectService
import com.intellij.openapi.actionSystem.AnAction
import com.intellij.openapi.actionSystem.AnActionEvent
import com.intellij.openapi.components.service
import com.intellij.openapi.progress.ProgressIndicator
import com.intellij.openapi.progress.ProgressManager
import com.intellij.openapi.progress.Task
import com.intellij.openapi.project.Project
import com.intellij.notification.NotificationGroupManager
import com.intellij.notification.NotificationType
import kotlinx.coroutines.runBlocking

class UpdateContextAction : AnAction() {
    
    override fun actionPerformed(e: AnActionEvent) {
        val project = e.project ?: return
        val devaiService = project.service<DevAIProjectService>()
        
        if (!devaiService.isInitialized()) {
            showNotification(
                project,
                "DevAI is not initialized. Please initialize the context first.",
                NotificationType.WARNING
            )
            return
        }
        
        ProgressManager.getInstance().run(object : Task.Backgroundable(project, "Updating DevAI Context", true) {
            override fun run(indicator: ProgressIndicator) {
                indicator.text = "Scanning for changes..."
                indicator.fraction = 0.1
                
                runBlocking {
                    try {
                        indicator.text = "Analyzing project patterns..."
                        indicator.fraction = 0.5
                        
                        val success = devaiService.updateContext()
                        
                        indicator.text = "Context update complete"
                        indicator.fraction = 1.0
                        
                        if (success) {
                            showNotification(
                                project,
                                "DevAI context updated successfully. Latest project patterns are now available for AI assistance.",
                                NotificationType.INFORMATION
                            )
                        } else {
                            showNotification(
                                project,
                                "Failed to update DevAI context. Please check the DevAI service status.",
                                NotificationType.WARNING
                            )
                        }
                    } catch (e: Exception) {
                        showNotification(
                            project,
                            "Error updating DevAI context: ${e.message}",
                            NotificationType.ERROR
                        )
                    }
                }
            }
        })
    }
    
    override fun update(e: AnActionEvent) {
        val project = e.project
        if (project == null) {
            e.presentation.isEnabled = false
            return
        }
        
        val devaiService = project.service<DevAIProjectService>()
        e.presentation.isEnabled = devaiService.isInitialized()
        
        if (!devaiService.isInitialized()) {
            e.presentation.text = "Update Context (Not Initialized)"
        } else {
            e.presentation.text = "Update Context"
        }
    }
    
    private fun showNotification(project: Project, content: String, type: NotificationType) {
        NotificationGroupManager.getInstance()
            .getNotificationGroup("DevAI.Notifications")
            .createNotification("DevAI Context Manager", content, type)
            .notify(project)
    }
}