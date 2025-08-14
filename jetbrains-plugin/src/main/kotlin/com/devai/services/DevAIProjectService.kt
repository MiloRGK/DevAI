package com.devai.services

import com.intellij.openapi.application.ApplicationManager
import com.intellij.openapi.components.Service
import com.intellij.openapi.diagnostic.thisLogger
import com.intellij.openapi.project.Project
import com.intellij.openapi.vfs.VirtualFile
import com.devai.core.DevAIManager
import com.devai.core.models.*
import kotlinx.coroutines.*
import java.nio.file.Paths
import java.util.concurrent.ConcurrentHashMap

@Service(Service.Level.PROJECT)
class DevAIProjectService(private val project: Project) {
    
    private val logger = thisLogger()
    private val coroutineScope = CoroutineScope(Dispatchers.IO + SupervisorJob())
    
    private var devaiManager: DevAIManager? = null
    private var isInitialized = false
    private var isWatching = false
    
    // Cache for quick access
    private val contextCache = ConcurrentHashMap<String, Any>()
    private var lastContextUpdate = 0L
    
    // Integration states
    private val integrationStates = ConcurrentHashMap<String, Boolean>()
    private val integrationErrors = ConcurrentHashMap<String, String>()
    
    init {
        logger.info("DevAI Project Service initialized for project: ${project.name}")
    }
    
    suspend fun initializeDevAI(): Boolean {
        return withContext(Dispatchers.IO) {
            try {
                val projectPath = project.basePath ?: throw IllegalStateException("No base path for project")
                
                logger.info("Initializing DevAI for project: $projectPath")
                
                devaiManager = DevAIManager(projectPath)
                
                // Perform initial scan
                val scanResult = devaiManager?.initialize()
                
                if (scanResult == true) {
                    isInitialized = true
                    lastContextUpdate = System.currentTimeMillis()
                    
                    // Cache initial context
                    cacheProjectContext()
                    
                    // Start watching if enabled in settings
                    val settings = DevAIApplicationService.getInstance().settings
                    if (settings.autoWatch) {
                        startWatching()
                    }
                    
                    // Initialize AI integrations
                    initializeAIIntegrations()
                    
                    logger.info("DevAI initialization completed successfully")
                    true
                } else {
                    logger.error("Failed to initialize DevAI manager")
                    false
                }
            } catch (e: Exception) {
                logger.error("Error initializing DevAI", e)
                false
            }
        }
    }
    
    private suspend fun initializeAIIntegrations() {
        val settings = DevAIApplicationService.getInstance().settings
        
        // Initialize enabled integrations
        if (settings.codeiumEnabled) {
            initializeIntegration("codeium", settings.codeiumSettings)
        }
        
        if (settings.codewhispererEnabled) {
            initializeIntegration("codewhisperer", settings.codewhispererSettings)
        }
        
        if (settings.tabnineEnabled) {
            initializeIntegration("tabnine", settings.tabnineSettings)
        }
    }
    
    private suspend fun initializeIntegration(name: String, config: Map<String, Any>) {
        try {
            val success = devaiManager?.enableIntegration(name, config) ?: false
            integrationStates[name] = success
            
            if (!success) {
                integrationErrors[name] = "Failed to initialize $name integration"
            }
            
            logger.info("Integration $name: ${if (success) "enabled" else "failed"}")
        } catch (e: Exception) {
            integrationStates[name] = false
            integrationErrors[name] = e.message ?: "Unknown error"
            logger.error("Error initializing $name integration", e)
        }
    }
    
    fun startWatching() {
        if (!isInitialized || isWatching) return
        
        coroutineScope.launch {
            try {
                devaiManager?.startWatcher { filePath, eventType ->
                    handleFileChange(filePath, eventType)
                }
                isWatching = true
                logger.info("File watching started")
            } catch (e: Exception) {
                logger.error("Error starting file watcher", e)
            }
        }
    }
    
    fun stopWatching() {
        if (!isWatching) return
        
        devaiManager?.stopWatcher()
        isWatching = false
        logger.info("File watching stopped")
    }
    
