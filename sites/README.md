# `sites/` — Hosted Build Staging

This folder is the bridge between the app's normal `dist/` build and a hosted copy. Nothing here is
imported by the app or by the build; it is read only when a build is staged for upload.

## What each file does

| Path | Owns |
| --- | --- |
| `deploy.json` | The upload manifest: the entry Worker (`worker.js`), its compatibility date, and the asset directory (`./public`). |
| `worker.js` | The Worker that serves the staged assets, falling through to `env.ASSETS` for everything that is not its own route. |
| `wrangler.local.jsonc` | Local development bindings for `wrangler dev`, kept beside the manifest so a local run uses the same asset root. |
| `public/` | **Generated, gitignored.** The staged copy of `dist/` that the upload reads. Never edit it by hand. |

## How it is produced

`npm run sites:stage` (`scripts/sites-stage.mjs`) copies `dist/` into `public/` byte for byte, leaving
out only what the host refuses — hidden entries, source maps and anything over its per-file limit — and
exits non-zero if a file would still be rejected. Because a hidden module's payloads are removed from
`dist/` by the build, the staged copy never carries them either.

## Rules

- **Stage after a build, never before.** `sites:stage` reads `dist/`; a stale `dist/` stages a stale app.
- **`public/` is output.** It is gitignored, rebuilt on every staging run, and must not be committed.
- **The manifest names the upload.** Adding a Worker module or changing the asset root is an edit to
  `deploy.json`, not to the upload command.
