/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The batch-print layout ids and their specs: page counts, supported options and labels.
 * PART 2 — FOR AI / DEVELOPERS: Layout catalog and specs for `batchPrint/`.
 */

export type BatchPrintLayout =
  | 'cage_cards'
  | 'qr_cards'
  | 'stacked_pedigrees'
  | 'mini_pedigree_4up'
  | 'photo_cards_4x6';

export type PhotoCardPaperMode = 'letter_2up' | 'photo_4x6';

export interface BatchPrintLayoutSpec {
  id: BatchPrintLayout;
  label: string;
  shortLabel: string;
  description: string;
  itemsPerPage: number;
  supportsGenerations: boolean;
  supportsCutLines: boolean;
  supportsPaperMode: boolean;
  supportsBreederFooter: boolean;
  supportsQrCode: boolean;
  prefersFullResPhotos: boolean;
}

export const BATCH_PRINT_LAYOUTS: ReadonlyArray<BatchPrintLayoutSpec> = [
  {
    id: 'cage_cards',
    label: 'Cage / Kennel Cards (8-Up)',
    shortLabel: 'Cage Cards (8-Up)',
    description: '8 kennel/hutch cards per Letter page (2×4 grid) with optional scannable QR profile codes.',
    itemsPerPage: 8,
    supportsGenerations: false,
    supportsCutLines: true,
    supportsPaperMode: false,
    supportsBreederFooter: false,
    supportsQrCode: true,
    prefersFullResPhotos: false,
  },
  {
    id: 'qr_cards',
    label: 'QR Cage Cards (8-Up)',
    shortLabel: 'QR Cards (8-Up)',
    description: '8 scannable QR cards per Letter page (2×4 grid); the QR code is always on for this layout.',
    itemsPerPage: 8,
    supportsGenerations: false,
    supportsCutLines: true,
    supportsPaperMode: false,
    supportsBreederFooter: false,
    supportsQrCode: true,
    prefersFullResPhotos: false,
  },
  {
    id: 'mini_pedigree_4up',
    label: '1/4-Page Mini Pedigrees (4-Up)',
    shortLabel: '4-Up Mini Sheets',
    description: '4 compact 3-generation pedigrees per landscape sheet for auctions & sale folders.',
    itemsPerPage: 4,
    supportsGenerations: false,
    supportsCutLines: true,
    supportsPaperMode: false,
    supportsBreederFooter: true,
    supportsQrCode: false,
    prefersFullResPhotos: false,
  },
  {
    id: 'photo_cards_4x6',
    label: '3-Gen 4×6 Photo Cards',
    shortLabel: '4×6 Photo Cards',
    description: 'Portrait + 3-generation pedigree cards sized 6"×4" (2-up Letter or direct 4×6).',
    itemsPerPage: 2,
    supportsGenerations: false,
    supportsCutLines: true,
    supportsPaperMode: true,
    supportsBreederFooter: true,
    supportsQrCode: false,
    prefersFullResPhotos: true,
  },
  {
    id: 'stacked_pedigrees',
    label: 'Stacked Formal Pedigrees (1-Up)',
    shortLabel: 'Stacked Pedigrees',
    description: 'Full formal multi-generation pedigrees (3–6G), one landscape page per animal.',
    itemsPerPage: 1,
    supportsGenerations: true,
    supportsCutLines: false,
    supportsPaperMode: false,
    supportsBreederFooter: true,
    supportsQrCode: false,
    prefersFullResPhotos: true,
  },
];

export function getBatchPrintLayoutSpec(layout: BatchPrintLayout): BatchPrintLayoutSpec {
  return BATCH_PRINT_LAYOUTS.find((item) => item.id === layout) ?? BATCH_PRINT_LAYOUTS[0];
}
