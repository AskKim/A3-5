/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Owner-register rows for Open owner calls about Breeding Record and task verbs, E-Legs, data exports with no screen, the desktop look, and prompts, engines and standing checks.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Row literals moved verbatim out of `src/domain/humanAttentionRegister.ts` (R10(a)). Same ids,
 * order, text, tiers and evidence; the public exports stay in the parent module.
 */

export const CALLS_OTHER_REGISTER_ITEMS = [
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
          { path: 'src/components/breeding/PairingLoggerSection.tsx', contains: 'Pregnancy check confirmed' },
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
          { path: 'src/components/speciesDashboard/TaskCheckoffTray.tsx', contains: 'Missed or slipped' },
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
        id: 'decision-engine-csv-local-day-slug',
        title: 'Decide whether the engine CSV export gets a local-day date slug',
        summary:
          "The engine CSV exporter's default file-name date slug (`localDateSlug`) uses the raw device clock, so when the device clock is off the export file name can carry the wrong day. The fix lives in the separate engine repository and needs a version bump of the pinned engine package.",
        action:
          'Say whether the engine CSV date-slug fix goes into the engine with a pinned package bump now, or stays as it is.',
        doneWhen:
          'The engine CSV export file name uses the skew-adjusted local day, or you have said the raw-clock name stays.',
        tier: 'soft',
        note: 'Open gap for Kim from the 2026-12-26 shape 62 locale sweep.',
        evidence: [
          { path: 'packages/engine/src/features/csv-exporter/csvExporter.ts', contains: 'localDateIsoFromDate(new Date())' },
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
        title: 'Decide whether the old prompt purge claim or the write path changes',
        summary:
          'The prompt rule that said to purge `/tmp` and non-essential caches is now the OPFS invariant in GUARDRAILS, while the write path purges `/tmp` only — approve closing the call (Correction), or add a cache purge to the write path (Purge)?',
        action:
          'Reply with one word: `Correction` or `Purge`. Then the affected screens follow your answer.',
        doneWhen: 'You have answered E1 with one word, and the affected screens match your answer.',
        tier: 'soft',
        note: 'OWNER-CALLS-2026-12-23 row E1; raised at PROMPT_CLAIMS_CHECK_2026-12-22.md:15-20; touches docs/agent/rules/GUARDRAILS.md; src/storage/sqliteIdbPersistence.ts:149-177, :210-246; src/storage/webSqliteAdapter.ts:174-176; packages/engine/src/engine/storage/opfsStream.ts:651-668, :708',
        evidence: [
          { path: 'docs/agent/state/OWNER-CALLS-2026-12-23.md', contains: '| E1 |' },
          { path: 'docs/agent/rules/GUARDRAILS.md', contains: 'Keep the IndexedDB, OPFS and memory invariants.' },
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
] as const;
