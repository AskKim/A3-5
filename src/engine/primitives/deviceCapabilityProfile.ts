/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Works out what this device can really do - storage, offline mode, sharing files - and how much data it will keep.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure Content-Agnostic Device Capability Tiers, Storage Retention Policies & Browser Compatibility Engine
 * (`@engine/primitives/deviceCapabilityProfile.ts`).
 *
 * Zero DOM, zero Node built-ins, zero domain terminology.
 */

export type DeviceCapabilityTierNumber = 1 | 2 | 3 | 4 | 5;

export type DeviceTierSeverity = 'danger' | 'warn' | 'neutral' | 'good';

export type DeviceFormFactor = 'phone' | 'tablet' | 'desktop';

export type GenericImagePresetId = 'compact' | 'balanced' | 'high_detail';

export interface DeviceHardwareSignals {
  deviceMemoryGb: number | null;
  hardwareConcurrency: number | null;
  jsHeapLimitBytes: number | null;
  usedHeapBytes: number | null;
  userAgent: string;
  maxTouchPoints: number;
  coarsePointer: boolean;
  screenWidthPx: number | null;
  screenHeightPx: number | null;
  devicePixelRatio: number | null;
}

export interface GenericDeviceTierDefinition {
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
  recommendedImagePreset: GenericImagePresetId;
  recommendedDefaultDepth: 3 | 4 | 5 | 6;
  homeClosable: boolean;
  settingsClosable: boolean;
  canReopenInSettings: boolean;
}

export interface GenericDeviceCapabilityAssessment<
  TDefinition extends { tier: DeviceCapabilityTierNumber } = GenericDeviceTierDefinition,
> {
  tier: DeviceCapabilityTierNumber;
  definition: TDefinition;
  formFactor: DeviceFormFactor;
  confidence: 'measured' | 'estimated';
  signalSummary: string;
  signals: DeviceHardwareSignals;
  shouldApplyLowMemoryHandling: boolean;
}

export interface GenericWorkloadEvaluation {
  totalRecords: number;
  maxRecommendedRecords: number | null;
  utilizationPercent: number | null;
  status: 'ok' | 'approaching_limit' | 'over_limit';
  guidance: string | null;
}

export interface TierStoragePolicy {
  tier: DeviceCapabilityTierNumber;
  monthlyCap: number;
  preUpgradeCap: number;
  preResetCap: number;
  manualCap: number;
  recoveryDumpCap: number;
  rollingIdbCap: number;
  dehydrateMirrorPhotos: boolean;
  /**
   * Total base64 characters of photo previews the long-lived snapshot may keep, across every
   * retained photo collection. A per-photo cap alone still lets a 400-record snapshot hold 400
   * previews; this is the sum the tier can actually afford.
   */
  snapshotThumbnailBudgetChars: number;
  /** How often a save may rebuild the whole-database rolling mirror, tier-scaled to spare low-RAM devices. */
  rollingMirrorIntervalMs: number;
  compressVaultBackups: boolean;
  maxSafeImportBytesHint: number;
  skipHeavyCanaryZip: boolean;
}

export const GENERIC_TIER_STORAGE_POLICIES: Record<DeviceCapabilityTierNumber, TierStoragePolicy> = {
  1: {
    tier: 1,
    monthlyCap: 2,
    preUpgradeCap: 1,
    preResetCap: 2,
    manualCap: 3,
    recoveryDumpCap: 2,
    rollingIdbCap: 1,
    dehydrateMirrorPhotos: true,
    snapshotThumbnailBudgetChars: 384 * 1024,
    rollingMirrorIntervalMs: 60_000,
    compressVaultBackups: true,
    maxSafeImportBytesHint: 8 * 1024 * 1024,
    skipHeavyCanaryZip: true,
  },
  2: {
    tier: 2,
    monthlyCap: 3,
    preUpgradeCap: 2,
    preResetCap: 3,
    manualCap: 5,
    recoveryDumpCap: 2,
    rollingIdbCap: 2,
    dehydrateMirrorPhotos: true,
    snapshotThumbnailBudgetChars: 768 * 1024,
    rollingMirrorIntervalMs: 60_000,
    compressVaultBackups: true,
    maxSafeImportBytesHint: 18 * 1024 * 1024,
    skipHeavyCanaryZip: false,
  },
  3: {
    tier: 3,
    monthlyCap: 6,
    preUpgradeCap: 3,
    preResetCap: 8,
    manualCap: 12,
    recoveryDumpCap: 4,
    rollingIdbCap: 3,
    dehydrateMirrorPhotos: true,
    snapshotThumbnailBudgetChars: 1_536 * 1024,
    rollingMirrorIntervalMs: 30_000,
    compressVaultBackups: true,
    maxSafeImportBytesHint: 32 * 1024 * 1024,
    skipHeavyCanaryZip: false,
  },
  4: {
    tier: 4,
    monthlyCap: 6,
    preUpgradeCap: 3,
    preResetCap: 8,
    manualCap: 12,
    recoveryDumpCap: 4,
    rollingIdbCap: 3,
    dehydrateMirrorPhotos: true,
    snapshotThumbnailBudgetChars: 3_072 * 1024,
    rollingMirrorIntervalMs: 15_000,
    compressVaultBackups: true,
    maxSafeImportBytesHint: 64 * 1024 * 1024,
    skipHeavyCanaryZip: false,
  },
  5: {
    tier: 5,
    monthlyCap: 6,
    preUpgradeCap: 3,
    preResetCap: 8,
    manualCap: 12,
    recoveryDumpCap: 4,
    rollingIdbCap: 3,
    dehydrateMirrorPhotos: true,
    snapshotThumbnailBudgetChars: 6_144 * 1024,
    rollingMirrorIntervalMs: 15_000,
    compressVaultBackups: true,
    maxSafeImportBytesHint: 64 * 1024 * 1024,
    skipHeavyCanaryZip: false,
  },
};

export function getGenericTierStoragePolicy(tier: DeviceCapabilityTierNumber): TierStoragePolicy {
  return GENERIC_TIER_STORAGE_POLICIES[tier] || GENERIC_TIER_STORAGE_POLICIES[3];
}

/**
 * The single answer to "how many base64 characters of photo previews may this tier's snapshot keep".
 *
 * One resolver, so a caller with a tier never re-declares a fallback and the policy stays the only
 * place the number is written down.
 */
export function getSnapshotThumbnailBudgetCharsForTier(tier: DeviceCapabilityTierNumber): number {
  return getGenericTierStoragePolicy(tier).snapshotThumbnailBudgetChars;
}

export const GENERIC_DEVICE_CAPABILITY_TIERS: Record<
  DeviceCapabilityTierNumber,
  GenericDeviceTierDefinition
