/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The 4-H and FFA project books screens.
 * PART 2 — FOR AI / DEVELOPERS: Thin host wrapper mounting `<PedigreeHostUiBridge>` around
 * `@askkim/pedigree-economics/YouthProjectBooksScreen`. The youth project book state lives in the
 * package's shared `YouthProjectBooksEditor`, so the economics screen and this standalone route
 * render one copy.
 */

import { useEffect, useRef, type ComponentProps } from 'react';
import { YouthProjectBooksScreen as PluginYouthProjectBooksScreen } from '@askkim/pedigree-economics/YouthProjectBooksScreen';
import { PedigreeHostUiBridge } from './PedigreeHostUiBridge';

export type YouthProjectBooksScreenProps = ComponentProps<typeof PluginYouthProjectBooksScreen>;

export function YouthProjectBooksScreen(props: YouthProjectBooksScreenProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const heading = rootRef.current?.querySelector('h1');
    if (heading && !heading.id) heading.id = 'page-title';
  }, []);
  return (
    <PedigreeHostUiBridge>
      <div ref={rootRef} style={{ display: 'contents' }}>
        <PluginYouthProjectBooksScreen {...props} />
      </div>
    </PedigreeHostUiBridge>
  );
}
