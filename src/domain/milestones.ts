/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The list of release milestones, and what each one has to deliver.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Application Release Milestones & Target Deliverables
 * (`src/domain/milestones.ts`).
 *
 * Single canonical code location declaring release milestones and future
 * roadmap deliverables for The Free Pedigree Project.
 *
 * CROSS-PLATFORM MIGRATION GUARDRAIL:
 * 100% pure TypeScript with zero browser DOM (`window`, `document`) or Node imports.
 */

interface MilestoneItem {
  id: string;
  title: string;
  description: string;
  targetRelease: string;
  status: 'planned' | 'in_progress' | 'completed';
  details?: string[];
}

interface ReleaseMilestone {
  version: string;
  label: string;
  summary: string;
  status: 'planned' | 'in_progress' | 'released';
  items: MilestoneItem[];
}

/**
 * Milestones established for Alpha 3 (V3).
 */
export const ALPHA_3_MILESTONES: ReleaseMilestone = {
  version: '0.1.0-alpha.3',
  label: 'Alpha 3',
  summary:
    'Architectural modularity, resolving outdated file dependencies and toolchains, and the automated-tested module surfaces that still need human-level testing. QR device-to-device exchange moved to `0.1.0-alpha.4` (V4). Tracks subsequent improvements starting from IMP-065.',
  status: 'in_progress',
  items: [
    {
      id: 'automated-tested-modules',
      title: 'Automated-tested module surfaces (human testing pending)',
      description:
        'The 47 modules the Admin module chart marks `tested` are on the Alpha 3 list because a suite in this repo drives each one. Automated coverage is not human sign-off: every one of them still has to be exercised by a person on real data before this release counts it as verified.',
      targetRelease: '0.1.0-alpha.3',
      status: 'in_progress',
      details: [
        'Framework modules (22): admin, prompts, suggestions, hider-helper, hide-module, workflows, csv-importer, csv-exporter, backup-vault, ics-calendar, ocr-parser, p2p-sync, cloud-sync, herdboss, pedigree-print, pedigree-cards, cage-cards, binder-export, report-dto, importExport, development, documentation — each names its driving suite in `src/app/adminModuleReference.ts`.',
        'Content modules (25): dashboard, herd, bench, breeding, growth, pedigree, feed, economics, crm, reports, memo, journal, judge, genetics, tasks, shows, e-legs, calendar, healthReference, binder, qr-codes, youth-4h-books, youth-ffa-books, wool, cages — same rule, same table.',
        '`p2p-sync` here means the LAN sync protocol suite, not the unbuilt QR exchange; that feature is the `qr-device-to-device-sync` item below, now targeted at `0.1.0-alpha.4`.',
        'No module on this list has passed human-level testing yet: the automated suites are the only evidence so far.',
        'Owner decision 2026-12-01: human-level testing is waived for this pin and carried to `0.1.0-alpha.4` — `src/domain/humanAttentionRegister.ts` keeps every owner row and marks it waived, so this release counts the modules as automated-tested only, and the dispatch prints the owner-check queue and continues (`allow_unacked` is retained only for older dispatch links).',
      ],
    },
    {
      id: 'modularity',
      title: 'Modularity',
      description:
        'Architectural decoupling and modular restructuring of domain logic, UI screens, and storage engines to optimize memory footprint, reduce eager heap consumption, and enable lazy-loaded feature boundaries.',
      targetRelease: '0.1.0-alpha.3',
      status: 'completed',
      details: [
        'Strict boundary separation between core domain computations and UI components',
        'Fine-grained code-splitting and dynamic route/feature imports',
        'Isolated testability for domain calculations and storage adapters',
      ],
    },
    {
      id: 'resolve-outdated-dependencies',
      title: 'Resolving outdated files dependencies Etc',
      description:
        'Comprehensive audit and resolution of outdated files, legacy imports, deprecated package dependencies, and build toolchain hygiene across PWA and Android wrappers.',
      targetRelease: '0.1.0-alpha.3',
      status: 'completed',
      details: [
        'Resolve legacy peer dependency conflicts and upgrade tooling',
        'Deprecate and prune unused legacy import templates and static files',
        'Harden lockfile reproducibility and CI verification passes',
      ],
    },
    {
      id: 'qr-device-to-device-sync',
      title: 'QR code device to device read and receive of pedigrees',
      description:
        'Direct offline peer-to-peer scanning and receiving of pedigree data via animated or chunked QR codes between mobile and desktop devices without requiring an external internet connection or cloud server. Planned for V4: not built in Alpha 3, which only prints QR deep links on certificates and cage cards.',
      targetRelease: '0.1.0-alpha.4',
      status: 'planned',
      details: [
        'High-density and multi-frame QR payload encoding for multi-generation pedigrees',
        'Camera viewfinder reader with validation and conflict resolution',
        'Direct import into local SQLite/OPFS workspace store on scan completion',
      ],
    },
  ],
};

