/** @license SPDX-License-Identifier: AGPL-3.0-or-later */
/**
 * Tiny boot-safe boundary: children render synchronously so route tests and Admin see their
 * content at once; the full recovery UI loads only after an error is caught.
 */
import { Component, Suspense, lazy, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  onExitToSettings: () => void;
  onExitToHome: () => void;
}
const Inner = lazy(async () => ({
  default: (await import('./DevelopmentErrorBoundaryImpl')).DevelopmentErrorBoundaryImpl,
}));
export class DevelopmentErrorBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <Suspense fallback={null}>
        <Inner {...this.props}>{this.props.children}</Inner>
      </Suspense>
    );
  }
}
