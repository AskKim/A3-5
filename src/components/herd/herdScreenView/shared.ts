/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shared types and re-exports for the herd screen view parts.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Defines the view data, interaction, print, filter and action types and re-exports the lazily loaded dialogs and panel.
 */
import type * as React from 'react';
import type { ComponentProps } from 'react';
import { lazyNamedRoute } from '@utils/lazyRoute';

export type ViewData = ReturnType<typeof import('../useHerdViewData').useHerdViewData>;
export type Interaction = ReturnType<typeof import('../useHerdScreenInteraction').useHerdScreenInteraction>;
export type PrintState = ReturnType<typeof import('../useHerdPrintState').useHerdPrintState>;
export type CareLogForm = ReturnType<typeof import('../useHerdCareLogForm').useHerdCareLogForm>;
export type BreedState = ReturnType<typeof import('../useHerdBreedFilters').useHerdBreedFilters>;
export type FilterState = ReturnType<typeof import('../useHerdFilterState').useHerdFilterState>;
export type HerdActions = ReturnType<typeof import('../../herdScreenStoreProps').bindHerdScreenActions>;

export interface HerdScreenExtras {
  herdViewsScope: string;
  missingPhotoOnly: FilterState['missingPhotoOnly'];
  setMissingPhotoOnly: FilterState['setMissingPhotoOnly'];
  pendingPedigreeOnly: FilterState['pendingPedigreeOnly'];
  setPendingPedigreeOnly: FilterState['setPendingPedigreeOnly'];
  savedPresets: FilterState['savedPresets'];
  activePresetId: FilterState['activePresetId'];
  savedViewWarning: FilterState['savedViewWarning'];
  saveCurrentAsPreset: FilterState['saveCurrentAsPreset'];
  applyPreset: FilterState['applyPreset'];
  deletePreset: FilterState['deletePreset'];
  comparePair: [string, string] | null;
  setComparePair: React.Dispatch<React.SetStateAction<[string, string] | null>>;
  compareTriggerRef: React.MutableRefObject<HTMLButtonElement | null>;
  qrScannerOpen: boolean;
  setQrScannerOpen: React.Dispatch<React.SetStateAction<boolean>>;
  qrTriggerRef: React.MutableRefObject<HTMLButtonElement | null>;
}

export const SHARED_CLASS_1 = 'min-h-11 max-w-full px-2 py-0.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-[11px] font-medium shrink-0';
export const SHARED_CLASS_2 = 'bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)]';
export const SHARED_CLASS_3 = 'min-h-11 max-w-full px-3 py-2 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs font-medium shrink-0';
export const SHARED_CLASS_4 = 'hover:bg-[var(--workspace-subtle)]';
export const SHARED_CLASS_5 = 'w-4 h-4 text-[var(--workspace-sage)] shrink-0';

export const QrCardScannerModal = lazyNamedRoute<
  ComponentProps<typeof import('../../common/QrCardScannerModal')['QrCardScannerModal']>
>(() => import('../../common/QrCardScannerModal'), 'QrCardScannerModal', 'QR Card Scanner');

export const CompareTwoAnimalsModal = lazyNamedRoute<
  ComponentProps<typeof import('../CompareTwoAnimalsModal')['CompareTwoAnimalsModal']>
>(() => import('../HerdDeferredDialogs'), 'CompareTwoAnimalsModal', 'Compare two animals');

export const HerdSaleSheetModal = lazyNamedRoute<
  ComponentProps<typeof import('../HerdSaleSheetModal')['HerdSaleSheetModal']>
>(() => import('../HerdDeferredDialogs'), 'HerdSaleSheetModal', 'Sale Sheet');

export const WoolHarvestPanel = lazyNamedRoute<
  ComponentProps<typeof import('../../WoolHarvestPanel')['WoolHarvestPanel']>
>(() => import('../../WoolHarvestPanel'), 'WoolHarvestPanel', 'Wool & Fiber Panel');
