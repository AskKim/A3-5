/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Decides how much this device can be asked to hold, from what it reports about memory and storage.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure TypeScript Device Capability Tiers, Hardware Detection & Memory Handling Engine
 * (`src/domain/deviceCapability.ts`).
 *
 * CROSS-PLATFORM MIGRATION GUARDRAIL:
 * 100% pure TypeScript with zero browser DOM (`window`, `document`) or Node dependencies.
 * Runs identically in Web PWA, Node.js tests, and React Native / Expo.
 *
 * Classifies the host device into 5 practical pedigree-workload tiers:
 * - Tier 1: Very small phone (up to about 1,000 records) — locked visible on Home & Settings
 * - Tier 2: Everyday phone (up to about 3,000 records) — closable on Home, persistent in Settings
 * - Tier 3: Main phone or tablet (up to about 10,000 records) — closable on Home & Settings, reopenable from Settings
 * - Tier 4: Newer phone or tablet (25,000+ records) — closable on Home & Settings, reopenable from Settings
 * - Tier 5: Desktop or laptop (large herds and many photos) — closable on Home & Settings, reopenable from Settings
 */

import type { ImageOptimizationPresetId } from './imageOptimizationSpec';
import type { WorkspaceSettings } from './models';
import {
  assessGenericBrowserCompatibility,
  buildBrowserRuntimeReport,
  classifyGenericDeviceCapability,
  detectBrowserIdentity,
  getBrowserPlatformOptions,
  evaluateGenericWorkloadForTier,
  GENERIC_TIER_STORAGE_POLICIES,
  getGenericHeavyZipExportGate,
  getGenericTierStoragePolicy,
  getSnapshotThumbnailBudgetCharsForTier,
  type BrowserBrandId,
  type BrowserCompatibilityAssessment,
  type BrowserFeatureSignals,
  type BrowserIdentity,
  type BrowserInstallPathKind,
  type BrowserNextAction,
  type BrowserPlatformId,
  type BrowserRuntimeReport,
  type BrowserRuntimeSignals,
  type BrowserRuntimeSurfaceId,
  type BrowserRuntimeSurfaceProfile,
  type BrowserSupportLevel,
  type DeviceCapabilityTierNumber,
  type DeviceFormFactor,
  type DeviceHardwareSignals,
  type DeviceTierSeverity,
  type GenericDeviceCapabilityAssessment,
  type GenericWorkloadEvaluation,
  type HeavyZipExportGate,
  type OptionalBrowserFeatureKey,
  type TierStoragePolicy,
  type UnavailableBrowserFeature,
} from '@engine/primitives/deviceCapabilityProfile';

/** Browser identity, install path and per-platform option guidance from the engine layer. */
export { buildBrowserRuntimeReport, detectBrowserIdentity, getBrowserPlatformOptions };

/** The one resolver for a tier's total snapshot photo-preview budget, re-exported for app callers. */
export { getSnapshotThumbnailBudgetCharsForTier };

/** Capability types re-exported from the engine layer. */
export type {
  BrowserBrandId,
  BrowserCompatibilityAssessment,
  BrowserIdentity,
  BrowserInstallPathKind,
  BrowserNextAction,
  BrowserPlatformId,
  BrowserRuntimeReport,
  BrowserRuntimeSignals,
  BrowserRuntimeSurfaceId,
  BrowserRuntimeSurfaceProfile,
  BrowserSupportLevel,
  BrowserFeatureSignals,
  DeviceCapabilityTierNumber,
  DeviceFormFactor,
  DeviceHardwareSignals,
  DeviceTierSeverity,
  HeavyZipExportGate,
  OptionalBrowserFeatureKey,
  TierStoragePolicy,
  UnavailableBrowserFeature,
};

/** Hardware tier description and its limits. */
interface DeviceTierDefinition {
  tier: DeviceCapabilityTierNumber;
  slug:
    | 'critical-low-memory'
    | 'survival-baseline'
    | 'standard-mobile'
    | 'modern-mobile'
    | 'desktop-powerhouse';
  shortLabel: string;
  title: string;
  badgeLabel: string;
  severity: DeviceTierSeverity;
  targetHardware: string;
  browserReality: string;
  workloadProfile: string;
  cautionNotice: string;
  maxRecommendedRecords: number | null;
  recommendedImagePreset: ImageOptimizationPresetId;
  recommendedDefaultGenerations: 5 | 6;
  homeClosable: boolean;
  settingsClosable: boolean;
  canReopenInSettings: boolean;
}

/** Result of classifying the current device. */
export type DeviceCapabilityAssessment =
  GenericDeviceCapabilityAssessment<DeviceTierDefinition>;

/** Workload fit evaluation, re-exported for app callers. */
export type WorkloadEvaluation = GenericWorkloadEvaluation;

/** Storage policy per hardware tier. */
export const TIER_STORAGE_POLICIES: Record<DeviceCapabilityTierNumber, TierStoragePolicy> =
  GENERIC_TIER_STORAGE_POLICIES;

