// Runs the real app (index.html + js/app.js) in jsdom so tests can tap through a screen like he does.
// jsdom has no layout, canvas, speech, audio or animation, so those are recorders the tests read back.
// Import once per test file: the app keeps module state, and node --test gives each file its own process.
import { readFileSync } from "node:fs";
import { JSDOM, VirtualConsole } from "jsdom";

const WIDTH = 390;
const HEIGHT = 844;

// Seeded so a failing test fails again the same way.
export function seed(n) {
  let s = n >>> 0;
  Math.random = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// One clock for setTimeout, requestAnimationFrame, performance.now and animations: tick() moves it.
const clock = { now: 1000, queue: [], id: 0 };
const later = (fn, ms) => {
  clock.queue.push({ id: ++clock.id, at: clock.now + Math.max(0, ms || 0), fn });
  return clock.id;
};
const cancel = (id) => { clock.queue = clock.queue.filter((t) => t.id !== id); };

// jsdom only logs an error thrown in a tap handler, so without this a crashing screen would still pass.
const crashes = [];

/** Lets promise callbacks (async taps, animation ends) run, then fails the test if the app threw. */
const settle = async () => {
  for (let i = 0; i < 12; i++) await null;
  if (crashes.length) throw crashes.shift();
};

// jsdom fires hashchange on a real timer, not on this clock, so wait for the event itself.
let heardHash = "";
let onHash = () => {};
const watchHash = (window) => {
  heardHash = window.location.hash;
  window.addEventListener("hashchange", () => { heardHash = window.location.hash; onHash(); });
};
async function hashChange() {
  while (globalThis.location && location.hash !== heardHash) await new Promise((heard) => { onHash = heard; });
}

export async function tick(ms = 0) {
  const end = clock.now + ms;
  await settle();
  await hashChange();
  for (;;) {
    const due = clock.queue.filter((t) => t.at <= end).sort((a, b) => a.at - b.at || a.id - b.id)[0];
    if (!due) break;
    cancel(due.id);
    clock.now = Math.max(clock.now, due.at);
    due.fn(clock.now);
    await settle();
  }
  clock.now = end;
}

// ---- recorders ----
/** Every line read aloud, oldest first. */
export const spoken = [];
export const lastSaid = () => spoken.at(-1);
/** Every sound started: an oscillator's type and starting frequency, or noise. */
export const sounds = [];
export const vibrations = [];
export const scrolls = [];
/** record: off skips canvas logging, so a long game run stays fast. */
export const media = { reducedMotion: false, speechCancels: 0, frameMs: 16, record: true };

const param = (value = 0) => ({
  value,
  setValueAtTime(v) { this.value = v; },
  exponentialRampToValueAtTime() {},
  setTargetAtTime(v) { this.value = v; },
});
const audioNode = (extra = {}) => ({ connect: (to) => to, gain: param(1), frequency: param(), Q: param(), ...extra });
class FakeAudio {
  sampleRate = 100;
  destination = {};
  get currentTime() { return clock.now / 1000; }
  createGain() { return audioNode(); }
  createBiquadFilter() { return audioNode(); }
  createBuffer(_channels, length) { const d = new Float32Array(length); return { getChannelData: () => d }; }
  source(kind) {
    const node = audioNode({
      start() { sounds.push(node); node.kind = kind; node.playing = true; node.startFrequency = node.frequency.value; },
      stop() { node.playing = false; },
    });
    return node;
  }
  createOscillator() { return this.source("tone"); }
  createBufferSource() { return this.source("noise"); }
}

/** Canvas 2D that writes down each draw call with the styles in effect, instead of making pixels. */
class FakeCanvasContext {
  constructor(canvas) {
    this.canvas = canvas;
    this.log = [];
    this.path = [];
    this.stack = [];
    this.state = { fillStyle: "#000", strokeStyle: "#000", globalAlpha: 1, lineWidth: 1, font: "" };
    for (const key of Object.keys(this.state)) {
      Object.defineProperty(this, key, { get: () => this.state[key], set: (v) => { this.state[key] = v; } });
    }
    for (const op of ["moveTo", "lineTo", "arc", "ellipse", "roundRect", "quadraticCurveTo", "closePath"]) {
      this[op] = (...args) => { this.path.push([op, ...args]); };
    }
    for (const op of ["fillRect", "fillText", "strokeText", "drawImage"]) this[op] = (...args) => this.note(op, args);
    for (const op of ["setTransform", "translate", "rotate", "scale", "clip"]) this[op] = () => {};
  }
  note(op, args) { if (media.record) this.log.push({ op, args, ...this.state }); }
  beginPath() { this.path = []; }
  fill() { this.note("fill", this.path); }
  stroke() { this.note("stroke", this.path); }
  save() { this.stack.push({ ...this.state }); }
  restore() { this.state = Object.assign(this.state, this.stack.pop()); }
  gradient(from) { const g = { from, stops: [], addColorStop(at, color) { g.stops.push(color); } }; return g; }
  createLinearGradient(...args) { return this.gradient(args); }
  createRadialGradient(...args) { return this.gradient(args); }
  createPattern(source) { return { source }; }
  // Real enough to measure rubbing: replays rects, discs and strokes into the alpha channel.
  getImageData(_x, _y, w, h) {
    const data = new Uint8ClampedArray(w * h * 4);
    const mark = (x0, y0, x1, y1, hit) => {
      for (let y = Math.max(0, Math.floor(y0)); y < Math.min(h, y1); y++) {
        for (let x = Math.max(0, Math.floor(x0)); x < Math.min(w, x1); x++) if (hit(x, y)) data[(y * w + x) * 4 + 3] = 255;
      }
    };
    for (const { op, args, lineWidth } of this.log) {
      if (op === "fillRect") { const [x, y, rw, rh] = args; mark(x, y, x + rw, y + rh, () => true); }
      if (op === "fill") for (const [kind, x, y, r] of args) if (kind === "arc") mark(x - r, y - r, x + r, y + r, (px, py) => Math.hypot(px - x, py - y) <= r);
      if (op === "stroke" && args.length === 2) {
        const [[, x0, y0], [, x1, y1]] = args, r = lineWidth / 2, len2 = (x1 - x0) ** 2 + (y1 - y0) ** 2 || 1;
        mark(Math.min(x0, x1) - r, Math.min(y0, y1) - r, Math.max(x0, x1) + r, Math.max(y0, y1) + r, (px, py) => {
          const t = Math.max(0, Math.min(1, ((px - x0) * (x1 - x0) + (py - y0) * (y1 - y0)) / len2));
          return Math.hypot(px - x0 - t * (x1 - x0), py - y0 - t * (y1 - y0)) <= r;
        });
      }
    }
    return { data };
  }
}

const fakes = {
  setTimeout: later,
  clearTimeout: cancel,
  requestAnimationFrame: (fn) => later(fn, media.frameMs),
  matchMedia: () => ({ matches: media.reducedMotion }),
  AudioContext: FakeAudio,
  SpeechSynthesisUtterance: class { constructor(text) { this.text = text; } },
  speechSynthesis: { speak: (u) => spoken.push(u.text), cancel: () => { media.speechCancels += 1; } },
  innerWidth: WIDTH,
  innerHeight: HEIGHT,
  devicePixelRatio: 1,
  scrollTo: () => {},
  scrollY: 0,
};

function patchPrototypes({ Element, HTMLCanvasElement }) {
  const contexts = new WeakMap();
  Object.assign(Element.prototype, {
    scrollIntoView() { scrolls.push(this); },
    setPointerCapture() {},
    getBoundingClientRect() { return { left: 0, top: 0, width: WIDTH, height: 500 }; },
    animate(_frames, { duration }) {
      const animation = { onfinish: null };
      animation.finished = new Promise((done) => later(() => { animation.onfinish?.(); done(); }, duration));
      return animation;
    },
  });
  Object.defineProperty(HTMLCanvasElement.prototype, "clientWidth", { get: () => WIDTH });
  Object.assign(HTMLCanvasElement.prototype, {
    getContext() {
      if (!contexts.has(this)) contexts.set(this, new FakeCanvasContext(this));
      return contexts.get(this);
    },
    toDataURL: (type = "image/png") => `data:${type};base64,AAAA`,
  });
}

/** Starts the app at a #hash with some saved localStorage. */
export async function startApp({ hash = "", saved = {}, globals = {} } = {}) {
  seed(1);
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const virtualConsole = new VirtualConsole();
  virtualConsole.on("jsdomError", (err) => crashes.push(err.cause ?? err));
  const { window } = new JSDOM(html, { url: `https://letters.test/${hash}`, pretendToBeVisual: true, virtualConsole });
  patchPrototypes(window);
  for (const [k, v] of Object.entries(saved)) window.localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v));
  const all = {
    ...fakes,
    window,
    document: window.document,
    location: window.location,
    localStorage: window.localStorage,
    navigator: { vibrate: (ms) => vibrations.push(ms) },
    addEventListener: window.addEventListener.bind(window),
    removeEventListener: window.removeEventListener.bind(window),
    fetch: async () => ({ ok: false }),
    confirm: () => true,
    ...globals,
  };
  for (const [k, value] of Object.entries(all)) Object.defineProperty(globalThis, k, { value, configurable: true, writable: true });
  for (const k of ["speechSynthesis", "scrollTo", "visualViewport"]) if (k in all) Object.defineProperty(window, k, { value: all[k], configurable: true });
  performance.now = () => clock.now;
  watchHash(window);
  await import("../js/app.js");
  await tick(50);
}

