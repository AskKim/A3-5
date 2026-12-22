/*
 * PART 1 — FOR HUMANS: Builds the installable Android app: version, signing fallback and dependencies.
 * PART 2 — FOR AI / DEVELOPERS:
 * App module build script: SDK levels, versionCode/versionName, signing fallback and dependency allowlist.
 */

/*
 * Pedigree Android Wrapper
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * CRITICAL HYBRID BOUNDARY:
 * This module is ONLY a thin AndroidX WebView container packaging the React + Vite + TypeScript PWA (/src/ -> dist/ -> assets/www/).
 * NEVER convert, rewrite, or replace the React PWA UI or domain logic with Kotlin or Jetpack Compose.
 */

import java.io.File
import java.util.Properties
import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val wrapperPropertiesFile = rootProject.file("wrapper.properties")
require(wrapperPropertiesFile.isFile) { "Missing android-wrapper/wrapper.properties" }
val wrapperProperties = Properties().apply {
    wrapperPropertiesFile.inputStream().use { load(it) }
}

fun wrapperProp(name: String): String {
    return (project.findProperty(name) as String?)?.trim()?.takeIf { it.isNotEmpty() }
        ?: wrapperProperties.getProperty(name)?.trim()?.takeIf { it.isNotEmpty() }
        ?: throw GradleException("Missing $name in android-wrapper/wrapper.properties")
}

fun escapeBuildConfigString(value: String): String {
    val escaped = value.replace("\\", "\\\\").replace("\"", "\\\"")
    return "\"$escaped\""
}

val wrapperAppName = wrapperProp("pedigree.wrapper.appName")
val wrapperDebugAppName = "$wrapperAppName (Debug)"
val wrapperApplicationId = wrapperProp("pedigree.wrapper.applicationId")
val wrapperNamespace = wrapperProp("pedigree.wrapper.namespace")
val wrapperVersionCode = wrapperProp("pedigree.wrapper.versionCode").toIntOrNull()
    ?: throw GradleException("pedigree.wrapper.versionCode must be an integer")
val wrapperVersionName = wrapperProp("pedigree.wrapper.versionName")
val wrapperMinSdk = wrapperProp("pedigree.wrapper.minSdk").toIntOrNull()
    ?: throw GradleException("pedigree.wrapper.minSdk must be an integer")
val wrapperCompileSdk = wrapperProp("pedigree.wrapper.compileSdk").toIntOrNull()
    ?: throw GradleException("pedigree.wrapper.compileSdk must be an integer")
val wrapperTargetSdk = wrapperProp("pedigree.wrapper.targetSdk").toIntOrNull()
    ?: throw GradleException("pedigree.wrapper.targetSdk must be an integer")
val wrapperAssetHost = wrapperProp("pedigree.wrapper.assetHost")
val wrapperBridgeObjectName = wrapperProp("pedigree.wrapper.bridgeObjectName")
val wrapperDeepLinkScheme = wrapperProp("pedigree.wrapper.deepLinkScheme")
val wrapperOAuthRedirectScheme = wrapperProp("pedigree.wrapper.oauthRedirectScheme")
val wrapperOAuthRedirectPath = wrapperProp("pedigree.wrapper.oauthRedirectPath")
val wrapperOAuthRedirectUri = wrapperProp("pedigree.wrapper.oauthRedirectUri")
val wrapperOpenRouteAction = wrapperProp("pedigree.wrapper.openRouteAction")
val wrapperThemeStyleName = wrapperProp("pedigree.wrapper.themeStyleName")
val wrapperDebugPagesHost = wrapperProp("pedigree.wrapper.debugPagesHost")
val wrapperDebugPagesPathPrefix = wrapperProp("pedigree.wrapper.debugPagesPathPrefix")
val wrapperVaultDirName = wrapperProp("pedigree.wrapper.vaultDirName")
val wrapperPrintDocumentName = wrapperProp("pedigree.wrapper.printDocumentName")
val wrapperDebugPrefsName = wrapperProp("pedigree.wrapper.debugPrefsName")
val wrapperDiagnosticsClipLabel = "$wrapperAppName Diagnostics"
val wrapperDefaultExportFilename = wrapperProp("pedigree.wrapper.defaultExportFilename")

