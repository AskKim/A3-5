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
 * The single source of the owner's queue, rendered by `HumanAttentionRegisterPage` under Admin and
 * checked for currency by `scripts/verify-human-register.ts` (`npm run verify:human-register`).
 * `.github/workflows/release.yml` prints the open rows from `scripts/print-owner-queue.ts` and never
 * blocks on them.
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
export interface HumanRegisterEvidence {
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
export const HUMAN_REGISTER_REVIEWED_ON = '2026-12-21';

export const HUMAN_REGISTER_SECTIONS: readonly HumanRegisterSection[] = Object.freeze([
  {
    id: 'release',
    title: 'Before the release',
    intro:
      'The release row that must be a person is the press itself. The rest are proofs and decisions: they never stop a build, and the release workflow prints every open row and continues.',
    items: [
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
            path: 'prompts/preflight/uni/run/release-check.md',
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
            path: 'prompts/preflight/uni/run/release-check.md',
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
    ],
  },
  {
    id: 'decisions',
    title: 'Decisions only you can make',
    intro:
      'These are choices, not chores. Each one changes behaviour or commits the project to something, so no agent can settle it for you — and none of them breaks a build while it is open.',
    items: [
      {
        id: 'decision-soft-404-gate-direction',
        title: 'Decide whether the soft-404 gate change stands',
        summary:
          'The indexability check for the not-found page used to demand a client-side redirect to the app. It now forbids a redirect and demands the page say the address and the switched-off screen in words. The redirect was the defect — it sent a wrong address to the hub with no explanation — but a gate changed direction without your sign-off.',
        action:
          'Read `scripts/verify-indexability.ts` and the F1 section of `docs/agent/reports/FRONT_END_CRAWL.md`, then keep the new rule or ask for the old one back.',
        doneWhen: 'You have accepted the new rule, or the page redirects again and the check demands that.',
        tier: 'soft',
        evidence: [
          {
            path: 'scripts/verify-indexability.ts',
            contains: 'redirects automatically instead of explaining the address',
          },
          { path: 'docs/agent/reports/FRONT_END_CRAWL.md', contains: 'One gate line moved' },
        ],
        note: 'The plan row that recorded the change was deleted with its plan when all four rows landed, so the crawl page is the record.',
      },
      {
        id: 'decision-back-button',
        title: 'Choose the Android back-button behaviour',
        summary:
          'Android 13+ changed how the back gesture is delivered, and the current target SDK defaults the new flag on — which silently turns today’s back handling into a registered-handler-only path on newer phones.',
        action:
          'Set `enableOnBackInvokedCallback` explicitly and test back navigation on a real device, or migrate the WebView host to the registered-handler model.',
        doneWhen: 'The manifest states a deliberate value and a device test confirms back behaves as intended.',
        tier: 'soft',
        evidence: [{ path: 'android-wrapper/app/src/main/AndroidManifest.xml', contains: 'android:exported' }],
      },
      {
        id: 'decision-licence',
        title: 'Settle the framework licence before extraction',
        summary:
          'The shared engine is AGPL-3.0-or-later today, and every adopter inherits that. Change it before strangers build on it, not after.',
        action: 'Decide the licence the extracted engine will ship under, and record the decision with the extraction work.',
        doneWhen: 'The extraction milestone starts with the licence already chosen.',
        tier: 'soft',
        evidence: [{ path: 'docs/agent/rules/ENGINE_REPO_SETUP.md', contains: 'licence' }],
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
        id: 'decision-v3-tag-start-gate',
        title: 'Say whether the alpha.3 release meets the V3 tag start gate',
        summary:
          'The after-tag tidy plan says no row starts until the V3 tag is cut and the tag commit is on main, and the tag is Kim’s call alone. On 2026-12-21 at 01:27 CST the release v0.1.0-alpha.3 was published on AskKim/Pedigree from tag v0.1.0-alpha.3 at commit baadeb22, while AskKim/A3-5 has no tags. Say which repository’s tag the gate means and whether the 37 tag-gated open plan rows may start.',
        action:
          'Say whether the AskKim/Pedigree tag v0.1.0-alpha.3 satisfies the start gate, or name the tag or commit AskKim/A3-5 needs. Then write the tag commit in the state page of the first row that starts.',
        doneWhen:
          'The answer is recorded, the start-gate rows say whether work may start, and the tag commit and date are written down.',
        tier: 'soft',
        evidence: [
          {
            path: 'docs/agent/state/AFTER-TAG-TIDY-ARCHIVE-2026-12-21.md',
            contains: 'The owner waived the V3 tag start gate for this run',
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
        id: 'decision-browser-middle-band',
        title: 'Confirm the out-of-date warning stays below the CSS baseline',
        summary:
          'On 2026-12-03 you decided to keep the warning floor where it is: Safari 15, Chrome 95, Firefox 102. A browser in the band between that floor and the CSS baseline is told it is current while some generated styles may not apply. The gate records that gap rather than closing it.',
        action:
          'Read the acknowledged gap in `scripts/verify-browser-floor.ts` and confirm the 2026-12-03 decision, or say the warning floors should rise to Safari 16.4, Chrome 111 and Firefox 128 — which drops the older browsers you still support into "outdated".',
        doneWhen: 'The decision is confirmed as recorded, or replaced, and `npm run verify:browser-floor` is green.',
        tier: 'soft',
        evidence: [{ path: 'scripts/verify-browser-floor.ts', contains: 'keep the degraded band' }],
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
          'Conflict-supersede wording, the CSV locale for a lone dot triplet, weight round-trip exactness, and what a permission-less write 403 means each change visible behaviour for real records.',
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
          'Kim ruled on 2026-12-17 that Admin and Developer must stay reachable offline and after an update, so their six rescue chunks are now precached under measured raised ceilings (keeper 4,639 KiB / 133 entries, dev preview 4,935 KiB / 137 entries). The wider question stays: the install budget had no slack and the import summary queued as W3 needs 2,947 B for its own chunk, so say what room a new feature gets.',
        action:
          'Say what the rule should be: a cut somewhere else before a feature lands, a lower ceiling that every feature must fit inside, or a stated size of room a feature may take. No agent can pick this, because each answer changes what the app promises offline.',
        doneWhen:
          'The rule is written down beside the budget note, and the next feature is measured against it instead of against a ceiling that is already full.',
        tier: 'hard',
        evidence: [
          { path: 'scripts/chunk-budget.json', contains: '"precacheKiB": 4639' },
          { path: 'docs/app/admin/IPHONE_UPDATE_PAGE_NOT_FOUND_2026-12-17.md', contains: 'Kim ruled on 2026-12-17' },
        ],
      },
      {
        id: 'decision-lean-build-trial-gate',
        title: 'Say what the lean build’s trial gate is',
        summary:
          'The pull request that adds AGENTS.md §5.5 defers the lean-build split "until Kim says the trial gate is met", and nothing in the tree says what that gate is. The deferral cannot end while the gate has no definition.',
        action:
          'Say what the trial gate is, or give the deferral a test the repo states in §5.5. Until then the rule names a gate no reader can find.',
        doneWhen: 'The trial gate is defined in one place, or §5.5 no longer names one.',
        tier: 'soft',
        evidence: [
          { path: 'docs/archive/agent/PR_REVIEW_27_AND_31.md', contains: 'trial gate is met' },
          { path: 'docs/archive/agent/PR_REVIEW_27_AND_31.md', contains: 'The lean build is not in scope' },
        ],
      },
      {
        id: 'decision-w7-helper-bodies',
        title: 'Pick the winning body for the 34 doubled helper names',
        summary:
          'Thirty-four helper names are defined in two files with different bodies, and the pass measured the worst of them: parseDollarsToCents is 6 lines in one file and 5 in the other, safeNonNegNumber 6 and 10, getTouchMetrics 9 and 11. Merging two different bodies changes behaviour by definition, so only you can rule.',
        action:
          'For each of the 34 names, say which body wins, or say the two stay apart. A ruling per budget area is enough if that is easier than per name.',
        doneWhen: 'Every doubled name has a ruling recorded, and row W7 of the plan says what it was.',
        tier: 'soft',
        note: 'Raised by the 2026-12-13 spaghetti-audit shape pass.',
        evidence: [
          {
            path: 'docs/app/admin/spaghetti-w6-coat-explorer-allele-options.md',
            contains: "W7: wait on the owner's choice",
          },
          { path: 'src/components/JudgeNotebookScreen.tsx', contains: 'parseDollarsToCents' },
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
        note: 'Raised by the 2026-12-13 keeper walk, row 21 of docs/agent/reports/WALK_FINDINGS.md.',
        evidence: [
          { path: 'docs/agent/reports/WALK_FINDINGS.md', contains: 'JS heap limit' },
          { path: 'src/engine/primitives/deviceCapabilityTiers.ts', contains: 'JS heap limit' },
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
        id: 'decision-shows-delete-confirm',
        title: 'Decide how deleting a show asks first and says what goes',
        summary:
          'On Shows & Events the trash icon has no visible label and no confirmation. One click deletes the show, its awards, judge notes and show-earned legs, and the only notice is “Show removed.” The 2026-12-15 keeper walk lost a BOB award, a judge and a show leg this way and was never told what the delete would take.',
        action:
          'Say whether deleting a show must ask for confirmation, name everything it will remove (awards, judge notes, show legs, certificates), or be undoable.',
        doneWhen: 'The Shows list either asks and names what goes with the show, or the finding page records that one-click delete is accepted.',
        tier: 'soft',
        note: 'Raised by the 2026-12-15 Shows, awards and legs keeper walk.',
        evidence: [
          { path: 'src/components/speciesDashboard/SpeciesShowsList.tsx', contains: 'onDeleteShow(s.id)' },
          { path: 'docs/app/admin/KEEPER_WALK_SHOWS_AWARDS_AND_LEGS_2026-12-15.md', contains: 'decision-shows-delete-confirm' },
        ],
      },
      {
        id: 'decision-shows-legs-count-rule',
        title: 'Settle the leg count rule and the double count between Show Results and E-Legs',
        summary:
          'E-Legs says legs are “the highest of the imported count, show legs and logged legs”, but the store increments Animal.legsCount for a care-log leg and applies another delta for a show result leg, so the max sees an additive field. One leg dated Dec 20 with the same judge and cert, entered on a show result and logged in E-Legs, showed 2/3 legs to GC. Care-log legs also never count as judges or certificate numbers.',
        action:
          'Decide whether a leg logged in Show Results and via Log a leg is one leg or two, whether care-log legs count for judges, and which field/rule computes the displayed leg count; then make the store and the E-Legs sentence agree.',
        doneWhen: 'One documented rule decides the count and both screens show the same number for one leg recorded both ways.',
        tier: 'soft',
        note: 'Raised by the 2026-12-15 Shows, awards and legs keeper walk.',
        evidence: [
          { path: 'src/domain/showResults.ts', contains: 'const effectiveLegs = Math.max(' },
          { path: 'docs/app/admin/KEEPER_WALK_SHOWS_AWARDS_AND_LEGS_2026-12-15.md', contains: 'decision-shows-legs-count-rule' },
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
        id: 'decision-shows-elegs-door-and-certificate-entry',
        title: 'Decide who owns the herd E-Legs door and whether a certificate may enter an animal in a show',
        summary:
          'Turning on e-legs alone left the Herd with no E-Legs button; the button used to live behind the separate hidden leg-entry stub, which was retired in 56b6e153e so e-legs owns both the screen and the button (MODULE_FIELD_HOMES.md). Separately, E-Legs Add certificate defaulted to sortedShows[0] when the animal was not entered in any show, said “slots left for this animal at this show”, and saving the photo silently added the animal to the show string (fixed in 56b6e153e).',
        action:
          'Confirm the Herd E-Legs button stays owned by e-legs (leg-entry is retired) and that Add certificate may pick only entered shows; both changes landed in 56b6e153e.',
        doneWhen: 'A keeper who turns on the E-Legs module can reach it from the Herd, and the certificate form either refuses unentered shows or states the entry change.',
        tier: 'soft',
        note: 'Raised by the 2026-12-15 Shows, awards and legs keeper walk.',
        evidence: [
          { path: 'src/components/HerdScreen.tsx', contains: 'LegEntryButton' },
          { path: 'src/components/ELegsScreen.tsx', contains: 'Enter this animal in a show before adding a certificate.' },
          { path: 'docs/app/admin/KEEPER_WALK_SHOWS_AWARDS_AND_LEGS_2026-12-15.md', contains: 'decision-shows-elegs-door-and-certificate-entry' },
        ],
      },
      {
        id: 'decision-shows-module-routes-address',
        title: 'Decide whether Shows and E-Legs screens should change the address bar',
        summary:
          'The Shows & Events screen keeps the URL /dashboard/ and E-Legs keeps /herd/, so reloading E-Legs opened the Herd and a keeper cannot bookmark either screen.',
        action:
          'Say whether shows and e-legs should be deep-linkable routes with their own address (or accepted as in-place screens that return to the parent on reload).',
        doneWhen: 'The route behaviour is recorded, and if addressable, both screens survive a reload at their own address.',
        tier: 'soft',
        note: 'Raised by the 2026-12-15 Shows, awards and legs keeper walk.',
        evidence: [
          { path: 'src/components/routes/shows.tsx', contains: "id: 'shows'" },
          { path: 'docs/app/admin/KEEPER_WALK_SHOWS_AWARDS_AND_LEGS_2026-12-15.md', contains: 'decision-shows-module-routes-address' },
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
        id: 'decision-herd-bulk-delete-honesty',
        title: 'Say what bulk delete removes and that a named stub stays in Archived',
        summary:
          'On the Herd screen, ticking animals and pressing Delete Selected then Confirm Delete asks no question and names nothing that goes with them. After confirming, the toast says “Zed is gone for good. … Kits keep a marker.” while the same Zed with name, tattoo, breed and status still appears in Archived as a stub (DEF-DEL-INUSE). A keeper is told the animal is gone and then sees it in the Archived list.',
        action:
          'Decide what bulk delete does with the record stub (keep it, mark it as deleted, or remove it) and make the confirm step and the toast say what is removed and what stays in plain words.',
        doneWhen:
          'The confirm step, the post-delete toast and the Archived list tell the keeper the same story about a deleted animal.',
        tier: 'soft',
        note: 'Raised by the 2026-12-15 Herd screen keeper walk.',
        evidence: [
          { path: 'src/hooks/workspaceStore/useAnimalsCrud.ts', contains: 'Kits keep a marker.' },
          { path: 'docs/app/admin/KEEPER_WALK_HERD_2026-12-15.md', contains: 'decision-herd-bulk-delete-honesty' },
        ],
      },
      {
        id: 'decision-herd-archive-restore-controls',
        title: 'Decide when Move to Archived and Restore to Active apply to a selection',
        summary:
          'The Herd bulk bar shows both Move to Archived and Restore to Active in every scope. Pressing Restore to Active on an active animal says “Restored 1 animal back to Active herd.” and changes nothing. The store also skips a finished hard cull on restore without saying so, while the toast still counts it.',
        action:
          'Decide whether each button appears only when it can act on the ticked animals, or stays and refuses in words when it cannot; and make the store report a skipped hard cull.',
        doneWhen:
          'A button is either absent or honest for every ticked selection, and the toast matches what changed.',
        tier: 'soft',
        note: 'Raised by the 2026-12-15 Herd screen keeper walk.',
        evidence: [
          { path: 'src/components/herd/HerdBulkActionBar.tsx', contains: 'Restore to Active' },
          { path: 'docs/app/admin/KEEPER_WALK_HERD_2026-12-15.md', contains: 'decision-herd-archive-restore-controls' },
        ],
      },
      {
        id: 'decision-herd-for-sale-control-owner',
        title: 'Say where a keeper marks an animal for sale while pedigree-cards is hidden',
        summary:
          'Mark Available For Sale is rendered only inside the hidden pedigree-cards module, so a keeper build has no control to set forSale. The Herd toolbar and row still read forSale and render the For Sale chip, badge and catalog for imported or restored data, but a keeper cannot create that state.',
        action:
          'Decide whether the sale marking belongs to a staying module or screen, and what the Herd should show while the only control lives in a hidden module.',
        doneWhen:
          'A keeper can either mark an animal for sale on a shipping screen, or the Herd no longer offers a state a keeper cannot set.',
        tier: 'soft',
        note: 'Raised by the 2026-12-15 Herd screen keeper walk.',
        evidence: [
          { path: 'src/components/AnimalEditorModal.tsx', contains: "isAppRouteEnabled('pedigree-cards')" },
          { path: 'docs/app/admin/KEEPER_WALK_HERD_2026-12-15.md', contains: 'decision-herd-for-sale-control-owner' },
        ],
      },
      {
        id: 'decision-herd-search-copy',
        title: 'Settle the Herd search hint, field list and no-match sentence',
        summary:
          'The search box shows “Name, ID, breed…”, its accessible name is “Search Rabbit by name, Ear Tattoo, breed, variety, or cage”, and it also matches registration number, Grand Champion number and the internal record id. A search with no match says “No rabbit records match this filter.”, and Clear Search clears the text only, so a pressed chip can keep the list empty after it.',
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
        id: 'decision-herd-backup-alert-above-list',
        title: 'Decide whether the backup alert sits above the Herd list on a phone',
        summary:
          'On the Herd screen at 390 the “No external backup exported yet” alert with Save to Vault, Open Backups and Snooze 24h fills about 170 px above the toolbar, and the saved toast sits under it, so the first list row starts below the fold and a no-match Clear Search button starts behind the fixed bottom bar until the page is scrolled. At 1280 the first row is visible on open.',
        action:
          'Decide whether the backup alert stays above every screen, becomes a compact strip on phones, or moves below the Herd toolbar/list.',
        doneWhen:
          'A fresh keeper at 390 sees the first Herd row and the no-match Clear Search button without scrolling past the alert.',
        tier: 'soft',
        note: 'Raised by the 2026-12-15 Herd screen keeper walk; the alert component belongs to the shell, not the Herd screen.',
        evidence: [
          { path: 'src/domain/backupStatus.ts', contains: 'No copy saved off this device yet' },
          { path: 'docs/app/admin/KEEPER_WALK_HERD_2026-12-15.md', contains: 'decision-herd-backup-alert-above-list' },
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
          'On Economics → Add Expense / Income at 390, with both youth modules off the ledger entry modal still shows “Link 4-H / FFA Project Book (optional)” with only None in the select. It also lists every saved project book without filtering by `youth-4h-books` or `youth-ffa-books`, so a book from a hidden organisation would still be offered.',
        action:
          'Decide whether the modal hides the project-book field when both youth modules are off, and whether its options are filtered by the active youth organisation.',
        doneWhen:
          'The ledger entry modal shows only the active youth organisations’ books, or hides the field when neither youth module is on.',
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
          'On Economics → Mileage & Tax Log at 390, a failed Export Tax CSV raises the global “Background Task Did Not Finish / Error: … — Open Diagnostics” alert instead of an inline action notice like the ledger and processing exports. `MileageTaxPanel.tsx` does not wrap `handleExportCsv` in a local error handler.',
        action:
          'Decide whether the failed export uses the screen’s inline action notice or the diagnostics alert is the documented behaviour, and choose the failure copy.',
        doneWhen:
          'A failed Mileage CSV export either shows an inline action notice in wording you chose or the findings page records that the diagnostics alert is accepted.',
        tier: 'soft',
        note: 'Raised by the 2026-12-15 Reports and Economics keeper walk.',
        evidence: [
          {
            path: 'src/components/MileageTaxPanel.tsx',
            contains: 'const handleExportCsv = async () =>',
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
        title: 'Decide the ProjectsTab words when only one youth organisation is on',
        summary:
          'On Economics → Projects, with only one youth organisation on, ProjectsTab names both organisations in its empty heading (“No 4-H or FFA Project Record Books Yet”) and its button (“New 4-H / FFA Book”).',
        action:
          'Decide whether the empty heading and the button name only the active youth organisation.',
        doneWhen:
          'The ProjectsTab heading and button name only the youth organisation whose switch is on.',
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
        id: 'decision-misc-staging-folders',
        title: 'Say whether to delete or archive the five old staging folders',
        summary:
          'The public `AskKim/staging` staging shelf holds five stale folders: `staging/after-tag-tidy-2026-12-15`, `cold-start-page-2026-12-15`, `jogger-lines-2026-12-15`, `windows-workorder-rebuild-2026-12-15` and `resume-briefs-2026-12-16`. The docs-move inventory marks them UNCLEAR because the staging rule does not cover them.',
        action:
          'Say whether to delete the five folders from `AskKim/staging` or archive them in `AskKim/buffy`. No agent moves or deletes them until you choose.',
        doneWhen: 'The five folders are deleted or archived in `AskKim/buffy` as you chose.',
        tier: 'soft',
        note: 'Raised by the 2026-12-17 docs-move inventory.',
        evidence: [
          {
            path: 'docs/app/admin/DOCS_MOVE_INVENTORY_2026-12-17.md',
            contains: 'all UNCLEAR: staging shelf rule does not cover it',
          },
          {
            path: 'docs/app/admin/DOCS_MOVE_INVENTORY_2026-12-17.md',
            contains: 'an archive in `AskKim/buffy`',
          },
        ],
      },
      {
        id: 'decision-backup-branches-and-screenshot-rule',
        title: 'Say whether to keep or delete the two A3-5 backup branches',
        summary:
          'Two backup branches wait on your call: `backup/nightly-upkeep-state` and `backup/screenshots-before-cleanup-2026-12-16`. Your 2026-12-16 screenshot cleanup rule: keep only images a current page or the app uses; findings do not count; unused images go after about 24 hours; `export/`, `import/`, `upload/` and `old/` stay untouched.',
        action:
          'Say keep or delete for `backup/nightly-upkeep-state` and `backup/screenshots-before-cleanup-2026-12-16`. No agent deletes either branch until you choose.',
        doneWhen: 'Each backup branch is kept or deleted as you chose.',
        tier: 'soft',
        note: 'Raised by the 2026-12-17 register reconciliation.',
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
        id: 'decision-dependabot-dev-dependencies-branch',
        title: 'Keep or dismiss the old Dependabot dev-dependencies branch',
        summary:
          'The branch `dependabot/npm_and_yarn/dev-dependencies-9c83fea29e` still exists on `origin` in AskKim/A3-5. The 2026-12-19 branch triage left it for Kim: keep it or dismiss it. It is a small decision, not urgent.',
        action:
          'Say keep or dismiss for `dependabot/npm_and_yarn/dev-dependencies-9c83fea29e`. No agent deletes or dismisses it until you choose.',
        doneWhen: 'The branch is kept or dismissed as you chose.',
        tier: 'soft',
        note: 'Raised by the 2026-12-19 branch triage; the branch lives on the remote, so the only in-repo record is the wire entry it came from.',
        evidence: [
          {
            path: 'docs/agent/team/wire/chats.md',
            contains: 'Owner decides the old Dependabot dev-dependencies branch',
          },
        ],
      },
      {
        id: 'decision-master-prompt-plan-lifecycle-line',
        title: 'Sign or drop the held Plan Lifecycle line for the master prompt',
        summary:
          'A rewritten Plan Lifecycle line for prompts/master_system_prompt.md was proposed on 2026-12-20 as MASTER-PROMPT-LINE-32-1. It edits the master system prompt, so it is held off main until you sign it. Three old failed-* branches still carry the same edit; the cleanup job cannot delete them because their patch is not on main. Nothing in the master prompt changes until you answer.',
        action:
          'Read the proposed line in prompts/master_system_prompt.md on the branch failed-!0-fc94ce18e (same edit as on failed-!0-0458d0f22 and failed-!0-4fb8be2a1; quote the branch names in the shell) and say yes to land it or no to drop it.',
        doneWhen:
          'You said yes or no; the line is landed with your sign-off, or the old failed branches may be cleaned up.',
        tier: 'soft',
        note: 'Moved from Bo\'s task list 2026-12-21, found while triaging the failed-branch pile.',
        evidence: [
          {
            path: 'prompts/master_system_prompt.md',
            contains: '**Plan Lifecycle (Delete on Wrap-Up):**',
          },
          {
            path: 'docs/agent/team/wire/bo.md',
            contains: 'Moved two owner calls from Bo\'s task list into the human queue',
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
        id: 'decision-repeat-import-duplicate-skip',
        title: 'Decide the repeat-import duplicate-skip matching rule',
        summary:
          'Repeat imports in the calendar import currently skip only rows repeated inside the same import. Decide how a row matches an animal or breeding already saved: same species, sire and dam (name or ID) and bred date, and whether own-CSV rows with blank tattoo or birth date may match by exact name even when the name repeats (`ICS-RT-11`, `ICS-RT-12`).',
        action:
          "Write the matching rule in the register item's terms so both rows can be built.",
        doneWhen:
          "The rule is written in the register item's terms and the two rows can be built.",
        tier: 'soft',
        evidence: [
          {
            path: 'docs/agent/state/OWNER-CALLS-2026-12-21.md',
            contains:
              '### 1. Repeat imports: duplicate-skip matching (`ICS-RT-11`, `ICS-RT-12`)',
          },
        ],
      },
      {
        id: 'decision-csv-conflict-default',
        title: 'Decide the CSV conflict default: current herd value or incoming value',
        summary:
          'When an imported CSV row matches an animal already in the herd, choose whether each conflicting field starts on the current herd value or the incoming file value. Weight and notes keep their own current defaults unless Kim says otherwise (`CSV-IMPORT-CLICKS-1`).',
        action:
          'Set the starting default for each conflicting CSV field and record it so the conflict controls can say which value they start on.',
        doneWhen:
          'The default is recorded and the CSV conflict controls say which value they start on.',
        tier: 'soft',
        evidence: [
          {
            path: 'docs/agent/state/OWNER-CALLS-2026-12-21.md',
            contains: '### 2. CSV conflict default (`CSV-IMPORT-CLICKS-1`)',
          },
        ],
      },
      {
        id: 'decision-pedigree-card-text',
        title: 'Decide the Pedigree card layout at 390 and 1280',
        summary:
          "At 390 px, Pedigree cards cut 21 lines on 14 of 15 cards. Choose either wrapping long names and details in the current two-column cards (taller cards) or one full-width card per row on the phone; the 1280 desktop layout is also Kim's call (`PEDIGREE-CARD-TEXT-1`). No code changes until she picks.",
        action:
          'Choose wrapping or one full-width card per row at 390 px, and the 1280 desktop layout. No code changes until you pick.',
        doneWhen:
          'The card layout choice is recorded and the layout work can start.',
        tier: 'soft',
        evidence: [
          {
            path: 'docs/agent/state/PEDIGREE-CARD-TEXT-2026-12-21.md',
            contains: "A taller card or a longer phone list is Kim's call.",
          },
        ],
      },
      {
        id: 'decision-engine-package-name',
        title: 'Say whether the engine package name stays `@askkim/pedigree-engine` before an npm release',
        summary:
          'The draft engine manifest carries `@askkim/pedigree-engine`, and `scripts/verify-framework-manifest.ts` fails on any other name. The repository names are part of creating the engine and starter repositories; the package name inside the engine repository is separate, and an npm `@askkim/...` release stays deferred and is the owner’s choice. Repo creation is covered by `settings-owner-created-repos`.',
        action:
          'Say whether the engine package keeps the name `@askkim/pedigree-engine`, or name the package you want. The draft manifest and the manifest gate follow your answer before any npm release.',
        doneWhen:
          'The engine package name is confirmed or changed in the draft manifest, and any npm release can use it.',
        tier: 'soft',
        note:
          'Raised by Casey’s task list in `AskKim/buffy` `agent/per-assistant/casey/tasks.md` via Kim. `docs/agent/rules/ENGINE_REPO_SETUP.md` names the repo names as the owner’s choice and an npm release as deferred.',
        evidence: [
          {
            path: 'docs/agent/rules/ENGINE_REPO_SETUP.md',
            contains: "an npm `@askkim/...` release stays deferred and is the owner's choice.",
          },
          {
            path: 'src/engine/package.framework.json',
            contains: '"name": "@askkim/pedigree-engine"',
          },
        ],
      },
      {
        id: 'decision-bench-date-label',
        title: 'Name the Bench date field',
        summary:
          'The Bench entry form labels its date field with a word Kim does not accept. The page asks for one plain name for that field. The proposed name is "Entry date" (TERMS-BENCH-1). No code changes until Kim picks.',
        action:
          'Name the Bench date field. The proposed name is "Entry date"; say the word you want and the label work can start.',
        doneWhen: 'The field name is chosen and the label work can start.',
        tier: 'soft',
        evidence: [
          { path: 'docs/agent/findings/TERMS-TWO-NAMES-2026-12-21.md', contains: 'TERMS-BENCH-1' },
        ],
      },
      {
        id: 'decision-zoom-leftovers',
        title: 'Decide the two zoom leftovers at 390 px',
        summary:
          'Two zoom items are left after the 2026-12-21 reflow work. The Add Rabbit Weight hint clips at 1280 and 400 percent zoom, and the 390 px widths (195 and 98 CSS px) are narrower than the 320 px reflow width, so 9 clips show at 200 percent zoom and 35 at 400 percent. Kim decides which of the two to fix and which to accept (ZOOM-CLIP-320-1).',
        action:
          'Say which zoom leftover to fix and which to accept: the Add Rabbit Weight hint at 1280 and 400 percent zoom, or the 390 px widths at 200 and 400 percent zoom.',
        doneWhen: 'Both zoom leftovers have a decision and the chosen one has a work row.',
        tier: 'soft',
        evidence: [
          {
            path: 'docs/agent/state/ZOOM-CLIP-320-2026-12-21.md',
            contains:
              'The 390 px widths (195 and 98 CSS px) are narrower than the 320 px reflow width',
          },
        ],
      },
    ],
  },
  {
    id: 'accounts',
    title: 'Accounts and secrets',
    intro:
      'One-time setup that no agent can complete: it needs your accounts, and the values must be stored as secrets rather than committed.',
    items: [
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
        id: 'account-search-console',
        title: 'Verify the site in Google Search Console',
        summary:
          'The crawl audit scores verification and monitoring at 2 out of 10, and no amount of code moves that number: the property has to be claimed by you. Absorbs HUM-11.',
        action:
          'Verify the live property with DNS or the meta element the build emits from `GOOGLE_SITE_VERIFICATION`, submit the 12-URL sitemap, and read the status back as Success.',
        doneWhen: 'Search Console shows the property verified and the sitemap status Success.',
        tier: 'soft',
        note: 'HUM-11, the crawl-verification row, is now split between this row and `account-bing`.',
        evidence: [
          { path: 'prompts/preflight/uni/reports/crawl-audit.md', contains: 'account-search-console' },
        ],
      },
      {
        id: 'account-bing',
        title: 'Verify the site in Bing Webmaster Tools',
        summary:
          'The same crawl dimension counts Bing as well as Google; an unverified property is 2 out of 10 for both.',
        action:
          'Verify the property with DNS, `msvalidate.01` or `BingSiteAuth.xml`, and submit the same 12-URL sitemap.',
        doneWhen: 'Bing reports the property verified and the sitemap accepted.',
        tier: 'soft',
        evidence: [
          { path: 'prompts/preflight/uni/reports/crawl-audit.md', contains: 'account-search-console' },
        ],
      },
      {
        id: 'account-verification-strings',
        title: 'Supply the search-engine verification strings',
        summary:
          'The indexability gate injects the Google and Bing verification tags, writes the Bing auth file and the IndexNow key file, all from repository secrets at build time, so no value ever lives in the tree.',
        action:
          'Add `GOOGLE_SITE_VERIFICATION`, `BING_SITE_VERIFICATION` and `INDEXNOW_KEY` under repository Settings → Secrets and variables → Actions, then run the Release workflow or Deploy to GitHub Pages, which pass them into the build. Never commit the values or paste them into a chat.',
        doneWhen:
          'A build with the secrets present carries both meta tags and the Bing auth file, and `npm run verify:indexability` stays green.',
        tier: 'hard',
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
          { path: 'src/utils/googleCalendarClient.ts', contains: 'redirect_uri' },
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
    ],
  },
  {
    id: 'settings',
    title: 'Repository and policy settings',
    intro:
      'Small reads and clicks in GitHub and the repo — each one is a sentence in the owner guide. The security settings are hard: losing them can move or delete a branch or a tag.',
    items: [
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
        id: 'settings-owner-created-repos',
        title: 'Create the standalone `engine` and `starter` repositories',
        summary:
          'The V4 extraction writes into two repositories that do not exist yet: `engine` and `starter`. The plan stops at C2/C5 until you create them and give their URLs.',
        action:
          'Create an empty `engine` repository and an empty `starter` repository under your account, then write both URLs into `AskKim/staging/plans/handoff-v4-boot-lock-shims-and-cutover.yaml`.',
        doneWhen: 'Both repositories exist with their URLs recorded in the plan.',
        tier: 'hard',
        note: 'Absorbs the C2 and C5 owner gates in `handoff-v4-boot-lock-shims-and-cutover`.',
        evidence: [
          {
            path: 'docs/agent/rules/ENGINE_REPO_SETUP.md',
            contains: 'Create both empty repositories now',
          },
        ],
      },
    ],
  },
  {
    id: 'devices',
    title: 'Proofs that need a device',
    intro:
      'These cannot be proven in a preview: they need an installed build, a real phone, or paper. Open-with `.json`, `.sqlite` and `.zip` were proven on hardware on 2026-11-29.',
    items: [
      {
        id: 'device-real-device-smoke',
        title: 'Real-device smoke, offline reload and print',
        summary:
          'Touch sizing, airplane-mode reload and PDF pagination are exactly the things a desktop preview cannot catch. Absorbs HUM-3.',
        action:
          'Install on a phone, use the main screens in airplane mode after one online load, export and re-import a backup, then print a pedigree to PDF.',
        doneWhen: 'Offline load works, the backup round-trips cleanly, the PDF is readable with nothing cut off, and the buttons are comfortable.',
        tier: 'soft',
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
            path: 'src/utils/useKeyboardInset.ts',
            contains: 'Safari ignores that meta: the layout viewport keeps its full height',
          },
          {
            path: 'docs/agent/findings/CODE_REVIEW_IMAGES_2026-12-20.md',
            contains: 'WEBKIT_SELECT_AND_VIEWPORT_2026-12-16.md',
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
    ],
  },
]);

/** Every row, in display order. */
export const HUMAN_REGISTER_ITEMS: readonly HumanRegisterItem[] = Object.freeze(
  HUMAN_REGISTER_SECTIONS.flatMap((section) => section.items)
);

/** The ids the checkboxes write, for pruning a stored list written by an older version. */
export const HUMAN_REGISTER_ITEM_IDS: readonly string[] = Object.freeze(
  HUMAN_REGISTER_ITEMS.map((item) => item.id)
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
