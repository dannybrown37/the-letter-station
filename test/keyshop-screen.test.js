import { test } from "node:test";
import assert from "node:assert/strict";
import { FINISHES, KEYBOARD, keyName, PAINTS } from "../js/logic.js";
import { studioSize } from "../js/keyshop-logic.js";
import { $, $$, button, lastSaid, open, point, saved, sounds, spoken, stars, startApp, tap, text, texts, tick } from "./app.test.helper.js";

// Not a paint in the shop, so no mission starts out done.
const OLD_PAINT = "#123456";
const fullBoard = Object.fromEntries(KEYBOARD.map((k) => [k.id, { c: OLD_PAINT, f: "solid" }]));
await startApp({ saved: { keyboard: Object.fromEntries(Object.entries(fullBoard).filter(([id]) => id !== "Space")) } });

const keyEl = (id) => $$(".kb .kc").find((k) => k.getAttribute("aria-label") === keyName(id));
const missionKeys = () => texts(".mission-keys .legend");
const paintCanvas = () => $$(".paint-canvas")[1];
const meter = () => parseInt($(".meter span").style.width, 10);
const count = () => Number(text(".kb-count").match(/(\d+) of/)[1]);

async function pull(id) {
  await tap(keyEl(id), 1000);
  assert.ok($(".paint-canvas"), `${id} is on the bench`);
}
/** Rubs back and forth over the whole keycap, like a finger. */
async function rub(rows = [40, 120, 200, 280, 360, 440]) {
  const cv = paintCanvas();
  for (const y of rows) {
    await point(cv, "pointerdown", 10, y);
    for (let x = 40; x <= 380; x += 40) await point(cv, "pointermove", x, y);
    await point(cv, "pointerup", 380, y);
  }
}
async function sandAndSmooth() {
  await rub();
  await tap("✨ All smooth!");
}

test("the shop: a full-size board, a mission to hear, and lights", async () => {
  await open("keyShop");
  assert.equal($$(".kb .kc").length, KEYBOARD.length);
  assert.equal(count(), KEYBOARD.length - 1);
  await tap("Hear it");
  assert.equal(lastSaid(), text(".mission .prompt").replace(/&/g, " and "));
  assert.ok(missionKeys().length > 0);
  await tap("💡 Lights");
  assert.ok($(".kb").classList.contains("rgb"));
  await tap("💡 Lights on");
  assert.ok(!$(".kb").classList.contains("rgb"));
});

test("pull a key: it comes off, the bench opens, and Put it back leaves it as it was", async () => {
  const before = saved("keyboard");
  await tap(keyEl("A"));
  await tick(300);
  assert.equal(lastSaid(), "A");
  assert.ok($(".puller") && $(".ghost"));
  assert.ok(keyEl("Enter"));
  await tick(1000);
  assert.equal($$(".puller, .ghost").length, 0);
  await tap("↩️ Put it back", 2000);
  assert.deepEqual(saved("keyboard"), before);
  assert.equal($$(".paint-canvas").length, 0);
});

test("sanding comes first: the button waits until some is smooth, then the paint appears", async () => {
  await pull("Space");
  const smooth = button("✨ All smooth!");
  assert.ok(smooth.hidden);
  assert.ok($(".paint-tools").hidden);
  sounds.length = 0;
  await point(paintCanvas(), "pointerdown", 20, 20);
  assert.ok($(".sandpaper").classList.contains("on"));
  assert.ok(sounds.some((s) => s.kind === "noise" && s.playing), "gritty noise");
  assert.ok(meter() < 15 && smooth.hidden, `${meter()}%`);
  await point(paintCanvas(), "pointerup", 20, 20);
  assert.ok(!$(".sandpaper").classList.contains("on"));
  assert.ok(!sounds.some((s) => s.loop && s.playing), "quiet when he lifts his finger");
  await rub();
  assert.ok(meter() > 50, `${meter()}%`);
  assert.equal(smooth.hidden, false);
  await tap(smooth);
  assert.equal(meter(), 0);
  assert.equal($(".paint-tools").hidden, false);
  assert.equal(lastSaid(), "So smooth! Now pick a paint!");
  await tick(1500);
  assert.equal($$(".dust").length, 0, "dust clears");
});