    private fun handleFileChange(filePath: String, eventType: String) {
        coroutineScope.launch {
            try {
                // Update context cache if needed
                if (shouldUpdateCache(filePath)) {
                    cacheProjectContext()
                }
                
                // Notify AI integrations
                devaiManager?.propagateFileChange(filePath, eventType)
                
                // Notify UI components
                ApplicationManager.getApplication().invokeLater {
                    project.messageBus.syncPublisher(DevAIProjectListener.TOPIC)
                        .onFileChanged(filePath, eventType)
                }
                
            } catch (e: Exception) {
                logger.error("Error handling file change: $filePath", e)
            }
        }
    }
    
    private fun shouldUpdateCache(filePath: String): Boolean {
        // Update cache for important file changes
        val importantExtensions = setOf("js", "jsx", "ts", "tsx", "py", "java", "kt", "go", "rs")
        val extension = Paths.get(filePath).fileName.toString().substringAfterLast(".", "")
        
        return importantExtensions.contains(extension.lowercase()) ||
                filePath.contains("package.json") ||
                filePath.contains("tsconfig.json") ||
                filePath.contains("pom.xml") ||
                filePath.contains("build.gradle")
    }
    
    private suspend fun cacheProjectContext() {
        try {
            val context = devaiManager?.getProjectContext()
            context?.let {
                contextCache["projectContext"] = it
                contextCache["patterns"] = it.patterns ?: emptyMap<String, Any>()
                contextCache["rules"] = it.rules ?: emptyMap<String, Any>()
                contextCache["metrics"] = it.metrics ?: emptyMap<String, Any>()
                lastContextUpdate = System.currentTimeMillis()
            }
        } catch (e: Exception) {
            logger.error("Error caching project context", e)
        }
    }
    
    // Public API methods
    fun isInitialized(): Boolean = isInitialized
    
    fun isWatching(): Boolean = isWatching
    
    suspend fun updateContext(): Boolean {
        return withContext(Dispatchers.IO) {
            try {
                val success = devaiManager?.scan() ?: false
                if (success) {
                    cacheProjectContext()
                }
                success
            } catch (e: Exception) {
                logger.error("Error updating context", e)
                false
            }
        }
    }
    
    fun getProjectContext(): ProjectContext? {
        return contextCache["projectContext"] as? ProjectContext
    }
    
    fun getQuickContext(): QuickContext? {
        val cached = contextCache["projectContext"] as? ProjectContext
        return cached?.let { context ->
            QuickContext(
                projectType = context.project?.type ?: "Unknown",
                primaryLanguage = context.project?.primaryLanguage ?: "Unknown",
                technologies = context.project?.technologies ?: emptyList(),
                fileCount = context.metrics?.get("totalFiles") as? Int ?: 0,
                lineCount = context.metrics?.get("totalLines") as? Int ?: 0,
                lastUpdated = lastContextUpdate
            )
        }
    }
    
    suspend fun getFileContext(file: VirtualFile): FileContextInfo? {
        return withContext(Dispatchers.IO) {
            try {
                val relativePath = getRelativePath(file)
                devaiManager?.getFileContext(relativePath)
            } catch (e: Exception) {
                logger.error("Error getting file context for ${file.path}", e)
                null
            }
        }
    }
    
    suspend fun searchContext(query: String, limit: Int = 20): List<SearchResult> {
        return withContext(Dispatchers.IO) {
            try {
                devaiManager?.searchContext(query, limit) ?: emptyList()
            } catch (e: Exception) {
                logger.error("Error searching context: $query", e)
                emptyList()
            }
        }
    }
    
    suspend fun explainCodeWithContext(code: String, filePath: String): String? {
        return withContext(Dispatchers.IO) {
            try {
                val fileContext = devaiManager?.getFileContext(filePath)
                val projectContext = getProjectContext()
                
                // Use AI integration to explain code with context
                devaiManager?.explainCodeWithContext(code, fileContext, projectContext)
            } catch (e: Exception) {
                logger.error("Error explaining code with context", e)
                null
            }
        }
    }
    
