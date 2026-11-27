// DealHound's hand-in program (Node 22, standard library only).
//
// The repository holds the site as plain static files under app/ and its
// screenshots under screenshots/. This program gathers both into the output
// directory and writes dossier.json there, using the vendored make.fun
// library (vendor/makefun-frontend.ts, the kit's copy, unchanged) to build
// the dossier — the summary the judge reads.
//
// In the grader the output directory is /output. Anywhere else, set
// MAKEFUN_OUTPUT_DIR to point at a folder instead:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The program is deterministic: it copies files as they are and the dossier
// is a pure function of those files, so two runs write identical bytes.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

// The repository root is the folder this file lives in.
const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Start from a clean output folder so a stale file can never leak into a run.
// Only the folder's CONTENTS are cleared, never the folder itself: in the
// grader /output is writable but its parent (/) is read-only, so removing
// /output itself fails with EACCES and the program exits 1 before it copies
// anything (rmSync on the directory needs write permission on its parent).
// Clearing each child entry keeps the same clean-slate behaviour and works
// whether the folder already exists or has to be created first.
mkdirSync(outDir, { recursive: true });
for (const entry of readdirSync(outDir)) {
  // Each child goes whole (recursive: true), so stale nested trees from an
  // earlier run are gone too; force: true tolerates an entry vanishing first.
  rmSync(join(outDir, entry), { recursive: true, force: true });
}

// The site itself, and the screenshots of it running.
cpSync(join(repoRoot, 'app'), join(outDir, 'app'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

// The dossier, built from exactly the files just copied. The limits below
// match the scorer's own caps, so a dossier built here is one the gate
// accepts: at most 4 screenshots of 256 KiB, app/ within 993 files and
// 16 MiB, and the dossier text within 160 KiB.
const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);