> = {
  1: {
    tier: 1,
    slug: 'critical-low-memory',
    shortLabel: 'Tier 1 · Below Minimum',
    title: 'Critical Memory Limit',
    badgeLabel: 'Tier 1 · High Crash Risk',
    severity: 'danger',
    targetHardware:
      '≤1 GB RAM · Legacy or entry phones & tablets (e.g., Fire 7, older 1 GB Android/iPad).',
    browserReality:
      '~50–100 MB JS heap; capped to 1 rolling IDB snapshot, 2 monthly vault copies, and thumbnail-only mirror redundancy.',
    workloadProfile:
      'Up to ~1,000 records. Heavy .ZIP imports, large raw DB restores, or high-res photos will likely freeze or crash the tab.',
    cautionNotice:
      'Below minimum hardware requirements. Tight vault retention (2 monthly · 3 manual · 1 rolling IDB) and thumbnail-light mirrors are enforced; connect a Backup Sync Folder or export backups off-device before heavy imports.',
    maxRecommendedRecords: 1000,
    recommendedImagePreset: 'compact',
    recommendedDefaultDepth: 3,
    homeClosable: false,
    settingsClosable: false,
    canReopenInSettings: false,
  },
  2: {
    tier: 2,
    slug: 'survival-baseline',
    shortLabel: 'Tier 2 · Survival Mode',
    title: 'Low-Memory Baseline (Survival Mode)',
    badgeLabel: 'Tier 2 · Low Memory',
    severity: 'warn',
    targetHardware:
      '2–3 GB RAM · Budget/older phones & tablets (e.g., Galaxy S7/J-series, iPhone 6, Fire HD 8/10, Galaxy Tab A7 Lite, iPad 6th Gen).',
    browserReality:
      '~150–250 MB JS heap; uses compressed vault snapshots, thumbnail-light mirrors, and 2 rolling IDB copies.',
    workloadProfile: 'Up to ~3,000 records with compact media attachments.',
    cautionNotice:
      'Low-memory device detected. Keep local records under ~3,000, use Compact photos, and keep a Backup Sync Folder or off-device export synced (vault trims locally to 3 monthly · 5 manual copies).',
    maxRecommendedRecords: 3000,
    recommendedImagePreset: 'compact',
    recommendedDefaultDepth: 3,
    homeClosable: true,
    settingsClosable: false,
    canReopenInSettings: false,
  },
  3: {
    tier: 3,
    slug: 'standard-mobile',
    shortLabel: 'Tier 3 · Mid-Tier Mobile',
    title: 'Mid-Tier Mobile & Tablet',
    badgeLabel: 'Tier 3 · Mid-Tier Mobile',
    severity: 'neutral',
    targetHardware:
      '4 GB RAM · Mainstream phones & mid-range tablets (e.g., Galaxy A10–A20, iPhone 7/8/SE 2, Galaxy Tab A8/A9, iPad 9th Gen).',
    browserReality: '~500 MB JS heap; steady performance for daily offline logs and relational graphs.',
    workloadProfile: 'Up to ~10,000 records with compressed image galleries.',
    cautionNotice:
      'Mid-tier mobile hardware detected. Multi-level graphs and compressed media run reliably; large .ZIP imports may pause briefly.',
    maxRecommendedRecords: 10000,
    recommendedImagePreset: 'balanced',
    recommendedDefaultDepth: 4,
    homeClosable: true,
    settingsClosable: true,
    canReopenInSettings: true,
  },
  4: {
    tier: 4,
    slug: 'modern-mobile',
    shortLabel: 'Tier 4 · Modern Mobile',
    title: 'Modern Mobile & Pro Tablet',
    badgeLabel: 'Tier 4 · Modern Mobile',
    severity: 'good',
    targetHardware:
      '6–8 GB+ RAM · Modern phones & flagship tablets (e.g., Galaxy S20+/A15+, iPhone 11+, Galaxy Tab S8/S9, iPad Air/Pro M-series).',
    browserReality: 'Generous mobile JS heap with hardware-accelerated image canvas scaling.',
    workloadProfile: '25,000+ records with full compressed media galleries.',
    cautionNotice:
      'Modern mobile or pro tablet hardware detected. Large offline databases, analytics, and compressed media galleries run smoothly.',
    maxRecommendedRecords: 25000,
    recommendedImagePreset: 'balanced',
    recommendedDefaultDepth: 4,
    homeClosable: true,
    settingsClosable: true,
    canReopenInSettings: true,
  },
  5: {
    tier: 5,
    slug: 'desktop-powerhouse',
    shortLabel: 'Tier 5 · Desktop / Laptop',
    title: 'Desktop & Laptop Class',
    badgeLabel: 'Tier 5 · Desktop / Laptop',
    severity: 'good',
    targetHardware:
      '8–16 GB+ RAM · Windows, Mac, Linux & Chromebook PCs with desktop-class CPUs.',
    browserReality: 'Full desktop browser memory headroom for SQLite, IndexedDB, and bulk archives.',
    workloadProfile: 'Large-scale registries, full media backups, and bulk .ZIP imports.',
    cautionNotice:
      'Desktop or laptop environment detected. Large imports, full media archives, and deep lookups run with ample headroom.',
    maxRecommendedRecords: null,
    recommendedImagePreset: 'balanced',
    recommendedDefaultDepth: 5,
    homeClosable: true,
    settingsClosable: true,
    canReopenInSettings: true,
  },
};

const MB = 1024 * 1024;

export function inferDeviceFormFactor(signals: DeviceHardwareSignals): DeviceFormFactor {
  const ua = (signals.userAgent || '').toLowerCase();
  const minScreen =
    signals.screenWidthPx !== null && signals.screenHeightPx !== null
      ? Math.min(signals.screenWidthPx, signals.screenHeightPx)
      : null;
  const maxScreen =
    signals.screenWidthPx !== null && signals.screenHeightPx !== null
      ? Math.max(signals.screenWidthPx, signals.screenHeightPx)
      : null;

  if (/ipad/.test(ua) || (/macintosh/.test(ua) && signals.maxTouchPoints > 1)) {
    return 'tablet';
  }
  if (/iphone|ipod|android.*mobile|windows phone|blackberry|opera mini/.test(ua)) {
    return 'phone';
  }
  if (/android/.test(ua)) {
    if (minScreen !== null && minScreen < 600) {
      return 'phone';
    }
    return 'tablet';
  }
  if (
    /windows nt|macintosh|x11|cros/.test(ua) ||
    (!signals.coarsePointer && signals.maxTouchPoints === 0)
  ) {
    return 'desktop';
  }
  if (minScreen !== null && minScreen >= 700 && (maxScreen ?? 0) >= 960) {
    return 'tablet';
  }
  return signals.coarsePointer || signals.maxTouchPoints > 0 ? 'phone' : 'desktop';
}

export function parseIosMajorVersion(ua: string): number | null {
  const match = ua.match(/(?:iphone|ipad|ipod).*os\s+(\d+)[._]/i);
  if (!match) return null;
  const ver = Number(match[1]);
  return Number.isFinite(ver) ? ver : null;
}

export function parseAndroidMajorVersion(ua: string): number | null {
  const match = ua.match(/android\s+(\d+)/i);
  if (!match) return null;
  const ver = Number(match[1]);
  return Number.isFinite(ver) ? ver : null;
}

export function formatHardwareSignalSummary(
  signals: DeviceHardwareSignals,
  formFactor: DeviceFormFactor
): string {
  const parts: string[] = [];
  parts.push(
    formFactor === 'desktop' ? 'Desktop/Laptop' : formFactor === 'tablet' ? 'Tablet' : 'Phone'
  );
  if (signals.deviceMemoryGb !== null) {
    parts.push(`~${signals.deviceMemoryGb} GB browser RAM`);
  }
  if (signals.hardwareConcurrency !== null) {
    parts.push(`${signals.hardwareConcurrency} CPU threads`);
  }
  if (signals.jsHeapLimitBytes !== null && signals.jsHeapLimitBytes > 0) {
    parts.push(`${Math.round(signals.jsHeapLimitBytes / MB)} MB JS heap limit`);
  }
  return parts.join(' · ');
}

export function classifyGenericDeviceCapability<
  TDefinition extends { tier: DeviceCapabilityTierNumber } = GenericDeviceTierDefinition,
>(
  signals: DeviceHardwareSignals,
  tierMap?: Record<DeviceCapabilityTierNumber, TDefinition>
): GenericDeviceCapabilityAssessment<TDefinition> {
  const formFactor = inferDeviceFormFactor(signals);
  const ramGb =
    signals.deviceMemoryGb !== null && Number.isFinite(signals.deviceMemoryGb)
      ? signals.deviceMemoryGb
      : null;
  const cores =
    signals.hardwareConcurrency !== null && Number.isFinite(signals.hardwareConcurrency)
      ? signals.hardwareConcurrency
      : null;
  const heapMb =
    signals.jsHeapLimitBytes !== null && Number.isFinite(signals.jsHeapLimitBytes)
      ? signals.jsHeapLimitBytes / MB
      : null;
  const ua = signals.userAgent || '';

  let tier: DeviceCapabilityTierNumber;
  let confidence: 'measured' | 'estimated' =
    ramGb !== null || heapMb !== null ? 'measured' : 'estimated';

  if (formFactor === 'desktop') {
    if ((ramGb !== null && ramGb <= 1) || (heapMb !== null && heapMb < 130)) {
      tier = 1;
    } else if ((ramGb !== null && ramGb <= 2) || (heapMb !== null && heapMb < 280)) {
      tier = 2;
    } else if (ramGb !== null && ramGb <= 4 && cores !== null && cores <= 2) {
      tier = 3;
    } else {
      tier = 5;
    }
  } else if (formFactor === 'tablet') {
    const iosMajor = parseIosMajorVersion(ua);
    const androidMajor = parseAndroidMajorVersion(ua);
    if (ramGb !== null) {
      if (ramGb <= 1) tier = 1;
      else if (ramGb <= 3) tier = 2;
      else if (ramGb < 6) tier = 3;
      else tier = 4;
    } else if (iosMajor !== null) {
      if (iosMajor <= 10 || (cores !== null && cores <= 1)) tier = 1;
      else if (iosMajor <= 13 || (cores !== null && cores <= 2)) tier = 2;
      else if (iosMajor <= 15 || (cores !== null && cores <= 4)) tier = 3;
      else tier = 4;
    } else if (androidMajor !== null) {
      if (androidMajor <= 6 || (cores !== null && cores <= 2)) tier = 1;
      else if (androidMajor <= 9 || (cores !== null && cores <= 4)) tier = 2;
      else if (androidMajor <= 12 || (cores !== null && cores <= 6)) tier = 3;
      else tier = 4;
    } else if (cores !== null) {
      if (cores <= 2) tier = 1;
      else if (cores <= 4) tier = 2;
      else if (cores <= 6) tier = 3;
      else tier = 4;
    } else {
      tier = 3;
    }

    if (heapMb !== null) {
      if (heapMb < 130) tier = 1;
      else if (heapMb < 300 && tier > 2) tier = 2;
      else if (heapMb < 650 && tier > 3) tier = 3;
    }
  } else {
    if (ramGb !== null) {
      if (ramGb <= 1) tier = 1;
      else if (ramGb <= 3) tier = 2;
      else if (ramGb < 6) tier = 3;
      else tier = 4;
    } else {
      confidence = heapMb !== null ? 'measured' : 'estimated';
      const iosMajor = parseIosMajorVersion(ua);
      const androidMajor = parseAndroidMajorVersion(ua);
      const minPx =
        signals.screenWidthPx !== null && signals.screenHeightPx !== null
          ? Math.min(signals.screenWidthPx, signals.screenHeightPx)
          : null;
      const dpr = signals.devicePixelRatio ?? null;

      if (iosMajor !== null) {
        if (iosMajor <= 10 || (cores !== null && cores <= 1)) {
          tier = 1;
        } else if (
          iosMajor <= 13 ||
          (cores !== null && cores <= 2) ||
          (minPx !== null && minPx <= 375 && dpr !== null && dpr <= 2 && iosMajor <= 15)
        ) {
          tier = 2;
        } else if (
          iosMajor === 14 ||
          (cores !== null && cores <= 4) ||
          (minPx !== null && minPx <= 375 && dpr !== null && dpr <= 2)
        ) {
          tier = 3;
        } else {
          tier = 4;
        }
      } else if (androidMajor !== null) {
        if (androidMajor <= 6 || (cores !== null && cores <= 2)) tier = 1;
        else if (androidMajor <= 9 || (cores !== null && cores <= 4)) tier = 2;
        else if (androidMajor <= 11 || (cores !== null && cores <= 6)) tier = 3;
        else tier = 4;
      } else if (cores !== null) {
        if (cores <= 2) tier = 1;
        else if (cores <= 4) tier = 2;
        else if (cores <= 6) tier = 3;
        else tier = 4;
      } else {
        tier = 3;
      }
    }

    if (heapMb !== null) {
      if (heapMb < 130) tier = 1;
      else if (heapMb < 300 && tier > 2) tier = 2;
      else if (heapMb < 650 && tier > 3) tier = 3;
    }
  }

  const resolvedMap = (tierMap ?? GENERIC_DEVICE_CAPABILITY_TIERS) as Record<
    DeviceCapabilityTierNumber,
    TDefinition
  >;
  const definition = resolvedMap[tier];

  return {
    tier,
    definition,
    formFactor,
    confidence,
    signalSummary: formatHardwareSignalSummary(signals, formFactor),
    signals,
    shouldApplyLowMemoryHandling: tier <= 2,
  };
}

