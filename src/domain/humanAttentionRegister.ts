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
 *   - `soft` — a decision, preference, device proof, human test, privacy sweep or deferred review.
 *     It matters, but work can continue around it and nothing breaks.
 *
 * Sign-off lives here, not in a second file: `status` is `open` or `signed-off`, and a signed row
 * carries `signedOffAt`, `signedOffBy` and usually a `note` copied from the retired
 * `docs/human-ack-signoffs.json`. The `HUM-*` ids in those notes are the old checklist's ids, kept
 * so a reader can trace one to its register row.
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

/** `open` until a person records the sign-off on the row itself. */
export type HumanRegisterStatus = 'open' | 'signed-off';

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
  /** `open`, or `signed-off` once a person recorded it below. */
  readonly status: HumanRegisterStatus;
  /** UTC ISO stamp of the sign-off, present only on a signed row. */
  readonly signedOffAt?: string;
  /** Who signed it, present only on a signed row. */
  readonly signedOffBy?: string;
  /** The sign-off record, or where the row came from. */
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
export const HUMAN_REGISTER_REVIEWED_ON = '2026-12-09';

export const HUMAN_REGISTER_SECTIONS: readonly HumanRegisterSection[] = Object.freeze([
  {
    id: 'release',
    title: 'Before the release',
    intro:
      'The release row that must be a person is the press itself. The rest are proofs and decisions: they never stop a build, and the release workflow prints every open row and continues.',
    items: [
      {
        id: 'release-human-testing',
        title: 'Exercise the 40 module surfaces yourself',
        summary:
          'The chart marks 40 modules as automated-tested, and not one has been through human testing yet — the suites are the only evidence so far.',
        action:
          'Use each surface on real data far enough to import, export, save and print where that is its job. The list is in the Admin module chart, split 21 framework and 19 content.',
        doneWhen: 'You are willing to say each surface behaved correctly, with the date recorded.',
        tier: 'soft',
        status: 'open',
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
        status: 'open',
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
        status: 'open',
        evidence: [
          {
            path: 'prompts/preflight/uni/run/release-check.md',
            contains: 'offline reload after airplane mode',
          },
        ],
      },
      {
        id: 'release-rollback-anchors',
        title: 'Confirm the rollback anchors',
        summary:
          'The last good site commit, the last shipped APK versionCode and the last tag are the way back. If one was guessed, the way back is not real. Absorbs HUM-12.',
        action:
          'Read `prompts/preflight/uni/run/release-recovery.md` and confirm its anchors are still the versions you would return to.',
        doneWhen: 'Every anchor names a real, current version and none is a placeholder.',
        tier: 'hard',
        status: 'open',
        evidence: [
          { path: 'prompts/preflight/uni/run/release-recovery.md', contains: 'ROLLBACK-READY' },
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
        status: 'open',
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
        status: 'open',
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
        status: 'open',
        evidence: [{ path: '.github/workflows/release.yml', contains: 'allow_unacked' }],
      },
      {
        id: 'release-branch',
        title: 'Decide whether the live site moves',
        summary:
          'The live site is served from the release branch, which is deliberately behind. Nothing on the development branch is live until you promote it.',
        action:
          'When you want the site to serve this version, follow the promote-the-release-branch procedure. Never port individual fixes into the live branch.',
        doneWhen: 'The live URL serves the version you meant, or you have decided it should not yet.',
        tier: 'hard',
        status: 'open',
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
        id: 'decision-back-button',
        title: 'Choose the Android back-button behaviour',
        summary:
          'Android 13+ changed how the back gesture is delivered, and the current target SDK defaults the new flag on — which silently turns today’s back handling into a registered-handler-only path on newer phones.',
        action:
          'Set `enableOnBackInvokedCallback` explicitly and test back navigation on a real device, or migrate the WebView host to the registered-handler model.',
        doneWhen: 'The manifest states a deliberate value and a device test confirms back behaves as intended.',
        tier: 'soft',
        status: 'open',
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
        status: 'open',
        evidence: [{ path: 'docs/plans/handoff-v4-engine-extraction.yaml', contains: 'licence' }],
        plan: 'docs/plans/handoff-v4-engine-extraction.yaml',
      },
      {
        id: 'decision-v4-start',
        title: 'Say whether V4 work starts',
        summary:
          'Every V4 plan is written as post-`0.1.0-alpha.3` work. Starting it is a release and licence call, not a scheduling detail an agent can pick.',
        action: 'Say when V4 starts, or leave the plans parked until you do.',
        doneWhen: 'The V4 plans say whether they are active, or the answer is recorded.',
        tier: 'soft',
        status: 'open',
        evidence: [{ path: 'docs/plans/handoff-v4-engine-extraction.yaml', contains: 'licence' }],
      },
      {
        id: 'decision-v5-extras',
        title: 'Say whether you want the V5 extras',
        summary:
          'The Android splash theme and the optional biometric app lock were shelved for V5 because this audience is privacy-sensitive and may reject a biometric prompt.',
        action: 'Say yes to reopen them for V5, or leave them shelved.',
        doneWhen: 'The deferral note says which way you decided.',
        tier: 'soft',
        status: 'open',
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
        status: 'open',
        evidence: [{ path: 'docs/agent/LIVE_HOSTING_AND_TOPOLOGY.md', contains: 'Personal/test branch' }],
      },
      {
        id: 'decision-sweep-campaign-calls',
        title: 'Settle the four sweep campaign calls',
        summary:
          'Conflict-supersede wording, the CSV locale for a lone dot triplet, weight round-trip exactness, and what a permission-less write 403 means each change visible behaviour for real records.',
        action:
          'Read the measured evidence and both directions in `docs/agent/SWEEP_ALREADY_RULED_OUT.md` and pick a side for each.',
        doneWhen: 'Each of the four calls is recorded in place of its open question.',
        tier: 'soft',
        status: 'open',
        evidence: [{ path: 'docs/agent/SWEEP_ALREADY_RULED_OUT.md', contains: 'Still open' }],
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
          'Add `ANDROID_KEYSTORE_PATH`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` and `ANDROID_KEY_PASSWORD` under repository Settings → Secrets and variables → Actions.',
        doneWhen: 'The Android job’s warning about the debug-key fallback disappears.',
        tier: 'hard',
        status: 'open',
        evidence: [{ path: '.github/workflows/build-android-apk.yml', contains: 'ANDROID_KEYSTORE_PATH' }],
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
        status: 'open',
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
        status: 'open',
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
          'Add `GOOGLE_SITE_VERIFICATION`, `BING_SITE_VERIFICATION` and `INDEXNOW_KEY` under repository Settings → Secrets and variables → Actions, then rebuild. Never commit the values or paste them into a chat.',
        doneWhen:
          'A build with the secrets present carries both meta tags and the Bing auth file, and `npm run verify:indexability` stays green.',
        tier: 'hard',
        status: 'open',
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
        status: 'open',
        note: 'Absorbs both `handoff-oauth` rows; the plan file is deleted because it held owner-only work.',
        evidence: [{ path: 'src/storage/cloudAppFolderSync.ts', contains: 'AppFolder' }],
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
        id: 'settings-rulesets',
        title: 'Split the rulesets, strict only on the live repo',
        summary:
          'AskKim/Pedigree main must require a PR and the “Test, Typecheck & Build” check, while the release and development repos keep deletion and force-push protection only, because GitHub Actions cannot be a bypass actor and dev chats must land directly. Absorbs HUM-7.',
        action:
          'Set Pedigree “Main” with Restrict deletions, Block force pushes, Require a pull request (1 approval) and Require status checks → “Test, Typecheck & Build”, Bypass → Repository admin. Keep Pedigree “Release” and all three AskKim/A3-5 rulesets at deletion and force-push protection only.',
        doneWhen: 'The rulesets match that split, verified through the API.',
        tier: 'hard',
        status: 'signed-off',
        signedOffAt: '2026-12-01T19:15:35Z',
        signedOffBy: 'owner',
        note: 'Owner decision 2026-12-01: live repo strict on main (PR + “Test, Typecheck & Build”), release branches immutability-only, dev repo immutability-only so parallel agent chats land directly. All six rulesets verified via API. (HUM-7)',
        evidence: [{ path: '.github/workflows/ci.yml', contains: 'Test, Typecheck & Build' }],
      },
      {
        id: 'settings-tag-rulesets',
        title: 'Protect every v* tag against moves and deletion',
        summary:
          'A moved or deleted release tag makes the artifact unreproducible, and it is the last thing a rollback depends on. Absorbs HUM-8.',
        action:
          'Settings → Rules → Rulesets → New tag ruleset → Target tags “v*” → Active → Restrict deletions and Block force pushes.',
        doneWhen: 'A published tag is never moved or deleted, verified through the API.',
        tier: 'hard',
        status: 'signed-off',
        signedOffAt: '2026-12-01T18:55:10Z',
        signedOffBy: 'owner',
        note: 'Verified via API: tag rulesets active in both repos on refs/tags/v* with restrict-deletions + block-force-pushes and no bypass actors; Pedigree’s covers v0.1.0-alpha.1 and v0.1.0-alpha.2, A3-5 has no tags yet. (HUM-8)',
        evidence: [{ path: '.github/workflows/release.yml', contains: 'v*.*.*' }],
      },
      {
        id: 'settings-dependabot',
        title: 'Turn on Dependabot in both repos',
        summary:
          'The alerts API answers 403 while the feature is off, so an untested claim here hides real advisories. Absorbs HUM-9.',
        action:
          'In AskKim/A3-5 and AskKim/Pedigree: Settings → Security and quality → Advanced security → Dependabot alerts on, then Dependabot security updates on. `.github/dependabot.yml` adds weekly npm, gradle and actions PRs.',
        doneWhen: 'A dependabot[bot] PR exists in each repo.',
        tier: 'hard',
        status: 'signed-off',
        signedOffAt: '2026-12-01T19:24:03Z',
        signedOffBy: 'owner',
        note: 'Both repos enabled: the alerts endpoint no longer reports “Dependabot alerts are disabled” (its 403 is now the token’s missing security_events scope), and dependabot[bot] PRs are open in each — 7 in A3-5 and 1 in Pedigree. (HUM-9)',
        evidence: [{ path: '.github/dependabot.yml', contains: 'package-ecosystem' }],
      },
      {
        id: 'settings-private-vuln-reporting',
        title: 'Turn on private vulnerability reporting on the live repo',
        summary:
          '`SECURITY.md` sends a reporter to `/security/advisories`; with the feature off that route does not exist. Absorbs HUM-10.',
        action:
          'AskKim/Pedigree → Settings → Security and quality → Advanced security → Private vulnerability reporting → Enable.',
        doneWhen: 'A signed-out visitor sees “Report a vulnerability” on `/security/advisories`.',
        tier: 'hard',
        status: 'signed-off',
        signedOffAt: '2026-12-01T21:05:50Z',
        signedOffBy: 'owner',
        note: 'Verified 2026-12-01: the API returns enabled:true for AskKim/Pedigree, a signed-out fetch of /security/advisories returns HTTP 200 with the “Report a vulnerability” button, and the owner confirmed it in an incognito window. The signed-in admin sees “New draft security advisory” instead. A3-5 still returns enabled:false and is covered by its own row. (HUM-10)',
        evidence: [{ path: 'docs/THREAT_MODEL.md', contains: 'private vulnerability reporting' }],
      },
      {
        id: 'settings-a3-5-security-toggles',
        title: 'Turn on private vulnerability reporting for the development repo',
        summary:
          'AskKim/Pedigree accepts private reports; AskKim/A3-5, where every agent commit lands, answers that reporting is disabled. The same page holds two supply-chain toggles.',
        action:
          'AskKim/A3-5 → Settings → Security and quality → Advanced security → enable Private vulnerability reporting. Then decide SHA pinning: `sha_pinning_required` is false and `allowed_actions` is `all` in both repos, so a mutable action tag can run.',
        doneWhen: 'A signed-out visitor can start a private report on A3-5, and the pinning decision is recorded rather than left at its default.',
        tier: 'hard',
        status: 'open',
        evidence: [{ path: 'docs/THREAT_MODEL.md', contains: 'private vulnerability reporting is off on A3-5' }],
      },
      {
        id: 'settings-about-and-branches',
        title: 'Tidy the repository’s public face and protections',
        summary:
          'The About box, branch protection and stale branches are visible to anyone who finds the project, and none of them live in a commit. Absorbs HUM-4.',
        action:
          'Set the description, website and topics; protect the development and release branches against force-push and deletion; delete stale staging branches.',
        doneWhen: 'Protected branches show the lock, the About box points at the live site, and no stale staging branch remains.',
        tier: 'hard',
        status: 'open',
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
        status: 'open',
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
        status: 'open',
        evidence: [{ path: 'prompts/preflight/uni/run/core-hygiene.md', contains: 'Track B' }],
      },
      {
        id: 'settings-rotate-leaked-key',
        title: 'Rotate the leaked Google API key in the home repository',
        summary:
          'Secret scanning has an open alert in AskKim/Pedigree for a Google API key committed in `firebase-applet-config.json` and copied into an export bundle. It is marked publicly leaked, and GitHub cannot tell whether the key was ever revoked.',
        action:
          'In Google Cloud, delete or rotate that API key; then open Security → Secret scanning → the alert and resolve it as revoked. Check the old key is refused by a call before calling it revoked.',
        doneWhen: 'The key is dead in Google Cloud and the alert reads resolved, with the resolution comment naming the rotation date.',
        tier: 'hard',
        status: 'open',
        evidence: [{ path: 'docs/THREAT_MODEL.md', contains: 'Pedigree secret-scanning alert 1' }],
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
        status: 'open',
        evidence: [{ path: 'docs/THREAT_MODEL.md', contains: 'Pedigree **3 open**' }],
      },
      {
        id: 'settings-owner-created-repos',
        title: 'Create the standalone `engine` and `starter` repositories',
        summary:
          'The V4 extraction writes into two repositories that do not exist yet: `engine` and `starter`. The plan stops at C2/C5 until you create them and give their URLs.',
        action:
          'Create an empty `engine` repository and an empty `starter` repository under your account, then write both URLs into `docs/plans/handoff-v4-boot-lock-shims-and-cutover.yaml`.',
        doneWhen: 'Both repositories exist with their URLs recorded in the plan.',
        tier: 'hard',
        status: 'open',
        note: 'Absorbs the C2 and C5 owner gates in `handoff-v4-boot-lock-shims-and-cutover`.',
        evidence: [
          {
            path: 'docs/plans/handoff-v4-boot-lock-shims-and-cutover.yaml',
            contains: 'owner: settings-owner-created-repos',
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
        status: 'open',
        evidence: [{ path: 'prompts/preflight/uni/human-review-needed.md', contains: 'Airplane Mode' }],
      },
      {
        id: 'device-apk-upgrade',
        title: 'Install the APK over the previous version',
        summary:
          'An upgrade that conflicts or wipes local data is worse than a missing feature, and only an installed build can show it.',
        action:
          'Install the new APK over the old one, force-close it, reopen it, and check that local data persists and that external and mail links leave the app cleanly.',
        doneWhen: 'The install succeeds over the old version and every record is still there.',
        tier: 'soft',
        status: 'open',
        evidence: [{ path: 'prompts/preflight/uni/human-review-needed.md', contains: 'Install And Smoke-Test' }],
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
        status: 'open',
        evidence: [{ path: 'src/sw.ts', contains: 'shareTargetInbox' }],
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
export const HUMAN_REGISTER_OPEN_ITEMS: readonly HumanRegisterItem[] = Object.freeze(
  HUMAN_REGISTER_ITEMS.filter((item) => item.status === 'open')
);

/** The hard rows: work that stops, or can lock the owner out. */
export const HUMAN_REGISTER_HARD_ITEM_IDS: readonly string[] = Object.freeze(
  HUMAN_REGISTER_ITEMS.filter((item) => item.tier === 'hard').map((item) => item.id)
);

/** The soft rows: decisions and proofs that never block a build. */
export const HUMAN_REGISTER_SOFT_ITEM_IDS: readonly string[] = Object.freeze(
  HUMAN_REGISTER_ITEMS.filter((item) => item.tier === 'soft').map((item) => item.id)
);
