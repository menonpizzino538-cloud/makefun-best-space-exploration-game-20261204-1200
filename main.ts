// Starlight Survey — hand-in program (make.fun, Node 22+, stdlib only).
// Run as:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// It copies game/ and screenshots/ into the output directory and writes
// dossier.json describing them, then prints a short summary. It never
// touches the network and its output is deterministic: same input files
// always produce the same bytes (sorted file order, sha256 inventory,
// no timestamps, no randomness).
//
// NOTE (2026-12-06): the kit was downloaded and checked against this program.
// vendor/makefun-game.ts is the kit's copy, unchanged (sha256 dc671875…,
// matching the kit's kit.json), and the dossier below is written by its
// buildDossier, exactly as the scorer re-checks it. See NOTES.md.
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError, type DossierCaps } from "./vendor/makefun-game.ts";

const GAME_TITLE = "Starlight Survey";
const MAX_SCREENSHOTS = 4;
const MIN_SCREENSHOTS = 3;
const MAX_SCREENSHOT_BYTES = 256 * 1024;

const repoRoot = path.dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || path.join(repoRoot, "out");

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

function walkFiles(dir: string, base: string): string[] {
  const out: string[] = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full, base));
    } else if (entry.isFile()) {
      out.push(path.relative(base, full));
    }
  }
  return out;
}

function copyTree(srcDir: string, destDir: string): string[] {
  const copied: string[] = [];
  const entries = fs.readdirSync(srcDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  fs.mkdirSync(destDir, { recursive: true });
  fs.chmodSync(destDir, 0o755);
  for (const entry of entries) {
    const src = path.join(srcDir, entry.name);
    const dest = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      copied.push(...copyTree(src, dest));
    } else if (entry.isFile()) {
      fs.copyFileSync(src, dest);
      fs.chmodSync(dest, 0o644);
      copied.push(path.relative(outputDir, dest));
    }
  }
  return copied;
}

function main(): void {
  const gameDir = path.join(repoRoot, "game");
  const shotsDir = path.join(repoRoot, "screenshots");
  const indexHtml = path.join(gameDir, "index.html");
  if (!fs.existsSync(indexHtml)) {
    fail("game/index.html is missing — the playable game is required.");
  }
  if (!fs.existsSync(shotsDir)) {
    fail("screenshots/ is missing — 3 or 4 real renders of the game are required.");
  }
  const shotNames = fs.readdirSync(shotsDir).filter((name) => {
    const full = path.join(shotsDir, name);
    return fs.statSync(full).isFile() && /\.(png|jpg|jpeg|webp)$/i.test(name);
  }).sort();
  if (shotNames.length < MIN_SCREENSHOTS || shotNames.length > MAX_SCREENSHOTS) {
    fail(`screenshots/ must hold ${MIN_SCREENSHOTS}–${MAX_SCREENSHOTS} images, found ${shotNames.length}.`);
  }
  for (const name of shotNames) {
    const size = fs.statSync(path.join(shotsDir, name)).size;
    if (size > MAX_SCREENSHOT_BYTES) {
      fail(`screenshot ${name} is ${size} bytes, over the ${MAX_SCREENSHOT_BYTES} byte cap.`);
    }
  }
  // The game must play offline: no file it ships may fetch anything remote.
  const gameFiles = walkFiles(gameDir, gameDir);
  for (const rel of gameFiles) {
    const text = fs.readFileSync(path.join(gameDir, rel), "utf8");
    const remote = text.match(/https?:\/\/[^\s"'<>]+/g);
    const allowed = (remote || []).filter((url) => !url.startsWith("https://make.fun/"));
    if (allowed.length > 0) {
      fail(`game/${rel} references remote URL(s) ${allowed.join(", ")} — the game must load nothing from the network.`);
    }
    if (text.length === 0) {
      fail(`game/${rel} is empty.`);
    }
  }

  // Prepare the output directory: clear its entries, never the directory itself.
  fs.mkdirSync(outputDir, { recursive: true });
  for (const entry of fs.readdirSync(outputDir)) {
    fs.rmSync(path.join(outputDir, entry), { recursive: true, force: true });
  }

  const copiedGame = copyTree(gameDir, path.join(outputDir, "game"));
  const copiedShots = copyTree(shotsDir, path.join(outputDir, "screenshots"));

  // The dossier is byte for byte what the kit's buildDossier writes from
  // game/ and screenshots/ (vendor/makefun-game.ts, the kit's copy, unchanged);
  // the sealed scorer rebuilds it with the same library and compares.
  const caps: DossierCaps = {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  };
  const dossierPath = path.join(outputDir, "dossier.json");
  try {
    fs.writeFileSync(dossierPath, buildDossier(outputDir, caps));
  } catch (err) {
    if (err instanceof DossierError) {
      fail(`no dossier.json written: buildDossier refuses this entry: ${err.message}`);
    }
    throw err;
  }
  fs.chmodSync(dossierPath, 0o644);

  const totalBytes = [...copiedGame, ...copiedShots].reduce(
    (sum, rel) => sum + fs.statSync(path.join(outputDir, rel)).size, 0);

  console.log(`${GAME_TITLE} — hand-in complete.`);
  console.log(`output: ${outputDir}`);
  console.log(`game files: ${copiedGame.length}`);
  console.log(`screenshots: ${shotNames.join(", ")}`);
  console.log(`total bytes: ${totalBytes}`);
  console.log(`dossier: dossier.json (${fs.statSync(dossierPath).size} bytes)`);
}

main();
