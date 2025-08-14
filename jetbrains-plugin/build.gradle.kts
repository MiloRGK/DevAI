plugins {
    id("java")
    id("org.jetbrains.kotlin.jvm") version "1.9.10"
    id("org.jetbrains.intellij") version "1.15.0"
}

group = "com.devai"
version = "1.0.0"

repositories {
    mavenCentral()
}

dependencies {
    implementation("com.fasterxml.jackson.core:jackson-core:2.15.2")
    implementation("com.fasterxml.jackson.core:jackson-databind:2.15.2")
    implementation("com.fasterxml.jackson.module:jackson-module-kotlin:2.15.2")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-core:1.7.3")
    implementation("org.java-websocket:Java-WebSocket:1.5.3")
    
    testImplementation("org.junit.jupiter:junit-jupiter:5.9.2")
    testImplementation("org.mockito:mockito-core:5.5.0")
}

intellij {
    version.set("2023.2.2")
    type.set("IC") // IntelliJ IDEA Community Edition
    
    plugins.set(listOf(
        "com.intellij.java",
        "org.jetbrains.plugins.yaml",
        "JavaScript",
        "org.jetbrains.plugins.github"
    ))
}

tasks {
    withType<JavaCompile> {
        sourceCompatibility = "17"
        targetCompatibility = "17"
    }
    
    withType<org.jetbrains.kotlin.gradle.tasks.KotlinCompile> {
        kotlinOptions.jvmTarget = "17"
    }

    patchPluginXml {
        sinceBuild.set("232")
        untilBuild.set("241.*")
        
        pluginDescription.set("""
            <p>DevAI Context Manager brings intelligent AI context awareness to JetBrains IDEs.</p>
            <p>Features:</p>
            <ul>
                <li>Automatic project context generation for AI assistants</li>
                <li>Real-time context updates as you code</li>
                <li>Team context sharing and synchronization</li>
                <li>AI interaction coaching and optimization</li>
                <li>Integration with multiple AI tools</li>
                <li>Visual context dashboard</li>
            </ul>
            <p>Never let AI get lost in your codebase again!</p>
        """.trimIndent())
        
        changeNotes.set("""
            <h3>1.0.0</h3>
            <ul>
                <li>Initial release</li>
                <li>Project context scanning and analysis</li>
                <li>Multi-AI tool integration</li>
                <li>Team collaboration features</li>
                <li>Context coaching system</li>
            </ul>
        """.trimIndent())
    }

    signPlugin {
        certificateChain.set(System.getenv("CERTIFICATE_CHAIN"))
        privateKey.set(System.getenv("PRIVATE_KEY"))
        password.set(System.getenv("PRIVATE_KEY_PASSWORD"))
    }

    publishPlugin {
        token.set(System.getenv("PUBLISH_TOKEN"))
    }
    
    test {
        useJUnitPlatform()
    }
}