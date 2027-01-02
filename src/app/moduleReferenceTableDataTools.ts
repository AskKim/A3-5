/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

/**
 * PART 1 — FOR HUMANS: Admin module reference rows for the content tools and feature packs.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Third group of `ADMIN_MODULE_REFERENCE_TABLE`, split out of `moduleReferenceTableData.ts`: the
 * content tools and feature packs, from QR codes through the Vet Visit Packet.
 */

import type { ModuleReference } from './moduleReferenceTableDataFramework';

export const ADMIN_MODULE_REFERENCE_TOOLS_ROWS = {
  'qr-codes': {
    id: 'qr-codes',
    title: 'QR codes & scannable cards',
    summary:
      'Offline QR payload and printed home: the QR card buttons on the species hub and facility board, the batch-print QR toggle, and the QR block on a thermal cage card.',
    suite: 'src/domain/__tests__/qrCode.test.ts',
    evidence: 'untested',
    hideEffect: 'launcher',
    hideNote:
      'No route: QR buttons leave species hub, facility board — hub QR Cards, herd toolbar and Bench header Scan Card, facility Print All QR Cards, Print Row QR Cards (N). Cages subtitle Visual hutch-row board & QR cage cards → Visual hutch-row board. Batch print loses QR Cards (8-Up) layout and QR Profile Codes checkbox; QR Cage Cards — Rabbit Facility (11) preview and phone-scan note leave; single cage card preview loses QR Profile Code checkbox and QR Barn Card label preset; printed cage card has no QR block. Cards, QR codec, deep-link payload stay. OPEN: share card QR decodes to local address, no pedigree, opens nothing on buyer’s phone (card words fixed 7c470ae21); qr-codes not in V3 tag. 3 questions for Kim next worked: keep share card QR; apply/retire PEDIGREE_QR_GENERATIONS = 3; is pedigree QR reachable in keeper build?',
  },
  'youth-4h-books': {
    id: 'youth-4h-books',
    title: '4-H project books',
    summary:
      'One 4-H youth project record book per project year: member, club, enrolled stock, feed logs and a printable completion report.',
    suite: 'src/components/__tests__/economicsLedger.render.test.tsx',
    evidence: 'tested',
    hideEffect: 'launcher',
    hideNote:
      'Hidden with Economics ledger; no route. 4-H · 2026 Active Walk 4-H Book card leaves Economics project list; 4-H Youth Project leaves project book modal; 4-H — Walk 4-H Book (2026) leaves ledger link select; no 4-H book listed/created; FFA books unaffected. New Project Book stays: opens Create FFA Project Book, loses 4-H Youth Project; Club / FFA Chapter → FFA Chapter. Shared tab → FFA Project Books (1). FFA · 2026 Active Walk FFA Book card stays; FFA creation works; Link FFA Project Book (optional) keeps FFA option. Hub tile → Economics & FFA Ledger, 0 ledger · 0 yield · 1 FFA; heading → Rabbit Economics, Yields & FFA Books; subtitle loses 4-H / FFA; empty state → No FFA Project Record Books Yet / Create FFA Project Book. Ledger link field → Link FFA Project Book (optional); Reports → Youth / FFA, FFA Youth Project Books (Rabbit), 28 reports.',
  },
  'youth-ffa-books': {
    id: 'youth-ffa-books',
    title: 'FFA project books',
    summary:
      'One FFA supervised agricultural experience book per project year: chapter, advisor, enrolled stock, feed logs and a printable completion report.',
    suite: 'src/components/__tests__/economicsLedger.render.test.tsx',
    evidence: 'untested',
    hideEffect: 'launcher',
    hideNote:
      'FFA · 2026 Active Walk FFA Book card leaves Economics project list; FFA SAE / Project leaves project book modal; FFA — Walk FFA Book (2026) leaves ledger link select; no FFA book created. New Project Book stays: Create 4-H Project Book, 4-H Youth Project only; Club / FFA Chapter → Club / Chapter. Shared tab stays 4-H Project Books (1). 4-H · 2026 Active Walk 4-H Book card, 4-H creation stay; Link 4-H Project Book (optional) keeps 4-H option. Hub tile → Economics & 4-H Ledger, 0 ledger · 0 yield · 1 4-H; heading → Rabbit Economics, Yields & 4-H Books, subtitle loses / FFA; empty state → No 4-H Project Record Books Yet / Create 4-H Project Book. Reports: Youth / 4-H; 4-H Youth Project Books (Rabbit); 28 reports.',
  },
  cages: {
    id: 'cages',
    title: 'Cages, pens & the facility board',
    summary:
      'Housing locations with capacity, species hub Cages & Pens block, full-screen facility pen board, cage assignment fields on animal profile/editor, and Bench cage walkthrough.',
    suite: 'src/components/__tests__/cagesHiddenModule.render.test.tsx',
    evidence: 'untested',
    hideEffect: 'launcher',
    hideNote:
      'Hidden by Kim’s HIDE-CAGES-1 ruling (2026-12-15) for V3. No route. Hidden: hub cage block, its over-capacity alert, full-screen Rabbit Facility Pen & Hutch-Row Board and animal profile/list/editor cage fields leave; Bench loses Cage Move, row filter and cage walkthrough, runs its animal walkthrough lane over stored cage assignments; stored cages and assignments, backups, CSV import/export and restores stay. Daily Chores and Bench Mode slot: Tasks + Breedings + Cages → Tasks + Breedings; Tap any checkbox cage-side to mark completed → Tap any checkbox to mark completed. Bench description changes; Cage Walkthrough Queue (11) → Animal Walkthrough Queue (11); Save & Next Cage → Save & Next Animal; working line loses Hutch cage suffix. Shortcuts Help Bench words change; herd search name loses or cage.',
  },
  wool: {
    id: 'wool',
    title: 'Wool & fiber harvests',
    summary:
      'Wool/fiber harvests, IAGARB scoring.',
    suite: 'src/components/__tests__/woolHiddenModule.render.test.tsx',
    evidence: 'tested',
    hideEffect: 'launcher',
    hideNote:
      'WOOL-HIDE-1 ruling. No route; panel/save/delete are build stubs, unmounted. Panel drops Wool / Fiber Harvests & IAGARB Scoring, description, Log Wool Harvest, Save Harvest, Delete wool harvest, No wool harvests recorded for this animal yet. Print drops both IAGARB German Angora controls (Layout:, quick style preset); preview loses Wool / Fiber: 750g total (...) line. Show Entry Form drops Enter Fur / Wool, FUR/WOOL, Fur / Wool Entries: 0 (Total Entries stays); Remark Cards lose ☐ Fur / Wool Quality. Stored wool records, backups and restores stay.',
  },
  'storage-forecast': {
    id: 'storage-forecast',
    title: 'Storage Forecast',
    summary:
      'Card inside Device Storage shows quota used, recent growth, an honest fill-up window when history supports one, and top space contributors with safe trim links.',
    suite: 'src/domain/__tests__/storageForecast.test.ts',
    evidence: 'untested',
    hideEffect: 'launcher',
    hideNote:
      'Hidden by Kim’s 2026-12-27 rule for a new feature beyond a small quality-of-life item. No route: hidden omits the Settings Storage card and stubs its module from keeper build. Card shows Storage Forecast, used/free, growth estimate sentence or Not enough growth history yet, top space contributors with record and photo counts, Backup Copies, Photo Management; nothing is deleted automatically. Stored localStorage history stays untouched.',
  },
  'rescue-bundle': {
    id: 'rescue-bundle',
    title: 'Rescue Bundle',
    summary:
      'One-tap Download Rescue Bundle button on the Developer page and quiet link in Backup Copies pack the database copy, a JSON copy of the same records, rolling safety copies, diagnostics, the recent error log and the storage summary in a zip with honest MANIFEST.txt. Home footer points to Developer.',
    suite: 'src/domain/__tests__/rescueBundleManifest.test.ts',
    evidence: 'untested',
    hideEffect: 'launcher',
    hideNote:
      'Hidden by Kim’s 2026-12-27 rule for a new feature beyond small quality-of-life work. No route: when hidden, Developer omits the Rescue Bundle card; Backup Copies omits the quiet link; both exports are stubbed out of keeper build. Home footer stays. Assembly is read-only and never writes or deletes stored data.',
  },
  'withdrawal-poster': {
    id: 'withdrawal-poster',
    title: 'Withdrawal Hold Board',
    summary:
      'Species Hub strip “Rabbit withdrawal holds” with Print Hold Board and preview titled “Withdrawal Hold Board — Rabbit” (Share HTML File, Save HTML File, Print); prints empty-state sheet (“No active withdrawal holds as of …”) or CLEAR DATE MISSING — HOLD.',
    suite: 'src/domain/__tests__/withdrawalHoldPoster.test.ts',
    evidence: 'untested',
    hideEffect: 'launcher',
    hideNote:
      'Hidden by Kim’s rule of 2026-12-27 for a new feature beyond a small quality-of-life item. No route. Set `withdrawal-poster` ACTIVE. While hidden the Species Hub strip, Print Hold Board and preview leave, the poster and print preview are stubbed out of the keeper build, and Herd keeps Sort: Withdrawal Clear Date.',
  },
  'scoped-cache-reset': {
    id: 'scoped-cache-reset',
    title: 'Scoped Cache Reset',
    summary:
      'A cache reset panel in Database Health and Photo Pruner & Cache Recovery that clears only the cache for the page\'s own path. Counts workers: “Service workers for this path: 1 to unregister; 1 other-scope worker(s) stay.” Clear App Shell Cache opens a warning that herd records, photos and browser database data are not touched; Confirm Clear App Cache or Cancel (Escape) follows, then “Cleared … Left … Herd records, photos and browser database data were not changed.” Sibling deployments and the pedigree-manual-offline cache stay.',
    suite: 'src/domain/__tests__/scopedCacheFilter.test.ts',
    evidence: 'untested',
    hideEffect: 'launcher',
    hideNote:
      'Hidden by Kim’s rule of 2026-12-27 for a new feature beyond a small quality-of-life item. No route: while hidden Database Health, Photo Pruner & Cache Recovery omits the Scoped Cache Reset preview and button, and the panel is left out of the keeper build. Reset DB Connection (Keep Data), Purge Stale Caches + Retain Backup and Purge & Rebuild Local DB (Auto-Backup First) stay. Clearing stays inside the cache paths it names and never deletes IndexedDB, OPFS or localStorage herd data.',
  },
  'linebreeding-map': {
    id: 'linebreeding-map',
    title: 'Linebreeding Map',
    summary:
      'Repeated-ancestor badges, exact Sire and Dam counts, and branch highlighting on the Pedigree canvas. Linebreeding Map toggle shows the Repeated ancestors legend; empty tree says 0 repeated and “No repeated ancestors in this N-generation tree.” Pick a legend row for “Highlighted …”; Clear highlight or Escape gives “Highlight cleared.” and off gives “Linebreeding map hidden.” No launcher and no Quick-Jump entry; reached only from Pedigree.',
    suite: 'src/domain/__tests__/linebreedingMap.test.ts',
    evidence: 'untested',
    hideEffect: 'controls',
    hideNote:
      'Hidden by Kim’s rule of 2026-12-27 for a new feature beyond a small quality-of-life item. No route. Set `linebreeding-map` ACTIVE in src/app/moduleHiderIds.ts. While hidden the Pedigree canvas omits the map controls and overlay, and the panel module is stubbed out of the keeper build.',
  },
  descendants: {
    id: 'descendants',
    title: 'Descendant Poster',
    summary:
      'On Pedigree only; no launcher, route or Quick-Jump. With offspring, the Kit (1): strip adds “1 child · 2 grandchildren · 3 descendants”, a Descendant Poster button (title “Print a descendant poster”) and an Active only checkbox (off by default). Off keeps archived, deceased and sold descendants; on drops them and can show “0 children · 0 grandchildren · 0 descendants”. The preview “Descendant Poster — <name>” has Share HTML File, Save HTML File and Print; headed “<workspace> · Rabbit · Descendant Chart”, it shows notes like “(Archived)”, “Show winner · 2 legs” and “Printed … · Depth 4 · All descendants” or “Active only”, and says “No descendants recorded.” when the chart is empty. Over 100 printed nodes: “Showing first 100 of N descendants. The printed chart stops at 100 nodes; the total counts every generation to depth 4.”',
    suite: 'src/domain/__tests__/descendantTree.test.ts',
    evidence: 'untested',
    hideEffect: 'controls',
    hideNote:
      'Hidden by Kim’s rule of 2026-12-27 for a new feature beyond a small quality-of-life item. No route. Set `descendants` ACTIVE in src/app/moduleHiderIds.ts. While hidden the Kit (1): chips and other Pedigree actions (Export .HTM / Print PDF, Blank Template, Transfer Packet, Emergency Summary) stay; the totals, Descendant Poster button and Active only checkbox leave, and the module is stubbed out of the keeper build.',
  },
  ownership: {
    id: 'ownership',
    title: 'Co-Ownership / Lease',
    summary:
      'In Edit on an animal only; no launcher, route or Quick-Jump entry. An optional “Co-Ownership / Lease (optional)” fold holds “Arrangement” (“Sole owner”, “Co-owned”, “On lease”, “Stud service”), “Partner farm or person (optional)”, “Lease return date (optional)” and “Custom pedigree line (optional)” (placeholder “Owned by Farm A / Leased to Farm B”). It opens by itself when an arrangement, partner, date or custom line is saved. With the Shareable Pedigree Card on, it prints “Owned by <owner> / Co-owned with <partner>”, “Owned by <owner> / Leased to <partner>” or “Owned by <owner> / Stud service: <partner>”; a custom line wins, and plain Sole owner adds no line.',
    suite: 'src/domain/__tests__/ownershipAttribution.test.ts',
    evidence: 'untested',
    hideEffect: 'controls',
    hideNote:
      'Hidden by Kim’s rule of 2026-12-27 for a new feature beyond a small quality-of-life item. No route. Set `ownership` ACTIVE in src/app/moduleHiderIds.ts. While hidden the animal editor omits the Co-Ownership / Lease (optional) fold; the Owner field, the More details (optional) folds and the rest of the editor stay. The keeper build stubs out the fold, its save helper and the Shareable Pedigree Card attribution line.',
  },
  'vet-visit-packet': {
    id: 'vet-visit-packet',
    title: 'Vet Visit Packet',
    summary:
      'On an animal profile only, from a “Vet Visit Packet” button (title “Print a one-page vet visit summary with weights, care notes and active withdrawal holds”); no route or Quick-Jump entry. The button opens a preview titled “Vet Visit Packet — <name>” with Share HTML File, Save HTML File and Print. The sheet is titled “Vet Visit Packet — <name>”, with “<workspace> · Prepared <date> · Offline summary from stored records” and the sections Signalment, Recent Weights (Up to 6), Active Medication Withdrawals, Care Notes — Last 14 Days and Owner Notes for the Vet. Missing values show Not recorded, no active holds says “None active as of <date>.”, and the footer says “Generated on this device from stored records. Blank fields mean no record was entered.”',
    suite: null,
    evidence: 'untested',
    hideEffect: 'launcher',
    hideNote:
      'Hidden by Kim’s rule of 2026-12-27 for a new feature beyond a small quality-of-life item. No route. Set `vet-visit-packet` ACTIVE in src/app/moduleHiderIds.ts. While hidden the animal profile omits the Vet Visit Packet button; Pedigree, Print or save PDF, Birth Certificate, Edit and the Weights & Care Journal stay, and the button module is stubbed out of the keeper build.',
  },
  'for-sale': {
    id: 'for-sale',
    title: 'For Sale Showcase',
    summary:
      'A buyer-facing booth and its printables: the read-only Buyer Showcase View opened from for-sale herd stock or a show day, the offline Showcase (.html) twin, the 4-Up and 6-Up cutout hang-tags and the two-page New-Owner Welcome Booklet. Asking price, coat genotypes and the 3-generation pedigree preview are each off until the keeper turns them on.',
    suite: null,
    evidence: 'untested',
    hideEffect: 'launcher',
    hideNote:
      'No route yet; registered with defaultStatus hidden (T4-02). While hidden Herd and Shows keep their own actions but lose Open Buyer Showcase View, the batch print panel loses the hang-tag layouts, and the animal profile, herd sale actions and the complete-sale dialog lose Print New-Owner Welcome Booklet; the showcase, hang-tag and booklet modules are stubbed out of the keeper build. Nothing private is ever printed: purchase cost, cull remarks, health notes, buyer records and non-sale animals stay out of every buyer page.',
  },
} as const satisfies Readonly<Record<string, ModuleReference>>;
