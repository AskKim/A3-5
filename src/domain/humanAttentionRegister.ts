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
 * gate goes red and names the row instead.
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
 * Day the register was last reconciled with the repo. The gate checks the format and refuses a
 * future date; it cannot judge content, which is what the evidence anchors are for.
 */
export const HUMAN_REGISTER_REVIEWED_ON = '2026-12-01';

/** Mirrors the `HUMAN_ITEMS` blocks in `prompts/preflight/uni/run/`; the gate compares both. */
export const HUMAN_REGISTER_OWNER_CHECKS: readonly HumanOwnerCheck[] = Object.freeze([
  { id: 'HUM-1', label: 'Post-merge smoke: fresh incognito load of the live URL, version string visible, zero console errors.' },
  { id: 'HUM-2', label: 'Offline reload: load the app once online, then reload in airplane mode and confirm it opens from cache.' },
  { id: 'HUM-3', label: 'Real-device install and smoke test: touch targets, offline reload in airplane mode, backup export/import, print/PDF output.' },
  { id: 'HUM-4', label: 'GitHub About box, branch protection rules, and stale branch cleanup.' },
  { id: 'HUM-5', label: 'Legal/licensing sign-off on THIRD_PARTY_NOTICES.md, and Search Console submission when the sitemap changed.' },
  { id: 'HUM-6', label: 'Final go/no-go on publishing the GitHub Release and updating the live site.' },
  {
    id: 'HUM-7',
    label:
      'Required checks on main and Release: Settings → Rules → Rulesets → Main → Edit → tick "Require a pull request before merging" (approvals 1, dismiss stale approvals) and "Require status checks to pass" → Add checks → pick "CI" and "Preflight CI" → Save; repeat on the Release ruleset. Done when both rulesets list required_status_checks and pull_request, not just deletion and non_fast_forward.',
  },
  {
    id: 'HUM-8',
    label:
      'v* tag rule: Settings → Rules → Rulesets → New ruleset → New tag ruleset → Target tags "v*" → Enforcement Active → tick "Restrict deletions" and "Block force pushes" → Create. Done when a published tag is never moved or deleted, which is what makes it immutable.',
  },
  {
    id: 'HUM-9',
    label:
      'Dependabot alerts and security updates: Settings → Code security and analysis → "Dependabot alerts" → Enable; then "Dependabot security updates" → Enable. Done when GET /repos/{owner}/{repo}/dependabot/alerts answers 200 instead of 403 and .github/dependabot.yml can open its first PR.',
  },
  {
    id: 'HUM-10',
    label:
      'Private vulnerability reporting: Settings → Code security and analysis → "Private vulnerability reporting" → Enable, then confirm the form appears under Security → Advisories → Report a vulnerability, which is the route SECURITY.md sends a reporter to.',
  },
]);

const RELEASE_PLAN = 'docs/plans/handoff-v3-pin-readiness.yaml';
const DEVICE_PLAN = 'docs/plans/handoff-platform-device-verification.yaml';
const CRAWL_PLAN = 'docs/plans/handoff-crawl-100.yaml';

