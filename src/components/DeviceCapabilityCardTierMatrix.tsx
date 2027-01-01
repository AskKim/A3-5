/**
 * PART 1 — FOR HUMANS: Device types and suggested limits matrix for the device capability card.
 * PART 2 — FOR AI / DEVELOPERS: Tier matrix rows split from `DeviceCapabilityCardBody.tsx`.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import {
  DEVICE_CAPABILITY_TIER_LIST,
  getTierStoragePolicy,
  type DeviceCapabilityAssessment,
  type DeviceCapabilityTierNumber,
} from '../domain/deviceCapability';
import { C } from './DeviceCapabilityCardCopy';

interface DeviceCapabilityCardTierMatrixProps {
  tier: DeviceCapabilityTierNumber;
  boundaryTier: NonNullable<DeviceCapabilityAssessment['nearTierBoundary']> | null;
  tierMatrixId: string;
}

export function DeviceCapabilityCardTierMatrix({
  tier,
  boundaryTier,
  tierMatrixId,
}: DeviceCapabilityCardTierMatrixProps) {
  return (
        <div id={tierMatrixId} className="pt-2 border-t border-[var(--workspace-border)] space-y-2">
          <div className={C.c13}>
            Device types and suggested limits
          </div>
          <div className="grid grid-cols-1 gap-2">
            {DEVICE_CAPABILITY_TIER_LIST.map((item) => {
              const isCurrent = item.tier === tier;
              return (
                <div
                  key={item.tier}
                  className={`p-2.5 rounded-xl border text-[11px] space-y-1 ${
                    isCurrent
                      ? C.c10
                      : C.c15
                  }`}
                >
                  <div className={C.c19}>
                    <span className={C.c5}>
                      {item.shortLabel}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {isCurrent && (
                        <span className={C.c6}>
                          {boundaryTier ? 'Best guess' : 'This Device'}
                        </span>
                      )}
                      <span className="font-mono text-[10px] text-[var(--workspace-muted)]">
                        {item.maxRecommendedRecords
                          ? `Up to about ${item.maxRecommendedRecords.toLocaleString('en-US')} records`
                          : 'No set record limit'}
                      </span>
                    </div>
                  </div>
                  <p className={C.c12}>
                    <strong className={C.c14}>Memory and devices:</strong>{' '}
                    {item.targetHardware}
                  </p>
                  <p className={C.c12}>
                    <strong className={C.c14}>What fits:</strong>{' '}
                    {item.workloadProfile}
                  </p>
                  <p className={C.c4}>
                    {(() => {
                      const p = getTierStoragePolicy(item.tier);
                      return `Backups kept: ${p.monthlyCap} monthly copies · ${p.manualCap} copies you save yourself · ${p.rollingIdbCap} recent automatic ${p.rollingIdbCap === 1 ? 'copy' : 'copies'} in this browser${p.dehydrateMirrorPhotos ? ' · photos kept small' : ''}`;
                    })()}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
  );
}