require(wrapperOAuthRedirectUri == "$wrapperOAuthRedirectScheme:$wrapperOAuthRedirectPath") {
    "pedigree.wrapper.oauthRedirectUri must equal oauthRedirectScheme + ':' + oauthRedirectPath in android-wrapper/wrapper.properties"
}

android {
    namespace = wrapperNamespace
    compileSdk = wrapperCompileSdk

    defaultConfig {
        applicationId = wrapperApplicationId
        // Android 8.0+ (API 26) supports WebViewAssetLoader, Safe Browsing, and modern WebMessageCompat.
        minSdk = wrapperMinSdk
        targetSdk = wrapperTargetSdk
        versionCode = wrapperVersionCode
        versionName = wrapperVersionName

        manifestPlaceholders["wrapperOAuthRedirectScheme"] = wrapperOAuthRedirectScheme
        manifestPlaceholders["wrapperOAuthRedirectPath"] = wrapperOAuthRedirectPath
        manifestPlaceholders["wrapperThemeStyleName"] = wrapperThemeStyleName

        buildConfigField("String", "ASSET_HOST", escapeBuildConfigString(wrapperAssetHost))
        buildConfigField("String", "BRIDGE_OBJECT_NAME", escapeBuildConfigString(wrapperBridgeObjectName))
        buildConfigField("String", "DEEP_LINK_SCHEME", escapeBuildConfigString(wrapperDeepLinkScheme))
        buildConfigField("String", "OAUTH_REDIRECT_SCHEME", escapeBuildConfigString(wrapperOAuthRedirectScheme))
        buildConfigField("String", "OAUTH_REDIRECT_PATH", escapeBuildConfigString(wrapperOAuthRedirectPath))
        buildConfigField("String", "OAUTH_REDIRECT_URI", escapeBuildConfigString(wrapperOAuthRedirectUri))
        buildConfigField("String", "OPEN_ROUTE_ACTION", escapeBuildConfigString(wrapperOpenRouteAction))
        buildConfigField("String", "DEBUG_PAGES_HOST", escapeBuildConfigString(wrapperDebugPagesHost))
        buildConfigField("String", "DEBUG_PAGES_PATH_PREFIX", escapeBuildConfigString(wrapperDebugPagesPathPrefix))
        buildConfigField("String", "VAULT_DIR_NAME", escapeBuildConfigString(wrapperVaultDirName))
        buildConfigField("String", "PRINT_DOCUMENT_NAME", escapeBuildConfigString(wrapperPrintDocumentName))
        buildConfigField("String", "DEBUG_PREFS_NAME", escapeBuildConfigString(wrapperDebugPrefsName))
        buildConfigField("String", "DIAGNOSTICS_CLIP_LABEL", escapeBuildConfigString(wrapperDiagnosticsClipLabel))
        buildConfigField("String", "DEFAULT_EXPORT_FILENAME", escapeBuildConfigString(wrapperDefaultExportFilename))
        buildConfigField(
            "String",
            "ACTION_OPEN_DIAGNOSTICS",
            escapeBuildConfigString("$wrapperApplicationId.action.OPEN_DIAGNOSTICS")
        )

        resValue("string", "app_name", wrapperAppName)
        resValue(
            "string",
            "dev_panel_debug_url_invalid",
            "Debug URL must use https://$wrapperDebugPagesHost$wrapperDebugPagesPathPrefix/"
        )
        resValue("string", "shortcut_action_open_route", wrapperOpenRouteAction)
        resValue("string", "shortcut_action_open_diagnostics", "$wrapperApplicationId.action.OPEN_DIAGNOSTICS")
        resValue("string", "shortcut_target_package", wrapperApplicationId)
        resValue("string", "shortcut_target_class", "$wrapperNamespace.MainActivity")
        resValue("string", "shortcut_uri_open_dashboard", "$wrapperDeepLinkScheme://open?route=dashboard")
        resValue("string", "shortcut_uri_open_herd", "$wrapperDeepLinkScheme://open?route=herd")
        resValue("string", "shortcut_uri_open_import_export", "$wrapperDeepLinkScheme://open?route=importExport")
    }

    buildFeatures {
        buildConfig = true
    }

    // Reproducible & F-Droid friendly: omit Google dependency metadata blobs
    dependenciesInfo {
        includeInApk = false
        includeInBundle = false
    }

    // Release signing credentials are supplied via CI environment variables (never committed).
    val keystorePath = System.getenv("ANDROID_KEYSTORE_PATH")
    val keystorePassword = System.getenv("ANDROID_KEYSTORE_PASSWORD")
    val keyAliasEnv = System.getenv("ANDROID_KEY_ALIAS")
    val keyPasswordEnv = System.getenv("ANDROID_KEY_PASSWORD")
    val hasReleaseSigning = !keystorePath.isNullOrBlank() &&
        !keystorePassword.isNullOrBlank() &&
        !keyAliasEnv.isNullOrBlank() &&
        !keyPasswordEnv.isNullOrBlank() &&
        File(keystorePath).exists()

    signingConfigs {
        if (hasReleaseSigning) {
            create("release") {
                storeFile = File(keystorePath!!)
                storePassword = keystorePassword
                keyAlias = keyAliasEnv
                keyPassword = keyPasswordEnv
            }
        }
    }

    buildTypes {
        debug {
            applicationIdSuffix = ".debug"
            versionNameSuffix = "-debug"
            isMinifyEnabled = false
            resValue("string", "app_name", wrapperDebugAppName)
            resValue("string", "shortcut_target_package", "$wrapperApplicationId.debug")
        }
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
            if (hasReleaseSigning) {
                signingConfig = signingConfigs.getByName("release")
            } else {
                // No CI keystore is configured, so sign with the local debug key rather than
                // leave the APK unsigned. Android refuses to install an unsigned package, so
                // the old `app-release-unsigned.apk` artifact could never be side-loaded.
                // Mark the package as debug-signed so it cannot ship as the release identity.
                signingConfig = signingConfigs.getByName("debug")
                applicationIdSuffix = ".debugsigned"
                versionNameSuffix = "-debug-signed"
            }
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    packaging {
        resources {
            excludes += setOf(
                "META-INF/LICENSE*",
                "META-INF/NOTICE*",
                "META-INF/*.kotlin_module"
            )
        }
    }
}

kotlin {
    compilerOptions {
        jvmTarget.set(JvmTarget.JVM_17)
    }
}

// Strict minimal dependency policy: pure AndroidX WebView/Custom Tabs/AppCompat only.
// No Google Play Services, Firebase, Capacitor, or proprietary analytics/crash SDKs.
dependencies {
    implementation("androidx.appcompat:appcompat:1.8.0")
    implementation("androidx.webkit:webkit:1.15.0")
    implementation("androidx.browser:browser:1.10.0")
    // Reminder wake-ups only. WorkManager persists jobs across process death and reboot.
    implementation("androidx.work:work-runtime-ktx:2.12.0")
}

// --- Offline WebView asset staging ---------------------------------------------------
// CI copies dist/ into assets/www before assembling. These tasks give local/agent builds
// the same guarantee and fail fast instead of packaging a shell that renders nothing.
val wrapperWwwDir = layout.projectDirectory.dir("src/main/assets/www")

tasks.register<Copy>("syncWebAssets") {
    group = "pedigree"
    description = "Copies the built React PWA (repo-root dist/) into the WebView asset root."
    from(layout.projectDirectory.dir("../../dist")) {
        exclude(".gitkeep")
    }
    into(wrapperWwwDir)
}

tasks.register("verifyWebAssets") {
    group = "pedigree"
    description = "Fails when the WebView asset root has no index.html."
    doLast {
        if (!wrapperWwwDir.file("index.html").asFile.isFile) {
            throw GradleException(
                "WebView assets are empty. Run 'npm run build -- --base=/' in the repo root, then " +
                    "'./gradlew syncWebAssets' here (or run android-wrapper/scripts/stage-web-assets.sh)."
            )
        }
    }
}

tasks.named("preBuild") {
    dependsOn("verifyWebAssets")
}
