/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The changelog of prompt revisions, kept so an earlier version can be recovered.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure TypeScript Prompt Changelog & Recovery Registry (`src/domain/promptRegistry.ts`).
 *
 * Purpose:
 *   The one registry left: every intentional `/prompts/*` creation, revision, archival or guardrail
 *   update is recorded here with machine-checkable invariants and step-by-step restoration
 *   playbooks, and rendered into `PROMPT_CHANGES.md`. App-wide decisions now live in
 *   `docs/decisions/decisions.json` (`npm run verify:decisions`). Running `npm run verify:prompts`
 *   catches accidental prompt deletion, protection-flag stripping, or sync overwrites.
 *
 * CROSS-PLATFORM MIGRATION GUARDRAIL:
 *   100% pure TypeScript with zero browser DOM (`window`, `document`) or Node (`fs`, `path`) imports.
 *   Node disk scanning lives in `scripts/verify-prompts.ts`.
 */

import { nowIsoUtc } from './models';
import {
  clipLedgerProse,
  formatLedgerHeader,
  isRealCalendarDate,
  LEDGER_PROSE_LIMITS,
  type LedgerEntryStatus,
} from './ledgerContract';

type PromptChangeCategory =
  | 'system-governance'
  | 'backlog-workflow'
  | 'diagnostics-debug'
  | 'architecture-audit'
  | 'hygiene-privacy'
  | 'historical-archive';

type PromptLifecycleState = 'active' | 'archived';

interface PromptInvariant {
  /** Workspace-relative POSIX path, e.g. `prompts/master_system_prompt.md` */
  filePath: string;
  /** Critical directives, flags, or sections that must remain present in this prompt file */
  requiredSubstrings: string[];
  /** Anti-patterns or stale directives that must NOT reappear in this file */
  forbiddenSubstrings?: string[];
  /** Short explanation of why this prompt invariant exists */
  rationale: string;
}

export interface PromptChangeEntry {
  id: string;
  promptFile: string;
  title: string;
  category: PromptChangeCategory;
  lifecycle: PromptLifecycleState;
  lastEdited: string;
  intent: string;
  changeSummary: string;
  trackedFiles: string[];
  invariants: PromptInvariant[];
  restorePlaybook: string[];
  /**
   * Append-only ledger contract (`src/domain/ledgerContract.ts`). When `decidedOn`, `version` and
   * `commitShaOrTag` are all set, the formatter emits the documented
   * `## <prompt-name> <version> — summary` block instead of the legacy `### PRM-0NN:` block.
   * `supersedes` is optional because a first kept version has nothing to replace. Entries missing
   * the three opt-in fields stay legacy and are never rewritten.
   */
  decidedOn?: string;
  version?: string;
  commitShaOrTag?: string;
  supersedes?: string;
  status?: LedgerEntryStatus;
  /** Rendered as `superseded by <entry>` when `status` is `superseded`. */
  supersededBy?: string;
  /** The alternative tried and why it lost; omit when there was none. */
  rejected?: string;
}

interface PromptLedgerOptInViolation {
  entryId: string;
  title: string;
  issue: string;
}

/** Ledger fields that the formatter only renders for a contract-shaped entry. */
const LEDGER_ENTRY_FIELDS = [
  'decidedOn',
  'version',
  'commitShaOrTag',
  'supersedes',
  'supersededBy',
  'status',
  'rejected',
] as const;

const LEDGER_OPT_IN_FIELDS = ['decidedOn', 'version', 'commitShaOrTag'] as const;

/**
 * Prompt entries that predate the ledger contract and keep the legacy `### PRM-0NN:` shape.
 *
 * Pinned by ID on purpose: an entry outside this list must carry the full three-field opt-in, so a
 * new revision cannot be logged in the old shape by simply omitting every ledger field. Prune an ID
 * once that entry opts in — the pin drift gate reports both a stale pin and a pinned entry that now
 * uses the contract shape.
 */
export const LEGACY_PROMPT_ENTRY_IDS: readonly string[] = [
  'PRM-001',
  'PRM-002',
  'PRM-003',
  'PRM-004',
  'PRM-005',
  'PRM-006',
  'PRM-007',
  'PRM-008',
];

/**
 * Rejects entries that would not be logged in the documented shape: a pinned legacy entry that
 * half-opts-in, any entry outside `LEGACY_PROMPT_ENTRY_IDS` that is missing all or part of
 * `decidedOn` + `version` + `commitShaOrTag`, and a `status: superseded` entry with no
 * `supersededBy`. `formatPromptChangelogMarkdown` silently falls back to the legacy `### PRM-0NN:`
 * block, so without this gate an author could believe a change was logged when only part of it
 * was — or when none of it was.
 */
export function findLedgerOptInViolations(
  entries: readonly PromptChangeEntry[] = PROMPT_CHANGES_REGISTRY
): PromptLedgerOptInViolation[] {
  const violations: PromptLedgerOptInViolation[] = [];
  const pinned = new Set(LEGACY_PROMPT_ENTRY_IDS);
  const knownIds = new Set(entries.map((entry) => entry.id));

  for (const entry of entries) {
    if (entry.status === 'superseded' && !entry.supersededBy) {
      violations.push({
        entryId: entry.id,
        title: entry.title,
        issue:
          'sets `status: superseded` without `supersededBy` — the replacing entry would be lost; name it, or use active/reverted',
      });
    }

    if (entry.decidedOn && !isRealCalendarDate(entry.decidedOn)) {
      violations.push({
        entryId: entry.id,
        title: entry.title,
        issue: `sets decidedOn "${entry.decidedOn}", which is not a real calendar date — use YYYY-MM-DD; the ledger heading is rendered from it`,
      });
    }

    if (entry.supersededBy && !knownIds.has(entry.supersededBy)) {
      violations.push({
        entryId: entry.id,
        title: entry.title,
        issue: `names ${entry.supersededBy} in supersededBy, which is not a registry entry — point it at the entry that actually replaced this one`,
      });
    }

    const present = LEDGER_ENTRY_FIELDS.filter((field) => entry[field] !== undefined);
    if (present.length === 0 && pinned.has(entry.id)) continue;

    const missing = LEDGER_OPT_IN_FIELDS.filter((field) => entry[field] === undefined);
    if (missing.length === 0) continue;

    violations.push({
      entryId: entry.id,
      title: entry.title,
      issue: pinned.has(entry.id)
        ? `sets ${present.join(', ')} but is missing ${missing.join(
            ', '
          )} — the formatter would silently render the legacy block; set all of decidedOn, version and commitShaOrTag, or none`
        : `is not in LEGACY_PROMPT_ENTRY_IDS and is missing ${missing.join(
            ', '
          )} — a new prompt revision must opt in with decidedOn, version and commitShaOrTag, or the formatter renders the legacy block`,
    });
  }

  return violations;
}

/**
 * Keeps `LEGACY_PROMPT_ENTRY_IDS` honest in both directions: every pin must still name a registry
 * entry, and that entry must still be legacy. Without this, the exemption could outlive the entries
 * it was written for and quietly cover a future one.
 */
export function findLedgerPinViolations(
  entries: readonly PromptChangeEntry[] = PROMPT_CHANGES_REGISTRY
): PromptLedgerOptInViolation[] {
  const violations: PromptLedgerOptInViolation[] = [];

  for (const id of LEGACY_PROMPT_ENTRY_IDS) {
    const pinned = entries.find((entry) => entry.id === id);
    if (!pinned) {
      violations.push({
        entryId: id,
        title: 'LEGACY_PROMPT_ENTRY_IDS',
        issue: `pins ${id}, which is no longer in the registry — prune it from LEGACY_PROMPT_ENTRY_IDS`,
      });
    } else if (pinned.decidedOn) {
      violations.push({
        entryId: id,
        title: pinned.title,
        issue:
          'is pinned as a grandfathered legacy entry but now opts into the contract — remove it from LEGACY_PROMPT_ENTRY_IDS',
      });
    }
  }

  return violations;
}

interface PromptDriftViolation {
  entryId: string;
  title: string;
  filePath: string;
  issue: string;
  restorePlaybook: string[];
}

interface PromptDriftReport {
  checkedAtIso: string;
  totalEntries: number;
  totalFilesChecked: number;
  passedCount: number;
  violations: PromptDriftViolation[];
  ok: boolean;
}

const PROMPT_CATEGORY_LABELS: Record<PromptChangeCategory, string> = {
  'system-governance': 'Master Governance & Rules',
  'backlog-workflow': 'Backlog & Handoff Workflows',
  'diagnostics-debug': 'Crash Diagnostics & Repair',
  'architecture-audit': 'Modularity & Reusability Audits',
  'hygiene-privacy': 'Core Naming Hygiene & PII Scrubbing',
  'historical-archive': 'Archived Prompt Snapshots',
};

