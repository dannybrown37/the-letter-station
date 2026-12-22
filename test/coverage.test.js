import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileLines, isLogic, isSource, parseArgs, percent, underFloor } from "../scripts/coverage.ts";

const SCRIPT = join(import.meta.dirname, "..", "scripts", "coverage.ts");
const LCOV = "SF:js/logic.js\nLF:90\nLH:81\nend_of_record\nSF:js/data.js\nLF:10\nLH:10\nend_of_record\n";

// Same cases as test_node_coverage_counts_files_no_test_loads in dannybrown37.
for (const [name, sources, want] of [
  ["every file loaded", { "js/logic.js": 90, "js/data.js": 10 }, 91],
  ["a file no test loads is all uncovered", { "js/logic.js": 90, "js/data.js": 10, "js/app.js": 100 }, 45.5],
]) {
  test(`percent: ${name}`, () => assert.equal(percent(fileLines(LCOV, sources)), want));
}

test("percent of nothing is 0, not a pass", () => assert.equal(percent([]), 0));

test("fileLines lists an unloaded file with 0 hits", () => {
  assert.deepEqual(fileLines(LCOV, { "js/app.js": 7 }).find((f) => f.path === "js/app.js"), { path: "js/app.js", hit: 0, total: 7 });
});

for (const [path, source, logic] of [
  ["js/app.js", true, false],
  ["sw.js", true, false],
  ["js/bike.js", true, false],
  ["js/bike-logic.js", true, true],
  ["js/logic.js", true, true],
  ["js/data.js", true, true],
  ["js/usmap.js", true, true],
  ["scripts/lighthouse.ts", true, true],
  ["types/game.d.ts", false, false],
  ["test/logic.test.js", false, false],
  ["test/app.test.helper.js", false, false],
  ["docs/plans/demo.js", false, false],
]) {
  test(`${path}: ${source ? "counted" : "not counted"}${logic ? ", logic floor" : ""}`, () => {
    assert.equal(isSource(path), source);
    assert.equal(isLogic(path), logic);
  });
}

test("underFloor names each floor that was missed", () => {
  const files = [{ path: "js/logic.js", hit: 98, total: 100 }, { path: "js/app.js", hit: 90, total: 100 }];
  assert.deepEqual(underFloor(files, { all: 94, logic: 98 }), []);
  assert.deepEqual(underFloor(files, { all: 95, logic: 99 }), [
    "all files: 94.00% is under the floor of 95%",
    "logic files: 98.00% is under the floor of 99%",
  ]);
});

for (const [argv, want] of [
  [["--all", "90", "--logic", "99"], { all: 90, logic: 99 }],
  [["--logic=99", "--all=90"], { all: 90, logic: 99 }],
]) {
  test(`parseArgs ${argv.join(" ")}`, () => assert.deepEqual(parseArgs(argv), want));
}
for (const argv of [[], ["--all", "90"], ["--all", "ninety", "--logic", "99"], ["--all", "101", "--logic", "99"], ["--al", "90"]]) {
  test(`parseArgs rejects ${JSON.stringify(argv)}`, () => assert.throws(() => parseArgs(argv), TypeError));
}

const run = (args, cwd) => {
  // NODE_TEST_CONTEXT would make the inner node --test report to this one.
  const { NODE_TEST_CONTEXT: _, ...env } = process.env;
  return spawnSync(process.execPath, [SCRIPT, ...args], { cwd, env, encoding: "utf8" });
};

test("--version and --help work with no setup, bad flags exit 2", () => {
  assert.match(run(["--version"]).stdout, /^\d+\.\d+\.\d+\n$/);
  assert.match(run(["--help"]).stdout, /Usage: /);
  assert.equal(run(["--nope"]).status, 2);
});

test("end to end: an unloaded file and a failing test both fail the run", () => {
  const dir = mkdtempSync(join(tmpdir(), "coverage-test-"));
  const write = (path, body) => writeFileSync(join(dir, path), body);
  try {
    execFileSync("git", ["init", "-q"], { cwd: dir });
    for (const d of ["js", "test"]) mkdirSync(join(dir, d));
    write("package.json", '{ "type": "module" }');
    write("js/add-logic.js", "export const add = (a, b) => a + b;\n");
    write("test/add.test.js", 'import { test } from "node:test";\nimport assert from "node:assert";\nimport { add } from "../js/add-logic.js";\ntest("add", () => assert.equal(add(1, 2), 3));\n');
    assert.equal(run(["--all", "100", "--logic", "99"], dir).status, 0);

    write("js/app.js", "export const a = 1;\n");
    const missed = run(["--all", "100", "--logic", "99"], dir);
    assert.equal(missed.status, 1);
    assert.match(missed.stdout, /js\/app\.js +0\.00%/);
    assert.match(missed.stderr, /all files: 50\.00% is under the floor of 100%/);

    write("js/add-logic.js", "export const add = (a, b) => a - b;\n");
    assert.equal(run(["--all", "0", "--logic", "0"], dir).status, 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
