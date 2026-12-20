import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { request } from "node:http";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { gunzipSync } from "node:zlib";
import {
  CATEGORIES, collectRuns, failing, lostPoints, medianScores, parseArgs, parseReport, readScores, serve,
} from "../scripts/lighthouse.ts";

const SCRIPT = join(import.meta.dirname, "..", "scripts", "lighthouse.ts");
const ALL = [...CATEGORIES];
const scores = (performance, accessibility = 100, bestPractices = 100) => ({
  performance, accessibility, "best-practices": bestPractices,
});
const report = (perf, a11y = 1, bp = 1) => ({
  categories: {
    performance: { score: perf, auditRefs: [] },
    accessibility: { score: a11y, auditRefs: [] },
    "best-practices": { score: bp, auditRefs: [] },
  },
  audits: {},
});

for (const [name, argv, gate] of [
  ["every category by default", ["dist"], ALL],
  ["--gate narrows", ["dist", "--gate", "accessibility,best-practices"], ["accessibility", "best-practices"]],
  ["--gate= form, before the folder", ["--gate=performance", "dist"], ["performance"]],
]) {
  test(`parseArgs: ${name}`, () => assert.deepEqual(parseArgs(argv), { dir: "dist", gate }));
}

for (const [name, argv, message] of [
  ["no folder", ["--gate", "performance"], /one folder/],
  ["two folders", ["a", "b"], /one folder/],
  ["a live site", ["https://letters.dannybrown.dev"], /not a URL/],
  ["unknown category", ["dist", "--gate", "seo"], /seo/],
  ["empty gate", ["dist", "--gate="], /--gate/],
  ["a way to lower the floor", ["dist", "--floor", "50"], /--floor/],
]) {
  test(`parseArgs refuses ${name}`, () => assert.throws(() => parseArgs(argv), message));
}

test("readScores turns 0-1 scores into whole points", () => {
  assert.deepEqual(readScores(report(0.57, 0.95, 1), ALL), scores(57, 95, 100));
});

for (const [name, r] of [
  ["runtime error", { ...report(1), runtimeError: { code: "NO_FCP" } }],
  ["no performance score", report(null)],
  ["no accessibility score", report(1, null)],
  ["no best practices score", report(1, 1, null)],
  ["no categories", { audits: {} }],
]) {
  test(`readScores: ${name} is not a usable run`, () => assert.equal(readScores(r, ALL), null));
}

test("a missing score only matters if it is gated", () => {
  const gate = ["accessibility", "best-practices"];
  assert.deepEqual(readScores(report(null), gate), scores(null));
  assert.equal(readScores(report(null, null), gate), null);
});

test("medians are per category, so one odd run does not decide", () => {
  assert.deepEqual(
    medianScores([scores(60, 100, 96), scores(98, 90, 100), scores(97, 100, 92)]),
    scores(97, 100, 96),
  );
});

for (const [name, median, gate, failed] of [
  ["all at the floor", scores(95, 95, 95), ALL, []],
  ["one point under", scores(94, 95, 95), ALL, ["performance"]],
  ["every category under", scores(10, 20, 30), ALL, ALL],
  ["low but not gated", scores(40), ["accessibility", "best-practices"], []],
]) {
  test(`failing: ${name}`, () => assert.deepEqual(failing(median, gate), failed));
}

const from = (reports) => {
  const left = [...reports];
  return { measure: async () => left.shift() ?? null, left };
};
const performances = (runs) => runs.map((r) => r.scores.performance);

test("collectRuns shows the warm-up but does not count it, then stops at three", async () => {
  const { measure, left } = from([0.71, 0.9, 0.95, 1, 0.1].map((p) => report(p)));
  const { warmUp, runs } = await collectRuns(measure, ALL);
  assert.equal(warmUp?.performance, 71);
  assert.deepEqual(performances(runs), [90, 95, 100]);
  assert.equal(left.length, 1);
});

test("collectRuns replaces an unusable run", async () => {
  const { measure } = from([null, null, report(0.9), report(null), report(0.95), report(1)]);
  const { warmUp, runs } = await collectRuns(measure, ALL);
  assert.equal(warmUp, null);
  assert.deepEqual(performances(runs), [90, 95, 100]);
});

test("collectRuns throws instead of passing on fewer than three", async () => {
  const { measure } = from([report(1), null, null, null, report(1), report(1), report(1)]);
  await assert.rejects(collectRuns(measure, ALL), /2 usable runs of 3/);
});

test("a missing ungated score stays missing, never a pass", () => {
  const missing = scores(null);
  assert.deepEqual(medianScores([missing, missing, missing]), missing);
  assert.deepEqual(failing(missing, ALL), ["performance"]);
});

for (const [name, text, want] of [
  ["whole", JSON.stringify(report(1)), report(1)],
  ["cut off by the timeout", JSON.stringify(report(1)).slice(0, 40), null],
]) {
  test(`parseReport: ${name}`, () => assert.deepEqual(parseReport(text), want));
}

test("lostPoints lists weighted audits that cost points, worst first", () => {
  const r = {
    categories: {
      performance: {
        score: 0.8,
        auditRefs: [
          { id: "fcp", weight: 10 },
          { id: "lcp", weight: 25 },
          { id: "tbt", weight: 30 },
          { id: "hint", weight: 0 },
          { id: "skipped", weight: 5 },
        ],
      },
    },
    audits: {
      fcp: { title: "First paint", score: 0.5, displayValue: "3 s" },
      lcp: { title: "Largest paint", score: 0.2 },
      tbt: { title: "Blocking", score: 1 },
      hint: { title: "Hint", score: 0 },
      skipped: { title: "Not applicable", score: null },
    },
  };
  assert.deepEqual(lostPoints(r, "performance"), ["Largest paint", "First paint (3 s)"]);
});

