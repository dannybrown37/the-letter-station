import { test } from "node:test";
import assert from "node:assert/strict";
import { isLight, mix, rubbed, seededRng, studioSize } from "../js/keyshop-logic.js";

for (const [hex, other, t, want] of [
  ["#ff0000", "#ffffff", 0, "rgb(255,0,0)"],
  ["#ff0000", "#ffffff", 1, "rgb(255,255,255)"],
  ["#000000", "#ffffff", 0.5, "rgb(128,128,128)"],
  ["#c83264", "#000000", 0.4, "rgb(120,30,60)"],
]) {
  test(`mix(${hex}, ${other}, ${t}) = ${want}`, () => assert.equal(mix(hex, other, t), want));
}

for (const [hex, want] of [["#ffffff", true], ["#ffd23f", true], ["#36c275", false], ["#000000", false]]) {
  test(`isLight(${hex}) = ${want}`, () => assert.equal(isLight(hex), want));
}

test("seededRng: same color, same speckles; another color, other speckles; always 0 to 1", () => {
  const take = (seed) => { const rng = seededRng(seed); return Array.from({ length: 200 }, rng); };
  assert.deepEqual(take("#ff4d5e"), take("#ff4d5e"));
  assert.notDeepEqual(take("#ff4d5e"), take("#ff8a3d"));
  assert.ok(take("raw").every((n) => n >= 0 && n < 1));
});

const pixels = (alphas) => alphas.flatMap((a) => [9, 9, 9, a]);
for (const [name, alphas, want] of [
  ["nothing", [0, 0, 0, 0], 0],
  ["half", [255, 0, 255, 0], 0.5],
  ["all", [255, 255, 255, 255], 1],
  ["a faint edge doesn't count", [40, 41, 0, 0], 0.25],
]) {
  test(`rubbed: ${name}`, () => assert.equal(rubbed(pixels(alphas), 2, 2, 1), want));
}

for (const [name, key, want] of [
  ["letter", { w: 1, h: 1 }, { w: 170, h: 170 }],
  ["Backspace", { w: 2, h: 1 }, { w: 260, h: 130 }],
  ["space bar still fits the phone", { w: 6.25, h: 1 }, { w: 310, h: 130 }],
  ["tall numpad key", { w: 1, h: 2 }, { w: 120, h: 220 }],
]) {
  test(`studioSize: ${name}`, () => assert.deepEqual(studioSize(key), want));
}
