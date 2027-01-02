/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

/**
 * PART 1 — FOR HUMANS: Admin module reference rows for the content screens and workspaces.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Second group of `ADMIN_MODULE_REFERENCE_TABLE`, split out of `moduleReferenceTableData.ts`: the
 * content screens and workspaces, from Dashboard through Printable Binder.
 */

import type { ModuleReference } from './moduleReferenceTableDataFramework';

export const ADMIN_MODULE_REFERENCE_SCREENS_ROWS = {
  // ── Content: screens and feature packs ─────────────────────────────────────────────────
  dashboard: {
    id: 'dashboard',
    title: 'Species Dashboard',
    summary:
      'Per-species start screen: quick actions, kindling card, open tasks and hub modules.',
    suite: 'src/components/__tests__/speciesDashboardHub.render.test.tsx',
    evidence: 'tested',
    hideEffect: 'screen',
    hideNote:
      'Route id — hiding it removes the screen, nav entry and D shortcut; home cards stay but lose Open Hub. The change lands at the next build.',
  },
  herd: {
    id: 'herd',
    title: 'Herd Registry',
    summary:
      'Every animal for the active species: search, filters, sort, bulk actions, animal page.',
    suite: 'src/components/__tests__/herdRegistry.render.test.tsx',
    evidence: 'tested',
    hideEffect: 'screen',
    hideNote:
      'Route id — hiding it removes the registry, nav entry and R shortcut; herd links go Home. The change lands at the next build.',
  },
  bench: {
    id: 'bench',
    title: 'Clipboard',
    summary:
      'Clipboard: fast weights, BCS, trims and notes in a queue with quick-add, auto-advance, Cards/Table view.',
    suite: 'src/components/__tests__/reportsJournalBench.render.test.tsx',
    evidence: 'untested',
    hideEffect: 'screen',
    hideNote:
      'Route id — hides Clipboard, nav/More entries, Dashboard quick action and Clipboard tile, Herd Clipboard button, K shortcut; records stay. /bench/ goes Home with the hidden-module notice. The change lands next build.',
  },
  breeding: {
    id: 'breeding',
    title: 'Breeding Record',
    summary:
      'Pairing logger, due-date tasks, calendar and litter ledger.',
    suite: 'src/components/__tests__/breedingScreen.deep.render.test.tsx',
    evidence: 'tested',
    hideEffect: 'screen',
    hideNote:
      'Route id — nav entry, B shortcut, dashboard quick action go; links go Home, Growth Lab hides too. The change lands at the next build.',
  },
  growth: {
    id: 'growth',
    title: 'Growth & Survival Lab',
    summary:
      'Comparative weight-at-age and ADG charts, target curves, seasonal litter survival curves and parent rankings.',
    suite: 'src/components/__tests__/growthAndSurvivalLab.deep.render.test.tsx',
    evidence: 'tested',
    hideEffect: 'screen',
    hideNote:
      'Hidden by Kim’s 2026-12-21-growth-chart-decision ruling (2026-12-15). Route id — owned by breeding; hides the screen, Breeding page button, top-bar/More links, animal-page Growth Chart button and weight trend chart, herd Compare Rate of Gain button and Litter Weight-Gain Milestones card. Weights and care stay in backups; Log weight or care stays.',
  },
  pedigree: {
    id: 'pedigree',
    title: 'Pedigree Explorer',
    summary:
      '3–8-gen interactive tree with COI, ancestor drilling and printable pedigrees.',
    suite: 'src/components/__tests__/pedigreeExplorer.render.test.tsx',
    evidence: 'tested',
    hideEffect: 'screen',
    hideNote:
      'Route id — hides screen, nav, P shortcut, quick action, Herd Pedigree button; links go Home. Clipboard Pedigree / Print stays (defect); Herd formal print stays.',
    checks: [
      {
        by: 'ai',
        who: 'Codebuff',
        on: '2026-12-03',
        what: 'Primary photo is passed into the printed .HTM / PDF pedigree and the shareable card, and the Settings toggle suppresses it again.',
      },
    ],
  },
  feed: {
    id: 'feed',
    title: 'Feed Ledger',
    summary:
      'Feed inventory & lots: purchases, tag scans, allocations, cost per animal per day and biosecurity purge.',
    suite: 'src/components/__tests__/feedLedger.render.test.tsx',
    evidence: 'tested',
    hideEffect: 'screen',
    hideNote:
      'Hidden by Kim’s 2026-12-14 decision: Feed stays off; intertwined with the other four, so returning alone needs proof. Route id — hides screen, nav, F shortcut, dashboard/home feed cards, Cages feedlot controls; links go Home; data stays.',
  },
  economics: {
    id: 'economics',
    title: 'Economics & 4-H Ledger',
    summary:
      'Ledger with receipts, animal/litter P&L, meat/pelt yields, mileage tax log and 4-H/FFA books.',
    suite: 'src/components/__tests__/economicsLedger.render.test.tsx',
    evidence: 'tested',
    hideEffect: 'screen',
    hideNote:
      'Hidden: not released. Route id — hub tile, E shortcut and route go; Acquisition Cost, Stud / Service Fee and Mileage & Tax Log go. Next build stubs screen.',
  },
  crm: {
    id: 'crm',
    title: 'Client CRM, Waitlist & Deposits',
    summary:
      'Buyer contacts, ranked waitlist matching, animal/litter reservations with deposits, sales agreements and buyer messages.',
    suite: 'src/components/__tests__/clientCrm.deep.render.test.tsx',
    evidence: 'tested',
    hideEffect: 'screen',
    hideNote:
      'Hidden by Kim’s 2026-12-14 decision: Client CRM stays off; not a bundle, it may return with its own proof. Route id — removes hub CRM card, mobile nav and C shortcut; the change lands at the next build.',
  },
  reports: {
    id: 'reports',
    title: 'Reports',
    summary:
      'Per-species reports for herd, breeding, health, sales and finance, with filters, CSV and print/PDF export.',
    suite: 'src/components/__tests__/reportsJournalBench.render.test.tsx',
    evidence: 'tested',
    hideEffect: 'screen',
    hideNote:
      'Switched off 2026-12-07 (d8a2db74b); CHANGELOG says Reports is not in this build; no decision row. Route id — removes screen, report catalogue, O shortcut, nav entries and Import/Export hub Printable Reports button; change lands at the next build.',
  },
  memo: {
    id: 'memo',
    title: 'Memo Pad',
    summary:
      'Memo Pad: permanent scratch pad per species and a shared All Species pad, with formatting, templates, preview, autosave, Dashboard pin and feed run list.',
    suite: 'src/domain/__tests__/speciesMemo.test.ts',
    evidence: 'untested',
    hideEffect: 'screen',
    hideNote:
      'Route id — hides the memo screen, nav, menu and phone More entries, home Memo buttons, dashboard pinned memo card and Memo Pad tile; saved pads stay. /memo/ falls to Home with no notice. The change lands at the next build.',
  },
  journal: {
    id: 'journal',
    title: 'Personal Journal',
    summary: 'Species journal: dated rich notes and checklists, colour categories, stars, pinning, #tags, search, photos, linked animals, dictation, Markdown, CSV and print export.',
    suite: 'src/components/__tests__/journalScreen.deep.render.test.tsx',
    evidence: 'tested',
    hideEffect: 'screen',
    hideNote:
      'Hidden by Kim’s choice (2026-12-12) for the lean V3 release; turning it on needs a real door in the same change, or it is a screen with no way in. Route id — removes the screen and its chunk in the next build, J shortcut, hub tile, empty-hub launcher, Memo Pad button and phone More entry; /journal/ falls to Home with no notice.',
  },
  judge: {
    id: 'judge',
    title: "The Judge's Notebook",
    summary:
      'Show judging: bids, contracts, clubs, mileage and expenses; CSV and annual report exports.',
    suite: 'src/components/__tests__/judgeNotebook.render.test.tsx',
    evidence: 'tested',
    hideEffect: 'screen',
    hideNote:
      'Hidden by Kim’s 2026-12-14 decision: stays off; may return alone with its own proof. Route id — removes screen, G shortcut, dashboard card and Settings toggle; links go Home.',
  },
  genetics: {
    id: 'genetics',
    title: 'Genetics Lab',
    summary:
      'Genetics Lab: carrier status and genotypes, test candidates, side-by-side pairing comparison and a what-if coat sandbox.',
    suite: 'src/domain/__tests__/geneticsEngine.test.ts',
    evidence: 'tested',
    hideEffect: 'screen',
    hideNote:
      'Hidden by Kim’s 2026-12-14 decision: stays off; may return alone with its own proof. Route id — removes screen, dashboard launcher and quick-jump entry, and genetics panels in Breeding, herd, pedigree, animal editor and print; links go Home; data stays.',
  },
  tasks: {
    id: 'tasks',
    title: 'Tasks',
    summary:
      'The species task list: add a task, tick it off or delete it, and open the animal it belongs to; the hub task block and launcher are the same module.',
    suite: 'src/components/__tests__/tasksScreen.render.test.tsx',
    evidence: 'tested',
    hideEffect: 'screen',
    hideNote:
      'Hides Tasks, hub launcher and task block, Home task count, task alert and Week Ahead card, phone More entry, and task naming, calendar export and auto-send controls in Settings; records stay. /tasks/ goes Home with the hidden-module notice.',
  },
  shows: {
    id: 'shows',
    title: 'Shows & Events',
    summary:
      'The exhibitor show ledger for a species: show strings, entry deadlines, entered animals, placements, awards, judge notes, E-Leg certificates, and the entry-form and remark-card documents.',
    suite: 'src/components/__tests__/showsScreen.render.test.tsx',
    evidence: 'tested',
    hideEffect: 'screen',
    hideNote:
      'Hidden by Kim’s ruling (2026-12-13): Shows returns later with legs and judges. Hides the Shows & Events screen and chunk, its hub card and "Open Shows & Events" button, hub pulse tile, phone More entry, Show Season Kickoff pack in Seasonal Checklists, Show Legs Won in the animal editor, the care journal show heading and entries, show counts and events in the Breeding Calendar, and show columns and metrics in the Male and Female reports; show records, animal Show Legs / GC honors block and awards line stay, and the judge notebook is unaffected.',
  },
  'e-legs': {
    id: 'e-legs',
    title: 'E-Legs',
    summary:
      "The leg ledger for a species: each animal's effective legs toward a Grand Championship, the judges who gave them, certificate numbers, the certificate vault, and logging a leg from one place.",
    suite: 'src/components/__tests__/eLegsScreen.render.test.tsx',
    evidence: 'tested',
    hideEffect: 'screen',
    hideNote:
      'Hidden by Kim’s ruling (2026-12-13): E-Legs is hidden and the legs an animal earned stay on the animal; the screen returns with legs and judges. Hides the E-Legs screen and chunk, the E-Legs button on the herd screen (stubbed out of the build), and E-Leg certificate thumbnails and captions on the animal profile (the E-Leg Certificates heading and count stay); show records and certificate photos stay in shows, the profile keeps its read-only leg summary, and no leg count changes.',
  },
  calendar: {
    id: 'calendar',
    title: 'Calendar',
    summary:
      'One month view of everything dated for a species: shows and entry deadlines, open tasks, and breedings (bred and due), with moon phases and holiday markers.',
    suite: 'src/components/__tests__/calendarScreen.render.test.tsx',
    evidence: 'tested',
    hideEffect: 'screen',
    hideNote:
      'Hidden by Kim’s decision of 2026-12-14: Calendar stays off for now, and its doors leave with the module. Hides the Calendar screen and its screen chunk, the Calendar entry in the phone More sheet, the Calendar option in the phone Customize bar slots and the hub QUICK ACTIONS → Customize slots, the Calendar result in the Quick-Jump Finder, and the calendar sync words in the Shortcuts Help Settings row; show, task and breeding records stay, the breeding calendar in Breeding keeps its own month grid, and the screen returns when the door is built.',
  },
  healthReference: {
    id: 'healthReference',
    title: 'Health Library',
    summary:
      'Offline health reference wikis and locally stored vet PDFs, opened from the animal page, dashboard and Settings.',
    suite: 'src/domain/__tests__/healthReference.test.ts',
    evidence: 'untested',
    hideEffect: 'launcher',
    hideNote:
      'Hidden because the local health wiki and vet PDF library are not ready for keepers. No route: hiding it removes the Home vet PDF backup reminder banner with its Mark Backed Up Today, Open Vet PDF Folder and Snooze 7d buttons; the Health Library button in Settings; the Health Wikis & Vet PDFs button in Settings → App Info (where the heading changes from Backup & Health Library to Backup); the Health Wikis & Vet PDFs buttons on the hub and the animal page; and the Health Library modal. The phone More sheet has no Health entry either way. Its module is stubbed out next build; the vet PDF reminder leaves, while the reminder engine stays in the shell.',
  },
  binder: {
    id: 'binder',
    title: 'Binder',
    summary:
      'The printable per-species reference book: table of contents, herd sheets, embedded pedigrees, breedings, cages and memos.',
    suite: 'src/domain/__tests__/binder.test.ts',
    evidence: 'tested',
    hideEffect: 'launcher',
    hideNote:
      'Hidden because the printable binder is not part of this release. No route: hiding it removes the Printable Binder pulse card (Printable Binder / Print, PDF or .HTM book), the hub header button Printable Rabbit Binder, and changes the hub backup button from Backup Rabbit (.ZIP + Binder) to Backup Rabbit (.ZIP); closes the Rabbit Binder modal and its options with no opener left; the binder option bar leaves through the build stubs, so Ink-Saver (Black & White) leaves shared print previews such as Pedigree Export .HTM / Print PDF; in Import/Export the Complete Backup + Binders (.ZIP) button becomes Complete Backup (.ZIP), the Export Rabbit Printable Binder (.HTM) exporter and the Include archived / sold in Binder label leave, and the Include printable Binder pages in the complete backup checkbox stays visible as it is. The print modal and the binder generator are shared with screens that stay, as MODULE_SHARED_CODE records; nothing else is removed.',
  },
} as const satisfies Readonly<Record<string, ModuleReference>>;
