import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

// The site is served at both https://letters.dannybrown.dev/ and the old
// /the-letter-station/ subpath, so every path must be relative.
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const isRelative = (path) => !/^(\/|[a-z]+:)/i.test(path);

const manifest = JSON.parse(read("manifest.webmanifest"));
const sw = read("sw.js");
const html = read("index.html");
const shellFiles = JSON.parse(`[${sw.match(/SHELL_FILES = \[([^\]]*)\]/)[1].replace(/,\s*$/, "")}]`);
const htmlRefs = [...html.matchAll(/\s(?:href|src)="([^"]+)"/g)].map((m) => m[1]);

const paths = [
  ["start_url", manifest.start_url],
  ["scope", manifest.scope],
  ...manifest.icons.map((icon) => [`icon ${icon.src}`, icon.src]),
  ...shellFiles.map((file) => [`sw shell file ${file}`, file]),
  ...htmlRefs.map((ref) => [`index.html ref ${ref}`, ref]),
  ["sw registration", read("js/app.js").match(/serviceWorker\?\.register\("([^"]+)"/)[1]],
];

for (const [name, path] of paths) {
  test(`${name} is a relative path`, () => {
    assert.equal(typeof path, "string");
    assert.ok(isRelative(path), path);
  });
}

test("isRelative rejects root and absolute URLs", () => {
  for (const [path, want] of [["js/app.js", true], ["./", true], ["/js/app.js", false], ["https://x.dev/a", false]]) {
    assert.equal(isRelative(path), want, path);
  }
});

test("manifest scope and start_url are the app folder", () => {
  assert.equal(manifest.scope, "./");
  assert.equal(manifest.start_url, "./");
});

test("service worker caches every app file so it works offline", () => {
  const appFiles = [
    "./",
    "index.html",
    "style.css",
    "manifest.webmanifest",
    "icon.svg",
    ...readdirSync(new URL("../js", import.meta.url)).filter((f) => f.endsWith(".js")).map((f) => `js/${f}`),
  ];
  assert.deepEqual([...shellFiles].sort(), appFiles.sort());
});

test("index.html only references files the service worker caches", () => {
  for (const ref of htmlRefs) assert.ok(shellFiles.includes(ref), ref);
});
