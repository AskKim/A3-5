/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Turns what a phone or computer reports about itself into one of five device tiers, plus the storage and record budgets that go with each tier.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Device Capability Tiers & Storage Retention Policies (`@engine/primitives/deviceCapabilityTiers.ts`). Split unchanged out of `deviceCapabilityProfile.ts`, which re-exports every symbol here.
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

