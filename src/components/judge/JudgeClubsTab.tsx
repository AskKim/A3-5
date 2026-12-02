/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The club contacts directory tab: its toolbar and the contact cards.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Region extracted verbatim from `JudgeNotebookScreen.tsx` on 2026-12-02 (IMP-574). The screen owns
 * every handler, submit lock and piece of state; this module renders the same element tree in the
 * same order and keeps the same guards, formatting and copy.
 */
import { Mail, MapPin, Phone, Plus, Search, Trash2 } from 'lucide-react';
import { JudgeAssignment, JudgeClubContact } from '../../domain/models';
import type { JudgeTabId } from './judgeNotebookTypes';
import type { Dispatch, SetStateAction } from 'react';

export interface JudgeClubsTabProps {
  actionLock: { lockedKeys: string[]; hasAnyLocked: boolean; isKeyLocked: (key: string) => boolean; runKeyLocked: <T>(key: string, fn: () => T | Promise<T>) => Promise<{ skipped: boolean; value?: T | undefined; }>; };
  activeTab: JudgeTabId;
  clubSearch: string;
  confirmDeleteClubId: string | null;
  filteredClubs: JudgeClubContact[];
  handleOpenEditClub: (club: JudgeClubContact) => void;
  handleOpenNewAssignment: (club?: JudgeClubContact | undefined) => void;
  handleOpenNewClub: () => void;
  setActiveTab: Dispatch<SetStateAction<JudgeTabId>>;
  setClubSearch: Dispatch<SetStateAction<string>>;
  setConfirmDeleteClubId: Dispatch<SetStateAction<string | null>>;
  judgeAssignments: JudgeAssignment[];
  onDeleteJudgeClub: (id: string) => void | Promise<void>;
}

export function JudgeClubsTab({
  actionLock,
  activeTab,
  clubSearch,
  confirmDeleteClubId,
  filteredClubs,
  handleOpenEditClub,
  handleOpenNewAssignment,
  handleOpenNewClub,
  setActiveTab,
  setClubSearch,
  setConfirmDeleteClubId,
  judgeAssignments,
  onDeleteJudgeClub,
}: JudgeClubsTabProps) {
  return (
    <>
{/* TAB 4: CLUB CONTACTS DIRECTORY */}
{activeTab === 'clubs' && (
  <section className="space-y-4">
    <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="relative flex-1 min-w-[200px]">
        <Search
          className="w-4 h-4 text-[var(--workspace-muted)] absolute left-3 top-1/2 -translate-y-1/2"
          aria-hidden="true"
        />
        <input
          type="search"
          value={clubSearch}
          onChange={(e) => setClubSearch(e.target.value)}
          placeholder="Search club name, secretary, city, venue..."
          aria-label="Search host clubs"
          className="w-full min-h-[40px] pl-9 pr-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
        />
      </div>

      <button
        type="button"
        onClick={handleOpenNewClub}
        className="min-h-[42px] px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center justify-center gap-2 shrink-0"
      >
        <Plus className="w-4 h-4" aria-hidden="true" />
        <span>Add Club Contact</span>
      </button>
    </div>

    {filteredClubs.length === 0 ? (
      <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-8 text-center space-y-3">
        <p className="text-sm font-semibold">No host clubs saved yet</p>
        <p className="text-xs text-[var(--workspace-muted)] max-w-md mx-auto">
          Add show clubs, superintendents, and secretaries so new judging bids and contracts
          auto-fill venue and contact details.
        </p>
        <button
          type="button"
          onClick={handleOpenNewClub}
          className="min-h-[40px] px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Add First Club</span>
        </button>
      </div>
    ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {filteredClubs.map((club) => {
          const showCount = judgeAssignments.filter((a) => a.clubId === club.id).length;
          return (
            <article
              key={club.id}
              className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 space-y-3 text-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-display text-base font-semibold text-[var(--workspace-ink)]">
                    {club.clubName}
                  </h3>
                  <div className="text-[11px] text-[var(--workspace-muted)]">
                    {club.sanctioningBody} · {showCount} assignment{showCount === 1 ? '' : 's'}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleOpenEditClub(club)}
                    aria-label={`Edit ${club.clubName}`}
                    className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)]"
                  >
                    Edit
                  </button>
                  {confirmDeleteClubId === club.id ? (
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        disabled={actionLock.isKeyLocked(`del-club:${club.id}`)}
                        onClick={() =>
                          void actionLock.runKeyLocked(`del-club:${club.id}`, async () => {
                            await onDeleteJudgeClub(club.id);
                            setConfirmDeleteClubId(null);
                          })
                        }
                        className="min-h-[34px] px-2 py-1 rounded-lg bg-[var(--workspace-terracotta)] text-white font-semibold"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteClubId(null)}
                        className="min-h-[34px] px-2 py-1 rounded-lg border border-[var(--workspace-border)]"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteClubId(club.id)}
                      aria-label={`Delete ${club.clubName}`}
                      className="min-h-[34px] min-w-[34px] rounded-lg border border-[var(--workspace-border)] hover:bg-[var(--workspace-terracotta-tint)] text-[var(--workspace-muted)] hover:text-[var(--workspace-terracotta)] inline-flex items-center justify-center"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-1 text-[var(--workspace-muted)]">
                {club.contactPerson && (
                  <div>
                    <strong className="text-[var(--workspace-ink)]">{club.contactPerson}</strong>
                    {club.roleTitle ? ` (${club.roleTitle})` : ''}
                  </div>
                )}
                {club.email && (
                  <div className="inline-flex items-center gap-1.5 mr-4">
                    <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{club.email}</span>
                  </div>
                )}
                {club.phone && (
                  <div className="inline-flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{club.phone}</span>
                  </div>
                )}
                {(club.cityState || club.venueName) && (
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {[club.venueName, club.cityState].filter(Boolean).join(' · ')}
                    </span>
                  </div>
                )}
                {club.notes && <p className="pt-1 text-[11px]">{club.notes}</p>}
              </div>

              <div className="pt-2 border-t border-[var(--workspace-border)]/70">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('assignments');
                    handleOpenNewAssignment(club);
                  }}
                  className="min-h-[34px] px-3 py-1 rounded-xl border border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)] text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>New Show Bid for Club</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
    )}
  </section>
)}
    </>
  );
}
