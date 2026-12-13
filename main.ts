// THORNWARD entry hand-in (Node 22, standard library only).
// The battle is fought in game/; this program's whole job is to deliver
// it. It copies game/ and screenshots/ from beside this file into the
// output directory — MAKEFUN_OUTPUT_DIR outside the grader, /output
// inside it — and writes dossier.json with the vendored make.fun
// library. Paths resolve from this file's own location, never from the
// working directory, and repeated runs write byte-identical output.
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps, mirrored so a local run refuses exactly what the
// grader would refuse: dossier text, screenshot count and size, game size.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log('THORNWARD: game/, screenshots/ and dossier.json (' +
    dossier.length + ' bytes) written to ' + out + ' — the ford is handed in.');
} catch (err) {
  if (err instanceof DossierError) {
    console.error('THORNWARD: no dossier.json written: ' + err.message);
    console.error('Check game/ file count and size, index.html size, and that screenshots/ holds at most 4 images of at most 256 KiB each.');
  } else {
    console.error('THORNWARD: hand-in failed: ' + (err instanceof Error ? err.message : String(err)));
  }
  process.exitCode = 1;
}
