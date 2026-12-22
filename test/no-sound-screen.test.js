import { test } from "node:test";
import assert from "node:assert/strict";
import { $, $$, open, point, sounds, stars, startApp, tap, text, tick } from "./app.test.helper.js";

// Its own file: the app keeps the first AudioContext it makes, so it has to be missing from the start.
await startApp({ globals: { AudioContext: undefined, navigator: { vibrate: () => { throw new Error("blocked"); } } } });

test("a phone with no sound or buzz still pops balloons and earns the star", async () => {
  await open("letterPop");
  const target = text(".pop-head .prompt").match(/every (.)!/)[1];
  const isTarget = (b) => b.getAttribute("aria-label") === `Balloon ${target}`;
  const wrong = $$(".balloon").find((b) => !isTarget(b));
  await tap(wrong);
  assert.ok(wrong.classList.contains("nope"));
  const before = stars();
  for (const b of $$(".balloon").filter(isTarget)) await tap(b);
  assert.equal(stars(), before + 1);
  assert.deepEqual(sounds, []);
});

for (const [id, stage, hint] of [["pancake", ".pk-stage canvas", ".pk-hint"], ["bike", ".bk-stage canvas", ".bk-hint"]]) {
  test(`${id} plays without sound`, async () => {
    await open(id);
    await point($(stage), "pointerdown", 200);
    await tick(300);
    await point($(stage), "pointerup", 200);
    await tick(300);
    assert.ok($(hint).hidden, "the game started");
  });
}

test("Key Shop pulls a key without sound", async () => {
  await open("keyShop");
  await tap($('.kb [aria-label="A"]'), 1000);
  assert.equal($$(".paint-canvas").length, 2);
});
