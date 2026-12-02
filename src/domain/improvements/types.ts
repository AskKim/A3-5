/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The shapes the list of fixes uses, kept in one place so each part can refer to them.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Shared registry types. These live apart from `improvementRegistry.ts` so the entry part modules
 * can be typed without importing the registry that assembles them — a type-only cycle is still a
 * cycle to the layer analyser, and this module breaks it for real.
 */

export type ImprovementCategory =
  | 'backup-safety'
  | 'alerts-home'
  | 'species-ux'
  | 'stability-pwa'
  | 'ci-tooling'
  | 'diagnostics-sync'
  | 'workflow-polish';

/**
 * A thread of work, wider than `category`.
 *
 * One topic gathers the entries a reader looks for together, so a new slice can extend the newest
 * active entry of its topic instead of taking an id per step. The catalogue, the category defaults
 * and the path classification live in `improvements/topics.ts` and `improvements/granularity.ts`.
 */
export type ImprovementTopicId =
  | 'gate-chain'
  | 'ledger-registry'
  | 'plan-protocol'
  | 'release-android'
  | 'build-bundle'
  | 'storage-safety'
  | 'sync-diagnostics'
  | 'species-domain'
  | 'app-shell-ux'
  | 'data-import-export';

export interface ImprovementInvariant {
  /** Workspace-relative POSIX path, e.g. `src/domain/models.ts` */
  filePath: string;
  /** Identifiers, functions, or critical guards that must remain present in this file */
  requiredSubstrings: string[];
  /** Anti-patterns or regressions that must NOT reappear in this file */
  forbiddenSubstrings?: string[];
  /**
   * Short explanation of why this check exists. Usually omitted from entries: the prose lives in
   * `improvements/rationales.ts` and is resolved through `resolveEntryRationales` only where it is
   * displayed, so the registry chunk stays lean.
   */
  rationale?: string;
}

/** Rationale prose keyed `${entryId}#${filePath}#${ordinalForThatFile}`, see `improvements/rationales.ts`. */
export type ImprovementRationaleMap = Readonly<Record<string, string>>;

/**
 * The three prose fields of an entry, resolvable apart from its code invariants.
 *
 * Lazy registry prose: the ledger render takes these from a resolved map instead of reading them off
 * the entry, so a per-id module can supply them later without the render changing. Invariants, files
 * and titles stay on the entry because they are small and the verifier reads them synchronously.
 */
export interface ImprovementProse {
  summary: string;
  userIntent: string;
  restorePlaybook: string[];
}

/** Prose for every entry id, as returned by `loadImprovementsProse`. */
export type ImprovementProseMap = Readonly<Record<string, ImprovementProse>>;

export type ImprovementRelease = 'alpha-2' | 'alpha-3' | (string & {});

export interface ImprovementEntry {
  id: string;
  title: string;
  category: ImprovementCategory;
  /**
   * Thread this work belongs to. Omitted, `resolveImprovementTopic` derives it from the entry's
   * working files and, failing those, from its `category` — so an entry only names a topic when the
   * default would hide where the work belongs.
   */
  topic?: ImprovementTopicId;
  release?: ImprovementRelease;
  source: 'session' | 'github-preserved';
  /**
   * Prose is optional: S2 of `handoff-registry-prose-split` moved the per-file entries' prose into
   * `improvements/prose/`, and `loadImprovementsProse()` resolves it. Frozen legacy parts still carry
   * it inline until their own slice moves it, so every render reads `prose?.[entry.id] ?? entry`
   * rather than assuming either side is present.
   */
  summary?: string;
  userIntent?: string;
  files: string[];
  /**
   * The `token` of the `improvements/claims/IMP-NNN.json` claim this id was allocated against.
   * `npm run verify:entries` requires it for ids from `CLAIMED_ID_FLOOR` on, so an entry cannot be
   * written against a number the author never reserved.
   */
  claimToken?: string;
  invariants: ImprovementInvariant[];
  /** Lazy since S2; see `summary` above. */
  restorePlaybook?: string[];
  /**
   * Append-only ledger contract (`src/domain/ledgerContract.ts`). Setting `decidedOn` opts the entry
   * into the contract shape (`## YYYY-MM-DD — title` plus Why/Changed/Rejected/Status) instead of the
   * legacy `### IMP-0NN:` block, so a newly logged improvement renders exactly the documented shape.
   * Entries without it are legacy and are never rewritten.
   */
  decidedOn?: string;
  /** Ledger status; omitted means `active`. Ignored by the legacy rendering. */
  status?: 'active' | 'reverted' | 'superseded';
  /** Rendered as `superseded by <entry>` when `status` is `superseded`. */
  supersededBy?: string;
  /** The alternative considered and why it lost; omit when there was none. */
  rejected?: string;
  /** Commit the tracked files were in when the entry landed (rendered after each path). */
  commitSha?: string;
}
