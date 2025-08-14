package com.devai.core

import com.devai.core.models.*
import kotlinx.coroutines.*
import java.io.File
import java.nio.file.Path
import java.nio.file.Paths
import java.util.concurrent.ConcurrentHashMap

/**
 * Core DevAI manager that integrates with the Node.js DevAI system
 * Handles communication between JetBrains IDE and DevAI core components
 */
class DevAIManager(private val projectPath: String) {
    
    private val coroutineScope = CoroutineScope(Dispatchers.IO + SupervisorJob())
    private val processManager = DevAIProcessManager(projectPath)
    
    // Integration managers for different AI tools
    private val integrations = ConcurrentHashMap<String, AIIntegration>()
    
    // Context caching
    private var cachedProjectContext: ProjectContext? = null
    private var contextCacheTime = 0L
    private val cacheValidityMs = 30000L // 30 seconds
    
    suspend fun initialize(): Boolean {
        return withContext(Dispatchers.IO) {
            try {
                // Start DevAI Node.js process
                val started = processManager.startDevAI()
                if (!started) {
                    return@withContext false
                }
                
                // Initialize project context
                val context = processManager.executeCommand("initialize", mapOf(
                    "projectPath" to projectPath
                ))
                
                context?.let {
                    cachedProjectContext = parseProjectContext(it)
                    contextCacheTime = System.currentTimeMillis()
                    true
                } ?: false
                
            } catch (e: Exception) {
                println("Error initializing DevAI: ${e.message}")
                false
            }
        }
    }
    
    suspend fun scan(): Boolean {
        return withContext(Dispatchers.IO) {
            try {
                val result = processManager.executeCommand("scan", mapOf(
                    "projectPath" to projectPath,
                    "fullScan" to true
                ))
                
                result?.let {
                    cachedProjectContext = parseProjectContext(it)
                    contextCacheTime = System.currentTimeMillis()
                    true
                } ?: false
                
            } catch (e: Exception) {
                println("Error scanning project: ${e.message}")
                false
            }
        }
    }
    
    suspend fun getProjectContext(): ProjectContext? {
        // Return cached context if still valid
        if (cachedProjectContext != null && 
            System.currentTimeMillis() - contextCacheTime < cacheValidityMs) {
            return cachedProjectContext
        }
        
        return withContext(Dispatchers.IO) {
            try {
                val result = processManager.executeCommand("getContext", emptyMap())
                result?.let {
                    val context = parseProjectContext(it)
                    cachedProjectContext = context
                    contextCacheTime = System.currentTimeMillis()
                    context
                }
            } catch (e: Exception) {
                println("Error getting project context: ${e.message}")
                null
            }
        }
    }
    
    suspend fun getFileContext(relativePath: String): FileContextInfo? {
        return withContext(Dispatchers.IO) {
            try {
                val result = processManager.executeCommand("getFileContext", mapOf(
                    "filePath" to relativePath
                ))
                
                result?.let { parseFileContext(it) }
                
            } catch (e: Exception) {
                println("Error getting file context: ${e.message}")
                null
            }
        }
    }
    
    suspend fun searchContext(query: String, limit: Int = 20): List<SearchResult> {
        return withContext(Dispatchers.IO) {
            try {
                val result = processManager.executeCommand("search", mapOf(
                    "query" to query,
                    "limit" to limit
                ))
                
                result?.let { parseSearchResults(it) } ?: emptyList()
                
            } catch (e: Exception) {
                println("Error searching context: ${e.message}")
                emptyList()
            }
        }
    }
    
    // File watching
    suspend fun startWatcher(onChange: (String, String) -> Unit) {
        withContext(Dispatchers.IO) {
            processManager.startWatcher(onChange)
        }
    }
    
    fun stopWatcher() {
        processManager.stopWatcher()
    }
    
    // AI Integration methods
    suspend fun enableIntegration(name: String, config: Map<String, Any>): Boolean {
        return withContext(Dispatchers.IO) {
            try {
                val result = processManager.executeCommand("enableIntegration", mapOf(
                    "name" to name,
                    "config" to config
                ))
                
                val success = result?.get("success") as? Boolean ?: false
                
                if (success) {
                    integrations[name] = AIIntegration(name, config)
                }
                
                success
            } catch (e: Exception) {
                println("Error enabling integration $name: ${e.message}")
                false
            }
        }
    }
    
    suspend fun disableIntegration(name: String) {
        withContext(Dispatchers.IO) {
            try {
                processManager.executeCommand("disableIntegration", mapOf("name" to name))
                integrations.remove(name)
            } catch (e: Exception) {
                println("Error disabling integration $name: ${e.message}")
            }
        }
    }
    
    suspend fun propagateFileChange(filePath: String, eventType: String) {
        withContext(Dispatchers.IO) {
            try {
                processManager.executeCommand("fileChange", mapOf(
                    "filePath" to filePath,
                    "eventType" to eventType
                ))
                
                // Invalidate cache on significant changes
                val extension = File(filePath).extension
                val importantExtensions = setOf("js", "jsx", "ts", "tsx", "py", "java", "kt", "go", "rs")
                
                if (importantExtensions.contains(extension.lowercase()) || 
                    filePath.contains("package.json") ||
                    filePath.contains("build.gradle")) {
                    cachedProjectContext = null
                }
                
            } catch (e: Exception) {
                println("Error propagating file change: ${e.message}")
            }
        }
    }
    
    // Team context methods
    suspend fun syncTeamContext(teamId: String): Boolean {
        return withContext(Dispatchers.IO) {
            try {
                val result = processManager.executeCommand("syncTeam", mapOf(
                    "teamId" to teamId
                ))
                
                result?.get("success") as? Boolean ?: false
            } catch (e: Exception) {
                println("Error syncing team context: ${e.message}")
                false
            }
        }
    }
    
