/*
 * PART 1 — FOR HUMANS: Tells Gradle which Android modules make up this wrapper.
 * PART 2 — FOR AI / DEVELOPERS:
 * Gradle settings: repository policy and the `:app` module include.
 */

/*
 * Pedigree Android Wrapper
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * CRITICAL: Thin Android WebView wrapper ONLY. The web app lives in /src/ and MUST ALWAYS stay React + Vite + TypeScript.
 */

pluginManagement {
    repositories {
        google {
            content {
                includeGroupByRegex("com\\.android.*")
                includeGroupByRegex("com\\.google.*")
                includeGroupByRegex("androidx.*")
            }
        }
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}

val wrapperPropertiesFile = settingsDir.resolve("wrapper.properties")
require(wrapperPropertiesFile.isFile) { "Missing android-wrapper/wrapper.properties" }
val wrapperProperties = java.util.Properties().apply {
    wrapperPropertiesFile.inputStream().use { load(it) }
}
val wrapperRootProjectName = providers
    .gradleProperty("pedigree.wrapper.rootProjectName")
    .orNull
    ?.trim()
    ?.takeIf { it.isNotEmpty() }
    ?: wrapperProperties.getProperty("pedigree.wrapper.rootProjectName")
        ?.trim()
        ?.takeIf { it.isNotEmpty() }
    ?: error("Missing pedigree.wrapper.rootProjectName in android-wrapper/wrapper.properties")

rootProject.name = wrapperRootProjectName
include(":app")
