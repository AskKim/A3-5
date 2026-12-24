# `src/` — Application Source

The React + Vite + TypeScript app. `index.html` at the repo root loads `main.tsx`, which renders
`App.tsx`; everything else is grouped into the layers below, and each layer documents its own modules
and import rules in its own README.

## Entry files (boot-locked)

| File | Owns |
| --- | --- |
| `main.tsx` | The React root: mounts the app, installs the global error handlers and registers the service worker. |
| `App.tsx` | The shell: routing, layout, lazy screen boundaries and the providers every screen runs inside. |
| `sw.ts` | The service worker: precache, offline fallback and the update handoff the PWA update port drives. |
| `index.css` | Tailwind layers, theme tokens and the base styles the app relies on. |
| `virtualModules.d.ts` | Ambient types only, no code: the modules a build plugin supplies — today `virtual:prompts-prose`, the gzipped `/prompts/` corpus from `scripts/vite-plugin-prompts-prose.ts`. |

`main.tsx`, `App.tsx` and `index.html` are SHA-256 locked by `BOOT_ENTRY_LOCK_CHECKSUMS` in
`src/domain/bootEntryLocks.ts`. Never edit their contents or headers without a request that
names them; `npm run verify:decisions` fails when a lock no longer matches. That lock is also why
`App.tsx` and `main.tsx` are the only two modules exempt from `verify:dual-audience`.

## Layers

| Folder | What lives there | README |
| --- | --- | --- |
| `app/` | Composition root (`@app/*`): wiring, configuration, adapters and the ports screens use. | [`app/README.md`](./app/README.md) |
| `app/ports/` | The port contracts between screens and storage/platform implementations. | [`app/ports/README.md`](./app/ports/README.md) |
| `components/` | React screens and shared UI pieces. | [`components/README.md`](./components/README.md) |
| `domain/` | Livestock and pedigree rules (`@domain/*`): records, genetics, calendars, importers, exporters. | [`domain/README.md`](./domain/README.md) |
| `domain/importers/` | The importer plugins and their registry. | [`domain/importers/README.md`](./domain/importers/README.md) |
| `domain/exporters/` | The exporter plugins and their registry. | [`domain/exporters/README.md`](./domain/exporters/README.md) |
| `packages/engine/src/engine/` | Content-agnostic engine (`@engine/*`): storage adapters, bridges, codecs, sync, rendering. | [`engine/README.md`](../packages/engine/src/engine/README.md) |
| `packages/engine/src/features/` | Reusable feature modules (`@features/*`) with no domain terms. | [`features/README.md`](../packages/engine/src/features/README.md) |
| `hooks/` | The workspace store slice and its actions. | [`hooks/README.md`](./hooks/README.md) |
| `hooks/workspaceStore/` | The individual store slices the hook is assembled from. | [`hooks/workspaceStore/README.md`](./hooks/workspaceStore/README.md) |
| `native/` | The bridge surface the Android shell calls into (`pedigreeBridge`). | [`native/README.md`](./native/README.md) |
| `storage/` | Browser storage, SQLite/OPFS routing and the platform implementations the ports use. | [`storage/README.md`](./storage/README.md) |
| `utils/` | Small content-agnostic helpers; the swappable browser-edge boundary. | [`utils/README.md`](./utils/README.md) |

Where these layers are plugged into each other — boot and the store, the storage adapter choice, the
native bridge, routes and module hiding, the improvement registry, the service worker, prompts and the
importer registry — is described once in [`../docs/WIRING_GUIDE.md`](../docs/WIRING_GUIDE.md).

Tests live beside their subject in `__tests__/` folders and carry no README of their own; the folder
README of the layer they cover says what they protect.

## Verification

```bash
npm run verify:readmes       # every layer has a README and it names its modules
npm run verify:dual-audience # every module has its human + AI header
npm run verify:layers        # import direction between the layers
```