    suspend fun getTeamReport(): TeamReport? {
        return withContext(Dispatchers.IO) {
            try {
                val result = processManager.executeCommand("getTeamReport", emptyMap())
                result?.let { parseTeamReport(it) }
            } catch (e: Exception) {
                println("Error getting team report: ${e.message}")
                null
            }
        }
    }
    
    fun hasTeamContext(): Boolean {
        return File(projectPath, ".devai/team-context.json").exists()
    }
    
    // AI Interaction recording
    suspend fun recordAIInteraction(interaction: AIInteraction) {
        withContext(Dispatchers.IO) {
            try {
                processManager.executeCommand("recordInteraction", mapOf(
                    "interaction" to mapOf(
                        "id" to interaction.id,
                        "aiTool" to interaction.aiTool,
                        "timestamp" to interaction.timestamp,
                        "query" to interaction.query,
                        "response" to interaction.response,
                        "context" to interaction.context,
                        "success" to interaction.success,
                        "quality" to interaction.quality,
                        "userFeedback" to interaction.userFeedback
                    )
                ))
            } catch (e: Exception) {
                println("Error recording AI interaction: ${e.message}")
            }
        }
    }
    
    suspend fun getCoachingReport(): CoachingReport? {
        return withContext(Dispatchers.IO) {
            try {
                val result = processManager.executeCommand("getCoachingReport", emptyMap())
                result?.let { parseCoachingReport(it) }
            } catch (e: Exception) {
                println("Error getting coaching report: ${e.message}")
                null
            }
        }
    }
    
    suspend fun explainCodeWithContext(code: String, fileContext: FileContextInfo?, projectContext: ProjectContext?): String? {
        return withContext(Dispatchers.IO) {
            try {
                val result = processManager.executeCommand("explainCode", mapOf(
                    "code" to code,
                    "fileContext" to fileContext,
                    "projectContext" to projectContext
                ))
                
                result?.get("explanation") as? String
            } catch (e: Exception) {
                println("Error explaining code: ${e.message}")
                null
            }
        }
    }
    
    // Parsing methods for responses from DevAI Node.js process
    private fun parseProjectContext(data: Map<String, Any>): ProjectContext {
        val project = (data["project"] as? Map<String, Any>)?.let { projectData ->
            ProjectInfo(
                name = projectData["name"] as? String ?: "",
                type = projectData["type"] as? String ?: "",
                primaryLanguage = projectData["primaryLanguage"] as? String ?: "",
                technologies = (projectData["technologies"] as? List<*>)?.filterIsInstance<String>() ?: emptyList(),
                framework = projectData["framework"] as? String,
                structure = projectData["structure"] as? Map<String, Any> ?: emptyMap()
            )
        }
        
        return ProjectContext(
            project = project,
            patterns = data["patterns"] as? Map<String, Any>,
            rules = data["rules"] as? Map<String, Any>,
            metrics = data["metrics"] as? Map<String, Any>
        )
    }
    
    private fun parseFileContext(data: Map<String, Any>): FileContextInfo {
        return FileContextInfo(
            filePath = data["filePath"] as? String ?: "",
            fileType = data["fileType"] as? String ?: "",
            language = data["language"] as? String ?: "",
            complexity = data["complexity"] as? Int ?: 0,
            imports = (data["imports"] as? List<*>)?.filterIsInstance<String>() ?: emptyList(),
            exports = (data["exports"] as? List<*>)?.filterIsInstance<String>() ?: emptyList(),
            patterns = (data["patterns"] as? List<*>)?.filterIsInstance<String>() ?: emptyList()
        )
    }
    
    private fun parseSearchResults(data: Map<String, Any>): List<SearchResult> {
        val results = data["results"] as? List<*> ?: return emptyList()
        
        return results.mapNotNull { result ->
            (result as? Map<String, Any>)?.let { resultMap ->
                SearchResult(
                    type = resultMap["type"] as? String ?: "",
                    path = resultMap["path"] as? String ?: "",
                    name = resultMap["name"] as? String ?: "",
                    description = resultMap["description"] as? String,
                    relevance = resultMap["relevance"] as? Double ?: 0.0,
                    context = resultMap["context"] as? Map<String, Any> ?: emptyMap()
                )
            }
        }
    }
    
    private fun parseTeamReport(data: Map<String, Any>): TeamReport {
        // Simplified parsing - full implementation would handle all nested objects
        return TeamReport(
            teamId = data["teamId"] as? String ?: "",
            memberCount = data["memberCount"] as? Int ?: 0,
            patternConsensus = emptyMap(), // Would parse nested consensus data
            conflicts = emptyList(), // Would parse conflict data
            collaborationMetrics = CollaborationMetrics(0, 0.0, 0.0, 0),
            recommendations = emptyList()
        )
    }
    
    private fun parseCoachingReport(data: Map<String, Any>): CoachingReport {
        return CoachingReport(
            userId = data["userId"] as? String ?: "",
            totalInteractions = data["totalInteractions"] as? Int ?: 0,
            successRate = data["successRate"] as? Double ?: 0.0,
            commonIssues = emptyList(), // Would parse issues data
            improvements = emptyList(), // Would parse improvements data
            recommendations = emptyList() // Would parse recommendations data
        )
    }
    
    fun dispose() {
        coroutineScope.cancel()
        processManager.dispose()
        integrations.clear()
    }
}

// Data class for AI integrations
data class AIIntegration(
    val name: String,
    val config: Map<String, Any>
)