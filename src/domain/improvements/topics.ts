/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The ten threads the improvement log is read by. A category says what part of
 * the app a fix touched; a topic says which story it belongs to, so an agent can find the entry that
 * is still open and extend it rather than numbering another slice of the same work.
 * PART 2 — FOR AI / DEVELOPERS: Pure data and string assembly, no `fs`, no clock, no DOM.
 * `resolveImprovementTopic` (in `granularity.ts`) classifies an entry — explicit `topic`, then its
 * working files, then its category — and the ledger's topic index is rendered from this catalogue.
 */

import type { ImprovementCategory, ImprovementTopicId } from './types';

export interface ImprovementTopic {
  id: ImprovementTopicId;
  label: string;
  /** What belongs here, phrased so an agent can match a change against it. */
  scope: string;
}

/**
 * Ordered most specific first: `resolveImprovementTopic` breaks a tie by the earliest topic, and
 * this order is also the order the ledger index lists them in.
 */
export const IMPROVEMENT_TOPICS: readonly ImprovementTopic[] = [
  {
    id: 'gate-chain',
    label: 'Gate chain & CI',
    scope:
      'verification gates, sweep parity, workflow steps, and anything that makes a red tree unlandable',
  },
  {
    id: 'ledger-registry',
    label: 'Ledgers & registry',
    scope:
      'the generated ledgers and their renders, the entry shape, ids, claims and the recovery bundle',
  },
  {
    id: 'plan-protocol',
    label: 'Plans & handoff protocol',
    scope: 'plan claims, docs/plans, handoff state, sync checks and the status lines',
  },
  {
    id: 'release-android',
    label: 'Release & Android bundle',
    scope: 'version alignment, the APK build, the upgrade gate and release metadata',
  },
  {
    id: 'build-bundle',
    label: 'Build & bundle',
    scope: 'the Vite build, chunk graph, bundle budgets, precache and emitted PWA output',
  },
  {
    id: 'storage-safety',
    label: 'Storage & safety',
    scope: 'sql.js/IndexedDB adapters, schema migrations, backups, quota and restore paths',
  },
  {
    id: 'sync-diagnostics',
    label: 'Sync & diagnostics',
    scope: 'LAN/P2P sync, the diagnostics panels, log export and support bundles',
  },
  {
    id: 'data-import-export',
    label: 'Import & export',
    scope: 'CSV/JSON importers and exporters, registrations and round-trip fidelity',
  },
  {
    id: 'species-domain',
    label: 'Species & herd domain',
    scope: 'multi-species configuration, genetics, pedigree models and the screens that edit them',
  },
  {
    id: 'app-shell-ux',
    label: 'App shell & UX',
    scope: 'screens, navigation, home and alerts surfaces, and mobile PWA behaviour',
  },
];

export const IMPROVEMENT_TOPIC_LABELS: Record<ImprovementTopicId, string> = Object.fromEntries(
  IMPROVEMENT_TOPICS.map((topic) => [topic.id, topic.label])
) as Record<ImprovementTopicId, string>;

/** The topic an entry falls back to when neither its `topic` nor its working files say otherwise. */
export const DEFAULT_IMPROVEMENT_TOPIC: Record<ImprovementCategory, ImprovementTopicId> = {
  'backup-safety': 'storage-safety',
  'alerts-home': 'app-shell-ux',
  'species-ux': 'species-domain',
  'stability-pwa': 'app-shell-ux',
  'ci-tooling': 'gate-chain',
  'diagnostics-sync': 'sync-diagnostics',
  'workflow-polish': 'app-shell-ux',
};

export function improvementTopicLabel(id: ImprovementTopicId): string {
  return IMPROVEMENT_TOPIC_LABELS[id];
}

/**
 * The ledger's topic index: one line per topic, so a reader (and an agent) can see the threads
 * before scanning 400 entries for the one that is still open.
 */
export function formatImprovementTopicIndex(): string[] {
  return IMPROVEMENT_TOPICS.map((topic) => `- **${topic.label}** (\`${topic.id}\`) — ${topic.scope}.`);
}
