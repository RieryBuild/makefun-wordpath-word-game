// WORDPATH — a make.fun game entry (Node 22, standard library only).
// The game is this directory's game/ folder: plain static files a desktop
// browser loads offline (game/index.html and its ES modules, no library and
// no network request). This program hands it in: it copies game/ and
// screenshots/ from beside this file to /output and writes
// /output/dossier.json, the summary the judge reads, with the vendored
// make.fun library.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// WORDPATH: find the word that winds. A word hides in a garden grid, but it
// never runs in a straight line — it winds around the hedge walls. Tap the
// letters in order to trace the winding path: 8 rounds, 45 seconds a round,
// 3 lives, 1 hint a round. 270 common words, each replayed on a fresh
// procedural garden, so no two walks are alike.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps (reference/gate.json): text_max_bytes shapes the
// dossier text; the rest refuse an entry the scorer would refuse — more than
// 4 screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB
// of game files in all; a path under game/ over 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; this report lists every one,
  // each path with the cap it is over. The grader keeps a run's output, so
  // a local run (above) is where you read this before you submit.
  console.error(refusalReport(out, caps, err));
  process.exitCode = 1;
}

// ---- the refusal report: my own walk of the same caps, in my own words ----

type Refusal = string;

const fmt = (v: number): string => v.toLocaleString('en-US');

function isDir(path: string): boolean {
  try {
    return lstatSync(path).isDirectory();
  } catch {
    return false;
  }
}

function readDir(path: string, shown: string, out: Refusal[]): ReturnType<typeof readdirSync> {
  try {
    return readdirSync(path, { withFileTypes: true });
  } catch {
    out.push(`dossier: ${shown} cannot be read`);
    return [];
  }
}

/** Walk game/ the way buildDossier walks it and list every cap it breaks. */
function gameRefusals(dir: string, caps: DossierCaps, out: Refusal[]): void {
  const root = join(dir, 'game');
  const maxEntries = caps.game_max_files ?? Infinity;
  const maxBytes = caps.game_max_bytes ?? Infinity;
  const maxPath = caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES;
  if (!isDir(root)) {
    out.push('dossier: game/ is missing or not a directory (it holds the static files, its index.html at its root)');
    return;
  }
  let entries = 0;
  let totalBytes = 0;
  const files: { rel: string; bytes: number }[] = [];
  const dirs: string[] = [];
  const overlong: Refusal[] = [];
  const perTop = new Map<string, number>();
  const stack = [''];
  while (stack.length > 0) {
    const rel = stack.pop()!;
    const shown = rel === '' ? 'game/' : `game/${rel}/`;
    for (const e of readDir(rel === '' ? root : join(root, rel), shown, out)) {
      const relPath = rel === '' ? e.name : `${rel}/${e.name}`;
      const pathBytes = Buffer.byteLength(relPath);
      if (pathBytes > maxPath) overlong.push(`dossier cap: game/${relPath} is a path of ${fmt(pathBytes)} bytes (max ${fmt(maxPath)})`);
      entries += 1;
      const top = relPath.split('/')[0]!;
      if (rel !== '') perTop.set(top, (perTop.get(top) ?? 0) + 1);
      const st = lstatSync(join(root, relPath));
      if (st.isDirectory()) {
        dirs.push(relPath);
        stack.push(relPath);
      } else if (st.isFile()) {
        files.push({ rel: relPath, bytes: st.size });
        totalBytes += st.size;
      } else {
        out.push(`dossier: game/${relPath} is a symbolic link or special file (game/ holds plain files and directories only)`);
      }
    }
  }
  out.push(...overlong.slice(0, 5));
  if (overlong.length > 5) out.push(`dossier cap: ... and ${fmt(overlong.length - 5)} more paths under game/ over ${fmt(maxPath)} bytes`);
  if (entries > maxEntries) {
    const most = [...perTop].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([top, n]) => `game/${top}/ (${fmt(n)})`);
    out.push(`dossier cap: game/ has ${fmt(entries)} files and directories (max ${fmt(maxEntries)})${most.length ? `; the most in ${most.join(', ')}` : ''}`);
  }
  if (totalBytes > maxBytes) {
    const largest = [...files].sort((a, b) => b.bytes - a.bytes).slice(0, 3).map((f) => `game/${f.rel} (${fmt(f.bytes)} bytes)`);
    out.push(`dossier cap: game/'s files come to ${fmt(totalBytes)} bytes (max ${fmt(maxBytes)}); the largest: ${largest.join(', ')}`);
  }
  const index = files.find((f) => f.rel === 'index.html');
  if (dirs.includes('index.html')) out.push('dossier: game/index.html is a directory, not the page');
  else if (!index) out.push('dossier: game/index.html is missing (the page a browser opens, at game/\'s root)');
  else if (index.bytes > INDEX_HTML_MAX_BYTES) out.push(`dossier cap: game/index.html is ${fmt(index.bytes)} bytes (max ${fmt(INDEX_HTML_MAX_BYTES)})`);
}

/** Check screenshots/: count, size, names, and that each is a whole PNG/JPEG. */
function shotRefusals(dir: string, caps: DossierCaps, out: Refusal[]): void {
  const shotsDir = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!isDir(shotsDir)) {
    out.push('dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)');
    return;
  }
  const names = readDir(shotsDir, 'screenshots/', out)
    .filter((e) => e.isFile() && !e.name.startsWith('.'))
    .map((e) => e.name)
    .sort();
  if (names.length === 0) out.push('dossier: screenshots/ holds no image (the first by name is the cover)');
  if (names.length > maxShots) out.push(`dossier cap: screenshots/ has ${fmt(names.length)} files (max ${fmt(maxShots)}): ${names.join(', ')}`);
  const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  for (const name of names) {
    const path = join(shotsDir, name);
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
      out.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
    }
    const bytes = lstatSync(path).size;
    if (bytes > maxShotBytes) out.push(`dossier cap: screenshots/${name} is ${fmt(bytes)} bytes (max ${fmt(maxShotBytes)})`);
    const head = Buffer.alloc(8);
    const fd = openSync(path, 'r');
    try {
      readSync(fd, head, 0, 8, 0);
    } finally {
      closeSync(fd);
    }
    if (!head.equals(pngMagic) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
      out.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images)`);
    }
  }
}

/** What main.ts prints on stderr when buildDossier refuses: every refusal found, then buildDossier's own words. */
function refusalReport(dir: string, caps: DossierCaps, err: Error): string {
  let found: Refusal[] = [];
  try {
    gameRefusals(dir, caps, found);
    shotRefusals(dir, caps, found);
  } catch {
    // A file that went away mid-walk: buildDossier's own words below still name what it refused.
  }
  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length === 1 ? '1 reason' : `${found.length} reasons`}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
