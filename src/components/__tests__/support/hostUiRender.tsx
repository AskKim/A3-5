/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Testing Library render helpers that mount the app's real Pedigree host UI bridge, so extracted
 * @askkim plugin screens, modals and hooks have the host dialogs and print preview they expect.
 */
import {
  render as rtlRender,
  renderHook as rtlRenderHook,
  type RenderHookOptions,
  type RenderOptions,
  type RenderResult,
} from '@testing-library/react';
import type { ReactElement, ReactNode } from 'react';
import { PedigreeHostUiBridge } from '../../PedigreeHostUiBridge';

function HostUiWrapper({ children }: { children: ReactNode }) {
  return <PedigreeHostUiBridge>{children}</PedigreeHostUiBridge>;
}

export function render(ui: ReactElement, options?: RenderOptions): RenderResult {
  return rtlRender(ui, { wrapper: HostUiWrapper, ...options });
}

export function renderHook<Result, Props>(
  hook: (initialProps: Props) => Result,
  options?: RenderHookOptions<Props>
) {
  return rtlRenderHook(hook, { wrapper: HostUiWrapper, ...options });
}