// ---- finding and tapping things ----
export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
export const text = (selector) => $(selector)?.textContent ?? null;
export const texts = (selector, root = document) => $$(selector, root).map((el) => el.textContent);
export const saved = (key) => JSON.parse(localStorage.getItem(key));
export const stars = () => Number(text("#star-count"));

/** First tappable thing whose label or text contains the words. Throws so a missing button names itself. */
export function button(words, root = document) {
  const all = $$("button, [role=button]", root);
  const label = (el) => `${el.getAttribute("aria-label") ?? ""} ${el.textContent}`.trim();
  const found = all.find((el) => el.textContent === words || el.getAttribute("aria-label") === words) ?? all.find((el) => label(el).includes(words));
  if (!found) throw new Error(`no button "${words}" among: ${all.slice(0, 40).map(label).join(" | ")}`);
  return found;
}

export async function tap(target, wait = 0) {
  const el = typeof target === "string" ? button(target) : target;
  el.dispatchEvent(new window.MouseEvent("click", { bubbles: true, cancelable: true }));
  await tick(wait);
  return el;
}

export async function point(el, type, x = 0, y = 0) {
  el.dispatchEvent(new window.PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1 }));
  await settle();
}

export async function key(el, k) {
  const event = new window.KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true });
  el.dispatchEvent(event);
  await tick();
  return event;
}

/** Opens a game by its #id, going through home so the screen always redraws. */
export async function open(id) {
  for (const hash of ["", id]) {
    location.hash = hash;
    await tick(20);
  }
}

/** Draw calls of the next frame or so, and nothing older. */
export async function drawn(canvas, ms = media.frameMs) {
  const { log } = canvas.getContext("2d");
  log.length = 0;
  media.record = true;
  await tick(ms);
  media.record = false;
  return log;
}

export const tapState = (code, wait) => tap($$(".us-state").find((p) => p.getAttribute("aria-label") === code), wait);
export const litStates = () => $$(".us-state.on").map((p) => p.getAttribute("aria-label")).sort();
