import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const ORIGIN = "https://letters.test";
const SHELL = readFileSync(new URL("../sw.js", import.meta.url), "utf8").match(/"(shell-v\d+)"/)[1];
const handlers = {};
const calls = [];
/** @type {Map<string, Map<string, any>>} */
const stored = new Map();
let network;

const urlOf = (req) => new URL(typeof req === "string" ? req : req.url, `${ORIGIN}/`);
const cacheOf = (name) => {
  if (!stored.has(name)) stored.set(name, new Map());
  const entries = stored.get(name);
  return {
    addAll: async (files) => { for (const f of files) entries.set(urlOf(f).href, { body: f }); },
    put: async (req, res) => { entries.set(urlOf(req).href, res); },
    match: async (req, { ignoreSearch } = {}) => {
      const url = urlOf(req);
      if (ignoreSearch) url.search = "";
      return entries.get(url.href);
    },
  };
};
Object.assign(globalThis, {
  self: {
    addEventListener: (type, fn) => { handlers[type] = fn; },
    skipWaiting: async () => { calls.push("skipWaiting"); },
    clients: { claim: async () => { calls.push("claim"); } },
  },
  caches: { open: async (name) => cacheOf(name), keys: async () => [...stored.keys()], delete: async (name) => stored.delete(name) },
  location: { origin: ORIGIN },
  fetch: async (req, options) => { calls.push(["fetch", urlOf(req).href, options?.cache]); return network(req); },
});
await import("../sw.js");

const response = (body, extra = {}) => ({ ok: true, type: "basic", body, clone() { return { ...this, copy: true }; }, ...extra });
const offline = () => { throw new TypeError("Failed to fetch"); };
async function fire(type) {
  const waits = [];
  handlers[type]({ waitUntil: (p) => waits.push(p) });
  await Promise.all(waits);
}
/** Undefined when the worker leaves the request to the browser. */
async function request(url, method = "GET") {
  let answer;
  handlers.fetch({ request: { url: urlOf(url).href, method }, respondWith: (p) => { answer = p; } });
  return answer;
}
beforeEach(() => { stored.clear(); calls.length = 0; network = offline; });

test("install stores the whole app, then takes over right away", async () => {
  await fire("install");
  assert.ok(stored.get(SHELL).has(`${ORIGIN}/js/app.js`));
  assert.ok(stored.get(SHELL).has(`${ORIGIN}/index.html`));
  assert.deepEqual(calls, ["skipWaiting"]);
});

test("activate drops old shells and keeps this one and the pictures", async () => {
  for (const name of ["shell-v1", SHELL, "images-v1"]) cacheOf(name);
  await fire("activate");
  assert.deepEqual([...stored.keys()], [SHELL, "images-v1"]);
  assert.deepEqual(calls, ["claim"]);
});

test("app files come from the network first, so a deploy shows up at once", async () => {
  await fire("install");
  network = () => response("new");
  assert.equal((await request("js/app.js")).body, "new");
  assert.deepEqual(calls.at(-1), ["fetch", `${ORIGIN}/js/app.js`, "no-cache"]);
  assert.equal(stored.get(SHELL).get(`${ORIGIN}/js/app.js`).body, "new");
});

test("an error page is shown but never cached", async () => {
  await fire("install");
  network = () => response("oops", { ok: false });
  assert.equal((await request("js/app.js")).body, "oops");
  assert.equal(stored.get(SHELL).get(`${ORIGIN}/js/app.js`).body, "js/app.js");
});

for (const [url, want] of [["js/app.js", "js/app.js"], ["style.css?v=2", "style.css"], ["some/page", "index.html"]]) {
  test(`offline, ${url} is served from the cache as ${want}`, async () => {
    await fire("install");
    assert.equal((await request(url)).body, want);
  });
}

const PICTURE = "https://upload.wikimedia.org/store.jpg";
for (const [name, extra, kept] of [
  ["a normal response", {}, true],
  ["an opaque one (no CORS)", { ok: false, type: "opaque" }, true],
  ["a failed one", { ok: false }, false],
]) {
  test(`store pictures: ${name} is ${kept ? "fetched once" : "tried again"}`, async () => {
    network = () => response("picture", extra);
    assert.equal((await request(PICTURE)).body, "picture");
    network = () => response("second", extra);
    assert.equal((await request(PICTURE)).body, kept ? "picture" : "second");
    assert.equal(calls.length, kept ? 1 : 2);
  });
}

for (const [name, url, method] of [["other sites", "https://i.ytimg.com/vi/x/mqdefault.jpg", "GET"], ["a POST", "js/app.js", "POST"]]) {
  test(`${name}: left to the browser`, async () => {
    assert.equal(await request(url, method), undefined);
    assert.deepEqual(calls, []);
  });
}
