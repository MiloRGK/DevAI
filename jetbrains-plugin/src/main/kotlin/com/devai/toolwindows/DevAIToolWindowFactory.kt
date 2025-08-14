package com.devai.toolwindows

import com.intellij.openapi.project.Project
import com.intellij.openapi.wm.ToolWindow
import com.intellij.openapi.wm.ToolWindowFactory
import com.intellij.ui.content.ContentFactory

class DevAIToolWindowFactory : ToolWindowFactory {
    
    override fun createToolWindowContent(project: Project, toolWindow: ToolWindow) {
        val devaiToolWindow = DevAIToolWindow(project)
        val contentFactory = ContentFactory.SERVICE.getInstance()
        
        // Main context panel
        val contextContent = contentFactory.createContent(
            devaiToolWindow.createContextPanel(), 
            "Context", 
            false
        )
        contextContent.isCloseable = false
        
        // Analytics panel
        val analyticsContent = contentFactory.createContent(
            devaiToolWindow.createAnalyticsPanel(), 
            "Analytics", 
            false
        )
        
        // Team panel
        val teamContent = contentFactory.createContent(
            devaiToolWindow.createTeamPanel(), 
            "Team", 
            false
        )
        
        // Settings panel
        val settingsContent = contentFactory.createContent(
            devaiToolWindow.createSettingsPanel(), 
            "Settings", 
            false
        )
        
        // Add all tabs to the tool window
        toolWindow.contentManager.addContent(contextContent)
        toolWindow.contentManager.addContent(analyticsContent)
        toolWindow.contentManager.addContent(teamContent)
        toolWindow.contentManager.addContent(settingsContent)
        
        // Set the context panel as default
        toolWindow.contentManager.setSelectedContent(contextContent)
    }
    
    override fun shouldBeAvailable(project: Project): Boolean = true
}