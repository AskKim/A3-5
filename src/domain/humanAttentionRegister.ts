/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Everything in this project that waits on a person, in one readable list —
 * the release checks, the decisions only the owner can make, the accounts and secrets, the phone
 * and print proofs, and a short read-only note of what the agents are still doing.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Human Attention Register (`@domain/humanAttentionRegister.ts`).
 *
 * The single source of the owner's queue, rendered by `HumanAttentionRegisterPage` under Admin and
 * checked for currency by `scripts/verify-human-register.ts` (`npm run verify:human-register`).
 *
 * Every item carries `evidence`: a repository file plus the substring that makes the claim true.
 * The gate fails when the file is gone, when the anchor text moved, when a `plan` this item tracks
 * no longer has an open `[TODO]`/`[WIP]` step, and when the HUM ids and labels below stop matching
 * the `HUMAN_ITEMS` blocks in `prompts/preflight/uni/run/*.md`. That is the whole freshness
 * contract: the page cannot quietly describe work that has since finished or changed shape — the
 * gate goes red and names the row instead. No date gates the queue: the reviewed-on and decided-on
 * values below are stamps a reader sees, never a deadline the gate enforces.
 *
 * `HUMAN_REGISTER_BYPASS` is the owner's waiver for one pin: the rows it covers stay in this
 * file and in every later version's queue, because a waiver is not a completion. The version in
 * `release` ships without them, `carriedTo` still owes them, and the one row only the owner can
 * settle — the release press — is never waived.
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
  /** Files and anchors that keep the row honest. At least one is required. */
  readonly evidence: readonly HumanRegisterEvidence[];
  /**
   * A handoff/plan this row tracks. The gate requires it to still exist and still contain an open
   * `[TODO]`/`[WIP]` step, so finishing that plan turns this page red until the row is updated.
   */
  readonly plan?: string;
}

/**
 * A waiver for one pin. It marks rows as shipped-without rather than done, so the queue a later
 * version reads is the same list: nothing here is deleted and nothing is claimed as completed.
 */
export interface HumanRegisterBypass {
  /** The version that ships without these rows. */
  readonly release: string;
  /** The version that still owes them, so a waiver can never turn into a deletion. */
  readonly carriedTo: string;
  /** The day the owner decided it, `YYYY-MM-DD`. */
  readonly decidedOn: string;
  /** Why, in plain English, so a later reader cannot read this as "done". */
  readonly reason: string;
  /** Rows that stay in the queue: the one action only the owner can still take. */
  readonly except: readonly string[];
}

/** A group of rows; `tickable` is false for the read-only agent queue. */
export interface HumanRegisterSection {
  readonly id: string;
  readonly title: string;
  readonly intro: string;
  readonly tickable: boolean;
  readonly items: readonly HumanRegisterItem[];
}

/** The six owner checks the release workflow prints and waits on. */
export interface HumanOwnerCheck {
  readonly id: string;
  readonly label: string;
}

/**
 * Day the register was last reconciled with the repo, shown to the reader as a stamp. Nothing gates
 * on it — the evidence anchors, not a calendar, are what keep the page honest.
 */
export const HUMAN_REGISTER_REVIEWED_ON = '2026-12-02';

/**
 * Owner decision 2026-12-01: the alpha.3 pin ships without the owner rows. They are waived, not
 * done — the register keeps every one of them, and `0.1.0-alpha.4` still owes them. Only the
 * release press stays in this pin's queue, because no agent can press it (`AGENTS.md` §11).
 */
export const HUMAN_REGISTER_BYPASS: HumanRegisterBypass = Object.freeze({
  release: '0.1.0-alpha.3',
  carriedTo: '0.1.0-alpha.4',
  decidedOn: '2026-12-01',
  reason:
    'The owner is not doing these for this pin: they are waived for this version and carried to the next one exactly as they are. A waiver is not a tick — nothing on this list is done, and nothing was deleted to make the pin pass.',
  except: Object.freeze(['release-dispatch']),
});

/**
 * Owner checks come from the prompt modules, not from this file: the region below is generated by
 * `npm run human-ack -- --render` from the `HUMAN_ITEMS` blocks a person actually reads, and the
 * gate refuses a hand-edited region. A wording change is therefore one edit in the prompt module —
 * there is no second copy to keep in step.
 */
