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

import { CALLS_OTHER_REGISTER_ITEMS } from './humanAttentionRegister/callsOther';
import { CALLS_SCREENS_REGISTER_ITEMS } from './humanAttentionRegister/callsScreens';
import { RELEASE_AND_SECRETS_REGISTER_ITEMS } from './humanAttentionRegister/releaseAndSecrets';
import { SCREENS_AND_DEVICES_REGISTER_ITEMS } from './humanAttentionRegister/screensAndDevices';
import { UNASSIGNED_DECISION_REGISTER_ITEMS } from './humanAttentionRegister/unassignedDecisions';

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
  ...RELEASE_AND_SECRETS_REGISTER_ITEMS,
  ...UNASSIGNED_DECISION_REGISTER_ITEMS,
  ...SCREENS_AND_DEVICES_REGISTER_ITEMS,
  ...CALLS_SCREENS_REGISTER_ITEMS,
  ...CALLS_OTHER_REGISTER_ITEMS,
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
      'decision-quarantine-store-missing',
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
      'decision-engine-csv-local-day-slug',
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
