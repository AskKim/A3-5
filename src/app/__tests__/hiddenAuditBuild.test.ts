/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The audit build is the reason a hidden module stays inspectable: `npm run build:audit` asks the
 * plugins for no omissions, so OCR (hidden for its payload size) can still be exercised and read.
 * These assertions keep that path honest — the release build must keep honoring `MODULE_STATUS`,
 * and the audit path must not become a second way to hide things.
 */

import { describe, expect, it } from 'vitest';
import { HIDDEN_MODULE_IDS, MODULE_STATUS, hiddenModuleIdsForBuild } from '../moduleHiderIds';

describe('hiddenModuleIdsForBuild — the audit escape hatch', () => {
  it('omits exactly what MODULE_STATUS hides on a release build', () => {
    expect(hiddenModuleIdsForBuild(false)).toEqual(HIDDEN_MODULE_IDS);
    expect(HIDDEN_MODULE_IDS).toEqual(
      (Object.keys(MODULE_STATUS) as (keyof typeof MODULE_STATUS)[]).filter(
        (id) => MODULE_STATUS[id] === 'hidden'
      )
    );
  });

  it('omits nothing on an audit build, so every hidden module ships for inspection', () => {
    const ids = hiddenModuleIdsForBuild(true);
    expect(ids).toEqual([]);
    expect(ids).not.toBe(HIDDEN_MODULE_IDS);
  });

  it('keeps the OCR module in the audit build while the release build drops it', () => {
    expect(HIDDEN_MODULE_IDS).toContain('ocr-parser');
    expect(hiddenModuleIdsForBuild(true)).not.toContain('ocr-parser');
    expect(hiddenModuleIdsForBuild(false)).toContain('ocr-parser');
  });
});