// HUMAN_OWNER_CHECKS_START
// Generated by `npm run human-ack -- --render` from the HUMAN_ITEMS blocks in the prompt
// modules; the gate refuses a hand-edited region. Change a check in its prompt module instead.
export const HUMAN_REGISTER_OWNER_CHECKS: readonly HumanOwnerCheck[] = Object.freeze([
  { id: 'HUM-1', label: 'Post-merge smoke: fresh incognito load of the live URL, version string visible, zero console errors.' },
  { id: 'HUM-2', label: 'Offline reload: load the app once online, then reload in airplane mode and confirm it opens from cache.' },
  { id: 'HUM-11', label: 'Crawl verification: in Google Search Console and Bing Webmaster Tools, verify the live property (DNS, or the verification meta elements the build emits from secrets), submit the 12-URL sitemap to each, read the submitted-sitemap status back as Success, then record the URL count each property discovered and the verification date in `prompts/preflight/uni/reports/crawl-audit.md`.' },
  { id: 'HUM-3', label: 'Real-device install and smoke test: touch targets, offline reload in airplane mode, backup export/import, print/PDF output.' },
  { id: 'HUM-4', label: 'GitHub About box, branch protection rules, and stale branch cleanup.' },
  { id: 'HUM-7', label: 'Rulesets, strict only on the live repo: AskKim/Pedigree → "Main" (refs/heads/main) with Restrict deletions, Block force pushes, Require a pull request (1 approval) and Require status checks → "Test, Typecheck & Build", Bypass → Repository admin; Pedigree "Release" and all three AskKim/A3-5 rulesets keep deletion and force-push protection only, because GitHub Actions cannot be a bypass actor and dev chats must land directly. Done when the rulesets match that split.' },
  { id: 'HUM-8', label: 'v* tag rule: Settings → Rules → Rulesets → New ruleset → New tag ruleset → Target tags "v*" → Enforcement Active → tick "Restrict deletions" and "Block force pushes" → Create. Done when a published tag is never moved or deleted, which is what makes it immutable.' },
  { id: 'HUM-9', label: 'Dependabot in both repos: AskKim/A3-5 and AskKim/Pedigree → Settings → Security and quality → Advanced security → "Dependabot alerts" on, then "Dependabot security updates" on; .github/dependabot.yml adds weekly npm, gradle and actions PRs. Done when a dependabot[bot] PR exists — the alerts API answers 403 saying "disabled" only while the feature is off, and "not accessible" once it is on.' },
  { id: 'HUM-10', label: 'Private vulnerability reporting on the live repo (AskKim/Pedigree): Settings → Security and quality → Advanced security → "Private vulnerability reporting" → Enable. Done when a signed-out visitor sees "Report a vulnerability" on `/security/advisories`, which is the route SECURITY.md sends a reporter to — the owner signed in as admin sees "New draft security advisory" instead, because admins open advisories directly rather than filing reports.' },
  { id: 'HUM-12', label: 'Rollback anchors confirmed: the last good site commit, the last shipped APK `versionCode` and the last tag in `prompts/preflight/uni/run/release-recovery.md` are still the versions you would return to, and none of them was guessed.' },
  { id: 'HUM-13', label: 'Recovery route accepted: you have read the unpublish/revert path, the next patch number and the signing-certificate check, and you accept cutting this release with that way back (or you have recorded why no way back is needed).' },
  { id: 'HUM-5', label: 'Legal/licensing sign-off on `THIRD_PARTY_NOTICES.md`, and Search Console submission when the sitemap changed.' },
  { id: 'HUM-6', label: 'Final go/no-go on publishing the GitHub Release and updating the live site.' },
]);
// HUMAN_OWNER_CHECKS_END

