# Team docs bundle audit (307)

## PART 1 — FOR HUMANS

Audit of how the Admin pages and the team markdown reach the browser. The six Admin pages in
`src/app/adminDocs/` are not imported by app source: three load at build time into the lazy Admin
chunk, and three are not bundled at all. Team markdown is served as plain files and fetched only
when a file is opened. No doc text reaches the main bundle or the boot path.

No source change was made. The keeper build stayed the same: main bundle 340 KiB, precache 121
entries / 4407.96 KiB.

## PART 2 — FOR AI / DEVELOPERS

Audit of how `src/app/adminDocs/` pages and the team markdown reach the browser.

## Findings

- `src/app/adminDocs/` (6 files, ~36 KiB) is not imported by any app source. Three of them (AGENT_EXPECTATIONS.md, PRE_RELEASE_DEVICE_VERIFICATION.md, PROJECT_RULES.md) are read at build time by `scripts/vite-plugin-prompts-prose.ts` into `virtual:admin-data`, which loads with the lazy Admin chunk. The other three (RUN_PERMISSIONS.md, RUN_RULES.md, SOURCES_AND_TRAPS.md) are not bundled at all.
- Team markdown (`docs/agent/team/README.md`, `src/app/adminDocs/team/*.md`, including the 200 KiB LANDED.md) is served by `scripts/vite-plugin-teamwork-docs.ts` as plain `assets/teamwork/*.md` and fetched at runtime by `TeamworkViewerPage` only when a file is opened. It is not in the main bundle or the service-worker precache.
- No doc text reaches the main bundle or the boot path. Nothing qualified for conversion to a lazy raw import, so no source change was made. `src/app/adminDocs/team/LANDED.md` was left untouched.

## Size numbers (keeper build)

- Before: main bundle `index-*.js` 340 KiB; precache 121 entries / 4407.96 KiB.
- After: unchanged (no change).
