// Gobble Run — the hand-in program (Node 22, standard library only).
//
// It hands the game in: it copies game/ and screenshots/ from beside this
// file into /output and writes /output/dossier.json, the summary the judge
// reads, using the vendored make.fun library. Outside the grader's
// container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The run is deterministic: the same repository always writes the same
// bytes, and the program never touches the network or anything outside
// this repository. The output directory itself is a mount point on the
// grader, so the program only ever clears the entries inside it — it
// never removes the directory.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// Where this program lives: the repository root at the submitted commit.
// The grader mounts that repository read-only at /bot; a local run uses
// the directory beside this file. Both are tried, in order.
function repoRoot() {
  const here = fileURLToPath(new URL('.', import.meta.url));
  const candidates = [
    here,
    process.env.MAKEFUN_BOT_DIR,
    '/bot',
  ].filter(Boolean);
  for (const c of candidates) {
    if (existsSync(join(c, 'game', 'index.html')) && existsSync(join(c, 'vendor', 'makefun-game.ts'))) return c;
  }
  return here;
}

const root = repoRoot();
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Clear the output directory's contents only — never the directory itself.
mkdirSync(out, { recursive: true });
for (const entry of readdirSync(out)) {
  rmSync(join(out, entry), { recursive: true, force: true });
}

cpSync(join(root, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(root, 'screenshots'))) {
  cpSync(join(root, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The gate's own caps, as the kit documents them: the dossier text is
// capped at 160 KiB, at most 4 screenshots of 256 KiB each, game/ at most
// 993 files and 48 MiB in all, every path under game/ at most 1000 bytes.
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);

console.log(`gobble-run: wrote ${out}/game, ${out}/screenshots and ${out}/dossier.json`);
