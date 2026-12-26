/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Everything in this project that waits on a person, in one list — the
 * release checks, the decisions only the owner can make, the accounts and secrets, the repository
 * settings, and the proofs that need a real device. Each row says whether it is hard (work stops or
 * something breaks without it) or soft (a decision or proof that does not break the build).
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Human Attention Register (`@domain/humanAttentionRegister.ts`).
 *
 * The code mirror of `HUMAN_QUEUE.md` at the repo root, which is the one source of the owner's
 * queue and the place to edit a row. This module exists so `HumanAttentionRegisterPage` under
 * Admin, `scripts/print-owner-queue.ts` (`.github/workflows/release.yml`), `scripts/owner-register-digest.ts`
 * and `scripts/verify-human-register.ts` (`npm run verify:human-register`) share the same row data.
 * The verify check fails when `HUMAN_QUEUE.md` and this list disagree in any row, field, tier or
 * evidence anchor, and when Kim's warning rule is missing from the markdown. The release workflow
 * prints the open rows and never blocks on them.
 *
 * Every item carries a `tier`:
 *   - `hard` — proceeding would break something, or it is an external structural prerequisite no
 *     agent can perform (tokens, keys, GitHub settings and rulesets, tag immutability, Dependabot,
 *     private vulnerability reporting, release dispatch, release-branch promote, Android signing and
 *     search-engine secrets, owner-created repos). Bypassing it can fail a build or cause a lockout.
 *     A missing token, key or secret is also `hard` when an agent is waiting on it to finish work
 *     the owner already confirmed: the wait itself stops that confirmed task, so it is not `soft`.
 *   - `soft` — a decision, preference, device proof, human test, privacy sweep or deferred review.
 *     It matters, but work can continue around it and nothing breaks.
 *
 * The queue is open-only: every row here is unfinished work, and a finished row is deleted in the
 * run that finishes it instead of being kept as history. Sign-off records and their dates are gone;
 * the `HUM-*` ids that survive in a `note` are the old checklist's ids, kept so a reader can trace
 * a merged row to where it came from.
 *
 * Every item also carries `evidence`: a repository file plus the substring that makes the claim
 * true. The gate fails when the file is gone, when the anchor text moved, or when a `plan` this item
 * tracks no longer has an open `[TODO]`/`[WIP]` step. No date gates the queue: the reviewed-on value
 * below is a stamp a reader sees, never a deadline the gate enforces.
 *
 * There is no waiver list and no separate "agent queue" section: a `soft` row is explicitly
 * non-blocking, so nothing has to be waived for a release to ship. The release press is a `hard`
 * row, and the release workflow prints it without ever stopping the build.
 *
 * This module is deliberately dependency-free and DOM-free (`@domain` rule): the checkbox state is
 * a local convenience kept by the page in `window.localStorage`, never here, and never a record
 * write. Nothing in this file is required for a release; it exists so the owner can see and tick
 * their own work in one place.
 */

/** A file that must still say something, for the claim above it to still be true. */
interface HumanRegisterEvidence {
  /** Repository-relative path the gate reads. */
  readonly path: string;
  /** Text the file must still contain. */
  readonly contains: string;
}

/** How much a row can block. See the tier definition in the module header. */
export type HumanRegisterTier = 'hard' | 'soft';

/** One row the owner works through. */
export interface HumanRegisterItem {
  /** Stable slug, also the checkbox key stored on the device. */
  readonly id: string;
  /** Short name, shown as the checkbox label. */
  readonly title: string;
  /** Why this matters, in plain English. */
  readonly summary: string;
  /** The one action that clears the row. */
  readonly action: string;
  /** What "finished" looks like. */
  readonly doneWhen: string;
  /** `hard` blocks or risks a lockout; `soft` never does. */
  readonly tier: HumanRegisterTier;
  /** Where a merged or absorbed row came from, when its history is worth one line. */
  readonly note?: string;
  /** Files and anchors that keep the row honest. At least one is required. */
  readonly evidence: readonly HumanRegisterEvidence[];
  /**
   * A handoff/plan this row tracks. The gate requires it to still exist and still contain an open
   * `[TODO]`/`[WIP]` step, so finishing that plan turns this page red until the row is updated.
   */
  readonly plan?: string;
}

/** A group of rows. */
export interface HumanRegisterSection {
  readonly id: string;
  readonly title: string;
  readonly intro: string;
  readonly items: readonly HumanRegisterItem[];
}

/**
 * Day the register was last reconciled with the repo, shown to the reader as a stamp. Nothing gates
 * on it — the evidence anchors, not a calendar, are what keep the page honest.
 */
export const HUMAN_REGISTER_REVIEWED_ON = '2026-12-23';

