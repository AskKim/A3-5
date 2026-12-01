/**
 * PART 1 — FOR HUMANS: Copies the built app into the folder Freebuff Sites uploads, leaving out the
 * few things the host refuses.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Staging step for `sites/deploy.json` (`npm run sites:stage`).
 *
 * Freebuff Sites uploads a plain asset directory and refuses three kinds of file: hidden entries
 * (`.nojekyll`), source maps, and anything over its per-file upload limit. The OCR engine is the
 * only payload in `dist/` large enough to trip that limit — `ocr/tesseract-core-simd-lstm.wasm.js`
 * (~3.7 MB) and `ocr/eng.traineddata.gz` (~2.8 MB) — and the app fetches both lazily on first scan,
 * so the hosted copy simply has no OCR engine. Everything else is copied byte for byte; the script
 * exits non-zero when the staged tree would still be rejected, so a publish never fails silently.
 */
import { cp, mkdir, readdir, rm, stat } from 'node:fs/promises';
import path from 'node:path';

const ROOT = process.cwd();
const SOURCE = path.join(ROOT, 'dist');
const TARGET = path.join(ROOT, 'sites', 'public');
const MAX_FILE_BYTES = 3.5 * 1024 * 1024;
const SKIP_TOP_LEVEL = new Set(['ocr']);

function isExcluded(name, entryPath) {
  if (name.startsWith('.')) return true;
  if (name.endsWith('.map')) return true;
  const top = path.relative(SOURCE, entryPath).split(path.sep)[0];
  return SKIP_TOP_LEVEL.has(top);
}

async function collect(dir, out = []) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const entryPath = path.join(dir, entry.name);
    if (isExcluded(entry.name, entryPath)) continue;
    if (entry.isSymbolicLink()) continue;
    if (entry.isDirectory()) await collect(entryPath, out);
    else if (entry.isFile()) out.push(entryPath);
  }
  return out;
}

async function main() {
  try {
    const info = await stat(SOURCE);
    if (!info.isDirectory()) throw new Error('not a directory');
  } catch {
    console.error('[sites:stage] dist/ is missing — run `npm run build` first.');
    process.exit(1);
  }

  await rm(TARGET, { recursive: true, force: true });
  await mkdir(TARGET, { recursive: true });

  const files = await collect(SOURCE);
  let total = 0;
  let largest = { size: 0, file: '' };
  for (const file of files) {
    const { size } = await stat(file);
    if (size > MAX_FILE_BYTES) {
      console.error(`[sites:stage] refusing to stage ${path.relative(ROOT, file)} (${size} bytes)`);
      process.exit(1);
    }
    total += size;
    if (size > largest.size) largest = { size, file };
    const destination = path.join(TARGET, path.relative(SOURCE, file));
    await mkdir(path.dirname(destination), { recursive: true });
    await cp(file, destination);
  }

  console.log(
    `[sites:stage] ${files.length} files, ${(total / 1048576).toFixed(2)} MiB staged in sites/public ` +
      `(largest ${(largest.size / 1048576).toFixed(2)} MiB: ${path.basename(largest.file)}); ` +
      'ocr/ left out — the hosted copy has no OCR engine.'
  );
}

await main();