export function evaluateGenericWorkloadForTier(
  totalRecords: number,
  assessment: { definition: { maxRecommendedRecords: number | null; shortLabel: string } },
  options?: {
    overLimitAdvice?: string;
    approachingLimitAdvice?: string;
  }
): GenericWorkloadEvaluation {
  const safeTotal = Math.max(0, Math.round(Number(totalRecords) || 0));
  const limit = assessment.definition.maxRecommendedRecords;
  if (limit === null || limit <= 0) {
    return {
      totalRecords: safeTotal,
      maxRecommendedRecords: null,
      utilizationPercent: null,
      status: 'ok',
      guidance: null,
    };
  }

  const pct = Math.min(999, Math.round((safeTotal / limit) * 100));
  if (safeTotal > limit) {
    return {
      totalRecords: safeTotal,
      maxRecommendedRecords: limit,
      utilizationPercent: pct,
      status: 'over_limit',
      guidance:
        options?.overLimitAdvice ||
        `Local database size (${safeTotal.toLocaleString('en-US')} records) exceeds this ${assessment.definition.shortLabel} device's ~${limit.toLocaleString('en-US')}-record comfort limit. Enable Compact media, minimize embedded attachment images, and keep recent backups exported.`,
    };
  }
  if (safeTotal >= Math.round(limit * 0.75)) {
    return {
      totalRecords: safeTotal,
      maxRecommendedRecords: limit,
      utilizationPercent: pct,
      status: 'approaching_limit',
      guidance:
        options?.approachingLimitAdvice ||
        `Local database (${safeTotal.toLocaleString('en-US')} / ~${limit.toLocaleString('en-US')} recommended records) is approaching this device's memory ceiling (${pct}%). Compact photo optimization is recommended.`,
    };
  }
  return {
    totalRecords: safeTotal,
    maxRecommendedRecords: limit,
    utilizationPercent: pct,
    status: 'ok',
    guidance: null,
  };
}

export type OptionalBrowserFeatureKey =
  | 'wasm'
  | 'worker'
  | 'opfs'
  | 'directoryPicker'
  | 'persistStorage'
  | 'clipboard'
  | 'webShare'
  | 'webp';

export interface BrowserFeatureSignals {
  userAgent: string;
  /** Touch points, needed to read an iPadOS 13+ "Macintosh" user agent correctly. */
  maxTouchPoints?: number;
  /** True when the page runs as an installed app (display-mode standalone or a native shell). */
  displayModeStandalone?: boolean;
  /** True when the page runs inside a native container (Android/iOS/desktop shell). */
  nativeShell?: boolean;
  /** `navigator.userAgentData.brands`, when the browser exposes client hints. */
  brandHints?: ReadonlyArray<{ brand: string; version: string }> | null;
  /** `navigator.userAgentData.platform`, when the browser exposes client hints. */
  brandPlatform?: string | null;
  /** Brave exposes `navigator.brave` while reporting a plain Chrome user agent. */
  braveHint?: boolean;
  promiseSupported: boolean;
  indexedDbSupported: boolean;
  wasmSupported: boolean;
  moduleWorkerSupported: boolean;
  opfsSupported: boolean;
  directoryPickerSupported: boolean;
  persistStorageSupported: boolean;
  clipboardWriteSupported: boolean;
  webShareFilesSupported: boolean;
  webpEncodeSupported: boolean;
  createImageBitmapSupported: boolean;
  workerRuntimeDisabled?: boolean;
}

export interface UnavailableBrowserFeature {
  key: OptionalBrowserFeatureKey;
  label: string;
  reason: string;
  fallback: string;
}

export interface BrowserCompatibilityAssessment {
  isOutdatedBrowser: boolean;
  /** Version evidence only (browser/OS majors); capability gaps live in `unavailableFeatures`. */
  outdatedReasons: string[];
  wasmFallbackActive: boolean;
  shouldConfirmHeavyZipExport: boolean;
  heavyZipCautionReason: string | null;
  signals: BrowserFeatureSignals;
  unavailableFeatures: UnavailableBrowserFeature[];
}

export interface HeavyZipExportGate {
  requiresConfirmation: boolean;
  title: string;
  body: string;
  advice: string;
}

function parseBrowserEngineMajors(ua: string): {
  chromeMajor: number | null;
  firefoxMajor: number | null;
  safariMajor: number | null;
  iosMajor: number | null;
  androidMajor: number | null;
} {
  const iosMajor = parseIosMajorVersion(ua);
  const androidMajor = parseAndroidMajorVersion(ua);

  const fxMatch = ua.match(/firefox\/(\d+)/i);
  const firefoxMajor = fxMatch ? Number(fxMatch[1]) : null;

  const crMatch = ua.match(/(?:chrome|crios|edg|edga|edgios)\/(\d+)/i);
  const chromeMajor = crMatch ? Number(crMatch[1]) : null;

  const isSafariLike =
    /safari/i.test(ua) && !/chrome|crios|chromium|edg|edga|edgios|fxios|firefox|opr\//i.test(ua);
  const sfMatch = isSafariLike ? ua.match(/version\/(\d+)/i) : null;
  const safariMajor = sfMatch ? Number(sfMatch[1]) : null;

  return {
    chromeMajor: chromeMajor !== null && Number.isFinite(chromeMajor) ? chromeMajor : null,
    firefoxMajor: firefoxMajor !== null && Number.isFinite(firefoxMajor) ? firefoxMajor : null,
    safariMajor: safariMajor !== null && Number.isFinite(safariMajor) ? safariMajor : null,
    iosMajor,
    androidMajor,
  };
}

