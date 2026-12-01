/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-388, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_388: ImprovementProse = {
  summary:
    'Browser detection was a version check wrapped in feature probes: `parseBrowserEngineMajors()` read Chrome, Firefox, Safari and iOS majors out of the user agent, `assessGenericBrowserCompatibility()` turned that into one `isOutdatedBrowser` flag plus an `unavailableFeatures` list, and both `DeviceCapabilityCard` and the App banner could only say "older browser". The engine now parses a full identity first — brand, engine, engine major, platform, surface, installed state, embedded state — and resolves it to one of fourteen runtime surfaces (`chrome-desktop`, `chrome-android`, `samsung-internet-android`, `other-chromium-android`, `firefox-desktop`, `firefox-android`, `safari-macos`, `safari-ios`, `ios-third-party`, `android-webview`, `in-app-browser`, `android-apk`, `native-shell`, `unknown-browser`). Each surface carries its support level, install path and steps, storage durability, strengths, limits and next actions, so Firefox on Android (menu install, Firefox-bound shortcut, no install prompt) no longer gets the same advice as Firefox on iPhone (WebKit, cannot install at all) or Firefox on Linux (no install flow, no folder picker). `buildBrowserRuntimeReport()` adds the live feature gaps as limits and returns the current surface, a ready/workable/act-now verdict, install instructions, next actions, a recommended better surface for this platform, and the ordered per-platform option list. `navigator.userAgentData` brands and platform, Brave’s `navigator.brave` probe, `display-mode: standalone`, iOS/iPadOS touch-point detection, and the native-shell bridge are read in `deviceCapabilityDetector`; `DeviceCapabilityCard` renders the identity line, the limits, "How to install here", "How to proceed", the platform note, and an expandable "See All N Browser Paths" matrix modelled on the existing five-tier list, marking "This Browser" and the recommended alternative. iPadOS is separated from macOS through touch points, every iOS browser is reported as WebKit, and Android WebView is separated from social in-app browsers because only one of them is a plausible host. The guidance table costs a measured 22 KiB of boot closure (31→32 chunks, 1234→1256 KiB) and 28 KiB of precache, written to `scripts/chunk-budget.json`: the card renders on the Home screen, so a lazy chunk would load immediately after boot while hiding the cost from the budget that exists to catch exactly this.',
  userIntent:
    'The device tiers told a user exactly how much their hardware could hold, but browser advice stopped at "older browser version" and an iOS-only install dialog. That is wrong in the cases that matter most: Firefox on Android cannot fire the app’s install button, Firefox on iPhone cannot add anything to the Home Screen, and Safari’s seven-day storage rule only applies until the app is installed. Users needed to know which of those they were in, what to do next, and what they would gain by opening the same records in another browser — without a support conversation.',
  restorePlaybook: [
    'Keep identity separate from compatibility: `assessGenericBrowserCompatibility()` may flag an old engine, but install path and guidance must come from the resolved surface, because the same engine behaves differently on iOS, Android and desktop.',
    'When a browser changes its install flow (Firefox desktop pinning, Safari Add to Dock, Android WebAPK rules), edit the surface profile in `BROWSER_RUNTIME_SURFACES` and its tests together; the card renders that table verbatim.',
    'Never let an installed or native-shell surface offer an install step: `buildBrowserRuntimeReport()` returns `install: null` and an "Already installed" action, and `isInstalled` must include both `display-mode: standalone` and the native bridge probes.',
  ],
};