/** Storage policy for one tier. */
export function getTierStoragePolicy(tier: DeviceCapabilityTierNumber): TierStoragePolicy {
  return getGenericTierStoragePolicy(tier);
}

/** All hardware tiers keyed by tier number. */
export const DEVICE_CAPABILITY_TIERS: Record<DeviceCapabilityTierNumber, DeviceTierDefinition> = {
  1: {
    tier: 1,
    slug: 'critical-low-memory',
    shortLabel: 'Tier 1 · Very small phone',
    title: 'Up to about 1,000 records (very small phone)',
    badgeLabel: 'Tier 1 · Very small phone',
    severity: 'danger',
    targetHardware:
      '1 GB of memory (RAM) or less · older or very small phones and tablets (for example, Fire 7, or an older Android or iPad with 1 GB).',
    browserReality:
      'The browser gives the app about 50–100 MB of working memory. It keeps 1 recent automatic copy, 2 monthly copies, and only small photo previews in the saved copy.',
    workloadProfile:
      'Up to about 1,000 records. Large backup imports, restoring a whole database, or high-resolution photos can freeze or close this tab.',
    cautionNotice:
      'This device is below the minimum memory the app expects. It keeps only 2 monthly copies, 3 copies you save yourself and 1 recent automatic copy in this browser, with small photo previews. Connect a Backup Sync Folder or export a backup file before large imports.',
    maxRecommendedRecords: 1000,
    recommendedImagePreset: 'compact',
    recommendedDefaultGenerations: 5,
    homeClosable: false,
    settingsClosable: false,
    canReopenInSettings: false,
  },
  2: {
    tier: 2,
    slug: 'survival-baseline',
    shortLabel: 'Tier 2 · Everyday phone',
    title: 'Up to about 3,000 records (everyday phone)',
    badgeLabel: 'Tier 2 · Everyday phone',
    severity: 'warn',
    targetHardware:
      '2–3 GB of memory (RAM) · lower-cost or older phones and tablets (for example, Galaxy S7/J-series, iPhone 6, Fire HD 8/10, Galaxy Tab A7 Lite, iPad 6th Gen).',
    browserReality:
      'The browser gives the app about 150–250 MB of working memory. It compresses saved copies, keeps only small photo previews, and keeps 2 recent automatic copies in this browser.',
    workloadProfile:
      'Up to about 3,000 records — roughly 4–5 animals with full 8-generation family trees, with compact photos for about 25% of the photo set.',
    cautionNotice:
      'This phone has less working memory. Keep local records under about 3,000, choose Compact photos, and keep a Backup Sync Folder or a backup file saved away from this phone up to date. This browser keeps 3 monthly copies and 5 copies you save yourself.',
    maxRecommendedRecords: 3000,
    recommendedImagePreset: 'compact',
    recommendedDefaultGenerations: 5,
    homeClosable: true,
    settingsClosable: false,
    canReopenInSettings: false,
  },
  3: {
    tier: 3,
    slug: 'standard-mobile',
    shortLabel: 'Tier 3 · Main phone or tablet',
    title: 'Up to about 10,000 records (main phone or tablet)',
    badgeLabel: 'Tier 3 · Main phone or tablet',
    severity: 'neutral',
    targetHardware:
      '4 GB of memory (RAM) · everyday phones and mid-range tablets (for example, Galaxy A10–A20, iPhone 7/8/SE 2, Galaxy Tab A8/A9, iPad 9th Gen).',
    browserReality:
      'The browser gives the app about 500 MB of working memory; steady performance for daily offline records and family trees.',
    workloadProfile:
      'Up to about 10,000 records — roughly 15–20 animals with full 8-generation family trees, with compressed photos.',
    cautionNotice:
      'This phone or tablet has enough memory for most work. Multi-generation family trees and compressed photos run reliably; large backup imports may pause briefly.',
    maxRecommendedRecords: 10000,
    recommendedImagePreset: 'balanced',
    recommendedDefaultGenerations: 5,
    homeClosable: true,
    settingsClosable: true,
    canReopenInSettings: true,
  },
  4: {
    tier: 4,
    slug: 'modern-mobile',
    shortLabel: 'Tier 4 · Newer phone or tablet',
    title: '25,000+ records (newer phone or tablet)',
    badgeLabel: 'Tier 4 · Newer phone or tablet',
    severity: 'good',
    targetHardware:
      '6–8 GB or more memory (RAM) · newer phones and high-end tablets (for example, Galaxy S20+/A15+, iPhone 11+, Galaxy Tab S8/S9, iPad Air/Pro M-series).',
    browserReality:
      'The browser gives the app plenty of working memory and can resize photos quickly.',
    workloadProfile:
      '25,000+ records — 50+ animals with full 8-generation family trees, with full compressed photo galleries.',
    cautionNotice:
      'This newer phone or tablet has plenty of room. Full herds, family-tree inbreeding checks and compressed photo galleries run smoothly.',
    maxRecommendedRecords: 25000,
    recommendedImagePreset: 'balanced',
    recommendedDefaultGenerations: 5,
    homeClosable: true,
    settingsClosable: true,
    canReopenInSettings: true,
  },
  5: {
    tier: 5,
    slug: 'desktop-powerhouse',
    shortLabel: 'Tier 5 · Desktop or laptop',
    title: 'Large herds and many photos (desktop or laptop)',
    badgeLabel: 'Tier 5 · Desktop or laptop',
    severity: 'good',
    targetHardware:
      '8–16 GB or more memory (RAM) · Windows, Mac, Linux and Chromebook computers with desktop-class processors.',
    browserReality:
      'Plenty of memory here for the records, the photos and large backup files.',
    workloadProfile:
      'Hundreds of animals, many photos, and big backup files.',
    cautionNotice:
      'There is plenty of room here for a large herd, many photos and deep pedigrees.',
    maxRecommendedRecords: null,
    recommendedImagePreset: 'balanced',
    recommendedDefaultGenerations: 5,
    homeClosable: true,
    settingsClosable: true,
    canReopenInSettings: true,
  },
};