/**
 * Candidates shelved for Alpha 4 (V4). Not a commitment: this release does not exist yet.
 */
export const ALPHA_4_MILESTONES: ReleaseMilestone = {
  version: '0.1.0-alpha.4',
  label: 'Alpha 4',
  summary:
    'Shelved from the V3 triage on 2026-11-30: the QR exchange carried over from Alpha 3 (one item, kept in the Alpha 3 record with an Alpha 4 target), structural chunk debt, the standalone engine extraction, two follow-ups from the registry review (claim safety and a handoff landing check), and the two checkpoints left over when the claim-protocol plan was retired (claim relationships and instruction invariants).',
  status: 'planned',
  items: [
    {
      id: 'structural-chunk-debt',
      title: 'Structural chunk debt',
      description:
        'Drive the allowlisted circular chunk edges and the dead store-facade layer to zero without changing runtime behaviour or the frozen store contract.',
      targetRelease: '0.1.0-alpha.4',
      status: 'completed',
      details: [
        'Delivered as IMP-427 (cycle ratchet 18 -> 0, `scripts/chunk-cycle-allowlist.json` emptied at the imports that made the cycles), IMP-429 (the species hub takes the store facades) and IMP-430 (the import/export hub builder); the handoff plan finished and its file was deleted.',
      ],
    },
    {
      id: 'standalone-engine-extraction',
      title: 'Standalone engine extraction',
      description:
        'Publish `src/engine`, `src/features` and `src/utils` as a standalone package once the tree is modular enough that it needs no rewrite after the split.',
      targetRelease: '0.1.0-alpha.4 or later',
      status: 'planned',
      details: ['V4 or higher: worked in `AskKim/staging/plans/handoff-v4-engine-extraction.yaml`'],
    },
    {
      id: 'claim-safety',
      title: 'Registry claim safety',
      description:
        'Prune a claim only when an entry carries its token — the current number-based rule can delete a live reservation that sits below the newest id — and make `improvements:id claim` fetch the tip and renumber when the number is already claimed there, so two chats cannot both be handed the same id.',
      targetRelease: '0.1.0-alpha.4',
      status: 'planned',
      details: [
        'Scripts: `scripts/improvement-id.ts` and `scripts/registry-entries.ts`; ids stay merge anchors and no landed entry is renumbered.',
        'Next cycle, not Alpha 3: the release is one row from its tag and this changes tooling only.',
      ],
    },
    {
      id: 'handoff-landing-check',
      title: 'Handoff landing check',
      description:
        'A `npm run verify:landed -- <sha>…` that proves each commit is on the fetched `origin/main` (or `origin/release` with `--branch release`) and, folded into it, a `npm run handoff:land` command that fails on conflict markers, stale rendered files, a HEAD that the fetched `origin/main` does not contain, and a claim with no entry — so the landing step of a handoff is checked by a command instead of by memory.',
      targetRelease: '0.1.0-alpha.4',
      status: 'planned',
      details: [
        '`verify:landed` prints the one push or merge line to run on failure, and the `AGENTS.md` §8 "Check the landing instead of assuming it" bullet points at the command instead of describing the judgement in prose, so every platform gets the same answer. Prove both directions: the current `HEAD` passes, and a scratch commit on a throwaway local branch fails with the printed fix.',
        'A local pre-push hook cannot cover pushes made through the GitHub API, so this is a command the agent runs before pushing, named in the closing line of the handoff protocol.',
        'Next cycle, not Alpha 3: the release is one row from its tag and this adds a gate, not release copy.',
      ],
    },
    {
      id: 'claim-relationships',
      title: 'Claim relationships and instruction invariants',
      description:
        'Close what the parent rule leaves open: a grandchild can point at a released parent, two plans can run the same job under different names with no link between them, and the close-out rule four platforms must follow lives only in prose.',
      targetRelease: '0.1.0-alpha.4',
      status: 'planned',
      details: [
        '`touch` and `release --with-children` walk the whole parent chain, and `childClaimProblem` checks the root, so no grandchild is orphaned pointing at a released parent — or the domain rule states max depth 1 and the gate enforces it; pick one and say which in the rule\u2019s comment.',
        'A claim whose goal or topic stem duplicates an open plan fails until the new file is claimed with `--parent` or acknowledged with `--duplicate-of`, so the same job cannot run under two names with no link.',
        'The close-out sentences in `AGENTS.md` §7–§8 and the landing/claim rules in `GEMINI.md` get `requiredSubstrings` invariants in the shape the prompt registry already uses, so the four-platform rule cannot drift silently again.',
        'Move `prompts/master_system_prompt_old_v4.md` under `prompts/archive/` with a do-not-load header, and reject `Complete: [Task Name]` anywhere under `prompts/` except that archived path.',
        'Carried over from the retired `handoff-claim-protocol` plan with its two pre-tag siblings already landed as IMP-346; files are `src/domain/planClaims.ts`, `scripts/verify-plans.ts`, `AGENTS.md`, `GEMINI.md` and `prompts/`.',
      ],
    },
  ],
};

