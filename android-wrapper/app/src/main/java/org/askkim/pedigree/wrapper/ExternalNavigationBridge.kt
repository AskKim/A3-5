/*
 * Pedigree Android Wrapper
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Hands an outside link or app to Android instead of loading it inside the shell.
 * PART 2 — FOR AI / DEVELOPERS:
 */

package org.askkim.pedigree.wrapper

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.browser.customtabs.CustomTabsIntent
import org.json.JSONObject
import java.util.Locale

/**
 * Routes `mailto:`, external `https://` links, and Google Calendar / Firebase OAuth URLs out of
 * the WebView to native email clients or Android Custom Tabs with default-browser fallback.
 *
 * Security model:
 * - Only same-origin `https://` requests (`activeOrigin`) are allowed to stay inside the WebView.
 * - `http://`, `file://`, `content://`, `javascript:`, `data:`, and `blob:` are unconditionally
 *   blocked and recorded in [DiagnosticRingBuffer].
 * - Google/Microsoft OAuth hosts (`accounts.google.com`, `login.microsoftonline.com`) are never
 *   permitted inside an embedded WebView (`403 disallowed_useragent`); they always launch in
 *   Custom Tabs with sharing disabled (`SHARE_STATE_OFF`) to protect authorization URLs/states.
 */
