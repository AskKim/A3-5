// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * A route whose module is hidden must show the existing hidden-module notice and open Home,
 * never a silent Home.
 */

import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  clearSandboxModuleOverrides,
  resetSandboxModuleOverridesCache,
  setSandboxModuleOverride,
} from '../../app/moduleHiderIds';
import { useMemoAndTaskActions } from '../workspaceStore/useMemoAndTaskActions';

vi.mock('../workspaceStore/useTaskCalendarActions', () => ({
  useTaskCalendarActions: () => ({}),
}));

function renderNavigation() {
  const setRoute = vi.fn();
  const setMemoScope = vi.fn();
  const setStatusMessage = vi.fn();
  const { result } = renderHook(() =>
    useMemoAndTaskActions(
      {} as never,
      {} as never,
      { current: null },
      null,
      null,
      vi.fn(),
      vi.fn(),
      vi.fn(),
      vi.fn(),
      vi.fn(),
      vi.fn(),
      setStatusMessage,
      setMemoScope,
      setRoute
    )
  );
  return { result, setRoute, setMemoScope, setStatusMessage };
}

afterEach(() => {
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
  vi.clearAllMocks();
});

describe('store route navigation', () => {
  it('shows the hidden-module notice and opens Home for a hidden route', () => {
    setSandboxModuleOverride('breeding', 'hidden');
    resetSandboxModuleOverridesCache();
    const { result, setRoute, setMemoScope, setStatusMessage } = renderNavigation();

    act(() => result.current[1]('breeding'));

    expect(setStatusMessage).toHaveBeenCalledWith(
      'That link needs a screen this app does not include. It opens on the home screen instead.'
    );
    expect(setRoute).toHaveBeenCalledWith('home');
    expect(setRoute).not.toHaveBeenCalledWith('breeding');
    expect(setMemoScope).toHaveBeenCalledWith('species');
  });

  it('opens a visible route without a notice', () => {
    const { result, setRoute, setStatusMessage } = renderNavigation();

    act(() => result.current[1]('bench'));

    expect(setRoute).toHaveBeenCalledWith('bench');
    expect(setStatusMessage).not.toHaveBeenCalled();
  });
});
