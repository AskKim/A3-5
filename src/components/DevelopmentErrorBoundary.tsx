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
const Inner = lazy(() =>
  import('./DevelopmentErrorBoundaryImpl').then((m) => ({ default: m.DevelopmentErrorBoundaryImpl })),
);
export class DevelopmentErrorBoundary extends Component<Props, { failed: boolean; error?: Error }> {
  state: { failed: boolean; error?: Error } = { failed: false };
  static getDerivedStateFromError(error: Error) {
    return { failed: true, error };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <Suspense fallback={null}>
        <Inner {...this.props} caughtError={this.state.error} />
      </Suspense>
    );
  }
}
