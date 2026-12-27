/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Owner-register rows for Open owner calls about navigation and Settings doors, the Import/Export hub, Settings sections and weight units, and the animal form and record.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Row literals moved verbatim out of `src/domain/humanAttentionRegister.ts` (R10(a)). Same ids,
 * order, text, tiers and evidence; the public exports stay in the parent module.
 */

export const CALLS_SCREENS_REGISTER_ITEMS = [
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
          { path: 'src/components/home/HomeSpeciesCardAlerts.tsx', contains: 'View Breeding' },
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
          { path: 'src/components/home/HomeSpeciesCardAlerts.tsx', contains: 'Tasks' },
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
          { path: 'src/domain/vaultKindLabels.ts', contains: 'Monthly Backup Copy' },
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
        id: 'decision-shortcuts-phone-door',
        title: 'Decide where the phone door to the shortcuts dialog belongs',
        summary:
          'At 390 there is no visible control that opens the keyboard shortcuts dialog: the header `Keyboard shortcuts help` button is `hidden sm:inline-flex`, the footer `Shortcuts (?)` button sits in the `hidden md:flex` footer, and Settings lists the shortcuts without a door. Only the `?` key opens it, which a touch-only phone cannot press.',
        action:
          'Choose where a phone-width door belongs, or say that the `?` key alone stays.',
        doneWhen:
          'A phone keeper can reach the shortcuts dialog at 390 in the way you chose, or the findings page records that the door stays hidden.',
        tier: 'soft',
        note: 'Raised by the 2026-12-26 small-dialogs keeper walk, row 3.',
        evidence: [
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
        note: 'Raised by the 2026-12-26 small-dialogs keeper walk, row 5.',
        evidence: [
          {
            path: 'src/components/animalEditor/useAnimalEditorModalUnits.ts',
            contains: 'const requestClose = () => {',
          },
        ],
      },
] as const;
