/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Local mirror of the hub's section union, so the render fixture does not import the screen's type
 * surface just to name a section.
 */
export type HubSectionId = 'all' | 'sync' | 'backup' | 'imports' | 'exporters';
