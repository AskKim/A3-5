/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Everything that waits on a person, in one list: release checks, owner
 * decisions, accounts and secrets, repository settings, and device proofs. Each row is marked
 * hard (work stops or breaks without it) or soft (a decision or proof that never blocks a build).
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Human Attention Register (`@domain/humanAttentionRegister.ts`): logic and types over the rows in
 * `humanAttentionRegister.data.json`. `HUMAN_QUEUE.md` is the one source of the owner's queue and
 * the place to edit a row; the verify gate fails when the markdown and JSON data disagree in any
 * row, field, tier or evidence anchor. The module is dependency-free and DOM-free.
 *
 * The queue is open-only: every row is unfinished work, and a finished row is deleted in the run
 * that finishes it. `hard` blocks or risks a lockout; `soft` is a non-blocking decision or proof.
 * Each row's `evidence` names a file and anchor that keep the claim true; `plan` tracks an open
 * plan step. `HUMAN_REGISTER_REVIEWED_ON` is a reader stamp, not a deadline.
 */

import registerData from './humanAttentionRegister.data.json' with { type: 'json' };

/** A file that must still say something, for the claim above it to still be true. */
interface HumanRegisterEvidence {
  /** Repository-relative path the gate reads. */
  readonly path: string;
  /** Text the file must still contain. */
  readonly contains: string;
}

/** How much a row can block. */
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
  /** A handoff/plan this row tracks; it must still contain an open `[TODO]`/`[WIP]` step. */
  readonly plan?: string;
}

/** A group of rows. */
export interface HumanRegisterSection {
  readonly id: string;
  readonly title: string;
  readonly intro: string;
  readonly items: readonly HumanRegisterItem[];
}

/** Shape of `humanAttentionRegister.data.json`. */
interface HumanRegisterData {
  readonly reviewedOn: '2026-12-23';
  readonly sections: readonly {
    readonly id: string;
    readonly title: string;
    readonly intro: string;
    readonly itemIds: readonly string[];
  }[];
  readonly items: readonly HumanRegisterItem[];
}

const REGISTER_DATA = registerData as HumanRegisterData;

/** Day the register was last reconciled with the repo, shown to the reader as a stamp. */
export const HUMAN_REGISTER_REVIEWED_ON: '2026-12-23' = REGISTER_DATA.reviewedOn;

const ALL_REGISTER_ITEMS: readonly HumanRegisterItem[] = Object.freeze(REGISTER_DATA.items);

export const HUMAN_REGISTER_SECTIONS: readonly HumanRegisterSection[] = Object.freeze(
  REGISTER_DATA.sections.map((section) => ({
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
