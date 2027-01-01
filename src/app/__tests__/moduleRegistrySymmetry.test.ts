/** @license SPDX-License-Identifier: AGPL-3.0-or-later */
/**
 * PART 1 — FOR HUMANS: The module lists, the statuses, the cross-talk map and the Admin module
 * reference all name the same modules. A module added to one and forgotten in another fails here,
 * before a keeper meets a screen with no entry, or an entry with no screen.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * One symmetry test over the five registry surfaces the hide, nav, reference and plugin code read:
 * `MODULE_STATUS` / `FRAMEWORK_MODULE_IDS` / `CONTENT_MODULE_IDS` (`moduleHiderIds`),
 * `CONTENT_PLUGIN_DEFAULT_STATUS` (`contentPluginManifest`), `MODULE_TALKS_TO` (`moduleCrosstalk`)
 * and `ADMIN_MODULE_REFERENCE_TABLE` (`moduleReferenceTableData`). It copies no expected list: the
 * sets are compared to each other, so the test never needs editing when a module is added.
 */

import { describe, expect, it } from 'vitest';
import { CONTENT_MODULE_IDS, FRAMEWORK_MODULE_IDS, MODULE_STATUS } from '../moduleHiderIds';
import { CONTENT_PLUGIN_DEFAULT_STATUS } from '../contentPluginManifest';
import { MODULE_TALKS_TO } from '../moduleCrosstalk';
import { ADMIN_MODULE_REFERENCE_TABLE } from '../moduleReferenceTableData';
import { resolveActiveNavRoute } from '../activeNavParent';

const registeredIds = Object.keys(MODULE_STATUS).sort();

describe('module registry symmetry', () => {
  it('keeps the module lists, statuses, cross-talk targets and reference rows on one id set', () => {
    const declaredIds = [...FRAMEWORK_MODULE_IDS, ...CONTENT_MODULE_IDS].sort();

    expect(declaredIds).toEqual(registeredIds);
    expect(Object.keys(MODULE_TALKS_TO).sort()).toEqual(registeredIds);
    expect(Object.keys(ADMIN_MODULE_REFERENCE_TABLE).sort()).toEqual(registeredIds);

    for (const id of CONTENT_MODULE_IDS) {
      expect(CONTENT_PLUGIN_DEFAULT_STATUS[id]).toBe(MODULE_STATUS[id]);
    }

    const unknownTargets = Object.entries(MODULE_TALKS_TO).flatMap(([from, targets]) =>
      targets.filter((target) => !registeredIds.includes(target)).map((target) => `${from} -> ${target}`)
    );

    expect(unknownTargets).toEqual([]);
  });

  it('resolves a nested route to a registered nav module and leaves a top route alone', () => {
    expect(resolveActiveNavRoute('growth')).toBe('breeding');
    expect(registeredIds).toContain(resolveActiveNavRoute('breeding'));
    expect(resolveActiveNavRoute('herd')).toBe('herd');
  });
});
