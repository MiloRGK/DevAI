package com.devai.core.models

// Core data models for DevAI integration

data class ProjectContext(
    val project: ProjectInfo? = null,
    val patterns: Map<String, Any>? = null,
    val rules: Map<String, Any>? = null,
    val metrics: Map<String, Any>? = null,
    val architecture: ArchitecturalInfo? = null,
    val dependencies: List<DependencyInfo> = emptyList()
)

data class ProjectInfo(
    val name: String,
    val type: String,
    val primaryLanguage: String,
    val technologies: List<String>,
    val framework: String? = null,
    val structure: Map<String, Any> = emptyMap()
)

data class ArchitecturalInfo(
    val patterns: List<String>,
    val layers: List<String>,
    val conventions: Map<String, String>,
    val antiPatterns: List<String> = emptyList()
)

data class DependencyInfo(
    val name: String,
    val version: String,
    val type: String, // "production", "development", "peer"
    val category: String // "framework", "utility", "testing", etc.
)

data class FileContextInfo(
    val filePath: String,
    val fileType: String,
    val language: String,
    val complexity: Int,
    val functions: Map<String, FunctionInfo> = emptyMap(),
    val classes: Map<String, ClassInfo> = emptyMap(),
    val imports: List<String> = emptyList(),
    val exports: List<String> = emptyList(),
    val patterns: List<String> = emptyList(),
    val relationships: List<FileRelationship> = emptyList()
)

data class FunctionInfo(
    val name: String,
    val parameters: List<String>,
    val returnType: String? = null,
    val complexity: Int,
    val isPublic: Boolean,
    val isAsync: Boolean = false,
    val documentation: String? = null
)

data class ClassInfo(
    val name: String,
    val methods: List<String>,
    val properties: List<String>,
    val extends: String? = null,
    val implements: List<String> = emptyList(),
    val isPublic: Boolean
)

data class FileRelationship(
    val targetFile: String,
    val relationship: String, // "imports", "extends", "references"
    val strength: Double // 0.0 to 1.0
)

data class SearchResult(
    val type: String, // "file", "function", "class", "pattern"
    val path: String,
    val name: String,
    val description: String? = null,
    val relevance: Double,
    val context: Map<String, Any> = emptyMap()
)

// AI Integration Models
data class AIInteraction(
    val id: String,
    val aiTool: String,
    val timestamp: Long,
    val query: String,
    val response: String,
    val context: Map<String, Any>,
    val success: Boolean,
    val quality: InteractionQuality? = null,
    val userFeedback: UserFeedback? = null
)

data class InteractionQuality(
    val contextRelevance: Double, // 0.0 to 1.0
    val responseAccuracy: Double,
    val codeQuality: Double? = null,
    val followsPatterns: Boolean
)

data class UserFeedback(
    val rating: Int, // 1 to 5
    val actualIntent: String? = null,
    val improvements: String? = null
)

// Team Context Models
data class TeamReport(
    val teamId: String,
    val memberCount: Int,
    val patternConsensus: Map<String, ConsensusInfo>,
    val conflicts: List<PatternConflict>,
    val collaborationMetrics: CollaborationMetrics,
    val recommendations: List<TeamRecommendation>
)

data class ConsensusInfo(
    val level: Double, // 0.0 to 1.0
    val participants: List<String>,
    val stability: Double
)

data class PatternConflict(
    val type: String,
    val severity: String, // "low", "medium", "high"
    val affectedMembers: List<String>,
    val description: String,
    val suggestion: String? = null
)

data class CollaborationMetrics(
    val activeMembers: Int,
    val averageContribution: Double,
    val patternAlignment: Double,
    val mentorshipPairs: Int
)

data class TeamRecommendation(
    val type: String,
    val priority: String, // "low", "medium", "high"
    val message: String,
    val action: String,
    val expectedImpact: String
)

// Coaching Models
data class CoachingReport(
    val userId: String,
    val totalInteractions: Int,
    val successRate: Double,
    val commonIssues: List<CoachingIssue>,
    val improvements: List<CoachingImprovement>,
    val recommendations: List<CoachingSuggestion>
)

data class CoachingIssue(
    val type: String,
    val frequency: Int,
    val impact: String, // "low", "medium", "high"
    val description: String,
    val examples: List<String> = emptyList()
)

data class CoachingImprovement(
    val area: String,
    val before: Double,
    val after: Double,
    val timeframe: String
)

data class CoachingSuggestion(
    val category: String,
    val suggestion: String,
    val priority: Int,
    val estimatedImpact: String
)