/** @license SPDX-License-Identifier: AGPL-3.0-or-later */
import { Component, Suspense, lazy, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  onExitToSettings: () => void;
  onExitToHome: () => void;
}
const Inner = lazy(() =>
  import('./DevelopmentErrorBoundaryImpl').then((m) => ({ default: m.Impl })),
);
export class DevelopmentErrorBoundary extends Component<Props, { e: Error | null }> {
  state = { e: null as Error | null };
  static getDerivedStateFromError(e: Error) {
    return { e };
  }
  render() {
    const e = this.state.e;
    if (!e) return this.props.children;
    return (
      <Suspense fallback={null}>
        <Inner {...this.props} e={e} />
      </Suspense>
    );
  }
}
