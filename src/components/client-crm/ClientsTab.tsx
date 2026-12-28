/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: the buyer directory cards: contact preferences, tags and per-client counts.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Client directory tab: buyer cards with contact preferences, tags and record counts.
 *
 * Split out of `src/components/ClientCrmScreen.tsx`; the screen keeps every hook, handler,
 * lock and dialog ref and passes a `Pick<CrmBindings, …>` slice in. Move markup between the
 * panels and the screen freely, but keep the pick list honest — it is the module's inputs.
 */

import type { CrmBindings } from './crmTypes';
import { formatClientKindLabel, formatPreferredContactLabel } from '../../domain/clientCrm';
import { Edit3, Mail, MapPin, Phone, Trash2, UserPlus, Users } from 'lucide-react';
import { SampleDataModuleNote } from '../SampleDataModuleNote';

export function ClientsTab({ bindings }: { bindings: Pick<
    CrmBindings,
    | 'activeTab'
    | 'animalReservations'
    | 'filteredClients'
    | 'clientKindFilterActive'
    | 'handleDeleteWithConfirm'
    | 'onDeleteClient'
    | 'openEditClientModal'
    | 'openNewClientModal'
    | 'openNewReservationModal'
    | 'openNewWaitlistModal'
    | 'pendingDeleteKey'
    | 'waitlistEntries'
  > }) {
  const { activeTab, animalReservations, filteredClients, clientKindFilterActive, handleDeleteWithConfirm, onDeleteClient, openEditClientModal, openNewClientModal, openNewReservationModal, openNewWaitlistModal, pendingDeleteKey, waitlistEntries } = bindings;
  return (
    <>
          {activeTab === 'clients' && (
            <div className="space-y-3">
              {filteredClients.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[var(--workspace-border)] p-8 text-center space-y-2">
                  <p className="text-sm font-medium">
                    {clientKindFilterActive
                      ? 'No buyer contacts match the current filter.'
                      : 'No buyer contacts yet.'}
                  </p>
                  <p className="text-xs text-[var(--workspace-muted)]">
                    Save repeat show homes, 4-H/FFA families, homestead buyers, and preferred contact details here.
                  </p>
                  <SampleDataModuleNote />
                  <button
                    type="button"
                    onClick={openNewClientModal}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <UserPlus className="w-4 h-4" aria-hidden="true" />
                    Add First Client
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {filteredClients.map((client) => {
                    const resCount = animalReservations.filter((r) => r.clientId === client.id).length;
                    const waitCount = waitlistEntries.filter((w) => w.clientId === client.id).length;
                    const deleteKey = `cli-${client.id}`;

                    return (
                      <article
                        key={client.id}
                        className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-4 flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h3 className="privacy-sensitive text-sm font-semibold truncate">{client.fullName}</h3>
                              {client.ranchOrHerdName && (
                                <div className="privacy-sensitive text-xs text-[var(--workspace-muted)] truncate">
                                  {client.ranchOrHerdName}
                                </div>
                              )}
                            </div>
                            <span className="px-2 py-0.5 rounded-md bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-[11px] font-medium shrink-0">
                              {formatClientKindLabel(client.clientKind)}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--workspace-muted)]">
                            <span className="inline-flex items-center gap-1">
                              <Users className="w-3.5 h-3.5" aria-hidden="true" />
                              Prefers {formatPreferredContactLabel(client.preferredContact)}
                            </span>
                            {client.phone && (
                              <span className="inline-flex items-center gap-1">
                                <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                                <span className="privacy-sensitive">{client.phone}</span>
                              </span>
                            )}
                            {client.email && (
                              <span className="inline-flex items-center gap-1">
                                <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                                <span className="privacy-sensitive">{client.email}</span>
                              </span>
                            )}
                            {client.cityState && (
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                                <span className="privacy-sensitive">{client.cityState}</span>
                              </span>
                            )}
                          </div>

                          {client.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {client.tags.map((tag) => (
                                <span
                                  key={tag}
                                  className="px-2 py-0.5 rounded-md bg-[var(--workspace-sage-tint)] text-[11px] font-medium text-[var(--workspace-sage)]"
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          )}

                          {client.notes && (
                            <p className="text-xs text-[var(--workspace-muted)]">{client.notes}</p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--workspace-border)]/70">
                          <span className="text-base text-[var(--workspace-muted)] font-mono tabular-nums">
                            {resCount} reservation{resCount === 1 ? '' : 's'} · {waitCount} waitlist
                          </span>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openNewWaitlistModal(client)}
                              className="min-h-[44px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-[11px] font-semibold"
                            >
                              + Waitlist
                            </button>
                            <button
                              type="button"
                              onClick={() => openNewReservationModal({ client })}
                              className="min-h-[44px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-[11px] font-semibold"
                            >
                              + Reserve
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditClientModal(client)}
                              aria-label={`Edit ${client.fullName}`}
                              className="min-h-[44px] min-w-[44px] px-2 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-[11px] inline-flex items-center justify-center"
                            >
                              <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleDeleteWithConfirm(deleteKey, () => onDeleteClient(client.id))
                              }
                              className={`min-h-[44px] min-w-[44px] px-2 py-1 rounded-lg border text-[11px] inline-flex items-center justify-center ${
                                pendingDeleteKey === deleteKey
                                  ? 'border-[var(--workspace-terracotta)] bg-[var(--workspace-terracotta-tint)] text-[var(--workspace-terracotta)] font-semibold'
                                  : 'border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-[var(--workspace-muted)]'
                              }`}
                            >
                              {pendingDeleteKey === deleteKey ? 'Confirm Delete' : <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />}
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}
    </>
  );
}
