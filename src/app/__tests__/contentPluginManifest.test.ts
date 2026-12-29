/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { describe, expect, it } from 'vitest';
import {
  CONTENT_PLUGIN_BY_ID,
  CONTENT_PLUGIN_DEFAULT_STATUS,
  CONTENT_PLUGIN_MANIFEST,
  ROUTELESS_CONTENT_PLUGIN_IDS,
  getContentPlugin,
  listContentPlugins,
  listDeepLinkableContentPluginIds,
  listRoutelessContentPlugins,
} from '../contentPluginManifest';
import { CONTENT_MODULE_IDS, MODULE_STATUS } from '../moduleHiderIds';
import { DEEP_LINKABLE_ROUTE_NAMES } from '../../domain/deepLinkRoutes';

describe('contentPluginManifest (P5a)', () => {
  it('covers every CONTENT_MODULE_IDS entry with matching defaultStatus', () => {
    const manifestIds = CONTENT_PLUGIN_MANIFEST.map((entry) => entry.id);
    expect(manifestIds).toHaveLength(CONTENT_MODULE_IDS.length);
    expect(new Set(manifestIds)).toEqual(new Set(CONTENT_MODULE_IDS));

    for (const id of CONTENT_MODULE_IDS) {
      expect(CONTENT_PLUGIN_DEFAULT_STATUS[id]).toBe(MODULE_STATUS[id]);
      expect(getContentPlugin(id)).toBe(CONTENT_PLUGIN_BY_ID[id]);
    }
  });

  it('registers all 7 route-less hidden modules as panel descriptors', () => {
    const panels = listRoutelessContentPlugins();
    const panelIds = panels.map((entry) => entry.id);
    expect(panelIds).toEqual([...ROUTELESS_CONTENT_PLUGIN_IDS]);

    for (const panel of panels) {
      expect(panel.kind).toBe('panel');
      expect(panel.defaultStatus).toBe('hidden');
      expect(panel.routePath).toBeNull();
      expect(panel.deepLinkable).toBe(false);
    }

    expect(getContentPlugin('healthReference').modulePath).toBe('src/components/HealthReferencePanel');
    expect(getContentPlugin('binder').modulePath).toBe('src/components/print-preview/BinderOptionsPanel');
    expect(getContentPlugin('wool').modulePath).toBe('src/components/WoolHarvestPanel');
    expect(getContentPlugin('cages').modulePath).toBe('src/components/FacilityPenBoard');
  });

  it('matches DEEP_LINKABLE_ROUTE_NAMES for content routes', () => {
    const deepLinkContentIds = listDeepLinkableContentPluginIds();
    // `importExport`, `settings` and `development` are shell routes, not content plugins; keep
    // them out of the content-route comparison now that Development is deep-linkable too.
    const domainContentDeepLinks = DEEP_LINKABLE_ROUTE_NAMES.filter(
      (id) => id !== 'importExport' && id !== 'settings' && id !== 'development'
    );
    expect(new Set(deepLinkContentIds)).toEqual(new Set(domainContentDeepLinks));
    expect(listContentPlugins('route')).toHaveLength(18);

    const deepLinkSet = new Set<string>(DEEP_LINKABLE_ROUTE_NAMES);
    for (const entry of CONTENT_PLUGIN_MANIFEST) {
      expect(entry.deepLinkable).toBe(entry.kind === 'route' && deepLinkSet.has(entry.id));
    }
  });
});
