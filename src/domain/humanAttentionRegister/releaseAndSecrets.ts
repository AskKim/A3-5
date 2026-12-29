/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Owner-register rows for Before the release, version and V4, build budget and browsers, first-run and phone wording, repo gates and housekeeping, accounts and secrets, and repository and policy settings.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Row literals moved verbatim out of `src/domain/humanAttentionRegister.ts` (R10(a)). Same ids,
 * order, text, tiers and evidence; the public exports stay in the parent module.
 */

export const RELEASE_AND_SECRETS_REGISTER_ITEMS = [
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
          { path: 'scripts/chunk-budget.json', contains: '"precacheKiB": 4687' },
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
        id: 'decision-quarantine-store-missing',
        title: 'Decide whether to build a storage quarantine store',
        summary:
          'WO-59 asked for a quarantine viewer for corrupt or set-aside database and image copies. No storage quarantine store exists in the app or in the engine, so nothing sets copies aside and the viewer can only say the list is unavailable.',
        action:
          'Say whether to build a storage quarantine store first, or close WO-59.',
        doneWhen:
          'A storage quarantine store lists set-aside copies and the viewer shows them, or WO-59 is closed as not needed.',
        tier: 'soft',
        evidence: [
          {
            path: 'src/domain/quarantineSummary.ts',
            contains: 'no storage quarantine store exists in the app or the engine yet',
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
        id: 'hold-agents-md-trim',
        title: 'Decide the AGENTS.md trim',
        summary: 'Preflight found repeated wording in `AGENTS.md` that can be trimmed; Bo held the edit for you.',
        action: 'Say yes to trim the repeated wording, or keep `AGENTS.md` as it is.',
        doneWhen: '`AGENTS.md` is trimmed with gates green, or you accept it as is.',
        tier: 'soft',
        evidence: [{ path: 'AGENTS.md', contains: 'PLANS: mine=' }],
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
] as const;
