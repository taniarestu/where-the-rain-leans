// WHERE THE RAIN LEANS — hand-in program (Node 22, standard library only).
// Copies game/ and screenshots/ from this repository into the output
// directory (MAKEFUN_OUTPUT_DIR, else /output) and writes dossier.json
// with buildDossier from the kit's vendor/makefun-game.ts, unchanged.
// The output directory itself is never deleted: it is a mount point in
// the grader, so we only mkdir it and write its contents. Copy order is
// sorted and file modes are fixed, so two runs are byte-identical from
// any working directory.
import { copyFileSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync, chmodSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR
  ? resolve(process.env.MAKEFUN_OUTPUT_DIR)
  : '/output';

function copyTreeSorted(sourceDir: string, targetDir: string): number {
  mkdirSync(targetDir, { recursive: true });
  let copied = 0;
  const entries = readdirSync(sourceDir, { withFileTypes: true })
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  for (const entry of entries) {
    const from = join(sourceDir, entry.name);
    const to = join(targetDir, entry.name);
    if (entry.isDirectory()) {
      copied += copyTreeSorted(from, to);
    } else if (entry.isFile()) {
      copyFileSync(from, to);
      chmodSync(to, 0o644);
      copied += 1;
    }
  }
  return copied;
}

function requireDirectory(path: string, label: string): void {
  if (!existsSync(path) || !statSync(path).isDirectory()) {
    throw new Error('missing ' + label + ' directory: ' + path);
  }
}

function handInWhereTheRainLeans(): void {
  const gameDir = join(repoRoot, 'game');
  const screenshotsDir = join(repoRoot, 'screenshots');
  requireDirectory(gameDir, 'game');
  requireDirectory(screenshotsDir, 'screenshots');
  mkdirSync(outputDir, { recursive: true });
  const gameFiles = copyTreeSorted(gameDir, join(outputDir, 'game'));
  const screenshotFiles = copyTreeSorted(screenshotsDir, join(outputDir, 'screenshots'));
  const dossier = buildDossier(outputDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 48 * 1024 * 1024,
    game_path_max_bytes: 1000
  });
  const dossierPath = join(outputDir, 'dossier.json');
  writeFileSync(dossierPath, dossier);
  chmodSync(dossierPath, 0o644);
  console.log(
    'where-the-rain-leans: copied ' + gameFiles + ' game files and ' +
    screenshotFiles + ' screenshots, wrote dossier.json (' + dossier.length +
    ' bytes) to ' + outputDir
  );
}

handInWhereTheRainLeans();