test("painting: pick any paint and style, layer on more, and he decides when it's done", async () => {
  const done = button("✅ Done! Put it on");
  assert.ok(done.hidden, "nothing painted yet");
  await tap("blue");
  assert.equal(lastSaid(), "blue");
  assert.ok(button("blue").classList.contains("on"));
  const picked = [];
  for (const f of FINISHES) {
    await tap(f.label);
    assert.equal(lastSaid(), f.label);
    picked.push($(".finish.on").textContent);
  }
  assert.deepEqual(picked, FINISHES.map((f) => f.label));
  await tap("Rainbow");
  assert.equal($$(".pot.on").length, 0, "rainbow has no one paint");
  await tap("green");
  assert.equal($(".finish.on").textContent, "Plain", "a paint after rainbow goes back to plain");
  await tap("Stripes");
  await rub([100]);
  const one = meter();
  assert.ok(one > 0);
  assert.equal(done.hidden, false);
  await rub([300]);
  assert.ok(meter() > one);

  const before = stars();
  await tap(done, 1000);
  assert.deepEqual(saved("keyboard").Space, { c: PAINTS.find((p) => p.name === "green").color, f: "stripes", img: "data:image/jpeg;base64,AAAA" });
  await tick(700);
  assert.match(lastSaid(), /You painted every single key!/);
  assert.equal(stars(), before + 1);
  await tick(2000);
  assert.equal(count(), KEYBOARD.length);
  assert.match(text(".finished"), /Every key is painted!/);
});

test("each style paints its own pattern", async () => {
  await tap(keyEl("Enter"), 1000);
  await sandAndSmooth();
  const g = paintCanvas().getContext("2d");
  const calls = {};
  for (const f of FINISHES) {
    await tap(f.label);
    g.log.length = 0;
    await point(paintCanvas(), "pointerdown", 100, 100);
    await point(paintCanvas(), "pointerup", 100, 100);
    const { log } = g.log[0].fillStyle.source.getContext("2d");
    calls[f.id] = { ops: log.length, colors: new Set(log.map((c) => c.fillStyle)).size, arcs: log.filter((c) => c.args[0]?.[0] === "arc").length, stops: log.at(-1).fillStyle.stops?.length ?? 0 };
  }
  assert.equal(calls.solid.ops, 1);
  assert.ok(calls.stripes.ops > 5 && calls.stripes.colors === 2);
  assert.ok(calls.dots.arcs > 10);
  assert.ok(calls.glitter.colors >= 4 && calls.glitter.ops > 100);
  assert.equal(calls.rainbow.stops, 7);
  assert.equal(calls.split.ops, 2);
  await tap("↩️ Put it back", 2000);
});

test("tapping the empty spot on the board finishes a painted key, or puts back an unpainted one", async () => {
  const spot = async () => { await tap($(".kb .kc.bare"), 3000); };
  const before = saved("keyboard").B;
  await pull("B");
  await spot();
  assert.deepEqual(saved("keyboard").B, before);
  await pull("B");
  await sandAndSmooth();
  await tap("Polka dots");
  await rub([200]);
  await spot();
  assert.equal(saved("keyboard").B.f, "dots");
  assert.ok(spoken.some((line) => /^Polka dots B is for /.test(line)));
});