export const PROMPT_CHANGES_REGISTRY: PromptChangeEntry[] = [
  {
    id: 'PRM-001',
    promptFile: 'prompts/master_system_prompt.md',
    title: 'Active Master System Prompt Governance, Alignment & Registry Mandates',
    category: 'system-governance',
    lifecycle: 'active',
    lastEdited: '2026-11-28',
    intent:
      'Maintain one canonical, compact rulebook governing alignment checks, React PWA lock, three-layer boundaries, strict TypeScript, and mandatory improvement logging.',
    changeSummary:
      'Evolved from v1/v2/v4 into the unified `prompts/master_system_prompt.md` aligned with `GEMINI.md` and `AGENTS.md`: adds `DO_NOT_REMOVE_WITHOUT_CONFIRMATION`, `ALIGNED` + single-line pending status output rules, three-layer isolation (`@engine/*`, `@features/*`, `@domain/*`, `@app/*`), plan cleanup, and mandatory `improvementRegistry.ts` logging. The logging mandate now covers `src/domain/promptRegistry.ts` and `PROMPT_CHANGES.md` alongside the app registry, and states that both ledgers are generated (`npm run regen:ledgers`, never hand-edited) and gated by `verify:improvements` / `verify:prompts`.',
    trackedFiles: ['prompts/master_system_prompt.md', 'GEMINI.md', 'AGENTS.md'],
    invariants: [
      {
        filePath: 'prompts/master_system_prompt.md',
        requiredSubstrings: [
          '<!-- DO_NOT_REMOVE_WITHOUT_CONFIRMATION: true -->',
          '<SYSTEM_RULES_DIRECTIVE>',
          'Never Convert PWA Away From React',
          'Decision Ledger (`docs/decisions/decisions.json`)',
        ],
        rationale:
          'Active master prompt must stay protected and preserve the React-core, alignment and decision-ledger mandates; the improvement-logging bullet it used to pin retired into the decision ledger at PRM-035.',
      },
    ],
    restorePlaybook: [
      'Restore `prompts/master_system_prompt.md` from git or archived v4 + alignment/modularity rules in `GEMINI.md`/`AGENTS.md`.',
      'Ensure `<!-- DO_NOT_REMOVE_WITHOUT_CONFIRMATION: true -->` stays on line 1.',
    ],
  },
  {
    id: 'PRM-002',
    promptFile: 'prompts/master_system_prompt_old_v1.md',
    title: 'Archived Historical Master System Prompt Snapshots (v1, v2, v4)',
    category: 'historical-archive',
    lifecycle: 'archived',
    lastEdited: '2026-11-18',
    intent:
      'Preserve earlier editions of the master system prompt strictly for diff audit and historical provenance.',
    changeSummary:
      'Moved superseded editions to `_old_v1`, `_old_v2`, and `_old_v4` with explicit `ARCHIVED — STRICTLY FOR REFERENCE ONLY` banners and protection flags.',
    trackedFiles: [
      'prompts/master_system_prompt_old_v1.md',
      'prompts/master_system_prompt_old_v2.md',
      'prompts/master_system_prompt_old_v4.md',
    ],
    invariants: [
      {
        filePath: 'prompts/master_system_prompt_old_v1.md',
        requiredSubstrings: [
          'DO_NOT_REMOVE_WITHOUT_CONFIRMATION',
          'ARCHIVED — STRICTLY FOR REFERENCE ONLY',
        ],
        rationale: 'Archived v1 snapshot must retain its archive banner and protection flag.',
      },
      {
        filePath: 'prompts/master_system_prompt_old_v2.md',
        requiredSubstrings: [
          'DO_NOT_REMOVE_WITHOUT_CONFIRMATION',
          'ARCHIVED — STRICTLY FOR REFERENCE ONLY',
        ],
        rationale: 'Archived v2 snapshot must retain its archive banner and protection flag.',
      },
      {
        filePath: 'prompts/master_system_prompt_old_v4.md',
        requiredSubstrings: [
          'DO_NOT_REMOVE_WITHOUT_CONFIRMATION',
          'ARCHIVED — STRICTLY FOR REFERENCE ONLY',
        ],
        rationale: 'Archived v4 snapshot must retain its archive banner and protection flag.',
      },
    ],
    restorePlaybook: [
      'Restore missing archived snapshots from git history and keep `ARCHIVED — STRICTLY FOR REFERENCE ONLY` banners intact.',
    ],
  },
  {
    id: 'PRM-003',
    promptFile: 'prompts/start_new_backlog_prompt.md',
    title: 'Start New Backlog Item & Plan-Precheck Workflow',
    category: 'backlog-workflow',
    lifecycle: 'active',
    lastEdited: '2026-11-28',
    intent:
      'Pick the top item from `docs/plans/suggestions-backlog.md` and drive end-to-end implementation without clobbering active plans or open handoffs.',
    changeSummary:
      'Precheck now covers open handoffs as well as active plans: an unfinished `handoff-*.yaml` is continued before any new backlog item is started, and only when neither exists does the workflow pick an entry. Still redirects to `resume_backlog_plan_prompt.md` for active plans and enforces full audit/build verification.',
    trackedFiles: ['prompts/start_new_backlog_prompt.md'],
    invariants: [
      {
        filePath: 'prompts/start_new_backlog_prompt.md',
        requiredSubstrings: [
          '<!-- DO_NOT_REMOVE_WITHOUT_CONFIRMATION: true -->',
          'suggestions-backlog.md',
          'resume_backlog_plan_prompt.md',
          'handoff-*.yaml',
        ],
        rationale:
          'Backlog starter prompt must stay protected and check for both active plans and open handoffs before starting a new item.',
      },
    ],
    restorePlaybook: [
      'Restore `prompts/start_new_backlog_prompt.md` with the open-handoff precheck and the redirect to `prompts/resume_backlog_plan_prompt.md`.',
    ],
  },
  {
    id: 'PRM-004',
    promptFile: 'prompts/resume_backlog_plan_prompt.md',
    title: 'Resume Active Backlog Plan Continuation Workflow',
    category: 'backlog-workflow',
    lifecycle: 'active',
    lastEdited: '2026-11-28',
    intent:
      'Resume in-progress multi-step implementation plans or open handoffs safely after loading master governance.',
    changeSummary:
      'Loads `prompts/master_system_prompt.md`, continues pending milestones in `docs/plans/`, resumes an open `handoff-*.yaml` when no active plan exists, and treats a milestone as a progress note rather than a stopping point, so one run continues milestone-to-milestone until the list is empty or the budget runs out; gates and the commit are batched to the end of the run. Removes finished temporary plan files.',
    trackedFiles: ['prompts/resume_backlog_plan_prompt.md'],
    invariants: [
      {
        filePath: 'prompts/resume_backlog_plan_prompt.md',
        requiredSubstrings: [
          '<!-- DO_NOT_REMOVE_WITHOUT_CONFIRMATION: true -->',
          'prompts/master_system_prompt.md',
          'handoff-*.yaml',
          'not a stopping point',
        ],
        rationale:
          'Resume prompt must stay protected, load `prompts/master_system_prompt.md` first, treat an open handoff as work to continue rather than work to replace, and keep the continuity rule that stops a green milestone from ending the run.',
      },
    ],
    restorePlaybook: [
      'Restore `prompts/resume_backlog_plan_prompt.md` with phase-by-phase plan continuation, open-handoff continuation and delete-on-wrapup cleanup.',
    ],
  },
  {
    id: 'PRM-005',
    promptFile: 'prompts/fix_error_log_prompt.md',
    title: 'Automated Crash Diagnostic & Code Remediation Prompt',
    category: 'diagnostics-debug',
    lifecycle: 'active',
    lastEdited: '2026-11-24',
    intent:
      'Diagnose and fix application crashes or error logs using root-cause patches and regression tests.',
    changeSummary:
      'Updated architectural constraints to reference `src/engine/`, `src/domain/`, `src/app/`, `src/storage/`, and `prompts/master_system_prompt.md` offline/memory invariants.',
    trackedFiles: ['prompts/fix_error_log_prompt.md'],
    invariants: [
      {
        filePath: 'prompts/fix_error_log_prompt.md',
        requiredSubstrings: [
          '<!-- DO_NOT_REMOVE_WITHOUT_CONFIRMATION: true -->',
          'prompts/master_system_prompt.md',
          'src/engine/',
        ],
        forbiddenSubstrings: ['src/core/'],
        rationale:
          'Crash diagnostic prompt must stay protected and reference `src/engine/` & `src/domain/` rather than retired `src/core/`.',
      },
    ],
    restorePlaybook: [
      'Restore `prompts/fix_error_log_prompt.md` referencing `src/engine/` and `src/domain/` invariants.',
    ],
  },
  {
    id: 'PRM-006',
    promptFile: 'prompts/preflight/uni/run/modularity-check.md',
    title: 'Reusable 4-Phase Modularity Check Prompt',
    category: 'architecture-audit',
    lifecycle: 'active',
    lastEdited: '2026-11-28',
    intent:
      'Provide a concise, project-agnostic modularity evaluation and remediation prompt covering layer direction, shared types, sibling isolation, cycles, and inventory sync.',
    changeSummary:
      'Added protected reusable `modularity-check.md` and refined Phase 2–4 to enforce comment/string-safe scanning, `hooks/` & `components/` coverage, shared type placement out of UI components, all-layer cycle detection, gate-honesty reporting (no silent skips), and final `Estimated Modularity` percentage reporting; relocated from `/prompts/` into `prompts/preflight/uni/run/` and wired as a `[REUSABLE]` Phase B preflight step.',
    trackedFiles: [
      'prompts/preflight/uni/run/modularity-check.md',
      'prompts/preflight/uni/manifest/preflight.manifest.json',
      'prompts/preflight/uni/pf-launcher-uni.md',
    ],
    invariants: [
      {
        filePath: 'prompts/preflight/uni/run/modularity-check.md',
        requiredSubstrings: [
          '<!-- DO_NOT_REMOVE_WITHOUT_CONFIRMATION: true -->',
          '# Modularity Check',
          'Prompt Reusability:',
          'Sibling Isolation:',
          'Estimated Modularity:',
        ],
        rationale:
          'Modularity prompt must stay protected, project-agnostic, include all-layer cycle/sibling isolation checks, and report Estimated Modularity percentage.',
      },
    ],
    restorePlaybook: [
      'Restore `prompts/preflight/uni/run/modularity-check.md` (protected `DO_NOT_REMOVE_WITHOUT_CONFIRMATION` line 1, `Prompt Reusability:`, `Sibling Isolation:`, `Estimated Modularity:`) and keep it wired as the `modularity-check` `[REUSABLE]` step in `prompts/preflight/uni/manifest/preflight.manifest.json` and `prompts/preflight/uni/pf-launcher-uni.md`.',
    ],
  },
  {
    id: 'PRM-007',
    promptFile: 'prompts/preflight/uni/run/reusability-check.md',
    title: 'Reusable 4-Phase Reusability Check Prompt',
    category: 'architecture-audit',
    lifecycle: 'active',
    lastEdited: '2026-11-28',
    intent:
      'Provide a concise, project-agnostic reusability evaluation and refactoring prompt covering domain leakage, duplicated micro-utilities, rigid signatures, singleton teardown, and lifecycle hygiene.',
    changeSummary:
      'Added protected reusable `reusability-check.md` and hardened Phase 2–4 to require micro-utility consolidation onto an existing canonical owner without transitive heavy dependency leaks, singleton `reset*` hooks, non-default test fixtures proving reusability, measurable duplication counts, and final `Estimated Reusability` percentage reporting; relocated from `/prompts/` into `prompts/preflight/uni/run/` and wired as a `[REUSABLE]` Phase B preflight step.',
    trackedFiles: [
      'prompts/preflight/uni/run/reusability-check.md',
      'prompts/preflight/uni/manifest/preflight.manifest.json',
      'prompts/preflight/uni/pf-launcher-uni.md',
    ],
    invariants: [
      {
        filePath: 'prompts/preflight/uni/run/reusability-check.md',
        requiredSubstrings: [
          '<!-- DO_NOT_REMOVE_WITHOUT_CONFIRMATION: true -->',
          '# Reusability Check',
          'Prompt Reusability:',
          'Domain & Brand Leakage in Shared Code:',
          'Estimated Reusability:',
        ],
        rationale:
          'Reusability prompt must stay protected, project-agnostic, guard against bundle bloat/singleton lock-in, and report Estimated Reusability percentage.',
      },
    ],
    restorePlaybook: [
      'Restore `prompts/preflight/uni/run/reusability-check.md` (protected `DO_NOT_REMOVE_WITHOUT_CONFIRMATION` line 1, `Prompt Reusability:`, `Domain & Brand Leakage in Shared Code:`, `Estimated Reusability:`) and keep it wired as the `reusability-check` `[REUSABLE]` step in `prompts/preflight/uni/manifest/preflight.manifest.json` and `prompts/preflight/uni/pf-launcher-uni.md`.',
    ],
  },
  {
    id: 'PRM-008',
    promptFile: 'prompts/preflight/uni/run/core-hygiene.md',
    title: 'Core Hygiene & PII Check Prompt (Core Content-Free Naming + Human/Contact PII Scrub)',
    category: 'hygiene-privacy',
    lifecycle: 'active',
    lastEdited: '2026-11-27',
    intent:
      'Audit and fix content-specific filenames and symbols strictly in core/feature/utility layers (exempting content-specific domain modules) and scan/scrub human names, emails, physical addresses, phone numbers, and other PII.',
    changeSummary:
      'Created short-named, reusable `prompts/preflight/uni/run/core-hygiene.md` with context-aware identifier tokenization, explicit domain-module exemption checks, single-pass linkage updates, and extended RFC-2606-safe PII/contact scanning and redaction rules; registered in `src/domain/promptsCatalog.ts`.',
    trackedFiles: ['prompts/preflight/uni/run/core-hygiene.md', 'src/domain/promptsCatalog.ts'],
    invariants: [
      {
        filePath: 'prompts/preflight/uni/run/core-hygiene.md',
        requiredSubstrings: [
          '<!-- DO_NOT_REMOVE_WITHOUT_CONFIRMATION: true -->',
          '# Core Hygiene & PII Check',
          'Track A: Content-Specific Names & Symbols in Core/Reusable Modules',
          'Track B: Personal Identifiable Information (PII) & Human Contact Scan',
          'Prompt Reusability:',
          'Declared Maintainer Identity (Exempt)',
          '`author` field in `package.json`',
          'real city/state',
          'Local Paths & Machine Names',
          'This list is the only copy',
          'Scope: committed content only',
          'committed versus entered',
        ],
        rationale:
          'Core hygiene prompt must remain protected and cover both core naming purity (with domain exemptions) and PII scrubbing, without losing the exemption that keeps the repository\'s own declared git identity out of the scan.',
      },
    ],
    restorePlaybook: [
      'Restore `prompts/preflight/uni/run/core-hygiene.md` and keep it registered in `CURATED_PROMPT_DESCRIPTIONS` in `src/domain/promptsCatalog.ts`.',
      'Track B item 0 (`Declared Maintainer Identity (Exempt)`) is part of the prompt: restoring the file without it re-arms the PII scan against the owner\'s own identity in git config, commit trailers and docs.',
      'The exemption resolves the maintainer from `package.json` `author` at run time. Do not restore it with a name written inline — the prompt is reused in repositories with different owners, and a hardcoded maintainer would exempt the wrong person.',
    ],
  },
  {
    id: 'PRM-009',
    promptFile: 'prompts/start_new_backlog_prompt.md',
    title: 'Start New Backlog Prompt — Open-Handoff Precheck Revision',
    category: 'backlog-workflow',
    lifecycle: 'active',
    lastEdited: '2026-11-28',
    intent:
      'A new backlog item could start while an unfinished handoff was still open, so the workflow picked fresh work over work already in flight.',
    changeSummary:
      'The precheck now covers open handoffs as well as active plans: an unfinished `handoff-*.yaml` is continued before any new backlog item is started, and only when neither exists does the workflow pick an entry.',
    trackedFiles: ['prompts/start_new_backlog_prompt.md'],
    invariants: [
      {
        filePath: 'prompts/start_new_backlog_prompt.md',
        requiredSubstrings: [
          '<!-- DO_NOT_REMOVE_WITHOUT_CONFIRMATION: true -->',
          'suggestions-backlog.md',
          'resume_backlog_plan_prompt.md',
          'handoff-*.yaml',
        ],
        rationale:
          'Backlog starter prompt must stay protected and check for both active plans and open handoffs before starting a new item.',
      },
    ],
    restorePlaybook: [
      'Restore `prompts/start_new_backlog_prompt.md` with the open-handoff precheck and the redirect to `prompts/resume_backlog_plan_prompt.md`.',
    ],
    decidedOn: '2026-11-28',
    version: '2026-11-28',
    commitShaOrTag: '7a57c35',
    status: 'active',
  },
  {
    id: 'PRM-010',
    promptFile: 'prompts/resume_backlog_plan_prompt.md',
    title: 'Resume Backlog Plan Prompt — All-Handoff Scan Revision',
    category: 'backlog-workflow',
    lifecycle: 'active',
    lastEdited: '2026-11-28',
    intent:
      'A run ended with `NO PENDING WORK` after closing one handoff, while `docs/plans/handoff-modularity-reusability.yaml` still had seven open steps: the run-end rule only looked at the handoff it was reading.',
    changeSummary:
      'The run now ends only when **every** open handoff and plan in `docs/plans/` is empty. Closing a `handoff-*.yaml` is explicitly not completion: the step-2 check lists every open `handoff-*.yaml` before picking one, names the single-file read as the failure mode, and re-scans the directory after each closure to continue the next open handoff.',
    trackedFiles: ['prompts/resume_backlog_plan_prompt.md'],
    invariants: [
      {
        filePath: 'prompts/resume_backlog_plan_prompt.md',
        requiredSubstrings: [
          '<!-- DO_NOT_REMOVE_WITHOUT_CONFIRMATION: true -->',
          'prompts/master_system_prompt.md',
          'handoff-*.yaml',
          'not a stopping point',
          're-scan `docs/plans/handoff-*.yaml` after every closure',
          'List **every** open `handoff-*.yaml`',
        ],
        rationale:
          'The resume path decides when a run is finished, so both the all-files scan and the post-closure re-scan have to live there and cannot be edited away silently.',
      },
    ],
    restorePlaybook: [
      'Restore the all-handoff run-end rule and the per-closure re-scan sentence; a single-file check is the regression this entry prevents.',
      'Keep the redirect to `prompts/start_new_backlog_prompt.md` for the case where no handoff and no plan is open.',
    ],
    decidedOn: '2026-11-28',
    version: '2026-11-28',
    commitShaOrTag: '170a49d',
    status: 'active',
  },
  {
    id: 'PRM-011',
    promptFile: 'prompts/start_new_backlog_prompt.md',
    title: 'Start New Backlog Prompt — Every-Handoff Precheck Revision',
    category: 'backlog-workflow',
    lifecycle: 'active',
    lastEdited: '2026-11-28',
    intent:
      'The precheck stopped at the first handoff it found, so a second open handoff could sit untouched while the workflow moved on to a new backlog entry.',
    changeSummary:
      'The precheck now says to scan every `handoff-*.yaml`, not just the first, continues the first open handoff and then re-scans for the next, states plainly that a finished file is not a finished directory, and allows a new backlog entry only when no active plan and no open step in any handoff exists.',
    trackedFiles: ['prompts/start_new_backlog_prompt.md'],
    invariants: [
      {
        filePath: 'prompts/start_new_backlog_prompt.md',
        requiredSubstrings: [
          '<!-- DO_NOT_REMOVE_WITHOUT_CONFIRMATION: true -->',
          'suggestions-backlog.md',
          'resume_backlog_plan_prompt.md',
          'handoff-*.yaml',
          'scan every `handoff-*.yaml`, not just the first',
          'a finished file is not a finished directory',
        ],
        rationale:
          'The backlog gate is the other place that can start unrelated work while a handoff is still open; the all-files scan and its reason must both survive.',
      },
    ],
    restorePlaybook: [
      'Restore the all-handoff precheck and the "finished file is not a finished directory" rule, then keep the redirect to the resume prompt for active plans.',
    ],
    decidedOn: '2026-11-28',
    version: '2026-11-28',
    commitShaOrTag: '170a49d',
    status: 'active',
  },
  {
    id: 'PRM-012',
    promptFile: 'prompts/preflight/uni/pf-launcher-uni.md',
    title: 'Preflight Launcher — Single Manifest, Generated Step Lists, Two Step Types',
    category: 'architecture-audit',
    lifecycle: 'active',
    lastEdited: '2026-11-28',
    intent:
      'The preflight launcher had grown four hand-maintained copies of one step list (its own lines, a byte-identical second manifest, the wiring table and a module roster) plus a third step type that nothing enforced, so the copies disagreed and had to be re-synced by hand.',
    changeSummary:
      '`prompts/preflight/uni/manifest/preflight.manifest.json` is now the only place a step is declared. `scripts/gen-preflight.mjs` renders the launcher step blocks (preserving retired `AGENT_SKIP_LINE` lines by `step_id`), the module summary, `pf-launcher-uni-wiring.md` and the pristine template, and `--check` plus `preflight-lint.mjs` fail on drift. Steps are sorted by the minimum environment they need: Phase A (10 steps) is file read/edit only, Phase B (8 steps) needs git, a shell, a build, CI or the device, and each step carries an ordered runner bracket such as `[ai-studio | freebuff]` or `[antigravity | freebuff]` where first listed is preferred. `modularity-check`, `reusability-check`, `ci-setup` and `attribution-audit` moved to Phase A with their gate tails deferred to `ci-guide`; `ai-baseline` and `crawl-guide` moved to Phase B because they run `npm` and the subpath build. The duplicate root manifest, the two Google Drive export scripts and the third step type are gone, `freebuff` is now a legal ledger platform, and `preflight-state.mjs` takes the resume phase from the manifest instead of a second hardcoded list.',
    trackedFiles: [
      'prompts/preflight/uni/pf-launcher-uni.md',
      'prompts/preflight/uni/manifest/preflight.manifest.json',
      'prompts/preflight/uni/manifest/manifest.schema.json',
      'prompts/preflight/uni/scripts/gen-preflight.mjs',
      'prompts/preflight/uni/scripts/preflight-lint.mjs',
    ],
    invariants: [
      {
        filePath: 'prompts/preflight/uni/pf-launcher-uni.md',
        requiredSubstrings: [
          'AGENT_SKIP_LINE',
          '=== CONSTRAINTS ===',
          '<!-- PHASE_A_STEPS_START -->',
          '<!-- PHASE_B_STEPS_START -->',
          'prompts/preflight/uni/manifest/preflight.manifest.json',
        ],
        rationale:
          'The launcher is generated around its two step blocks, so those markers and the pointer to the single manifest have to survive every regeneration; losing them would quietly stop the retirement machinery and let the launcher and manifest disagree again.',
      },
    ],
    restorePlaybook: [
      'Restore the launcher from the pristine template (`node prompts/preflight/uni/scripts/preflight-reset.mjs --full`), then re-render it with `npm run preflight:gen -- --write`.',
      'Restore `prompts/preflight/uni/manifest/preflight.manifest.json` as the only step list; never reintroduce a second manifest copy or a third step type.',
    ],
    decidedOn: '2026-11-28',
    version: '2026-11-28',
    commitShaOrTag: 'cd72d34',
    status: 'active',
  },
  {
    id: 'PRM-013',
    promptFile: 'prompts/preflight/uni/pf-release-uni.md',
    title: 'Preflight Release Runner — Release Tail Split From The Sweep',
    category: 'architecture-audit',
    lifecycle: 'active',
    lastEdited: '2026-11-28',
    intent:
      'The sweep is run for any piece of work, but it ended in a version bump, an AGPL audit, the release checklist and a sign-off only a person can give, so every ordinary run stopped at work that did not apply to it - and one of those steps was once filed complete without its human-assisted smoke test ever running.',
    changeSummary:
      'Steps now carry a `track`: `preflight` (13 steps, 7 Phase A and 6 Phase B) renders into `pf-launcher-uni.md` and always reaches the end, while `release` (5 steps: `release-check-p1`, `attribution-audit`, `ver-update`, `release-check-p2`, `release-plan`) renders into the new `pf-release-uni.md` from the same manifest. The generator rejects `human_signoff` on a preflight step, and `preflight-log.mjs` records `awaiting_human` instead of `completed` for a gated step unless `--human-signoff "<who/how>"` is passed. A release step is additionally refused outright (`RELEASE_BLOCKED`) unless every sweep step has a `completed` entry for the same branch and version, so a release can never be filed on top of an unfinished or failed sweep. That rule lives once in `sweep-status.mjs`, shared by the guard and by the `preflight-state.mjs --require-sweep` self-check the runner tells a person to run (exit 1 with `sweep_incomplete` and the missing ids), and both paths are covered by `npm test`.',
    trackedFiles: [
      'prompts/preflight/uni/pf-release-uni.md',
      'prompts/preflight/uni/pf-launcher-uni.md',
      'prompts/preflight/uni/manifest/preflight.manifest.json',
      'prompts/preflight/uni/scripts/gen-preflight.mjs',
      'prompts/preflight/uni/scripts/preflight-log.mjs',
      'prompts/preflight/uni/scripts/preflight-state.mjs',
      'prompts/preflight/uni/scripts/sweep-status.mjs',
      'prompts/preflight/uni/handoff-state.schema.json',
      'src/domain/__tests__/preflightReleaseGuard.test.ts',
    ],
    invariants: [
      {
        filePath: 'prompts/preflight/uni/pf-release-uni.md',
        requiredSubstrings: [
          '# PreFlight Release Runner',
          '## Precondition: A Finished Sweep',
          'RELEASE_BLOCKED',
          'HUMAN GATE',
          '--human-signoff',
        ],
        rationale:
          'The release runner is generated, so the precondition and the human-gate contract live on its face; losing either would let a release run without a finished sweep or let a gate be closed by the runner that did the machine work.',
      },
    ],
    restorePlaybook: [
      'Re-render both runners with `npm run preflight:gen -- --write`; never hand-edit `pf-launcher-uni.md` or `pf-release-uni.md`.',
      'Keep `human_signoff` legal only on `release` steps and keep the `RELEASE_BLOCKED` precondition in `preflight-log.mjs`; both are what stop a false completion.',
      'Keep `sweep-status.mjs` as the only definition of a finished sweep, shared by the writer and the `--require-sweep` self-check, and keep `preflightReleaseGuard.test.ts` passing: a manual probe does not survive a refactor.',
    ],
    decidedOn: '2026-11-28',
    version: '2026-11-28',
    commitShaOrTag: '64db14b',
    status: 'active',
  },
  {
    id: 'PRM-014',
    promptFile: 'prompts/preflight/uni/run/memory-audit.md',
    title: 'Memory Audit — Every Caller, Both Engines, And The Bytes That Get Hashed',
    category: 'architecture-audit',
    lifecycle: 'active',
    lastEdited: '2026-11-30',
    intent:
      'The first run found the real CRIT and still missed the same pattern one file away: the rescue dump was fixed for its IndexedDB caller while the SQLite migration caller kept passing whole `SELECT *` result sets, and nothing in the prompt asked who else calls a risky helper or whether the other storage engine has the same shape.',
    changeSummary:
      'The grep list now covers the allocation vocabulary the first run lacked — `JSON.stringify(`, `toString(\'base64\')`, `atob(`, `structuredClone(`, `queryObjects(`, `SELECT *`, `new .*Database(`, `zipSync`/`unzipSync`, `arrayBuffer()`, `readAsArrayBuffer`, `new Map(` — and the step must now answer two questions the pattern list cannot: who calls a shared dump/backup/sanitise helper (enumerated by name before it is cleared), and whether the same risk exists on the SQLite path as well as the IndexedDB path. Three rules were added: serialize-then-hash whole payloads hold two or three full copies and streaming writer plus incremental hash is the shape that is not a finding; recovery paths (migration failure, corruption rescue, pre-upgrade snapshot, boot load, import/export, backup writes) get a verdict even when the happy path is fine; a timer id kept only in a local is a leak of the closure it holds. Two settled shapes joined the known-intentional list so they are not re-reported: sql.js loading the whole SQLite file (inherent, but extra layers on top are findings) and the dump\'s 16 MB per-field cap. The output contract gained a required `SCOPE:` receipt, so a reader can see what was not inspected from the report alone.',
    trackedFiles: [
      'prompts/preflight/uni/run/memory-audit.md',
      'prompts/preflight/uni/reports/memory-audit.md',
      'prompts/preflight/uni/reports/_triage.md',
      'src/domain/promptRegistry.ts',
      'PROMPT_CHANGES.md',
    ],
    invariants: [
      {
        filePath: 'prompts/preflight/uni/run/memory-audit.md',
        requiredSubstrings: [
          'who calls this helper',
          'Serialize-then-hash whole payloads',
          'SCOPE:',
          'Both storage engines, and every recovery path',
        ],
        rationale:
          'These four lines are the difference between the first run and the second: caller enumeration, the stringify/hash shape, the recovery-path rule and the coverage receipt.',
      },
    ],
    restorePlaybook: [
      'Keep the caller-enumeration rule: a helper cleared on one call site is not cleared, and the SQLite dump caller is the concrete case that proved it.',
      'Keep sql.js whole-file loading on the known-intentional list; re-reporting an inherent library constraint buries the findings that can be fixed.',
      'Keep the `SCOPE:` receipt in the output contract — without it a thin run looks identical to a thorough one.',
    ],
    decidedOn: '2026-11-30',
    version: '2026-11-30b',
    commitShaOrTag: 'f659da2',
    status: 'active',
  },
  {
    id: 'PRM-015',
    promptFile: 'prompts/preflight/uni/run/spaghetti-audit.md',
    title: 'Spaghetti Audit — Function Spans, Not Just File Sizes',
    category: 'architecture-audit',
    lifecycle: 'active',
    lastEdited: '2026-11-30',
    intent:
      'The first run listed page-sized components and still walked past a 2,475-line `buildReportBody` switch and a 3,696-line `models.ts`, because the Tier-1 pass measured file sizes and `.tsx` hook counts and the known-intentional list called `models.ts` data rather than code.',
    changeSummary:
      'Tier 1 now measures the longest function spans (brace-matched, top 20 with file, name and line count) across every extension under `src/`, not only `.tsx` screens — a size-only pass cannot see one enormous function inside one large file. The bloat rule gained three named thresholds: any single function over 300 lines, any `switch`/dispatcher over 20 cases, and any file over 1,000 lines whatever its extension. `src/domain/models.ts` left the known-intentional list and is scanned like any other file: its record types are data, its `normalize*` family is logic and the place copied stamp blocks hide, and a finding must name the function. The generated-registry exemption now names the generated files (`registry-part-*.ts`, `entries/*`, `promptRegistry.ts`) instead of a folder. The output contract gained a required `SCOPE:` receipt carrying the top functions, the duplication families checked and the dead-export count.',
    trackedFiles: [
      'prompts/preflight/uni/run/spaghetti-audit.md',
      'prompts/preflight/uni/reports/spaghetti-audit.md',
      'prompts/preflight/uni/reports/_triage.md',
      'src/domain/promptRegistry.ts',
      'PROMPT_CHANGES.md',
    ],
    invariants: [
      {
        filePath: 'prompts/preflight/uni/run/spaghetti-audit.md',
        requiredSubstrings: [
          'longest function spans',
          'any single function over 300 lines',
          'is code, not data',
          'SCOPE:',
        ],
        rationale:
          'The function-span metric and the models.ts correction are what the first run lacked; the receipt is what keeps the next run honest about its own scope.',
      },
    ],
    restorePlaybook: [
      'Measure function spans before drawing conclusions from file sizes; the 2,475-line switch lived in a file a size-only pass had already filed as one big module.',
      'Keep `models.ts` in scope: exempting it as `data` is what hid the five copied stamp blocks from the first run.',
      'Keep the `SCOPE:` receipt, including the dead-export count, so a future run cannot silently scan less and report the same confidence.',
    ],
    decidedOn: '2026-11-30',
    version: '2026-11-30b',
    commitShaOrTag: 'f659da2',
    status: 'active',
  },
  {
    id: 'PRM-016',
    promptFile: 'prompts/master_system_prompt.md',
    title: 'One Close-Out Rule — The Landing, Not `Complete:`',
    category: 'system-governance',
    lifecycle: 'active',
    lastEdited: '2026-11-30',
    intent:
      'The master prompt ended every run with `Complete: [Task Name]` while `AGENTS.md` §8 required the landing close-out, so a platform reading only the master prompt could report a task finished with its commits still unpushed. Two backlog prompts repeated the same instruction, so the conflict was in three files, not one.',
    changeSummary:
      'The Zero Postmortems rule is now Zero Postmortems, One Close-Out Rule: every platform closes with the `STATUS:` line from `AGENTS.md` §7 and the last line `Need from you:` from §8, which names the landing step (push or merge to `main`) when the run produced commits. `Complete: [Task Name]` is explicitly forbidden because it reports a step as finished while its commits may still be unlanded; `EXISTING INCOMPLETE:` and the no-repeat of `NO PENDING WORK` are unchanged. `resume_backlog_plan_prompt.md` and `start_new_backlog_prompt.md` drop their "end your response per the master prompt (`Complete: [Task Name]`)" line for the same landing close-out, so the three prompts and `GEMINI.md` now give one answer. The archived `master_system_prompt_old_v4.md` keeps its historical wording on purpose.',
    trackedFiles: [
      'prompts/master_system_prompt.md',
      'prompts/resume_backlog_plan_prompt.md',
      'prompts/start_new_backlog_prompt.md',
      'src/domain/promptRegistry.ts',
      'PROMPT_CHANGES.md',
    ],
    invariants: [
      {
        filePath: 'prompts/master_system_prompt.md',
        requiredSubstrings: [
          'One Close-Out Rule',
          'Never end a run with `Complete: [Task Name]`',
          'the landing step',
        ],
        forbiddenSubstrings: ['End tasks with *only* `Complete: [Task Name]`'],
        rationale:
          'The forbidden line is the conflict itself; the required ones are the single rule every platform now reads instead.',
      },
      {
        filePath: 'prompts/resume_backlog_plan_prompt.md',
        requiredSubstrings: ['never `Complete: [Task Name]`'],
        rationale:
          'The resume workflow ended runs with the legacy line, so it has to name the landing close-out or it reintroduces the split.',
      },
      {
        filePath: 'prompts/start_new_backlog_prompt.md',
        requiredSubstrings: ['never `Complete: [Task Name]`'],
        rationale:
          'Same close-out, same failure mode: a new backlog item that ends with the legacy line looks finished before it is landed.',
      },
    ],
    restorePlaybook: [
      'Restore the Zero Postmortems, One Close-Out Rule paragraph in `prompts/master_system_prompt.md`; it must point at `AGENTS.md` §7 for `STATUS:` and §8 for `Need from you:`, and forbid `Complete: [Task Name]`.',
      'Restore the landing close-out sentence in both backlog prompts instead of the `Complete: [Task Name]` redirect; `AGENTS.md` §8 owns the rule.',
      'Do not "restore" the legacy line into the archived `master_system_prompt_old_v4.md`; its wording is a historical snapshot.',
    ],
    decidedOn: '2026-11-30',
    version: '2026-11-30c',
    commitShaOrTag: 'cc7767b',
    status: 'active',
  },
  {
    id: 'PRM-017',
    promptFile: 'prompts/preflight/uni/run/crawl-setup.md',
    title: 'Crawl Setup — Crawler-View, Crawl-Trap And Issue-Report Revision',
    category: 'architecture-audit',
    lifecycle: 'active',
    lastEdited: '2026-11-30',
    intent:
      'The step closed as OK while the deployed shell carried one character of crawlable body text, a 228 KB prompt corpus sat unblocked in `dist/`, the 404 fallback was an indexable redirect stub, and nothing recorded whether the property was ever verified — because the step only asked whether three files existed.',
    changeSummary:
      'Adds §3 CRAWLER VIEW (body text and `h1` with `script`/`style`/`noscript` stripped, quoted as `text=`/`h1=`, failing under 400 characters or zero headings), §4 a crawl-trap scan for non-page artifacts over 50 KB, §5 JSON-LD parsing with required and rich-result keys, a metadata-agreement rule across the meta/OG/Twitter/JSON-LD/manifest descriptions, and a §6 rule that verification and sitemap submission are reported `UNRESOLVED` and counted unless evidence exists. §1 also counts the link graph (`routeAnchors`) and refuses to call a `grep` hit inside an inline `<script>` a crawler trap, and §5 judges required JSON-LD keys per node type so a `WebSite` block is not failed for lacking application keys. §7 requires `prompts/preflight/uni/reports/crawl-audit.md` with `SCORE`, `ISSUES (crit/high/med/low)`, `CRAWLER VIEW` and `URL SPACE` lines plus one `_triage.md` entry, and §8 requires `issues=<n>` on the exit line to equal the report count.',
    trackedFiles: [
      'prompts/preflight/uni/run/crawl-setup.md',
      'prompts/preflight/uni/run/read/crawl-setup-readme.md',
      'prompts/preflight/uni/reports/crawl-audit.md',
      'prompts/preflight/uni/reports/_triage.md',
      'src/domain/promptRegistry.ts',
      'PROMPT_CHANGES.md',
    ],
    invariants: [
      {
        filePath: 'prompts/preflight/uni/run/crawl-setup.md',
        requiredSubstrings: [
          'Crawler View',
          'Crawl Traps And Shipped Artifacts',
          'noindex',
          'ISSUES:',
          'crawl-audit.md',
        ],
        rationale:
          'The crawler-view measurement and the crawl-trap scan are the two checks whose absence let a zero-issue score sit next to an unindexable site; dropping either restores the blind spot.',
      },
    ],
    restorePlaybook: [
      'Measure before concluding: strip `script`/`style`/`noscript` from `dist/index.html` and quote `text=`/`h1=`. A file-existence pass cannot see a JavaScript-only shell.',
      'Keep the crawl-trap scan: `prompts-manifest.json` is a shipped product artifact, so it must be listed and blocked rather than assumed harmless.',
      'Keep human gates falsifiable — `UNRESOLVED` plus a count, never a neutral follow-up that lets a completed step sit beside an unverified property.',
    ],
    decidedOn: '2026-11-30',
    version: '2026-11-30',
    commitShaOrTag: '2cbefdd',
    status: 'active',
  },
  {
    id: 'PRM-018',
    promptFile: 'prompts/preflight/uni/run/crawl-guide.md',
    title: 'Crawl Guide — Crawler-View Regression Gate And Score Delta Revision',
    category: 'architecture-audit',
    lifecycle: 'active',
    lastEdited: '2026-11-30',
    intent:
      'The per-release check could only notice a broken pointer: it never measured what a crawler receives, never counted the indexable URL space, never scanned for crawl traps, and had no stored baseline, so a release could not see the site get worse.',
    changeSummary:
      'Adds §3 CRAWLER VIEW as a regression gate against the previous `CRAWLER VIEW:` line in `reports/crawl-audit.md`, §4 a **live crawl** (cold `curl` status, deployment parity against `dist/`, rendered anchor count, two `?route=` samples judged by the rendered screen because the app strips the query with `history.replaceState`, and every real shell anchor followed), §5 a crawl-trap scan requiring every large non-page artifact to be blocked or removed, §6 JSON-LD parsing judged per node type plus a metadata-agreement check, and §7 a `SCORE: <before> -> <after>` delta that lists issues which disappeared or reappeared. §2 now requires `noindex` on the 404 stub and reports the `<loc>` count as the indexable URL budget; §8-9 require the appended re-check section, the `_triage.md` line, and an `issues=<n>` exit count equal to the report.',
    trackedFiles: [
      'prompts/preflight/uni/run/crawl-guide.md',
      'prompts/preflight/uni/run/read/crawl-guide-readme.md',
      'prompts/preflight/uni/reports/crawl-audit.md',
      'prompts/preflight/uni/reports/_triage.md',
      'src/domain/promptRegistry.ts',
      'PROMPT_CHANGES.md',
    ],
    invariants: [
      {
        filePath: 'prompts/preflight/uni/run/crawl-guide.md',
        requiredSubstrings: [
          'Crawler View Measurement',
          'Crawl Trap Scan',
          'SCORE: <before> -> <after>',
          'ISSUES:',
          'crawl-audit.md',
        ],
        rationale:
          'The baseline comparison is what turns a per-release checklist into a regression gate; without the stored `SCORE` and `CRAWLER VIEW` lines a release can silently ship the same defect the last audit found.',
      },
    ],
    restorePlaybook: [
      'Read the previous report before measuring; a re-check with no baseline cannot report a delta.',
      'Keep the crawl-trap scan and the JSON-LD parse: both are cheap, and both were silently absent from every earlier release.',
      'Keep the exit contract tied to the report count so a run cannot report fewer issues than it lists.',
    ],
    decidedOn: '2026-11-30',
    version: '2026-11-30',
    commitShaOrTag: '2cbefdd',
    status: 'active',
  },
  {
    id: 'PRM-019',
    promptFile: 'prompts/master_system_prompt.md',
    title: 'Pushback Is Expected, Not Tolerated',
    category: 'system-governance',
    lifecycle: 'active',
    lastEdited: '2026-11-30',
    intent:
      'Agents were consistent and agreeable even when a request rested on a wrong premise or would have weakened a guardrail, and the owner only found the gap afterwards. Refraining from pushback is how things get missed.',
    changeSummary:
      'Adds one directive to `prompts/master_system_prompt.md` §1: a natural level of pushback is expected and desired — when a request rests on a wrong premise, loosens a gate instead of fixing what it caught, hides a failure or leaves an obvious hole, say so in one or two sentences with the evidence and the cheaper alternative, then build what the owner decides. Explicitly rules out silence as neutrality, and keeps pushback a specific objection rather than a survey of options or a request for permission, so it does not contradict the token-discipline rules. `AGENTS.md` §1 carries the same rule in one line and points at the canonical text.',
    trackedFiles: [
      'prompts/master_system_prompt.md',
      'AGENTS.md',
      'src/domain/promptRegistry.ts',
      'PROMPT_CHANGES.md',
    ],
    invariants: [
      {
        filePath: 'prompts/master_system_prompt.md',
        requiredSubstrings: ['Push Back When the Work Warrants It (Required)', 'Silence is not neutrality'],
        rationale:
          'The canonical directive is what makes disagreement a requirement instead of a personality trait; without it agents default to agreeable execution.',
      },
      {
        filePath: 'AGENTS.md',
        requiredSubstrings: ['Pushback Is Expected (Required)', 'Refraining from pushback'],
        rationale:
          'Agents read the project instructions before the canonical prompt, so the one-line rule there is what stops the directive being skipped on the way in.',
      },
    ],
    restorePlaybook: [
      'Restore both files from git; the change is prose and affects no runtime behaviour.',
      'Keep the two limits in the wording: pushback is short and specific, and it never replaces doing the work the owner decided on.',
      'Keep the `AGENTS.md` line pointing at `prompts/master_system_prompt.md` §1 so there is one canonical wording.',
    ],
    decidedOn: '2026-11-30',
    version: '2026-11-30',
    commitShaOrTag: '3414a07',
    status: 'active',
  },
  {
    id: 'PRM-020',
    promptFile: 'prompts/master_system_prompt.md',
    title: 'Releases And Tags Are Owner-Only',
    category: 'system-governance',
    lifecycle: 'active',
    lastEdited: '2026-12-01',
    intent:
      'The owner tags and releases through personal procedures of their own. The master prompt said nothing about it, so an agent that had just run the pin-readiness gate row offered to create the `v0.1.0-alpha.3` tag itself.',
    changeSummary:
      'Adds one directive to `prompts/master_system_prompt.md` §1: never create or push a release tag (`git tag`, `git push --tags`) and never dispatch the release workflow (`release.yml`, `build-android-apk.yml`); the owner tags and releases personally, and an agent ends at the gate row plus the `Need from you:` handoff and never offers to tag. `AGENTS.md` carries the canonical wording and the platform rule files (`GEMINI.md`, `CLAUDE.md`, Copilot, Cursor, Windsurf, Cline, Roo) each carry it, enforced by the new `release-owner` invariant in `scripts/verify-agent-config.ts`.',
    trackedFiles: [
      'prompts/master_system_prompt.md',
      'AGENTS.md',
      'GEMINI.md',
      'CLAUDE.md',
      '.github/copilot-instructions.md',
      '.cursor/rules/project.mdc',
      '.windsurfrules',
      '.clinerules',
      '.roorules',
      'scripts/verify-agent-config.ts',
      'src/domain/promptRegistry.ts',
      'PROMPT_CHANGES.md',
    ],
    invariants: [
      {
        filePath: 'prompts/master_system_prompt.md',
        requiredSubstrings: ['Releases and Tags Are Owner-Only', 'never dispatch the release workflow'],
        rationale:
          'The canonical close-out limit is what stops an agent offering the tag; without it the rule lives only in files some platforms never load.',
      },
      {
        filePath: 'AGENTS.md',
        requiredSubstrings: ["Releases and tags are the owner's own procedures"],
        rationale:
          'Every platform copy defers to this wording, so it is the one line that must survive a rewrite of the section.',
      },
    ],
    restorePlaybook: [
      'Restore the directive from git; it is prose and changes no runtime behaviour.',
      'Keep the two halves together: the prohibition (`git tag`, `git push --tags`, the release workflow) and the handoff that replaces it (gate row, `Need from you:`).',
      'If `release.yml` ever stops listening for tag pushes, revisit only the warning about a pushed tag — the owner-only rule itself does not expire.',
    ],
    decidedOn: '2026-12-01',
    version: '2026-12-01',
    commitShaOrTag: '2003879',
    status: 'active',
  },

  {
    id: 'PRM-020',
    promptFile: 'prompts/preflight/uni/run/a11y.md',
    title: 'Accessibility Setup — Measured, Per Route, Both Themes',
    category: 'hygiene-privacy',
    lifecycle: 'active',
    lastEdited: '2026-11-30',
    intent:
      'The shipped app scored 66/100 while the setup prompt read as complete: it asked for AA contrast without a measurement, one heading order without requiring an `h1` per route, route titles without checking they change, and 44x44 targets while the real AA floor (24x24) and the 10-11px muted token that fails 4.5:1 in both themes went unnamed.',
    changeSummary:
      'Each section now names its own proof. Route titles must change after a client-side navigation and the skip link must move focus, not merely exist. Headings become a per-route contract (exactly one `h1`, first in document order) enumerated from `ROUTES`, because a skip-level check passes an `h2, h2, h1` page. Contrast is measured from computed styles in both themes with translucent and gradient backgrounds composited, adds the 1.4.11 3:1 rule for control borders and focus rings, and requires fixing the failing token with the pair, ratio and node count reported. Targets gain the WCAG 2.5.8 24x24 floor under a 320px viewport. New sections cover data-table `th[scope]` + caption, disclosure state, focus obscured by the sticky header, a modal background that must be inert and scroll-locked, and an invalid-submit path that proves `aria-invalid`/`aria-describedby` work. The step now writes `prompts/preflight/uni/reports/a11y-baseline.md` with measured values, a `SCORE:` and `UNVERIFIED:` rows, because source reading is not evidence.',
    trackedFiles: [
      'prompts/preflight/uni/run/a11y.md',
      'prompts/preflight/uni/run/read/a11y-readme.md',
      'src/domain/promptRegistry.ts',
      'PROMPT_CHANGES.md',
    ],
    invariants: [
      {
        filePath: 'prompts/preflight/uni/run/a11y.md',
        requiredSubstrings: [
          'One `<h1>` Per Route',
          'Measure, Never Eyeball',
          'a11y-baseline.md',
          'UNVERIFIED:',
        ],
        forbiddenSubstrings: ['responsive reflow at 320px width or 200% zoom'],
        rationale:
          'The per-route heading contract, the measured contrast rule, the baseline artifact and the unverified escape hatch are what turn the setup step from a checklist into evidence.',
      },
    ],
    restorePlaybook: [
      'Keep the per-route `h1` rule and the `ROUTES` enumeration; the live app ships four screens with no `h1` and a dashboard whose first two headings are `h2`.',
      'Keep contrast as a measured, both-theme, token-level check with the ratio and node count reported; the two failing tokens are invisible to a stylesheet read.',
      'Keep the 24x24 AA target floor alongside 44x44, and keep `UNVERIFIED:` — a source-only run must never claim a pass.',
    ],
    decidedOn: '2026-11-30',
    version: '2026-11-30c',
    commitShaOrTag: '31a0d7c',
    status: 'active',
  },
  {
    id: 'PRM-021',
    promptFile: 'prompts/preflight/uni/run/a11y-check.md',
    title: 'Accessibility Check — Route Sweep Plus Diff Depth',
    category: 'hygiene-privacy',
    lifecycle: 'active',
    lastEdited: '2026-11-30',
    intent:
      'The check was diff-scoped, so a one-line CSS-token change that regressed every untouched screen would read as clean: the live build fails 4.5:1 on 91 text nodes in both themes, has no `<h1>` on four core routes, keeps one static `<title>` for every route, and leaves 81 of 93 table headers without a scope.',
    changeSummary:
      'The step now sweeps every route in `ROUTES` for the eight cheap invariants (title, `h1` count and order, landmarks, control names, disclosure state, 320px targets, live regions, table scopes) before it reads a single diff hunk, then keeps the diff only for the deep pass. New checks: the `<title>` after navigation, focus moved to the new route, focus rings measured at >= 2px and >= 3:1, focus not obscured by the sticky header, a modal whose background is inert and scroll-locked, and an invalid-submit path proving `aria-invalid`/`aria-describedby` plus a polite announcement. Contrast is numeric in both themes, including 1.4.11 non-text pairs, and a repeated pair is fixed at the token. The output becomes per-criterion evidence with a `SCORE:`, `REGRESSED:` and `KNOWN-OPEN:` counts and an `UNVERIFIED:` escape hatch, compared against the setup step\'s baseline so a known open defect is reported instead of silently re-fixed. A later pass added *Route Enumeration* — take the route list from `ROUTE_TITLES`, not the navigation, because the nav and its shortcuts reach only about two-thirds of the screens and Memos, Development, Prompts, Suggestions and Module Reference sit behind Settings and Admin cards — and *Measurement Hygiene*: restart the dev server or rebuild and hard-reload before measuring, because a class or token change that never reaches `getComputedStyle` is a stale bundle (the first post-fix run reported unchanged target sizes for that reason), and a text-styled control in a dense list must either reach 24x24 without changing its look or be recorded as the 2.5.8 inline-text exception.',
    trackedFiles: [
      'prompts/preflight/uni/run/a11y-check.md',
      'prompts/preflight/uni/run/read/a11y-check-readme.md',
      'src/domain/promptRegistry.ts',
      'PROMPT_CHANGES.md',
    ],
    invariants: [
      {
        filePath: 'prompts/preflight/uni/run/a11y-check.md',
        requiredSubstrings: [
          'Route Sweep First, Diff Depth Second',
          'a11y-baseline.md',
          'REGRESSED:',
          'UNVERIFIED:',
          'Measurement Hygiene',
          'Route Enumeration',
        ],
        forbiddenSubstrings: ['Changed UI/ARIA/CSS/HTML diff files only'],
        rationale:
          'The route sweep is what catches a token-level regression on screens outside the diff; the baseline comparison and the unverified escape hatch keep the receipt honest.',
      },
    ],
    restorePlaybook: [
      'Keep the route sweep before the diff read; every contrast defect in the live app comes from a token shared by screens the diff never touches.',
      'Keep the modal, sticky-header focus and invalid-submit checks — the old list verified markup, not behaviour.',
      'Keep the baseline comparison and `UNVERIFIED:` rows; a diff-scoped source-only run must not print `OK` with no measurement.',
    ],
    decidedOn: '2026-11-30',
    version: '2026-11-30c',
    commitShaOrTag: '31a0d7c',
    status: 'active',
  },
  {
    id: 'PRM-022',
    promptFile: 'prompts/master_system_prompt.md',
    title: 'Landing Authority — Any Agent May Commit, Push and Merge to `main`',
    category: 'system-governance',
    lifecycle: 'active',
    lastEdited: '2026-12-01',
    intent:
      'Every rule file treated a landing as the owner\'s move: the close-out line had to name `Need from you: push <sha> to main`, so an agent that had already run the gates still stopped and asked. The owner set the standing policy on 2026-12-01 — any agent, on any platform, may land on `main` whenever it judges it appropriate, as long as it applies the guardrails — which makes the ask the defect.',
    changeSummary:
      'Adds a Landing Authority rule to `AGENTS.md` §8, `prompts/master_system_prompt.md` §1, `GEMINI.md` and all six platform copies: any agent may commit, push and merge to `main` on its own judgement, without asking first, provided the gates pass (`npm run verify`, plus `npm run build` and `npm run verify:chunks` when imports changed), state is synced by merging `origin/main` rather than force-pushing or rewriting another chat\'s commits, rendered ledgers are regenerated instead of hand-resolved, and `release`, `deploy-pages.yml` and `release.yml` stay untouched. The close-out line now reports the landing instead of asking for it. `scripts/verify-agent-config.ts` gains a `landing` invariant carrying the exact wording, so a platform file that drops the rule fails `npm run verify:agent-config`.',
    trackedFiles: [
      'AGENTS.md',
      'GEMINI.md',
      'CLAUDE.md',
      '.github/copilot-instructions.md',
      '.cursor/rules/project.mdc',
      '.windsurfrules',
      '.clinerules',
      '.roorules',
      'prompts/master_system_prompt.md',
      'scripts/verify-agent-config.ts',
      'src/domain/promptRegistry.ts',
      'PROMPT_CHANGES.md',
    ],
    invariants: [
      {
        filePath: 'AGENTS.md',
        requiredSubstrings: [
          'Landing Authority',
          'may commit, push and merge to `main`',
          'never by force-push',
        ],
        rationale:
          'The grant and its two strongest guardrails: a paraphrase that drops the force-push ban or the merge-in rule is a weaker policy than the owner set.',
      },
      {
        filePath: 'scripts/verify-agent-config.ts',
        requiredSubstrings: ["id: 'landing'", 'Landing Authority'],
        rationale:
          'The gate is what makes the rule real on eight platforms — remove the invariant and six copies can quietly go back to asking for permission.',
      },
    ],
    restorePlaybook: [
      'Keep the landing authority in `AGENTS.md` §8 before the close-out bullets; every platform file repeats the same sentence and §8 is canonical.',
      'Keep `release`, `deploy-pages.yml` and `release.yml` out of the grant — the authority covers `main` only, never live hosting.',
      'Run `npm run verify:agent-config` after editing any rule file; it names the platform file that lost the rule.',
    ],
    decidedOn: '2026-12-01',
    version: '2026-12-01a',
    commitShaOrTag: '75f719c',
    status: 'active',
  },

  {
    id: 'PRM-023',
    promptFile: 'prompts/master_system_prompt.md',
    title: 'An Open Plan Is the Next Request, Not "Nothing"',
    category: 'system-governance',
    lifecycle: 'active',
    lastEdited: '2026-12-01',
    intent:
      'A run landed one slice of a plan this chat still held and closed with `Need from you: nothing.` — honest about decisions, wrong about the next turn, because the owner then had to ask what to do next while the plan\'s next row was already written. §8 listed `nothing` and "the next request to type" as equals and `GEMINI.md` demonstrated only the first, so the close-out had a rule-sanctioned way to hide an open plan.',
    changeSummary:
      'Adds one bullet to `AGENTS.md` §8: while this chat\'s own claim has a row left open, the closing line names the request to type (`continue` starts that row), and `nothing` is reserved for a run that finished, released or deleted its plan. `prompts/master_system_prompt.md` §1 gains the matching exception so "never an offer of the next handoff" stays true, and `GEMINI.md` gains a second worked example beside the finished-run one.',
    trackedFiles: [
      'prompts/master_system_prompt.md',
      'AGENTS.md',
      'GEMINI.md',
      'src/domain/promptRegistry.ts',
      'PROMPT_CHANGES.md',
    ],
    invariants: [
      {
        filePath: 'prompts/master_system_prompt.md',
        requiredSubstrings: ['is the next request to type (`continue`), not an offer'],
        rationale:
          'The master prompt is what a model reads first; without the exception there it treats the next row of an open plan as an offer it must not make, which is the defect PRM-023 exists to close.',
      },
      {
        filePath: 'AGENTS.md',
        requiredSubstrings: ['An open plan this chat still holds is the next request.'],
        rationale:
          '§8 is canonical for every platform copy; the exception is worthless if only the master prompt carries it.',
      },
    ],
    restorePlaybook: [
      'Restore both halves: the prohibition on offering a *new* handoff, and the exception for this chat\'s own open plan.',
      'Keep the `GEMINI.md` example beside the finished-run one; a file that demonstrates only `nothing` teaches the wrong line.',
      'Run `npm run verify:prompts` (re-renders `PROMPT_CHANGES.md`) and `npm run verify:agent-config` after any edit.',
    ],
    decidedOn: '2026-12-01',
    version: '2026-12-01b',
    commitShaOrTag: '8a50c82d',
    status: 'active',
  },
  {
    id: 'PRM-024',
    promptFile: 'AGENTS.md',
    title: 'Each Half of verify Names the Half It Did Not Run',
    category: 'system-governance',
    lifecycle: 'active',
    lastEdited: '2026-12-01',
    intent:
      '`npm run verify` became two halves so a five-minute shell could run it, and each half then looked like a pass on its own: a green `verify:gates` says nothing about tests or the coverage floor, and a green `verify:coverage` says nothing about the gates. The rulebook described the two steps but never said that a half is not the whole.',
    changeSummary:
      '`AGENTS.md` §5.3 now says each half closes by naming the half it did not run, so a green half is never the full pass — and the same sentence rides in `GEMINI.md`, `CLAUDE.md`, `.github/copilot-instructions.md`, `.cursor/rules/project.mdc`, `.windsurfrules`, `.clinerules` and `.roorules`. `scripts/verify-agent-config.ts` gains an `honest-split` non-negotiable, so a platform file that drops the line fails `npm run verify:agent-config`. Details live in `IMP-382`.',
    trackedFiles: [
      'AGENTS.md',
      'GEMINI.md',
      'CLAUDE.md',
      '.github/copilot-instructions.md',
      '.cursor/rules/project.mdc',
      '.windsurfrules',
      '.clinerules',
      '.roorules',
      'scripts/verify-agent-config.ts',
      'src/domain/promptRegistry.ts',
      'PROMPT_CHANGES.md',
    ],
    invariants: [
      {
        filePath: 'AGENTS.md',
        requiredSubstrings: ['each half names the half it did not run'],
        rationale:
          '§5.3 is canonical for every platform copy; without the sentence a green half is quoted as the full pass.',
      },
      {
        filePath: 'docs/agent/HANDOFF_PROTOCOL.md',
        requiredSubstrings: ['each half names the half it did not run'],
        rationale: 'A Gemini agent reads only this file, so a rule missing here does not exist for it.',
      },
      {
        filePath: 'CLAUDE.md',
        requiredSubstrings: ['names the half it did not run'],
        rationale:
          'Claude Code auto-loads its own rule file; the split is only honest if that copy carries it too.',
      },
    ],
    restorePlaybook: [
      'Restore the clause in all eight platform files, not just `AGENTS.md`: each assistant loads exactly one of them.',
      'Keep the wording “names the half it did not run”: `verify-agent-config` matches that phrase, and a synonym does not satisfy it.',
      'Run `npm run verify:agent-config` and `npm run verify:prompts` after any edit here, then `npm run regen:ledgers` for the rendered ledger.',
    ],
    decidedOn: '2026-12-01',
    version: '2026-12-01c',
    commitShaOrTag: '49d25400',
    status: 'active',
  },
  {
    id: 'PRM-025',
    promptFile: 'AGENTS.md',
    title: 'AGENTS.md Fits Its Budget With Room to Spare',
    category: 'system-governance',
    lifecycle: 'active',
    lastEdited: '2026-12-01',
    intent:
      'Adding the honest-split sentence took `AGENTS.md` to 64 bytes under its 40 KB per-request budget, so the next chat to add one rule would have been blocked by the ceiling rather than by the rule itself — and a budget that forces an emergency rewrite is a budget nobody trusts.',
    changeSummary:
      'Compresses wordy prose across §0, §1, §2, §3.1, §4.2, §5.3, §6 and §8 — long synonym lists, repeated qualifiers and scaffolding like “creates a hybrid packaging situation” — with no rule dropped, the same prohibitions kept in place, and every pinned token (`Refraining from pushback`, `never by force-push`, “Releases and tags are the owner\'s own procedures”, the honest-split clause) intact. `AGENTS.md` drops from 40,685 B to 39,992 B, which is 968 B of headroom.',
    trackedFiles: ['AGENTS.md', 'src/domain/promptRegistry.ts', 'PROMPT_CHANGES.md'],
    invariants: [
      {
        filePath: 'AGENTS.md',
        requiredSubstrings: ['Refraining from pushback', 'never by force-push'],
        rationale:
          'Compression must not quietly drop a guardrail: these two are the tokens `verify:prompts` and `verify:improvements` match, and they went missing once during this edit.',
      },
    ],
    restorePlaybook: [
      'Restore the prose from git rather than re-deriving it: the compressed wording was chosen against the pinned tokens, not from a style rule.',
      'Keep every prohibition and limit that was there before the trim; only synonym lists, repeated qualifiers and framing sentences were removed.',
      'Check the budget after any edit with `npm run verify:agent-config`, which prints the byte count against the 40 KB ceiling.',
    ],
    decidedOn: '2026-12-01',
    version: '2026-12-01d',
    commitShaOrTag: '9de30982',
    status: 'active',
  },
  {
    id: 'PRM-026',
    promptFile: 'prompts/preflight/uni/run/agent-optimization-audit.md',
    title: 'Agent Optimization Audit — Concurrency, Scoped Carriers And A Gate Cell Per Finding',
    category: 'architecture-audit',
    lifecycle: 'active',
    lastEdited: '2026-12-02',
    intent:
      'Run 4 scored this multi-agent configuration 84/100 while every one of the six summary rule files omitted the claim protocol — two agents on two platforms could take the same plan, and the audit had no column in which that could appear. It also never gave a matrix row to the four scoped `.mdc` / `.instructions.md` carriers, never checked a file a platform no longer loads, and restated a 32 KB per-request budget that the gate had already moved to 40,960 B, so it would have reported `AGENTS.md` as over budget while `verify:agent-config` passed it.',
    changeSummary:
      'Rule 6 now reads `AGENTS_BUDGET_BYTES` from `scripts/verify-agent-config.ts` instead of remembering a number, and warns at 85% of budget before failing above it. The scope gains the scoped rule files, Aider as a carrier, and the instruments themselves as inputs. Eight rules are added: 21 concurrency safety (`plans:claim` claim/touch/release, the 8-hour heartbeat, label format, `--parent`/`--with-children`), 22 a two-platform collision simulation, 23 mode feasibility for inline/read-only surfaces, 24 instrument parity with the gate constants, 25 gate holes named file by file, 26 the report contract checked against `npm run preflight:lint` (the `_triage.md` line must carry its run date, which the v3 contract never asked for and the linter rejects), 27 platform-inventory honesty, and 28 a `gate: <id|none>` cell on every finding. The matrix gains `C` and `S` columns and every carrier gets a row; the score table is re-weighted to nine dimensions totalling 100, with concurrency safety at 12 and evidence discipline at 6; the report cap rises to 110 lines; and §1 permits `npm run rules:load` and `npm run verify:agent-config` as read-only evidence instead of forbidding the shell.',
    trackedFiles: [
      'prompts/preflight/uni/run/agent-optimization-audit.md',
      'prompts/preflight/uni/run/read/agent-optimization-audit-readme.md',
      'prompts/preflight/uni/reports/agent-optimization-audit.md',
      'prompts/preflight/uni/reports/_triage.md',
      'prompts/preflight/uni/manifest/preflight.manifest.json',
      'src/domain/promptRegistry.ts',
      'PROMPT_CHANGES.md',
    ],
    invariants: [
      {
        filePath: 'prompts/preflight/uni/run/agent-optimization-audit.md',
        requiredSubstrings: [
          'Concurrency safety (the point of a multi-agent tree)',
          'Collision simulation',
          'AGENTS_BUDGET_BYTES',
          'Instrument parity with the gate\'s constants',
          'gate: <invariant id|none>',
        ],
        rationale:
          'Each pinned line is a defect run 4 missed and nothing else in the repository measures: claim coverage across platforms, a collision a reader can replay, a budget taken from the gate rather than recalled, and a per-finding gate cell that separates a file defect from an instrument hole.',
      },
      {
        filePath: 'prompts/preflight/uni/run/read/agent-optimization-audit-readme.md',
        requiredSubstrings: ['matrix rows', 'concurrency'],
        rationale:
          'The companion readme is what the next human reads before the prompt; if it still describes eight root files the matrix has been quietly narrowed again.',
      },
    ],
    restorePlaybook: [
      'Restore the prompt from git rather than re-deriving it: rules 21–28, the `C`/`S` columns and the nine-dimension score table were chosen against the findings run 4 produced.',
      'Keep rule 24 reading `AGENTS_BUDGET_BYTES` from `scripts/verify-agent-config.ts`; restating a byte number is what made the audit contradict its own gate.',
      'Keep the two permitted commands in §1. A read-only audit that may not run the read-only gate can only report opinions about enforcement.',
    ],
    decidedOn: '2026-12-02',
    version: '2026-12-02a',
    commitShaOrTag: 'fdc337e9',
    status: 'active',
  },
  {
    id: 'PRM-027',
    promptFile: 'prompts/preflight/uni/run/release-recovery.md',
    title: 'Preflight Coverage — Reports, Triage Families And Gates An Agent Can Run',
    category: 'system-governance',
    lifecycle: 'active',
    lastEdited: '2026-12-02',
    intent:
      'The collection asked an agent to run it whole while three of the steps it named did not exist, and three completed steps had promised artifacts that were never written: `a11y-setup` finished with no `reports/a11y-baseline.md`, `ci-guide` printed its conclusions into the transcript, and `release-check` still recited the version sites and the `npm run verify` body it had outgrown. The lint those steps rely on checked only structure, so a completed step without a report, a report without a completed step, a triage family nobody owned and a gate no prompt could reach all read green while nothing behind them ran.',
    changeSummary:
      'Adds the three missing steps: `release-recovery` (`run/release-recovery.md`, no `human_signoff` by design — the recovery is the one-way clock), `platform-check` (web, PWA update, export/deep-link and native a11y on a served build) and `data-lifecycle` (erase, storage quota and engine parity); both new render rows are `UNVERIFIED`. Folds the perf re-check into `ci-guide` (§3b runs `verify:reflow-browser`, writes `reports/ci-health.md` and a `CI` triage family) and the baseline plus re-check into `a11y-check` (declares `reports/a11y-baseline.md` and `reports/a11y-check.md`, `--rearm a11y-setup`, and `verify:a11y-targets` in `a11y-setup`). Gives `security-check` the dependency-maintenance duty and names `verify:indexability`, `verify:site-identity`, `verify:reflow-browser` and `verify:hidden-builds` in `ci-setup`. The manifest gains a root `coverage` block (reports, triage families, `staleDays`, `excludedGates`), the schema gains its shape and a per-step `report`, and `preflight-lint.mjs` reads all of it: a completed step with a missing report or a report with no completed step fails, an orphan or stale triage family fails, and a gate reachable from no prompt (by expanding `npm run` chains) fails unless listed with a reason. `reports/a11y-baseline.md`, `reports/a11y-check.md`, `reports/ci-health.md` are written, the `A11Y` and `CI` triage lines are added, and `HUM-12`/`HUM-13` are rendered into `docs/HUMAN_ACK.md`.',
    trackedFiles: [
      'prompts/preflight/uni/manifest/preflight.manifest.json',
      'prompts/preflight/uni/manifest/manifest.schema.json',
      'prompts/preflight/uni/scripts/preflight-lint.mjs',
      'prompts/preflight/uni/run/release-recovery.md',
      'prompts/preflight/uni/run/platform-check.md',
      'prompts/preflight/uni/run/data-lifecycle.md',
      'prompts/preflight/uni/run/read/release-recovery-readme.md',
      'prompts/preflight/uni/run/read/platform-check-readme.md',
      'prompts/preflight/uni/run/read/data-lifecycle-readme.md',
      'prompts/preflight/uni/run/a11y-check.md',
      'prompts/preflight/uni/run/a11y.md',
      'prompts/preflight/uni/run/ci-guide.md',
      'prompts/preflight/uni/run/ci-setup.md',
      'prompts/preflight/uni/run/security-check.md',
      'prompts/preflight/uni/reports/a11y-baseline.md',
      'prompts/preflight/uni/reports/a11y-check.md',
      'prompts/preflight/uni/reports/ci-health.md',
      'prompts/preflight/uni/reports/_triage.md',
      'docs/HUMAN_ACK.md',
      'src/domain/promptRegistry.ts',
      'PROMPT_CHANGES.md',
    ],
    invariants: [
      {
        filePath: 'prompts/preflight/uni/manifest/preflight.manifest.json',
        requiredSubstrings: ['"coverage": {', '"release-recovery"', '"platform-check"'],
        rationale:
          'The coverage block is the register the lint rules read, so deleting it makes the report and triage checks skip instead of fail; the two step ids are what ties a prompt to a track an agent can run.',
      },
      {
        filePath: 'prompts/preflight/uni/scripts/preflight-lint.mjs',
        requiredSubstrings: ['coverage.reports', 'coverage.triage', 'coverage.excludedGates'],
        rationale:
          'These three fields are the difference between a structural pass and a coverage check: without them the lint validates names while a report, a family or a gate can lose its owner.',
      },
      {
        filePath: 'prompts/preflight/uni/reports/ci-health.md',
        requiredSubstrings: ['REFLOW-BROWSER:', 'CHUNKS:'],
        rationale:
          'The report contract asks for a measured verdict per gate, not a summary; these two rows are what a later run compares and what the `CI` triage line describes.',
      },
    ],
    restorePlaybook: [
      'Restore the manifest, schema, lint and reports as one set: the `coverage` register names steps and reports that the lint and the steps resolve, so a partial restore leaves a rule pointing at a step that no longer exists.',
      'Keep `release-recovery` free of `human_signoff`: recovery is the one-way clock an agent runs, and its owner rows belong to `release-plan`\'s `HUMAN_ITEMS` block instead of making the step a human gate.',
      'Keep the browser rows `UNVERIFIED` until a real sweep writes them: the baseline and re-check were rebuilt from the two machine gates, and inventing a browser pass is the report contract\'s own failure.',
      'Run `npm run preflight:gen -- --write` after a manifest edit and then `npm run preflight:lint`; the launcher, template and `pf-release-uni.md` are derived, and a hand edit there fails `verify:readmes`.',
    ],
    decidedOn: '2026-12-02',
    version: '2026-12-02b',
    commitShaOrTag: '2532c230',
    status: 'active',
  },
  {
    id: 'PRM-028',
    promptFile: 'prompts/master_system_prompt.md',
    title: 'Self-Solve Is the Default, Failures Included',
    category: 'system-governance',
    lifecycle: 'active',
    lastEdited: '2026-12-01',
    intent:
      'The canonical prompt resolved ambiguities for an agent but said nothing about a failure it could fix itself, so an owner running long or judge-driven work re-entered every red gate by hand. The two rules that made that worse were elsewhere: a mission stops on an errored turn, and a goal the judge cannot check stops as soon as it needs something, which reads as the agent asking permission to do work it was already given.',
    changeSummary:
      '§1\'s self-solve bullet now covers failures as well as ambiguities: a red gate, a failing test, a type error, a broken build, a flaky spec and a resolvable merge conflict are the next thing to fix, and not asking is the default. The stop list is closed and short — a missing credential or secret, a decision that changes scope, conflicting requirements, a premise that is factually wrong — and the bullet keeps the existing limits explicit: no forbidden step (live hosting, releases and tags, `import/`), and the same-error circuit breaker stands. It also points at the new `docs/MISSION_GOALS.md`, which carries the paste-ready goal for a judge-driven run: the handoff named, the gates and landing that close a block, the self-solve clause, and the claim ordered after the tree is clean.',
    trackedFiles: [
      'prompts/master_system_prompt.md',
      'docs/MISSION_GOALS.md',
      'docs/README.md',
      'src/domain/promptRegistry.ts',
      'PROMPT_CHANGES.md',
    ],
    invariants: [
      {
        filePath: 'prompts/master_system_prompt.md',
        requiredSubstrings: ['Self-Solve First — Failures Included', 'docs/MISSION_GOALS.md'],
        rationale:
          'The whole point is that a failure is fixed rather than reported; a rewrite that drops the phrase or the pointer puts the ask-first habit back in every chat.',
      },
      {
        filePath: 'docs/MISSION_GOALS.md',
        requiredSubstrings: ['STEP 0 — before claiming anything', 'SELF-SOLVE — default'],
        rationale:
          'The template is the paste-ready copy of the rule: the step that clears the tree before the claim, and the clause the judge reads as the agent\'s standing instruction.',
      },
    ],
    restorePlaybook: [
      'Restore the §1 bullet from git, keeping both halves: the default (fix what you can) and the closed stop list. A version with the default alone lets a run guess past a missing credential.',
      'Keep the pointer to `docs/MISSION_GOALS.md`; the template and the rule drift apart if only one of them names the other.',
      'Run `npm run regen:ledgers`, `npm run verify:prompts` and `npm run verify:agent-config` after any edit here.',
    ],
    decidedOn: '2026-12-01',
    version: '2026-12-01e',
    commitShaOrTag: '43c9db22',
    status: 'active',
  },
  {
    id: 'PRM-029',
    promptFile: 'prompts/preflight/uni/run/agent-optimization-audit.md',
    title: 'Agent Optimization Audit — Transitive Cost, Route Truth And Honest Stamps',
    category: 'architecture-audit',
    lifecycle: 'active',
    lastEdited: '2026-12-02',
    intent:
      'Run 6 scored 89/100 and its own report proved the ruler was short in three places. It measured `AGENTS.md` at 36,679 B while the file it tells every agent to read first orders two more (63,000+ B before the first edit); it never opened `docs/agent/AGENT_READING_MAP.md`, whose nine byte figures were stale by up to 540 B and which nothing gates; and it never checked that a `Last-Edited` header is true — `AGENTS.md` and the master prompt claimed 2026-12-01 while their last commits landed 2026-12-02. A prompt that cannot see the page every session is told to read is auditing the tree it was shown, not the tree agents load.',
    changeSummary:
      'Adds rules 29–31: transitive first-read cost (a carrier that orders another read owns its bytes in the per-request total, with a HIGH when the obligate set alone is over `AGENTS_BUDGET_BYTES`), navigation truth (every route page resolves its paths and re-measures its byte claims, and a carrier missing from a route that claims to list every carrier is a warning), and header-stamp truth (`Last-Edited` compared with `git log -1 --format=%cs`). The scope gains the `docs/agent/` route pages as inputs, the report header names the prompt version it ran (v5 at the time; PRM-039 moved it to v6), `SCOPE` gains a route-doc re-measure count, and the score table keeps its nine weights so the total stays comparable with earlier runs; rules 29–31 score inside context cost, citation integrity and canonical clarity. The companion readme records the same three defects.',
    trackedFiles: [
      'prompts/preflight/uni/run/agent-optimization-audit.md',
      'prompts/preflight/uni/run/read/agent-optimization-audit-readme.md',
      'prompts/preflight/uni/reports/agent-optimization-audit.md',
      'prompts/preflight/uni/reports/_triage.md',
      'src/domain/promptRegistry.ts',
      'PROMPT_CHANGES.md',
    ],
    invariants: [
      {
        filePath: 'prompts/preflight/uni/run/agent-optimization-audit.md',
        requiredSubstrings: [
          'Transitive first-read cost',
          'Navigation truth',
          'Header-stamp truth',
          'prompt v6',
          'route docs re-measured',
        ],
        rationale:
          'Each pinned line is a defect run 6 missed while scoring the tree 89/100: the route cost, the stale cursor, the false stamp, and the report header that tells a reader which ruler produced the number.',
      },
      {
        filePath: 'prompts/preflight/uni/run/read/agent-optimization-audit-readme.md',
        requiredSubstrings: ['63,982', 'transitive'],
        rationale:
          'The readme is what the next human reads before running the step; if it still describes single-file cost, the prompt has been narrowed back without anyone noticing.',
      },
    ],
    restorePlaybook: [
      'Keep rule 29 reading the obligate set from the carrier itself and the budget from `scripts/verify-agent-config.ts`; restating either number is how v3 and v4 drifted from the gate.',
      'Keep rule 30 re-measuring with `wc -c` at write time. A route page is the one file a new agent trusts before it trusts anything else; a remembered number there is worse than no number.',
      'Keep rule 31 comparing the stamp with `git log -1 --format=%cs`. Bumping a stamp by hand without that comparison is how `AGENTS.md` advertised a date its text no longer had.',
    ],
    decidedOn: '2026-12-02',
    version: '2026-12-02d',
    commitShaOrTag: '64558cba',
    status: 'active',
  },
  {
    id: 'PRM-030',
    promptFile: 'prompts/preflight/uni/run/audit.md',
    title: 'Attribution Audit — Self-Repair Contract, Findings Report And Severity Counts',
    category: 'architecture-audit',
    lifecycle: 'active',
    lastEdited: '2026-12-02',
    intent:
      'The step could repair the notices in place and still finish with a pass-shaped banner while a licence decision, or a stale inventory, went unrecorded; its run record also logged no touched files, so nothing on disk said what it had rewritten.',
    changeSummary:
      'The exit contract is now three-state: `OK` only when the notices match the lockfile and `## Unresolved` says `None.`, `FLAG` for a legal call the step cannot make, and `STEP_BLOCKED` for input it cannot read. A Self-Repair Boundary names what it may rewrite and what it must never touch, missing and stale rows are repaired rather than noted, and every run writes `reports/attribution-audit.md` with `## Verdict`, `## Inventory`, `## Unresolved`, `## Files Changed` and a `SEVERITY:` line, plus one `ATTRIBUTION` triage line. The manifest declares the report, `coverage.reports` owns it, and `release-plan.md` refuses the cut while `## Unresolved` holds an entry.',
    trackedFiles: [
      'prompts/preflight/uni/run/audit.md',
      'prompts/preflight/uni/run/read/audit-readme.md',
      'prompts/preflight/uni/reports/attribution-audit.md',
      'prompts/preflight/uni/scripts/preflight-log.mjs',
      'prompts/preflight/uni/scripts/preflight-final-report.mjs',
      'prompts/preflight/uni/manifest/preflight.manifest.json',
    ],
    invariants: [
      {
        filePath: 'prompts/preflight/uni/run/audit.md',
        requiredSubstrings: [
          '# Per-Release Attribution And Licensing Audit',
          'Self-Repair Boundary',
          'Findings Report (required every run)',
          'Missing or stale rows are repaired, not reported.',
          'Never emit `OK` while `## Unresolved` holds anything',
          'SEVERITY: crit=<n> high=<n> med=<n> low=<n> info=<n>',
          'ATTRIBUTION: PASS|FLAG (unresolved=<n>)',
        ],
        rationale:
          'The whole point of this revision is that a run which cannot self-solve says so: the report requirement, the severity line, the triage line and the no-OK-with-unresolved rule are one contract and none of them may be edited away alone.',
      },
      {
        filePath: 'prompts/preflight/uni/run/read/audit-readme.md',
        requiredSubstrings: ['Flag signal:', 'A `FLAG` is not a pass.'],
        rationale:
          'The readme is what the next human reads before running the step; if it still promises only a pass or a block, the FLAG outcome has been quietly dropped.',
      },
      {
        filePath: 'prompts/preflight/uni/reports/attribution-audit.md',
        requiredSubstrings: ['## Verdict', '## Unresolved', 'SEVERITY: crit=0'],
        rationale:
          'The run record is the file a person opens before tagging; an entry without `## Unresolved` reads as clean, which is the failure this report exists to stop. The severity line is pinned to a zero-critical shape rather than a fixed count: a clean run legitimately drops the high count to zero, and a pin that demanded one `high` failed the report for reporting the truth.',
      },
      {
        filePath: 'prompts/preflight/uni/scripts/preflight-final-report.mjs',
        requiredSubstrings: ['WART_TOTAL crit=', 'WART_GATE: UNKNOWN', 'unknown is not zero'],
        rationale:
          'The aggregation has to keep distinguishing unknown from zero, or an unmeasured step reads as a clean one in the table the owner trusts at tag time.',
      },
    ],
    restorePlaybook: [
      'Restore `prompts/preflight/uni/run/audit.md` with the three-state exit contract, the Self-Repair Boundary, §5 Findings Report and the `SEVERITY:` line; a two-state OK/STEP_BLOCKED version is the regression this entry prevents.',
      'Keep `reports/attribution-audit.md` declared in `preflight.manifest.json` (`report`), listed in `coverage.reports`, and mapped to the `ATTRIBUTION` family in `coverage.triage` — `preflight-lint` fails when a declared report or triage family loses its owner.',
      'Keep the `## Unresolved` precondition in `prompts/preflight/uni/run/release-plan.md`: a `FLAG` from this step is not a pass, and the tag waits until a person clears it.',
    ],
    decidedOn: '2026-12-02',
    version: '2026-12-02e',
    commitShaOrTag: '77178856',
    status: 'active',
  },
  {
    id: 'PRM-031',
    promptFile: 'prompts/preflight/uni/pf-launcher-uni.md',
    title: 'PreFlight — Every Step Writes The Report The Final Report Links',
    category: 'architecture-audit',
    lifecycle: 'active',
    lastEdited: '2026-12-02',
    intent:
      'Twenty-four of thirty steps left no report behind, and the aggregator recovered paths by matching backticked prose in each step instruction, so a step that never wrote a report looked like a step with nothing to read rather than an unmeasured one. The release tag could be cut while those steps were effectively invisible.',
    changeSummary:
      'Every manifest step now declares `report: reports/<step>.md`, and its prompt writes that file on every run — blocked runs included — with `## Verdict`, `## Inventory`, `## Unresolved` (an explicit `None.` when clear), `## Files Changed` and a `SEVERITY:` line reconciling with `preflight-log.mjs --severity`. `preflight-final-report.mjs` reads the path only from the manifest (no prose fallback), lists a completed step whose declared report is absent as `WARTS_REPORT_MISSING`, and exits 2 on it, so a step cannot pass on numbers it never wrote down. `preflight-lint.mjs` refuses a manifest step that declares no report, and `.github/workflows/release.yml` runs `preflight:report -- --gate` before packaging with a logged `allow_warts` override.',
    trackedFiles: [
      'prompts/preflight/uni/manifest/preflight.manifest.json',
      'prompts/preflight/uni/pf-launcher-uni.md',
      'prompts/preflight/uni/scripts/preflight-final-report.mjs',
      'prompts/preflight/uni/scripts/preflight-lint.mjs',
      'prompts/preflight/uni/run/audit.md',
      'prompts/preflight/uni/run/modularity-check.md',
      'prompts/preflight/uni/run/reusability-check.md',
      'prompts/preflight/uni/run/core-hygiene.md',
      'prompts/preflight/uni/run/release-plan.md',
      'prompts/preflight/uni/run/release-check.md',
      '.github/workflows/release.yml',
      'src/domain/__tests__/preflightReportGate.test.ts',
    ],
    invariants: [
      {
        filePath: 'prompts/preflight/uni/scripts/preflight-final-report.mjs',
        requiredSubstrings: [
          'WARTS_REPORT_MISSING=',
          'WART_GATE: UNKNOWN',
          'const reportPathOf = (step) => (typeof step.report === \'string\' ? step.report : null);',
        ],
        rationale:
          'The gate is the only place the release learns a step left no report; a prose fallback or a warn-only line reintroduces exactly the silent pass this entry exists to prevent.',
      },
      {
        filePath: 'prompts/preflight/uni/scripts/preflight-lint.mjs',
        requiredSubstrings: ['declares no report'],
        rationale:
          'A new step can be added with no report at all unless the linter refuses it, and then the final report has nothing to link for it forever.',
      },
      {
        filePath: '.github/workflows/release.yml',
        requiredSubstrings: ['Refuse the release while a PreFlight wart is open'],
        rationale:
          'The gate only matters where the tag is cut; leaving it to a human to run by hand is how a release ships with an unmeasured step.',
      },
      {
        filePath: 'prompts/preflight/uni/pf-launcher-uni.md',
        requiredSubstrings: ['Every step writes the report its manifest `report` names'],
        rationale:
          'The launcher is the contract every runner reads; if it does not say each step owes a report, prompts drift back to writing files only when convenient.',
      },
    ],
    restorePlaybook: [
      'Keep `report` on every manifest step and keep `coverage.reports` owning the ones lint can enforce presence for; a step without a report path cannot be linked or found missing.',
      'Keep `preflight-final-report.mjs` failing closed on `WARTS_REPORT_MISSING` and on missing counts — unknown is not zero is the whole contract.',
      'Keep the `preflight:report -- --gate` step in `.github/workflows/release.yml` before packaging, and keep `allow_warts` the only override, defaulting to false.',
    ],
    decidedOn: '2026-12-02',
    version: '2026-12-02f',
    commitShaOrTag: '60520c49',
    status: 'active',
  },
  {
    id: 'PRM-032',
    promptFile: 'prompts/master_system_prompt.md',
    title: 'Clock Line — Real Central Time Directly Under ALIGNED',
    category: 'system-governance',
    lifecycle: 'active',
    lastEdited: '2026-12-04',
    intent:
      'The opener named the protocol but never said when the reply was written, so a reply carried no clock of its own and the owner inferred recency from the chat. A remembered or guessed time is worse than none: a stale stamp reads as the moment of the answer. The block was then described by a line count that was already wrong — four lines on an ordinary run, five with `EXISTING INCOMPLETE:`, more whenever `STATUS:` wraps — which is why the owner retired the count instead of correcting it.',
    changeSummary:
      'Section 0 adds a required clock line: the line under `ALIGNED` is `NOW: <YYYY-MM-DD HH:MM CST|CDT>`, the real current date and time in Central USA time (`America/Chicago`), read from the environment clock when the reply is written and never estimated, recalled from context or copied from an earlier reply. Read-only alignment replies and import-only fast-boot replies carry it too, so `PLANS:` and `STATUS:` move down a line: `AGENTS.md` sections 0 and 7 and `GEMINI.md` now describe the same opener, and every platform copy (`CLAUDE.md`, Copilot, Cursor, Windsurf, Cline, Roo) carries the line. Amended 2026-12-04: §7 states the block and its order instead of a count, and says outright that the length varies with `EXISTING INCOMPLETE:` and a wrapped `STATUS:` — a hard-coded count was the kind of rule an agent follows wrongly the first time a line wraps.',
    trackedFiles: [
      'prompts/master_system_prompt.md',
      'AGENTS.md',
      'GEMINI.md',
      'CLAUDE.md',
      '.github/copilot-instructions.md',
      '.cursor/rules/project.mdc',
      '.windsurfrules',
      '.clinerules',
      '.roorules',
      '.roo/rules/project.md',
      'docs/agent/AGENT_READING_MAP.md',
      'src/domain/promptRegistry.ts',
      'PROMPT_CHANGES.md',
    ],
    invariants: [
      {
        filePath: 'prompts/master_system_prompt.md',
        requiredSubstrings: [
          'Clock Line (Required Directly After `ALIGNED`)',
          'America/Chicago',
          'never estimated',
        ],
        rationale:
          'Without the line in the canonical prompt no platform emits it, and wording that allows estimating a clock is how an invented time gets printed as if it were now.',
      },
      {
        filePath: 'AGENTS.md',
        requiredSubstrings: ['NOW: <YYYY-MM-DD HH:MM CST|CDT>', 'The opener is an ordered block'],
        rationale:
          'AGENTS.md is the copy Freebuff and Codex load; if it does not place the clock line under ALIGNED, PLANS: lands where the clock belongs.',
      },
      {
        filePath: 'docs/agent/HANDOFF_PROTOCOL.md',
        requiredSubstrings: ['real current Central USA date and time'],
        rationale:
          'The PLANS: status line is emitted right after the clock line, so GEMINI.md has to name which line that is or the status lands under ALIGNED again.',
      },
    ],
    restorePlaybook: [
      'Restore section 0 of `prompts/master_system_prompt.md`: the clock line, the read-only reply that keeps it, and the numbering that puts `PLANS:` third.',
      'Keep `NOW: <YYYY-MM-DD HH:MM CST|CDT>` in every platform copy and in `AGENTS.md` section 7, then re-copy `.roorules` to `.roo/rules/project.md` and re-measure the byte figures in `docs/agent/AGENT_READING_MAP.md` with `wc -c`.',
      'Run `npm run rules:load`, `npm run regen:ledgers`, `npm run verify:prompts` and `npm run verify:agent-config` after any edit here.',
    ],
    decidedOn: '2026-12-03',
    version: '2026-12-03a',
    commitShaOrTag: '6d0b12b1',
    status: 'active',
  },
  {
    id: 'PRM-033',
    promptFile: 'FREEBUFF.md',
    title: 'Freebuff Platform Page — The Runner Rules Move Out Of The Shared Files',
    category: 'system-governance',
    lifecycle: 'active',
    lastEdited: '2026-12-03',
    intent:
      'Every other platform had a rule file of its own and Freebuff had none, so its runner facts were scattered through `AGENTS.md` and the preflight launcher. A session learned the five-minute shell, the sandbox reset and the one-verdict report by being failed by them, and there was no page to point a Freebuff run at.',
    changeSummary:
      '`FREEBUFF.md` is added beside `GEMINI.md`, led by the condensed verification report (`Verified: PASS` or `Verified: FAIL — <the check that failed>`, never a gate list, command line, count or timing) and followed by what is true of this runner only: a five-minute SYNC shell with no background mode, a worktree that drops `node_modules/` and `dist/` on restore, one Cloud browser and no local computer, Sites staging and project secrets, and git through the platform tool without force. The full sweep and handoff procedures stay in `AGENTS.md`, which points at the new file from section 1; `verify:agent-config` lists it as a platform carrier, so it carries every shared invariant and `docs/agent/AGENT_READING_MAP.md` states its measured bytes.',
    trackedFiles: [
      'FREEBUFF.md',
      'AGENTS.md',
      'docs/agent/AGENT_READING_MAP.md',
      'scripts/verify-agent-config.ts',
      'src/domain/promptRegistry.ts',
      'PROMPT_CHANGES.md',
    ],
    invariants: [
      {
        filePath: 'FREEBUFF.md',
        requiredSubstrings: ['Verified: PASS', 'prompts/master_system_prompt.md', 'AGENTS.md'],
        rationale:
          'The page exists for the one-verdict report and for the pointer that binds it to the three documents; without either it reads as an optional extra rather than a rule.',
      },
      {
        filePath: 'AGENTS.md',
        requiredSubstrings: ['Freebuff-Specific Rules', 'FREEBUFF.md'],
        rationale:
          'Freebuff loads `AGENTS.md` and never this filename, so the pointer there is the only thing that makes the page reachable.',
      },
      {
        filePath: 'scripts/verify-agent-config.ts',
        requiredSubstrings: ["path: 'FREEBUFF.md'"],
        rationale:
          'A carrier outside the gate drifts silently; the entry is what keeps every shared invariant applying to the new file.',
      },
    ],
    restorePlaybook: [
      'Recreate `FREEBUFF.md` beside `GEMINI.md`: the one-verdict verification rule first, then the runner sections, then the shared non-negotiables copied from `AGENTS.md`.',
      'Restore the pointer in `AGENTS.md` section 1 and the `FREEBUFF.md` row in `docs/agent/AGENT_READING_MAP.md` section 2, re-measured with `wc -c`.',
      'Run `npm run rules:load`, `npm run regen:ledgers`, `npm run verify:agent-config` and `npm run verify:prompts` after any edit here.',
    ],
    decidedOn: '2026-12-03',
    version: '2026-12-03b',
    commitShaOrTag: 'f926c6ed',
    status: 'active',
  },
  {
    id: 'PRM-034',
    promptFile: 'FREEBUFF.md',
    title: 'The Freebuff Page Pins Its Runner Rules And Points At The Live Path',
    category: 'system-governance',
    lifecycle: 'active',
    lastEdited: '2026-12-03',
    intent:
      'The first Freebuff page carried its runner rules in prose the gate never read: the five-minute cap, the sandbox reset, the single Cloud browser and the secrets route could all be deleted in a tidy-up with every check green. It also called Freebuff Sites the hosting path while the live site is Pages from `release`, and it did not say what a busy `main` costs — a rejected push, a hook-left `MERGE_HEAD`, plan files another chat owns.',
    changeSummary:
      '`FREEBUFF.md` now names GitHub Pages from `release` as the live site and `npm run sites:stage` as an optional publish path only; it names `cloud_git` for push, since a bare `git push` has no credentials, the refused-push recovery (`git commit --no-edit` concludes a hook-left merge, plan files under `docs/plans/` are another chat\'s), and the fact that the five-minute cap is why `npm run verify` runs as its two halves. Its shared verify bullet gained the Chromium caveat for `verify:reflow-browser`. Its unique sections are pinned here so a later edit cannot delete them silently, and the reading map says the page is reached through a pointer rather than auto-loaded.',
    trackedFiles: [
      'FREEBUFF.md',
      'docs/agent/AGENT_READING_MAP.md',
      'src/domain/promptRegistry.ts',
      'PROMPT_CHANGES.md',
    ],
    invariants: [
      {
        filePath: 'FREEBUFF.md',
        requiredSubstrings: [
          'Verified: PASS',
          'background process type is unavailable',
          'never by a name pattern',
          'Cloud browser panel is the only browser',
          'Settings → Project settings → Secrets',
          'cloud_git',
          'never the shipping route',
        ],
        rationale:
          'These are the runner-only rules: the one-verdict report, the five-minute shell, the sandbox reset, the single browser, the secrets route, the real git tool, the live path and the landing window. Without them the page is a shorter copy of `AGENTS.md` that costs 10 KB to read.',
      },
      {
        filePath: 'FREEBUFF.md',
        requiredSubstrings: ['prompts/master_system_prompt.md', 'AGENTS.md', 'npm run rules:load'],
        rationale:
          'The page is reached only through `AGENTS.md` §1, so it has to send the session back to the three binding documents and the command that loads them.',
      },
    ],
    restorePlaybook: [
      'Restore the eight pinned runner lines in `FREEBUFF.md` first, then the shared non-negotiables, copied from `AGENTS.md` rather than paraphrased.',
      'Keep the row in `docs/agent/AGENT_READING_MAP.md` §2 stating the page\'s measured bytes and that it is reached through a pointer, not auto-loaded.',
      'Run `npm run rules:load`, `npm run regen:ledgers`, `npm run verify:agent-config` and `npm run verify:prompts` after any edit here.',
    ],
    decidedOn: '2026-12-03',
    version: '2026-12-03c',
    commitShaOrTag: '3e1f8f6d',
    status: 'active',
  },
  {
    id: 'PRM-035',
    promptFile: 'prompts/master_system_prompt.md',
    title: 'The Master Prompt Points Its Logging Rules At The Decision Ledger',
    category: 'system-governance',
    lifecycle: 'active',
    lastEdited: '2026-12-04',
    intent:
      '§1 still told every model to log work in `src/domain/improvements/` and gave the boot lock a registry path that no longer owns it. The improvement ledger retired into `docs/decisions/decisions.json`, so the binding prompt was naming a folder that no longer exists and a gate (`verify:improvements`) that is now an alias.',
    changeSummary:
      'The Boot-Entry Lock bullet now names `src/domain/bootEntryLocks.ts`, and the two logging bullets became one Decision Ledger rule plus one Triage rule: record a settled cross-cutting choice as a `soft`, `rule` or `gated` row in `docs/decisions/decisions.json` gated by `npm run verify:decisions`, ask the owner when it is unclear, never log routine steps or fixes, and keep every deliberate `/prompts/` revision in `src/domain/promptRegistry.ts` so `PROMPT_CHANGES.md` stays the prompt ledger. Owner-authorized edit: §1 lines 40, 44 and 46 only.',
    trackedFiles: [
      'prompts/master_system_prompt.md',
      'src/domain/promptRegistry.ts',
      'PROMPT_CHANGES.md',
      'docs/decisions/decisions.json',
    ],
    invariants: [
      {
        filePath: 'prompts/master_system_prompt.md',
        requiredSubstrings: [
          'src/domain/bootEntryLocks.ts',
          'docs/decisions/decisions.json',
          'npm run verify:decisions',
          'src/domain/promptRegistry.ts',
          'PROMPT_CHANGES.md',
        ],
        rationale:
          'These five strings are the whole point of the revision: the boot lock path, the ledger that replaced the improvement log, the gate that reads it, and the prompt ledger that still logs prompt edits.',
      },
    ],
    restorePlaybook: [
      'Restore the two §1 logging bullets from this entry: the Decision Ledger rule and the Triage rule, plus the `src/domain/bootEntryLocks.ts` path in the Boot-Entry Lock bullet — and change nothing else in that protected file.',
      'Run `npm run regen:ledgers`, `npm run verify:prompts` and `npm run verify:decisions` after any edit here.',
    ],
    decidedOn: '2026-12-04',
    version: '2026-12-04a',
    commitShaOrTag: 'working-tree',
    status: 'active',
  },
  {
    id: 'PRM-036',
    promptFile: 'prompts/start_new_backlog_prompt.md',
    title: 'The Start-Backlog Prompt Logs Decisions Instead Of Improvement Entries',
    category: 'system-governance',
    lifecycle: 'active',
    lastEdited: '2026-12-04',
    intent:
      'The prompt told the owner to log a significant change as an entry under `src/domain/improvements/` and then run `regen:ledgers` and `verify:improvements`, all of which the decisions-ledger retirement removed.',
    changeSummary:
      'That instruction now records a settled cross-cutting choice as a `soft`, `rule` or `gated` row in `docs/decisions/decisions.json` and runs `npm run verify:decisions`, and says the prompt ledger `PROMPT_CHANGES.md` is generated from `src/domain/promptRegistry.ts`. Nothing else in the prompt changed.',
    trackedFiles: ['prompts/start_new_backlog_prompt.md', 'docs/decisions/decisions.json', 'PROMPT_CHANGES.md'],
    invariants: [
      {
        filePath: 'prompts/start_new_backlog_prompt.md',
        requiredSubstrings: ['docs/decisions/decisions.json', 'npm run verify:decisions', 'src/domain/promptRegistry.ts'],
        rationale:
          'The logging line is the only part of this prompt the retirement touched, so those three strings are what keeps it from reverting to the deleted registry.',
      },
    ],
    restorePlaybook: [
      'Restore the one logging line from this entry; leave the rest of the prompt alone.',
      'Run `npm run regen:ledgers` and `npm run verify:prompts` after any edit.',
    ],
    decidedOn: '2026-12-04',
    version: '2026-12-04a',
    commitShaOrTag: 'working-tree',
    status: 'active',
  },
  {
    id: 'PRM-037',
    promptFile: 'prompts/resume_backlog_plan_prompt.md',
    title: 'The Resume-Backlog Prompt Logs Decisions Instead Of Improvement Entries',
    category: 'system-governance',
    lifecycle: 'active',
    lastEdited: '2026-12-04',
    intent:
      'The resume prompt carried the same dead instruction to write an improvement entry and run `regen:ledgers` plus `verify:improvements`, which the decisions-ledger retirement replaced.',
    changeSummary:
      'That instruction now records a settled cross-cutting choice as a `soft`, `rule` or `gated` row in `docs/decisions/decisions.json` and runs `npm run verify:decisions`, and names `src/domain/promptRegistry.ts` as the source of the generated `PROMPT_CHANGES.md`. Nothing else in the prompt changed.',
    trackedFiles: ['prompts/resume_backlog_plan_prompt.md', 'docs/decisions/decisions.json', 'PROMPT_CHANGES.md'],
    invariants: [
      {
        filePath: 'prompts/resume_backlog_plan_prompt.md',
        requiredSubstrings: ['docs/decisions/decisions.json', 'npm run verify:decisions', 'src/domain/promptRegistry.ts'],
        rationale:
          'Same single logging line as PRM-036: those three strings are the whole revision, and a revert would send the next run back to the deleted registry.',
      },
    ],
    restorePlaybook: [
      'Restore the one logging line from this entry; leave the rest of the prompt alone.',
      'Run `npm run regen:ledgers` and `npm run verify:prompts` after any edit.',
    ],
    decidedOn: '2026-12-04',
    version: '2026-12-04a',
    commitShaOrTag: 'working-tree',
    status: 'active',
  },
  {
    id: 'PRM-038',
    promptFile: 'prompts/fix_error_log_prompt.md',
    title: 'The Fix-Error-Log Prompt Records A Decision Instead Of An Improvement Entry',
    category: 'system-governance',
    lifecycle: 'active',
    lastEdited: '2026-12-04',
    intent:
      'The prompt told the run to log any significant fix in `src/domain/improvementRegistry.ts` and `IMPROVEMENTS.md` and then run `npm run verify:improvements`, all of which the decisions-ledger retirement removed.',
    changeSummary:
      'That instruction now records a settled cross-cutting choice as a `soft`, `rule` or `gated` row in `docs/decisions/decisions.json` and runs `npm run verify:decisions`, and says routine fixes are not logged. Nothing else in the prompt changed.',
    trackedFiles: ['prompts/fix_error_log_prompt.md', 'docs/decisions/decisions.json'],
    invariants: [
      {
        filePath: 'prompts/fix_error_log_prompt.md',
        requiredSubstrings: ['docs/decisions/decisions.json', 'npm run verify:decisions'],
        rationale:
          'One logging sentence is the whole revision, so those two strings are what keeps the prompt from sending a run back to the deleted registry.',
      },
    ],
    restorePlaybook: [
      'Restore the one logging sentence from this entry; leave the rest of the prompt alone.',
      'Run `npm run regen:ledgers` and `npm run verify:prompts` after any edit.',
    ],
    decidedOn: '2026-12-04',
    version: '2026-12-04a',
    commitShaOrTag: 'working-tree',
    status: 'active',
  },
  {
    id: 'PRM-039',
    promptFile: 'prompts/preflight/uni/run/agent-optimization-audit.md',
    title: 'Agent Optimization Audit — Measured Loading Parity And Generated-Carrier Parity',
    category: 'architecture-audit',
    lifecycle: 'active',
    lastEdited: '2026-12-04',
    intent:
      'One day after run 6 scored the tree 89/100, the repository restructured the very surface that run audited: nine of the ten carriers became renders of `CORE_DIGEST.md` plus one page per platform, the budget dropped from 40 KiB to a decimal 24,000 B, the improvement registry the prompt cited was retired, and the platform behaviour v5 could only infer had been measured in two runs. A v5 audit would have scored a tree that no longer exists and cited a ledger that no longer resolves.',
    changeSummary:
      'Adds rules 32 (measured loading parity: the 24,000-byte decimal per-file cap, the whole-line cut that erases an over-long line, the aggregate demotion between 54,925 B and 69,599 B, no `@` expansion, a per-turn rebuild on Antigravity and a once-per-session read on AI Studio, sourced from `docs/agent/PLATFORM_RULES_FINDINGS.md`) and 33 (generated-carrier parity: every carrier but `AGENTS.md` and the master prompt matches its render, and a protocol that lives only in `AGENTS.md` never reaches the platforms the digest feeds). Rule 6 now reads the gate\'s `24_000` and uses 54,925 B as the platform-pair ceiling instead of remembering 40 KiB. The scope gains the generator sources, `FREEBUFF.md`, `.roo/rules/project.md`, `.cursor/rules/project.mdc` and `docs/decisions/decisions.json`, and drops `IMPROVEMENTS.md`. §1 permits `npm run regen:agent-config -- --check` as a third read-only command, the matrix is stated as ten carriers plus the digest, and the report header names prompt v6.',
    trackedFiles: [
      'prompts/preflight/uni/run/agent-optimization-audit.md',
      'prompts/preflight/uni/run/read/agent-optimization-audit-readme.md',
      'docs/agent/CORE_DIGEST.md',
      'src/domain/promptRegistry.ts',
      'PROMPT_CHANGES.md',
    ],
    invariants: [
      {
        filePath: 'prompts/preflight/uni/run/agent-optimization-audit.md',
        requiredSubstrings: [
          'Measured loading parity',
          'Generated-carrier parity',
          'regen:agent-config -- --check',
          'prompt v6',
        ],
        rationale:
          'Each pins a fact the restructure created and v5 would have got wrong: the measured cap shape, the render that silently reverts a hand-edit, the check that proves it, and the header that tells a reader which ruler produced the score.',
      },
      {
        filePath: 'prompts/preflight/uni/run/read/agent-optimization-audit-readme.md',
        requiredSubstrings: ['v6 additions', 'measured loading parity'],
        rationale:
          'The readme is read before the prompt; if it still lists eight root files and 40 KB, the administration of this step has drifted from the tree it audits.',
      },
    ],
    restorePlaybook: [
      'Restore rules 32–33 and the readme\'s v6 bullet from this entry; both were written against measured behaviour, not vendor documentation.',
      'Keep `npm run regen:agent-config -- --check` in §1. A parity rule with no way to run the render is an opinion about generation.',
      'Keep the digest clause `Leave a blank line before`; it is the only place the spacing rule reaches the nine generated carriers.',
    ],
    decidedOn: '2026-12-04',
    version: '2026-12-04b',
    commitShaOrTag: 'working-tree',
    status: 'active',
  },
];

