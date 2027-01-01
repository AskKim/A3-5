/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Vet Visit Packet button on an animal profile. It opens the one-page
 * printable summary in the existing print preview modal. The button stays hidden until the
 * `vet-visit-packet` module is on.
 * PART 2 — FOR AI / DEVELOPERS: Owned by the hidden-by-default `vet-visit-packet` module; the
 * keeper build stubs this file and drops the builder from the bundle. Gating is checked here so the
 * parent profile only carries one stub call.
 */

import { Printer } from 'lucide-react';
import { isModulePanelOn } from '../app/ModuleHider';
import { todayDateIso, type Animal, type CareLog } from '../domain/models';
import {
  buildVetVisitPacket,
  buildVetVisitPacketFileName,
  renderVetVisitPacketHtml,
} from '@askkim/care-log/vetVisitPacket';

type VetPacketButtonProps = {
  deps: {
    activeAnimal: Animal;
    weightPoints: readonly CareLog[];
    activeAnimalLogs: readonly CareLog[];
    settings: {
      workspaceName?: string;
      vetContact?: { name?: string; phone?: string; email?: string; notes?: string };
      emergencyContact?: { name?: string; phone?: string; email?: string; notes?: string };
    };
    setPreviewDoc: (doc: { title: string; filename: string; html: string } | null) => void;
  };
};

export function VetPacketButton({ deps }: VetPacketButtonProps) {
  if (!isModulePanelOn('vet-visit-packet')) return null;
  const animal = deps.activeAnimal;

  const openPacket = () => {
    const packet = buildVetVisitPacket(
      animal,
      deps.weightPoints,
      deps.activeAnimalLogs,
      todayDateIso()
    );
    deps.setPreviewDoc({
      title: `Vet Visit Packet — ${animal.name || animal.tattoo || 'Animal'}`,
      filename: buildVetVisitPacketFileName(animal),
      html: renderVetVisitPacketHtml(packet, {
        workspaceName: deps.settings.workspaceName,
        vetContact: deps.settings.vetContact,
        emergencyContact: deps.settings.emergencyContact,
      }),
    });
  };

  return (
    <button
      type="button"
      onClick={openPacket}
      title="Print a one-page vet visit summary with weights, care notes and active withdrawal holds"
      className="min-h-[44px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap"
    >
      <Printer className="w-3.5 h-3.5" aria-hidden="true" />
      Vet Visit Packet
    </button>
  );
}
