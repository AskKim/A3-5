/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The entry-form / remark-cards print preview and the E-Leg certificate
 * lightbox.
 * PART 2 — FOR AI / DEVELOPERS: Extracted from `ShowsScreen.tsx` so the host stays small.
 */
import { PrintPreviewModal } from '../PrintPreviewModal';
import { CertificateLightbox } from '../speciesDashboard/CertificateLightbox';
import { SHOW_FIELD_LABEL_CLASS, SHOW_INPUT_44_CLASS } from './showsShared';
import type { ShowsScreenState } from './showsScreenState';

export function ShowsScreenModals({ state }: { state: ShowsScreenState }) {
  const {
    eLegLightbox,
    closeELegLightbox,
    eLegLightboxRef,
    woolModuleVisible,
    showDocPreview,
    setShowDocPreview,
    showDocSyncBreeder,
    updateShowDocPreviewField,
    setShowDocSyncBreeder,
    renderedShowDocument,
  } = state;

  return (
    <>
      {showDocPreview && renderedShowDocument && (
        <PrintPreviewModal
          title={renderedShowDocument.title}
          filename={renderedShowDocument.filename}
          htmlContent={renderedShowDocument.html}
          mailtoUrl={renderedShowDocument.mailtoUrl}
          plainTextSummary={renderedShowDocument.plainTextSummary}
          onClose={() => setShowDocPreview(null)}
          extraToolbarContent={
            <div className="w-full flex flex-wrap items-end gap-2 pt-2 border-t border-[var(--workspace-border)] text-base">
              <label className="flex flex-col gap-0.5">
                <span className={SHOW_FIELD_LABEL_CLASS}>
                  Document
                </span>
                <select
                  value={showDocPreview.kind}
                  onChange={(e) =>
                    setShowDocPreview((prev) =>
                      prev
                        ? {
                            ...prev,
                            kind: e.target.value === 'remark_cards' ? 'remark_cards' : 'entry_form',
                          }
                        : prev
                    )
                  }
                  className={SHOW_INPUT_44_CLASS}
                >
                  <option value="entry_form">Show Entry Form</option>
                  <option value="remark_cards">Show Remark Cards</option>
                </select>
              </label>

              <label className="flex flex-col gap-0.5">
                <span className={SHOW_FIELD_LABEL_CLASS}>
                  Division
                </span>
                <select
                  value={showDocPreview.division}
                  onChange={(e) =>
                    setShowDocPreview((prev) =>
                      prev
                        ? { ...prev, division: e.target.value === 'Youth' ? 'Youth' : 'Open' }
                        : prev
                    )
                  }
                  className={SHOW_INPUT_44_CLASS}
                >
                  <option value="Open">Open</option>
                  <option value="Youth">Youth</option>
                </select>
              </label>

              <label className="flex flex-col gap-0.5">
                <span className={SHOW_FIELD_LABEL_CLASS}>
                  Exhibitor
                </span>
                <input
                  type="text"
                  value={showDocPreview.exhibitorName}
                  onChange={(e) => updateShowDocPreviewField('exhibitorName', e.target.value)}
                  placeholder="Exhibitor Name"
                  className={`${SHOW_INPUT_44_CLASS} w-36 privacy-sensitive`}
                />
              </label>

              <label className="flex flex-col gap-0.5">
                <span className={SHOW_FIELD_LABEL_CLASS}>
                  Exhibitor Phone
                </span>
                <input
                  type="tel"
                  value={showDocPreview.exhibitorPhone}
                  onChange={(e) => updateShowDocPreviewField('exhibitorPhone', e.target.value)}
                  placeholder="Phone"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  className={`${SHOW_INPUT_44_CLASS} w-36 privacy-sensitive`}
                />
              </label>

              <label className="flex flex-col gap-0.5">
                <span className={SHOW_FIELD_LABEL_CLASS}>
                  Exhibitor Email
                </span>
                <input
                  type="email"
                  value={showDocPreview.exhibitorEmail}
                  onChange={(e) => updateShowDocPreviewField('exhibitorEmail', e.target.value)}
                  placeholder="Email"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  className={`${SHOW_INPUT_44_CLASS} w-44 privacy-sensitive`}
                />
              </label>

              <label className="flex flex-col gap-0.5">
                <span className={SHOW_FIELD_LABEL_CLASS}>
                  Exhibitor Address
                </span>
                <input
                  type="text"
                  value={showDocPreview.exhibitorAddress}
                  onChange={(e) => updateShowDocPreviewField('exhibitorAddress', e.target.value)}
                  placeholder="Street, city, ZIP"
                  className={`${SHOW_INPUT_44_CLASS} w-52 privacy-sensitive`}
                />
              </label>

              <label className="flex flex-col gap-0.5">
                <span className={SHOW_FIELD_LABEL_CLASS}>
                  Registry No.
                </span>
                <input
                  type="text"
                  value={showDocPreview.exhibitorArbaNumber}
                  onChange={(e) => updateShowDocPreviewField('exhibitorArbaNumber', e.target.value)}
                  placeholder="Optional"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  className={`${SHOW_INPUT_44_CLASS} w-28 privacy-sensitive`}
                />
              </label>

              <label className="inline-flex items-center gap-1.5 min-h-[44px]! px-2 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={showDocSyncBreeder}
                  onChange={(e) => setShowDocSyncBreeder(e.target.checked)}
                />
                <span>Update my saved breeder info</span>
              </label>

              {showDocPreview.kind === 'entry_form' ? (
                <>
                  <label className="flex flex-col gap-0.5">
                    <span className={SHOW_FIELD_LABEL_CLASS}>
                      Secretary Email
                    </span>
                    <input
                      type="email"
                      value={showDocPreview.secretaryEmail}
                      onChange={(e) =>
                        setShowDocPreview((prev) =>
                          prev ? { ...prev, secretaryEmail: e.target.value } : prev
                        )
                      }
                      placeholder="secretary@example.org"
                      className={`${SHOW_INPUT_44_CLASS} w-44`}
                    />
                  </label>
                  <label className="flex flex-col gap-0.5">
                    <span className={SHOW_FIELD_LABEL_CLASS}>
                      Fee / Animal ($)
                    </span>
                    <input
                      type="text"
                      value={showDocPreview.entryFeePerAnimal}
                      onChange={(e) =>
                        setShowDocPreview((prev) =>
                          prev ? { ...prev, entryFeePerAnimal: e.target.value } : prev
                        )
                      }
                      placeholder="e.g. 5.00"
                      className={`${SHOW_INPUT_44_CLASS} w-24`}
                    />
                  </label>
                  {woolModuleVisible && (
                    <label className="inline-flex items-center gap-1.5 min-h-[44px]! px-2 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={showDocPreview.includeFurWool}
                        onChange={(e) =>
                          setShowDocPreview((prev) =>
                            prev ? { ...prev, includeFurWool: e.target.checked } : prev
                          )
                        }
                      />
                      <span>Enter Fur / Wool</span>
                    </label>
                  )}
                </>
              ) : (
                <label className="flex flex-col gap-0.5">
                  <span className={SHOW_FIELD_LABEL_CLASS}>
                    Card Layout
                  </span>
                  <select
                    value={showDocPreview.remarkLayout}
                    onChange={(e) =>
                      setShowDocPreview((prev) =>
                        prev
                          ? { ...prev, remarkLayout: e.target.value === '1up' ? '1up' : '4up' }
                          : prev
                      )
                    }
                    className={SHOW_INPUT_44_CLASS}
                  >
                    <option value="4up">4-Up Letter Sheet</option>
                    <option value="1up">1-Up (4x6 Index / Thermal)</option>
                  </select>
                </label>
              )}
            </div>
          }
        />
      )}

      {eLegLightbox && (
        <CertificateLightbox
          eLegLightbox={eLegLightbox}
          closeELegLightbox={closeELegLightbox}
          eLegLightboxRef={eLegLightboxRef}
        />
      )}
    </>
  );
}
