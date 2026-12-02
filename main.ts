// SENJA SPRINT — entry program (main.ts, Node 22, standard library only).
//
// What it does: take the game/ and screenshots/ folders of this repository,
// place them under the output directory the grader gives us, and write the
// dossier.json the scorer expects next to them.
//
// The output directory itself is a mount point the grader owns, so this
// program never removes it. It only clears the three things it owns inside
// it (game/, screenshots/ and dossier.json) and rebuilds them from scratch,
// which keeps repeated runs byte-identical.

import { buildDossier } from './vendor/makefun-game.ts';
import {
  cpSync,
  existsSync,
  mkdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(fileURLToPath(new URL('.', import.meta.url)));
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function clearOwned(out: string): void {
  // Only the entries this program owns, never the directory itself.
  for (const name of ['game', 'screenshots', 'dossier.json']) {
    const target = join(out, name);
    if (existsSync(target)) rmSync(target, { recursive: true, force: true });
  }
}

function main(): void {
  mkdirSync(outDir, { recursive: true });
  clearOwned(outDir);

  cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });

  const shotsDir = join(outDir, 'screenshots');
  mkdirSync(shotsDir, { recursive: true });
  cpSync(join(repoRoot, 'screenshots'), shotsDir, { recursive: true });

  // The dossier is built from the copied tree so it describes exactly what
  // the grader will see, not the repository it came from.
  const dossier = buildDossier(outDir, caps);
  writeFileSync(join(outDir, 'dossier.json'), dossier);

  console.log(`SENJA SPRINT packaged: dossier ${dossier.length} bytes`);
}

main();