test("a full board hangs in the gallery and leaves a fresh keyboard", async () => {
  const setItem = Object.getPrototypeOf(localStorage).setItem;
  const quota = function (k, v) { if (k === "keyGallery") throw new Error("QuotaExceededError"); setItem.call(this, k, v); };
  Object.getPrototypeOf(localStorage).setItem = quota;
  await tap("🖼️ Hang it in the gallery!");
  assert.equal(lastSaid(), "The gallery is full! Ask a grown-up for help.");
  assert.equal(Object.keys(saved("keyboard")).length, KEYBOARD.length, "nothing is lost");
  Object.getPrototypeOf(localStorage).setItem = setItem;

  await tap("🖼️ Hang it in the gallery!");
  assert.equal(saved("keyGallery").length, 1);
  assert.deepEqual(saved("keyboard"), {});
  assert.match(lastSaid(), /Your keyboard is in the gallery!/);
  assert.deepEqual(texts(".plaque"), ["Keyboard #1"]);
  assert.equal($$(".frame .kc.painted").length, KEYBOARD.length);
  await tap($(".frame"));
  assert.ok($(".frame .kb").classList.contains("rgb"));
  assert.equal(lastSaid(), "Keyboard number 1!");
  await tap("⌨️ Back to the shop");
  assert.equal(count(), 0);
  await tap("🖼️ Gallery (1)");
  assert.equal(lastSaid(), "You have 1 keyboard in the gallery!");
  await tap("⌨️ Back to the shop");
});

test("finishing the mission's last key celebrates, then offers the next mission", async () => {
  const before = stars();
  const letters = missionKeys();
  assert.ok($$(".kb .target").length === letters.length);
  for (const [i, l] of letters.entries()) {
    await pull(l);
    await sandAndSmooth();
    const goal = $(".pots .goal") ?? $(".finishes .goal");
    await tap(goal);
    await rub([100]);
    await tap("✅ Done! Put it on", 1700);
    assert.equal(stars(), before + (i === letters.length - 1 ? 1 : 0));
    await tick(2000);
    assert.equal($$(".mission-keys .got").length, i + 1);
  }
  assert.match(text(".mission"), /Mission done!/);
  assert.match(lastSaid(), /Mission done!/);
  await tap("Next mission");
  assert.doesNotMatch(text(".mission"), /Mission done!/);
  assert.equal(count(), letters.length, "painted keys stay painted");
});

test("Pop them all: letters go back A to Z, from the tray or by tapping the spot", async () => {
  await tap("🫧 Pop them all!", 5000);
  assert.equal(text(".card .prompt"), "Find A!");
  assert.equal($$(".tray .kc").length, 26);
  const tray = (l) => $$(".tray .kc").find((k) => k.textContent === l);
  const spot = (l) => $(`[aria-label="${l} spot"]`);
  const placed = () => $$(".kb .kc:not(.bare)").length;

  await tap(tray("Q"));
  assert.equal(lastSaid(), "That's Q. Find A!");
  await tap(spot("Q"));
  assert.equal(lastSaid(), "That's the Q spot. Find A!");
  assert.equal(placed(), 0);
  await tap("🔊 Hear it");
  assert.equal(lastSaid(), "Find A!");

  const before = stars();
  for (const [i, l] of [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].entries()) {
    await tap(i % 2 ? spot(l) : tray(l), 300);
    // After Z the other keys start raining back on their own.
    if (l !== "Z") assert.equal(placed(), i + 1, l);
    if (l === "A") {
      assert.equal(lastSaid(), "A! Now find B!");
      await tap(tray("A"));
      assert.equal(placed(), 1, "already home");
      await tap(keyEl("A"));
      assert.match(lastSaid(), /^A is for /);
    }
  }
  await tick(6000);
  assert.equal(placed(), KEYBOARD.length, "the rest rain back");
  assert.equal(stars(), before + 1);
  assert.match(lastSaid(), /You put the whole keyboard back together!/);
  await tap("Back to the shop");
  assert.equal($$(".kb .kc").length, KEYBOARD.length);
});

for (const id of ["Space", "NumEnter", "A"]) {
  test(`${id} gets a canvas shaped like the key`, async () => {
    await open("keyShop");
    await pull(id);
    const { w, h } = studioSize(KEYBOARD.find((k) => k.id === id));
    assert.deepEqual([paintCanvas().width, paintCanvas().height], [w, h]);
  });
}
