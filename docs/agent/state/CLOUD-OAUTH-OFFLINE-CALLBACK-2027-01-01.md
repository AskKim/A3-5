SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — Cloud OAuth callback offline gate (2027-01-01)

**Last-Edited Timestamp:** 2027-01-01

## PART 1 — FOR HUMANS

`consumeCloudOAuthPkceCallback` in `src/storage/cloudAppFolderSync/runner.ts` now checks
`getEffectiveOnlineStatus()` before it sends the token request. This is the same gate the other
network paths in the cloud app-folder sync file use.

With Manual Offline Mode on (or the device offline), the callback sends no request. It clears the
pending sign-in record and the URL, returns `handled: true`, and tells the keeper:

"Sign-in cannot finish while offline. Turn off Manual Offline Mode and reconnect, then press Connect to try again."

`useCloudOAuthCallbackEffect.ts` shows that sentence instead of the generic sign-in failure line, so
the screen leaves the sign-in state instead of hanging.

Out of scope: the broader offline switch, the Google Calendar transport, and the Windows updater.

## PART 2 — FOR AI / DEVELOPERS

- Gate: `getEffectiveOnlineStatus()` imported from `./shared` (same gate as `runCloudAppFolderSync`).
- Branch order: pending record removed and URL cleaned, native/provider/code checks run, then the
  offline gate returns before `fetchWithTimeout` is called.
- Return shape adds `offline?: boolean`; the callback effect in
  `src/hooks/workspaceStore/useCloudOAuthCallbackEffect.ts` shows `res.error` verbatim only when
  `res.offline` is true, and keeps the generic sentence for all other errors.
- No new tests; proof is the gate call and branch order.
