/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Complete Gradle Wrapper, Static Android Gate & Remote APK Dispatch.
 * PART 2 — FOR AI / DEVELOPERS: IMP-083, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-083.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_083: ImprovementEntry = {
  id: 'IMP-083',
  title: 'Complete Gradle Wrapper, Static Android Gate & Remote APK Dispatch',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  files: [
    'android-wrapper/gradlew',
    'android-wrapper/gradlew.bat',
    'android-wrapper/gradle/wrapper/gradle-wrapper.jar',
    'android-wrapper/app/src/main/assets/www/.gitkeep',
    'android-wrapper/scripts/stage-web-assets.sh',
    'android-wrapper/app/build.gradle.kts',
    'android-wrapper/README.md',
    'scripts/verify-android.ts',
    'scripts/android-build-remote.mjs',
    'package.json',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'android-wrapper/gradle/wrapper/gradle-wrapper.properties',
      requiredSubstrings: ['gradle-8.13-bin.zip'],
    },
    {
      filePath: 'android-wrapper/app/build.gradle.kts',
      requiredSubstrings: ['tasks.register<Copy>("syncWebAssets")', 'verifyWebAssets', 'dependsOn("verifyWebAssets")'],
    },
    {
      filePath: 'scripts/verify-android.ts',
      requiredSubstrings: ['[verify:android] PASS', 'Gradle wrapper is complete', 'Release version is aligned across manifests'],
    },
    {
      filePath: 'package.json',
      requiredSubstrings: ['verify:android'],
    },
    {
      filePath: 'android-wrapper/README.md',
      requiredSubstrings: ['./gradlew', 'stage-web-assets.sh', 'JDK 17'],
    },
  ],
};
