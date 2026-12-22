import { test } from "node:test";
import assert from "node:assert/strict";
import { GRADES, MAX_POINTS, PANS, PERIOD } from "../js/pancake-logic.js";
import { $, $$, drawn, lastSaid, media, open, point, saved, sounds, spoken, stars, startApp, tap, text, tick } from "./app.test.helper.js";

await startApp();
media.record = false;
const canvas = () => $(".pk-stage canvas");
const score = () => Number(text(".pk-score").replace(/\D/g, ""));
const label = () => text(".pk-text .prompt");

const frame = (ms) => drawn(canvas(), ms);
const drew = (log, op, style, value) => log.some((c) => c.op === op && c[style] === value);

/** Where the meter's gold band sits (0 to 1), read off the canvas like he reads it. */
async function goldCenter() {
  const log = await frame();
  const track = log.find((c) => c.op === "fillRect" && c.fillStyle === "rgba(255,255,255,.07)").args;
  const gold = log.find((c) => c.op === "fillRect" && c.fillStyle === "#ffd23f").args;
  return (track[1] + track[3] - (gold[1] + gold[3] / 2)) / track[3];
}
async function toss(power) {
  await point(canvas(), "pointerdown");
  await tick(power * (PERIOD / 2));
  const held = [...await frame(16)];
  await point(canvas(), "pointerup");
  return held;
}

test("five gold flips: every pan, then the mouth, a full score and one star", async () => {
  await open("pancake");
  assert.equal(label(), "Flip to pan 2!");
  assert.match(lastSaid(), /^Pancake [A-Z]! Hold, then let go in the gold!$/);
  const letter = lastSaid().match(/^Pancake (.)/)[1];
  assert.ok((await frame()).some((c) => c.op === "fillText" && c.args[0] === letter), "the letter is on the pancake");
  const before = stars();
  for (let hop = 0; hop < PANS; hop++) {
    assert.equal(score(), hop * 3);
    assert.equal($$(".pk-dots .done").length, hop);
    const held = await toss(await goldCenter() - 0.01);
    assert.ok($(".pk-hint").hidden || hop > 0);
    assert.ok(drew(held, "stroke", "strokeStyle", "#ffd23f"), "the landing ring turns gold in the perfect band");
    await tick(2000);
    if (hop < PANS - 1) assert.equal(lastSaid(), GRADES.perfect.line);
    if (hop === PANS - 2) assert.equal(label(), "Flip it into the mouth!");
  }
  await tick(1500);
  assert.equal(score(), MAX_POINTS);
  assert.equal(stars(), before + 1, "one star per run, not per hop");
  assert.equal($$("#confetti span").length, 40, "a perfect run is a party");
  assert.equal(saved("pancakeBest"), MAX_POINTS);
  assert.match(text(".pk-done"), new RegExp(`${MAX_POINTS} of ${MAX_POINTS} points`));
  assert.match(lastSaid(), new RegExp(`Yum! ${letter} is for .*! ${MAX_POINTS} points!`));
  await tap("Flip again");
  assert.equal(score(), 0);
  assert.equal(label(), "Flip to pan 2!");
});

for (const [grade, aim] of [["short", () => 0.01], ["long", (gold) => Math.min(0.98, gold + 0.3)]]) {
  test(`too ${grade}: no points, no losing, he tries the same hop again`, async () => {
    await open("pancake");
    const gold = await goldCenter();
    const held = await toss(aim(gold));
    assert.ok(!drew(held, "stroke", "strokeStyle", "#ffd23f"));
    let popup = false;
    for (let i = 0; i < 25 && !popup; i++) popup = (await frame(100)).some((c) => c.op === "fillText" && c.args[0] === GRADES[grade].label);
    assert.ok(popup, "says why on the canvas");
    assert.equal(lastSaid(), GRADES[grade].line);
    await tick(1500);
    assert.equal(score(), 0);
    assert.equal(label(), "Flip to pan 2!");
    assert.equal($(".pk-hint").hidden, false);
    await toss(gold - 0.01);
    await tick(2000);
    assert.equal(score(), 3);
    assert.equal(label(), "Flip to pan 3!");
  });
}

test("holding hums at a pitch that follows the meter, and stops on release", async () => {
  await open("pancake");
  sounds.length = 0;
  await point(canvas(), "pointerdown");
  await tick(200);
  const hum = sounds[0];
  const low = hum.frequency.value;
  await tick(400);
  assert.ok(hum.playing && hum.frequency.value > low);
  await tick(600);
  assert.ok(hum.frequency.value < 700, "past the top it comes back down");
  await point(canvas(), "pointercancel");
  assert.equal(hum.playing, false);
  const count = sounds.length;
  await point(canvas(), "pointerdown");
  await point(canvas(), "pointerup");
  assert.equal(sounds.length, count, "taps while it flies do nothing");
});

test("the dotted flight path only shows while holding", async () => {
  await open("pancake");
  const dots = (log) => log.filter((c) => c.op === "stroke" && c.strokeStyle === "rgba(20,10,30,.45)").length;
  assert.equal(dots(await frame()), 0);
  await point(canvas(), "pointerdown");
  await tick(300);
  assert.ok(dots(await frame()) > 15);
});

test("the pan he aims for glows gold until he starts to hold", async () => {
  media.reducedMotion = true;
  await open("pancake");
  const glow = async () => drew(await frame(), "stroke", "strokeStyle", "rgba(255,210,63,1)");
  assert.ok(await glow());
  await point(canvas(), "pointerdown");
  await tick(30);
  assert.ok(!await glow());
  media.reducedMotion = false;
});

test("the canvas fits the phone, follows a resize, and stops drawing after he leaves", async () => {
  await open("pancake");
  const old = canvas();
  assert.equal(old.width, 390);
  assert.ok(parseInt(old.style.height, 10) <= innerHeight);
  globalThis.devicePixelRatio = 3;
  window.dispatchEvent(new window.Event("resize"));
  assert.equal(old.width, 780, "capped at 2x");
  globalThis.devicePixelRatio = 1;
  await open("");
  assert.equal((await drawn(old, 200)).length, 0);
});

test("the speaker button explains how to play, and a long press opens no menu", async () => {
  await open("pancake");
  spoken.length = 0;
  await tap("Hear it");
  assert.match(lastSaid(), /Let go when the line is in the gold/);
  const menu = new window.Event("contextmenu", { cancelable: true });
  canvas().dispatchEvent(menu);
  assert.ok(menu.defaultPrevented);
});
