/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { DialogShell } from './DialogShell';
export { DeveloperRescueLink } from './DeveloperRescueLink';
import { CN2, CN5, CN7, CL0, type WipedStorageRecoveryModalProps } from './wipedStorageRecovery/shared';
import { useWipedStorageRecovery } from './wipedStorageRecovery/useWipedStorageRecovery';
import { WarningSection, FeedbackSection, PickerSection } from './wipedStorageRecovery/sections';

export type { WipedStorageRecoveryModalProps } from './wipedStorageRecovery/shared';

export function WipedStorageRecoveryModal(props: WipedStorageRecoveryModalProps) {
  const view = useWipedStorageRecovery(props);
  if (!view) return null;

  return (
    <DialogShell
      dialogRef={view.ref}
      ariaLabelledBy="wiped-recovery-title"
      className={`fixed inset-0 kb-overlay z-(--z-modal) bg-black/70 backdrop-blur-xs flex ${CN7} ${CN5}`}
    >
      <div className={`${CN2} border ${CL0} rounded-2xl w-full max-w-lg kb-sheet-90vh overflow-y-auto p-6 space-y-5 focus:outline-none scrollbar-themed`}>
        <WarningSection {...view} />
        <FeedbackSection {...view} />
        <PickerSection {...view} />
      </div>
    </DialogShell>
  );
}
