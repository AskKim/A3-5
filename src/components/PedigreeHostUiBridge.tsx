/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Hands the app's shared dialog, header, print preview, and download helpers
 * once to every plugin screen so extracted packages do not duplicate app chrome.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Mounts `<PedigreeHostUiProvider>` (`@askkim/pedigree-host/ui`) around plugin route screens so
 * extracted `@askkim/*` screens call `usePedigreeHostUi()` instead of importing host components or
 * threading per-screen `render*` slot props. Kept in `src/components/` to preserve the layer rule
 * (`app` must not import `components`), and mounted by plugin routes rather than `routes/index.tsx`
 * so the keeper release bundle and precache budgets stay untouched when those plugins are hidden.
 */

import { lazy, Suspense, type ComponentProps, type ReactNode } from 'react';
import {
  PedigreeHostUiProvider,
  type PedigreeHostPrintPreviewModalProps,
  type PedigreeHostUiValue,
} from '@askkim/pedigree-host/ui';
import { isAppRouteEnabled } from '@app/ModuleHider';
import { DialogShell } from './DialogShell';
import { HubPageHeader } from './HubPageHeader';

const LazyPrintPreviewModal = lazy(() =>
  import('./PrintPreviewModal').then((m) => ({
    default: m.PrintPreviewModal,
  }))
);

function HostPrintPreviewModal(props: PedigreeHostPrintPreviewModalProps) {
  return (
    <Suspense fallback={null}>
      <LazyPrintPreviewModal
        title={props.title}
        filename={props.filename}
        htmlContent={props.htmlContent}
        headerNotice={props.headerNotice}
        extraToolbarContent={props.extraToolbarContent}
        mailtoUrl={props.mailtoUrl}
        plainTextSummary={props.plainTextSummary}
        moduleBadgeId={
          props.moduleBadgeId as ComponentProps<typeof LazyPrintPreviewModal>['moduleBadgeId']
        }
        onDownloadPdf={props.onDownloadPdf}
        onClose={props.onClose}
      />
    </Suspense>
  );
}

const HOST_UI_VALUE: PedigreeHostUiValue = {
  DialogShell,
  HubPageHeader,
  PrintPreviewModal: HostPrintPreviewModal,
  downloadTextFile: async (filename, content, mimeType) => {
    const { downloadTextFile } = await import('@utils/webFileActions');
    await downloadTextFile(filename, content, mimeType);
  },
  isAppRouteEnabled: (route) =>
    isAppRouteEnabled(route as Parameters<typeof isAppRouteEnabled>[0]),
};

export function PedigreeHostUiBridge({ children }: { children: ReactNode }) {
  return (
    <PedigreeHostUiProvider value={HOST_UI_VALUE}>
      {children}
    </PedigreeHostUiProvider>
  );
}
