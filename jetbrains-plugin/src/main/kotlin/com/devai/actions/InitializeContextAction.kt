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
import kotlinx.coroutines.*

class InitializeContextAction : AnAction() {
    
    override fun actionPerformed(e: AnActionEvent) {
        val project = e.project ?: return
        val devaiService = project.service<DevAIProjectService>()
        
        if (devaiService.isInitialized()) {
            showNotification(project, "DevAI is already initialized", NotificationType.INFORMATION)
            return
        }
        
        ProgressManager.getInstance().run(object : Task.Backgroundable(project, "Initializing DevAI Context", true) {
            override fun run(indicator: ProgressIndicator) {
                indicator.text = "Scanning project structure..."
                indicator.fraction = 0.1
                
                runBlocking {
                    try {
                        indicator.text = "Starting DevAI services..."
                        indicator.fraction = 0.3
                        
                        val success = devaiService.initializeDevAI()
                        
                        if (success) {
                            indicator.text = "Context initialization complete"
                            indicator.fraction = 1.0
                            
                            showNotification(
                                project,
                                "DevAI context initialized successfully! Your project is now ready for AI assistance.",
                                NotificationType.INFORMATION
                            )
                        } else {
                            showNotification(
                                project,
                                "Failed to initialize DevAI context. Please check that DevAI is installed globally.",
                                NotificationType.ERROR
                            )
                        }
                    } catch (e: Exception) {
                        showNotification(
                            project,
                            "Error initializing DevAI: ${e.message}",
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
        e.presentation.isEnabled = !devaiService.isInitialized()
        
        if (devaiService.isInitialized()) {
            e.presentation.text = "DevAI Already Initialized"
        } else {
            e.presentation.text = "Initialize Project Context"
        }
    }
    
    private fun showNotification(project: Project, content: String, type: NotificationType) {
        NotificationGroupManager.getInstance()
            .getNotificationGroup("DevAI.Notifications")
            .createNotification("DevAI Context Manager", content, type)
            .notify(project)
    }
}