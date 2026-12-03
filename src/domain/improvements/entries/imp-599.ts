/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Six places trusted more than they had proved — the Android share read, the
 * developer panel in a release build, the share inbox any website could post into, the share body
 * with no declared length, the portable-vault reader and the LAN pairing code — now refuse or bound
 * what they accept, and the pairing code is tamper-evident on both screens.
 * PART 2 — FOR AI / DEVELOPERS: IMP-599, the `handoff-security-followup` slice. Allocated from
 * `claims/IMP-599.json` (claimToken below). Every TypeScript guard is pinned by a test that fails on
 * the pre-fix source; the two Kotlin changes are statically verified only (`verify:android`), because
 * no APK can be compiled on a host without JDK 17 and the Android SDK.
 *
 * Registered through the generated `./index.ts`; do not move this entry into a `registry-0N.ts` part
 * file. The findings themselves, with their deciding lines, are recorded in
 * `prompts/preflight/uni/reports/security-audit-deep.md` run 8.
 */
import type { ImprovementEntry } from '../types';

export const IMP_599: ImprovementEntry = {
  id: 'IMP-599',
  claimToken: 'f08a425a-cccf-4875-84b5-8abbc8b9b1c3',
  title: 'The Shell, Share Inbox, Vault Reader And LAN Pairing Bound What They Accept',
  category: 'diagnostics-sync',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-03',
  status: 'active',
  files: [
    'android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/IncomingFileBridge.kt',
    'android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/MainActivity.kt',
    'src/domain/shareTargetIntake.ts',
    'src/sw.ts',
    'src/features/backup-vault/portableVault.ts',
    'src/features/backup-vault/__tests__/portableVaultCaps.test.ts',
    'src/domain/p2pSyncProtocol.ts',
    'src/components/SchedulerGantt.tsx',
    'src/domain/__tests__/p2pPairingSas.test.ts',
    'src/components/__tests__/schedulerGanttLan.render.test.tsx',
    'src/domain/__tests__/shareTargetIntake.test.ts',
    'src/__tests__/serviceWorker.test.ts',
    'src/app/ports/__tests__/incomingFilePort.test.ts',
    'docs/plans/handoff-security-followup.yaml',
    'prompts/preflight/uni/reports/security-audit-deep.md',
    'src/domain/improvements/claims/IMP-599.json',
    'src/domain/improvements/entries/imp-599.ts',
    'src/domain/improvements/prose/imp-599.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/IncomingFileBridge.kt',
      requiredSubstrings: ['readBytesBounded', 'IncomingFileRead.TooLarge', 'MAX_PAYLOAD_BYTES + 1'],
      forbiddenSubstrings: ['stream.readBytes()'],
    },
    {
      filePath: 'android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/MainActivity.kt',
      requiredSubstrings: ['DEV_PANEL_REFUSED', 'BuildConfig.DEBUG'],
    },
    {
      filePath: 'src/domain/shareTargetIntake.ts',
      requiredSubstrings: ['isForeignShareRequest', 'readBoundedShareBody', "'foreign-origin'"],
    },
    {
      filePath: 'src/sw.ts',
      requiredSubstrings: ['selfOrigin: self.location.origin'],
    },
    {
      filePath: 'src/features/backup-vault/portableVault.ts',
      requiredSubstrings: ['safeUnzipArchive(', 'PORTABLE_VAULT_MAX_ENTRIES', 'entryFilter'],
      forbiddenSubstrings: ['unzipSync('],
    },
    {
      filePath: 'src/domain/p2pSyncProtocol.ts',
      requiredSubstrings: ['export function extractSdpDtlsFingerprint', 'export function deriveP2pPairingSas'],
    },
    {
      filePath: 'src/components/SchedulerGantt.tsx',
      requiredSubstrings: ['lan-pairing-sas', 'deriveP2pPairingSas'],
    },
  ],
};
