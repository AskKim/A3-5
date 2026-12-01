/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The four app-level dialogs the shell opens (calendar sync, storage
 * recovery, health library, documentation), each loaded only when it is opened.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * These are shell chrome, not routes, so they live beside `src/App.tsx` rather than in
 * `src/components/routes/`. Keeping their lazy declarations here means a dialog can change without
 * editing the boot-locked shell (and its `BOOT_ENTRY_LOCK_CHECKSUMS` hash); `src/App.tsx` imports
 * the four components and keeps only the Suspense/error-boundary wrappers.
 */

import type { ComponentProps } from 'react';

import { lazyNamedRoute } from '../utils/lazyRoute';

export const CalendarSyncConfirmModal = lazyNamedRoute<
  ComponentProps<typeof import('./CalendarIntegrationModals')['CalendarSyncConfirmModal']>
>(
  () => import('./CalendarIntegrationModals'),
  'CalendarSyncConfirmModal',
  'Calendar Sync'
);

export const WipedStorageRecoveryModal = lazyNamedRoute<
  ComponentProps<typeof import('./WipedStorageRecoveryModal')['WipedStorageRecoveryModal']>
>(() => import('./WipedStorageRecoveryModal'), 'WipedStorageRecoveryModal', 'Storage Recovery');

export const HealthReferenceModal = lazyNamedRoute<
  ComponentProps<typeof import('./HealthReferencePanel')['HealthReferenceModal']>
>(() => import('./HealthReferencePanel'), 'HealthReferenceModal', 'Health Reference Library');

export const HelpDocumentationModal = lazyNamedRoute<
  ComponentProps<typeof import('./HelpDocumentationModal')['HelpDocumentationModal']>
>(
  () => import('./HelpDocumentationModal'),
  'HelpDocumentationModal',
  'Documentation & Species Guides'
);