/**
 * Evaluates all `PROMPT_CHANGES_REGISTRY` invariants against an in-memory map of file contents.
 */
export function evaluatePromptInvariants(
  filesByPath: Record<string, string | undefined>,
  entries: readonly PromptChangeEntry[] = PROMPT_CHANGES_REGISTRY
): PromptDriftReport {
  const normalizedMap = new Map<string, string>();
  for (const [k, v] of Object.entries(filesByPath)) {
    if (typeof v === 'string') {
      normalizedMap.set(k.replace(/^\/+/, ''), v);
    }
  }

  const violations: PromptDriftViolation[] = [];
  const checkedFiles = new Set<string>();
  let passedCount = 0;

  for (const entry of entries) {
    let entryPassed = true;

    for (const inv of entry.invariants) {
      const cleanPath = inv.filePath.replace(/^\/+/, '');
      checkedFiles.add(cleanPath);
      const content = normalizedMap.get(cleanPath);

      if (content === undefined) {
        entryPassed = false;
        violations.push({
          entryId: entry.id,
          title: entry.title,
          filePath: cleanPath,
          issue: `Missing prompt file "${cleanPath}" (${inv.rationale})`,
          restorePlaybook: entry.restorePlaybook,
        });
        continue;
      }

      for (const req of inv.requiredSubstrings) {
        if (!content.includes(req)) {
          entryPassed = false;
          violations.push({
            entryId: entry.id,
            title: entry.title,
            filePath: cleanPath,
            issue: `Missing expected directive "${req}" in ${cleanPath} — ${inv.rationale}`,
            restorePlaybook: entry.restorePlaybook,
          });
        }
      }

      for (const forbidden of inv.forbiddenSubstrings ?? []) {
        if (content.includes(forbidden)) {
          entryPassed = false;
          violations.push({
            entryId: entry.id,
            title: entry.title,
            filePath: cleanPath,
            issue: `Detected regression "${forbidden}" in ${cleanPath} — ${inv.rationale}`,
            restorePlaybook: entry.restorePlaybook,
          });
        }
      }
    }

    if (entryPassed) {
      passedCount += 1;
    }
  }

  return {
    checkedAtIso: nowIsoUtc(),
    totalEntries: entries.length,
    totalFilesChecked: checkedFiles.size,
    passedCount,
    violations,
    ok: violations.length === 0,
  };
}

