// Glasslake Dusk — entry point for the make.fun grader (Node 22,
// standard library only). The game itself is the static site in
// game/ (canvas 2D, ES modules, no library, no network); this
// program hands it in: it copies game/ and screenshots/ beside
// this file into the output directory and writes dossier.json,
// the summary the judge reads, using the vendored make.fun
// library in vendor/makefun-game.ts.
//
// Run it locally against a scratch folder:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// In the grader's container the output is /output.

import { cpSync, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Fail before copying anything if the game tree is not beside this
// file — a half-copied hand-in would grade worse than a loud error.
if (!existsSync(join(here, 'game', 'index.html'))) {
  console.error('main.ts: game/index.html not found beside main.ts; nothing handed in.');
  process.exit(1);
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps: at most 4 screenshots of 256 KiB each, a
// bounded game tree, and a text budget for the dossier outline.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossierPath = join(out, 'dossier.json');
  writeFileSync(dossierPath, buildDossier(out, caps));
  const kib = (statSync(dossierPath).size / 1024).toFixed(1);
  console.log(`Glasslake Dusk handed in: game, screenshots and dossier.json (${kib} KiB) written to ${out}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
