/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { describe, expect, it } from 'vitest';
import {
  classifyGenericDeviceCapability,
  evaluateGenericWorkloadForTier,
  formatHardwareSignalSummary,
  getGenericTierStoragePolicy,
  inferDeviceFormFactor,
  parseAndroidMajorVersion,
  parseIosMajorVersion,
  type DeviceHardwareSignals,
} from '../primitives/deviceCapabilityProfile';

const MB = 1024 * 1024;

const IPHONE_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 16_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.4 Mobile/15E148 Safari/604.1';
const IPAD_UA =
  'Mozilla/5.0 (iPad; CPU OS 15_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.7 Mobile/15E148 Safari/604.1';
const ANDROID_PHONE_UA =
  'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0 Mobile Safari/537.36';
const ANDROID_TABLET_UA =
  'Mozilla/5.0 (Linux; Android 12; SM-X700) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0 Safari/537.36';
const DESKTOP_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0 Safari/537.36';

const signals = (overrides: Partial<DeviceHardwareSignals> = {}): DeviceHardwareSignals => ({
  deviceMemoryGb: null,
  hardwareConcurrency: null,
  jsHeapLimitBytes: null,
  usedHeapBytes: null,
  userAgent: DESKTOP_UA,
  maxTouchPoints: 0,
  coarsePointer: false,
  screenWidthPx: 1920,
  screenHeightPx: 1080,
  devicePixelRatio: 1,
  ...overrides,
});