export const HUMAN_REGISTER_SECTIONS: readonly HumanRegisterSection[] = Object.freeze([
  {
    id: 'release',
    title: 'Before the release',
    intro:
      'The alpha.3 release waits on these four. The workflow prints the open owner checks and stops unless they are ticked, so this is the shortest path to a tag.',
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
        plan: RELEASE_PLAN,
      },
      {
        id: 'release-owner-signoffs',
        title: 'Sign the six owner checks',
        summary:
          'Six checks are a person only: live smoke, offline reload, a real device, repository settings, licensing, and the final go/no-go. They are generated from the prompt modules and ticked by command.',
        action:
          'Run `npm run human-ack -- sign HUM-1 --note "checked on my phone"` for each row, replacing the id and note. Never edit the generated file by hand.',
        doneWhen: 'All six rows read signed in the owner-check list.',
        evidence: [{ path: 'docs/HUMAN_ACK.md', contains: 'HUM-1' }],
        plan: RELEASE_PLAN,
      },
      {
        id: 'release-dispatch',
        title: 'Press the release workflow',
        summary:
          'Publishing is the owner’s own dispatch: no agent tags or releases. The run creates the tag, so a tag pushed by hand would start the same release without your press.',
        action:
          'Actions → Release PWA & Android Bundle → Run workflow with `release_version` `v0.1.0-alpha.3`, `publish_github_release` true, `mark_prerelease` true, and `allow_unacked` left false.',
        doneWhen: 'The run finishes and the GitHub Release and tag exist on the commit you meant to ship.',
        evidence: [{ path: '.github/workflows/release.yml', contains: 'allow_unacked' }],
        plan: RELEASE_PLAN,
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
        plan: RELEASE_PLAN,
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
        id: 'decision-back-button',
        title: 'Choose the Android back-button behaviour',
        summary:
          'Android 13+ changed how the back gesture is delivered, and the current target SDK defaults the new flag on — which silently turns today’s back handling into a registered-handler-only path on newer phones.',
        action:
          'Set `enableOnBackInvokedCallback` explicitly and test back navigation on a real device, or migrate the WebView host to the registered-handler model.',
        doneWhen: 'The manifest states a deliberate value and a device test confirms back behaves as intended.',
        evidence: [{ path: DEVICE_PLAN, contains: 'enableOnBackInvokedCallback' }],
        plan: DEVICE_PLAN,
      },
      {
        id: 'decision-licence',
        title: 'Settle the framework licence before extraction',
        summary:
          'The shared engine is AGPL-3.0-or-later today, and every adopter inherits that. Change it before strangers build on it, not after.',
        action: 'Decide the licence the extracted engine will ship under, and record the decision with the extraction work.',
        doneWhen: 'The extraction milestone starts with the licence already chosen.',
        evidence: [{ path: 'docs/plans/handoff-engine-extraction.yaml', contains: 'licence' }],
        plan: 'docs/plans/handoff-engine-extraction.yaml',
      },
      {
        id: 'decision-v5-extras',
        title: 'Say whether you want the V5 extras',
        summary:
          'The Android splash theme and the optional biometric app lock were shelved for V5 because this audience is privacy-sensitive and may reject a biometric prompt.',
        action: 'Say yes to reopen them for V5, or leave them shelved. Nothing is built while the question is open.',
        doneWhen: 'The deferral note says which way you decided.',
        evidence: [{ path: DEVICE_PLAN, contains: 'androidx.biometric' }],
        plan: DEVICE_PLAN,
      },
      {
        id: 'decision-personal-branch',
        title: 'Decide whether to cut a personal test branch',
        summary:
          'A private copy for your own hands-on setup is planned but not created. It would inherit the workflows of the branch it is cut from.',
        action:
          'If you want it, cut it and exclude the publishing and Android-build workflows so a test copy cannot release anything.',
        doneWhen: 'The branch exists with the publishing workflows excluded, or you have decided against it.',
        evidence: [{ path: 'AGENTS.md', contains: 'Personal/test branch' }],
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
        action: 'Verify the live property, submit the sitemap, and read the status back as Success.',
        doneWhen: 'Search Console shows the property verified and the sitemap status Success.',
        evidence: [{ path: 'prompts/preflight/uni/reports/crawl-audit.md', contains: 'Search Console' }],
        plan: CRAWL_PLAN,
      },
      {
        id: 'account-bing',
        title: 'Verify the site in Bing Webmaster Tools',
        summary: 'The same crawl dimension counts Bing as well as Google; an unverified property is 2 out of 10 for both.',
        action: 'Verify the property and submit the same sitemap.',
        doneWhen: 'Bing reports the property verified and the sitemap accepted.',
        evidence: [{ path: 'prompts/preflight/uni/reports/crawl-audit.md', contains: 'Bing' }],
        plan: CRAWL_PLAN,
      },
      {
        id: 'account-verification-strings',
        title: 'Supply the search-engine verification strings',
        summary:
          'The planned indexability gate injects the Google and Bing verification tags, the Bing auth file and the IndexNow key from repository secrets, so the values never live in the tree.',
        action: 'Keep the two verification values ready as secrets once that slice lands; do not commit them.',
        doneWhen: 'The gate runs with the tags present and no value committed.',
        evidence: [{ path: CRAWL_PLAN, contains: 'verify:indexability' }],
        plan: CRAWL_PLAN,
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
        evidence: [{ path: DEVICE_PLAN, contains: 'shareTargetInbox' }],
        plan: DEVICE_PLAN,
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
      {
        id: 'agents-structural-debt',
        title: 'Structural debt — circular chunks and leaked layers',
        summary: 'Eighteen circular chunk cycles remain against a zero target, plus one storage-to-domain crossing and a dead facade layer.',
        action: 'Nothing for you; the plan is queued behind the release.',
        doneWhen: 'The plan closes with a lower ratchet.',
        evidence: [{ path: 'docs/plans/handoff-structural-debt.yaml', contains: 'opfsTempStream' }],
        plan: 'docs/plans/handoff-structural-debt.yaml',
      },
      {
        id: 'agents-crawl-surface',
        title: 'Search surface — per-screen URLs and the indexability gate',
        summary: 'One indexable URL still stands in for eleven screens; the site scores 74 out of 100 until the per-URL surface lands.',
        action: 'Nothing for you except the verification rows above.',
        doneWhen: 'The crawl plan’s code slices close and the site is re-scored.',
        evidence: [{ path: CRAWL_PLAN, contains: 'verify:indexability' }],
        plan: CRAWL_PLAN,
      },
      {
        id: 'agents-click-through',
        title: 'Click-through audit — labelled exports and import wording',
        summary:
          'Two exporters share one button label and the generic importer names a spreadsheet as a HerdBoss export; three import write paths were also never exercised.',
        action: 'Nothing for you; the audit rows are code and test work.',
        doneWhen: 'The click-through audit plan closes.',
        evidence: [
          { path: 'docs/plans/handoff-click-through-audit.yaml', contains: 'ImportExportHubScreen.tsx (~2984)' },
        ],
        plan: 'docs/plans/handoff-click-through-audit.yaml',
      },
      {
        id: 'agents-store-facade',
        title: 'Store facade adoption — the last screen',
        summary: 'Every builder is in use; the dashboard screen still hand-wires its props instead of taking the facades directly.',
        action: 'Nothing for you; the plan moves one screen at a time.',
        doneWhen: 'The facade plan closes.',
        evidence: [
          { path: 'docs/plans/handoff-store-facade-adoption.yaml', contains: '[TODO] src/components/SpeciesDashboardScreen.tsx' },
        ],
        plan: 'docs/plans/handoff-store-facade-adoption.yaml',
      },
      {
        id: 'agents-coverage',
        title: 'Coverage — the dashboard screen and the components area',
        summary: 'Components are the thinnest coverage area, and the largest screen holds the biggest untested block.',
        action: 'Nothing for you; the coverage thread resumes when picked up.',
        doneWhen: 'The coverage plan resumes and closes.',
        evidence: [{ path: 'docs/plans/handoff-coverage-ratchet.yaml', contains: '[WIP]' }],
        plan: 'docs/plans/handoff-coverage-ratchet.yaml',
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
