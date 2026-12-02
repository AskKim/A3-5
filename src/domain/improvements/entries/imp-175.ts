/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Carry Reminders and Shared Files Across the Android Boundary.
 * PART 2 — FOR AI / DEVELOPERS: IMP-175, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-175.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_175: ImprovementEntry = {
  id: 'IMP-175',
  title: 'Carry Reminders and Shared Files Across the Android Boundary',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/ReminderNotifications.kt',
    'android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/ReminderWorker.kt',
    'android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/ReminderScheduleBridge.kt',
    'android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/IncomingFileBridge.kt',
    'android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/MainActivity.kt',
    'android-wrapper/app/src/main/AndroidManifest.xml',
    'android-wrapper/app/build.gradle.kts',
    'scripts/verify-android.ts',
    'src/native/pedigreeBridge.ts',
    'src/app/ports/incomingFile.tsx',
    'src/app/ports/__tests__/incomingFilePort.test.ts',
    'docs/plans/handoff-platform-capabilities.yaml',
    'EXTRACTION_INVENTORY.md',
    'IMPROVEMENTS.md',
    'MODULES.md',
  ],
  invariants: [
    {
      filePath: 'android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/ReminderScheduleBridge.kt',
      requiredSubstrings: ['SCHEDULE_REMINDERS', 'enqueueUniqueWork'],
    },
    {
      filePath: 'android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/IncomingFileBridge.kt',
      requiredSubstrings: ['OPEN_EXTERNAL_FILE', 'MAX_PAYLOAD_BYTES'],
    },
    {
      filePath: 'src/native/pedigreeBridge.ts',
      requiredSubstrings: ['onIncomingFile', 'scheduleNativeReminders'],
    },
    {
      filePath: 'src/app/ports/incomingFile.tsx',
      requiredSubstrings: ['readBytes', 'nativeIncomingFilePort'],
    },
  ],
};