const ALL_REGISTER_ITEMS: readonly HumanRegisterItem[] = Object.freeze([
      {
        id: 'release-human-testing',
        title: 'Exercise the 47 module surfaces yourself',
        summary:
          'The chart marks 47 modules as automated-tested, and not one has been through human testing yet — the suites are the only evidence so far.',
        action:
          'Use each surface on real data far enough to import, export, save and print where that is its job. The list is in the Admin module chart, split 22 framework and 25 content.',
        doneWhen: 'You are willing to say each surface behaved correctly, with the date recorded.',
        tier: 'soft',
        evidence: [{ path: 'src/domain/milestones.ts', contains: 'automated-tested-modules' }],
      },
      {
        id: 'release-post-merge-smoke',
        title: 'Smoke the live site in a fresh window',
        summary:
          'A fresh incognito load of the live URL is the only proof that the deployed build starts cleanly with the version string and no console errors.',
        action:
          'Open the live URL in a fresh incognito window and confirm the version string and zero console errors. Absorbs HUM-1.',
        doneWhen: 'The page loads clean in a fresh window on the version you meant to ship.',
        tier: 'soft',
        evidence: [
          {
            path: 'prompts/preflight/uni/run/release-check-p2.md',
            contains: 'Post-merge smoke (human-assisted)',
          },
        ],
      },
      {
        id: 'release-offline-reload',
        title: 'Reload the deployed app in airplane mode',
        summary:
          'Offline reload is the promise the PWA makes; it needs one online load and then one reload with the network off. Absorbs HUM-2.',
        action:
          'Load the deployed app once online, switch the device to airplane mode, and reload.',
        doneWhen: 'The app opens from the cache with the network off.',
        tier: 'soft',
        evidence: [
          {
            path: 'prompts/preflight/uni/run/release-check-p2.md',
            contains: 'offline reload after airplane mode',
          },
        ],
      },
      {
        id: 'release-recovery-accepted',
        title: 'Accept the recovery route',
        summary:
          'Cutting a release with no way back is a decision, not a default. Read the unpublish and revert path before you press. Absorbs HUM-13.',
        action:
          'Read the unpublish/revert path, the next patch number and the signing-certificate check, then accept it or record why no way back is needed.',
        doneWhen: 'The acceptance, or the reason it does not apply, is written down.',
        tier: 'soft',
        evidence: [
          { path: 'prompts/preflight/uni/run/release-recovery.md', contains: 'ROLLBACK-READY' },
        ],
      },
      {
        id: 'release-final-go-no-go',
        title: 'Give the final go/no-go',
        summary:
          'Publishing the GitHub Release and moving the live site is a person’s decision at the end of the run. Absorbs HUM-6.',
        action: 'Say go or no-go on publishing the GitHub Release and updating the live site.',
        doneWhen: 'The decision is recorded before the dispatch.',
        tier: 'soft',
        evidence: [
          { path: 'prompts/preflight/uni/run/release-plan.md', contains: 'Final go/no-go' },
        ],
      },
      {
        id: 'release-dispatch',
        title: 'Press the release workflow',
        summary:
          'Publishing is the owner’s own dispatch: no agent tags or releases. The run creates the tag, so a tag pushed by hand would start the same release without your press.',
        action:
          'Actions → Release PWA & Android Bundle → Run workflow with the exact `release_version`, `publish_github_release` true and `mark_prerelease` true. The run prints the open owner rows and continues.',
        doneWhen: 'The run finishes and the GitHub Release and tag exist on the commit you meant to ship.',
        tier: 'hard',
        evidence: [{ path: '.github/workflows/release.yml', contains: 'allow_unacked' }],
      },
      {
        id: 'release-branch',
        title: 'Decide whether the live site moves',
        summary:
          'The live PWA is the GitHub Pages build of the `release` branch in `AskKim/Pedigree`, and that branch is deliberately kept behind. Nothing you land on the development branch is live until you promote it there and publish.',
        action:
          'When you want the site to serve this version, follow the promote-the-release-branch procedure. Never port individual fixes into the live branch.',
        doneWhen: 'The live URL serves the version you meant, or you have decided it should not yet.',
        tier: 'hard',
        evidence: [{ path: 'docs/HOW_TO_UPDATE_RELEASE_FROM_MAIN.md', contains: 'release' }],
      },
      {
        id: 'decision-soft-404-gate-direction',
        title: 'Decide whether the soft-404 gate change stands',
        summary:
          'The indexability check for the not-found page used to demand a client-side redirect to the app. It now forbids a redirect and demands the page say the address and the switched-off screen in words. The redirect was the defect — it sent a wrong address to the hub with no explanation — but a gate changed direction without your sign-off.',
        action:
          'Read `scripts/verify-indexability.ts`, then keep the new rule or ask for the old one back.',
        doneWhen: 'You have accepted the new rule, or the page redirects again and the check demands that.',
        tier: 'soft',
        evidence: [
          {
            path: 'scripts/verify-indexability.ts',
            contains: 'redirects automatically instead of explaining the address',
          },
        ],
        note: 'The plan row that recorded the change was deleted with its plan when all four rows landed; the check and git history are the record.',
      },
      {
        id: 'decision-back-button',
        title: 'Choose the Android back-button behavior',
        summary:
          'Android 13+ changed how the back gesture is delivered, and the current target SDK defaults the new flag on — which silently turns today’s back handling into a registered-handler-only path on newer phones.',
        action:
          'Set `enableOnBackInvokedCallback` explicitly and test back navigation on a real device, or migrate the WebView host to the registered-handler model.',
        doneWhen: 'The manifest states a deliberate value and a device test confirms back behaves as intended.',
        tier: 'soft',
        evidence: [{ path: 'android-wrapper/app/src/main/AndroidManifest.xml', contains: 'android:exported' }],
      },
      
      {
        id: 'decision-v4-start',
        title: 'Say whether V4 work starts',
        summary:
          'Every V4 plan is written as post-`0.1.0-alpha.3` work. Starting it is a release and licence call, not a scheduling detail an agent can pick.',
        action: 'Say when V4 starts, or leave the plans parked until you do.',
        doneWhen: 'The V4 plans say whether they are active, or the answer is recorded.',
        tier: 'soft',
        evidence: [
          {
            path: 'docs/app/admin/V4_ENGINE_SHAPE_SURVEY.md',
            contains: 'tag still gates any extraction work',
          },
        ],
      },
      {
        id: 'decision-v5-extras',
        title: 'Say whether you want the V5 extras',
        summary:
          'The Android splash theme and the optional biometric app lock were shelved for V5 because this audience is privacy-sensitive and may reject a biometric prompt.',
        action: 'Say yes to reopen them for V5, or leave them shelved.',
        doneWhen: 'The deferral note says which way you decided.',
        tier: 'soft',
        evidence: [{ path: 'ROADMAP.md', contains: 'biometric' }],
      },
      {
        id: 'decision-personal-branch',
        title: 'Decide whether to cut a personal test branch',
        summary:
          'A private copy for your own hands-on setup is planned but not created. It would inherit the workflows of the branch it is cut from.',
        action:
          'If you want it, cut it and exclude the publishing and Android-build workflows so a test copy cannot release anything.',
        doneWhen: 'The branch exists with the publishing workflows excluded, or you have decided against it.',
        tier: 'soft',
        evidence: [{ path: 'docs/agent/rules/LIVE_HOSTING_AND_TOPOLOGY.md', contains: 'Personal/test branch' }],
      },
      {
        id: 'decision-ios-home',
        title: 'Decide what an iPhone or iPad keeper is told',
        summary:
          'On Apple devices every browser runs Safari’s engine, so changing browser does not help: the only defences against the seven-day purge are Add to Home Screen and an export. The app has to say so, in words you choose.',
        action:
          'Decide the wording and the moment: the app steers an iPhone or iPad keeper to Add to Home Screen before they type real records, and asks them to push an export. Then say whether that reminder shows once or each time they open it in a browser tab.',
        doneWhen:
          'The iOS prompt names Add to Home Screen and asks for an export, and the wording is the one you chose.',
        tier: 'soft',
        evidence: [
          {
            path: 'docs/agent/rules/OLD_DEVICE_AND_BROWSER_FLOOR.md',
            contains: 'Decide what the app says on an iPhone or iPad',
          },
          { path: 'src/components/PwaInstallBanner.tsx', contains: 'Add to Home Screen' },
        ],
      },
      
      {
        id: 'decision-legacy-browser-session',
        title: 'Run one real old-browser session per release',
        summary:
          'The build targets engines as old as Safari 12 and Chrome 68, and no desktop preview here runs one. The free open-source services are already listed in the pre-release page, so this costs time rather than money.',
        action:
          'Before each release, open the dev preview in one real old browser: Browserling for a quick desktop engine, or the BrowserStack or TestingBot open-source programmes for an old phone. Confirm the app mounts with no white screen and that modals fall back to `vh` where `dvh` is missing.',
        doneWhen: 'One old-browser session is recorded against the release, with what it showed.',
        tier: 'soft',
        evidence: [
          {
            path: 'src/app/adminDocs/PRE_RELEASE_DEVICE_VERIFICATION.md',
            contains: 'BrowserStack Open Source Program',
          },
        ],
      },
      {
        id: 'decision-sweep-campaign-calls',
        title: 'Settle the four sweep campaign calls',
        summary:
          'Conflict-supersede wording, the CSV locale for a lone dot triplet, weight round-trip exactness, and what a permission-less write 403 means each change visible behavior for real records.',
        action:
          'Read the measured evidence and both directions in `docs/agent/rules/SWEEP_RULED_OUT_AND_PHASES.md` and pick a side for each.',
        doneWhen: 'Each of the four calls is recorded in place of its open question.',
        tier: 'soft',
        evidence: [{ path: 'docs/agent/rules/SWEEP_RULED_OUT_AND_PHASES.md', contains: 'Still open' }],
      },
      {
        id: 'decision-install-budget-room',
        title: 'Say what room a new feature gets in the install budget',
        summary:
          'Kim ruled on 2026-12-17 that Admin and Developer must stay reachable offline and after an update, so their six rescue chunks are now precached under measured raised ceilings (keeper 4,639 KiB / 133 entries, dev preview 4,935 KiB / 137 entries; the keeper precache ceiling was later raised to 4,643 KiB on 2026-12-22 for V4 B6, and to 4,655 KiB on 2026-12-22, then 4,661 KiB on 2026-12-25 for the engine 0.1.0-alpha.5 pin, then 4,664 KiB for batch 1). The wider question stays: the install budget had no slack and the import summary queued as W3 needs 2,947 B for its own chunk, so say what room a new feature gets.',
        action:
          'Say what the rule should be: a cut somewhere else before a feature lands, a lower ceiling that every feature must fit inside, or a stated size of room a feature may take. No agent can pick this, because each answer changes what the app promises offline.',
        doneWhen:
          'The rule is written down beside the budget note, and the next feature is measured against it instead of against a ceiling that is already full.',
        tier: 'hard',
        evidence: [
          { path: 'scripts/chunk-budget.json', contains: '"precacheKiB": 4686' },
          { path: 'docs/app/admin/IPHONE_UPDATE_PAGE_NOT_FOUND_2026-12-17.md', contains: 'Kim ruled on 2026-12-17' },
        ],
      },
      
      
      {
        id: 'decision-first-run-device-card',
        title: 'Say what a brand-new keeper reads first',
        summary:
          'On a desktop the first setup step expands a device card under the form: the tier, browser memory, CPU threads, a heap limit, vault caps and a browser line. On a phone the same card is one collapsed line. The facts are true and useful to us; as the first thing a keeper reads they are hardware words.',
        action:
          'Decide whether the card stays expanded on a desktop, starts collapsed at every width, or becomes one plain sentence plus a Details button.',
        doneWhen:
          'The first screen a new keeper sees says the same thing at both widths in the words they use.',
        tier: 'soft',
        note: 'Raised by the 2026-12-13 keeper walk, row 21.',
        evidence: [
          { path: 'packages/engine/src/engine/primitives/deviceCapabilityTiers.ts', contains: 'JS heap limit' },
        ],
      },
      {
        id: 'decision-blank-print-six-generations',
        title: 'Say whether a blank write-in sheet keeps six generations',
        summary:
          'A blank write-in pedigree prints on one page at 3, 4, 5 and 6 generations now. At six it prints at 49% portrait and 37% landscape, so the hand-written lines are very small. The modal names the depth and warns, but nothing stops a keeper choosing it.',
        action:
          'Look at a six-generation blank sheet on paper and say whether 6G stays a choice, becomes a choice behind the existing warning, or is dropped.',
        doneWhen:
          'The depths the blank modal offers match your answer, and the reason under the picker says the same thing.',
        tier: 'soft',
        note: 'Raised by the 2026-12-13 blank-print proof; bea’s wire entry of 21:47 that day says the same.',
        evidence: [
          { path: 'src/domain/pedigreeDepthRules.ts', contains: 'PEDIGREE_BLANK_WRITE_IN_GENERATIONS' },
          { path: 'src/components/pedigree/BlankTemplatePrintPreview.tsx', contains: 'generations' },
        ],
      },
      
      
      {
        id: 'decision-shows-gc-eligibility-and-copy',
        title: 'Settle what earns Grand Champion status and what the award words mean',
        summary:
          'Typing 3 in Show Legs Won with Shows: 0 and no judge gave “GC Eligible (3/3)” and “100% toward 3-leg GC”; the code checks effectiveLegs >= 3 and collects distinct judges without requiring them. Setting Grand Champion # to GC-20418 with 0 shows and 1 leg gave “Grand Champion #GC-20418 (1 leg)” while E-Legs counted 0 at 3 legs or more, and the GCH award toggle alone is treated as Grand Champion. The seven award codes (BOB, BOS, BIS, GCH, BOV, BOSV, RIS) are never expanded and the intro names only four.',
        action:
          'State the real GC rule (legs, distinct judges, ARBA GC number), whether Show Legs Won or Grand Champion # may create champion status without a show, and the award/certificate wording; then change the rule and copy together.',
        doneWhen: 'The rule is written down, the screens agree on who is GC Eligible, and every award code is named where a keeper reads it.',
        tier: 'soft',
        note: 'Raised by the 2026-12-15 Shows, awards and legs keeper walk.',
        evidence: [
          { path: 'src/domain/showResults.ts', contains: 'const isEligible = !isGrandChampion && effectiveLegs >= GC_LEG_TARGET;' },
          { path: 'docs/app/admin/KEEPER_WALK_SHOWS_AWARDS_AND_LEGS_2026-12-15.md', contains: 'decision-shows-gc-eligibility-and-copy' },
        ],
      },
      
      
      {
        id: 'decision-shows-identity-field-placement',
        title: 'Decide where the ARBA registration and Grand Champion numbers belong in the animal editor',
        summary:
          'The ARBA registration number is identity and survives hidden modules on the profile and in exports, but in the editor it sits inside a collapsed “More details (optional) — genetics, registry numbers and notes” section under the generic label “Registration #”, beside Grand Champion #.',
        action:
          'Say whether registration and Grand Champion numbers belong at the top of the animal editor as identity fields (with ARBA wording) or stay in the optional details section, and confirm the labels.',
        doneWhen: 'The editor placement and labels are agreed and the findings page records the choice.',
        tier: 'soft',
        note: 'Raised by the 2026-12-15 Shows, awards and legs keeper walk.',
        evidence: [
          { path: 'src/components/herd/AnimalProfileView.tsx', contains: 'Registration / GC' },
          { path: 'docs/app/admin/KEEPER_WALK_SHOWS_AWARDS_AND_LEGS_2026-12-15.md', contains: 'decision-shows-identity-field-placement' },
        ],
      },
      {
        id: 'decision-import-show-fields',
        title: 'Say whether two importer-only show fields can be removed',
        summary:
          'The animal schema, importer merge and backup restore carry `importShowName` and `importShowAward`: two pieces of chart text written before the importer made a ShowEvent. No screen shows them and no CSV, PDF or certificate export writes them. A restored backup keeps both values invisible to the keeper.',
        action:
          'Choose whether to remove both fields from the animal schema, importer merge and backup reader, or to show them on a keeper screen. If you choose removal, say whether restoring an old backup may drop the stored values silently.',
        doneWhen:
          'The schema, importer, backup reader and finding page agree on one answer for both fields.',
        tier: 'soft',
        note: 'Found by the 2026-12-15 animal-field audit; no stored data was deleted.',
        evidence: [
          { path: 'src/domain/models/herdRecords.ts', contains: 'importShowName' },
          { path: 'src/domain/workspaceBackupParsing.ts', contains: 'importShowName' },
        ],
      },
      
      
      
      {
        id: 'decision-legacy-checksumless-backups',
        title: 'Remedy for old checksum-less vault backups',
        summary: 'Checksum-less vault/cold files are refused at any stamp; a genuine pre-checksum backup is refused too.',
        action: 'Choose: keeper-confirmed legacy door, re-seal tool, or keep refusing.',
        doneWhen: 'A tested way back in, or a recorded decision there is none.',
        tier: 'soft',
        evidence: [{ path: 'src/domain/backupVault.ts', contains: 'missing its SHA-256 checksum' }],
      },
      {
        id: 'decision-row-cap-25000',
        title: 'What happens past 25,000 rows in one collection',
        summary: 'Over the cap refuses read-only naming collection, count, remedy; the herd still cannot open here.',
        action: 'Choose: raise cap after phone proof, paginate, or split-herd export.',
        doneWhen: 'A herd past the cap opens or splits without losing records.',
        tier: 'soft',
        evidence: [{ path: 'src/storage/sqliteSnapshotReaders.ts', contains: 'MAX_SNAPSHOT_TABLE_ROWS' }],
      },
      {
        id: 'decision-cloud-uploaded-op-cursor',
        title: 'Cloud uploaded-op list or cursor',
        summary: 'Uploaded op ids kept raised to 10,000; still forgets past that.',
        action: 'Choose: keep the list, or build a cursor/manifest.',
        doneWhen: 'No re-upload past 10,000 ops.',
        tier: 'soft',
        evidence: [{ path: 'src/domain/cloudAppFolderSync.ts', contains: 'MAX_PERSISTED_UPLOADED_OP_IDS = 10000' }],
      },
      {
        id: 'decision-unresolved-conflicts-over-cap',
        title: 'Unresolved conflicts past 200',
        summary: 'Unresolved conflicts are never evicted; past 200 only a diagnostic warning logs.',
        action: 'Choose: review prompt/badge, bulk-resolve, or leave silent.',
        doneWhen: 'A conflict burst is visible and clearable.',
        tier: 'soft',
        evidence: [{ path: 'src/storage/localSyncChannels.ts', contains: 'Unresolved conflicts are never evicted' }],
      },
      {
        id: 'decision-genetics-unknown-locus-wording',
        title: 'Wording when core coat loci are unrecorded',
        summary: 'Rows flag uncertain and note unrecorded core loci; the label still reads dominant-looking.',
        action: 'Choose: label suffix, Unknown variety row, or keep note-only.',
        doneWhen: 'Predicted variety wording matches how much is actually recorded.',
        tier: 'soft',
        evidence: [{ path: 'src/domain/genetics/pairingSimulation.ts', contains: 'Core loci not recorded on both parents' }],
      },
      {
        id: 'decision-coi-cycle-and-other-row-wording',
        title: 'COI cycle display and phenotype Other row wording',
        summary: 'Cycles show an em dash, not a precise COI; truncated lists carry an Other row.',
        action: 'Confirm or reword the cycle display and the Other row label.',
        doneWhen: 'Keeper-facing wording for both is settled.',
        tier: 'soft',
        evidence: [{ path: 'src/domain/genetics/pairingSimulation.ts', contains: 'Other (all remaining varieties)' }],
      },
      {
        id: 'decision-sync-tombstones-merge-semantics',
        title: 'Tombstones and merge semantics design',
        summary: 'Snapshot merge has no tombstones: an older snapshot resurrects deleted records; whole-record wins lose concurrent field edits; delete-vs-newer-edit is unsettled.',
        action: 'Choose tombstone retention, field-level snapshot merge, delete-vs-edit rule, and confirm smallest-spelling breed folding.',
        doneWhen: 'Deleted records stay deleted across snapshot merges and delete/edit collisions have a keeper-visible rule.',
        tier: 'soft',
        evidence: [{ path: 'src/domain/syncAndExports.ts', contains: 'compareMergeRecords' }],
      },
      {
        id: 'decision-sync-retention-unexported-cap',
        title: 'Sync log cap versus unexported work',
        summary: 'Retention never drops unexported local ops, even past the 20,000 cap; a never-syncing device grows the log unbounded.',
        action: 'Choose: warn at a threshold, force an export prompt, or keep growing silently.',
        doneWhen: 'A never-syncing device gets a visible path before storage pressure bites.',
        tier: 'soft',
        evidence: [{ path: 'src/domain/syncRetention.ts', contains: 'isProtected' }],
      },
      {
        id: 'decision-stale-shell-recheck-ttl',
        title: 'Stale-shell recheck in long-lived tabs',
        summary: 'A tab that proved its shell current never asks again; a later deploy surfaces only when a chunk fails.',
        action: 'Choose: recheck after a TTL, on tab refocus, both, or keep once-per-load. Recommendation: refocus plus a long TTL (hours), still silent in Manual Offline Mode — catches the barn tablet left open for days without polling.',
        doneWhen: 'Long-lived tabs learn of deploys before a screen fails, silent in Manual Offline Mode.',
        tier: 'soft',
        evidence: [{ path: 'src/utils/staleShell.ts', contains: 'detectStaleShell' }],
      },
      {
        id: 'decision-native-bridge-null-origin',
        title: 'Native bridge messages with no origin',
        summary: 'The native-message listener accepts a missing or opaque (null) origin; only a named foreign origin is refused. A sandboxed frame on the page could therefore speak as the shell. The legacy entry point already refuses opaque origins, so the two doors disagree.',
        action: 'Choose: refuse missing/null origins on the listener too, or keep accepting them for a shell that cannot name its origin. Recommendation: refuse, after proving each wrapper (Android, Apple, desktop) sends a real origin or uses the legacy door — fail closed like the legacy path.',
        doneWhen: 'Both native entry doors enforce the same origin rule and every wrapper still delivers its messages.',
        tier: 'soft',
        evidence: [{ path: 'src/native/pedigreeBridge.ts', contains: "origin !== 'null'" }],
      },
      {
        id: 'decision-sandbox-module-overrides-scope',
        title: 'Sandbox module overrides in the shipped app',
        summary: 'Browser-local module overrides are read at runtime in every build under one origin-wide storage key: a sibling deployment on the same origin shares them, and a stored override can unhide a module the build hid (its code may still be stubbed out).',
        action: 'Choose: scope the key per deployment and honour overrides only in dev/sandbox builds, keep them everywhere, or remove the runtime door. Recommendation: deployment-scoped key plus dev/sandbox-only honouring — the rescue/developer tools stay reachable in previews, never by stored state in a keeper build.',
        doneWhen: 'Overrides cannot cross deployments or unhide modules in a keeper build, and sandbox preview still works.',
        tier: 'soft',
        evidence: [{ path: 'src/app/moduleHiderIds.ts', contains: 'SANDBOX_MODULE_OVERRIDES_STORAGE_KEY' }],
      },
      {
        id: 'decision-bfcache-transfer-lease',
        title: 'Pagehide versus active transfer lease',
        summary: 'Engine pagehide bypasses the foreground transfer lease; bfcache can abort an active write.',
        action: 'Choose pagehide lease deferral; land in engine (pin bump reaches this app).',
        doneWhen: 'Entering and leaving bfcache never aborts an in-flight foreground write.',
        tier: 'soft',
        evidence: [{ path: 'src/storage/crashLogger.ts', contains: 'notifyPageHide' }],
      },
      {
        id: 'decision-engine-importer-guards-publish',
        title: 'Publish engine importer guards and bump the pin',
        summary: 'Engine importer guards (batch 7) and batch-12 guards landed on engine main as 0.1.0-alpha.6 (d53123e); this app still runs alpha.5, with app-side weight caps meanwhile. Alpha.6 is not yet published to npm.',
        action: 'Publish engine 0.1.0-alpha.6 to npm (alpha tag), then bump the A3-5 pin (delegated); confirm the 100x-over-10MB ZIP ratio threshold if it should change.',
        doneWhen: 'The app imports through the guarded engine and a ratio bomb is refused in the real import doors.',
        tier: 'soft',
        evidence: [{ path: 'src/domain/importers/sharedImportReaders.ts', contains: 'readImportLegs' }],
      },
      {
        id: 'decision-importer-duplicate-and-refusal-rules',
        title: 'Duplicate rows kept apart; kindling rows refused, not clamped',
        summary: 'Duplicate/same-name importer rows keep both animals with a warning; impossible kindling rows are refused by line, not clamped or guessed.',
        action: 'Confirm keep-both and refuse-by-line, or choose a merge/clamp rule for either door.',
        doneWhen: 'Keeper confirms the duplicate/refusal rules match how she fixes files.',
        tier: 'soft',
        evidence: [{ path: 'src/domain/importers/kindlingCsvImport.ts', contains: 'matches more than one animal' }],
      },
      {
        id: 'decision-species-migration-split-links',
        title: 'Species migration split-link rules',
        summary: 'A record naming an animal and a breeding now follows its animal; journal notes split-copy to both species; a partly-linked youth book stays whole in the source; feed allocations follow their target and count a cross-species batch. Split counts are shown before migrating.',
        action: 'Confirm the primary-animal rule and journal split-copy, or choose stay-put/copy rules per record type.',
        doneWhen: 'Keeper confirms where split-linked records should live after a partial species move.',
        tier: 'soft',
        evidence: [{ path: 'src/domain/speciesMigration.ts', contains: 'splitLinkedRecordsCount' }],
      },
      {
        id: 'decision-error-partial-save-and-background-kill',
        title: 'Partial-save wording, background-kill and pending-mark windows',
        summary: 'A save whose main record landed but whose finishing step failed now says partly saved and reloads; backgrounding no longer marks a clean exit, so an OS kill while hidden is reported (a second live tab may also be flagged); another tab fresh pending-action mark is left alone for 15 minutes.',
        action: 'Confirm the partly-saved wording and the 15-minute stale-mark window, or choose different wording/window.',
        doneWhen: 'Keeper confirms the failure wording and windows match how she uses two tabs.',
        tier: 'soft',
        evidence: [{ path: 'src/hooks/useWorkspaceStore.ts', contains: 'Partly saved' }],
      },
      {
        id: 'decision-engine-qr-guards-publish',
        title: 'Engine QR codec guards and pin bump',
        summary: 'App-side wrappers reject non-http QR bases, clamp QR geometry, cap deep-link pairs and strip control characters; the engine qrCodec guards landed in alpha.6 on engine main (d53123e), unpublished.',
        action: 'Publish engine 0.1.0-alpha.6, bump the A3-5 pin (delegated), then retire the app-side wrappers.',
        doneWhen: 'The engine codec enforces the guards and the app wrappers can retire.',
        tier: 'soft',
        evidence: [{ path: 'src/domain/qrCode.ts', contains: 'normalizeAppBaseUrl' }],
      },
      {
        id: 'decision-engine-external-url-http',
        title: 'External links: keep http, or https only?',
        summary: 'Engine sanitizeSafeExternalHttpUrl now parses with new URL(), refuses embedded credentials and backslash confusion, but still allows plain http:// links (batch 12, alpha.6).',
        action: 'Choose: keep http allowed for keeper-entered links, or refuse http and keep https only.',
        doneWhen: 'The engine URL rule matches the keeper ruling and tests pin it.',
        tier: 'soft',
        evidence: [{ path: 'src/domain/qrCode.ts', contains: 'normalizeAppBaseUrl' }],
      },
      {
        id: 'decision-engine-fnv-name',
        title: 'fnv1a64Hex is not FNV-1a-64: rename, or version a true hash?',
        summary: 'The engine checksum named fnv1a64Hex is a dual-32-bit hash; stored checksums depend on its exact output, so alpha.6 documents it honestly and pins vectors instead of silently changing it.',
        action: 'Choose: rename/deprecate with an alias, or introduce a true FNV-1a-64 under a new versioned name and migrate stored checksums.',
        doneWhen: 'No stored checksum changes meaning silently and the name tells the truth.',
        tier: 'soft',
        evidence: [{ path: 'src/domain/qrCode.ts', contains: 'normalizeAppBaseUrl' }],
      },
      {
        id: 'decision-engine-compiled-dist',
        title: 'Engine packaging: compiled dist, or documented alias source?',
        summary: 'Alpha.6 README quickstart documents the real contract (raw TypeScript, @engine/@features aliases into node_modules, host owns service worker and build target) and exports gained explicit index subpaths. A compiled dist with relative imports would remove the alias requirement but is a packaging project.',
        action: 'Choose: keep documented alias-source packaging, or schedule compiled dist + .d.ts as its own batch.',
        doneWhen: 'A stranger can install the engine by the documented route, whichever route is chosen.',
        tier: 'soft',
        evidence: [{ path: 'src/domain/qrCode.ts', contains: 'normalizeAppBaseUrl' }],
      },
      {
        id: 'decision-storage-recovery-copy-choice',
        title: 'Which saved copy wins when the main database cannot be read',
        summary: 'Recovery still prefers the JSON fallback mirror over rolling backups with no freshness comparison; start-over no longer auto-restores either copy, and a stale tab now refuses to save over a newer unreadable copy.',
        action: 'Choose: stamp the mirror and pick the newest copy, ask the keeper, or keep mirror-first.',
        doneWhen: 'Recovery picks a copy by a stated freshness rule the keeper can see.',
        tier: 'soft',
        evidence: [{ path: 'src/storage/webSqliteAdapter.ts', contains: 'skipRecoveryRestore' }],
      },
      {
        id: 'decision-backup-normalization-rules',
        title: 'Cold-key normalization and bounded backup sniffing',
        summary: 'Unsafe cold-store keys are normalized to safe file-name segments (colliding keys merge into one bundle, old bundle preserved pre-restore); archive fallback sniffing reads only a 256 KiB prefix, so a backup JSON whose record keys sit past it is not found by the fallback scan.',
        action: 'Confirm normalization/merge and the prefix bound, or choose refusal for unsafe keys and a larger scan.',
        doneWhen: 'Keeper confirms how crafted keys and oddly-shaped archives should be handled.',
        tier: 'soft',
        evidence: [{ path: 'src/domain/inputSanitization.ts', contains: 'sanitizeColdKey' }],
      },
      {
        id: 'decision-a11y-glove-density-and-type',
        title: 'Glove density, small type and print size after the 48px touch floor',
        summary: 'Touch floor is 48px with a herd glove gap; desktop density, 10-12px type, jargon, 6.5pt print ancestors and hidden cage cards are unchanged.',
        action: 'Choose whether desktop also goes 48px, whether nav/badge/body type rises a step, and whether cage cards stay shelved.',
        doneWhen: 'Keeper confirms the density/type/print trade-offs for cage-side use.',
        tier: 'soft',
        evidence: [{ path: 'src/index.css', contains: '@media (hover: none)' }],
      },
      {
        id: 'decision-draft-recovery-scope',
        title: 'Draft recovery scope and kindling-date default',
        summary: 'Editor, breeding and onboarding drafts persist on-device seven days (no photos; cleared on save/discard); kindling date still opens blank, not today.',
        action: 'Confirm seven-day on-device drafts and photo exclusion, and choose blank vs today for the kindling date.',
        doneWhen: 'Keeper confirms how long drafts live and what the kindling date opens as.',
        tier: 'soft',
        evidence: [{ path: 'src/domain/models/helpers.ts', contains: 'readFormDraft' }],
      },
      {
        id: 'decision-custom-theme-contrast',
        title: 'Custom colours warn on low contrast instead of blocking',
        summary: 'Presets pass the runtime contrast gate; Settings warns on hand-picked colours under 4.5:1. Alpha-1 soft borders/badge exemption and pale disabled actions remain.',
        action: 'Choose warn-only vs blocking custom colours, and whether the border/badge exemption still stands.',
        doneWhen: 'Keeper confirms how far the palette may drift from readable.',
        tier: 'soft',
        evidence: [{ path: 'src/domain/themePalette.ts', contains: 'lowContrastThemePairs' }],
      },
      {
        id: 'decision-binder-default-in-backup',
        title: 'Binder pages in the complete backup: on, off, or off past a herd size',
        summary: 'Batch 11: per-backup checkbox (on by default), thumbnail embeds, restore-cap warning; binder still built whole per species.',
        action: 'Choose: keep on-by-default, default off, or auto-uncheck past a stated animal count.',
        doneWhen: 'Keeper confirms the binder default for big herds.',
        tier: 'soft',
        evidence: [{ path: 'src/components/hub/HubBackupPanel.tsx', contains: 'backup-include-binders' }],
      },
      {
        id: 'decision-save-coalescing-durability',
        title: 'Coalescing queued saves and the fallback mirror',
        summary: 'Batch 11 cut per-save work, but each save still persists and mirrors before reporting; coalescing would widen the tab-kill loss window.',
        action: 'Choose: keep save-before-report durability, or coalesce with a stated loss window.',
        doneWhen: 'Keeper confirms the durability/speed trade for rapid saves.',
        tier: 'soft',
        evidence: [{ path: 'src/storage/webSqliteAdapter.ts', contains: 'mirrorSnapshotCache' }],
      },
      {
        id: 'decision-thumbnail-visibility-budget',
        title: 'Thumbnail budget by visible window vs primary-and-recent',
        summary: 'Batch 11 keeps primary then most-recent previews; true visibility ordering needs the herd screen to report on-screen rows.',
        action: 'Choose: keep primary-and-recent, or fund visible-window thumbnail priority.',
        doneWhen: 'Keeper confirms how previews are rationed on a big herd.',
        tier: 'soft',
        evidence: [{ path: 'src/storage/photoHydration.ts', contains: 'trimThumbnailsToBudget' }],
      },
      {
        id: 'decision-herd-search-copy',
        title: 'Settle the Herd search hint, field list and no-match sentence',
        summary:
          'The search box shows “Name, ID, breed…”, its accessible name is “Search Rabbit by name, Ear Tattoo, breed, variety, or cage”, and it also matches registration number, Grand Champion number and the internal record id. A search with no match says “No rabbit animals match this filter.”, and Clear Search clears the text only, so a pressed chip can keep the list empty after it.',
        action:
          'Decide the visible and accessible wording for the search, whether the extra matched fields are named, and whether the no-match sentence and clear control cover chips too.',
        doneWhen:
          'The hint, the accessible name and the matched fields agree, and the no-match state offers a clear path for every active filter.',
        tier: 'soft',
        note: 'Raised by the 2026-12-15 Herd screen keeper walk; the missing visible label is already in the 2026-12-15 keyboard pass finding.',
        evidence: [
          { path: 'src/components/HerdScreen.tsx', contains: 'Search ${speciesProfile.name} by name' },
          { path: 'docs/app/admin/KEEPER_WALK_HERD_2026-12-15.md', contains: 'decision-herd-search-copy' },
        ],
      },
      
      {
        id: 'decision-reports-catalogue-hidden-modules',
        title: 'Decide whether Reports filters the catalogue by hidden modules',
        summary:
          'On the Reports catalogue at 390 and 1280, with `economics`, `crm`, `youth-4h-books`, `youth-ffa-books` and `calendar` hidden, the catalogue still counts and lists Economics & P&L, Meat & Pelt Yield, 4-H / FFA Youth Project Books, Buyer Waitlist, Reservations and the Calendar entries. The hidden youth report opens and says only “No rabbit records matched this report.”, and the Male Report card still says it includes show summaries while show columns are hidden.',
        action:
          'Decide whether Reports filters the 28-report catalogue by module switches or keeps it whole, and reword report descriptions that name hidden data such as the Male Report show summaries.',
        doneWhen:
          'The Reports catalogue and its descriptions agree with the module switches, and the findings page records the policy.',
        tier: 'soft',
        note: 'Raised by the 2026-12-15 Reports and Economics keeper walk.',
        evidence: [
          { path: 'src/domain/reportCatalog.ts', contains: 'buildReportCatalogForSpecies' },
          {
            path: 'docs/app/admin/KEEPER_WALK_REPORTS_ECONOMICS_2026-12-15.md',
            contains: 'Reports catalogue hidden-module policy',
          },
        ],
      },
      {
        id: 'decision-reports-ledger-project-book-field',
        title: 'Decide whether the ledger modal still offers a hidden 4-H / FFA project-book field',
        summary:
          'On Economics → Add Expense / Income at 390, with both youth modules off the ledger entry modal still shows “Link 4-H / FFA Project Book (optional)” with only None in the select. It also lists every saved project book without filtering by `youth-4h-books` or `youth-ffa-books`, so a book from a hidden organization would still be offered.',
        action:
          'Decide whether the modal hides the project-book field when both youth modules are off, and whether its options are filtered by the active youth organization.',
        doneWhen:
          'The ledger entry modal shows only the active youth organizations’ books, or hides the field when neither youth module is on.',
        tier: 'soft',
        note: 'Raised by the 2026-12-15 Reports and Economics keeper walk.',
        evidence: [
          {
            path: 'src/components/economics/EconomicsModals.tsx',
            contains: 'Link 4-H / FFA Project Book (optional)',
          },
          {
            path: 'docs/app/admin/KEEPER_WALK_REPORTS_ECONOMICS_2026-12-15.md',
            contains: 'Ledger modal project-book field',
          },
        ],
      },
      {
        id: 'decision-reports-mileage-export-error-presentation',
        title: 'Decide how a failed Mileage tax export tells the keeper',
        summary:
          'On Economics → Mileage & Tax Log at 390, a failed Export Tax CSV raises the global “Background Task Did Not Finish / Error: … — Open Diagnostics” alert instead of an inline action notice like the ledger and processing exports. `MileageTaxPanel.tsx` does not wrap `downloadMileageTaxCsv` in a local error handler.',
        action:
          'Decide whether the failed export uses the screen’s inline action notice or the diagnostics alert is the documented behavior, and choose the failure copy.',
        doneWhen:
          'A failed Mileage CSV export either shows an inline action notice in wording you chose or the findings page records that the diagnostics alert is accepted.',
        tier: 'soft',
        note: 'Raised by the 2026-12-15 Reports and Economics keeper walk.',
        evidence: [
          {
            path: 'src/components/MileageTaxPanel.tsx',
            contains: 'downloadMileageTaxCsv = async () =>',
          },
          {
            path: 'docs/app/admin/KEEPER_WALK_REPORTS_ECONOMICS_2026-12-15.md',
            contains: 'Mileage export error presentation',
          },
        ],
      },
      {
        id: 'decision-reports-processed-harvest-scheduled-date',
        title: 'Decide how a processed harvest shows its Scheduled date',
        summary:
          'On Economics → Meat & Pelt Yields at 390 and 1280, the Holiday fryer batch saved as Processed with Harvested Dec 12, 2026 also shows Scheduled: Dec 15, 2026 because the scheduled date defaults to today. The harvest data is stored, but the extra line reads like a future appointment.',
        action:
          'Decide whether a processed harvest hides the Scheduled line or the scheduled date default is required or blanked.',
        doneWhen:
          'A processed harvest row no longer shows a later Scheduled date, or the findings page records the chosen data rule.',
        tier: 'soft',
        note: 'Raised by the 2026-12-15 Reports and Economics keeper walk.',
        evidence: [
          {
            path: 'src/components/economics/ProcessingTab.tsx',
            contains: 'Scheduled: {formatReadableDate(log.scheduledDateIso)}',
          },
          {
            path: 'docs/app/admin/KEEPER_WALK_REPORTS_ECONOMICS_2026-12-15.md',
            contains: 'Processed-harvest scheduled date',
          },
        ],
      },
      {
        id: 'decision-reports-hub-card-hidden-module-naming',
        title: 'Decide whether the Rabbit hub card names 4-H while the youth modules are hidden',
        summary:
          'On the Rabbit hub at 390 and 1280, the Economics card still reads “Economics & 4-H Ledger” and counts “0 4-H” while the youth modules are hidden (observed as “Economics & 4-H Ledger · 4 ledger · 1 yield · 0 4-H”).',
        action:
          'Decide whether the hub card’s 4-H word and count are gated on `youth-4h-books` and `youth-ffa-books`.',
        doneWhen: 'The Rabbit hub card names or counts 4-H only when a youth module is on.',
        tier: 'soft',
        note: 'Raised by the 2026-12-15 Reports and Economics keeper walk.',
        evidence: [
          {
            path: 'src/components/speciesDashboard/SpeciesPulseStrip.tsx',
            contains: 'Economics &amp; 4-H Ledger',
          },
          {
            path: 'docs/app/admin/KEEPER_WALK_REPORTS_ECONOMICS_2026-12-15.md',
            contains: 'Hub card hidden-module naming',
          },
        ],
      },
      {
        id: 'decision-reports-empty-copy',
        title: 'Decide the empty sentence Reports shows for each report',
        summary:
          'On Reports → Roster with no animals at 390 and 1280, and on a hidden-module Youth report, the screen says “No rabbit records matched this report.” even when the empty cause is no animals, no data of that report type, or a module that is not enabled.',
        action:
          'Decide whether each report gets its own empty copy or module-aware empty copy instead of the generic sentence.',
        doneWhen:
          'Empty Reports say why they are empty in wording you chose, or the findings page records that the generic sentence is accepted.',
        tier: 'soft',
        note: 'Raised by the 2026-12-15 Reports and Economics keeper walk.',
        evidence: [
          { path: 'src/domain/reportGenerators.ts', contains: 'built.emptyMessage ||' },
          {
            path: 'docs/app/admin/KEEPER_WALK_REPORTS_ECONOMICS_2026-12-15.md',
            contains: 'Empty Reports wording',
          },
        ],
      },
      {
        id: 'decision-reports-projects-tab-youth-wording',
        title: 'Decide the ProjectsTab words when only one youth organization is on',
        summary:
          'On Economics → Projects, with only one youth organization on, ProjectsTab names both organizations in its empty heading (“No 4-H or FFA Project Record Books Yet”) and its button (“New 4-H / FFA Book”).',
        action:
          'Decide whether the empty heading and the button name only the active youth organization.',
        doneWhen:
          'The ProjectsTab heading and button name only the youth organization whose switch is on.',
        tier: 'soft',
        note: 'Raised by the 2026-12-15 Reports and Economics keeper walk.',
        evidence: [
          {
            path: 'src/components/economics/ProjectsTab.tsx',
            contains: 'No {youthBooksLabel} Project Record Books Yet',
          },
          {
            path: 'docs/app/admin/KEEPER_WALK_REPORTS_ECONOMICS_2026-12-15.md',
            contains: 'ProjectsTab one-organisation wording',
          },
        ],
      },
      {
        id: 'decision-qr-module-scope',
        title: 'Settle three QR module scope questions when the QR module is next worked on',
        summary:
          'The share card prints a QR that decodes to a local address and carries no pedigree data, so it opens nothing on a buyer’s phone: onboarding, a five-second not-found banner, or a browser error. The card words now say this honestly (landed 7c470ae21). The QR module is not in the V3 tag, so nothing here blocks the tag or needs a decision today.',
        action:
          'Answer three questions when the QR module is next worked on: (a) should the share card print a QR at all; (b) should PEDIGREE_QR_GENERATIONS = 3 apply to the share card or be retired; (c) should the pedigree QR be reachable in the keeper build.',
        doneWhen:
          'The three scope questions have recorded answers and the share card and keeper reach follow them.',
        tier: 'soft',
        note: 'OPEN — no decision needed today; waits on Kim, not urgent.',
        evidence: [
          {
            path: 'docs/app/admin/QR_HANDOFF_2026-12-16.md',
            contains: 'OPEN — no decision needed today',
          },
          {
            path: 'src/domain/shareablePedigreeCard.ts',
            contains: 'The QR code is a link into the app on the device that made this card.',
          },
        ],
      },
      {
        id: 'decision-backup-branches-and-screenshot-rule',
        title: 'Clean up old branches and staging folders',
        summary:
          'Three cleanup calls wait on you: two A3-5 backup branches (`backup/nightly-upkeep-state` and `backup/screenshots-before-cleanup-2026-12-16`), the old Dependabot branch `dependabot/npm_and_yarn/dev-dependencies-9c83fea29e`, and five stale folders on the public `AskKim/staging` shelf (`staging/after-tag-tidy-2026-12-15`, `cold-start-page-2026-12-15`, `jogger-lines-2026-12-15`, `windows-workorder-rebuild-2026-12-15` and `resume-briefs-2026-12-16`). Your 2026-12-16 screenshot cleanup rule: keep only images a current page or the app uses; findings do not count; unused images go after about 24 hours; `export/`, `import/`, `upload/` and `old/` stay untouched.',
        action:
          'Say keep or delete for the two backup branches and the Dependabot branch, and say whether to delete the five old staging folders from `AskKim/staging` or archive them in `AskKim/buffy`. No agent deletes or moves any of them until you choose.',
        doneWhen:
          'Each branch and staging folder is kept, deleted or moved as you chose.',
        tier: 'soft',
        note: 'Absorbs `decision-misc-staging-folders` and `decision-dependabot-dev-dependencies-branch` (2026-12-21 H2 merge); raised by the 2026-12-17 register reconciliation, docs-move inventory and 2026-12-19 branch triage.',
        evidence: [
          {
            path: 'docs/agent/rules/NIGHTLY_UPKEEP.md',
            contains: '`backup/nightly-upkeep-state`',
          },
          {
            path: 'docs/app/admin/screenshot-cleanup-2026-12-16.md',
            contains: '`backup/screenshots-before-cleanup-2026-12-16`',
          },
          {
            path: 'scripts/nightly-upkeep.ts',
            contains: 'Protected paths are never touched: `export/`, `import/`, `upload/`, `old/`',
          },
          {
            path: 'docs/app/admin/DOCS_MOVE_INVENTORY_2026-12-17.md',
            contains: 'all UNCLEAR: staging shelf rule does not cover it',
          },
          {
            path: 'docs/agent/team/wire/chats.md',
            contains: 'Owner decides the old Dependabot dev-dependencies branch',
          },
        ],
      },
      {
        id: 'decision-offline-outbox-drain-or-stop',
        title: 'Decide what the keeper build does with the offline outbox',
        summary:
          'In the keeper build the outbox is a local change log, not an automatic send queue: p2p-sync and cloud-sync are hidden and the Sync panel is stubbed out, so no drain transport is reachable and Cloud App-Folder Sync stays disabled by default. Queued offline operations stay in IndexedDB pedigree_sync_v1.sync_outbox after the network returns and the switch is turned off.',
        action:
          'Kim’s leaning: the keeper should get settings rather than a hard stop, possibly more than one: one to turn the outbox on or off, and one to see and clear it, each with good description text in keeper words. Default to pruning entries after 30 days, which the keeper can change, because of memory, with a line that older devices have less room. Give two gentle timed notices when offline a long while, and a third by situation if storage pressure or failed saves appear; all are easy to dismiss and never block, and the third offers fixes and encourages a real backup. The warning must say it is not data loss yet. A purge keeps the phone’s data, but the keeper needs a fresh cloud backup next time. The phone must track how likely stale data is to overwrite current data. This area needs aggressive testing from many angles. The defects QUEUE-STALE-1, QUEUE-STALE-2 and QUEUE-UI-3 are recorded and no code changed.',
        doneWhen:
          'The leaning is recorded and built: the keeper has outbox settings, the gentle notices, the honest warnings and fresh-backup reminder, stale-data overwrite tracking, and aggressive testing, or the answer says otherwise.',
        tier: 'hard',
        note: 'Kim’s leaning is on the ideas page ideas/keeper-outbox-design-2026-12-17.md in the AskKim/buffy repo (commit b93e9f718).',
        evidence: [
          {
            path: 'docs/app/admin/NETWORK_BACK_AFTER_QUEUE_CLOUD_WALK_2026-12-17.md',
            contains: 'all 16 outbox operations queued by 8 offline items stayed in IndexedDB',
          },
          {
            path: 'docs/app/admin/NETWORK_BACK_AFTER_QUEUE_CLOUD_WALK_2026-12-17.md',
            contains: 'QUEUE-UI-3',
          },
        ],
      },
      {
        id: 'decision-pedigree-branch-listing-workflow',
        title: 'Say yes or no to a read-only Pedigree branch listing workflow',
        summary:
          'Of the workflow offload candidates of 2026-12-17, seven report-only jobs landed. Candidate 8, a branch listing for AskKim/Pedigree, was left for you because the home repo is live and any deletion there is your call. A listing would be read-only and would delete nothing.',
        action:
          'Say yes to a report-only workflow that only lists AskKim/Pedigree branches, or no to keep every workflow off the home repo.',
        doneWhen: 'You said yes or no, and if yes the listing workflow is on main.',
        tier: 'soft',
        note: 'Moved from Bo\'s task list 2026-12-21; candidate 8 of the 2026-12-17 workflow offload.',
        evidence: [
          {
            path: 'docs/agent/team/wire/bo.md',
            contains: 'Moved two owner calls from Bo\'s task list into the human queue',
          },
        ],
      },
      {
        id: 'decision-offline-switch-stops-updates',
        title: 'Decide whether Manual App Offline Mode stops app updates or amends its promise',
        summary:
          'With the switch on and build B deployed, a reload at `/settings/` updated the app from build A to build B and auto-reloaded it, and a stale-shell 404 on Developer forced a `?fresh=` reload from build B to build C, with the switch still on. With the switch off the app updated exactly once. The switch still holds the focus check and the manual update button.',
        action:
          'Say whether the switch should stop the app updating and reloading on a new build (gate the service worker and reload paths), or whether its on-screen promise should say that an update can still arrive. The two defect ids OFFLINE-BUILD-UPDATE-ON-1 and OFFLINE-STALE-FRESH-RELOAD-ON-1 are recorded and no code changed.',
        doneWhen:
          'The answer is recorded, and either the switch gates updates and reloads or the on-screen promise says that an update can still arrive.',
        tier: 'hard',
        evidence: [
          {
            path: 'docs/app/admin/OFFLINE_SWITCH_BUILD_UPDATE_2026-12-17.md',
            contains: 'the done condition is NOT met on the reload path',
          },
          {
            path: 'docs/app/admin/OFFLINE_SWITCH_BUILD_UPDATE_2026-12-17.md',
            contains: 'OFFLINE-STALE-FRESH-RELOAD-ON-1',
          },
        ],
      },
      {
        id: 'account-android-signing',
        title: 'Add the four Android signing secrets',
        summary:
          'Without them the release build signs with the debug key: fine to install, not something a store would accept.',
        action:
          'In AskKim/Pedigree, open Settings → Secrets and variables → Actions and add four repository secrets: `ANDROID_KEYSTORE_BASE64` (the whole keystore file, base64-encoded), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` and `ANDROID_KEY_PASSWORD`. `ANDROID_KEYSTORE_PATH` is not a secret: the workflow decodes the file and sets that itself.',
        doneWhen: 'The Android job’s warning about the debug-key fallback disappears.',
        tier: 'hard',
        evidence: [{ path: '.github/workflows/build-android-apk.yml', contains: 'ANDROID_KEYSTORE_BASE64' }],
      },
      {
        id: 'account-verification-strings',
        title: 'Verify the site in Google Search Console and Bing Webmaster Tools',
        summary:
          'The crawl audit scores verification and monitoring at 2 out of 10 for both search engines. The indexability gate injects the Google and Bing verification tags, writes the Bing auth file and the IndexNow key file, all from repository secrets at build time, so no value ever lives in the tree. Absorbs HUM-11.',
        action:
          'Add `GOOGLE_SITE_VERIFICATION`, `BING_SITE_VERIFICATION` and `INDEXNOW_KEY` under repository Settings → Secrets and variables → Actions. Then verify the live property in Google Search Console and Bing Webmaster Tools with DNS or the build-emitted meta tags, submit the 12-URL sitemap, and read both back as verified. Run the Release workflow or Deploy to GitHub Pages so the build receives the secrets. Never commit the values or paste them into a chat.',
        doneWhen:
          'A build with the secrets present carries both meta tags and the Bing auth file, both search tools show the property verified and the sitemap accepted, and `npm run verify:indexability` stays green.',
        tier: 'hard',
        note: 'Absorbs `account-search-console` and `account-bing` (2026-12-21 H2 merge); `account-search-console` absorbed HUM-11.',
        evidence: [{ path: 'scripts/verify-indexability.ts', contains: 'GOOGLE_SITE_VERIFICATION' }],
      },
      {
        id: 'account-oauth-two-device-proofs',
        title: 'Prove the two cloud folder-sync transports',
        summary:
          'Google Drive AppFolder and OneDrive AppRoot are built and unit-tested, but no real account has pushed a delta from one device and read it back on another. The old `handoff-oauth` plan held these two rows and is retired into this one.',
        action:
          'Connect a Google account on two devices, push a delta on device A, read and restore it on device B, then repeat for OneDrive, including an offline or quota failure that must leave local records intact.',
        doneWhen:
          'Each transport syncs end to end on two real devices, and a failed cloud write leaves local records untouched.',
        tier: 'hard',
        note: 'Absorbs both `handoff-oauth` rows; the plan file is deleted because it held owner-only work.',
        evidence: [{ path: 'src/storage/cloudAppFolderSync.ts', contains: 'AppFolder' }],
      },
      {
        id: 'account-sign-in-redirect-uris',
        title: 'Register every sign-in redirect URI in the Google OAuth client, in one sitting',
        summary:
          'Google only accepts a redirect URI that is registered on the client. Two exact URIs are needed and neither is registered yet: `http://127.0.0.1:45871/oauth/callback` for the Windows shell and `org.askkim.wrapper.oauth:/oauth2redirect` for the Android wrapper. Both app-side handlers have landed.',
        action:
          'In the Google Cloud console, open the OAuth client the app already uses. Add both exact redirect URIs: `http://127.0.0.1:45871/oauth/callback` and `org.askkim.wrapper.oauth:/oauth2redirect`. Do not create a second client and do not paste a client secret anywhere.',
        doneWhen:
          'A sign-in started from the Windows shell and a sign-in started from the Android app both return to the app, and the calendar or cloud folder connects on each.',
        tier: 'hard',
        note: 'Both app-side handlers have landed: `desktop-wrapper/src-tauri/src/oauth_loopback.rs` and `ExternalNavigationBridge.onOAuthRedirectIntent` in `android-wrapper/`, with keeper sentences and tests. Only the Google console registration and the two-device proof remain.',
        evidence: [
          {
            path: 'desktop-wrapper/README.md',
            contains: 'http://127.0.0.1:45871/oauth/callback',
          },
          {
            path: 'android-wrapper/README.md',
            contains: 'org.askkim.wrapper.oauth:/oauth2redirect',
          },
          { path: 'packages/engine/src/features/google-calendar/googleCalendarTransport.ts', contains: 'redirect_uri' },
          {
            path: 'src/domain/__tests__/windowsShellSignInLoopback.test.ts',
            contains: 'http://127.0.0.1:45871/oauth/callback',
          },
          {
            path: 'src/storage/__tests__/cloudAppFolderSync.test.ts',
            contains: 'org.askkim.wrapper.oauth:/oauth2redirect',
          },
        ],
      },
      {
        id: 'account-calendar-oauth-client-id',
        title: 'Set the calendar OAuth client ID variable',
        summary:
          'Google Calendar sign-in reads the client ID from the build variable; an empty value leaves the manual field.',
        action:
          'In AskKim/A3-5 and AskKim/Pedigree, add the Actions repository variable `VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID` with the web OAuth client ID from the Google Cloud console.',
        doneWhen:
          'Both Pages builds carry the client ID, and Settings → Calendar Integration & Task Alarms connects without typing it.',
        tier: 'soft',
        evidence: [
          { path: '.github/workflows/deploy-pages.yml', contains: 'vars.VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID' },
        ],
      },
      {
        id: 'settings-about-and-branches',
        title: 'Tidy the home repository’s public face',
        summary:
          'The About box and stale staging branches of the permanent home repo, AskKim/Pedigree, are visible to anyone who finds the project and live in no commit. Branch protection is settled policy and is not part of this row. Absorbs HUM-4.',
        action:
          'On AskKim/Pedigree, set the description, website and topic tags, and delete stale `staging/*` or `experiment/*` branches. Do not harden a rotating dev repo; the decision ledger holds that rule.',
        doneWhen: 'The About box of the home repo points at the live site and no stale staging branch remains there.',
        tier: 'soft',
        note: 'Narrowed to AskKim/Pedigree by 2026-12-09-rotating-dev-repos-no-hardened-protections.',
        evidence: [{ path: 'prompts/preflight/uni/human-review-needed.md', contains: 'Branch Protections' }],
      },
      {
        id: 'settings-licence-notices',
        title: 'Sign off the licence and third-party notices',
        summary:
          'The licence is a legal statement, and AGPL also promises network users the source. A person has to confirm both, not a script. Absorbs HUM-5.',
        action:
          'Confirm AGPL-3.0 in the licence file, check every notice entry is compatible and attributed, and confirm the app links to the public source. Submit the sitemap when it changed.',
        doneWhen: 'You are willing to stand behind the licence and the notices as published.',
        tier: 'soft',
        evidence: [{ path: 'prompts/preflight/uni/human-review-needed.md', contains: 'THIRD_PARTY_NOTICES' }],
      },
      {
        id: 'settings-privacy-sweep',
        title: 'Run the privacy sweep',
        summary:
          'Tracked files can leak real names, addresses, private emails or machine names without any test noticing.',
        action: 'Read the listed tracked files against the hygiene rules and correct anything personal.',
        doneWhen: 'No personal or private machine detail appears in tracked files.',
        tier: 'soft',
        evidence: [{ path: 'prompts/preflight/uni/run/engine-hygiene.md', contains: 'Track B' }],
      },
      {
        id: 'settings-rotate-leaked-key',
        title: 'Rotate the leaked Google API key in the home repository',
        summary:
          'Secret scanning has an open alert in AskKim/Pedigree for a Google API key committed in `firebase-applet-config.json` and copied into an export bundle. It is marked publicly leaked, and GitHub cannot tell whether the key was ever revoked. On 2026-12-10 the owner marked the Google Cloud project for deletion, so the credentials page is no longer reachable; the row now waits on that deletion and a 30-day recheck on 2027-01-09.',
        action:
          'On 2027-01-09, call the old key against Firebase Auth and Gemini. If both answer `400 API_KEY_INVALID`, open Security → Secret scanning → the alert and resolve it as revoked, naming the date. If either still answers, delete the key in Google Cloud first.',
        doneWhen: 'Both endpoints refuse the old key and the alert reads resolved, with the resolution comment naming the date.',
        tier: 'hard',
        note:
          'Deferred on 2026-12-10: the Google Cloud project is marked for deletion and the owner cannot open its credentials page. Recheck 2027-01-09; the alert stays open until then.',
        evidence: [{ path: 'docs/THREAT_MODEL.md', contains: 'deferred to a 30-day recheck' }],
      },
      {
        id: 'settings-pedigree-advisories',
        title: 'Refresh the home repository’s three open dependency advisories',
        summary:
          'AskKim/Pedigree carries one CRITICAL and two MEDIUM Dependabot alerts: `cross-spawn` command injection on Windows and two `minimatch` advisories. The development copy is clean because its lockfile resolved past them, but the repository that ships next is not.',
        action:
          'In AskKim/Pedigree, update `cross-spawn` to 7.1.0 or later and `minimatch` to 11.0.8 or later, re-run `npm audit --audit-level=high`, and confirm the three Dependabot alerts read fixed.',
        doneWhen: 'All three alerts read fixed in AskKim/Pedigree and its `npm audit --audit-level=high` is clean.',
        tier: 'soft',
        evidence: [{ path: 'docs/THREAT_MODEL.md', contains: 'Pedigree **3 open**' }],
      },
      {
        id: 'device-real-device-smoke',
        title: 'Real-device smoke, offline reload and print',
        summary:
          'Touch sizing, airplane-mode reload and PDF pagination are exactly the things a desktop preview cannot catch. Absorbs HUM-3 and the PREFLIGHT-WARTS-2026-12-25 R9 device checks; only a real phone can answer them.',
        action:
          'Install on a phone, use the main screens in airplane mode after one online load, export and re-import a backup, then print a pedigree to PDF. Record each R9 device check result in the human queue row.',
        doneWhen: 'Offline load works, the backup round-trips cleanly, the PDF is readable with nothing cut off, the buttons are comfortable, and every R9 device check is recorded.',
        tier: 'soft',
        note: 'Absorbs HUM-3 and PREFLIGHT-WARTS-2026-12-25 R9; owner row per Bo’s 2026-12-25 decisions.',
        evidence: [{ path: 'prompts/preflight/uni/human-review-needed.md', contains: 'Airplane Mode' }],
      },
      {
        id: 'device-apk-upgrade',
        title: 'Install the newest APK on the Galaxy A16 over the previous version',
        summary:
          'An upgrade that conflicts or wipes local data is worse than a missing feature, and only an installed build can show it. Admin → Installer builds shows the newest successful Android APK on `main` and says plainly whether it is fresh or stale.',
        action:
          'On the Galaxy A16, open Admin → Installer builds, download the newest APK whose row says Fresh, install it over the old one, force-close it, reopen it, and check that local data persists and that external and mail links leave the app cleanly.',
        doneWhen: 'The install succeeds over the old version and every record is still there.',
        tier: 'soft',
        evidence: [
          { path: 'prompts/preflight/uni/human-review-needed.md', contains: 'Install And Smoke-Test' },
          {
            path: 'src/components/AdminInstallerBuildsPage.tsx',
            contains: 'The newest successful Android APK and Windows installer builds on',
          },
          {
            path: 'src/components/__tests__/adminInstallerBuildsPage.render.test.tsx',
            contains: 'shows both fresh builds with run commit, build date, artifacts, expiry and live links',
          },
        ],
      },
      {
        id: 'device-galaxy-site-data-clear',
        title: 'Clear site data on the Galaxy A16 and check what survives',
        summary:
          'A real Chrome-on-Android site-data clear has not been reproduced on the Galaxy A16. The release walk did not prove it, and the app promises recovery after the browser clears its storage: the prior-use marker outlives cleared site data and an exported backup should restore the herd.',
        action:
          'On the Galaxy A16 in Chrome, make a small test workspace and export a backup. In Chrome settings, clear site data for the app, reopen it, and record what the app shows. Check whether it names the cleared storage, whether any records or the marker remain, and whether importing the exported ZIP or JSON restores the records.',
        doneWhen:
          'The Galaxy A16 result is recorded: what the cleared app showed, what survived, and whether the exported backup restored the workspace.',
        tier: 'soft',
        note:
          'Raised by Casey’s task list in `AskKim/buffy` `agent/per-assistant/casey/tasks.md` via Kim. The 2026-12-15 and 2026-12-16 release walks say a real Chrome-on-Android Clear site data was not proved. Not in the files: no Galaxy A16 site-data result page is in this tree.',
        evidence: [
          {
            path: 'src/app/adminDocs/PRE_RELEASE_DEVICE_VERIFICATION.md',
            contains: 'Samsung Galaxy A16 with Chrome and Firefox for Android',
          },
          {
            path: 'src/app/adminDocs/PRE_RELEASE_DEVICE_VERIFICATION.md',
            contains: 'wipe site storage, reload offline and re-import the backup',
          },
          {
            path: 'src/components/WipedStorageRecoveryModal.tsx',
            contains: 'The prior-use marker outlives cleared site data',
          },
        ],
      },
      {
        id: 'device-windows-exe-run',
        title: 'Finish the real Windows checks on the Windows shell',
        summary:
          'Kim reported the real Windows 11 Phase 1 shell testing is done. The Phase 2 extras (start minimized, Jump List, `.json` file associations, drag-and-drop import, local backups, Open Backups/Logs Folder) are built on Linux and have only static and pure-std Rust checks; they still need one real Windows run.',
        action:
          'On Windows 11, install the NSIS `.exe` or open the portable zip built from current main. Check start minimized, both Jump List tasks, opening a `.json` file, drag-and-drop import, a scheduled and an on-exit backup, Open Backups/Logs Folder, and one A4 print preview. Then work through the real-Windows updater checklist in `desktop-wrapper/UPDATER_RELEASE.md` and record each result.',
        doneWhen:
          'Kim reports the Phase 2 Windows checks and the updater checklist passed, and the results are recorded in the state page.',
        tier: 'soft',
        note:
          'The Phase 2 state page is `docs/agent/state/windows-shell-phase2-2026-12-21.md`; the open checklists stay in `desktop-wrapper/README.md` and `desktop-wrapper/UPDATER_RELEASE.md`.',
        evidence: [
          {
            path: 'docs/agent/state/windows-shell-phase2-2026-12-21.md',
            contains: 'The owner reported the real Windows 11 Phase 1 testing is done',
          },
          {
            path: 'docs/agent/state/windows-shell-phase2-2026-12-21.md',
            contains: 'The real Windows checks for these extras still need a',
          },
          {
            path: 'desktop-wrapper/README.md',
            contains: 'still open and must be recorded on a real Windows machine',
          },
          {
            path: 'desktop-wrapper/UPDATER_RELEASE.md',
            contains: 'Kim has done real Windows runs of the shell, and more are coming',
          },
        ],
      },
      {
        id: 'device-breed-filter-phone-check',
        title: 'Check the No breed filter on your phone',
        summary:
          'HERD-NOBREED-FILTER-1 added a `No breed (N)` option with its Active count to the Herd breed filter, and the automated test passes. The phone test list lives outside this repo, so the real-device check still waits on Kim.',
        action:
          'On the phone, open the Herd screen, open the breed filter and confirm that `No breed (N)` shows the right count, picks only the animals with no breed, and closes cleanly.',
        doneWhen:
          'Kim says the No breed option shows the right count and lists only the no-breed animals on her phone.',
        tier: 'soft',
        note:
          'HERD-NOBREED-FILTER-1 landed on 2026-12-18; the phone test list is in `AskKim/buffy` `agent/PHONE_TEST_LIST.md` and is not in this repo.',
        evidence: [
          { path: 'src/components/HerdScreen.tsx', contains: 'No breed (${noBreedCount})' },
          {
            path: 'src/components/__tests__/herdRegistry.render.test.tsx',
            contains: 'HERD-NOBREED-FILTER-1: adds a No breed option',
          },
        ],
      },
      {
        id: 'proof-ios-iphone-15',
        title: 'Run the iPhone 15 checks on the dev site',
        summary:
          'Apple treats a website in a browser tab differently from a site on the Home Screen, and only a real iPhone shows which tier the memory guess lands on and whether records survive the week. No agent has an Apple device in hand.',
        action:
          'On the iPhone 15, in this order: (1) open `https://askkim.github.io/A3-5/` in Safari, read the device line on the capability card and report it — the memory part should be empty, because Apple does not report it; (2) add the site to the Home Screen, use it, leave it a week and then check the records are still there, which is the only honest test of Apple’s seven-day rule; (3) import the friend’s Herd Boss goat bundle and report what the import says it read, linked, parked and could not read.',
        doneWhen:
          'All three are reported: the device line, the records still present after a week on the Home Screen, and the import’s read, linked, parked and unreadable counts.',
        tier: 'soft',
        note:
          'Asked for on 2026-12-12 20:38, in your words: "add it to my tasks, I\'m not with it in hand tonight".',
        evidence: [
          {
            path: 'docs/agent/rules/OLD_DEVICE_AND_BROWSER_FLOOR.md',
            contains: 'added to the Home Screen is exempt',
          },
          {
            path: 'docs/agent/rules/IOS_STORAGE_ROUTING.md',
            contains: 'added to the Home Screen is exempt from the seven-day rule',
          },
        ],
      },
      {
        id: 'device-webkit-select-keyboard-recheck',
        title: 'Recheck WebKit selects and the on-screen keyboard on real devices',
        summary:
          'A desktop WebKit walk showed pale native selects with faint text, and `interactive-widget=resizes-content` gave a console warning and is ignored by Safari. The 2026-12-16 ruling left a real-device recheck for both, and Playwright WebKit is not a real Safari or iPhone result.',
        action:
          'On real Safari on macOS or the iPhone 15, check whether the native selects and their values in dark mode are readable. On the iPhone 15 and on Android Chrome, focus a field near the bottom of a long form and check that it stays visible when the on-screen keyboard opens. Record what you see; if something is wrong, bring the wording or fix to Bea.',
        doneWhen:
          'Both checks are recorded on real Safari or the iPhone 15 and on Android Chrome and iPhone Safari, with any new wording or fix handed to Bea.',
        tier: 'soft',
        note:
          'Raised by Casey’s task list in `AskKim/buffy` `agent/per-assistant/casey/tasks.md` via Kim. The 2026-12-16 finding is archived in `AskKim/buffy` `agent/archive/findings/WEBKIT_SELECT_AND_VIEWPORT_2026-12-16.md`; a 2026-12-18 state page placed it in a plan row. Not in the files: the finding page itself is outside this repo.',
        evidence: [
          {
            path: 'src/App.tsx',
            contains: 'Safari ignores `interactive-widget=resizes-content`',
          },
          {
            path: 'packages/engine/src/utils/useKeyboardInset.ts',
            contains: 'Safari ignores that meta: the layout viewport keeps its full height',
          },
        ],
      },
      {
        id: 'device-share-sheet',
        title: 'Prove the share-sheet hand-off',
        summary:
          'When another app sends a file to Pedigree, the installed app must catch it once, import it once, and not import it again after a reload.',
        action:
          'On a deployed build, send a file from another app, confirm it lands in the inbox and imports once, then reload and confirm it does not re-import.',
        doneWhen: 'One send produces exactly one import, and the service-worker update needs no second reload.',
        tier: 'soft',
        evidence: [{ path: 'src/sw.ts', contains: 'shareTargetInbox' }],
      },
      {
        id: 'device-calendar-final-check',
        title: 'Import your full 469-event calendar on your own device',
        summary:
          'The calendar-import work landed as CAL-BRED-DUE-1 at merge `7e4106c74`, but the full 469-event bunnies calendar was only checked on a 24-event excerpt. You still need to turn on “My calendar titles have no species code” in Settings and pick a fallback species (Rabbit was used), pick animals from your herd for rows with a `?` parent, and import the full calendar with a wider date window.',
        action:
          'Turn on “My calendar titles have no species code” in Settings and pick the fallback species. In the calendar import, pick herd animals for any row with a `?` parent, widen the date window, and import the full 469-event bunnies calendar.',
        doneWhen: 'You say the full calendar imported as expected, or report what went wrong.',
        tier: 'soft',
        note: 'CAL-BRED-DUE-1 landed at merge `7e4106c74`; the state page and findings page dated 2026-12-17 hold the proof and what waits.',
        evidence: [
          {
            path: 'docs/app/admin/calendar-import-bred-due-2026-12-17.md',
            contains: 'My calendar titles have no species code',
          },
          {
            path: 'docs/app/admin/CALENDAR_BRED_DUE_2026-12-17.md',
            contains: 'a Kim-side import of the full `.ics` is the final check',
          },
        ],
      },
      {
        id: 'decision-tasks-breeding-hidden',
        title: 'Decide what Tasks shows when the breeding module is hidden',
        summary:
          'With the breeding module hidden, Home → Week Ahead hides tasks linked to a breeding, but the Tasks screen still lists them. The row stays usable, so the two screens disagree about the same task.',
        action:
          'Choose whether Tasks keeps breeding-linked tasks, hides them as Week Ahead does, or marks each row Breeding is hidden.',
        doneWhen:
          'Tasks and Home agree on whether a breeding-linked task shows while breeding is hidden, in the way you chose.',
        tier: 'soft',
        note: 'Raised by the 2026-12-22 Tasks screen keeper walk (WALK-TASKS-1).',
        evidence: [
          { path: 'src/components/home/HomeWeekAheadAgenda.tsx', contains: '!task.linkedBreedingId' },
          {
            path: 'src/components/TasksScreen.tsx',
            contains: 'linkedBreedingId: editingTask.linkedBreedingId',
          },
        ],
      },
      {
        id: 'decision-tasks-desktop-control-size',
        title: 'Decide the control size on the Tasks screen with a mouse',
        summary:
          'The 44 px touch floor comes from the hover-none rule in src/index.css. With a mouse at 1280, the row tick, Edit and Delete controls are 32 × 32 px and the toolbar controls are 36 px high.',
        action:
          'Choose whether the desktop mouse size stays as is or rises to 44 px for touch laptops.',
        doneWhen:
          'The Tasks screen meets the control size you chose with a mouse, and the findings page records it.',
        tier: 'soft',
        note: 'Raised by the 2026-12-22 Tasks screen keeper walk (WALK-TASKS-1).',
        evidence: [
          { path: 'src/index.css', contains: '@media (hover: none)' },
          { path: 'src/components/TasksScreen.tsx', contains: 'min-h-11 min-w-11' },
        ],
      },
      {
        id: 'decision-tasks-open-filter-empty-copy',
        title: 'Decide the empty sentence when every task is done',
        summary:
          'The Open filter shows No tasks yet — press Add Task above to add one. even when tasks exist and are all ticked off under Done.',
        action:
          'Choose whether that sentence changes when the list is empty only because every task is done.',
        doneWhen:
          'The Open filter says why it is empty in wording you chose, or the findings page records that the sentence is accepted.',
        tier: 'soft',
        note: 'Raised by the 2026-12-22 Tasks screen keeper walk (WALK-TASKS-1).',
        evidence: [
          {
            path: 'src/components/TasksScreen.tsx',
            contains: "'No tasks yet — press Add Task above to add one.'",
          },
        ],
      },
      {
        id: 'decision-tasks-delete-notice',
        title: 'Decide whether deleting a task shows a notice',
        summary:
          'After Yes, delete the row disappears and the header count drops, but there is no Deleted … notice. The row and count change is the only result.',
        action:
          'Choose whether to add a Deleted … notice after Yes, delete or leave the result as it is.',
        doneWhen:
          'The delete result shows the notice you chose, or the findings page records that no notice is wanted.',
        tier: 'soft',
        note: 'Raised by the 2026-12-22 Tasks screen keeper walk (WALK-TASKS-1).',
        evidence: [
          { path: 'src/components/TasksScreen.tsx', contains: 'onDeleteTask(task.id);' },
        ],
      },
      {
        id: 'decision-animal-empty-parent-wording',
        title: 'Choose the wording for an empty parent line',
        summary:
          'The empty parent line says use Edit Details or Pedigree, but the record’s own edit button reads Edit.',
        action:
          'Choose the words the empty parent line uses so it names the button the keeper can press.',
        doneWhen: 'The empty parent line and the record button use wording you chose.',
        tier: 'soft',
        note: 'Raised by the 2026-12-22 animal page keeper walk (WALK-ANIMAL-1).',
        evidence: [
          {
            path: 'src/components/herd/AnimalProfileView.tsx',
            contains: 'One parent is missing — use Edit Details or Pedigree to add or link one.',
          },
        ],
      },
      {
        id: 'decision-breeding-litter-live-count',
        title: 'Decide what Born and live count mean on a litter',
        summary:
          'The litter outcome dialog treats Born as total born before stillbirths: Born 5, Stillborn 2 creates 3 kit records. The Breeding ledger and calendar then show 5 live / 2 stillborn while the same record holds 3 kits, and growth analytics reads liveCount as already live-born.',
        action:
          'Choose which number is live-born in a saved litter and which is total born, then align the dialog label, ledger, calendar, certificate and analytics to it.',
        doneWhen:
          'One litter with stillborn kits shows the same live count in the outcome dialog, ledger, calendar and analytics, and the findings page records it.',
        tier: 'soft',
        note: 'Raised by the 2026-12-22 Breeding screen keeper walk (WALK-BREEDING-1).',
        evidence: [
          {
            path: 'src/domain/litterKitCount.ts',
            contains: 'countValue(bornCount) - countValue(stillbornCount)',
          },
          {
            path: 'src/components/breeding/BreedingLedgerSection.tsx',
            contains: '${b.liveCount} live / ${b.stillbornCount} stillborn',
          },
          { path: 'src/domain/growthAnalytics.ts', contains: 'liveCount / totalBorn' },
        ],
      },
      {
        id: 'decision-breeding-second-open-pairing',
        title: 'Decide whether a doe already in an open pairing gets a warning',
        summary:
          'A second pairing for a doe that already has an open Bred pairing saves with no warning. Ivy × Firestorm (bred Dec 2, 2026) and Ivy × Regent (bred Dec 22, 2026) both saved as open Bred pairings with no warning.',
        action:
          'Choose whether a second open pairing for the same doe warns, blocks, or stays allowed as a back-to-back breeding.',
        doneWhen:
          'A second open pairing for the same doe behaves the way you chose, and the findings page records it.',
        tier: 'soft',
        note: 'Raised by the 2026-12-22 breeding and litter read-back walk (LITTER-1).',
        evidence: [
          {
            path: 'src/hooks/workspaceStore/logBreedingActionLazy.ts',
            contains: 'saveBreedingWithTasks',
          },
        ],
      },
      {
        id: 'decision-breeding-delete-litter-kits',
        title: 'Decide what happens to kit animal records when a litter is deleted',
        summary:
          'Deleting a pairing with a recorded litter removes the breeding record and its linked tasks, while the 3 kit animal records stay in the herd. The delete prompt says Its linked post-birth tasks are removed too and does not mention the 3 kit animal records, which stay in the herd.',
        action:
          'Choose whether deleting a litter keeps the kit animal records, removes them, or says in the prompt that they stay.',
        doneWhen:
          'Deleting a litter with kit records does what you chose and the prompt says it, or the findings page records that the prompt stays as it is.',
        tier: 'soft',
        note: 'Raised by the 2026-12-22 breeding and litter read-back walk (LITTER-1).',
        evidence: [
          {
            path: 'src/components/breeding/BreedingLedgerSection.tsx',
            contains: 'Its linked post-birth tasks are removed too.',
          },
          {
            path: 'src/hooks/workspaceStore/useBreeding.ts',
            contains: 'await deps.adapter.deleteBreeding(id);',
          },
        ],
      },
      {
        id: 'decision-animal-no-copy-banner',
        title: 'Choose where the no-backup banner sits on an animal page',
        summary:
          'The No copy saved off this device yet banner above an animal record pushes the animal name down to y 424 at 390 wide when no backup copy is saved.',
        action:
          'Choose where the banner sits or how much room it takes so the animal name stays in the first screen.',
        doneWhen:
          'The animal page places the banner as you chose at 390 wide, or the findings page records that it stays.',
        tier: 'soft',
        note: 'Raised by the 2026-12-22 animal page keeper walk (WALK-ANIMAL-1).',
        evidence: [
          { path: 'src/App.tsx', contains: '{store.backupStatus.headline}' },
          { path: 'src/domain/backupStatus.ts', contains: 'No copy saved off this device yet' },
        ],
      },
      {
        id: 'decision-animal-h1-heading',
        title: 'Choose the heading shape on an animal page',
        summary:
          'The page’s only h1 is the screen-reader-only route title Herd, while the animal’s name is an h2.',
        action:
          'Choose whether the animal name becomes the page h1 with Herd as a section heading, or the heading order stays as it is.',
        doneWhen:
          'The animal page heading order matches the shape you chose, and the findings page records it.',
        tier: 'soft',
        note: 'Raised by the 2026-12-22 animal page keeper walk (WALK-ANIMAL-1).',
        evidence: [
          { path: 'src/components/RouteHeading.tsx', contains: 'className="sr-only"' },
          {
            path: 'src/components/herd/AnimalProfileView.tsx',
            contains: 'detailHeadingRef',
          },
        ],
      },
      {
        id: 'decision-dashboard-kindlings-active-count',
        title: 'Decide what the Kindlings active count means',
        summary:
          'The Dashboard reads `Kindlings 2 active` while the Breeding ledger shows 3 records. The strip counts the Bred pairing and the already-kindled litter, and the ledger opens on All Statuses.',
        action:
          'Choose whether a kindled litter still counts as active, whether the label says how many are still due, or whether the Breeding screen opens filtered to active pairings.',
        doneWhen:
          'The Dashboard Kindlings count and the Breeding ledger agree in the way you chose.',
        tier: 'soft',
        note: 'Raised by the 2026-12-22 Dashboard hub keeper walk (WALK-DASHBOARD-1).',
        evidence: [
          {
            path: 'src/components/speciesDashboard/SpeciesPulseStrip.tsx',
            contains: '{activeGestations.length} active',
          },
        ],
      },
      {
        id: 'decision-dashboard-task-filter-remember',
        title: 'Decide whether the Dashboard remembers the Tasks Open / Done choice',
        summary:
          'The Dashboard Tasks card resets to Open (5) and scrolls back to the top after a door is opened and the keeper comes back. No record is lost.',
        action:
          'Choose whether the Dashboard remembers the Tasks Open / Done choice on return.',
        doneWhen:
          'The Dashboard keeps the Tasks choice on return, or the findings page records that it should reset.',
        tier: 'soft',
        note: 'Raised by the 2026-12-22 Dashboard hub keeper walk (WALK-DASHBOARD-1).',
        evidence: [
          {
            path: 'src/components/speciesDashboard/useSpeciesDashboardFormState.ts',
            contains: "useState<'open' | 'completed'>('open')",
          },
        ],
      },
      {
        id: 'decision-dashboard-pedigree-calendar-doors',
        title: 'Decide whether the Dashboard carries Pedigree or Calendar doors',
        summary:
          'The Dashboard has no Pedigree or Calendar card. Pedigree opens from the shared nav, and the Calendar module is hidden in the keeper build with no door.',
        action:
          'Choose whether the Dashboard hub adds a Pedigree door, a Calendar door when that module is on, or neither.',
        doneWhen: 'The Dashboard doors match your choice, and the findings page records it.',
        tier: 'soft',
        note: 'Raised by the 2026-12-22 Dashboard hub keeper walk (WALK-DASHBOARD-1).',
        evidence: [
          {
            path: 'docs/agent/state/MODULE_KEEP_OFF.md',
            contains: 'It also has no door in the app',
          },
        ],
      },
      {
        id: 'call-n1-all-species',
        title: 'Choose one name for All Species in the menu and shortcut list',
        summary:
          '`All Species` in the menu or `All Species Home` in the shortcut list — which word should both use?',
        action:
          'Reply with one word: `Menu` or `Shortcut` (or `Keep`). Then the affected screens follow your answer.',
        doneWhen: 'You have answered N1 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row N1; raised at one-thing-two-names-2026-12-23.md:32; touches src/components/PrimaryNav.tsx:18; src/components/settings-sync/BackupInstallShortcutsSection.tsx:55',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| N1 |' },
          { path: 'src/components/PrimaryNav.tsx', contains: 'All Species' },
        ],
      },
      {
        id: 'call-n2-herd',
        title: 'Choose one name for Herd in the menu and shortcut list',
        summary:
          '`Herd` in the menu or `Herd Registry` in the shortcut list — which word?',
        action:
          'Reply with one word: `Menu` or `Shortcut` (or `Keep`). Then the affected screens follow your answer.',
        doneWhen: 'You have answered N2 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row N2; raised at one-thing-two-names-2026-12-23.md:30; touches src/components/PrimaryNav.tsx:20; src/components/settings-sync/BackupInstallShortcutsSection.tsx:57',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| N2 |' },
          { path: 'src/components/PrimaryNav.tsx', contains: 'Herd' },
        ],
      },
      {
        id: 'call-n3-pedigree',
        title: 'Choose one name for Pedigree in the menu and shortcut list',
        summary:
          '`Pedigree` in the menu or `Pedigree Explorer` in the shortcut list — which word?',
        action:
          'Reply with one word: `Menu` or `Shortcut` (or `Keep`). Then the affected screens follow your answer.',
        doneWhen: 'You have answered N3 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row N3; raised at one-thing-two-names-2026-12-23.md:31; touches src/components/PrimaryNav.tsx:24; src/components/settings-sync/BackupInstallShortcutsSection.tsx:59',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| N3 |' },
          { path: 'src/components/PrimaryNav.tsx', contains: 'Pedigree' },
        ],
      },
      {
        id: 'call-n4-dashboard',
        title: 'Choose one name for Dashboard in the menu and shortcut list',
        summary:
          '`Dashboard` in the menu or `Species Dashboard` in the shortcut list — which word?',
        action:
          'Reply with one word: `Menu` or `Shortcut` (or `Keep`). Then the affected screens follow your answer.',
        doneWhen: 'You have answered N4 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row N4; raised at one-thing-two-names-2026-12-23.md:29; touches src/components/PrimaryNav.tsx:19; src/components/settings-sync/BackupInstallShortcutsSection.tsx:56',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| N4 |' },
          { path: 'src/components/PrimaryNav.tsx', contains: 'Dashboard' },
        ],
      },
      {
        id: 'call-n5-bench',
        title: 'Choose one name for Bench in the menu and Dashboard card',
        summary:
          '`Bench` in the menu or `Bench Mode` on the Dashboard card — which word?',
        action:
          'Reply with one word: `Menu` or `Card` (or `Keep`). Then the affected screens follow your answer.',
        doneWhen: 'You have answered N5 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row N5; raised at one-thing-two-names-2026-12-23.md:36; touches src/components/PrimaryNav.tsx:21; src/components/speciesDashboard/SpeciesPulseStrip.tsx:175',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| N5 |' },
          { path: 'src/components/PrimaryNav.tsx', contains: 'Bench' },
        ],
      },
      {
        id: 'call-n6-settings-button',
        title: 'Choose one word for the Settings button and page title',
        summary:
          '`Settings` on the button or `Settings & Preferences` on the page title — which word?',
        action:
          'Reply with one word: `Button` or `Title` (or `Keep`). Then the affected screens follow your answer.',
        doneWhen: 'You have answered N6 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row N6; raised at one-thing-two-names-2026-12-23.md:37; touches src/App.tsx:879; src/components/settings-sync/SettingsOverviewPanel.tsx:96',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| N6 |' },
          { path: 'src/App.tsx', contains: 'Settings' },
        ],
      },
      {
        id: 'call-n7-settings-eyebrow',
        title: 'Choose whether the Settings page keeps its eyebrow line',
        summary:
          '`Settings & Preferences` as the page title or `App Configuration & Master Preferences` as the eyebrow — which should stay?',
        action:
          'Reply with one word: `Title` or `Eyebrow` (or `Keep`). Then the affected screens follow your answer.',
        doneWhen: 'You have answered N7 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row N7; raised at one-thing-two-names-2026-12-23.md:38; touches src/components/settings-sync/SettingsOverviewPanel.tsx:83, :96',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| N7 |' },
        ],
      },
      {
        id: 'call-n8-import-export',
        title: 'Choose the Import/Export spelling',
        summary:
          '`Import/Export` with no spaces or `Open Import / Export` with spaces — which spelling?',
        action:
          'Reply with one word: `Tight` or `Spaced`. Then the affected screens follow your answer.',
        doneWhen: 'You have answered N8 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row N8; raised at one-thing-two-names-2026-12-23.md:39; touches src/components/hub/HubHeader.tsx:129; src/components/HomeSpeciesScreen.tsx:1026; src/components/settings-sync/SettingsOverviewPanel.tsx:415',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| N8 |' },
          { path: 'src/components/hub/HubHeader.tsx', contains: 'Import/Export' },
        ],
      },
      {
        id: 'call-n9-species-hub',
        title: 'Choose one name for the Dashboard tab title',
        summary:
          'The Dashboard screen is `Dashboard` in the menu and `Species Hub` in the tab title and screen-reader h1 — which word?',
        action:
          'Reply with one word: `Dashboard` or `Species Hub` (or `Keep`). Then the affected screens follow your answer.',
        doneWhen: 'You have answered N9 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row N9; raised at one-thing-two-names-2026-12-23.md:28; touches src/components/PrimaryNav.tsx:19; src/hooks/workspaceStore/workspaceRoutes.ts:64',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| N9 |' },
          { path: 'src/components/PrimaryNav.tsx', contains: 'Dashboard' },
        ],
      },
      {
        id: 'call-n10-memo',
        title: 'Choose one name for the memo feature',
        summary:
          'The memo feature is `Memo` in the menu and `Rabbit Memo Pad` on the page — which word?',
        action:
          'Reply with one word: `Memo` or `Memo Pad` (or `Keep`). Then the affected screens follow your answer.',
        doneWhen: 'You have answered N10 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row N10; raised at one-thing-two-names-2026-12-23.md:33; touches src/components/PrimaryNav.tsx:25; src/components/SpeciesMemoScreen.tsx:284',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| N10 |' },
          { path: 'src/components/PrimaryNav.tsx', contains: 'Memo' },
        ],
      },
      {
        id: 'call-n11-backup-section',
        title: 'Choose one word for the System Backup section and buttons',
        summary:
          'The destination is the `System Backup` section, and the buttons say `Open Backups` — which word?',
        action:
          'Reply with one word: `Section` or `Button` (or `Keep`). Then the affected screens follow your answer.',
        doneWhen: 'You have answered N11 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row N11; raised at one-thing-two-names-2026-12-23.md:50; touches src/components/hub/HubBackupPanel.tsx:197; src/App.tsx:1297; src/components/HomeSpeciesScreen.tsx:459',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| N11 |' },
          { path: 'src/components/hub/HubBackupPanel.tsx', contains: 'System Backup' },
        ],
      },
      {
        id: 'call-n12-breeding-record',
        title: 'Choose one verb for the Breeding Record door',
        summary:
          'The same door says `View Breeding Record` on Home and `Open Breeding Record` on Dashboard — which verb?',
        action:
          'Reply with one word: `View` or `Open`. Then the affected screens follow your answer.',
        doneWhen: 'You have answered N12 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row N12; raised at one-thing-two-names-2026-12-23.md:89; touches src/components/HomeSpeciesScreen.tsx:809; src/components/speciesDashboard/SpeciesBreedingsBlock.tsx:92',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| N12 |' },
          { path: 'src/components/home/HomeSpeciesCardAlerts.tsx', contains: 'View Breeding Record' },
        ],
      },
      {
        id: 'call-n13-tasks',
        title: 'Choose one verb for the Tasks door',
        summary:
          'The same door says `Do Tasks` on Home and `Open Tasks` on Dashboard — which verb?',
        action:
          'Reply with one word: `Do` or `Open`. Then the affected screens follow your answer.',
        doneWhen: 'You have answered N13 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row N13; raised at one-thing-two-names-2026-12-23.md:90; touches src/components/HomeSpeciesScreen.tsx:941, :1267; src/components/speciesDashboard/SpeciesPulseStrip.tsx:128',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| N13 |' },
          { path: 'src/components/home/HomeSpeciesCardAlerts.tsx', contains: 'Do Tasks' },
        ],
      },
      {
        id: 'call-b1-calendar-review',
        title: 'Choose the calendar review door wording',
        summary:
          'The calendar review door is `Review a Calendar (.ICS) File` in the hub and `Review a calendar file (.ics)…` in Settings — which spelling and punctuation?',
        action:
          'Reply with one word: `Hub` or `Settings`. Then the affected screens follow your answer.',
        doneWhen: 'You have answered B1 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row B1; raised at one-thing-two-names-2026-12-23.md:56; touches src/components/hub/HubImportsPanel.tsx:923; src/components/settings-sync/CalendarSection.tsx:565',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| B1 |' },
          { path: 'src/components/hub/HubImportsPanel.tsx', contains: 'Review a Calendar (.ICS) File' },
        ],
      },
      {
        id: 'call-b2-exporters-backup',
        title: 'Choose whether the Exporters sentence says System Backup',
        summary:
          'The Exporters sentence says `in Backup` but the heading is `System Backup` — change the sentence to `System Backup` or keep `Backup`?',
        action:
          'Reply with one word: `Change` or `Keep`. Then the affected screens follow your answer.',
        doneWhen: 'You have answered B2 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row B2; raised at one-thing-two-names-2026-12-23.md:49; touches src/components/hub/HubBackupPanel.tsx:197; src/components/importExport/ExportersSection.tsx:123',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| B2 |' },
          { path: 'src/components/hub/HubBackupPanel.tsx', contains: 'System Backup' },
        ],
      },
      {
        id: 'call-b3-backup-meta',
        title: 'Choose whether the saved backup meta line changes',
        summary:
          'A saved row is titled `Monthly Backup Copy` and its meta line says `Local backup` — change the meta line or keep both?',
        action:
          'Reply with one word: `Change` or `Keep`. Then the affected screens follow your answer.',
        doneWhen: 'You have answered B3 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row B3; raised at one-thing-two-names-2026-12-23.md:52; touches src/domain/backupVault.ts:77; src/components/UnifiedBackupVaultPanel.tsx:402',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| B3 |' },
          { path: 'src/domain/backupVault.ts', contains: 'Monthly Backup Copy' },
        ],
      },
      {
        id: 'call-b4-litter-csv',
        title: 'Choose one name for the Litter Records CSV',
        summary:
          'The same CSV is `Litter Records Spreadsheet` as a card and `kindling spreadsheet` in the Handover Pack description — which word?',
        action:
          'Reply with one word: `Litter` or `Kindling` (or `Keep`). Then the affected screens follow your answer.',
        doneWhen: 'You have answered B4 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row B4; raised at one-thing-two-names-2026-12-23.md:55; touches src/domain/exporters/registry.ts:146, :235',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| B4 |' },
          { path: 'src/domain/exporters/registry.ts', contains: 'Litter Records Spreadsheet' },
        ],
      },
      {
        id: 'call-b5-print-list',
        title: 'Choose one label for the task list print button',
        summary:
          'The print button is `Print list` on Dashboard and `Print task list` on Tasks — which label?',
        action:
          'Reply with one word: `Print list` or `Print task list` (or `Keep`). Then the affected screens follow your answer.',
        doneWhen: 'You have answered B5 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row B5; raised at one-thing-two-names-2026-12-23.md:58; touches src/components/speciesDashboard/SpeciesTaskListPrintButton.tsx:57; src/components/tasks/TasksPrintButton.tsx:66',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| B5 |' },
          { path: 'src/components/speciesDashboard/SpeciesTaskListPrintButton.tsx', contains: 'Print list' },
        ],
      },
      {
        id: 'call-b6-manual-backup',
        title: 'Choose one label for the manual backup button',
        summary:
          'The manual backup button is `Save a backup` on the banner and `Save Local Backup Now` in the hub — which label?',
        action:
          'Reply with one word: `Banner` or `Hub` (or `Keep`). Then the affected screens follow your answer.',
        doneWhen: 'You have answered B6 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row B6; raised at one-thing-two-names-2026-12-23.md:57; touches src/App.tsx:1285; src/components/HomeSpeciesScreen.tsx:450; src/components/UnifiedBackupVaultPanel.tsx:362',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| B6 |' },
          { path: 'src/App.tsx', contains: 'Save a backup' },
        ],
      },
      {
        id: 'call-b7-stored-copies',
        title: 'Choose one name for the stored backup copies',
        summary:
          'The stored copies are called `Local Backups`, `Backup Copies` and `Local Backup Copies` in three places — which name should all use?',
        action:
          'Reply with one word: `Local Backups`, `Backup Copies`, or `Keep`. Then the affected screens follow your answer.',
        doneWhen: 'You have answered B7 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row B7; raised at one-thing-two-names-2026-12-23.md:51; touches src/components/UnifiedBackupVaultPanel.tsx:152, :156-158; src/components/hub/HubHeader.tsx:178-180; src/domain/backupStatus.ts:389',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| B7 |' },
          { path: 'src/components/UnifiedBackupVaultPanel.tsx', contains: 'Local Backups' },
        ],
      },
      {
        id: 'call-b8-passphrase-checkbox',
        title: 'Choose whether the passphrase checkbox is renamed',
        summary:
          'The checkbox says `Protect exported backups with a passphrase`, but it protects only `.ZIP` and `.JSON` backups — rename it to `Protect .ZIP and .JSON backups with a passphrase` or keep it?',
        action:
          'Reply with one word: `Rename` or `Keep`. Then the affected screens follow your answer.',
        doneWhen: 'You have answered B8 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row B8; raised at IMPORT-HUB-COPY-2026-12-23.md:70; touches src/components/hub/HubBackupPanel.tsx:282, :324-329',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| B8 |' },
          { path: 'src/components/hub/HubBackupPanel.tsx', contains: 'Protect exported backups with a passphrase' },
        ],
      },
      {
        id: 'call-b9-raw-sqlite-button',
        title: 'Choose whether the raw .SQLITE button is renamed',
        summary:
          'Rename the raw `.SQLITE` button `Download Database` to `Download Raw Database (.SQLITE)` so it matches `raw .SQLITE backup` and `Replace Workspace (.SQLITE)`, or keep it?',
        action:
          'Reply with one word: `Rename` or `Keep`. Then the affected screens follow your answer.',
        doneWhen: 'You have answered B9 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row B9; raised at IMPORT-HUB-LOOK-2026-12-23.md:29; IMPORT-HUB-COPY-2026-12-23.md:69; one-thing-two-names-2026-12-23.md:53-54; touches src/components/hub/HubBackupPanel.tsx:480, :465-478; src/components/importExport/ExportersSection.tsx:122; src/components/hub/HubImportsPanel.tsx:443',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| B9 |' },
          { path: 'src/components/hub/HubBackupPanel.tsx', contains: '.SQLITE' },
        ],
      },
      {
        id: 'call-b10-raw-sqlite-passphrase',
        title: 'Decide whether the raw .SQLITE download uses a typed passphrase',
        summary:
          'Should the raw `.SQLITE` download honour a typed passphrase?',
        action:
          'Reply with one word: `Yes` (encrypt it), `Block` (disable the button while a passphrase is typed), or `No` (keep it unencrypted). Then the affected screens follow your answer.',
        doneWhen: 'You have answered B10 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row B10; raised at IMPORT-HUB-LOOK-2026-12-23.md:30; touches src/components/hub/useHubBackupActions.ts:509-529; src/components/hub/HubBackupPanel.tsx:465-480, :324-329',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| B10 |' },
        ],
      },
      {
        id: 'call-b11-tidy-auto-add',
        title: 'Decide whether opening the hub auto-adds the Tidy app data task',
        summary:
          'Should opening the hub auto-add the `Tidy app data` task, or add it only when the keeper presses a button?',
        action:
          'Reply with one word: `Keep` or `Press`. Then the affected screens follow your answer.',
        doneWhen: 'You have answered B11 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row B11; raised at IMPORT-HUB-LOOK-2026-12-23.md:31; touches src/components/hub/TidyPanel.tsx:70-78',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| B11 |' },
          { path: 'src/components/hub/TidyPanel.tsx', contains: 'Tidy app data' },
        ],
      },
      {
        id: 'call-s1-species-units',
        title: 'Choose one heading for Species & Units',
        summary:
          'Jump link says `Species & Units`, heading says `Species & Pedigree Standards` — which word?',
        action:
          'Reply with one word: `Link` or `Heading` (or `Keep`). Then the affected screens follow your answer.',
        doneWhen: 'You have answered S1 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row S1; raised at one-thing-two-names-2026-12-23.md:39; touches src/components/settings-sync/useSettingsViewDerived.tsx:841; src/components/settings-sync/SpeciesStandardsSection.tsx:75',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| S1 |' },
          { path: 'src/components/settings-sync/useSettingsViewDerived.tsx', contains: 'Species & Pedigree Standards' },
        ],
      },
      {
        id: 'call-s2-appearance',
        title: 'Choose one heading for Appearance',
        summary:
          'Jump link says `Appearance`, heading says `Appearance & Custom Color Studio` — which word?',
        action:
          'Reply with one word: `Link` or `Heading` (or `Keep`). Then the affected screens follow your answer.',
        doneWhen: 'You have answered S2 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row S2; raised at one-thing-two-names-2026-12-23.md:40; touches src/components/settings-sync/useSettingsViewDerived.tsx:846; src/components/settings-sync/AppearanceSection.tsx:64',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| S2 |' },
          { path: 'src/components/settings-sync/useSettingsViewDerived.tsx', contains: 'Appearance' },
        ],
      },
      {
        id: 'call-s3-calendar',
        title: 'Choose one heading for Calendar & Alarms',
        summary:
          'Jump link says `Calendar & Alarms`, heading says `Calendar Integration & Task Alarms` — which word?',
        action:
          'Reply with one word: `Link` or `Heading` (or `Keep`). Then the affected screens follow your answer.',
        doneWhen: 'You have answered S3 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row S3; raised at one-thing-two-names-2026-12-23.md:41; touches src/components/settings-sync/useSettingsViewDerived.tsx:851; src/components/settings-sync/CalendarSection.tsx:123',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| S3 |' },
          { path: 'src/components/settings-sync/useSettingsViewDerived.tsx', contains: 'Calendar Integration & Task Alarms' },
        ],
      },
      {
        id: 'call-s4-storage',
        title: 'Choose one heading for Storage & Photos',
        summary:
          'Jump link says `Storage & Photos`, heading says `Device Storage, Photos & Memory` — which word?',
        action:
          'Reply with one word: `Link` or `Heading` (or `Keep`). Then the affected screens follow your answer.',
        doneWhen: 'You have answered S4 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row S4; raised at one-thing-two-names-2026-12-23.md:42; touches src/components/settings-sync/useSettingsViewDerived.tsx:856; src/components/settings-sync/StorageMemorySection.tsx:72',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| S4 |' },
          { path: 'src/components/settings-sync/useSettingsViewDerived.tsx', contains: 'Device Storage, Photos & Memory' },
        ],
      },
      {
        id: 'call-s5-backup',
        title: 'Choose one heading for Backup & Shortcuts',
        summary:
          'Jump link says `Backup & Shortcuts`, heading says `Backup, Install & Shortcuts` — which word?',
        action:
          'Reply with one word: `Link` or `Heading` (or `Keep`). Then the affected screens follow your answer.',
        doneWhen: 'You have answered S5 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row S5; raised at one-thing-two-names-2026-12-23.md:43; touches src/components/settings-sync/useSettingsViewDerived.tsx:861; src/components/settings-sync/BackupInstallShortcutsSection.tsx:103; src/components/settings-sync/settingsSyncTypes.tsx:96-117',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| S5 |' },
          { path: 'src/components/settings-sync/useSettingsViewDerived.tsx', contains: 'backupSectionHeading' },
        ],
      },
      {
        id: 'call-s6-pounds-oz',
        title: 'Choose one name for the Pounds & Oz weight unit',
        summary:
          '`Pounds & Oz` vs `lb + oz` — which word?',
        action:
          'Reply with one word: `Settings` or `Form` (or `Keep`). Then the affected screens follow your answer.',
        doneWhen: 'You have answered S6 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row S6; raised at one-thing-two-names-2026-12-23.md:79; touches src/domain/models/primitives.ts:141; src/components/WeightUnitSelect.tsx:27',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| S6 |' },
          { path: 'src/domain/models/primitives.ts', contains: 'Pounds & Oz' },
        ],
      },
      {
        id: 'call-s7-pounds-hash-oz',
        title: 'Choose one name for the Pounds # Oz weight unit',
        summary:
          'The weight unit is `Pounds # Oz (7#6)` in Settings and `lb + oz (7#6)` in the form — which word?',
        action:
          'Reply with one word: `Settings` or `Form` (or `Keep`). Then the affected screens follow your answer.',
        doneWhen: 'You have answered S7 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row S7; raised at one-thing-two-names-2026-12-23.md:80; touches src/domain/models/primitives.ts:142; src/components/WeightUnitSelect.tsx:28',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| S7 |' },
          { path: 'src/domain/models/primitives.ts', contains: 'Pounds # Oz (7#6)' },
        ],
      },
      {
        id: 'call-s8-decimal-pounds',
        title: 'Choose one name for the Decimal Pounds weight unit',
        summary:
          'The weight unit is `Decimal Pounds` in Settings and `lb` in the form — which word?',
        action:
          'Reply with one word: `Settings` or `Form` (or `Keep`). Then the affected screens follow your answer.',
        doneWhen: 'You have answered S8 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row S8; raised at one-thing-two-names-2026-12-23.md:81; touches src/domain/models/primitives.ts:143; src/components/WeightUnitSelect.tsx:29',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| S8 |' },
          { path: 'src/domain/models/primitives.ts', contains: 'Decimal Pounds' },
        ],
      },
      {
        id: 'call-s9-kilograms',
        title: 'Choose one name for the Kilograms weight unit',
        summary:
          'The weight unit is `Kilograms (Metric)` in Settings and `kg` in the form — which word?',
        action:
          'Reply with one word: `Settings` or `Form` (or `Keep`). Then the affected screens follow your answer.',
        doneWhen: 'You have answered S9 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row S9; raised at one-thing-two-names-2026-12-23.md:82; touches src/domain/models/primitives.ts:144; src/components/WeightUnitSelect.tsx:30',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| S9 |' },
          { path: 'src/domain/models/primitives.ts', contains: 'Kilograms (Metric)' },
        ],
      },
      {
        id: 'call-s10-grams',
        title: 'Choose one name for the Grams weight unit',
        summary:
          'The weight unit is `Grams (Metric)` in Settings and `g` in the form — which word?',
        action:
          'Reply with one word: `Settings` or `Form` (or `Keep`). Then the affected screens follow your answer.',
        doneWhen: 'You have answered S10 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row S10; raised at one-thing-two-names-2026-12-23.md:83; touches src/domain/models/primitives.ts:145; src/components/WeightUnitSelect.tsx:31',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| S10 |' },
          { path: 'src/domain/models/primitives.ts', contains: 'Grams (Metric)' },
        ],
      },
      {
        id: 'call-a1-save-delete',
        title: 'Choose one word for the Save and Delete animal buttons',
        summary:
          'The form footer says `Save Rabbit` and `Delete Animal` — which word should both use?',
        action:
          'Reply with one word: `Rabbit` or `Animal` (or `Keep`). Then the affected screens follow your answer.',
        doneWhen: 'You have answered A1 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row A1; raised at one-thing-two-names-2026-12-23.md:70; touches src/components/AnimalEditorModal.tsx:2091, :2030',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| A1 |' },
          { path: 'src/components/animalEditor/useAnimalEditorModalState.ts', contains: 'Save Rabbit' },
        ],
      },
      {
        id: 'call-a2-registration-editor',
        title: 'Choose one label for Registration / GC in the editor',
        summary:
          'The field is `Registration / GC` on the record and `Registration #` in the editor — which word?',
        action:
          'Reply with one word: `Record` or `Editor` (or `Keep`). Then the affected screens follow your answer.',
        doneWhen: 'You have answered A2 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row A2; raised at one-thing-two-names-2026-12-23.md:64; touches src/components/herd/AnimalProfileView.tsx:846; src/components/AnimalEditorModal.tsx:1693',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| A2 |' },
          { path: 'src/components/herd/AnimalProfileView.tsx', contains: 'Registration / GC' },
        ],
      },
      {
        id: 'call-a3-registration-pedigree',
        title: 'Choose one label for Registration / GC in Pedigree',
        summary:
          'The field is `Registration / GC` on the record and `ARBA Reg` in Pedigree — which word?',
        action:
          'Reply with one word: `Record` or `Pedigree` (or `Keep`). Then the affected screens follow your answer.',
        doneWhen: 'You have answered A3 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row A3; raised at one-thing-two-names-2026-12-23.md:65; touches src/components/herd/AnimalProfileView.tsx:846; src/components/pedigree/PedigreeCanvas.tsx:564',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| A3 |' },
          { path: 'src/components/herd/AnimalProfileView.tsx', contains: 'Registration / GC' },
        ],
      },
      {
        id: 'call-a4-registration-exporter',
        title: 'Choose one phrase for the ARBA number in exporter text',
        summary:
          'The field is `Registration / GC` on the record and `ARBA number` in the exporter text — which word?',
        action:
          'Reply with one word: `Record` or `Exporter` (or `Keep`). Then the affected screens follow your answer.',
        doneWhen: 'You have answered A4 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row A4; raised at one-thing-two-names-2026-12-23.md:66; touches src/components/herd/AnimalProfileView.tsx:846; src/domain/exporters/registry.ts:815',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| A4 |' },
          { path: 'src/components/herd/AnimalProfileView.tsx', contains: 'Registration / GC' },
        ],
      },
      {
        id: 'call-a5-registration-worksheet',
        title: 'Choose one label for Registration / GC on the registry worksheet',
        summary:
          'The field is `Registration / GC` on the record and `Reg #` on the registry worksheet — which word?',
        action:
          'Reply with one word: `Record` or `Worksheet` (or `Keep`). Then the affected screens follow your answer.',
        doneWhen: 'You have answered A5 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row A5; raised at one-thing-two-names-2026-12-23.md:67; touches src/components/herd/AnimalProfileView.tsx:846; src/domain/exporters/registry.ts:843-844',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| A5 |' },
          { path: 'src/components/herd/AnimalProfileView.tsx', contains: 'Registration / GC' },
        ],
      },
      {
        id: 'call-a6-coi',
        title: 'Choose one name for the inbreeding coefficient',
        summary:
          'The coefficient is `Wright COI` on the record and `Inbreeding (COI)` in Pedigree and Breeding Record — which word?',
        action:
          'Reply with one word: `Wright` or `Inbreeding` (or `Keep`). Then the affected screens follow your answer.',
        doneWhen: 'You have answered A6 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row A6; raised at one-thing-two-names-2026-12-23.md:68; touches src/components/herd/AnimalProfileView.tsx:828; src/components/pedigree/PedigreeControlsPanel.tsx:161; src/components/breeding/BreedingLedgerSection.tsx:196',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| A6 |' },
          { path: 'src/components/herd/AnimalProfileView.tsx', contains: 'Wright COI' },
        ],
      },
      {
        id: 'call-a7-care-journal',
        title: 'Choose one name for the Weights & Care Journal',
        summary:
          'The journal is `Weights & Care Journal` on the record and `Care Log` in the Bench quick-note label — which word?',
        action:
          'Reply with one word: `Journal` or `Log` (or `Keep`). Then the affected screens follow your answer.',
        doneWhen: 'You have answered A7 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row A7; raised at one-thing-two-names-2026-12-23.md:69; touches src/components/herd/HerdCareJournal.tsx:202; src/components/BenchScreen.tsx:1251',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| A7 |' },
          { path: 'src/components/herd/HerdCareJournal.tsx', contains: 'Weights & Care Journal' },
        ],
      },
      {
        id: 'call-a8-herd-status-filter',
        title: 'Decide whether Herd Status and age filter names match',
        summary:
          'Herd Status values are `Kit` / `Junior` and age filters are `Kits` / `Juniors` — keep both, or rename one list?',
        action:
          'Reply with one word: `Status` or `Filter` (or `Keep`). Then the affected screens follow your answer.',
        doneWhen: 'You have answered A8 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row A8; raised at one-thing-two-names-2026-12-23.md:74; touches src/components/herd/AnimalEditorSections.tsx:316, :346; src/domain/models/helpers.ts:36-44; src/components/HerdScreen.tsx:1501; src/components/herd/herdSelectors.ts:100-104',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| A8 |' },
          { path: 'src/components/herd/AnimalEditorSections.tsx', contains: 'Kit' },
        ],
      },
      {
        id: 'call-a9-formal-pedigree',
        title: 'Choose one name for the formal pedigree print',
        summary:
          'The formal pedigree print is `Print or save PDF`, `Export .HTM / Print PDF` and `Formal Pedigree` — which name should all use?',
        action:
          'Reply with one word: `PDF`, `HTM`, or `Formal` (or `Keep`). Then the affected screens follow your answer.',
        doneWhen: 'You have answered A9 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row A9; raised at one-thing-two-names-2026-12-23.md:71; touches src/components/herd/AnimalProfileView.tsx:742; src/components/pedigree/PedigreeControlsPanel.tsx:265; src/domain/exporters/registry.ts:261',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| A9 |' },
          { path: 'src/components/herd/AnimalProfileView.tsx', contains: 'Print or save PDF' },
        ],
      },
      {
        id: 'call-a10-memo-notes',
        title: 'Choose one name for the Memo Pad note and CSV column',
        summary:
          '`Memo Pad` names the animal note, the Rabbit memo page and the all-species memo; the CSV calls the animal one `Notes` — which word should each use?',
        action:
          'Reply with one word: `Notes` (rename the animal note to match the CSV), `Memo` (rename the CSV column), or `Keep`. Then the affected screens follow your answer.',
        doneWhen: 'You have answered A10 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row A10; raised at DATA-DICTIONARY-2026-12-23.md:253; one-thing-two-names-2026-12-23.md:73; touches src/components/AnimalEditorModal.tsx:1771; src/components/herd/AnimalProfileView.tsx:1451; src/domain/csvExport.ts:145; src/components/SpeciesMemoScreen.tsx:284; src/components/SpeciesEditorModal.tsx:401-402; src/storage/sqliteSchema.ts:36-37',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| A10 |' },
          { path: 'src/components/AnimalEditorModal.tsx', contains: 'Rabbit Note' },
        ],
      },
      {
        id: 'call-a11-owner-block-tab-order',
        title: 'Decide whether the owner/cost/sale block stays first in Tab order',
        summary:
          'Should the optional owner/cost/sale block stay before the basic fields in Tab order, or move after Breed, Variety, Birth Date and Weight?',
        action:
          'Reply with one word: `Stay` or `Move`. Then the affected screens follow your answer.',
        doneWhen: 'You have answered A11 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row A11; raised at TAB-ORDER-ANIMAL-FORM-2026-12-23.md:106, :81; touches src/components/AnimalEditorModal.tsx:1367-1450',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| A11 |' },
        ],
      },
      {
        id: 'call-a12-enter-key',
        title: 'Decide whether Enter saves the animal or moves the field',
        summary:
          'Should Enter in a single-line field save the animal, or move/dismiss the field?',
        action:
          'Reply with one word: `Save` or `Move`. Then the affected screens follow your answer.',
        doneWhen: 'You have answered A12 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row A12; raised at TAB-ORDER-ANIMAL-FORM-2026-12-23.md:106, :82; touches src/components/AnimalEditorModal.tsx:1203-1207, :1279-1281, :1487-1524; src/components/BreedPicker.tsx:355, :386-397',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| A12 |' },
        ],
      },
      {
        id: 'call-r1-pregnancy-status',
        title: 'Choose one name for the confirmed pregnancy status',
        summary:
          'The same breeding status is `Pregnancy check / confirmed pregnant` in the form and `Pregnancy check confirmed` in the ledger — which word?',
        action:
          'Reply with one word: `Form` or `Ledger` (or `Keep`). Then the affected screens follow your answer.',
        doneWhen: 'You have answered R1 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row R1; raised at one-thing-two-names-2026-12-23.md:76; touches src/components/breeding/PairingLoggerSection.tsx:418; src/components/breeding/BreedingLedgerSection.tsx:33, :120-123',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| R1 |' },
          { path: 'src/components/breeding/PairingLoggerSection.tsx', contains: 'Pregnancy check / confirmed pregnant' },
        ],
      },
      {
        id: 'call-r2-missed-outcome',
        title: 'Choose one name for the Missed breeding outcome',
        summary:
          'The same outcome is `Missed / False` in the task tray and `Missed or slipped` in the ledger — which word?',
        action:
          'Reply with one word: `Tray` or `Ledger` (or `Keep`). Then the affected screens follow your answer.',
        doneWhen: 'You have answered R2 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row R2; raised at one-thing-two-names-2026-12-23.md:77; touches src/components/speciesDashboard/TaskCheckoffTray.tsx:167; src/components/breeding/BreedingLedgerSection.tsx:34, :120-123',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| R2 |' },
          { path: 'src/components/speciesDashboard/TaskCheckoffTray.tsx', contains: 'Missed / False' },
        ],
      },
      {
        id: 'call-r3-planned-status',
        title: 'Choose one name for the Planned pairing status',
        summary:
          'The same status is `Planned pairing` in the form and `Planned` in the filter — which word?',
        action:
          'Reply with one word: `Form` or `Filter` (or `Keep`). Then the affected screens follow your answer.',
        doneWhen: 'You have answered R3 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row R3; raised at one-thing-two-names-2026-12-23.md:75; touches src/components/breeding/PairingLoggerSection.tsx:416; src/components/breeding/BreedingLedgerSection.tsx:120-123; src/domain/models/helpers.ts:614',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| R3 |' },
          { path: 'src/components/breeding/PairingLoggerSection.tsx', contains: 'Planned pairing' },
        ],
      },
      {
        id: 'call-r4-kindling-action',
        title: 'Choose one phrase for recording a kindling',
        summary:
          'The same action is `Record Kindling` on the task tray and `Record births / counts` in the ledger — which word?',
        action:
          'Reply with one word: `Tray` or `Ledger` (or `Keep`). Then the affected screens follow your answer.',
        doneWhen: 'You have answered R4 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row R4; raised at one-thing-two-names-2026-12-23.md:78; touches src/components/speciesDashboard/TaskCheckoffTray.tsx:157; src/domain/models/speciesPresets.ts:33; src/components/breeding/BreedingLedgerSection.tsx:338',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| R4 |' },
        ],
      },
      {
        id: 'call-r5-start-action',
        title: 'Choose one label for starting a breeding',
        summary:
          'The same action is `Start a breeding` on the record and `Log Rabbit Breeding` in Breeding Record — which word?',
        action:
          'Reply with one word: `Record` or `Breeding` (or `Keep`). Then the affected screens follow your answer.',
        doneWhen: 'You have answered R5 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row R5; raised at one-thing-two-names-2026-12-23.md:72; touches src/components/herd/AnimalProfileView.tsx:998; src/components/breeding/PairingLoggerSection.tsx:553',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| R5 |' },
          { path: 'src/components/herd/AnimalProfileView.tsx', contains: 'Start a breeding' },
        ],
      },
      {
        id: 'call-r6-breeding-heading',
        title: 'Choose one name for the Breeding Record page heading',
        summary:
          'The same page is `Breeding Record` in the menu and `Rabbit Breeding & Kindling Ledger` in the history heading — which word?',
        action:
          'Reply with one word: `Record` or `Ledger` (or `Keep`). Then the affected screens follow your answer.',
        doneWhen: 'You have answered R6 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row R6; raised at one-thing-two-names-2026-12-23.md:34; touches src/components/PrimaryNav.tsx:22; src/components/breeding/PairingLoggerSection.tsx:210; src/components/breeding/BreedingLedgerSection.tsx:83',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| R6 |' },
          { path: 'src/components/PrimaryNav.tsx', contains: 'Breeding Record' },
        ],
      },
      {
        id: 'call-l1-archived-label',
        title: 'Decide whether archived animals get an Archived label in E-Legs',
        summary:
          'The E-Legs ledger lists the 282 archived animals with no `Archived` label — add the label, or leave the rows as they are?',
        action:
          'Reply with one word: `Add` or `Leave`. Then the affected screens follow your answer.',
        doneWhen: 'You have answered L1 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row L1; raised at LEGS-WALK-2026-12-23.md:107; touches src/components/ELegsScreen.tsx:420-482 (rows; feed from rows.length at :395)',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| L1 |' },
        ],
      },
      {
        id: 'call-l2-certificate-count',
        title: 'Decide whether the two E-Legs certificate counts match',
        summary:
          'The header counts `1 certificate in the vault` (photos) while the row says `Certificates: none yet` (certificate numbers) — make both count the same thing, or name the two counts differently?',
        action:
          'Reply with one word: `Same` or `Rename`. Then the affected screens follow your answer.',
        doneWhen: 'You have answered L2 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row L2; raised at LEGS-WALK-2026-12-23.md:38; touches src/components/ELegsScreen.tsx:223, :396-397, :479-482',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| L2 |' },
        ],
      },
      {
        id: 'call-l3-back-to-home',
        title: 'Decide whether Back to Home is relabelled or rerouted',
        summary:
          '`Back to Home` lands on Species Hub (`/dashboard/`), not All Species Home (`/`) — relabel it `Back to Hub`, or send it to Home?',
        action:
          'Reply with one word: `Label` or `Route`. Then the affected screens follow your answer.',
        doneWhen: 'You have answered L3 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row L3; raised at LEGS-WALK-2026-12-23.md:37; touches src/components/ELegsScreen.tsx:407; src/components/routes/e-legs.tsx:41',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| L3 |' },
          { path: 'src/components/ELegsScreen.tsx', contains: 'Back to Home' },
        ],
      },
      {
        id: 'call-l4-blank-certificate',
        title: 'Decide what the blank E-Legs certificate state offers next',
        summary:
          'The blank certificate state gives no next step (Shows is hidden) — give only better words, or add a door to Shows or the Herd record?',
        action:
          'Reply with one word: `Words` or `Door`. Then the affected screens follow your answer.',
        doneWhen: 'You have answered L4 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row L4; raised at LEGS-WALK-2026-12-23.md:39; touches src/components/ELegsScreen.tsx:489-498; src/app/contentPluginManifest.ts (shows, e-legs hidden)',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| L4 |' },
        ],
      },
      {
        id: 'call-d1-cull-kind-column',
        title: 'Decide whether the herd CSV gets a Cull_Kind column',
        summary:
          '`cullKind` (soft or hard cull) is stored and shown, but the herd CSV has no column for it — add a `Cull_Kind` CSV column, or keep it out of the CSV?',
        action:
          'Reply with one word: `Add` or `Keep`. Then the affected screens follow your answer.',
        doneWhen: 'You have answered D1 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row D1; raised at DATA-DICTIONARY-2026-12-23.md:254; touches src/domain/models/herdRecords.ts:71; src/components/herd/AnimalEditorSections.tsx:808-809; src/components/herd/AnimalProfileView.tsx:609; src/domain/csvExport.ts:137-139, :264-266',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| D1 |' },
          { path: 'src/domain/models/herdRecords.ts', contains: 'cullKind' },
        ],
      },
      {
        id: 'call-k1-soft-border-contrast',
        title: 'Decide whether the soft card and chip borders are raised',
        summary:
          'Soft card and chip borders stay under 3:1 (card 1.58, chip 1.28) while interactive controls pass — keep the soft borders or raise the card/chip token?',
        action:
          'Reply with one word: `Keep` or `Raise`. Then the affected screens follow your answer.',
        doneWhen: 'You have answered K1 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row K1; raised at TASKS-WALK-1-2026-12-23.md:223; touches src/index.css:108-116 (--workspace-border token), :281-310 (control-border override comment/rule)',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| K1 |' },
        ],
      },
      {
        id: 'call-k2-desktop-control-size',
        title: 'Decide whether desktop controls rise to 44 px',
        summary:
          'Desktop (pointer-fine, 1280) controls are mostly under 44 px; the 44 px floor is touch-only today — keep the touch-only floor or raise desktop controls to 44 px?',
        action:
          'Reply with one word: `Keep` or `Raise`. Then the affected screens follow your answer.',
        doneWhen: 'You have answered K2 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row K2; raised at TASKS-WALK-1-2026-12-23.md:222; IMPORT-HUB-LOOK-2026-12-23.md:32; LEGS-WALK-2026-12-23.md:103; touches src/index.css:323-352 (@media (hover: none) 44 px floor); top nav, Settings, Dismiss, row Complete/Edit/Delete, hub local-backup buttons, E-Legs Back to Home / Log a leg / Add certificate',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| K2 |' },
        ],
      },
      {
        id: 'call-e1-prompt-purge-claim',
        title: 'Decide whether the prompt purge claim or the write path changes',
        summary:
          'The prompt says to purge `/tmp` and non-essential caches, but the write path purges `/tmp` only — approve the prompt correction, or add a cache purge to the write path?',
        action:
          'Reply with one word: `Correction` or `Purge`. Then the affected screens follow your answer.',
        doneWhen: 'You have answered E1 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row E1; raised at PROMPT_CLAIMS_CHECK_2026-12-22.md:15-20; touches prompts/master_system_prompt.md:48; src/storage/sqliteIdbPersistence.ts:149-177, :210-246; src/storage/webSqliteAdapter.ts:174-176; packages/engine/src/engine/storage/opfsStream.ts:651-668, :708',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| E1 |' },
          { path: 'prompts/master_system_prompt.md', contains: '/tmp' },
        ],
      },
      {
        id: 'call-e2-remove-audit-budget',
        title: 'Decide whether verify:audit-budget --build leaves the standing run',
        summary:
          'Accept the proposal to remove `verify:audit-budget -- --build` from the standing run and Merge Train?',
        action:
          'Reply with one word: `Accept` or `Decline`. Then the affected screens follow your answer.',
        doneWhen: 'You have answered E2 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row E2; raised at MOST-EXPENSIVE-STANDING-CHECKS-2026-12-23.md:124-132; touches scripts/gates.json:54; scripts/merge-train.ts:614-615; .github/workflows/ci.yml:406; scripts/verify-sweep-parity.ts',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| E2 |' },
          { path: 'scripts/gates.json', contains: 'verify:audit-budget -- --build' },
        ],
      },
      {
        id: 'call-e3-engine-contributing',
        title: 'Decide whether the engine CONTRIBUTING.md is rewritten or deleted',
        summary:
          'The engine `CONTRIBUTING.md` points at commands that break in the engine repo — rewrite it to the engine\'s own scripts, or delete it?',
        action:
          'Reply with one word: `Rewrite` or `Delete`. Then the affected screens follow your answer.',
        doneWhen: 'You have answered E3 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row E3; raised at ENGINE-STRANGER-ROUTE-1-2026-12-22.md:80; touches packages/engine/CONTRIBUTING.md:34, :35, :43, :44, :54, :55, :63',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| E3 |' },
        ],
      },
      {
        id: 'call-e4-engine-pin-check',
        title: 'Decide whether verify:framework-manifest compares the engine pin',
        summary:
          'Should `verify:framework-manifest` also compare the engine submodule commit or pin, or leave the version check as it is?',
        action:
          'Reply with one word: `Compare` or `Leave`. Then the affected screens follow your answer.',
        doneWhen: 'You have answered E4 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row E4; raised at ENGINE-STRANGER-ROUTE-1-2026-12-22.md:81; touches scripts/verify-framework-manifest.ts:230-265; package.json:22; .gitmodules:1-3',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| E4 |' },
          { path: 'scripts/verify-framework-manifest.ts', contains: 'verify:framework-manifest' },
        ],
      },
      {
        id: 'call-e5-engine-version-bump',
        title: 'Decide whether two engine commits are tagged or left',
        summary:
          'Two engine main commits after tag `v0.1.0-alpha.3` keep the same version string — tag/bump them before A3-5 moves the submodule, or leave them?',
        action:
          'Reply with one word: `Tag` or `Leave`. Then the affected screens follow your answer.',
        doneWhen: 'You have answered E5 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row E5; raised at ENGINE-STRANGER-ROUTE-1-2026-12-22.md:81; touches packages/engine pin in .gitmodules:1-3; engine main after v0.1.0-alpha.3 (2 commits)',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| E5 |' },
        ],
      },
      {
        id: 'hold-release-yml-npm-ci-fallback',
        title: 'Decide the release workflow npm fallback',
        summary:
          '`release.yml` falls back to `npm install --legacy-peer-deps` when `npm ci` fails; preflight flags it medium. Dropping the fallback changes a workflow.',
        action: 'Say yes to drop the fallback so a failed `npm ci` fails the release, or keep it.',
        doneWhen: '`release.yml` uses `npm ci` alone, or you accept the fallback.',
        tier: 'soft',
        evidence: [{ path: '.github/workflows/release.yml', contains: 'npm install --legacy-peer-deps' }],
      },
      {
        id: 'hold-native-backup-vault-plaintext',
        title: 'Decide the Android backup vault plaintext risk',
        summary:
          '`NativeBackupVault.kt` copies backups into the app sandbox as plaintext, readable on a rooted device.',
        action: 'Choose encryption at rest, or record the accepted risk and warning in `docs/THREAT_MODEL.md` §10.',
        doneWhen: 'The vault encrypts at rest, or the risk is recorded and warned.',
        tier: 'soft',
        evidence: [
          {
            path: 'android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/NativeBackupVault.kt',
            contains: 'SECURITY NOTE: snapshots are stored as plaintext files',
          },
        ],
      },
      {
        id: 'hold-agents-md-trim',
        title: 'Decide the AGENTS.md trim',
        summary: 'Preflight found repeated wording in `AGENTS.md` that can be trimmed; Bo held the edit for you.',
        action: 'Say yes to trim the repeated wording, or keep `AGENTS.md` as it is.',
        doneWhen: '`AGENTS.md` is trimmed with gates green, or you accept it as is.',
        tier: 'soft',
        evidence: [{ path: 'AGENTS.md', contains: 'PLANS: mine=' }],
      },
      {
        id: 'hold-ios-host-wrapper-code',
        title: 'Decide whether to build the iOS host wrapper code',
        summary: 'The Apple wrapper is a blueprint only; no Swift host code exists yet, so iOS host findings wait on the wrapper.',
        action: 'Say yes to build the Swift/WKWebView host, or park the wrapper as a blueprint.',
        doneWhen: 'The iOS host wrapper exists and meets the Apple contracts, or stays parked.',
        tier: 'soft',
        evidence: [{ path: 'apple-wrapper/README.md', contains: 'No Swift host implementation exists in this repo yet' }],
      },
      {
        id: 'hold-release-time-checks',
        title: 'Run the release-time checks before a release',
        summary:
          'Release-time checks need the release run: the `ver-update` and `release-recovery` reports, Android `versionCode`, and the live smoke test.',
        action:
          'At release, check both reports, the version strings, schema pair, `versionCode` and `ROLLBACK-READY` routes, then smoke-test the live site.',
        doneWhen: 'Both reports PASS, `versionCode` is above the last shipped APK, and the live smoke test passes.',
        tier: 'hard',
        evidence: [
          { path: 'prompts/preflight/uni/run/release-check-p2.md', contains: 'versionCode' },
          { path: 'prompts/preflight/uni/run/release-recovery.md', contains: 'ROLLBACK-READY' },
        ],
      },
      {
        id: 'decision-photo-viewer-caption-header',
        title: 'Decide the photo viewer header at phone width',
        summary:
          'At 390 the photo viewer header clips a long caption with `truncate` and hides the whole `(2/2 · 1280×900 · 43.7 KB)` position and size run (measured 655 px in a 318 px box). At 1280 the full line fits.',
        action:
          'Choose the phone header layout: wrap the caption, or move the photo position and size to their own line.',
        doneWhen:
          'The viewer header shows the full caption and the position and size at 390, and the findings page records it.',
        tier: 'soft',
        note: 'Raised by `docs/agent/findings/KEEPER_WALK_PHOTO_VIEWER_2026-12-26.md` row 4.',
        evidence: [
          {
            path: 'docs/agent/findings/KEEPER_WALK_PHOTO_VIEWER_2026-12-26.md',
            contains: 'Viewer header with a long photo caption.',
          },
          { path: 'src/components/AnimalPhotoGallery.tsx', contains: 'className="truncate"' },
        ],
      },
      {
        id: 'decision-photo-cover-or-primary-word',
        title: 'Choose one keeper word for Cover and Primary',
        summary:
          'One photo flag has two names on one card: the active photo badge and button say `Cover Photo` / `Set as Cover`, while the prompt, thumbnail label and checkbox say `Primary Photo`, `Primary ★`, `Set Primary` and `Primary`. Both words show together at 390 and 1280.',
        action:
          'Choose the one keeper word for this setting across the gallery and the printed-pedigree checkbox.',
        doneWhen:
          'The gallery badge, button, prompt, thumbnail label and checkbox use the word you chose, and the findings page records it.',
        tier: 'soft',
        note: 'Raised by `docs/agent/findings/KEEPER_WALK_PHOTO_VIEWER_2026-12-26.md` row 5.',
        evidence: [
          {
            path: 'docs/agent/findings/KEEPER_WALK_PHOTO_VIEWER_2026-12-26.md',
            contains: 'One photo flag has two names on one card',
          },
          { path: 'src/components/AnimalPhotoGallery.tsx', contains: 'Set as Cover' },
        ],
      },
      {
        id: 'decision-shortcuts-phone-door',
        title: 'Decide where the phone door to the shortcuts dialog belongs',
        summary:
          'At 390 there is no visible control that opens the keyboard shortcuts dialog: the header `Keyboard shortcuts help` button is `hidden sm:inline-flex`, the footer `Shortcuts (?)` button sits in the `hidden md:flex` footer, and Settings lists the shortcuts without a door. Only the `?` key opens it, which a touch-only phone cannot press.',
        action:
          'Choose where a phone-width door belongs, or say that the `?` key alone stays.',
        doneWhen:
          'A phone keeper can reach the shortcuts dialog at 390 in the way you chose, or the findings page records that the door stays hidden.',
        tier: 'soft',
        note: 'Raised by `docs/agent/findings/KEEPER_WALK_SMALL_DIALOGS_2026-12-26.md` row 3.',
        evidence: [
          {
            path: 'docs/agent/findings/KEEPER_WALK_SMALL_DIALOGS_2026-12-26.md',
            contains: 'No visible control opens the dialog at 390',
          },
          { path: 'src/App.tsx', contains: 'hidden sm:inline-flex header-icon-button' },
        ],
      },
      {
        id: 'decision-delete-animal-escape-step',
        title: 'Decide what Escape does on the delete-animal confirm',
        summary:
          'Escape on the Delete Animal confirm step closes the whole editor, not back to the usage list, and Cancel also closes the editor; both return focus to `Edit`. `Keep it` is the only way back to the animal, and it closes the ask.',
        action:
          'Choose whether Escape on the confirm step goes back to the first delete screen, closes the ask in place, or keeps closing the editor.',
        doneWhen:
          'Escape on the delete confirm behaves the way you chose, and the findings page records it.',
        tier: 'soft',
        note: 'Raised by `docs/agent/findings/KEEPER_WALK_SMALL_DIALOGS_2026-12-26.md` row 5.',
        evidence: [
          {
            path: 'docs/agent/findings/KEEPER_WALK_SMALL_DIALOGS_2026-12-26.md',
            contains: 'Escape from the confirm step closes the whole editor',
          },
          {
            path: 'src/components/animalEditor/useAnimalEditorModalState.ts',
            contains: 'const requestClose = () => {',
          },
        ],
      },
]);

