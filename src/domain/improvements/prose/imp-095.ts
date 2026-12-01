/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-095, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_095: ImprovementProse = {
  summary: 'Sixth barn-store slice: `src/hooks/barnStore/useCloudSyncActions.ts` owns the four cloud-sync controls — persist a settings patch, adopt a hand-entered access token, disconnect, and start the OAuth PKCE redirect. Each mirrors the client-state module result into React state, so the slice takes `setCloudSyncState` and `notify`; the client-state module is reached through `CLOUD_SYNC_CLIENT_PORT`, which tests replace with fakes and production leaves unset. Behaviour is unchanged: a rejected token keeps the previously persisted `enabled` flag, persists `provider` anyway and stays silent; an accepted one forces `enabled: true` and toasts the provider label; disconnect always toasts and clears either one provider or all of them; PKCE persists `provider`, `customOAuthClientId` and `enabled` before the redirect and lets a redirect failure reject to the caller. The store keeps the sync run, background schedule and busy flag. `useBarnStore.ts` dropped from 9,347 to 9,302 lines; the 200-key contract snapshot is untouched.',
  userIntent: 'Move the cloud app-folder settings and sign-in controls out of the store so the OAuth hand-off and its toasts are readable and testable in one place.',
  restorePlaybook: [
    'Cloud-sync controls live in `barnStore/useCloudSyncActions.ts`; the store supplies `setCloudSyncState` and `notify` and keeps the actual sync run.',
    'Never persist an access token — only settings and the custom client id may be written; tokens stay in memory by design.',
    'Persist the provider and client id before starting the PKCE redirect, or the callback cannot resolve which provider it belongs to.',
  ],
};
