import { test } from "node:test";
import assert from "node:assert/strict";
import { featureAt, GATE_GAP, HEARTS, PALETTES, signWords, ZONES, zoneAt, zoneMix } from "../js/bike-logic.js";
import { $, $$, button, drawn, lastSaid, media, open, point, saved, sounds, stars, startApp, tap, text, tick } from "./app.test.helper.js";

await startApp();
// 48 ms frames: the ride moves by elapsed time, so it plays the same with fewer drawings.
Object.assign(media, { frameMs: 48, record: false });
const canvas = () => $(".bk-stage canvas");
const caught = () => Number(text(".bk-score b"));
const helmets = () => HEARTS - $$(".bk-hearts .lost").length;
/** The canvas label is what a screen reader gets: next letter and its lane. */
const next = () => canvas().getAttribute("aria-label").match(/next (.) flag is on the (left|middle|right)/)?.slice(1) ?? [];
const spokenLetter = () => lastSaid().match(/through the (.) flags/)[1];
const LANE_X = { left: -1, middle: 0, right: 1 };
let lane = 0;
const steer = async (dir) => {
  await point(canvas(), "pointerdown", dir < 0 ? 50 : 340);
  await point(canvas(), "pointerup", dir < 0 ? 50 : 340);
  lane = Math.max(-1, Math.min(1, lane + dir));
};
async function start() {
  await open("bike");
  lane = 0;
}
async function go() {
  await point(canvas(), "pointerdown", 200);
  await point(canvas(), "pointerup", 200);
  await tick(50);
}
const steerTo = async (want) => { while (lane !== want) await steer(Math.sign(want - lane)); };
/** Rides one row in the target's lane, or in a lane that misses it. */
async function rideRow({ hit = true } = {}) {
  const [letter, where] = next();
  const before = caught() + (HEARTS - helmets());
  await steerTo(hit ? LANE_X[where] : where === "left" ? 1 : -1);
  for (let i = 0; i < 200 && caught() + (HEARTS - helmets()) === before; i++) await tick(50);
  return letter;
}
const frame = () => drawn(canvas());
const letters = (log) => log.filter((c) => c.op === "fillText" && /^[a-z]$/i.test(c.args[0])).map((c) => c.args[0]);

test("steering through the right flags scores; tapping a side moves one lane", async () => {
  await start();
  const letter = spokenLetter();
  assert.deepEqual(next(), [], "nothing to steer for before the first tap");
  assert.ok(!$(".bk-hint").hidden);
  await go();
  assert.ok($(".bk-hint").hidden);
  for (let i = 1; i <= 6; i++) {
    assert.equal(await rideRow(), letter);
    assert.equal(caught(), i);
    assert.equal(lastSaid(), `${letter}! Great riding!`);
  }
  assert.equal(helmets(), HEARTS);
  assert.ok(letters(await frame()).includes(letter));
});

test("the sign he rode through disappears; the wrong ones beside it stay", async () => {
  const [letter] = next();
  /** Biggest = nearest. */
  const biggest = (log, wanted) => Math.max(0, ...log
    .filter((c) => c.op === "fillText" && c.args[0].length === 1 && (c.args[0] === letter) === wanted)
    .map((c) => Number(c.font.match(/(\d+)px/)[1])));
  await rideRow();
  const log = await frame();
  assert.ok(biggest(log, false) > 2 * biggest(log, true));
});

