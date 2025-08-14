package com.devai.core

import com.fasterxml.jackson.module.kotlin.jacksonObjectMapper
import com.fasterxml.jackson.module.kotlin.readValue
import kotlinx.coroutines.*
import java.io.*
import java.nio.file.Paths
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.atomic.AtomicLong
import java.util.concurrent.atomic.AtomicReference

/**
 * Manages the DevAI Node.js process and communication
 */
class DevAIProcessManager(private val projectPath: String) {
    
    private val objectMapper = jacksonObjectMapper()
    private val processRef = AtomicReference<Process?>(null)
    private val requestIdCounter = AtomicLong(1)
    private val pendingRequests = ConcurrentHashMap<Long, CompletableDeferred<Map<String, Any>?>>()
    
    private var outputReader: BufferedReader? = null
    private var inputWriter: BufferedWriter? = null
    private var watcherCallback: ((String, String) -> Unit)? = null
    
    private val coroutineScope = CoroutineScope(Dispatchers.IO + SupervisorJob())
    
    suspend fun startDevAI(): Boolean {
        return withContext(Dispatchers.IO) {
            try {
                // Find DevAI executable
                val devaiPath = findDevAIExecutable()
                if (devaiPath == null) {
                    println("DevAI executable not found. Please install DevAI globally: npm install -g devai")
                    return@withContext false
                }
                
                // Start the process
                val processBuilder = ProcessBuilder(devaiPath, "--ipc")
                processBuilder.directory(File(projectPath))
                processBuilder.environment()["NODE_ENV"] = "production"
                
                val process = processBuilder.start()
                processRef.set(process)
                
                // Set up communication streams
                outputReader = process.inputStream.bufferedReader()
                inputWriter = process.outputStream.bufferedWriter()
                
                // Start reading responses
                startResponseReader()
                
                // Test connection
                val testResponse = executeCommand("ping", emptyMap(), timeoutMs = 5000)
                val success = testResponse?.get("pong") == true
                
                if (success) {
                    println("DevAI process started successfully")
                } else {
                    println("DevAI process failed to respond to ping")
                    stopProcess()
                }
                
                success
                
            } catch (e: Exception) {
                println("Error starting DevAI process: ${e.message}")
                false
            }
        }
    }
    
    private fun findDevAIExecutable(): String? {
        // Try different possible locations for DevAI
        val possiblePaths = listOf(
            "devai", // Global npm install
            "npx devai", // Using npx
            Paths.get(projectPath, "node_modules", ".bin", "devai").toString(), // Local install
            System.getProperty("user.home") + "/.npm-global/bin/devai", // Custom npm global
            "/usr/local/bin/devai", // Common global location
            System.getenv("DEVAI_PATH") // Environment variable override
        ).filterNotNull()
        
        for (path in possiblePaths) {
            try {
                val testProcess = ProcessBuilder(path, "--version")
                    .redirectErrorStream(true)
                    .start()
                
                val exitCode = testProcess.waitFor()
                if (exitCode == 0) {
                    return path
                }
            } catch (e: Exception) {
                // Continue trying other paths
            }
        }
        
        return null
    }
    
    private fun startResponseReader() {
        coroutineScope.launch {
            try {
                val reader = outputReader ?: return@launch
                
                while (isActive && processRef.get()?.isAlive == true) {
                    val line = reader.readLine() ?: break
                    
                    try {
                        val response = objectMapper.readValue<Map<String, Any>>(line)
                        handleResponse(response)
                    } catch (e: Exception) {
                        println("Error parsing response: $line - ${e.message}")
                    }
                }
            } catch (e: Exception) {
                if (isActive) {
                    println("Error reading DevAI responses: ${e.message}")
                }
            }
        }
    }
    
    private fun handleResponse(response: Map<String, Any>) {
        when (val type = response["type"]) {
            "response" -> {
                val requestId = response["requestId"] as? Number
                val deferred = requestId?.let { pendingRequests.remove(it.toLong()) }
                val data = response["data"] as? Map<String, Any>
                deferred?.complete(data)
            }
            
            "error" -> {
                val requestId = response["requestId"] as? Number
                val deferred = requestId?.let { pendingRequests.remove(it.toLong()) }
                println("DevAI error: ${response["error"]}")
                deferred?.complete(null)
            }
            
            "fileChange" -> {
                val filePath = response["filePath"] as? String
                val eventType = response["eventType"] as? String
                if (filePath != null && eventType != null) {
                    watcherCallback?.invoke(filePath, eventType)
                }
            }
            
            else -> {
                println("Unknown response type: $type")
            }
        }
    }
    
    suspend fun executeCommand(
        command: String, 
        params: Map<String, Any>,
        timeoutMs: Long = 30000
    ): Map<String, Any>? {
        return withContext(Dispatchers.IO) {
            val writer = inputWriter
            val process = processRef.get()
            
            if (writer == null || process?.isAlive != true) {
                println("DevAI process not available")
                return@withContext null
            }
            
            val requestId = requestIdCounter.getAndIncrement()
            val deferred = CompletableDeferred<Map<String, Any>?>()
            pendingRequests[requestId] = deferred
            
            try {
                val request = mapOf(
                    "type" to "command",
                    "requestId" to requestId,
                    "command" to command,
                    "params" to params
                )
                
                val requestJson = objectMapper.writeValueAsString(request)
                writer.write(requestJson)
                writer.newLine()
                writer.flush()
                
                // Wait for response with timeout
                withTimeout(timeoutMs) {
                    deferred.await()
                }
                
            } catch (e: TimeoutCancellationException) {
                pendingRequests.remove(requestId)
                println("DevAI command timeout: $command")
                null
            } catch (e: Exception) {
                pendingRequests.remove(requestId)
                println("Error executing DevAI command $command: ${e.message}")
                null
            }
        }
    }
    
    suspend fun startWatcher(onChange: (String, String) -> Unit) {
        watcherCallback = onChange
        executeCommand("startWatcher", emptyMap())
    }
    
    fun stopWatcher() {
        watcherCallback = null
        coroutineScope.launch {
            executeCommand("stopWatcher", emptyMap())
        }
    }
    
    private fun stopProcess() {
        val process = processRef.getAndSet(null)
        
        if (process?.isAlive == true) {
            try {
                // Send shutdown command
                inputWriter?.let { writer ->
                    try {
                        val shutdownRequest = mapOf(
                            "type" to "shutdown",
                            "requestId" to requestIdCounter.getAndIncrement()
                        )
                        writer.write(objectMapper.writeValueAsString(shutdownRequest))
                        writer.newLine()
                        writer.flush()
                    } catch (e: Exception) {
                        // Ignore - process might already be shutting down
                    }
                }
                
                // Give process time to shutdown gracefully
                if (!process.waitFor(5, java.util.concurrent.TimeUnit.SECONDS)) {
                    process.destroyForcibly()
                }
            } catch (e: Exception) {
                process.destroyForcibly()
            }
        }
        
        // Clean up streams
        try {
            outputReader?.close()
            inputWriter?.close()
        } catch (e: Exception) {
            // Ignore cleanup errors
        }
        
        outputReader = null
        inputWriter = null
        
        // Clear pending requests
        pendingRequests.values.forEach { it.complete(null) }
        pendingRequests.clear()
    }
    
    fun dispose() {
        coroutineScope.cancel()
        stopProcess()
    }
    
    fun isProcessRunning(): Boolean {
        return processRef.get()?.isAlive == true
    }
    
    suspend fun restart(): Boolean {
        stopProcess()
        delay(1000) // Give time for cleanup
        return startDevAI()
    }
}