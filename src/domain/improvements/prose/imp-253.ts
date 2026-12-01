/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-253, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_253: ImprovementProse = {
  summary: 'Registers the two intent filters the Kotlin already handles on the exported MainActivity: an "Open with" VIEW filter for content URIs and a share-sheet SEND filter, both limited to the payload types the import path accepts (application/json, zip and its x-zip-compressed alias, the sqlite MIME types, and octet-stream for files Android has no better name for). Nothing in the bridge or the JS port changed — handleIntent was already wired in onCreate and onNewIntent. verify:android gains a static check that both filters exist for application/json so the ingress cannot silently become unreachable again. All three filter types are now proven on the installed release build: opening pedigree-full-backup-2026-11-28-225056.json, pedigree-2026-11-28-230543.sqlite and pedigree-archive-2026-11-28-230553.zip from Files each lands on 2A’s Pre-Restore Inspector with the usual impact summary rather than a second import view, and the .zip and .sqlite report identical counts because one inspector serves both. The share-sheet POST stays in handoff-platform-device-verification.',
  userIntent: 'Opening a backup, an import bundle or a database with Pedigree from Files, or sharing one from another app, did nothing at all: the installed APK answered only the launcher intent. IncomingFileBridge in the shell already reads ACTION_VIEW and ACTION_SEND and emits OPEN_EXTERNAL_FILE to the page, so the whole native ingress existed and was unreachable because the manifest never declared a filter for it.',
  restorePlaybook: [
    'The manifest filters restrict by mimeType only; Android may report a .sqlite as application/octet-stream, which is why that type is listed explicitly.',
    'ACTION_VIEW filters are scoped to the content scheme: IncomingFileBridge rejects file:// URIs on purpose and records INCOMING_FILE_SCHEME_REJECTED.',
    'Payloads over 4 MiB still arrive, but as metadata only (MAX_PAYLOAD_BYTES); the page decides whether to ask for the file again.',
    'The activity stays singleTop, so a second share lands in onNewIntent rather than recreating the WebView.',
    'All three file types are proven on hardware; the share-sheet POST path is the one ingress still unexercised.',
  ],
};