test("three misses end the ride kindly, with one star, a saved best and another go", async () => {
  const before = stars();
  const score = caught();
  for (let left = HEARTS - 1; left > 0; left--) {
    await rideRow({ hit: false });
    assert.equal(helmets(), left);
    assert.equal($(".bk-hearts").getAttribute("aria-label"), `${left} of ${HEARTS} helmets left`);
    assert.match(lastSaid(), /Find .!$|was on the (left|right)!$/);
  }
  assert.ok((await frame()).some((c) => c.op === "fill" && c.fillStyle === "#ffd23f"), "the next right flag gets an arrow");
  await rideRow({ hit: false });
  assert.equal(helmets(), 0);
  await tick(6000);
  assert.match(text(".bk-done"), new RegExp(`What a ride! ${score} letters!`));
  assert.match(text(".bk-done"), /New best!/);
  assert.deepEqual(saved("bikeBest"), { letter: score });
  assert.equal(stars(), before + 1);
  assert.match(lastSaid(), /That's your new best!/);
  assert.ok(sounds.every((s) => ["sine", "triangle"].includes(s.type)));

  const label = canvas().getAttribute("aria-label");
  await point(canvas(), "pointerdown", 50);
  assert.equal(canvas().getAttribute("aria-label"), label, "the finished ride ignores taps");
  await tap("Ride again");
  assert.equal(caught(), 0);
  assert.equal(helmets(), HEARTS);
});

test("no letters caught: no star, the old best stays, and New letter picks a different one", async () => {
  await start();
  const before = stars();
  const letter = spokenLetter();
  await go();
  for (let i = 0; i < HEARTS; i++) await rideRow({ hit: false });
  await tick(6000);
  assert.equal(stars(), before);
  assert.equal(lastSaid(), "What a ride! Let's go again!");
  assert.match(text(".bk-done"), /Best: 7/);
  await tap("New letter");
  assert.notEqual(spokenLetter(), letter);
});

test("ABC / abc only changes how letters look and keeps the ride going", async () => {
  await start();
  await go();
  await rideRow();
  await tap("abc");
  assert.equal(caught(), 1);
  assert.match(text(".bk-text .prompt"), /through the [a-z] flags/);
  const shown = letters(await frame());
  assert.ok(shown.length && shown.every((l) => l === l.toLowerCase()));
  await tap("ABC");
  assert.ok(letters(await frame()).every((l) => l === l.toUpperCase()));
});

test("Switch: a new letter after every flag, shown big and said with the result", async () => {
  await start();
  await tap("Switch");
  assert.equal(caught(), 0, "a different game, so it starts over");
  lane = 0;
  const first = text(".bk-big");
  assert.equal(lastSaid(), `Find ${first}! Tap to go.`);
  await go();
  assert.equal(await rideRow(), first);
  const second = text(".bk-big");
  assert.notEqual(second, first);
  assert.ok($(".bk-big").classList.contains("new"));
  assert.equal(lastSaid(), `${first}! Next is ${second}.`);
  await rideRow({ hit: false });
  assert.match(lastSaid(), new RegExp(`Next is ${text(".bk-big")}\\.$`));
  await tap("Hear it");
  assert.equal(lastSaid(), `Find ${text(".bk-big")}! Touch left or right to steer.`);
  for (let i = 0; i < 2; i++) await rideRow({ hit: false });
  await tick(6000);
  assert.deepEqual(saved("bikeBest"), { letter: 7, switch: 1 });
  assert.throws(() => button("New letter"), /no button/, "Switch has no one letter to change");
  await tap("ABC");
});

test("dragging alone steers: the bike goes under the finger and through the flag", async () => {
  await start();
  await go();
  for (let row = 1; row <= 4; row++) {
    const finger = 195 + 50 * LANE_X[next()[1]];
    await point(canvas(), "pointermove", finger);
    await point(canvas(), "pointerdown", 195);
    await point(canvas(), "pointermove", 215);
    await point(canvas(), "pointermove", finger);
    await point(canvas(), "pointerup", finger);
    for (let i = 0; i < 200 && caught() < row && helmets() === HEARTS; i++) await tick(50);
    assert.equal(caught(), row);
  }
});

test("the hum follows the ride: on while riding, off in the background, back on return", async () => {
  await start();
  sounds.length = 0;
  await go();
  const hum = sounds[0];
  assert.ok(hum.playing);
  const hide = (hidden) => {
    Object.defineProperty(document, "hidden", { value: hidden, configurable: true });
    document.dispatchEvent(new window.Event("visibilitychange"));
  };
  hide(true);
  assert.equal(hum.playing, false);
  hide(false);
  assert.equal(sounds.length, 2);
  await open("");
  await tick(50);
  assert.equal(sounds[1].playing, false, "leaving the game stops it");
});

test("long ride: every zone comes by with its own scenery, and speed keeps rows 2 seconds apart", async () => {
  await start();
  const signs = new Set(signWords(spokenLetter()));
  await go();
  const seen = Object.fromEntries([...ZONES, "bridge", "rainbow", "cave"].map((z) => [z, new Set()]));
  const words = new Set();
  const START = 60;
  let shortest = Infinity;
  for (let row = 0; row < 28; row++) {
    const [, where] = next();
    await steerTo(LANE_X[where]);
    const before = caught();
    let ms = 0;
    const rowZ = START + row * GATE_GAP;
    const pace = 192;
    while (caught() === before && ms < 6000) {
      const log = await frame();
      const styles = new Set(log.flatMap((c) => [c.fillStyle, c.strokeStyle]).filter((s) => typeof s === "string"));
      for (const c of log) if (c.op === "fillText" && c.args[0].length > 1 && !/!|That was/.test(c.args[0])) words.add(c.args[0]);
      const z = rowZ - Math.max(0, 1 - ms / 2600) * (row ? GATE_GAP : START);
      const spot = Math.round(z);
      const zone = zoneAt(spot);
      if (zoneMix(spot)[zone] === 1) styles.forEach((s) => seen[zone].add(s));
      const feature = featureAt(spot);
      if (feature) styles.forEach((s) => seen[feature.id].add(s));
      await tick(pace);
      ms += media.frameMs + pace;
    }
    if (row) shortest = Math.min(shortest, ms);
    assert.equal(caught(), before + 1, `row ${row}`);
  }
  assert.ok(shortest >= 2000, `${shortest}ms between rows`);
  assert.ok(words.size > 0 && [...words].every((w) => signs.has(w)), "shop signs start with his letter");
  for (const [place, colors] of Object.entries({
    town: ["#ffcf7a", PALETTES.town.hillFar],
    nature: ["#e8f2f5", "#e9f6f2", "#1f5a32"],
    mystic: ["#5affc8", "#ff7ae0", "#f4f0ff"],
    night: ["#fff4d6", "#ffd98a", PALETTES.night.hillFar],
    autumn: ["#ffb066", "#d9622b", PALETTES.autumn.hillFar],
    deep: ["#ffd23f", PALETTES.deep.hillFar],
    bridge: ["#7d5f3d"],
    rainbow: ["#ff6b6b", "#5ec8ff"],
    cave: ["#c9f7ff", "#c79bff"],
  })) {
    for (const color of colors) assert.ok(seen[place].has(color), `${place} draws ${color}`);
  }
});

test("reduced motion: a slower ride with no shaking letters", async () => {
  media.reducedMotion = true;
  await start();
  await go();
  let ms = 0;
  const [, where] = next();
  await steerTo(LANE_X[where]);
  while (!caught() && ms < 9000) { await tick(50); ms += 50; }
  assert.ok(ms > 3500, `first row after ${ms}ms`);
  assert.ok(!$(".bk-big.new"));
  media.reducedMotion = false;
});
