/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-225, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_225: ImprovementProse = {
  summary: 'Rename-only sweep of the framework vocabulary that still said core. The engine primitive `deviceCapabilityCore.ts` is now `deviceCapabilityProfile.ts` (hardware tiers, storage policy, workload evaluation, browser assessment and the heavy-ZIP gate), and the engine test `storageAndCryptoCore.test.ts` is `storageAndCrypto.test.ts`. The module catalog buckets moved from `core-non-content` / `core-foundation` to `engine-non-content` / `engine-foundation`, and its API follows: `nonContentCount`, `nonContentModules` and `verifyNoContentNamesInReusableModules` — with `MODULES.md` regenerated so the generated headings read "Reusable Framework" and "Engine Foundation". The extraction inventory now tags the engine set `extractable-engine` instead of `extractable-core`, and the LAN transport defaults moved from the `core-lan-sync` label and `core-lan-chunk-v1` frame kind to `engine-lan-sync` / `engine-lan-chunk-v1` (the production domain channel overrides both, so nothing on the wire changed). Build chunk names `core-backups` / `core-domain` became `domain-backups` / `domain-foundations`, with `scripts/chunk-cycle-allowlist.json` updated in the same pass. Header prose in `@engine`, `@app` and the engine README lost the word, `AGENTS.md` §3.1/§3.3 now say engine layer, and the help documentation tab labelled "Core Features" is "App Features". Deliberately left alone: the `cp-lan-chunk-v1` frame kind (a live device-to-device wire tag, so renaming it needs a transition plan), the `core-hygiene` preflight step (its files carry DO_NOT_REMOVE, and it is generated from the preflight manifest), `.github/workflows/reusable-triage-core.yml`, ordinary English uses ("core app", "core loci", processor `cores`, the Tauri `__TAURI__.core` API), the boot-locked entry files, and historical ledger prose that records what was true when it was written. The portable storage bundle tag became `engine-storage-bundle`, with the reader still accepting `core-storage-bundle` exactly as the format-tag layer treats pre-rename backups (writers emit the canonical tag, readers accept the old one), and the portable-vault fallback app tag became `engine-app-vault`.',
  userIntent: 'The owner explained that "core" was adopted for the framework and engine layers when modularity work began, before the possible Core Pedigree offshoot made the word a brand risk. With Core Pedigree uncertain, the stragglers have no reason to keep it, so the residual layer names were to be brought onto the engine/framework vocabulary.',
  restorePlaybook: [
    'The reserved word is core: layer code, catalogs and user-facing labels use engine, framework or feature. Ordinary English ("core app", "core loci", processor cores) and third-party APIs (`__TAURI__.core`) are not naming decisions and stay.',
    '`cp-lan-chunk-v1` in `src/storage/p2pLanChannel.ts` is a live wire tag, not a leftover: an old device emits it, so changing it needs a receive-side acceptance list and a decision about one-way compatibility first.',
    '`prompts/preflight/uni/run/core-hygiene.md` and its readme carry DO_NOT_REMOVE and are generated from `prompts/preflight/uni/manifest/preflight.manifest.json`; renaming that step means editing the manifest and regenerating, not renaming the files by hand.',
    'Build chunk names are frozen in `scripts/chunk-cycle-allowlist.json`; renaming a chunk in `vite.config.ts` without renaming its allowlist entries fails `verify:chunks` against the fresh build.',
    'Historical ledger prose keeps whatever the code was called when the entry was written. Only paths, invariants and live docs move.',
  ],
};