class ExternalNavigationBridge(
    private val activity: AppCompatActivity,
    private val diagnosticBuffer: DiagnosticRingBuffer? = null,
    /** Returns true when the envelope reached the page; false keeps it parked. */
    private val deliver: (String) -> Boolean = { false }
) {
    private var pendingOAuthState: String? = null
    private var pendingOAuthExpiresAtMs: Long = 0L
    private val oauthPrefs = activity.getSharedPreferences(OAUTH_PREFS_NAME, Context.MODE_PRIVATE)
    private var pendingOAuthEnvelope: String? = null
    /**
     * Handles WebView navigation requests. Returns `true` if handled/blocked natively,
     * or `false` if the WebView should proceed loading the same-origin app URL.
     */
    fun handleWebViewNavigation(
        uri: Uri,
        isForMainFrame: Boolean,
        activeOrigin: String
    ): Boolean {
        val scheme = uri.scheme?.lowercase(Locale.US) ?: return true

        if (scheme == "mailto") {
            if (isForMainFrame) {
                openMailtoSafely(uri)
            }
            return true
        }

        if (scheme != "https") {
            // Reject http://, file://, content://, javascript:, data:, blob:, etc.
            diagnosticBuffer?.record(
                DiagnosticRingBuffer.LEVEL_WARN,
                "EXT_BLOCKED_SCHEME",
                "Blocked $scheme URL (${DiagnosticRingBuffer.sanitizeUrl(uri.toString())})"
            )
            return true
        }

        val host = uri.host?.lowercase(Locale.US)
        if (host.isNullOrBlank()) {
            diagnosticBuffer?.record(
                DiagnosticRingBuffer.LEVEL_WARN,
                "EXT_BLOCKED_HOST",
                "Blocked https URL with empty host"
            )
            return true
        }

        // Never open Google / Firebase OAuth flows inside the WebView
        if (isOAuthUri(uri)) {
            if (isForMainFrame) {
                openHttpsExternalSafely(uri, purpose = PURPOSE_OAUTH)
            }
            return true
        }

        val requestOrigin = "https://$host" + if (uri.port != -1 && uri.port != 443) ":${uri.port}" else ""
        if (requestOrigin == activeOrigin) {
            return false
        }

        if (isForMainFrame) {
            openHttpsExternalSafely(uri, purpose = PURPOSE_EXTERNAL)
        }
        return true
    }

    /**
     * Handles `OPEN_EXTERNAL_URL` bridge envelopes sent by `pedigreeBridge.openExternalUrl`.
     */
    fun handleBridgeRequest(payload: JSONObject?) {
        if (payload == null) return
        val urlString = if (payload.isNull("url")) "" else payload.optString("url", "").trim()
        if (urlString.isEmpty()) return

        val purpose = if (payload.isNull("purpose")) {
            PURPOSE_EXTERNAL
        } else {
            payload.optString("purpose", PURPOSE_EXTERNAL).trim().lowercase(Locale.US)
        }

        val uri = try {
            Uri.parse(urlString)
        } catch (_: Exception) {
            return
        }

        when (uri.scheme?.lowercase(Locale.US)) {
            "https" -> if (!uri.host.isNullOrBlank()) {
                openHttpsExternalSafely(uri, purpose)
            }
            "mailto" -> openMailtoSafely(uri)
        }
    }

    /**
     * Reads an OAuth redirect intent delivered to `MainActivity` (Chrome Custom Tabs return).
     *
     * Only this wrapper's redirect URI is accepted. The returned `state` must equal the state
     * captured from the authorize URL this wrapper opened; a mismatch never forwards the code.
     * No token exchange happens here: the page holds the PKCE verifier and finishes the exchange.
     * Returns true when an OAuth redirect was recognized and queued for the page.
     */
    fun onOAuthRedirectIntent(intent: Intent?): Boolean {
        if (intent == null || intent.action != Intent.ACTION_VIEW) return false
        val data: Uri = intent.data ?: return false
        if (!isOAuthRedirectUri(data)) return false

        val returnedState = data.getQueryParameter("state")?.trim().orEmpty()
        val providerError = data.getQueryParameter("error")?.trim().orEmpty()
        val code = data.getQueryParameter("code")?.trim().orEmpty()
        val expectedState = consumePendingOAuthState()

        val payload = JSONObject()
        val safeState = returnedState.take(MAX_OAUTH_STATE_CHARS)
        when {
            returnedState.length > MAX_OAUTH_STATE_CHARS ||
                providerError.length > MAX_OAUTH_ERROR_CHARS ||
                code.length > MAX_OAUTH_CODE_CHARS -> {
                payload.put("outcome", "error")
                payload.put("error", "invalid_response")
                recordOAuthOutcome("invalid_response")
            }
            expectedState == null -> {
                // Cold start after the process lost the authorize request: nothing to verify.
                payload.put("outcome", "error")
                payload.put("error", "sign_in_expired")
                recordOAuthOutcome("sign_in_expired")
            }
            returnedState.isEmpty() || returnedState != expectedState -> {
                payload.put("outcome", "error")
                payload.put("error", "state_mismatch")
                recordOAuthOutcome("state_mismatch")
            }
            providerError == "access_denied" -> {
                payload.put("outcome", "cancelled")
                payload.put("error", "access_denied")
                payload.put("state", safeState)
                recordOAuthOutcome("cancelled")
            }
            providerError.isNotEmpty() -> {
                payload.put("outcome", "error")
                payload.put("error", sanitizeOAuthError(providerError))
                payload.put("state", safeState)
                recordOAuthOutcome("provider_error")
            }
            code.isEmpty() -> {
                payload.put("outcome", "error")
                payload.put("error", "missing_code")
                payload.put("state", safeState)
                recordOAuthOutcome("missing_code")
            }
            else -> {
                payload.put("outcome", "code")
                payload.put("code", code)
                payload.put("state", safeState)
                recordOAuthOutcome("code")
            }
        }

        pendingOAuthEnvelope = JSONObject().apply {
            put("type", "OAUTH_RESULT")
            put("payload", payload)
        }.toString()
        flushPending()
        return true
    }

    /** Releases a parked OAuth result once the page can receive it; otherwise it stays parked. */
    fun flushPending() {
        val envelope = pendingOAuthEnvelope ?: return
        if (deliver(envelope)) {
            pendingOAuthEnvelope = null
        }
    }

    private fun rememberOAuthRequest(uri: Uri) {
        val state = uri.getQueryParameter("state")?.trim().orEmpty()
        val safeState = if (state.isEmpty() || state.length > MAX_OAUTH_STATE_CHARS) null else state
        pendingOAuthState = safeState
        pendingOAuthExpiresAtMs = if (safeState != null) {
            System.currentTimeMillis() + OAUTH_STATE_TTL_MS
        } else {
            0L
        }
        val editor = oauthPrefs.edit()
            .remove(KEY_OAUTH_STATE)
            .remove(KEY_OAUTH_STATE_EXPIRES_AT)
        if (safeState != null) {
            editor.putString(KEY_OAUTH_STATE, safeState)
                .putLong(KEY_OAUTH_STATE_EXPIRES_AT, pendingOAuthExpiresAtMs)
        }
        editor.apply()
    }

    /** Reads and clears the persisted OAuth state so it survives Activity recreation but expires fast. */
    private fun consumePendingOAuthState(): String? {
        val persistedState = oauthPrefs.getString(KEY_OAUTH_STATE, null)
        val storedState = persistedState ?: pendingOAuthState
        val expiresAtMs = if (persistedState != null) {
            oauthPrefs.getLong(KEY_OAUTH_STATE_EXPIRES_AT, 0L)
        } else {
            pendingOAuthExpiresAtMs
        }
        pendingOAuthState = null
        pendingOAuthExpiresAtMs = 0L
        oauthPrefs.edit()
            .remove(KEY_OAUTH_STATE)
            .remove(KEY_OAUTH_STATE_EXPIRES_AT)
            .apply()
        return if (
            storedState != null &&
            storedState.isNotEmpty() &&
            storedState.length <= MAX_OAUTH_STATE_CHARS &&
            expiresAtMs > System.currentTimeMillis()
        ) {
            storedState
        } else {
            null
        }
    }

    private fun isOAuthRedirectUri(uri: Uri): Boolean {
        val scheme = uri.scheme?.lowercase(Locale.US) ?: return false
        val path = uri.path ?: return false
        return scheme == OAUTH_REDIRECT_SCHEME &&
            uri.host.isNullOrEmpty() &&
            path == OAUTH_REDIRECT_PATH
    }

    private fun sanitizeOAuthError(raw: String): String {
        val cleaned = raw.lowercase(Locale.US).filter { it.isLetterOrDigit() || it == '_' || it == '-' }
        return if (cleaned.isEmpty()) "oauth_error" else cleaned.take(MAX_OAUTH_ERROR_CHARS)
    }

    private fun recordOAuthOutcome(outcome: String) {
        diagnosticBuffer?.record(
            if (outcome == "code") DiagnosticRingBuffer.LEVEL_INFO else DiagnosticRingBuffer.LEVEL_WARN,
            "OAUTH_REDIRECT_RESULT",
            "OAuth redirect result: $outcome"
        )
    }

    /**
     * Launches an external `https://` URL in Android Custom Tabs, falling back to `Intent.ACTION_VIEW`
     * if no Custom Tabs provider is installed on the device.
     */
    fun openHttpsExternalSafely(uri: Uri, purpose: String = PURPOSE_EXTERNAL) {
        if (uri.scheme?.lowercase(Locale.US) != "https") return
        val isOAuth = isOAuthPurpose(purpose) || isOAuthUri(uri)
        if (isOAuth) {
            rememberOAuthRequest(uri)
        }
        val sanitized = DiagnosticRingBuffer.sanitizeUrl(uri.toString())
        diagnosticBuffer?.record(
            DiagnosticRingBuffer.LEVEL_INFO,
            if (isOAuth) "EXT_REROUTED_OAUTH" else "EXT_REROUTED_HTTPS",
            "Rerouted $sanitized to Custom Tab"
        )

        try {
            val builder = CustomTabsIntent.Builder()
                .setShowTitle(true)
            if (isOAuth) {
                // Prevent OAuth authorization URLs/states from being shared from the Custom Tab menu
                builder.setShareState(CustomTabsIntent.SHARE_STATE_OFF)
            }
            builder.build().launchUrl(activity, uri)
        } catch (_: Exception) {
            try {
                activity.startActivity(Intent(Intent.ACTION_VIEW, uri))
            } catch (_: Exception) {
                diagnosticBuffer?.record(
                    DiagnosticRingBuffer.LEVEL_WARN,
                    "EXT_LAUNCH_FAILED",
                    "No handler for $sanitized"
                )
                Toast.makeText(activity, R.string.external_link_unavailable, Toast.LENGTH_SHORT).show()
            }
        }
    }

    /** Opens a `mailto:` URI in the device's email client via `Intent.ACTION_SENDTO`. */
    fun openMailtoSafely(uri: Uri) {
        if (uri.scheme?.lowercase(Locale.US) != "mailto") return
        diagnosticBuffer?.record(
            DiagnosticRingBuffer.LEVEL_INFO,
            "EXT_REROUTED_MAILTO",
            "Rerouted mailto intent"
        )
        try {
            activity.startActivity(Intent(Intent.ACTION_SENDTO, uri))
        } catch (_: Exception) {
            diagnosticBuffer?.record(
                DiagnosticRingBuffer.LEVEL_WARN,
                "EXT_MAILTO_FAILED",
                "No email client available"
            )
            Toast.makeText(activity, R.string.external_link_unavailable, Toast.LENGTH_SHORT).show()
        }
    }

    private fun isOAuthPurpose(purpose: String): Boolean {
        return purpose.contains("oauth") || purpose.contains("calendar-auth") || purpose == "auth"
    }

    private fun isOAuthUri(uri: Uri): Boolean {
        val host = uri.host?.lowercase(Locale.US) ?: return false
        return host == "accounts.google.com" || host == "login.microsoftonline.com"
    }

    companion object {
        private const val PURPOSE_EXTERNAL = "external"
        private const val PURPOSE_OAUTH = "oauth"
        val OAUTH_REDIRECT_SCHEME = BuildConfig.OAUTH_REDIRECT_SCHEME
        val OAUTH_REDIRECT_PATH = BuildConfig.OAUTH_REDIRECT_PATH
        val OAUTH_REDIRECT_URI = BuildConfig.OAUTH_REDIRECT_URI
        private const val OAUTH_PREFS_NAME = "pedigree_wrapper_oauth"
        private const val KEY_OAUTH_STATE = "pending_oauth_state"
        private const val KEY_OAUTH_STATE_EXPIRES_AT = "pending_oauth_state_expires_at"
        private const val OAUTH_STATE_TTL_MS = 10 * 60 * 1000L
        private const val MAX_OAUTH_STATE_CHARS = 256
        private const val MAX_OAUTH_CODE_CHARS = 2048
        private const val MAX_OAUTH_ERROR_CHARS = 64
    }
}
