/**
 * @license
 * SPDX-FileCopyrightText: 2024-2026 AskKim
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Light lazy-route contract for the herd overlays suite: same lazy loader and named export
 * resolution, without the chunk-reload watchdog graph.
 */
import { Component, createElement, lazy, type ComponentType, type ReactNode } from 'react';

export function createLightLazyRouteMock() {
  const toLazy = (loader: () => Promise<Record<string, unknown>>, name: string) =>
    lazy(async () => {
      const mod = await loader();
      return { default: mod[name] as ComponentType };
    });
  const PassThrough = ({ children }: { children?: ReactNode }) => children ?? null;
  class RouteErrorBoundary extends Component<
    {
      routeKey: string;
      routeLabel: string;
      onNavigateHome?: () => void;
      homeButtonLabel?: string;
      children?: ReactNode;
    },
    { hasError: boolean; error: Error | null; routeKey: string }
  > {
    constructor(props: {
      routeKey: string;
      routeLabel: string;
      onNavigateHome?: () => void;
      homeButtonLabel?: string;
      children?: ReactNode;
    }) {
      super(props);
      this.state = { hasError: false, error: null, routeKey: props.routeKey };
    }
    static getDerivedStateFromError(error: Error) {
      return { hasError: true, error };
    }
    static getDerivedStateFromProps(
      props: { routeKey: string },
      state: { hasError: boolean; error: Error | null; routeKey: string }
    ) {
      if (state.routeKey === props.routeKey) return null;
      return { routeKey: props.routeKey, hasError: false, error: null };
    }
    render() {
      if (!this.state.hasError) return this.props.children ?? null;
      return createElement(
        'section',
        { role: 'alert' },
        createElement('h2', null, `Could not open ${this.props.routeLabel}`),
        createElement('p', null, this.state.error?.message ?? ''),
        this.props.onNavigateHome
          ? createElement(
              'button',
              {
                type: 'button',
                onClick: () => {
                  this.setState({ hasError: false, error: null });
                  this.props.onNavigateHome?.();
                },
              },
              this.props.homeButtonLabel ?? 'Back to Home'
            )
          : null
      );
    }
  }
  return {
    lazyNamedRoute: toLazy,
    retryableLazyNamedRoute: toLazy,
    InlineChunkBoundary: PassThrough,
    RouteErrorBoundary,
    RouteLoadingFallback: () => null,
  };
}