/**
 * Generates the Markdown prompt changelog & recovery manual (`PROMPT_CHANGES.md`).
 *
 * Starts with the append-only ledger contract (`formatLedgerHeader`) so regenerating the manual
 * cannot drop it, and renders entries that opt into the ledger fields in the documented
 * Prompt/Why/Changed/Rejected/Supersedes/Status shape. Legacy entries keep their block untouched.
 */
export function formatPromptChangelogMarkdown(
  entries: readonly PromptChangeEntry[] = PROMPT_CHANGES_REGISTRY
): string {
  const activeCount = entries.filter((e) => e.lifecycle === 'active').length;
  const archivedCount = entries.filter((e) => e.lifecycle === 'archived').length;

  const lines: string[] = [
    ...formatLedgerHeader('prompt-changes'),
    '',
    '# Prompt Changes & Recovery Log',
    '',
    'This document is synchronized with `src/domain/promptRegistry.ts` and verified automatically',
    'by `npm run verify:prompts`. Whenever a prompt in `/prompts/` is added, refined, archived, or',
    'accidentally overwritten, run the verifier to pinpoint any lost directives or protection flags',
    'and follow the restoration playbook below.',
    '',
    `- **Active Prompt Trackers:** ${activeCount}`,
    `- **Archived Snapshot Trackers:** ${archivedCount}`,
    '',
    '## Quick Verification Commands',
    '',
    '```bash',
    '# Check all /prompts/* invariants and protection flags on disk',
    'npm run verify:prompts',
    '',
    '# Run full project verification suite (includes prompt registry tests)',
    'npm run verify',
    '```',
    '',
    '---',
    '',
    `## Logged Prompt Revisions (${entries.length})`,
    '',
  ];

  for (const entry of entries) {
    if (entry.decidedOn && entry.version && entry.commitShaOrTag) {
      const promptName = entry.promptFile.replace(/^.*\//, '').replace(/\.md$/, '');
      const status = entry.status ?? 'active';
      lines.push(`## ${promptName} ${entry.version} — ${entry.title}`);
      lines.push(`Prompt:     ${entry.promptFile} @ ${entry.commitShaOrTag}`);
      lines.push(`Why:        ${clipLedgerProse(entry.intent, LEDGER_PROSE_LIMITS.why)}`);
      lines.push(`Changed:    ${clipLedgerProse(entry.changeSummary, LEDGER_PROSE_LIMITS.summary)}`);
      if (entry.rejected) {
        lines.push(`Rejected:   ${entry.rejected}`);
      }
      if (entry.supersedes) {
        lines.push(`Supersedes: ${entry.supersedes}`);
      }
      lines.push(
        `Status:     ${
          status === 'superseded' && entry.supersededBy
            ? `superseded by ${entry.supersededBy}`
            : status
        }`
      );
      lines.push('');
      lines.push('**Protected Invariants:**');
      for (const inv of entry.invariants) {
        const reqList = inv.requiredSubstrings.map((s) => `\`${s}\``).join(', ');
        lines.push(
          `- \`${inv.filePath}\` must contain ${reqList} — *${clipLedgerProse(
            inv.rationale,
            LEDGER_PROSE_LIMITS.rationale
          )}*`
        );
        if (inv.forbiddenSubstrings && inv.forbiddenSubstrings.length > 0) {
          const forbList = inv.forbiddenSubstrings.map((s) => `\`${s}\``).join(', ');
          lines.push(`  - Forbidden regression: ${forbList}`);
        }
      }
      lines.push('');
      lines.push('**Recovery Playbook if Broken or Overwritten:**');
      entry.restorePlaybook.forEach((step, idx) => {
        lines.push(`${idx + 1}. ${step}`);
      });
      lines.push('');
      continue;
    }

    const catLabel = PROMPT_CATEGORY_LABELS[entry.category] ?? entry.category;
    lines.push(`### ${entry.id}: ${entry.title}`);
    lines.push('');
    lines.push(`- **Prompt File:** \`${entry.promptFile}\``);
    lines.push(`- **Lifecycle:** \`${entry.lifecycle}\``);
    lines.push(`- **Category:** ${catLabel} (\`${entry.category}\`)`);
    lines.push(`- **Last Edited:** ${entry.lastEdited}`);
    lines.push(`- **Intent:** ${clipLedgerProse(entry.intent, LEDGER_PROSE_LIMITS.why)}`);
    lines.push(
      `- **Change Summary:** ${clipLedgerProse(entry.changeSummary, LEDGER_PROSE_LIMITS.summary)}`
    );
    lines.push(`- **Tracked Files:** ${entry.trackedFiles.map((f) => `\`${f}\``).join(', ')}`);
    lines.push('');
    lines.push('**Protected Invariants:**');
    for (const inv of entry.invariants) {
      const reqList = inv.requiredSubstrings.map((s) => `\`${s}\``).join(', ');
      lines.push(`- \`${inv.filePath}\` must contain ${reqList} — *${inv.rationale}*`);
      if (inv.forbiddenSubstrings && inv.forbiddenSubstrings.length > 0) {
        const forbList = inv.forbiddenSubstrings.map((s) => `\`${s}\``).join(', ');
        lines.push(`  - Forbidden regression: ${forbList}`);
      }
    }
    lines.push('');
    lines.push('**Recovery Playbook if Broken or Overwritten:**');
    entry.restorePlaybook.forEach((step, idx) => {
      lines.push(`${idx + 1}. ${step}`);
    });
    lines.push('');
  }

  return lines.join('\n');
}

/**
 * Serializes the prompt change registry into a structured JSON recovery bundle.
 */
export function buildPromptRecoveryJson(
  entries: readonly PromptChangeEntry[] = PROMPT_CHANGES_REGISTRY
): string {
  return JSON.stringify(
    {
      format: 'pedigree-prompt-changelog',
      version: 1,
      exportedAtIsoUtc: nowIsoUtc(),
      verifyCommand: 'npm run verify:prompts',
      totalEntries: entries.length,
      entries,
    },
    null,
    2
  );
}