export function assessGenericBrowserCompatibility(
  signals: BrowserFeatureSignals,
  deviceTier: DeviceCapabilityTierNumber
): BrowserCompatibilityAssessment {
  const ua = signals.userAgent || '';
  const { chromeMajor, firefoxMajor, safariMajor, iosMajor, androidMajor } =
    parseBrowserEngineMajors(ua);

  const outdatedReasons: string[] = [];

  if (iosMajor !== null && iosMajor < 15) {
    outdatedReasons.push(`Older iOS version (iOS ${iosMajor}) with tighter WebKit limits`);
  }
  if (safariMajor !== null && safariMajor < 15) {
    outdatedReasons.push(`Older Safari engine (Safari ${safariMajor})`);
  }
  if (chromeMajor !== null && chromeMajor < 95) {
    outdatedReasons.push(`Older Chromium-based browser (v${chromeMajor})`);
  }
  if (firefoxMajor !== null && firefoxMajor < 102) {
    outdatedReasons.push(`Older Firefox version (v${firefoxMajor})`);
  }
  if (androidMajor !== null && androidMajor < 10) {
    outdatedReasons.push(`Older Android WebView/OS (Android ${androidMajor})`);
  }
  // A feature gap is not age. iOS Safari cannot encode WebP from a canvas on any version (the
  // type is silently ignored and PNG comes back), and a missing `createImageBitmap` says the same
  // about the engine, not the calendar — so both stay in `unavailableFeatures`, where the capability
  // card names the fallback, and never raise "Older Browser Compatibility Mode" on a current phone.
  const isOutdatedBrowser = outdatedReasons.length > 0;
  const wasmFallbackActive = !signals.wasmSupported;
  const workerFallbackActive =
    !signals.moduleWorkerSupported || Boolean(signals.workerRuntimeDisabled);

  const unavailableFeatures: UnavailableBrowserFeature[] = [];

  if (!signals.wasmSupported) {
    unavailableFeatures.push({
      key: 'wasm',
      label: 'WebAssembly SQLite Engine',
      reason: 'WebAssembly is disabled or unsupported in this browser environment.',
      fallback: 'Running safely in IndexedDB JSON mode; use Timestamped Backup (.JSON).',
    });
  }
  if (workerFallbackActive) {
    unavailableFeatures.push({
      key: 'worker',
      label: 'Background Archive Worker',
      reason: 'Background module Web Workers are unavailable or blocked here.',
      fallback: 'Processing archives asynchronously on the main browser tab thread.',
    });
  }
  if (!signals.opfsSupported) {
    unavailableFeatures.push({
      key: 'opfs',
      label: 'OPFS On-Device Vault',
      reason: 'Origin Private File System storage is unsupported in this browser version.',
      fallback: 'Retaining rolling fallback snapshots inside IndexedDB instead.',
    });
  }
  if (!signals.directoryPickerSupported) {
    unavailableFeatures.push({
      key: 'directoryPicker',
      label: 'Direct Local Folder Picker',
      reason: 'Direct folder access (showDirectoryPicker) is unsupported in this browser.',
      fallback: 'Use Share / Export Worker Delta and Timestamped Backup (.JSON) files instead.',
    });
  }
  if (!signals.persistStorageSupported) {
    unavailableFeatures.push({
      key: 'persistStorage',
      label: 'Persistent Storage Lock',
      reason: 'Manual persistent storage locking is not exposed by this browser.',
      fallback: 'Storage eviction protection is managed automatically by your browser/OS.',
    });
  }
  if (!signals.clipboardWriteSupported) {
    unavailableFeatures.push({
      key: 'clipboard',
      label: 'One-Tap Clipboard Access',
      reason: 'Programmatic clipboard access is blocked or unsupported in this context.',
      fallback: 'Download the text/Markdown report file or copy from the inline text box.',
    });
  }
  if (!signals.webShareFilesSupported) {
    unavailableFeatures.push({
      key: 'webShare',
      label: 'Native Share Sheet (Files)',
      reason: 'Native file sharing is unavailable on this browser.',
      fallback: 'Buttons automatically trigger a standard file download instead.',
    });
  }
  if (!signals.webpEncodeSupported) {
    unavailableFeatures.push({
      key: 'webp',
      label: 'WebP Photo Compression',
      reason: 'Canvas WebP encoding is unavailable on this browser version.',
      fallback: 'Automatically compressing photos to compatible JPEG format.',
    });
  }

  const shouldConfirmHeavyZipExport =
    deviceTier === 1 || isOutdatedBrowser || workerFallbackActive;

  let heavyZipCautionReason: string | null = null;
  if (shouldConfirmHeavyZipExport) {
    if (deviceTier === 1 && isOutdatedBrowser) {
      heavyZipCautionReason =
        'You appear to be on a lower-memory (Tier 1) device with an older browser version, so building a compressed .ZIP photo archive may run out of memory and close the tab.';
    } else if (deviceTier === 1) {
      heavyZipCautionReason =
        'This Tier 1 device has very limited memory (≤1 GB RAM), so building a compressed .ZIP archive with photos may exhaust tab memory.';
    } else if (isOutdatedBrowser) {
      heavyZipCautionReason =
        'You appear to be using an older browser version, where building large compressed .ZIP photo archives is more likely to run out of memory.';
    } else {
      heavyZipCautionReason =
        'Background archive Workers are unavailable in this browser, so .ZIP compression runs inside the main page tab and may struggle on large photo sets.';
    }
  }

  return {
    isOutdatedBrowser,
    outdatedReasons,
    wasmFallbackActive,
    shouldConfirmHeavyZipExport,
    heavyZipCautionReason,
    signals,
    unavailableFeatures,
  };
}

export function getGenericHeavyZipExportGate(
  assessment: { tier: DeviceCapabilityTierNumber },
  browserCompat: BrowserCompatibilityAssessment,
  options?: {
    datasetLabel?: string;
    jsonBackupLabel?: string;
  }
): HeavyZipExportGate {
  const requiresConfirmation =
    assessment.tier === 1 || browserCompat.shouldConfirmHeavyZipExport;

  if (!requiresConfirmation) {
    return {
      requiresConfirmation: false,
      title: '',
      body: '',
      advice: '',
    };
  }

  const datasetLabel = options?.datasetLabel || 'records';
  const jsonBackupLabel = options?.jsonBackupLabel || 'Timestamped Backup (.JSON)';

  return {
    requiresConfirmation: true,
    title: 'Memory Caution for Older or Lower-Memory Device',
    body:
      browserCompat.heavyZipCautionReason ||
      'Your device or browser may have limited memory for building large compressed .ZIP files.',
    advice: `You can still try creating the .ZIP archive below. If it fails or reloads the page, please use ${jsonBackupLabel} instead — it safely backs up your ${datasetLabel} using much less memory because of your older device or browser.`,
  };
}

/* ─────────────────────────────────────────────────────────────────────────────
 * Browser identity, per-platform runtime surfaces and constructive guidance.
 *
 * Why this exists: "Firefox" is not one runtime. Firefox on Android installs from its own menu and
 * never fires an in-page install prompt; Firefox on iPhone is Apple's WebKit and cannot add a web
 * app to the Home Screen; Firefox on a computer has no manifest install at all and no folder
 * picker. A single `isOutdatedBrowser` flag cannot tell a user any of that, so identity is parsed
 * first (brand × platform × engine) and the guidance is resolved from the resulting surface.
 * ──────────────────────────────────────────────────────────────────────────── */

export type BrowserEngineFamily = 'chromium' | 'gecko' | 'webkit' | 'unknown';

export type BrowserPlatformId =
  | 'ios'
  | 'ipados'
  | 'android'
  | 'windows'
  | 'macos'
  | 'linux'
  | 'chromeos'
  | 'unknown';

export type BrowserBrandId =
  | 'chrome'
  | 'edge'
  | 'opera'
  | 'brave'
  | 'samsung-internet'
  | 'firefox'
  | 'safari'
  | 'ios-other'
  | 'android-webview'
  | 'in-app-browser'
  | 'native-shell'
  | 'unknown';

export type BrowserRuntimeSurfaceId =
  | 'chrome-desktop'
  | 'chrome-android'
  | 'other-chromium-android'
  | 'samsung-internet-android'
  | 'firefox-desktop'
  | 'firefox-android'
  | 'safari-macos'
  | 'safari-ios'
  | 'ios-third-party'
  | 'android-webview'
  | 'in-app-browser'
  | 'android-apk'
  | 'native-shell'
  | 'unknown-browser';

export type BrowserSupportLevel = 'best' | 'good' | 'limited' | 'not-recommended';

export type BrowserInstallPathKind =
  | 'in-page-prompt'
  | 'browser-menu'
  | 'ios-share-sheet'
  | 'macos-add-to-dock'
  | 'native-app'
  | 'already-installed'
  | 'cannot-install';

export interface BrowserRuntimeSignals {
  userAgent: string;
  maxTouchPoints?: number;
  displayModeStandalone?: boolean;
  nativeShell?: boolean;
  brandHints?: ReadonlyArray<{ brand: string; version: string }> | null;
  brandPlatform?: string | null;
  braveHint?: boolean;
  opfsSupported?: boolean;
  directoryPickerSupported?: boolean;
  webShareFilesSupported?: boolean;
  persistStorageSupported?: boolean;
  wasmSupported?: boolean;
  moduleWorkerSupported?: boolean;
  webpEncodeSupported?: boolean;
  workerRuntimeDisabled?: boolean;
}

export interface BrowserIdentity {
  brand: BrowserBrandId;
  brandLabel: string;
  /** The browser's own major version (`CriOS/126` → 126), when its user agent carries one. */
  brandVersionMajor: number | null;
  engine: BrowserEngineFamily;
  /** The rendering engine's major version; on iOS this is the system version, not the brand's. */
  engineVersionMajor: number | null;
  platform: BrowserPlatformId;
  platformLabel: string;
  surfaceId: BrowserRuntimeSurfaceId;
  isMobile: boolean;
  isInstalled: boolean;
  isEmbedded: boolean;
  confidence: 'measured' | 'estimated';
  signalSummary: string;
}

