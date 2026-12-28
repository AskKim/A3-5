/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Lazy wrapper for the Developer error boundary: route stubs import this tiny boot module and
 * the boundary implementation loads on demand with the Developer/Admin screen.
 */
import { Suspense, lazy, type ReactNode } from 'react';

interface DevelopmentErrorBoundaryProps {
  onExitToSettings?: () => void;
  onExitToHome?: () => void;
  children: ReactNode;
}

const Inner = lazy(async () => ({ default: (await import('./DevelopmentErrorBoundaryImpl')).DevelopmentErrorBoundaryImpl }));
const noop = () => {};

export function DevelopmentErrorBoundary(p: DevelopmentErrorBoundaryProps) {
  return (
    <Suspense fallback={null}>
      <Inner onExitToSettings={p.onExitToSettings ?? noop} onExitToHome={p.onExitToHome ?? noop}>
        {p.children}
      </Inner>
    </Suspense>
  );
}