export const HUMAN_REGISTER_SECTIONS: readonly HumanRegisterSection[] = Object.freeze([
  {
    id: 'release',
    title: 'Before the release',
    intro:
      'The alpha.3 release waits on these four by design, and three of them are waived for this pin (`HUMAN_REGISTER_BYPASS`), so the press is the one row left. The workflow prints every open owner check at dispatch and builds anyway: the list is a record, not a gate (`allow_unacked` is retained only for older dispatch links).',
    tickable: true,
    items: [
      {
        id: 'release-human-testing',
        title: 'Exercise the 33 module surfaces yourself',
        summary:
          'The chart marks 33 modules as automated-tested, and not one has been through human testing yet — the suites are the only evidence so far.',
        action:
          'Use each surface on real data far enough to import, export, save and print where that is its job. The list is in the Admin module chart, split 18 framework and 15 content.',
        doneWhen: 'You are willing to say each surface behaved correctly, with the date recorded.',
        evidence: [{ path: 'src/domain/milestones.ts', contains: 'automated-tested-modules' }],
      },
      {
        id: 'release-owner-signoffs',
        title: 'Sign the owner checks',
        summary:
          'These checks are a person only, and the list below comes straight from the release prompts. The first four are the security settings this page used to leave out; the rest are live smoke, offline reload, a real device, licensing and the final go/no-go. They are generated from the prompt modules and ticked by command.',
        action:
          'Run `npm run human-ack -- sign HUM-1 --note "checked on my phone"` for each row, replacing the id and note. Never edit the generated file by hand.',
        doneWhen: 'Every row reads signed in the owner-check list.',
        evidence: [{ path: 'docs/HUMAN_ACK.md', contains: 'HUM-1' }],
      },
      {
        id: 'release-dispatch',
        title: 'Press the release workflow',
        summary:
          'Publishing is the owner’s own dispatch: no agent tags or releases. The run creates the tag, so a tag pushed by hand would start the same release without your press.',
        action:
          'Actions → Release PWA & Android Bundle → Run workflow with `release_version` `v0.1.0-alpha.3`, `publish_github_release` true and `mark_prerelease` true. `allow_unacked` is irrelevant now — the run prints the open owner checks and continues.',
        doneWhen: 'The run finishes and the GitHub Release and tag exist on the commit you meant to ship.',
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
        evidence: [{ path: 'docs/HOW_TO_UPDATE_RELEASE_FROM_MAIN.md', contains: 'release' }],
      },
    ],
  },
  {
    id: 'decisions',
    title: 'Decisions only you can make',
    intro: 'These are choices, not chores. Each one changes behaviour or commits the project to something, so no agent can settle it for you.',
    tickable: true,
    items: [
      {
        id: 'human-spaghetti-prose',
        title: 'Decide how the ledger prose stamp is kept',
        summary:
          'Every one of the prose files under `src/domain/improvements/prose/` opens with the same eight-line comment explaining the lazy-load boundary, so the words are duplicated rather than generated.',
        action:
          'Decide whether that stamp stays plain boilerplate in every file, or the generator writes it per entry, and record which in the structural-spaghetti audit.',
        doneWhen: 'The stamp is either accepted as boilerplate or generated, and the owner row in `handoff-structural-spaghetti` can close.',
        evidence: [{ path: 'src/domain/improvements/prose/imp-452.ts', contains: 'Lazily resolved prose' }],
      },
      {
        id: 'decision-back-button',
        title: 'Choose the Android back-button behaviour',
        summary:
          'Android 13+ changed how the back gesture is delivered, and the current target SDK defaults the new flag on — which silently turns today’s back handling into a registered-handler-only path on newer phones.',
        action:
          'Set `enableOnBackInvokedCallback` explicitly and test back navigation on a real device, or migrate the WebView host to the registered-handler model.',
        doneWhen: 'The manifest states a deliberate value and a device test confirms back behaves as intended.',
        evidence: [{ path: 'android-wrapper/app/src/main/AndroidManifest.xml', contains: 'android:exported' }],
      },
      {
        id: 'decision-licence',
        title: 'Settle the framework licence before extraction',
        summary:
          'The shared engine is AGPL-3.0-or-later today, and every adopter inherits that. Change it before strangers build on it, not after.',
        action: 'Decide the licence the extracted engine will ship under, and record the decision with the extraction work.',
        doneWhen: 'The extraction milestone starts with the licence already chosen.',
        evidence: [{ path: 'docs/plans/handoff-v4-engine-extraction.yaml', contains: 'licence' }],
        plan: 'docs/plans/handoff-v4-engine-extraction.yaml',
      },
      {
        id: 'decision-v5-extras',
        title: 'Say whether you want the V5 extras',
        summary:
          'The Android splash theme and the optional biometric app lock were shelved for V5 because this audience is privacy-sensitive and may reject a biometric prompt.',
        action: 'Say yes to reopen them for V5, or leave them shelved. Nothing is built while the question is open.',
        doneWhen: 'The deferral note says which way you decided.',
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
        evidence: [{ path: 'docs/agent/LIVE_HOSTING_AND_TOPOLOGY.md', contains: 'Personal/test branch' }],
      },
    ],
  },
  {
    id: 'accounts',
    title: 'Accounts and secrets',
    intro:
      'One-time setup that no agent can complete: it needs your accounts, and the values must be stored as secrets rather than committed.',
    tickable: true,
    items: [
      {
        id: 'account-android-signing',
        title: 'Add the four Android signing secrets',
        summary:
          'Without them the release build signs with the debug key: fine to install, not something a store would accept.',
        action:
          'Add `ANDROID_KEYSTORE_PATH`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` and `ANDROID_KEY_PASSWORD` under repository Settings → Secrets and variables → Actions.',
        doneWhen: 'The Android job’s warning about the debug-key fallback disappears.',
        evidence: [{ path: '.github/workflows/build-android-apk.yml', contains: 'ANDROID_KEYSTORE_PATH' }],
      },
      {
        id: 'account-search-console',
        title: 'Verify the site in Google Search Console',
        summary:
          'The crawl audit scores verification and monitoring at 2 out of 10, and no amount of code moves that number: the property has to be claimed by you.',
        action:
          'Verify the live property with DNS or the meta element the build emits from `GOOGLE_SITE_VERIFICATION`, submit the 12-URL sitemap, and read the status back as Success.',
        doneWhen: 'Search Console shows the property verified and the sitemap status Success.',
        evidence: [{ path: 'docs/HUMAN_ACK.md', contains: 'HUM-11' }],
      },
      {
        id: 'account-bing',
        title: 'Verify the site in Bing Webmaster Tools',
        summary: 'The same crawl dimension counts Bing as well as Google; an unverified property is 2 out of 10 for both.',
        action:
          'Verify the property with DNS, `msvalidate.01` or `BingSiteAuth.xml`, and submit the same 12-URL sitemap.',
        doneWhen: 'Bing reports the property verified and the sitemap accepted.',
        evidence: [{ path: 'docs/HUMAN_ACK.md', contains: 'HUM-11' }],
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
        evidence: [{ path: 'scripts/verify-indexability.ts', contains: 'GOOGLE_SITE_VERIFICATION' }],
      },
    ],
  },
  {
    id: 'settings',
    title: 'Repository and policy settings',
    intro: 'Small reads and clicks in GitHub and the repo — each one is a sentence in the owner guide, and each one is your call.',
    tickable: true,
    items: [
      {
        id: 'settings-about-and-branches',
        title: 'Tidy the repository’s public face and protections',
        summary:
          'The About box, branch protection and stale branches are visible to anyone who finds the project, and none of them live in a commit.',
        action:
          'Set the description, website and topics; protect the development and release branches against force-push and deletion; delete stale staging branches.',
        doneWhen: 'Protected branches show the lock, the About box points at the live site, and no stale staging branch remains.',
        evidence: [{ path: 'prompts/preflight/uni/human-review-needed.md', contains: 'Branch Protections' }],
      },
      {
        id: 'settings-licence-notices',
        title: 'Sign off the licence and third-party notices',
        summary:
          'The licence is a legal statement, and AGPL also promises network users the source. A person has to confirm both, not a script.',
        action:
          'Confirm AGPL-3.0 in the licence file, check every notice entry is compatible and attributed, and confirm the app links to the public source.',
        doneWhen: 'You are willing to stand behind the licence and the notices as published.',
        evidence: [{ path: 'prompts/preflight/uni/human-review-needed.md', contains: 'THIRD_PARTY_NOTICES' }],
      },
      {
        id: 'settings-privacy-sweep',
        title: 'Run the privacy sweep',
        summary:
          'Tracked files can leak real names, addresses, private emails or machine names without any test noticing.',
        action: 'Read the listed tracked files against the hygiene rules and correct anything personal.',
        doneWhen: 'No personal or private machine detail appears in tracked files.',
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
        evidence: [{ path: 'docs/THREAT_MODEL.md', contains: 'Pedigree secret-scanning alert 1' }],
      },
      {
        id: 'settings-a3-5-security-toggles',
        title: 'Turn on private vulnerability reporting for the development repo',
        summary:
          'AskKim/Pedigree accepts private reports; AskKim/A3-5, where every agent commit lands, answers that reporting is disabled, so `SECURITY.md` sends a reporter to a route that does not exist there. The same page holds two supply-chain toggles.',
        action:
          'AskKim/A3-5 → Settings → Security and quality → Advanced security → enable Private vulnerability reporting. Then decide SHA pinning: `sha_pinning_required` is false and `allowed_actions` is `all` in both repos, so a mutable action tag can run.',
        doneWhen: 'A signed-out visitor can start a private report on A3-5, and the pinning decision is recorded rather than left at its default.',
        evidence: [{ path: 'docs/THREAT_MODEL.md', contains: 'private vulnerability reporting is off on A3-5' }],
      },
      {
        id: 'settings-pedigree-advisories',
        title: 'Refresh the home repository’s three open dependency advisories',
        summary:
          'AskKim/Pedigree carries one CRITICAL and two MEDIUM Dependabot alerts: `cross-spawn` command injection on Windows and two `minimatch` advisories. The development copy is clean because its lockfile resolved past them, but the repository that ships next is not.',
        action:
          'In AskKim/Pedigree, update `cross-spawn` to 7.1.0 or later and `minimatch` to 11.0.8 or later (11.0.1 clears one of the two), re-run `npm audit --audit-level=high`, and confirm the three Dependabot alerts read fixed.',
        doneWhen: 'All three alerts read fixed in AskKim/Pedigree and its `npm audit --audit-level=high` is clean.',
        evidence: [{ path: 'docs/THREAT_MODEL.md', contains: 'Pedigree **3 open**' }],
      },
    ],
  },
  {
    id: 'devices',
    title: 'Proofs that need a device',
    intro:
      'These cannot be proven in a preview: they need an installed build, a real phone, or paper. Two of them are already recorded as done — open-with `.json`, `.sqlite` and `.zip` were proven on hardware on 2026-11-29.',
    tickable: true,
    items: [
      {
        id: 'device-real-device-smoke',
        title: 'Real-device smoke, offline reload and print',
        summary:
          'Touch sizing, airplane-mode reload and PDF pagination are exactly the things a desktop preview cannot catch.',
        action:
          'Install on a phone, use the main screens in airplane mode after one online load, export and re-import a backup, then print a pedigree to PDF.',
        doneWhen: 'Offline load works, the backup round-trips cleanly, the PDF is readable with nothing cut off, and the buttons are comfortable.',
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
        evidence: [{ path: 'prompts/preflight/uni/human-review-needed.md', contains: 'Install And Smoke-Test' }],
      },
      {
        id: 'device-share-sheet',
        title: 'Prove the share-sheet hand-off',
        summary:
          'When another app sends a file to Pedigree, the installed app must catch it once, import it once, and not import it again after a reload. That has never been exercised.',
        action:
          'On a deployed build, send a file from another app, confirm it lands in the inbox and imports once, then reload and confirm it does not re-import.',
        doneWhen: 'One send produces exactly one import, and the service-worker update needs no second reload.',
        evidence: [{ path: 'src/sw.ts', contains: 'shareTargetInbox' }],
      },
    ],
  },
  {
    id: 'agents',
    title: 'What the agents are doing (not yours)',
    intro:
      'Listed so it cannot be mistaken for your queue. These are code and documentation jobs with a plan behind each; the register only points at them.',
    tickable: false,
    items: [
      {
        id: 'agents-component-decomposition',
        title: 'Component decomposition — seven HIGH findings',
        summary: 'The largest functions in the app are still single bodies: a 1,678-line hook, a 4,836-line dashboard screen, and five more.',
        action: 'Nothing for you; the plan works through the largest and safest first.',
        doneWhen: 'The plan closes.',
        evidence: [{ path: 'docs/plans/handoff-component-decomposition.yaml', contains: 'generateSpeciesBinderHtml' }],
        plan: 'docs/plans/handoff-component-decomposition.yaml',
      },
    ],
  },
]);

/** Every row, in display order. */
export const HUMAN_REGISTER_ITEMS: readonly HumanRegisterItem[] = Object.freeze(
  HUMAN_REGISTER_SECTIONS.flatMap((section) => section.items)
);

/** The ids the checkboxes write, for pruning a stored list written by an older version. */
export const HUMAN_REGISTER_TICKABLE_ITEM_IDS: readonly string[] = Object.freeze(
  HUMAN_REGISTER_SECTIONS.filter((section) => section.tickable).flatMap((section) =>
    section.items.map((item) => item.id)
  )
);

/**
 * Every row the waiver covers: the tickable rows minus the ones it exempts. A row is either in
 * the owner's queue or waived for this pin, never both — `verify:human-register` fails when an
 * exempt id is not a tickable row, or when the waiver covers every tickable row.
 */
export const HUMAN_REGISTER_BYPASSED_ROW_IDS: readonly string[] = Object.freeze(
  HUMAN_REGISTER_TICKABLE_ITEM_IDS.filter((id) => !HUMAN_REGISTER_BYPASS.except.includes(id))
);