export interface BrowserNextAction {
  label: string;
  detail: string;
}

export interface BrowserRuntimeSurfaceProfile {
  id: BrowserRuntimeSurfaceId;
  label: string;
  engine: BrowserEngineFamily | 'native';
  support: BrowserSupportLevel;
  supportLabel: string;
  installKind: BrowserInstallPathKind;
  installTitle: string;
  installSteps: string[];
  nextActions: BrowserNextAction[];
  storageDurability: 'strong' | 'moderate' | 'fragile';
  storageNote: string;
  strengths: string[];
  limits: string[];
  runsAppAs: string;
}

export type BrowserRuntimeStatus = 'ready' | 'workable' | 'act-now';

export interface BrowserRuntimeReport {
  identity: BrowserIdentity;
  surface: BrowserRuntimeSurfaceProfile;
  status: BrowserRuntimeStatus;
  statusLabel: string;
  headline: string;
  worksNow: string[];
  limitsNow: string[];
  install: { title: string; steps: string[] } | null;
  nextActions: BrowserNextAction[];
  recommendedSurface: BrowserRuntimeSurfaceProfile | null;
  recommendationNote: string | null;
  alternatives: BrowserRuntimeSurfaceProfile[];
  platformNote: string | null;
}

const BROWSER_ENGINE_LABELS: Record<BrowserEngineFamily, string> = {
  chromium: 'Chromium',
  gecko: 'Gecko',
  webkit: 'WebKit',
  unknown: 'unidentified',
};

const BROWSER_PLATFORM_LABELS: Record<BrowserPlatformId, string> = {
  ios: 'iPhone',
  ipados: 'iPad',
  android: 'Android',
  windows: 'Windows',
  macos: 'macOS',
  linux: 'Linux',
  chromeos: 'ChromeOS',
  unknown: 'unknown platform',
};

const BROWSER_SUPPORT_LABELS: Record<BrowserSupportLevel, string> = {
  best: 'Best available',
  good: 'Works well',
  limited: 'Works with limits',
  'not-recommended': 'Not recommended',
};

const IN_APP_BROWSER_TOKENS =
  /\b(FBAN|FBAV|FB_IAB|Instagram|Line|MicroMessenger|Twitter|Snapchat|TikTok|BytedanceWebview|Pinterest|GSA)/i;

function detectBrowserPlatform(
  rawUserAgent: string,
  maxTouchPoints: number,
  brandPlatform: string | null
): BrowserPlatformId {
  // User agents spell platforms with capitals ("Android", "iPad"); compare in one case only.
  const ua = rawUserAgent.toLowerCase();
  const hinted = (brandPlatform || '').toLowerCase();
  if (/android/.test(hinted)) return 'android';
  if (/ipados|ipad/.test(hinted)) return 'ipados';
  if (/^ios$/.test(hinted)) return maxTouchPoints > 1 ? 'ipados' : 'ios';
  if (/chrome ?os|cros/.test(hinted)) return 'chromeos';
  if (/windows/.test(hinted)) return 'windows';
  if (/mac ?os|macos/.test(hinted)) return maxTouchPoints > 1 ? 'ipados' : 'macos';
  if (/linux/.test(hinted)) return 'linux';

  if (/ipad/.test(ua)) return 'ipados';
  if (/iphone|ipod/.test(ua)) return 'ios';
  if (/android/.test(ua)) return 'android';
  if (/cros/.test(ua)) return 'chromeos';
  if (/windows nt|windows phone/.test(ua)) return 'windows';
  // iPadOS 13+ reports a desktop "Macintosh" user agent; touch points are the only tell.
  if (/macintosh/.test(ua)) return maxTouchPoints > 1 ? 'ipados' : 'macos';
  if (/x11|linux/.test(ua)) return 'linux';
  return 'unknown';
}

