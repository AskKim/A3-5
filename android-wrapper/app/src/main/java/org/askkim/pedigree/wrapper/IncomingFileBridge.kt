/*
 * PART 1 — FOR HUMANS: Receives a file another app chose to open with Pedigree.
 * PART 2 — FOR AI / DEVELOPERS:
 */

package org.askkim.pedigree.wrapper

import android.content.Intent
import android.net.Uri
import android.util.Base64
import org.json.JSONObject
import java.io.ByteArrayOutputStream

/**
 * Forwards files the shell was launched with (`IncomingFileBridge.kt`).
 *
 * Another app can hand Pedigree a file two ways: a tapped link (`ACTION_VIEW` with a `content://`
 * or `file://` URI) or the share sheet (`ACTION_SEND` with `EXTRA_STREAM`). Both end up as a single
 * `OPEN_EXTERNAL_FILE` envelope the PWA listens for on the incoming-file port.
 *
 * Cold launches race the WebView: the intent arrives in `onCreate` long before the page has posted
 * its first message. The envelope is therefore parked and flushed on the first control message,
 * when a reply proxy is known to exist. Nothing is read from disk here beyond the URI the user
 * actually chose, and oversized payloads are forwarded as metadata only.
 */
class IncomingFileBridge(
    private val diagnostics: DiagnosticRingBuffer,
    /** Returns true when the envelope reached the page; false keeps it parked. */
    private val deliver: (String) -> Boolean
) {

    private var pendingEnvelope: String? = null

    /** Reads an intent and parks its file envelope; a no-op for intents that carry no file. */
    fun handleIntent(intent: Intent?) {
        if (intent == null) return
        val action = intent.action ?: return
        if (action != Intent.ACTION_VIEW && action != Intent.ACTION_SEND) return

        // Explicitly non-null: an annotated `Uri?` would keep the elvis-guarded value nullable at
        // every later use (the compiler will not smart-cast an explicitly nullable local).
        val uri: Uri = when (action) {
            Intent.ACTION_VIEW -> intent.data
            else -> @Suppress("DEPRECATION") intent.getParcelableExtra(Intent.EXTRA_STREAM) as? Uri
        } ?: return

        // Only the shared item itself: never a clip of unrelated text or a directory tree.
        val source = if (action == Intent.ACTION_VIEW) "view" else "share"
        val envelope = buildEnvelope(uri, intent, source)
        if (envelope == null) {
            diagnostics.record(
                DiagnosticRingBuffer.LEVEL_WARN,
                "INCOMING_FILE_UNREADABLE",
                "Ignored an incoming file the shell could not read"
            )
            return
        }
        pendingEnvelope = envelope.toString()
        diagnostics.record(
            DiagnosticRingBuffer.LEVEL_INFO,
            "INCOMING_FILE_QUEUED",
            "Queued incoming file from $source"
        )
        flushPending()
    }

    /** Releases the parked envelope once the page can receive it; otherwise it stays parked. */
    fun flushPending() {
        val envelope = pendingEnvelope ?: return
        if (deliver(envelope)) {
            pendingEnvelope = null
        }
    }

    private fun buildEnvelope(uri: Uri, intent: Intent, source: String): JSONObject? {
        return try {
            val payload = JSONObject()
            payload.put("filename", resolveFilename(uri, intent))
            payload.put("mimeType", intent.type ?: "application/octet-stream")
            payload.put("source", source)

            if (uri.scheme == "file") {
                // Bundled asset (`assets/www/...`) or a plain path: metadata only, no scheme escalation.
                diagnostics.record(
                    DiagnosticRingBuffer.LEVEL_WARN,
                    "INCOMING_FILE_SCHEME_REJECTED",
                    "Rejected a non-content URI from another app"
                )
                return null
            }

            // A provider's declared size is only a claim, but consulting it first means a share the
            // provider already reports as oversized never opens a stream at all.
            val declaredSize = queryDeclaredSize(uri)
            if (declaredSize != null && declaredSize > MAX_PAYLOAD_BYTES) {
                payload.put("sizeBytes", declaredSize)
                recordTooLarge(declaredSize)
            } else {
                when (val read = readBytesBounded(uri) ?: return null) {
                    is IncomingFileRead.Complete -> {
                        payload.put("sizeBytes", read.bytes.size)
                        payload.put("base64Data", Base64.encodeToString(read.bytes, Base64.NO_WRAP))
                    }
                    IncomingFileRead.TooLarge -> recordTooLarge(null)
                }
            }

            JSONObject().apply {
                put("type", "OPEN_EXTERNAL_FILE")
                put("payload", payload)
            }
        } catch (_: Exception) {
            null
        }
    }

    private fun recordTooLarge(declaredSize: Long?) {
        diagnostics.record(
            DiagnosticRingBuffer.LEVEL_WARN,
            "INCOMING_FILE_TOO_LARGE",
            if (declaredSize != null) {
                "Incoming file declared $declaredSize bytes, over the $MAX_PAYLOAD_BYTES ceiling; forwarded metadata only"
            } else {
                "Incoming file exceeded $MAX_PAYLOAD_BYTES bytes; forwarded metadata only"
            }
        )
    }

    /**
     * Reads at most [MAX_PAYLOAD_BYTES] + 1 bytes, so an endless or multi-gigabyte stream handed over
     * by another app can never allocate a payload larger than the ceiling. Reading past the ceiling is
     * itself the proof that the file is oversized ([IncomingFileRead.TooLarge]), and the stream is
     * closed without another byte being read; `InputStream.readBytes()` is deliberately not used
     * because it grows until EOF, which is an `OutOfMemoryError` (an `Error`, not an `Exception`) for a
     * stream this code does not control.
     */
    private fun readBytesBounded(uri: Uri): IncomingFileRead? {
        return try {
            streamOpener?.invoke(uri)?.use { stream ->
                val buffer = ByteArray(READ_CHUNK_BYTES)
                val collected = ByteArrayOutputStream(READ_INITIAL_CAPACITY_BYTES)
                var total = 0
                while (total < MAX_PAYLOAD_BYTES + 1) {
                    val read = stream.read(buffer, 0, minOf(buffer.size, MAX_PAYLOAD_BYTES + 1 - total))
                    if (read <= 0) break
                    collected.write(buffer, 0, read)
                    total += read
                }
                if (total > MAX_PAYLOAD_BYTES) {
                    IncomingFileRead.TooLarge
                } else {
                    IncomingFileRead.Complete(collected.toByteArray())
                }
            }
        } catch (_: Exception) {
            null
        }
    }

    private fun queryDeclaredSize(uri: Uri): Long? {
        return try {
            declaredSizeResolver?.invoke(uri)
        } catch (_: Exception) {
            null
        }
    }

    /** Capped read outcome: the whole stream, or proof it ran past the ceiling. */
    private sealed class IncomingFileRead {
        class Complete(val bytes: ByteArray) : IncomingFileRead()
        object TooLarge : IncomingFileRead()
    }

    private fun resolveFilename(uri: Uri, intent: Intent): String {
        val fromIntent = @Suppress("DEPRECATION") intent.getStringExtra(Intent.EXTRA_TITLE)
        if (!fromIntent.isNullOrBlank()) return sanitize(fromIntent)
        val discovered = queryDisplayName(uri)
        if (!discovered.isNullOrBlank()) return sanitize(discovered)
        return sanitize(uri.lastPathSegment ?: "shared-file")
    }

    private fun queryDisplayName(uri: Uri): String? {
        return try {
            displayNameResolver?.invoke(uri)
        } catch (_: Exception) {
            null
        }
    }

    private fun sanitize(name: String): String {
        val trimmed = name.substringAfterLast('/').trim()
        if (trimmed.isEmpty()) return "shared-file"
        return trimmed.replace(Regex("[\\u0000-\\u001f]"), "").take(MAX_FILENAME_LENGTH)
    }

    /** Injected by the Activity so this class never holds a `Context` of its own. */
    var streamOpener: ((Uri) -> java.io.InputStream?)? = null
    var displayNameResolver: ((Uri) -> String?)? = null
    var declaredSizeResolver: ((Uri) -> Long?)? = null

    companion object {
        const val MAX_PAYLOAD_BYTES = 4 * 1024 * 1024
        private const val MAX_FILENAME_LENGTH = 120
        private const val READ_CHUNK_BYTES = 64 * 1024
        private const val READ_INITIAL_CAPACITY_BYTES = 8 * 1024
    }
}
