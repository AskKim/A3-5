/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Client CRM screen is a composition shell now. Its header, KPI and reminder
 * board, its tab bar, its three tab panels and its five dialogs live in `src/components/client-crm/`,
 * and the 2,669-line screen is 853 lines that own the state, locks, handlers and refs and mount them.
 * PART 2 — FOR AI / DEVELOPERS: IMP-601, the `ClientCrmScreen` slice of
 * `handoff-component-decomposition`. Every moved block is byte-verbatim; the equivalence harness
 * dumps 13 states from a worktree pinned at the pre-split tip and from this tree and compares them.
 * Allocated from `claims/IMP-601.json` (claimToken below). Registered through the generated
 * `./index.ts`; do not move this entry into a `registry-0N.ts` part file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_601: ImprovementEntry = {
  id: 'IMP-601',
  claimToken: '62a16b75-986a-480c-b16b-fe537de764a0',
  title: 'The Client CRM Screen Is A Composition Shell Over Named Panels',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-03',
  status: 'active',
  files: [
    'src/components/ClientCrmScreen.tsx',
    'src/components/client-crm/ClientCrmHeader.tsx',
    'src/components/client-crm/CrmWorkspace.tsx',
    'src/components/client-crm/ReservationsTab.tsx',
    'src/components/client-crm/WaitlistTab.tsx',
    'src/components/client-crm/ClientsTab.tsx',
    'src/components/client-crm/ClientFormDialog.tsx',
    'src/components/client-crm/WaitlistFormDialog.tsx',
    'src/components/client-crm/ReservationFormDialog.tsx',
    'src/components/client-crm/PaymentDialog.tsx',
    'src/components/client-crm/CompleteSaleDialog.tsx',
    'src/components/client-crm/crmSelectors.ts',
    'src/components/client-crm/crmTypes.ts',
    'src/domain/improvements/claims/IMP-601.json',
    'src/domain/improvements/entries/imp-601.ts',
    'src/domain/improvements/prose/imp-601.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/components/client-crm/ClientCrmHeader.tsx',
      requiredSubstrings: [
        'export function ClientCrmHeader',
        'CRM KPI summary',
        'Follow-Up &amp; Deposit Reminders',
      ],
    },
    {
      filePath: 'src/components/client-crm/CrmWorkspace.tsx',
      requiredSubstrings: ['export function CrmWorkspace', 'CRM Workspace Tabs', 'Search CRM records'],
    },
    {
      filePath: 'src/components/client-crm/ReservationsTab.tsx',
      requiredSubstrings: ['export function ReservationsTab', 'evaluateReservationFinancials'],
    },
    {
      filePath: 'src/components/client-crm/WaitlistTab.tsx',
      requiredSubstrings: ['export function WaitlistTab', 'findWaitlistMatches'],
    },
    {
      filePath: 'src/components/client-crm/ClientsTab.tsx',
      requiredSubstrings: ['export function ClientsTab', 'formatClientKindLabel'],
    },
    {
      filePath: 'src/components/client-crm/CompleteSaleDialog.tsx',
      requiredSubstrings: ['export function CompleteSaleDialog', 'Active Medication Withdrawal'],
    },
    {
      filePath: 'src/components/client-crm/crmSelectors.ts',
      requiredSubstrings: ['export function filterReservations', 'export function filterWaitlist'],
    },
    {
      filePath: 'src/components/client-crm/crmTypes.ts',
      requiredSubstrings: ['export interface CrmBindings', 'export interface ClientCrmScreenProps'],
    },
    {
      filePath: 'src/components/ClientCrmScreen.tsx',
      requiredSubstrings: ['const bindings: CrmBindings', '<CrmWorkspace bindings={bindings} />'],
    },
  ],
};
