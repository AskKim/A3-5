/**
 * PART 1 — FOR HUMANS: Copies the built app into the folder Freebuff Sites uploads, leaving out the
 * few things the host refuses.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Staging step for `sites/deploy.json` (`npm run sites:stage`).
 *
 * Freebuff Sites uploads a plain asset directory and refuses three kinds of file: hidden entries
 * (`.nojekyll`), source maps, and anything over its per-file upload limit. Nothing is dropped here
 * for being too big any more: the build removes a hidden module's own payloads
 * (`MODULE_BUILD_PAYLOADS`), so the OCR engine never reaches `dist/` while `ocr-parser` is hidden.
 * Everything else is copied byte for byte, and the script exits non-zero when a single file would
 * still be rejected — a silent skip is how a hosted copy and a local build drift apart.
 */
import { cp, mkdir, readdir, rm, stat } from 'node:fs/promises';
import path from 'node:path';

const ROOT = process.cwd();
const SOURCE = path.join(ROOT, 'dist');
const TARGET = path.join(ROOT, 'sites', 'public');
const MAX_FILE_BYTES = 3.5 * 1024 * 1024;

function isExcluded(name) {
  return name.startsWith('.') || name.endsWith('.map');
}

async function collect(dir, out = []) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const entryPath = path.join(dir, entry.name);
    if (isExcluded(entry.name)) continue;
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
      `(largest ${(largest.size / 1048576).toFixed(2)} MiB: ${path.basename(largest.file)}).`
  );
}

await main();
