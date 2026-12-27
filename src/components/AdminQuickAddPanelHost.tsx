/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Host wrapper for Admin Quick Add. It supplies app callbacks and is stubbed
 * out of a keeper build with the hidden admin module.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `MODULE_MOUNTED_PANELS.admin` stubs this module to `() => null`, so `adminViewHost` and the
 * admin-only quick-add app data leave the keeper build. `AdminQuickAddPanel` stays a pure prop
 * consumer.
 */

import { buildAdminQuickAddServices } from '../app/adminViewHost';
import { AdminQuickAddPanel } from './AdminQuickAddPanel';
import type { AdminQuickAddPanelProps } from './AdminQuickAddPanel';

export type AdminQuickAddPanelHostProps = Omit<AdminQuickAddPanelProps, 'services'>;

const ADMIN_QUICK_ADD_SERVICES = buildAdminQuickAddServices();

export function AdminQuickAddPanelHost(props: AdminQuickAddPanelHostProps) {
  return <AdminQuickAddPanel {...props} services={ADMIN_QUICK_ADD_SERVICES} />;
}