function detectBrowserBrand(options: {
  ua: string;
  platform: BrowserPlatformId;
  hints: ReadonlyArray<{ brand: string; version: string }> | null;
  braveHint: boolean;
  nativeShell: boolean;
}): BrowserBrandId {
  const { platform, hints, braveHint, nativeShell } = options;
  const ua = options.ua.toLowerCase();
  if (nativeShell) return 'native-shell';
  // Android WebView is a distinct runtime from a social app's in-app browser: it can be a real
  // host (a wallet, a launcher) that keeps the page alive, but it still cannot install the app.
  if (/android/i.test(ua) && /;\s*wv\)/i.test(ua)) return 'android-webview';
  if (IN_APP_BROWSER_TOKENS.test(ua)) return 'in-app-browser';
  if (/samsungbrowser\//i.test(ua)) return 'samsung-internet';
  if (/\bedg(a|ios)?\//i.test(ua)) return 'edge';
  if (/opr\/|opios\/|opera mini|opera mobi/i.test(ua)) return 'opera';
  if (/firefox\/|fxios\//i.test(ua)) return 'firefox';
  if (braveHint) return 'brave';

  const hintedBrands = (hints || []).map((entry) => entry.brand.toLowerCase());
  if (hintedBrands.some((name) => name.includes('brave'))) return 'brave';
  if (hintedBrands.some((name) => name.includes('edge'))) return 'edge';
  if (hintedBrands.some((name) => name.includes('opera'))) return 'opera';
  if (hintedBrands.some((name) => name.includes('samsung'))) return 'samsung-internet';

  const isIosLike = platform === 'ios' || platform === 'ipados';
  const safariShell = /safari/i.test(ua) && /version\//i.test(ua);
  // Every iOS browser runs WebKit, but the brand still decides the install instructions: Chrome on
  // iOS adds a Home Screen icon of its own, and the card should name it rather than "an iOS browser".
  if (isIosLike) {
    if (/crios\//i.test(ua)) return 'chrome';
    // DuckDuckGo's iOS browser carries a full Safari user agent plus its own token; reading it as
    // Safari would tell a keeper to use the browser they are already in, under the wrong name.
    if (/duckduckgo\//i.test(ua)) return 'ios-other';
    return safariShell ? 'safari' : 'ios-other';
  }
  if (/crios\//i.test(ua)) return 'chrome';
  if (/chrome\/|chromium\//i.test(ua)) return 'chrome';
  if (safariShell) return 'safari';
  return 'unknown';
}

const BROWSER_BRAND_LABELS: Record<BrowserBrandId, string> = {
  chrome: 'Chrome',
  edge: 'Edge',
  opera: 'Opera',
  brave: 'Brave',
  'samsung-internet': 'Samsung Internet',
  firefox: 'Firefox',
  safari: 'Safari',
  'ios-other': 'an iOS browser',
  'android-webview': 'Android WebView',
  'in-app-browser': 'an in-app browser',
  'native-shell': 'the installed app shell',
  unknown: 'an unrecognised browser',
};

function parseBrowserEngineMajor(
  ua: string,
  brand: BrowserBrandId,
  engine: BrowserEngineFamily,
  platform: BrowserPlatformId
): number | null {
  if (engine === 'chromium') {
    const match = ua.match(/(?:chrome|crios|chromium|edg|edga|edgios|opr|opios|samsungbrowser)\/(\d+)/i);
    const value = match ? Number(match[1]) : null;
    return value !== null && Number.isFinite(value) ? value : null;
  }
  if (engine === 'gecko') {
    const match = ua.match(/firefox\/(\d+)/i);
    const value = match ? Number(match[1]) : null;
    return value !== null && Number.isFinite(value) ? value : null;
  }
  if (engine === 'webkit') {
    if (platform === 'ios' || platform === 'ipados') {
      // iPadOS 13+ sends a desktop "Macintosh" user agent with no `OS 17_5` token, so the WebKit
      // version has to come from `Version/17.5` there; without it the identity reads "Safari · iPad".
      const iosVersion = parseIosMajorVersion(ua);
      if (iosVersion !== null) return iosVersion;
      const desktopVersion = ua.match(/version\/(\d+)/i);
      const fallback = desktopVersion ? Number(desktopVersion[1]) : null;
      return fallback !== null && Number.isFinite(fallback) ? fallback : null;
    }
    const match = brand === 'safari' ? ua.match(/version\/(\d+)/i) : null;
    const value = match ? Number(match[1]) : null;
    return value !== null && Number.isFinite(value) ? value : null;
  }
  return null;
}

/**
 * The browser's own major version, read from the token that names its brand.
 *
 * Separate from `parseBrowserEngineMajor` on purpose: on iOS the engine version is the system
 * version, so Chrome 126 on iOS 17 is brand 126 and engine 17, and a single number cannot say both.
 */
/**
 * The version a client hint reports for this brand, when the user agent does not spell one.
 *
 * Chrome's UA-reduction drops its own version early, and Brave always shows a Chrome user agent;
 * `navigator.userAgentData.brands` is the only place either number appears.
 */
function brandVersionFromHints(
  brand: BrowserBrandId,
  hints: ReadonlyArray<{ brand: string; version: string }> | null
): number | null {
  const needle = brand === 'samsung-internet' ? 'samsung' : brand;
  const match = (hints ?? []).find((entry) => entry.brand.toLowerCase().includes(needle));
  if (!match) return null;
  const value = Number.parseInt(match.version, 10);
  return Number.isFinite(value) ? value : null;
}

function parseBrandVersionMajor(ua: string, brand: BrowserBrandId): number | null {
  const tokens: Partial<Record<BrowserBrandId, RegExp>> = {
    chrome: /(?:chrome|crios)\/(\d+)/i,
    edge: /edg(?:a|ios)?\/(\d+)/i,
    opera: /(?:opr|opios)\/(\d+)/i,
    firefox: /(?:firefox|fxios)\/(\d+)/i,
    'samsung-internet': /samsungbrowser\/(\d+)/i,
    safari: /version\/(\d+)/i,
  };
  const pattern = tokens[brand];
  if (!pattern) return null;
  const match = ua.match(pattern);
  if (!match) return null;
  const value = Number(match[1]);
  return Number.isFinite(value) ? value : null;
}

export function resolveBrowserRuntimeSurfaceId(
  identity: Pick<BrowserIdentity, 'brand' | 'platform' | 'isInstalled'>
): BrowserRuntimeSurfaceId {
  const { brand, platform, isInstalled } = identity;
  if (brand === 'native-shell') return 'native-shell';
  if (brand === 'in-app-browser') return 'in-app-browser';
  if (brand === 'android-webview') return 'android-webview';
  if (platform === 'ios' || platform === 'ipados') {
    return brand === 'safari' ? 'safari-ios' : 'ios-third-party';
  }
  if (platform === 'android') {
    if (brand === 'samsung-internet') return 'samsung-internet-android';
    if (brand === 'firefox') return 'firefox-android';
    if (brand === 'chrome') return 'chrome-android';
    if (brand === 'edge' || brand === 'opera' || brand === 'brave' || brand === 'ios-other') {
      return 'other-chromium-android';
    }
    return isInstalled ? 'android-apk' : 'other-chromium-android';
  }
  if (brand === 'firefox') return 'firefox-desktop';
  if (brand === 'safari') return 'safari-macos';
  if (platform === 'windows' || platform === 'macos' || platform === 'linux' || platform === 'chromeos') {
    return 'chrome-desktop';
  }
  return 'unknown-browser';
}

export function detectBrowserIdentity(signals: BrowserRuntimeSignals): BrowserIdentity {
  const ua = signals.userAgent || '';
  const maxTouchPoints = typeof signals.maxTouchPoints === 'number' ? signals.maxTouchPoints : 0;
  const platform = detectBrowserPlatform(ua, maxTouchPoints, signals.brandPlatform ?? null);
  const nativeShell = signals.nativeShell === true;
  const brand = detectBrowserBrand({
    ua,
    platform,
    hints: signals.brandHints ?? null,
    braveHint: signals.braveHint === true,
    nativeShell,
  });

  let engine: BrowserEngineFamily;
  if (platform === 'ios' || platform === 'ipados') {
    // Every browser shipped on iOS/iPadOS runs Apple's WebKit, including Chrome and Firefox.
    engine = 'webkit';
  } else if (brand === 'firefox') {
    engine = 'gecko';
  } else if (brand === 'safari' || brand === 'ios-other') {
    engine = 'webkit';
  } else if (brand === 'unknown') {
    engine = /applewebkit/i.test(ua) && !/chrome|crios/i.test(ua)
      ? 'webkit'
      : /gecko\/|firefox/i.test(ua)
        ? 'gecko'
        : /chrome|chromium/i.test(ua)
          ? 'chromium'
          : 'unknown';
  } else {
    engine = 'chromium';
  }

  const engineVersionMajor = parseBrowserEngineMajor(ua, brand, engine, platform);
  const brandVersionMajor =
    parseBrandVersionMajor(ua, brand) ?? brandVersionFromHints(brand, signals.brandHints ?? null);
  const isMobile = platform === 'ios' || platform === 'ipados' || platform === 'android';
  const isInstalled = nativeShell || signals.displayModeStandalone === true;
  const surfaceId = resolveBrowserRuntimeSurfaceId({ brand, platform, isInstalled });
  const brandLabel = BROWSER_BRAND_LABELS[brand];
  const platformLabel = BROWSER_PLATFORM_LABELS[platform];
  const versionLabel = brandVersionMajor !== null ? ` ${brandVersionMajor}` : '';
  // Only name the engine version when it is not the same number the brand already carries; that is
  // what keeps "Chrome 126 · iPhone · WebKit 17" readable and "Chrome 126 · Windows · Chromium" short.
  const engineVersionLabel =
    engineVersionMajor !== null && engineVersionMajor !== brandVersionMajor
      ? ` ${engineVersionMajor}`
      : '';

  return {
    brand,
    brandLabel,
    brandVersionMajor,
    engine,
    engineVersionMajor,
    platform,
    platformLabel,
    surfaceId,
    isMobile,
    isInstalled,
    isEmbedded: brand === 'in-app-browser' || brand === 'android-webview',
    confidence: brand === 'unknown' && platform === 'unknown' ? 'estimated' : 'measured',
    signalSummary: `${brandLabel}${versionLabel} · ${platformLabel} · ${BROWSER_ENGINE_LABELS[engine]}${engineVersionLabel}`,
  };
}

function surfaceProfile(
  profile: Omit<BrowserRuntimeSurfaceProfile, 'supportLabel'>
): BrowserRuntimeSurfaceProfile {
  return { ...profile, supportLabel: BROWSER_SUPPORT_LABELS[profile.support] };
}

export const BROWSER_RUNTIME_SURFACES: Record<
  BrowserRuntimeSurfaceId,
  BrowserRuntimeSurfaceProfile
> = {
  'chrome-desktop': surfaceProfile({
    id: 'chrome-desktop',
    label: 'Chrome, Edge, Brave or Opera on a computer',
    engine: 'chromium',
    support: 'best',
    installKind: 'in-page-prompt',
    installTitle: 'Install from the address bar',
    installSteps: [
      'Open the app in Chrome or Edge.',
      'Use the install icon in the address bar, or menu → Apps → Install this site as an app.',
      'Launch it from the taskbar, Dock or applications list; it opens in a standalone app frame.',
    ],
    nextActions: [
      {
        label: 'Connect a backup folder',
        detail:
          'Direct folder access lets the app write backups straight into a folder you choose.',
      },
    ],
    storageDurability: 'strong',
    storageNote:
      'Installed Chromium apps get durable origin storage and can hold a persistent-storage lock.',
    strengths: ['Install prompt and a standalone app frame', 'Direct folder access for backup sync'],
    limits: [],
    runsAppAs:
      'Full speed: WebAssembly SQLite, OPFS vault, folder backups, share and download exports.',
  }),
  'safari-macos': surfaceProfile({
    id: 'safari-macos',
    label: 'Safari on a Mac',
    engine: 'webkit',
    support: 'good',
    installKind: 'macos-add-to-dock',
    installTitle: 'Add to Dock (Safari 17 or later)',
    installSteps: [
      'Open the app in Safari.',
      'Choose File → Add to Dock (or Share → Add to Dock).',
      'Launch it from the Dock; it keeps its own frame and storage.',
    ],
    nextActions: [
      {
        label: 'Use file exports instead of a folder',
        detail:
          'Safari has no direct folder picker, so backups download or save through the system dialog.',
      },
    ],
    storageDurability: 'moderate',
    storageNote:
      'Safari can evict site data under disk pressure; a Dock install plus a recent export is the safety net.',
    strengths: ['OPFS vault and WebAssembly SQLite (Safari 16.4+)', 'Add to Dock gives a standalone frame'],
    limits: ['No direct folder picker, so no live Backup Sync Folder', 'Eviction risk without a Dock install'],
    runsAppAs: 'Full SQLite and vault support; backups move through files rather than a synced folder.',
  }),
  'firefox-desktop': surfaceProfile({
    id: 'firefox-desktop',
    label: 'Firefox on a computer',
    engine: 'gecko',
    support: 'limited',
    installKind: 'cannot-install',
    installTitle: 'No in-page install on Firefox',
    installSteps: [
      'Firefox does not fire an install prompt and has no manifest install on macOS or Linux.',
      'On Windows, Firefox 143 or later can pin the site to the taskbar.',
      'For a standalone install, open the app once in Chrome, Edge or Safari on a Mac.',
    ],
    nextActions: [
      {
        label: 'Keep a file backup',
        detail:
          'Use Timestamped Backup (.JSON) or a .ZIP export; Firefox has no folder picker for a sync folder.',
      },
    ],
    storageDurability: 'moderate',
    storageNote:
      'Firefox storage is durable but is cleared with site data, and there is no installed copy to protect it.',
    strengths: ['Full WebAssembly SQLite and OPFS support', 'Tracking protection keeps the app fully local'],
    limits: [
      'No install prompt and no standalone frame (except Windows taskbar pinning)',
      'No File System Access folder picker',
      'No Web Share on desktop',
    ],
    runsAppAs: 'Works fully in a tab; no installed app and no live backup folder.',
  }),
  'chrome-android': surfaceProfile({
    id: 'chrome-android',
    label: 'Chrome on Android',
    engine: 'chromium',
    support: 'best',
    installKind: 'in-page-prompt',
    installTitle: 'Install from Chrome',
    installSteps: [
      'Open the app in Chrome.',
      'Tap the install prompt, or menu → Add to Home screen → Install.',
      'Launch it from the Home Screen or app drawer; Chrome installs a real Web App (WebAPK), not a bookmark.',
    ],
    nextActions: [
      {
        label: 'Install before you rely on it',
        detail:
          'Android clears site data under storage pressure; an installed Web App is far less likely to lose it.',
      },
      {
        label: 'Keep a .ZIP or .JSON backup',
        detail: 'An export is the only copy that survives an uninstall or a cleared browser.',
      },
    ],
    storageDurability: 'moderate',
    storageNote:
      'A WebAPK install plus a persistent-storage grant makes eviction unlikely, though not impossible.',
    strengths: ['Real installable Web App with its own icon', 'Full WebAssembly SQLite and OPFS vault'],
    limits: [
      'No direct folder picker on Android',
      'Storage is lost if the installed app is removed or Chrome data is wiped',
    ],
    runsAppAs: 'The best browser path on Android: installable, offline, full database.',
  }),
  'samsung-internet-android': surfaceProfile({
    id: 'samsung-internet-android',
    label: 'Samsung Internet on a Samsung phone or tablet',
    engine: 'chromium',
    support: 'good',
    installKind: 'in-page-prompt',
    installTitle: 'Install from Samsung Internet',
    installSteps: [
      'Open the app in Samsung Internet.',
      'Tap the install icon in the address bar, or menu → Add page to → Home screen.',
      'Launch it from the Home Screen; Samsung Internet creates a Web App, not a bookmark.',
    ],
    nextActions: [
      {
        label: 'Keep an off-device backup',
        detail: 'Samsung Internet storage is cleared together with the browser’s site data.',
      },
    ],
    storageDurability: 'moderate',
    storageNote: 'Installed Samsung Internet apps share the browser’s storage lifecycle.',
    strengths: ['Real installable Web App', 'Chromium engine with OPFS and WebAssembly'],
    limits: ['Samsung devices only', 'No direct folder picker', 'Clearing browser data removes the app’s storage'],
    runsAppAs: 'Chrome-equivalent capability with Samsung’s own install flow.',
  }),
  'other-chromium-android': surfaceProfile({
    id: 'other-chromium-android',
    label: 'Edge, Opera or Brave on Android',
    engine: 'chromium',
    support: 'good',
    installKind: 'browser-menu',
    installTitle: 'Add a Home Screen shortcut',
    installSteps: [
      'Open the app in the browser.',
      'Use the browser menu to add it to the Home Screen.',
      'Expect a browser-badged shortcut that opens in that browser, not a standalone Web App.',
    ],
    nextActions: [
      {
        label: 'Install from Chrome for a real app',
        detail: 'Chrome installs a WebAPK on Android; the other Chromium browsers only add a shortcut.',
      },
    ],
    storageDurability: 'moderate',
    storageNote: 'Storage lives with that browser’s site data and is cleared with it.',
    strengths: ['Chromium engine: OPFS, WebAssembly SQLite, Web Share', 'Privacy builds keep data local'],
    limits: ['Shortcut, not an installable Web App', 'No in-page install prompt'],
    runsAppAs: 'Full engine capability, weaker install path than Chrome or Samsung Internet.',
  }),
  'firefox-android': surfaceProfile({
    id: 'firefox-android',
    label: 'Firefox on Android',
    engine: 'gecko',
    support: 'limited',
    installKind: 'browser-menu',
    installTitle: 'Install from the Firefox menu',
    installSteps: [
      'Open the app in Firefox.',
      'Tap the three-dot menu and choose Install (some versions say Add app to Home screen).',
      'The icon opens the site in Firefox; the app’s own Install button cannot appear because Firefox never fires an install prompt.',
    ],
    nextActions: [
      {
        label: 'Open in Chrome to install a real Web App',
        detail: 'Chrome on Android installs a WebAPK with its own launcher entry and settings row.',
      },
      {
        label: 'Keep a backup off-device',
        detail: 'Removing Firefox also removes its Home Screen app.',
      },
    ],
    storageDurability: 'fragile',
    storageNote: 'The Home Screen app is bound to Firefox and disappears with the browser.',
    strengths: ['OPFS and WebAssembly SQLite run in Gecko', 'Tracking protection keeps the app local'],
    limits: [
      'No in-page install prompt, so the app cannot offer its own Install button',
      'Uninstalling Firefox removes the Home Screen app',
      'No direct folder picker',
      'Firefox may clear site storage under pressure',
    ],
    runsAppAs: 'Works in a tab and installs a Firefox-bound shortcut; the least durable Android path.',
  }),
  'safari-ios': surfaceProfile({
    id: 'safari-ios',
    label: 'Safari on iPhone or iPad',
    engine: 'webkit',
    support: 'best',
    installKind: 'ios-share-sheet',
    installTitle: 'Add to Home Screen',
    installSteps: [
      'Open the app in Safari.',
      'Tap Share, then Add to Home Screen.',
      'Launch it from the Home Screen; it opens as a web app with its own storage.',
    ],
    nextActions: [
      {
        label: 'Add it to the Home Screen before relying on it',
        detail:
          'Safari clears site data for sites it has not seen for about seven days; the installed copy is exempt.',
      },
      {
        label: 'Keep a .ZIP or .JSON backup',
        detail: 'iOS storage is lost if the Home Screen app is deleted or the device is reset.',
      },
    ],
    storageDurability: 'moderate',
    storageNote:
      'The installed web app has its own storage; a Safari tab does not, and is subject to the seven-day rule.',
    strengths: ['The only iOS browser that can install the app', 'Installed storage survives the seven-day rule'],
    limits: ['OPFS needs iOS 16.4 or later', 'No direct folder picker', 'Storage is tied to this device'],
    runsAppAs: 'The best iPhone and iPad path: installed, offline, full SQLite.',
  }),
  'ios-third-party': surfaceProfile({
    id: 'ios-third-party',
    label: 'Chrome, Firefox, Edge or Opera on iPhone or iPad',
    engine: 'webkit',
    support: 'limited',
    installKind: 'cannot-install',
    installTitle: 'Install from Safari instead',
    installSteps: [
      'Copy this page’s address.',
      'Open it in Safari.',
      'Use Share → Add to Home Screen there; no browser other than Safari can install a web app on iOS.',
    ],
    nextActions: [
      {
        label: 'Switch to Safari to install',
        detail:
          'Every iOS browser uses Apple’s WebKit, so switching costs no engine support and gains installability.',
      },
    ],
    storageDurability: 'fragile',
    storageNote:
      'Storage belongs to that browser’s site data and is subject to the seven-day rule.',
    strengths: ['Same WebKit engine and database support as Safari', 'Data still stays on-device'],
    limits: [
      'Cannot Add to Home Screen, so there is no installed app',
      'Storage is cleared with that browser’s data and the seven-day rule applies',
      'No direct folder picker',
    ],
    runsAppAs: 'Runs the app, but cannot install it; Safari is the iOS install path.',
  }),
  'android-webview': surfaceProfile({
    id: 'android-webview',
    label: 'Android WebView inside another app',
    engine: 'chromium',
    support: 'not-recommended',
    installKind: 'cannot-install',
    installTitle: 'Open in a real browser',
    installSteps: [
      'Copy this page’s address.',
      'Open it in Chrome (or the installed Android app).',
    ],
    nextActions: [
      {
        label: 'Move to Chrome or the Android app',
        detail: 'A WebView has no install and its storage belongs to the host app.',
      },
    ],
    storageDurability: 'fragile',
    storageNote: 'The host app can clear this storage at any time.',
    strengths: ['Runs the app while the host app keeps the page open'],
    limits: [
      'No install and no Home Screen icon',
      'The embedding app can clear this storage at any time',
      'File pickers and OPFS may be disabled by the host app',
    ],
    runsAppAs: 'A preview at best; not a place for records you need to keep.',
  }),
  'in-app-browser': surfaceProfile({
    id: 'in-app-browser',
    label: 'In-app browser (Facebook, Instagram, TikTok, Teams…)',
    engine: 'unknown',
    support: 'not-recommended',
    installKind: 'cannot-install',
    installTitle: 'Open in your real browser',
    installSteps: [
      'Tap the browser menu in the app you are in and choose Open in browser.',
      'On Android use Chrome; on iPhone or iPad use Safari.',
    ],
    nextActions: [
      {
        label: 'Install from a real browser',
        detail: 'An in-app browser cannot install the app and may block file downloads.',
      },
    ],
    storageDurability: 'fragile',
    storageNote: 'The host app can wipe its browser data, taking the stored records with it.',
    strengths: ['Enough to look around before you move'],
    limits: [
      'Cannot install the app',
      'Storage is wiped when the host app clears its cache',
      'File downloads and share sheets are often blocked',
    ],
    runsAppAs: 'A preview at best: no install, and the host app can erase the data.',
  }),
  'android-apk': surfaceProfile({
    id: 'android-apk',
    label: 'The native Android app (APK)',
    engine: 'native',
    support: 'best',
    installKind: 'native-app',
    installTitle: 'Install the Android app',
    installSteps: [
      'Download the APK from the release page.',
      'Allow installing from this source when Android asks.',
      'Open the app; it uses native storage and printing, with no browser storage limits.',
    ],
    nextActions: [
      {
        label: 'Use the native backup vault',
        detail: 'The app mirrors encrypted backups to its own storage, outside any browser.',
      },
    ],
    storageDurability: 'strong',
    storageNote: 'Native app storage is not subject to browser eviction or seven-day rules.',
    strengths: ['Native app storage instead of browser storage', 'Native printing and backup vault'],
    limits: ['Android only', 'Installing from outside the store requires allowing unknown sources'],
    runsAppAs: 'The most durable Android option: the same React app inside a thin native shell.',
  }),
  'native-shell': surfaceProfile({
    id: 'native-shell',
    label: 'The installed app',
    engine: 'native',
    support: 'best',
    installKind: 'already-installed',
    installTitle: 'Already installed',
    installSteps: [],
    nextActions: [
      {
        label: 'Keep the native backup vault current',
        detail: 'Native backups are stored outside browser storage and survive a browser data wipe.',
      },
    ],
    storageDurability: 'strong',
    storageNote: 'Persistence is routed through the native shell, not web storage.',
    strengths: ['Native storage, printing and hardware back button', 'Nothing to install'],
    limits: [],
    runsAppAs: 'The packaged app; no browser storage rules apply.',
  }),
  'unknown-browser': surfaceProfile({
    id: 'unknown-browser',
    label: 'An unrecognised browser',
    engine: 'unknown',
    support: 'limited',
    installKind: 'cannot-install',
    installTitle: 'Try a mainstream browser',
    installSteps: [
      'Open the app in Chrome, Edge, Safari or Firefox.',
      'Check Settings → Device Capability again to see the detected browser.',
    ],
    nextActions: [
      {
        label: 'Keep a Timestamped Backup (.JSON)',
        detail: 'If a feature misbehaves, the JSON backup restores the whole dataset.',
      },
    ],
    storageDurability: 'moderate',
    storageNote: 'Storage behaviour could not be confirmed for this browser.',
    strengths: [],
    limits: [
      'The browser and platform could not be read from its user agent',
      'Some features may be unavailable without warning',
    ],
    runsAppAs: 'Unknown; treat it as a tab you should not rely on for records.',
  }),
};

const PLATFORM_SURFACE_OPTIONS: Record<BrowserPlatformId, BrowserRuntimeSurfaceId[]> = {
  ios: ['safari-ios', 'ios-third-party', 'in-app-browser'],
  ipados: ['safari-ios', 'ios-third-party', 'in-app-browser'],
  android: [
    'chrome-android',
    'samsung-internet-android',
    'other-chromium-android',
    'firefox-android',
    'android-apk',
    'android-webview',
    'in-app-browser',
  ],
  windows: ['chrome-desktop', 'firefox-desktop', 'in-app-browser'],
  macos: ['chrome-desktop', 'safari-macos', 'firefox-desktop', 'in-app-browser'],
  linux: ['chrome-desktop', 'firefox-desktop', 'in-app-browser'],
  chromeos: ['chrome-desktop', 'firefox-desktop', 'in-app-browser'],
  unknown: ['chrome-desktop', 'firefox-desktop', 'safari-macos', 'unknown-browser'],
};

const PLATFORM_NOTES: Record<BrowserPlatformId, string | null> = {
  ios:
    'Every browser on iPhone runs Apple’s WebKit engine, so the engine and its storage rules are the same everywhere; only Safari can add the app to the Home Screen.',
  ipados:
    'Every browser on iPad runs Apple’s WebKit engine, so the engine and its storage rules are the same everywhere; only Safari can add the app to the Home Screen.',
  android:
    'On Android, Chrome and Samsung Internet install a real Web App; Firefox, Edge, Opera and Brave add a browser-bound shortcut instead.',
  windows:
    'On Windows, Chrome and Edge install a standalone app; Firefox 143 or later can only pin the site to the taskbar.',
  macos:
    'On a Mac, Chrome and Edge install an app, and Safari 17 or later adds it to the Dock; only the Chromium browsers offer a direct folder picker.',
  linux:
    'On Linux, the Chromium browsers install a standalone app; Firefox runs it in a tab with no install flow.',
  chromeos:
    'On ChromeOS, the installed Chrome app is the strongest path and gets a standalone frame.',
  unknown: null,
};

export function getBrowserPlatformOptions(
  platform: BrowserPlatformId
): BrowserRuntimeSurfaceProfile[] {
  return (PLATFORM_SURFACE_OPTIONS[platform] || PLATFORM_SURFACE_OPTIONS.unknown).map(
    (id) => BROWSER_RUNTIME_SURFACES[id]
  );
}

function collectBrowserFeatureLimits(signals: BrowserRuntimeSignals): string[] {
  const limits: string[] = [];
  if (signals.wasmSupported === false) {
    limits.push('WebAssembly is blocked, so the database runs in the slower IndexedDB JSON mode.');
  }
  if (signals.opfsSupported === false) {
    limits.push('OPFS vault storage is unavailable, so rolling snapshots stay inside IndexedDB.');
  }
  if (signals.directoryPickerSupported === false) {
    limits.push('No direct folder picker, so a Backup Sync Folder cannot be connected here.');
  }
  if (signals.webShareFilesSupported === false) {
    limits.push('No native file share sheet; exports download as files instead.');
  }
  if (signals.persistStorageSupported === false) {
    limits.push(
      'Persistent-storage locking is not offered, so the browser may clear data under pressure.'
    );
  }
  if (signals.workerRuntimeDisabled === true) {
    limits.push('Background archive workers are disabled, so .ZIP exports run in the page tab.');
  }
  return limits;
}

export function buildBrowserRuntimeReport(signals: BrowserRuntimeSignals): BrowserRuntimeReport {
  const identity = detectBrowserIdentity(signals);
  const surface = BROWSER_RUNTIME_SURFACES[identity.surfaceId];
  const alternatives = getBrowserPlatformOptions(identity.platform);

  const status: BrowserRuntimeStatus =
    surface.support === 'best' || surface.support === 'good'
      ? 'ready'
      : surface.support === 'limited'
        ? 'workable'
        : 'act-now';

  const worksNow = Array.from(
    new Set([
      signals.wasmSupported === false
        ? 'IndexedDB JSON storage (WebAssembly SQLite unavailable)'
        : 'SQLite database in WebAssembly',
      signals.opfsSupported === false
        ? 'Rolling snapshots inside IndexedDB'
        : 'OPFS on-device vault snapshots',
      ...surface.strengths,
    ])
  ).slice(0, 4);

  const limitsNow = Array.from(
    new Set([...surface.limits, ...collectBrowserFeatureLimits(signals)])
  ).slice(0, 6);

  const headline =
    status === 'ready'
      ? `${identity.brandLabel} on ${identity.platformLabel} is one of the best ways to run this app.`
      : status === 'workable'
        ? `${identity.brandLabel} on ${identity.platformLabel} runs this app, with a few limits worth knowing.`
        : `${identity.brandLabel} on ${identity.platformLabel} is not a good place to keep your records.`;

  const recommendedSurface =
    surface.support === 'best'
      ? null
      : (alternatives.find((option) => option.support === 'best') ??
        alternatives.find((option) => option.support === 'good') ??
        null);

  return {
    identity,
    surface,
    status,
    statusLabel: surface.supportLabel,
    headline,
    worksNow,
    limitsNow,
    install:
      !identity.isInstalled && surface.installSteps.length > 0
        ? { title: surface.installTitle, steps: surface.installSteps }
        : null,
    nextActions: identity.isInstalled
      ? [{ label: 'Already installed', detail: 'No install is needed here.' }, ...surface.nextActions]
      : surface.nextActions,
    recommendedSurface,
    recommendationNote: recommendedSurface ? recommendedSurface.runsAppAs : null,
    alternatives,
    platformNote: PLATFORM_NOTES[identity.platform],
  };
}
