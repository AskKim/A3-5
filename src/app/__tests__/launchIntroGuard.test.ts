// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The launch intro must never leave a blank page. React's first commit empties
 * #root even when it renders nothing, so this suite loads the real guard block from
 * `public/boot/guard.js` and proves the intro comes back after that empty commit and goes away only
 * once the app's own content is in #root.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The block is extracted from the shipped file rather than re-implemented here, so the assertion is
 * about the guard that actually runs before React, not a copy of it that can drift. jsdom supplies
 * `document` and `MutationObserver`; MutationObserver callbacks land on a later task, hence the
 * `settle()` hop after each mutation.
 */
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const GUARD_PATH = path.resolve(process.cwd(), 'public/boot/guard.js');
const INTRO_MARKER = '(function keepIntroUntilAppPaints() {';
const INTRO_END = '})();';

/** The panel as `index.html` authors it, inside #root, with the app not yet mounted. */
function mountBootShell(): void {
  document.body.innerHTML = [
    '<div id="root">',
    '  <div class="pedigree-static-intro">',
    '    <h1>The Free Pedigree Project</h1>',
    '    <div class="pedigree-static-status" role="status">Loading… please wait.</div>',
    '  </div>',
    '</div>',
  ].join('\n');
}

/** The shipped block, from `(function keepIntroUntilAppPaints() {` through its `})();`. */
function introGuardSource(): string {
  const source = fs.readFileSync(GUARD_PATH, 'utf8');
  const start = source.indexOf(INTRO_MARKER);
  if (start === -1) {
    throw new Error(`public/boot/guard.js no longer declares ${INTRO_MARKER}`);
  }
  const end = source.indexOf(INTRO_END, start);
  if (end === -1) {
    throw new Error('public/boot/guard.js: keepIntroUntilAppPaints has no closing })();');
  }
  return source.slice(start, end + INTRO_END.length);
}

/** Runs the real guard block against the current document. */
function runIntroGuard(): void {
  new Function(introGuardSource())();
}

/** Lets jsdom deliver the MutationObserver records for the mutations just made. */
async function settle(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0));
}

function introPanel(): Element | null {
  return document.querySelector('#root .pedigree-static-intro');
}

beforeEach(() => {
  mountBootShell();
});

afterEach(() => {
  document.body.innerHTML = '';
});

describe('keepIntroUntilAppPaints', () => {
  it("keeps the intro when React's first commit renders nothing", async () => {
    runIntroGuard();
    expect(introPanel()).not.toBeNull();

    // React clears the container on its first commit even when the tree renders nothing.
    const root = document.getElementById('root');
    if (!root) throw new Error('#root missing from the boot shell');
    root.replaceChildren();
    await settle();

    expect(root.children).toHaveLength(1);
    expect(introPanel()).not.toBeNull();
    expect(root.textContent).toContain('Loading… please wait.');
  });

  it('removes the intro once app content appears', async () => {
    runIntroGuard();

    const root = document.getElementById('root');
    if (!root) throw new Error('#root missing from the boot shell');
    const app = document.createElement('div');
    app.className = 'app-shell';
    app.textContent = 'Your herd';
    root.appendChild(app);
    await settle();

    expect(introPanel()).toBeNull();
    expect(root.querySelector('.app-shell')).not.toBeNull();
  });

  it('restores the intro after an empty commit, then removes it when content arrives', async () => {
    runIntroGuard();

    const root = document.getElementById('root');
    if (!root) throw new Error('#root missing from the boot shell');
    root.replaceChildren();
    await settle();
    expect(introPanel()).not.toBeNull();

    const app = document.createElement('main');
    app.textContent = 'Your herd';
    root.appendChild(app);
    await settle();

    expect(introPanel()).toBeNull();
    expect(root.querySelector('main')).not.toBeNull();
  });
});
