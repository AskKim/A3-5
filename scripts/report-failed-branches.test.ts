// @vitest-environment node
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Checks that a failed landing reports the gate that actually failed. A
 * `verify:gates` refusal names the inner gate on its FAIL line; the report should read `verify:wire`
 * there, not the outer `verify:gates`. A conflict must still read as a conflict.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Drives `extractFailedGate` in `scripts/report-failed-branches.ts` with the real commit-status
 * description text the Merge Train posted for `queue-1797814764519-ccaf079`.
 */
import { describe, expect, it } from 'vitest';
import { extractFailedGate } from './report-failed-branches';

describe('extractFailedGate', () => {
  it('names the inner gate from a real verify:gates refusal description', () => {
    expect(
      extractFailedGate(
        'failed-1797814764519-ccaf079: verify:gates: [verify:gates] FAIL verify:wire'
      )
    ).toBe('verify:wire');
  });

  it('keeps the outer verify:gates when no inner failure is present', () => {
    expect(extractFailedGate('failed-1-abc: verify:gates: FAIL')).toBe('verify:gates');
  });

  it('names verify:bundle-budget for new-format dev preview and keeper budget refusal lines', () => {
    expect(
      extractFailedGate(
        'failed-1797805764759-06e2e6392: dev precache: 4958KiB exceeds the 4957KiB budget — biggest file: sql-wasm-Bu87Kycj.wasm (673 KiB)'
      )
    ).toBe('verify:bundle-budget');
    expect(
      extractFailedGate(
        'failed-1797812460657-5963952: keeper boot: 1215KiB exceeds the 1213KiB budget — biggest file: index-DfJuseN-.js (370 KiB)'
      )
    ).toBe('verify:bundle-budget');
  });

  it('names verify:bundle-budget for the older real budget refusal text still on failed branches', () => {
    expect(
      extractFailedGate(
        'failed-1797805764759-06e2e6392: dev preview (base /A3-5/): precache size: 4958KiB exceeds the 4957KiB budget — biggest file: sql-wasm-Bu87Kycj.wasm (673 KiB)'
      )
    ).toBe('verify:bundle-budget');
    expect(
      extractFailedGate(
        'failed-1797812460657-5963952: keeper (base /): boot closure size: 1215KiB exceeds the 1213KiB budget — biggest file: index-DfJuseN-.js (370 KiB)'
      )
    ).toBe('verify:bundle-budget');
  });

  it('still reads a conflict as a merge conflict, not a gate', () => {
    expect(
      extractFailedGate('conflict in docs/V3_SHIPPABLE_SURFACE.md')
    ).toBe('merge conflict');
    expect(
      extractFailedGate(
        'failed-1797816023022-ce6e580ff: conflict in docs/V3_SHIPPABLE_SURFACE.md, docs/agent/V3_TAG.md'
      )
    ).toBe('merge conflict');
  });
});
