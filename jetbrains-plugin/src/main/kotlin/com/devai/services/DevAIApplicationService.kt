package com.devai.services

import com.intellij.openapi.application.ApplicationManager
import com.intellij.openapi.components.*
import com.intellij.util.xmlb.XmlSerializerUtil

@Service(Service.Level.APP)
@State(
    name = "DevAIApplicationService",
    storages = [Storage("devai-settings.xml")]
)
class DevAIApplicationService : PersistentStateComponent<DevAIApplicationService.Settings> {
    
    data class Settings(
        // General settings
        var autoWatch: Boolean = true,
        var syncIntervalMinutes: Int = 5,
        var enableNotifications: Boolean = true,
        
        // AI Integration settings
        var codeiumEnabled: Boolean = false,
        var codewhispererEnabled: Boolean = false,
        var tabnineEnabled: Boolean = false,
        
        // Integration configurations
        var codeiumSettings: MutableMap<String, Any> = mutableMapOf(),
        var codewhispererSettings: MutableMap<String, Any> = mutableMapOf(),
        var tabnineSettings: MutableMap<String, Any> = mutableMapOf(),
        
        // Team settings
        var teamId: String = "",
        var enableTeamSync: Boolean = false,
        var conflictResolutionMode: String = "majority", // "majority", "weighted", "senior_override"
        
        // Coaching settings
        var enableCoaching: Boolean = true,
        var coachingLevel: String = "intermediate", // "beginner", "intermediate", "advanced"
        
        // Advanced settings
        var contextCacheTtlMinutes: Int = 30,
        var maxContextSizeKb: Int = 1024,
        var enableDebugLogging: Boolean = false
    )
    
    var settings = Settings()
    
    override fun getState(): Settings = settings
    
    override fun loadState(state: Settings) {
        XmlSerializerUtil.copyBean(state, settings)
    }
    
    companion object {
        fun getInstance(): DevAIApplicationService {
            return ApplicationManager.getApplication().getService(DevAIApplicationService::class.java)
        }
    }
    
    // Helper methods for settings management
    fun isIntegrationEnabled(name: String): Boolean {
        return when (name.lowercase()) {
            "codeium" -> settings.codeiumEnabled
            "codewhisperer", "amazon-codewhisperer" -> settings.codewhispererEnabled
            "tabnine" -> settings.tabnineEnabled
            else -> false
        }
    }
    
    fun getIntegrationSettings(name: String): Map<String, Any> {
        return when (name.lowercase()) {
            "codeium" -> settings.codeiumSettings
            "codewhisperer", "amazon-codewhisperer" -> settings.codewhispererSettings
            "tabnine" -> settings.tabnineSettings
            else -> emptyMap()
        }
    }
    
    fun enableIntegration(name: String, enabled: Boolean) {
        when (name.lowercase()) {
            "codeium" -> settings.codeiumEnabled = enabled
            "codewhisperer", "amazon-codewhisperer" -> settings.codewhispererEnabled = enabled
            "tabnine" -> settings.tabnineEnabled = enabled
        }
    }
    
    fun updateIntegrationSettings(name: String, newSettings: Map<String, Any>) {
        val targetMap = when (name.lowercase()) {
            "codeium" -> settings.codeiumSettings
            "codewhisperer", "amazon-codewhisperer" -> settings.codewhispererSettings
            "tabnine" -> settings.tabnineSettings
            else -> return
        }
        
        targetMap.clear()
        targetMap.putAll(newSettings)
    }
    
    // Validation methods
    fun validateSettings(): List<String> {
        val issues = mutableListOf<String>()
        
        if (settings.syncIntervalMinutes < 1 || settings.syncIntervalMinutes > 60) {
            issues.add("Sync interval must be between 1 and 60 minutes")
        }
        
        if (settings.contextCacheTtlMinutes < 1) {
            issues.add("Context cache TTL must be at least 1 minute")
        }
        
        if (settings.maxContextSizeKb < 100 || settings.maxContextSizeKb > 10240) {
            issues.add("Max context size must be between 100KB and 10MB")
        }
        
        if (settings.enableTeamSync && settings.teamId.isBlank()) {
            issues.add("Team ID is required when team sync is enabled")
        }
        
        return issues
    }
    
    // Default configuration methods
    fun resetToDefaults() {
        settings = Settings()
    }
    
    fun applyRecommendedSettings() {
        settings.autoWatch = true
        settings.syncIntervalMinutes = 5
        settings.enableNotifications = true
        settings.enableCoaching = true
        settings.contextCacheTtlMinutes = 30
        settings.maxContextSizeKb = 1024
    }
    
    fun getSettingsSummary(): Map<String, String> {
        return mapOf(
            "Auto Watch" to if (settings.autoWatch) "Enabled" else "Disabled",
            "Sync Interval" to "${settings.syncIntervalMinutes} minutes",
            "Enabled Integrations" to listOfNotNull(
                if (settings.codeiumEnabled) "Codeium" else null,
                if (settings.codewhispererEnabled) "CodeWhisperer" else null,
                if (settings.tabnineEnabled) "TabNine" else null
            ).joinToString(", ").ifEmpty { "None" },
            "Team Sync" to if (settings.enableTeamSync) "Enabled (${settings.teamId})" else "Disabled",
            "Coaching" to if (settings.enableCoaching) "Enabled (${settings.coachingLevel})" else "Disabled",
            "Context Cache TTL" to "${settings.contextCacheTtlMinutes} minutes",
            "Max Context Size" to "${settings.maxContextSizeKb} KB"
        )
    }
}