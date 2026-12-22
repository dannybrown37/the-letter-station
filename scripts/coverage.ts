// Line-coverage floors for the whole app. node --test leaves out files no test loads, so a plain
// --test-coverage-lines floor passes while a new screen has no tests at all; here those lines count as uncovered.
// Same math as node_coverage() in dannybrown37/gather.py: change both together.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const VERSION = "1.0.0";

export type FileLines = { path: string; hit: number; total: number };
export type Floors = { all: number; logic: number };

const HELP = `Usage: node scripts/coverage.ts --all <percent> --logic <percent>

Runs test/*.test.js and fails if a test fails or line coverage is under a floor.

  --all       floor for every source file; one that no test loads counts as uncovered
  --logic     floor for the pure files: *-logic.js, logic.js, data.js, usmap.js and scripts/
  --version   print the version

Example: node scripts/coverage.ts --all 99 --logic 99`;

export function parseArgs(argv: string[]): Floors {
  const floors: Partial<Floors> = {};
  const args = argv.flatMap((a) => (a.startsWith("--") ? a.split("=") : [a]));
  while (args.length) {
    const flag = args.shift();
    if (flag !== "--all" && flag !== "--logic") throw new TypeError(`unknown argument ${flag}`);
    const value = args.shift();
    const percent = value ? Number(value) : NaN;
    if (!(percent >= 0 && percent <= 100)) throw new TypeError(`${flag} needs a number from 0 to 100`);
    floors[flag === "--all" ? "all" : "logic"] = percent;
  }
  const { all, logic } = floors;
  if (all === undefined || logic === undefined) throw new TypeError("give both --all and --logic");
  return { all, logic };
}

// Tests (and their helper) don't count toward their own coverage.
export const isSource = (path: string): boolean =>
  /\.(js|mjs|ts)$/.test(path) &&
  !/\.(test|spec)\.|\.d\.ts$|\.min\./.test(path) &&
  !/(^|\/)(docs|node_modules|vendor|dist|build|fixtures)\//.test(path);

export const isLogic = (path: string): boolean =>
  isSource(path) && /-logic\.js$|^js\/(logic|data|usmap)\.js$|^scripts\//.test(path);

export function fileLines(lcov: string, sources: Record<string, number>): FileLines[] {
  const loaded = lcov.split("end_of_record").flatMap((record) => {
    const path = record.match(/^SF:(.+)$/m)?.[1];
    if (!path) return [];
    const count = (key: string) => Number(record.match(new RegExp(`^${key}:(\\d+)$`, "m"))?.[1] ?? 0);
    return [{ path, hit: count("LH"), total: count("LF") }];
  });
  const seen = new Set(loaded.map((f) => f.path));
  const unloaded = Object.entries(sources).filter(([path]) => !seen.has(path));
  return [...loaded, ...unloaded.map(([path, total]) => ({ path, hit: 0, total }))]
    .sort((a, b) => a.path.localeCompare(b.path));
}

export function percent(files: FileLines[]): number {
  const total = files.reduce((n, f) => n + f.total, 0);
  return total ? (100 * files.reduce((n, f) => n + f.hit, 0)) / total : 0;
}

export function underFloor(files: FileLines[], floors: Floors): string[] {
  const groups: [string, FileLines[], number][] = [
    ["all files", files, floors.all],
    ["logic files", files.filter((f) => isLogic(f.path)), floors.logic],
  ];
  return groups
    .filter(([, group, floor]) => percent(group) < floor)
    .map(([name, group, floor]) => `${name}: ${percent(group).toFixed(2)}% is under the floor of ${floor}%`);
}

function sourceLines(): Record<string, number> {
  const listed = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard"], { encoding: "utf8" });
  const paths = listed.split("\n").filter((path) => isSource(path) && existsSync(path));
  return Object.fromEntries(paths.map((path) => [path, readFileSync(path, "utf8").trimEnd().split("\n").length]));
}

function main(argv: string[]): number {
  if (argv.includes("--version")) {
    console.log(VERSION);
    return 0;
  }
  if (argv.includes("--help")) {
    console.log(HELP);
    return 0;
  }
  const floors = parseArgs(argv);
  const tmp = mkdtempSync(join(tmpdir(), "coverage-"));
  try {
    const lcov = join(tmp, "lcov.info");
    const { status } = spawnSync(process.execPath, [
      "--test", "--experimental-test-coverage", "--test-coverage-exclude=**/*.test.*",
      "--test-reporter=dot", "--test-reporter-destination=stdout",
      "--test-reporter=lcov", `--test-reporter-destination=${lcov}`,
      "test/*.test.js",
    ], { stdio: "inherit" });
    const files = fileLines(readFileSync(lcov, "utf8"), sourceLines());
    const width = Math.max(...files.map((f) => f.path.length));
    const row = (name: string, group: FileLines[]) => `${name.padEnd(width)} ${percent(group).toFixed(2).padStart(6)}%`;
    console.log(["", ...files.map((f) => row(f.path, [f])), "", row("all files", files), row("logic files", files.filter((f) => isLogic(f.path)))].join("\n"));
    const missed = underFloor(files, floors);
    for (const line of missed) console.error(`coverage: ${line}`);
    if (status !== 0) console.error("coverage: a test failed");
    return status !== 0 || missed.length ? 1 : 0;
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

// A symlinked path must not skip main(): that would exit 0 with nothing measured.
if (process.argv[1] && realpathSync(process.argv[1]) === import.meta.filename) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (err) {
    console.error(`coverage: ${err instanceof Error ? err.message : String(err)}`);
    process.exitCode = 2;
  }
}
