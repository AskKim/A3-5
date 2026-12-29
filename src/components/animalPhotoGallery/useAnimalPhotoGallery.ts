/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { usePhotoState } from './usePhotoState';
import { usePhotoActions } from './usePhotoActions';

export function useAnimalPhotoGallery(props: Parameters<typeof usePhotoState>[0]) {
  const state = usePhotoState(props);
  const actions = usePhotoActions(state);
  return { ...state, ...actions };
}
