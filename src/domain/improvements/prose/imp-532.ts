/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-532.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose for one entry.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_532: ImprovementProse = {
  summary:
    'Four checks that only looked like checks now fail. `security-audit.yml` ran `npm audit --audit-level=high || echo "::warning::…"`, so a high or critical advisory in a shipped dependency printed a grey line and the run stayed green; it is now a bare `npm audit`, measured at "found 0 vulnerabilities" on this tree before the change. CI installed with `npm ci || npm install --legacy-peer-deps`, so a package.json/lockfile disagreement was repaired into a tree no lockfile describes; it is now a bare `npm ci`. Both `ci.yml` and `deploy-pages.yml` ended the build check with `test -f dist/404.html || cp dist/index.html dist/404.html`, papering over a lost 404 route and publishing the copy; both now fail with "Missing dist/404.html" like the robots/sitemap assertions beside them, which is safe because `public/404.html` exists and the build copies it. `.npmrc` keeps `audit=false` — IMP-068 pins it for AI Studio cold installs — so the CI audit step, not the install, is the enforcement point. AGENTS.md §5.3 now names `verify:reflow-browser` as the fourth `verify:build` gate and says to skip it by name when Chromium is absent, instead of a three-gate description that let an agent report a full pass having run three — and the reading map carries the re-measured byte figures that gate checks. `workbox-expiration` left `package.json` and the lockfile: no file in `src/`, `scripts/` or the root TypeScript imported it.',
  userIntent:
    'The owner asked for a second pass over the work agents quietly step around. These were the items where the fix is a line and the risk is nil, so they were taken here rather than handed off; everything that moves a gate or edits a broad surface went to the Antigravity handoff instead.',
  restorePlaybook: [
    'Keep each workflow edit surgical: the audit step loses only its `|| echo` tail, the install step becomes bare `npm ci`, and the 404 line changes from a `cp` fallback to the same `test -f … || { echo …; exit 1; }` shape as the robots and sitemap lines above it.',
    'Changing AGENTS.md moves its measured byte figure: `docs/agent/AGENT_READING_MAP.md` carries the per-file size, the three-file route total, the Aider sum and the §5 budget percentage, and `verify:agent-config` fails when any of them disagrees with the file.',
    '`npm audit --audit-level=high` was clean when this landed, so a red security-audit run afterwards is a real advisory and needs a dependency update, never the `|| echo` back.',
    '`workbox-expiration` was unimported; if a future runtime-cache expiry actually needs it, add it back with the import that justifies it in the same commit.',
  ],
};