describe('Engine deviceCapabilityProfile form factor', () => {
  it('reads the user agent before falling back to pointer and screen heuristics', () => {
    expect(inferDeviceFormFactor(signals({ userAgent: IPAD_UA }))).toBe('tablet');
    expect(inferDeviceFormFactor(signals({ userAgent: IPHONE_UA }))).toBe('phone');
    expect(inferDeviceFormFactor(signals({ userAgent: ANDROID_PHONE_UA }))).toBe('phone');
    expect(inferDeviceFormFactor(signals({ userAgent: ANDROID_TABLET_UA }))).toBe('tablet');
    expect(inferDeviceFormFactor(signals())).toBe('desktop');
  });

  it('treats a touch Macintosh as a tablet and a coarse pointer as a phone', () => {
    expect(
      inferDeviceFormFactor(
        signals({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', maxTouchPoints: 5 })
      )
    ).toBe('tablet');
    expect(
      inferDeviceFormFactor(
        signals({
          userAgent: 'UnknownBrowser',
          coarsePointer: true,
          screenWidthPx: 412,
          screenHeightPx: 915,
        })
      )
    ).toBe('phone');
    expect(
      inferDeviceFormFactor(
        signals({ userAgent: 'UnknownBrowser', maxTouchPoints: 2, screenWidthPx: 390, screenHeightPx: 844 })
      )
    ).toBe('phone');
    // A wide screen outranks a coarse pointer: an unknown UA on a large touch display is a tablet.
    expect(inferDeviceFormFactor(signals({ userAgent: 'UnknownBrowser', coarsePointer: true }))).toBe(
      'tablet'
    );
  });

  it('sizes an Android device by its short screen edge when the UA says nothing else', () => {
    expect(
      inferDeviceFormFactor(
        signals({ userAgent: 'Mozilla/5.0 (Linux; Android 13)', screenWidthPx: 412, screenHeightPx: 915 })
      )
    ).toBe('phone');
    expect(
      inferDeviceFormFactor(
        signals({ userAgent: 'Mozilla/5.0 (Linux; Android 13)', screenWidthPx: 800, screenHeightPx: 1280 })
      )
    ).toBe('tablet');
  });
});

describe('Engine deviceCapabilityProfile user-agent versions', () => {
  it('parses the iOS major version only from Apple mobile user agents', () => {
    expect(parseIosMajorVersion(IPHONE_UA)).toBe(16);
    expect(parseIosMajorVersion(IPAD_UA)).toBe(15);
    expect(parseIosMajorVersion(DESKTOP_UA)).toBeNull();
    expect(parseIosMajorVersion(ANDROID_PHONE_UA)).toBeNull();
  });

  it('parses the Android major version and returns null when absent', () => {
    expect(parseAndroidMajorVersion(ANDROID_PHONE_UA)).toBe(13);
    expect(parseAndroidMajorVersion(ANDROID_TABLET_UA)).toBe(12);
    expect(parseAndroidMajorVersion(IPHONE_UA)).toBeNull();
  });
});

describe('Engine deviceCapabilityProfile hardware summary', () => {
  it('lists the measured signals it has and skips the ones it does not', () => {
    expect(
      formatHardwareSignalSummary(
        signals({ deviceMemoryGb: 8, hardwareConcurrency: 12, jsHeapLimitBytes: 4096 * MB }),
        'desktop'
      )
    ).toBe('Desktop/Laptop · ~8 GB browser RAM · 12 CPU threads · 4096 MB JS heap limit');
    expect(formatHardwareSignalSummary(signals({ jsHeapLimitBytes: 0 }), 'tablet')).toBe('Tablet');
    expect(formatHardwareSignalSummary(signals(), 'phone')).toBe('Phone');
  });
});

describe('Engine deviceCapabilityProfile tier classification', () => {
  it('gives a desktop with headroom the top tier and no low-memory handling', () => {
    const result = classifyGenericDeviceCapability(
      signals({ deviceMemoryGb: 16, hardwareConcurrency: 8, jsHeapLimitBytes: 4096 * MB })
    );
    expect(result.tier).toBe(5);
    expect(result.formFactor).toBe('desktop');
    expect(result.confidence).toBe('measured');
    expect(result.shouldApplyLowMemoryHandling).toBe(false);
    expect(result.definition.slug).toBe('desktop-powerhouse');
    expect(result.definition.maxRecommendedRecords).toBeNull();
  });

  it('drops a desktop to the lowest tier on measured RAM or heap starvation', () => {
    expect(classifyGenericDeviceCapability(signals({ deviceMemoryGb: 1, hardwareConcurrency: 8 })).tier).toBe(1);
    expect(
      classifyGenericDeviceCapability(signals({ deviceMemoryGb: 2, hardwareConcurrency: 8 })).tier
    ).toBe(2);
    expect(
      classifyGenericDeviceCapability(signals({ jsHeapLimitBytes: 100 * MB, hardwareConcurrency: 8 })).tier
    ).toBe(1);
  });

  it('scales phones by RAM and then by the iOS version when RAM is unknown', () => {
    const phoneWithRam = classifyGenericDeviceCapability(
      signals({ userAgent: IPHONE_UA, deviceMemoryGb: 2 })
    );
    expect(phoneWithRam.tier).toBe(2);
    expect(phoneWithRam.formFactor).toBe('phone');
    expect(phoneWithRam.shouldApplyLowMemoryHandling).toBe(true);

    const oldIphone = classifyGenericDeviceCapability(
      signals({ userAgent: IPHONE_UA.replace('OS 16_4', 'OS 12_1') })
    );
    expect(oldIphone.tier).toBe(2);
    expect(oldIphone.confidence).toBe('estimated');
  });

  it('caps a tablet tier at the heap it can actually use', () => {
    expect(classifyGenericDeviceCapability(signals({ userAgent: IPAD_UA, deviceMemoryGb: 8 })).tier).toBe(4);
    expect(
      classifyGenericDeviceCapability(signals({ userAgent: IPAD_UA, jsHeapLimitBytes: 100 * MB })).tier
    ).toBe(1);
  });

  it('returns the storage policy that belongs to the tier it chose', () => {
    const tierOne = classifyGenericDeviceCapability(signals({ deviceMemoryGb: 1, hardwareConcurrency: 2 }));
    expect(getGenericTierStoragePolicy(tierOne.tier)).toBe(tierOne.definition && getGenericTierStoragePolicy(1));
    expect(getGenericTierStoragePolicy(1).dehydrateMirrorPhotos).toBe(true);
    expect(getGenericTierStoragePolicy(1).maxSafeImportBytesHint).toBe(8 * MB);
  });
});

describe('Engine deviceCapabilityProfile workload evaluation', () => {
  const assessment = (maxRecommendedRecords: number | null) => ({
    definition: { maxRecommendedRecords, shortLabel: 'Tier 2 · Survival' },
  });

  it('reports ok with no guidance when the tier has no ceiling', () => {
    expect(evaluateGenericWorkloadForTier(50000, assessment(null))).toEqual({
      totalRecords: 50000,
      maxRecommendedRecords: null,
      utilizationPercent: null,
      status: 'ok',
      guidance: null,
    });
  });

  it('warns as the registry approaches the ceiling and blocks past it', () => {
    const approaching = evaluateGenericWorkloadForTier(2500, assessment(3000));
    expect(approaching.status).toBe('approaching_limit');
    expect(approaching.utilizationPercent).toBe(83);
    expect(approaching.guidance).toContain('Compact photo optimization is recommended.');

    const over = evaluateGenericWorkloadForTier(3500, assessment(3000));
    expect(over.status).toBe('over_limit');
    expect(over.guidance).toContain('exceeds this Tier 2 · Survival device');
  });

  it('honours caller guidance and clamps odd counts', () => {
    expect(
      evaluateGenericWorkloadForTier(4000, assessment(10), { overLimitAdvice: 'Export a backup first.' })
        .guidance
    ).toBe('Export a backup first.');
    expect(evaluateGenericWorkloadForTier(-12, assessment(3000)).totalRecords).toBe(0);
    expect(evaluateGenericWorkloadForTier(Number.NaN, assessment(3000)).status).toBe('ok');
    expect(evaluateGenericWorkloadForTier(100000, assessment(10)).utilizationPercent).toBe(999);
  });
});