    fun getIntegrationStates(): Map<String, Boolean> {
        return integrationStates.toMap()
    }
    
    fun getIntegrationErrors(): Map<String, String> {
        return integrationErrors.toMap()
    }
    
    suspend fun enableIntegration(name: String, config: Map<String, Any>): Boolean {
        return withContext(Dispatchers.IO) {
            try {
                val success = devaiManager?.enableIntegration(name, config) ?: false
                integrationStates[name] = success
                
                if (!success) {
                    integrationErrors[name] = "Failed to enable integration"
                } else {
                    integrationErrors.remove(name)
                }
                
                success
            } catch (e: Exception) {
                integrationStates[name] = false
                integrationErrors[name] = e.message ?: "Unknown error"
                logger.error("Error enabling integration $name", e)
                false
            }
        }
    }
    
    suspend fun disableIntegration(name: String): Boolean {
        return withContext(Dispatchers.IO) {
            try {
                devaiManager?.disableIntegration(name)
                integrationStates[name] = false
                integrationErrors.remove(name)
                true
            } catch (e: Exception) {
                logger.error("Error disabling integration $name", e)
                false
            }
        }
    }
    
    // Team context methods
    suspend fun syncTeamContext(teamId: String): Boolean {
        return withContext(Dispatchers.IO) {
            try {
                devaiManager?.syncTeamContext(teamId) ?: false
            } catch (e: Exception) {
                logger.error("Error syncing team context", e)
                false
            }
        }
    }
    
    suspend fun getTeamReport(): TeamReport? {
        return withContext(Dispatchers.IO) {
            try {
                devaiManager?.getTeamReport()
            } catch (e: Exception) {
                logger.error("Error getting team report", e)
                null
            }
        }
    }
    
    // Coaching methods
    fun recordAIInteraction(interaction: AIInteraction) {
        coroutineScope.launch {
            try {
                devaiManager?.recordAIInteraction(interaction)
            } catch (e: Exception) {
                logger.error("Error recording AI interaction", e)
            }
        }
    }
    
    suspend fun getCoachingReport(): CoachingReport? {
        return withContext(Dispatchers.IO) {
            try {
                devaiManager?.getCoachingReport()
            } catch (e: Exception) {
                logger.error("Error getting coaching report", e)
                null
            }
        }
    }
    
    // Utility methods
    private fun getRelativePath(file: VirtualFile): String {
        val projectPath = project.basePath ?: return file.path
        return Paths.get(projectPath).relativize(Paths.get(file.path)).toString()
    }
    
    fun getProjectStats(): ProjectStats {
        val context = getProjectContext()
        val quick = getQuickContext()
        
        return ProjectStats(
            isInitialized = isInitialized,
            isWatching = isWatching,
            fileCount = quick?.fileCount ?: 0,
            lineCount = quick?.lineCount ?: 0,
            technologies = quick?.technologies ?: emptyList(),
            lastUpdate = lastContextUpdate,
            activeIntegrations = integrationStates.filter { it.value }.keys.toList(),
            hasTeamContext = devaiManager?.hasTeamContext() ?: false
        )
    }
    
    // Cleanup
    fun dispose() {
        logger.info("Disposing DevAI Project Service")
        
        coroutineScope.cancel()
        
        devaiManager?.dispose()
        devaiManager = null
        
        contextCache.clear()
        integrationStates.clear()
        integrationErrors.clear()
        
        isInitialized = false
        isWatching = false
    }
}

// Data classes for the service
data class QuickContext(
    val projectType: String,
    val primaryLanguage: String,
    val technologies: List<String>,
    val fileCount: Int,
    val lineCount: Int,
    val lastUpdated: Long
)

data class ProjectStats(
    val isInitialized: Boolean,
    val isWatching: Boolean,
    val fileCount: Int,
    val lineCount: Int,
    val technologies: List<String>,
    val lastUpdate: Long,
    val activeIntegrations: List<String>,
    val hasTeamContext: Boolean
)