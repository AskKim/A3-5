/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The shape of everything the print preview is handed and everything its panels
 * are allowed to touch, in one place so the seven panels cannot quietly grow their own copy.
 * PART 2 — FOR AI / DEVELOPERS: `PrintPreviewModalProps` is the modal's public surface, unchanged and
 * moved verbatim; `PrintPreviewController` is the typed object the modal builds from its own hooks,
 * handlers and refs, and `PrintPreviewBindings` is the flat `props & controller` the panels take a
 * `Pick<…>` slice of.
 */
import type { ReactNode } from 'react';
import type { BinderOptions } from '../../domain/binder';
import type { BatchPrintOptions } from '../../domain/batchPrint';
import type { PedigreePrintOptions } from '../../domain/syncAndExports';
import type { AppModuleId } from '../../app/moduleHiderIds';
import type { PhotoWatermarkOptions } from '../../domain/photoWatermark';

export type PrintPreviewFileActionKind = 'download' | 'share' | 'pdf';

export interface PrintPreviewFileError {
  action: PrintPreviewFileActionKind;
  title: string;
  detail: string;
}

export interface PrintPreviewModalProps {
  title: string;
  filename: string;
  htmlContent: string;
  headerNotice?: ReactNode;
  includePrimaryPhoto?: boolean;
  onToggleIncludePrimaryPhoto?: (include: boolean) => void;
  includeCageCardQr?: boolean;
  onToggleIncludeCageCardQr?: (include: boolean) => void;
  pedigreePrintOptions?: PedigreePrintOptions;
  onChangePedigreePrintOptions?: (next: PedigreePrintOptions) => void;
  pedigreeDocMode?: 'formal_certificate' | 'shareable_card';
  onChangePedigreeDocMode?: (mode: 'formal_certificate' | 'shareable_card') => void;
  breederLogoDataUrl?: string;
  onUpdateBreederLogo?: (dataUrl: string | undefined) => void;
  onDownloadPdf?: () => Promise<void>;
  binderPrintOptions?: BinderOptions;
  onChangeBinderPrintOptions?: (next: BinderOptions) => void;
  binderArchivedCount?: number;
  batchPrintOptions?: BatchPrintOptions;
  onChangeBatchPrintOptions?: (next: BatchPrintOptions) => void;
  batchAnimalCount?: number;
  batchPageCount?: number;
  batchPhotoHydrating?: boolean;
  watermark?: {
    options: PhotoWatermarkOptions | null;
    onChange: (next: PhotoWatermarkOptions) => void;
    farmName: string;
  };
  extraToolbarContent?: ReactNode;
  mailtoUrl?: string;
  plainTextSummary?: string;
  onClose: () => void;
  /**
   * The module this preview belongs to, when the preview is that module's own surface.
   *
   * The print modal is shared, so it carries no id of its own: the binder preview passes `binder`
   * and every other caller leaves it off, which keeps the inspector's pill off a screen that is
   * only borrowing the modal.
   */
  moduleBadgeId?: AppModuleId;
}


/** Everything the modal's own hooks and handlers expose to its panels, typed once. */
export interface PrintPreviewController {
  applyZoomCentered: (nextZoom: number) => void;
  batchAnimalCount: number;
  batchPageCount: number;
  batchPhotoHydrating: boolean;
  binderArchivedCount: number;
  canShareHtml: boolean;
  copiedSummary: boolean;
  copiedSummaryTimerRef: { current: number | null };
  dismissFileActionError: () => void;
  docSize: { width: number; height: number };
  effectiveBreederLogoUrl: string | undefined;
  fileActionBusy: PrintPreviewFileActionKind | null;
  fileActionError: PrintPreviewFileError | null;
  fitZoom: number;
  handleDownloadHtm: () => void;
  handleDownloadPdf: () => void;
  handleIframeLoad: () => void;
  handlePrint: () => void;
  handleShareHtm: () => void;
  handleUploadPreviewLogo: (e: React.ChangeEvent<HTMLInputElement>) => Promise<void>;
  pedigreeDocMode: 'formal_certificate' | 'shareable_card';
  iframeRef: { current: HTMLIFrameElement | null };
  isMountedRef: { current: boolean };
  logoInputRef: { current: HTMLInputElement | null };
  logoUploading: boolean;
  printBlockedMessage: string | null;
  printFitNotice: string | null;
  shareFallbackNotice: string | null;
  setCopiedSummary: (copied: boolean) => void;
  setFileActionError: (error: PrintPreviewFileError | null) => void;
  setPrintBlockedMessage: (message: string | null) => void;
  shareReasonId: string;
  sizerRef: { current: HTMLDivElement | null };
  viewportRef: { current: HTMLDivElement | null };
  zoom: number;
  zoomLabelRef: { current: HTMLButtonElement | null };
}

/** The flat surface a panel takes a `Pick<…>` of. */
export type PrintPreviewBindings = PrintPreviewModalProps & PrintPreviewController;