/** Hardware tiers in display order. */
export const DEVICE_CAPABILITY_TIER_LIST: DeviceTierDefinition[] = [
  DEVICE_CAPABILITY_TIERS[1],
  DEVICE_CAPABILITY_TIERS[2],
  DEVICE_CAPABILITY_TIERS[3],
  DEVICE_CAPABILITY_TIERS[4],
  DEVICE_CAPABILITY_TIERS[5],
];

/**
 * Classifies browser + hardware signals into one of the 5 The Free Pedigree Project device tiers.
 * Never throws, and degrades gracefully to conservative mobile defaults if telemetry is missing.
 */
export function classifyDeviceCapability(
  signals: DeviceHardwareSignals
): DeviceCapabilityAssessment {
  return classifyGenericDeviceCapability(signals, DEVICE_CAPABILITY_TIERS);
}

/**
 * Evaluates current workspace record counts (or projected post-import counts) against the
 * detected tier's safe working threshold.
 */
export function evaluateWorkloadForTier(
  totalRecords: number,
  assessment: DeviceCapabilityAssessment
): WorkloadEvaluation {
  const safeTotal = Math.max(0, Math.round(Number(totalRecords) || 0));
  const limit = assessment.definition.maxRecommendedRecords;
  return evaluateGenericWorkloadForTier(safeTotal, assessment, {
    overLimitAdvice:
      limit !== null && limit > 0
        ? `This workspace has ${safeTotal.toLocaleString('en-US')} saved records, which is over the about ${limit.toLocaleString('en-US')} records this device is set up for. Choose Compact photos, avoid loading extra photos on printed pedigrees, and keep recent backups exported.`
        : undefined,
  });
}

/**
 * Returns a settings patch when a Tier 1 or Tier 2 device is not yet using
 * low-memory presets, or `null` if low-memory settings are already active.
 */
export function buildLowMemorySettingsPatch(
  settings: Pick<
    WorkspaceSettings,
    'imageOptimizationPreset' | 'defaultGenerations' | 'includePhotoOnPedigree'
  >,
  assessment: DeviceCapabilityAssessment
): Partial<WorkspaceSettings> | null {
  if (!assessment.shouldApplyLowMemoryHandling) return null;

  const patch: Partial<WorkspaceSettings> = {};
  if (settings.imageOptimizationPreset !== 'compact') {
    patch.imageOptimizationPreset = 'compact';
  }
  if (settings.defaultGenerations > 5) {
    patch.defaultGenerations = 5;
  }
  if (settings.includePhotoOnPedigree) {
    patch.includePhotoOnPedigree = false;
  }
  return Object.keys(patch).length > 0 ? patch : null;
}

/**
 * Pure TypeScript classifier evaluating browser engine age, optional API gaps,
 * WebAssembly SQLite fallback state, and memory-risk confirmation gates.
 */
export function assessBrowserCompatibility(
  signals: BrowserFeatureSignals,
  deviceTier: DeviceCapabilityTierNumber
): BrowserCompatibilityAssessment {
  return assessGenericBrowserCompatibility(signals, deviceTier);
}

/**
 * Computes the polite confirmation prompt shown before heavy `.ZIP` exports on Tier 1
 * devices, outdated browsers, or restricted no-Worker contexts.
 */
export function getHeavyZipExportGate(
  assessment: DeviceCapabilityAssessment,
  browserCompat: BrowserCompatibilityAssessment
): HeavyZipExportGate {
  return getGenericHeavyZipExportGate(assessment, browserCompat, {
    datasetLabel: 'herd',
    jsonBackupLabel: 'Timestamped Backup (.JSON)',
  });
}

