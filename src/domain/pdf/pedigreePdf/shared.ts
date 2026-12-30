/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shared types and re-exported helpers for the pedigree PDF.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Re-exports PDF primitives, models and pedigree helpers plus `PedigreeRenderContext`.
 */

import type {
  PdfRasterImage,
} from '../pdfPrimitives';
import {
  Animal,
  WorkspaceSettings,
  PedigreeGenerationDepth,
  resolveSpeciesProfile,
  resolveSpeciesWeightUnit,
  SpeciesProfile,
} from '../../models';
import {
  calculateAnimalCoi,
  PedigreeSheetPlan,
  PedigreeSlot,
} from '../../pedigreeCalculator';
import {
  resolvePedigreePrintTheme,
} from '../../pedigreePrintStyles';
import {
  computeAnimalShowSummary,
} from '@askkim/pedigree-shows/showResults';
import type {
  PedigreePrintOptions,
} from '../../syncAndExports';
import {
  AnimalWoolSummary,
} from '@askkim/wool/woolFiber';


export * from '../../carrierGenetics';
export * from '../pdfDocument';
export * from '../pdfPrimitives';
export * from '../printPageFill';
export * from '../../geneticsEngine';
export * from '../../models';
export * from '../../pedigreeCalculator';
export * from '../../pedigreeDepthRules';
export * from '../../pedigreePrintStyles';
export * from '../../grandChampionLabel';
export * from '@askkim/pedigree-shows/showResults';
export * from '../../syncAndExports';
export * from '@askkim/wool/woolFiber';


export interface PedigreeRenderContext {
  pageWidth: number;
  pageHeight: number;
  margin: number;
  contentWidth: number;
  settings: WorkspaceSettings;
  herdById: Map<string, Animal>;
  depth: number;
  /** Short ruled sentence saying where the drawing stopped; empty when nothing was cut. */
  depthStopMark: string;
  isPortrait: boolean;
  isCompactLedger: boolean;
  isShowCert: boolean;
  theme: ReturnType<typeof resolvePedigreePrintTheme>;
  primaryRgb: [number, number, number];
  accentRgb: [number, number, number];
  sireRgb: [number, number, number];
  damRgb: [number, number, number];
  borderRgb: [number, number, number];
  cellBorderRgb: [number, number, number];
  inkRgb: [number, number, number];
  mutedInkRgb: [number, number, number];
  hasLogo: boolean;
  breederLogoJpeg?: PdfRasterImage;
  hasPhoto: boolean;
  subjectPhotoJpeg?: PdfRasterImage;
  sp: ReturnType<typeof resolveSpeciesProfile>;
  subject: Animal;
  subjectFields: string[];
  coi: ReturnType<typeof calculateAnimalCoi>;
  subjShow: ReturnType<typeof computeAnimalShowSummary>;
  slotMap: Map<string, PedigreeSlot>;
  showWeights: boolean;
  arbaLbsOzDotNotation: boolean;
  effectiveWeightUnit: ReturnType<typeof resolveSpeciesWeightUnit>;
  showGenotypes: boolean;
  woolSummaryByAnimalId: Map<string, AnimalWoolSummary>;
  hasNotice: boolean;
  showBreederFooter: boolean;
  breederContactLine: string;
  printOptions?: PedigreePrintOptions;
}

export interface PedigreePageOps {
  ops: string[];
  drawText: (
    x: number,
    yTop: number,
    text: string,
    font: 'F1' | 'F2' | 'F3',
    size: number,
    rgb?: [number, number, number]
  ) => void;
  drawRect: (
    x: number,
    yTop: number,
    w: number,
    h: number,
    opts?: {
      fillRgb?: [number, number, number];
      strokeRgb?: [number, number, number];
      lineWidth?: number;
    }
  ) => void;
  drawLine: (
    x1: number,
    y1Top: number,
    x2: number,
    y2Top: number,
    rgb: [number, number, number],
    lineWidth?: number
  ) => void;
  drawImage: (name: string, x: number, yTop: number, w: number, h: number) => void;
}

export interface PedigreePdfExportParams {
  subject: Animal;
  allAnimals: Animal[];
  speciesProfiles: SpeciesProfile[];
  settings: WorkspaceSettings;
  generations?: PedigreeGenerationDepth;
  printOptions?: PedigreePrintOptions;
  subjectPhotoJpeg?: PdfRasterImage;
  breederLogoJpeg?: PdfRasterImage;
}


export interface PedigreeCellLine {
  text: string;
  font: 'F1' | 'F2' | 'F3';
  size: number;
  rgb: [number, number, number];
}

export interface PedigreeCellBlock {
  lines: PedigreeCellLine[];
  lineStep: number;
  totalBlockH: number;
  startY: number;
  /** The baseline of the last line: the lowest ink in the cell, so it must stay above the border. */
  lastBaselineY: number;
}


export type PageSlice = PedigreeSheetPlan;