/**
 * Possibilities shelved for Alpha 5 (V5). Deliberately unproven and uncommitted.
 */
export const ALPHA_5_MILESTONES: ReleaseMilestone = {
  version: '0.1.0-alpha.5',
  label: 'Alpha 5',
  summary:
    'Possibilities only, not a promise: Android splash polish and an optional native app lock. This user base is privacy-sensitive, so a biometric prompt may be rejected when it is offered.',
  status: 'planned',
  items: [
    {
      id: 'android-splash-polish',
      title: 'Android splash-screen polish',
      description: 'Modern splash theme over the existing launcher icon, returning to the normal wrapper theme.',
      targetRelease: '0.1.0-alpha.5',
      status: 'planned',
      details: ['Possibility only; needs a device run before it can be called done'],
    },
    {
      id: 'biometric-app-lock',
      title: 'Optional biometric app lock',
      description:
        'Off-by-default native lock in front of the WebView, with a device-credential fallback and normal entry when the prompt is unavailable or cancelled.',
      targetRelease: '0.1.0-alpha.5',
      status: 'planned',
      details: ['Possibility only; privacy-sensitive users may prefer no lock at all'],
    },
  ],
};

/**
 * Registry of all historical and upcoming application milestones.
 */
export const APP_MILESTONES: Record<string, ReleaseMilestone> = {
  'alpha-2': {
    version: '0.1.0-alpha.2',
    label: 'Alpha 2',
    summary:
      'Client CRM & waitlist, IAGARB wool/fiber tracking, founder loss/heritability analytics, Scheduler Gantt, LAN P2P sync, atomic SQLite migrations, mobile memory hardening & Android WebView packaging. Encompasses all 64 foundational improvements (IMP-001 through IMP-064).',
    status: 'released',
    items: [],
  },
  'alpha-3': ALPHA_3_MILESTONES,
  'alpha-4': ALPHA_4_MILESTONES,
  'alpha-5': ALPHA_5_MILESTONES,
};

/**
 * Returns the active or upcoming milestones for a given release version.
 */
export function getMilestonesForRelease(releaseKey: string): ReleaseMilestone | null {
  return APP_MILESTONES[releaseKey] ?? null;
}
