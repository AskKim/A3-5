/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { describe, expect, it } from 'vitest';
import {
  ALPHA_3_MILESTONES,
  APP_MILESTONES,
  getMilestonesForRelease,
} from '../milestones';

describe('milestones — application release deliverables', () => {
  it('defines Alpha 3 milestones with all required deliverables', () => {
    expect(ALPHA_3_MILESTONES.version).toBe('0.1.0-alpha.3');
    expect(ALPHA_3_MILESTONES.label).toBe('Alpha 3');
    expect(ALPHA_3_MILESTONES.status).toBe('in_progress');

    const ids = ALPHA_3_MILESTONES.items.map((item) => item.id);
    expect(ids).toContain('automated-tested-modules');
    expect(ids).toContain('modularity');
    expect(ids).toContain('resolve-outdated-dependencies');
    expect(ids).toContain('qr-device-to-device-sync');
  });

  it('moves the unbuilt QR exchange past Alpha 3 and keeps the caveat visible', () => {
    const qr = ALPHA_3_MILESTONES.items.find((item) => item.id === 'qr-device-to-device-sync');
    expect(qr?.targetRelease).toBe('0.1.0-alpha.4');
    expect(qr?.status).toBe('planned');

    const shipped = ALPHA_3_MILESTONES.items.filter((item) => item.status === 'completed');
    expect(shipped.map((item) => item.id)).toEqual(
      expect.arrayContaining(['modularity', 'resolve-outdated-dependencies'])
    );

    const tested = ALPHA_3_MILESTONES.items.find((item) => item.id === 'automated-tested-modules');
    expect(tested?.details?.join(' ')).toContain('human-level testing');
    expect(tested?.details?.join(' ')).toContain('p2p-sync');
    // The owner waived human testing for this pin; the list says so instead of claiming it happened.
    expect(tested?.details?.join(' ')).toContain('waived for this pin');
    expect(tested?.details?.join(' ')).toContain('allow_unacked');
  });

  it('retrieves Alpha 3 milestone targets from the registry', () => {
    const alpha3 = getMilestonesForRelease('alpha-3');
    expect(alpha3).not.toBeNull();
    expect(alpha3?.items.length).toBeGreaterThanOrEqual(3);

    const alpha2 = getMilestonesForRelease('alpha-2');
    expect(alpha2?.status).toBe('released');

    expect(getMilestonesForRelease('non-existent')).toBeNull();
  });

  it('shelves QR, structural debt, extraction and the registry follow-ups as V4 candidates and polish as a V5 possibility', () => {
    const alpha4 = APP_MILESTONES['alpha-4'];
    expect(alpha4.status).toBe('planned');
    expect(alpha4.items.map((item) => item.id)).toEqual(
      expect.arrayContaining([
        'structural-chunk-debt',
        'standalone-engine-extraction',
        'claim-safety',
        'handoff-landing-check',
        'claim-relationships',
      ])
    );
    // Both follow-ups keep their next-cycle framing and name the mechanism they change.
    const claimSafety = alpha4.items.find((item) => item.id === 'claim-safety');
    const landingCheck = alpha4.items.find((item) => item.id === 'handoff-landing-check');
    expect(claimSafety?.targetRelease).toBe('0.1.0-alpha.4');
    expect(claimSafety?.description).toContain('token');
    expect(landingCheck?.targetRelease).toBe('0.1.0-alpha.4');
    expect(landingCheck?.description).toContain('origin/main');
    expect(landingCheck?.description).toContain('verify:landed');
    // The retired claim-protocol plan's remainder is scheduled, not lost.
    const claimRelationships = alpha4.items.find((item) => item.id === 'claim-relationships');
    expect(claimRelationships?.targetRelease).toBe('0.1.0-alpha.4');
    expect(claimRelationships?.description).toContain('parent');
    expect(alpha4.summary).toContain('claim safety');
    // The QR item lives once, in the Alpha 3 record, retargeted rather than duplicated.
    expect(alpha4.items.map((item) => item.id)).not.toContain('qr-device-to-device-sync');
    expect(alpha4.summary).toContain('QR exchange');

    const alpha5 = APP_MILESTONES['alpha-5'];
    expect(alpha5.status).toBe('planned');
    expect(alpha5.items.map((item) => item.id)).toEqual(
      expect.arrayContaining(['android-splash-polish', 'biometric-app-lock'])
    );
  });
});
