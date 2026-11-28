// Lullock — main.ts (Node 22, standard library only)
// Hand-in program: copies this repository's game/ and screenshots/ into the
// output directory and writes /output/dossier.json with the vendored
// make.fun dossier library. Outside the grader, MAKEFUN_OUTPUT_DIR stands
// in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  buildDossier,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const GAME_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function handIn(): void {
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
  mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
  if (existsSync(join(repoRoot, 'screenshots'))) {
    cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
  }
  try {
    writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, GAME_CAPS));
  } catch (error) {
    if (!(error instanceof DossierError)) throw error;
    console.error(describeRefusals(outputDir, error));
    process.exitCode = 1;
  }
}

// ---- refusal reporting (my own walk of the output tree) ----
// buildDossier stops at the first thing it refuses. This walk re-checks the
// same caps and lists every problem it can find, so a failed local run
// names all of them at once instead of one at a time.

interface FoundProblem {
  line: string;
}

function countTree(root: string, problems: FoundProblem[]): { entries: number; bytes: number } {
  let entries = 0;
  let bytes = 0;
  const queue: string[] = [''];
  while (queue.length > 0) {
    const rel = queue.pop()!;
    const dir = rel === '' ? root : join(root, rel);
    let names: string[];
    try {
      names = readdirSync(dir);
    } catch {
      problems.push({ line: `dossier: ${rel === '' ? 'game/' : `game/${rel}/`} cannot be read` });
      continue;
    }
    for (const name of names) {
      const childRel = rel === '' ? name : `${rel}/${name}`;
      const childPath = join(root, childRel);
      entries += 1;
      if (Buffer.byteLength(childRel) > GAME_CAPS.game_path_max_bytes) {
        problems.push({
          line: `dossier cap: game/${childRel} is a path of ${Buffer.byteLength(childRel)} bytes (max ${GAME_CAPS.game_path_max_bytes})`,
        });
      }
      let stat;
      try {
        stat = statSync(childPath);
      } catch {
        problems.push({ line: `dossier: game/${childRel} cannot be read` });
        continue;
      }
      if (stat.isDirectory()) queue.push(childRel);
      else if (stat.isFile()) bytes += stat.size;
      else problems.push({ line: `dossier: game/${childRel} is not a plain file or directory` });
    }
  }
  return { entries, bytes };
}

function checkShots(outputDir: string, problems: FoundProblem[]): void {
  const shotsDir = join(outputDir, 'screenshots');
  let names: string[];
  try {
    names = readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort();
  } catch {
    problems.push({ line: 'dossier: screenshots/ is missing or not a directory' });
    return;
  }
  const maxShots = GAME_CAPS.screenshots?.max ?? DOSSIER_MAX_IMAGES;
  const maxShotBytes = GAME_CAPS.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES;
  if (names.length === 0) problems.push({ line: 'dossier: screenshots/ holds no image' });
  if (names.length > maxShots) {
    problems.push({ line: `dossier cap: screenshots/ has ${names.length} files (max ${maxShots})` });
  }
  for (const name of names) {
    const path = join(shotsDir, name);
    const size = statSync(path).size;
    if (size > maxShotBytes) {
      problems.push({ line: `dossier cap: screenshots/${name} is ${size} bytes (max ${maxShotBytes})` });
    }
    const head = readFileSync(path).subarray(0, 8);
    const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47;
    const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    if (!isPng && !isJpeg) {
      problems.push({ line: `dossier: screenshots/${name} is neither a PNG nor a JPEG` });
    }
  }
}

function describeRefusals(outputDir: string, error: Error): string {
  const problems: FoundProblem[] = [];
  const gameDir = join(outputDir, 'game');
  if (!existsSync(gameDir)) {
    problems.push({ line: 'dossier: game/ is missing or not a directory' });
  } else {
    const { entries, bytes } = countTree(gameDir, problems);
    if (entries > (GAME_CAPS.game_max_files ?? Infinity)) {
      problems.push({ line: `dossier cap: game/ has ${entries} files and directories (max ${GAME_CAPS.game_max_files})` });
    }
    if (bytes > (GAME_CAPS.game_max_bytes ?? Infinity)) {
      problems.push({ line: `dossier cap: game/ files come to ${bytes} bytes (max ${GAME_CAPS.game_max_bytes})` });
    }
    if (!existsSync(join(gameDir, 'index.html'))) {
      problems.push({ line: 'dossier: game/index.html is missing' });
    }
  }
  checkShots(outputDir, problems);
  if (problems.length === 0) return `main.ts: no dossier.json written: ${error.message}`;
  const lines = problems.map((problem) => `  ${problem.line}`);
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${problems.length} reason${problems.length === 1 ? '' : 's'}):`,
    ...lines,
    `(buildDossier stopped at the first it met: ${error.message})`,
  ].join('\n');
}

handIn();