let root;
let site;
const get = (path, headers = {}) =>
  new Promise((resolve, reject) => {
    const { hostname, port } = new URL(site.url);
    // node:http sends the path as written; fetch would tidy up the ../ first.
    request({ hostname, port, path, headers }, (res) => {
      const chunks = [];
      res.on("data", (c) => chunks.push(c));
      res.on("end", () => resolve({
        status: res.statusCode,
        type: res.headers["content-type"],
        encoding: res.headers["content-encoding"],
        body: Buffer.concat(chunks),
      }));
    }).on("error", reject).end();
  });

before(async () => {
  root = mkdtempSync(join(tmpdir(), "lighthouse-serve-"));
  mkdirSync(join(root, "site", "sub"), { recursive: true });
  writeFileSync(join(root, "secret.txt"), "secret");
  writeFileSync(join(root, "site", "index.html"), "<p>home</p>");
  writeFileSync(join(root, "site", "sub", "index.html"), "<p>sub</p>");
  writeFileSync(join(root, "site", "a b.js"), "1;");
  writeFileSync(join(root, "site", "x.wasm"), "wasm");
  site = await serve(join(root, "site"));
});
after(() => {
  site.close();
  rmSync(root, { recursive: true });
});

test("serve listens on this machine only", () => {
  assert.equal(new URL(site.url).hostname, "127.0.0.1");
});

for (const [name, path, type, body] of [
  ["index", "/", "text/html; charset=utf-8", "<p>home</p>"],
  ["folder index", "/sub/", "text/html; charset=utf-8", "<p>sub</p>"],
  ["query and escapes", "/a%20b.js?v=1", "text/javascript; charset=utf-8", "1;"],
  ["wasm", "/x.wasm", "application/wasm", "wasm"],
]) {
  test(`serve: ${name}`, async () => {
    const res = await get(path);
    assert.deepEqual([res.status, res.type, String(res.body)], [200, type, body]);
  });
}

test("serve compresses text, as the live host does", async () => {
  const res = await get("/", { "accept-encoding": "gzip, br" });
  assert.equal(res.encoding, "gzip");
  assert.equal(String(gunzipSync(res.body)), "<p>home</p>");
});

for (const [name, path] of [
  ["missing file", "/nope.js"],
  ["climbing out", "/../secret.txt"],
  ["climbing out, escaped", "/%2e%2e%2fsecret.txt"],
  ["bad escape", "/%zz"],
  ["NUL byte", "/a%00b"],
]) {
  test(`serve: ${name} is a 404`, async () => {
    const res = await get(path);
    assert.equal(res.status, 404);
    assert.ok(!String(res.body).includes("secret"));
  });
}

test("--version works with no config", () => {
  const out = execFileSync(process.execPath, [SCRIPT, "--version"], { cwd: tmpdir(), encoding: "utf8" });
  assert.match(out, /^\d+\.\d+\.\d+ \(lighthouse@\d+\.\d+\.\d+\)\n$/);
});

test("still runs when reached through a symlink", () => {
  const dir = mkdtempSync(join(tmpdir(), "lighthouse-link-"));
  const link = join(dir, "lighthouse.ts");
  symlinkSync(SCRIPT, link);
  const r = spawnSync(process.execPath, [link], { encoding: "utf8" });
  rmSync(dir, { recursive: true });
  assert.equal(r.status, 2);
});

for (const [name, args, message] of [
  ["no arguments prints help", [], /Usage:/],
  ["a folder with no page", [tmpdir()], /no index\.html/],
]) {
  test(`${name} and fails`, () => {
    const r = spawnSync(process.execPath, [SCRIPT, ...args], { encoding: "utf8" });
    assert.equal(r.status, 2);
    assert.match(r.stderr, message);
  });
}

// A stand-in for npx writes the report Lighthouse would, so the whole command runs without Chrome.
for (const [name, performance, status, output] of [
  ["passes at the floor", 0.95, 0, /\| performance \| 95 \| 95, 95, 95 \| 95 \| pass \|/],
  ["fails one point under and says why", 0.94, 1, /performance is under 95[^]*- Slow paint \(9 s\)/],
  ["fails when no run is usable", null, 2, /only 0 usable runs of 3/],
]) {
  test(`the command ${name}`, () => {
    const dir = mkdtempSync(join(tmpdir(), "lighthouse-cli-"));
    const fake = report(performance);
    fake.categories.performance.auditRefs = [{ id: "lcp", weight: 25 }];
    fake.audits.lcp = { title: "Slow paint", score: 0.5, displayValue: "9 s" };
    writeFileSync(join(dir, "index.html"), "<p>home</p>");
    writeFileSync(join(dir, "report.json"), JSON.stringify(fake));
    writeFileSync(
      join(dir, "npx"),
      `#!/bin/sh\nfor a in "$@"; do case "$a" in --output-path=*) cp "${dir}/report.json" "\${a#--output-path=}";; esac; done\n`,
      { mode: 0o755 },
    );
    const summary = join(dir, "summary.md");
    writeFileSync(summary, "");
    const r = spawnSync(process.execPath, [SCRIPT, dir], {
      encoding: "utf8",
      env: { ...process.env, PATH: dir + delimiter + process.env.PATH, GITHUB_STEP_SUMMARY: summary },
    });
    const summaryText = readFileSync(summary, "utf8");
    rmSync(dir, { recursive: true });
    assert.equal(r.status, status, r.stderr);
    assert.match(r.stdout + r.stderr, output);
    assert.equal(summaryText, r.stdout);
  });
}