const REGISTER_SECTION_DEFS: readonly {
  id: string;
  title: string;
  intro: string;
  itemIds: readonly string[];
}[] = Object.freeze([
  {
    id: 'release',
    title: 'Before the release',
    intro:
      'The one row here that only you can do is the press itself. The rest are proofs and decisions: they never stop a build, and the release workflow prints every open row and continues.',
    itemIds: [
      'release-human-testing',
      'release-post-merge-smoke',
      'release-offline-reload',
      'release-recovery-accepted',
      'release-final-go-no-go',
      'release-dispatch',
      'release-branch',
      'hold-release-time-checks',
    ],
  },
  {
    id: 'version-v4',
    title: 'Version, V4 and modules',
    intro:
      'Choices about what version comes next, what V4 and V5 include, and which modules stay in view.',
    itemIds: [
      'decision-v4-start',
      'decision-v5-extras',
      'decision-qr-module-scope',
    ],
  },
  {
    id: 'build-budget-browsers',
    title: 'Build, budget and browsers',
    intro:
      'Choices about build behavior, the space a new feature may take, and which browsers stay supported.',
    itemIds: [
      'decision-back-button',
      'decision-legacy-browser-session',
      'decision-install-budget-room',
    ],
  },
  {
    id: 'first-run-phone',
    title: 'First-run and phone wording',
    intro:
      'What a new keeper sees first, and what a phone or tablet keeper is told.',
    itemIds: ['decision-ios-home', 'decision-first-run-device-card'],
  },
  {
    id: 'herd-shows',
    title: 'Herd and Shows screens',
    intro:
      'Wording and field choices on the Herd screen and the Shows and E-Legs screens.',
    itemIds: [
      'decision-herd-search-copy',
      'decision-shows-gc-eligibility-and-copy',
      'decision-shows-identity-field-placement',
      'decision-animal-empty-parent-wording',
      'decision-animal-no-copy-banner',
      'decision-animal-h1-heading',
      'decision-breeding-litter-live-count',
      'decision-breeding-second-open-pairing',
      'decision-breeding-delete-litter-kits',
      'decision-photo-viewer-caption-header',
      'decision-photo-cover-or-primary-word',
    ],
  },
  {
    id: 'tasks-screen',
    title: 'Tasks screen',
    intro:
      'Choices about which tasks show and how a task row behaves.',
    itemIds: [
      'decision-tasks-breeding-hidden',
      'decision-tasks-desktop-control-size',
      'decision-tasks-open-filter-empty-copy',
      'decision-tasks-delete-notice',
    ],
  },
  {
    id: 'dashboard-hub',
    title: 'Dashboard hub',
    intro: 'Choices about the counts, controls and doors on the Dashboard hub.',
    itemIds: [
      'decision-dashboard-kindlings-active-count',
      'decision-dashboard-task-filter-remember',
      'decision-dashboard-pedigree-calendar-doors',
    ],
  },
  {
    id: 'reports-economics',
    title: 'Reports and Economics',
    intro:
      'Choices about which reports show, what they say, and how Economics and youth-project screens read.',
    itemIds: [
      'decision-reports-catalogue-hidden-modules',
      'decision-reports-ledger-project-book-field',
      'decision-reports-mileage-export-error-presentation',
      'decision-reports-processed-harvest-scheduled-date',
      'decision-reports-hub-card-hidden-module-naming',
      'decision-reports-empty-copy',
      'decision-reports-projects-tab-youth-wording',
    ],
  },
  {
    id: 'imports-offline',
    title: 'Imports and offline',
    intro:
      'Calls about imported data, repeated imports, sweep campaigns and how offline mode behaves.',
    itemIds: [
      'decision-sweep-campaign-calls',
      'decision-import-show-fields',
      'decision-offline-outbox-drain-or-stop',
      'decision-offline-switch-stops-updates',
    ],
  },
  {
    id: 'performance-big-herd',
    title: 'Performance on a big herd',
    intro: 'Speed choices where the faster path trades against durability or what the keeper sees.',
    itemIds: [
      'decision-binder-default-in-backup',
      'decision-save-coalescing-durability',
      'decision-thumbnail-visibility-budget',
    ],
  },
  {
    id: 'pedigree-printing',
    title: 'Pedigree and printing',
    intro: 'Layout and depth choices for pedigree cards and blank print sheets.',
    itemIds: ['decision-blank-print-six-generations'],
  },
  {
    id: 'repo-gates-housekeeping',
    title: 'Repo, gates and housekeeping',
    intro:
      'Choices about repo gates, branches, prompts and old folders and branches that wait for your call.',
    itemIds: [
      'decision-soft-404-gate-direction',
      'decision-personal-branch',
      'decision-backup-branches-and-screenshot-rule',
      'decision-pedigree-branch-listing-workflow',
      'hold-release-yml-npm-ci-fallback',
      'hold-agents-md-trim',
    ],
  },
  {
    id: 'accounts',
    title: 'Accounts and secrets',
    intro:
      'One-time setup that no agent can complete: it needs your accounts, and the values must be stored as secrets rather than committed.',
    itemIds: [
      'account-android-signing',
      'account-verification-strings',
      'account-oauth-two-device-proofs',
      'account-sign-in-redirect-uris',
      'account-calendar-oauth-client-id',
    ],
  },
  {
    id: 'settings',
    title: 'Repository and policy settings',
    intro:
      'Small reads and clicks in GitHub and the repo — each one is a sentence in the owner guide. The security settings are hard: losing them can move or delete a branch or a tag.',
    itemIds: [
      'settings-about-and-branches',
      'settings-licence-notices',
      'settings-privacy-sweep',
      'settings-rotate-leaked-key',
      'settings-pedigree-advisories',
    ],
  },
  {
    id: 'devices',
    title: 'Proofs that need a device',
    intro:
      'These cannot be proven in a preview: they need an installed build, a real phone, or paper. Open-with `.json`, `.sqlite` and `.zip` were proven on hardware on 2026-11-29.',
    itemIds: [
      'device-real-device-smoke',
      'device-apk-upgrade',
      'device-galaxy-site-data-clear',
      'device-windows-exe-run',
      'device-breed-filter-phone-check',
      'proof-ios-iphone-15',
      'device-webkit-select-keyboard-recheck',
      'device-share-sheet',
      'device-calendar-final-check',
      'hold-native-backup-vault-plaintext',
      'hold-ios-host-wrapper-code',
    ],
  },
  {
    id: 'calls-nav',
    title: 'Navigation, home and Settings doors',
    intro:
      'Wording choices for the menu, shortcuts, home and Settings doors.',
    itemIds: [
      'call-n1-all-species',
      'call-n2-herd',
      'call-n3-pedigree',
      'call-n4-dashboard',
      'call-n5-bench',
      'call-n6-settings-button',
      'call-n7-settings-eyebrow',
      'call-n8-import-export',
      'call-n9-species-hub',
      'call-n10-memo',
      'call-n11-backup-section',
      'call-n12-breeding-record',
      'call-n13-tasks',
      'decision-shortcuts-phone-door',
    ],
  },
  {
    id: 'calls-import-export',
    title: 'Import/Export hub wording and backup actions',
    intro:
      'Wording and behavior choices for the Import/Export hub and backups.',
    itemIds: [
      'call-b1-calendar-review',
      'call-b2-exporters-backup',
      'call-b3-backup-meta',
      'call-b4-litter-csv',
      'call-b5-print-list',
      'call-b6-manual-backup',
      'call-b7-stored-copies',
      'call-b8-passphrase-checkbox',
      'call-b9-raw-sqlite-button',
      'call-b10-raw-sqlite-passphrase',
      'call-b11-tidy-auto-add',
    ],
  },
  {
    id: 'calls-settings',
    title: 'Settings sections and weight units',
    intro:
      'Heading and weight-unit wording choices.',
    itemIds: [
      'call-s1-species-units',
      'call-s2-appearance',
      'call-s3-calendar',
      'call-s4-storage',
      'call-s5-backup',
      'call-s6-pounds-oz',
      'call-s7-pounds-hash-oz',
      'call-s8-decimal-pounds',
      'call-s9-kilograms',
      'call-s10-grams',
    ],
  },
  {
    id: 'calls-animal-form',
    title: 'Animal form and animal record wording',
    intro:
      'Label, word and keyboard choices on the animal form and record.',
    itemIds: [
      'call-a1-save-delete',
      'call-a2-registration-editor',
      'call-a3-registration-pedigree',
      'call-a4-registration-exporter',
      'call-a5-registration-worksheet',
      'call-a6-coi',
      'call-a7-care-journal',
      'call-a8-herd-status-filter',
      'call-a9-formal-pedigree',
      'call-a10-memo-notes',
      'call-a11-owner-block-tab-order',
      'call-a12-enter-key',
      'decision-delete-animal-escape-step',
    ],
  },
  {
    id: 'calls-breeding',
    title: 'Breeding Record and task verbs',
    intro:
      'Wording choices for breeding statuses, task verbs and Breeding Record.',
    itemIds: [
      'call-r1-pregnancy-status',
      'call-r2-missed-outcome',
      'call-r3-planned-status',
      'call-r4-kindling-action',
      'call-r5-start-action',
      'call-r6-breeding-heading',
    ],
  },
  {
    id: 'calls-elegs',
    title: 'E-Legs screen',
    intro:
      'Layout and wording choices on the E-Legs screen.',
    itemIds: [
      'call-l1-archived-label',
      'call-l2-certificate-count',
      'call-l3-back-to-home',
      'call-l4-blank-certificate',
    ],
  },
  {
    id: 'calls-exports',
    title: 'Data exports with no screen',
    intro:
      'Decisions about data with no screen or CSV column.',
    itemIds: [
      'call-d1-cull-kind-column',
    ],
  },
  {
    id: 'calls-desktop-look',
    title: 'Desktop look across the app',
    intro:
      'Contrast and control-size choices for desktop widths.',
    itemIds: [
      'call-k1-soft-border-contrast',
      'call-k2-desktop-control-size',
    ],
  },
  {
    id: 'calls-prompts-engines',
    title: 'Prompt, engine and standing checks',
    intro:
      'Choices about prompt claims, standing checks and the engine repo.',
    itemIds: [
      'call-e1-prompt-purge-claim',
      'call-e2-remove-audit-budget',
      'call-e3-engine-contributing',
      'call-e4-engine-pin-check',
      'call-e5-engine-version-bump',
    ],
  },
]);

export const HUMAN_REGISTER_SECTIONS: readonly HumanRegisterSection[] = Object.freeze(
  REGISTER_SECTION_DEFS.map((section) => ({
    id: section.id,
    title: section.title,
    intro: section.intro,
    items: Object.freeze(
      section.itemIds.map((id) => {
        const item = ALL_REGISTER_ITEMS.find((entry) => entry.id === id);
        if (!item) throw new Error(`Owner register section ${section.id} names unknown row ${id}`);
        return item;
      })
    ),
  }))
);

/** Every row, in display order. */
export const HUMAN_REGISTER_ITEMS: readonly HumanRegisterItem[] = Object.freeze(
  HUMAN_REGISTER_SECTIONS.flatMap((section) => section.items)
);

/** Rows whose next step is yours, with the tier the reader needs first. */
export const HUMAN_REGISTER_OPEN_ITEMS: readonly HumanRegisterItem[] = Object.freeze([
  ...HUMAN_REGISTER_ITEMS,
]);

/** The hard rows: work that stops, or can lock the owner out. */
export const HUMAN_REGISTER_HARD_ITEM_IDS: readonly string[] = Object.freeze(
  HUMAN_REGISTER_ITEMS.filter((item) => item.tier === 'hard').map((item) => item.id)
);

/** The soft rows: decisions and proofs that never block a build. */
export const HUMAN_REGISTER_SOFT_ITEM_IDS: readonly string[] = Object.freeze(
  HUMAN_REGISTER_ITEMS.filter((item) => item.tier === 'soft').map((item) => item.id)
);
