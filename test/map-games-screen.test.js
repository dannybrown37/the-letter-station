import { test } from "node:test";
import assert from "node:assert/strict";
import { STATES, STORES } from "../js/data.js";
import { CAPITALS } from "../js/capitals-logic.js";
import { $, $$, lastSaid, litStates, open, seed, spoken, stars, startApp, tap, tapState, text } from "./app.test.helper.js";

await startApp();
const NAMES = Object.values(STATES);
const codeOf = (name) => Object.keys(STATES).find((c) => STATES[c] === name);
const prompt = () => text(".card .prompt");
const missed = () => $$(".us-state.spot-miss").map((p) => p.getAttribute("aria-label"));
const ringed = () => $(".us-state.ring")?.getAttribute("aria-label");

// ---- State Spotter ----
test("Find it: a miss names the state he tapped, three misses outline the answer", async () => {
  await open("spotter");
  await tap("📍 Find it");
  const target = prompt().match(/^Find (.+)!$/)[1];
  const wrong = NAMES.filter((n) => n !== target);
  const before = stars();
  await tapState(wrong[0]);
  assert.equal(lastSaid(), `That's ${wrong[0]}. Find ${target}!`);
  assert.deepEqual(missed(), [wrong[0]]);
  await tapState(wrong[1]);
  assert.equal(ringed(), undefined, "no hint yet");
  await tapState(wrong[2]);
  assert.equal(ringed(), target);
  assert.match(lastSaid(), /Look for the white outline!$/);
  await tapState(wrong[3]);
  assert.doesNotMatch(lastSaid(), /white outline/, "said once");

  await tapState(target);
  assert.deepEqual(litStates(), [target]);
  assert.deepEqual(missed(), []);
  assert.equal(ringed(), undefined);
  assert.equal(stars(), before + 1);
  await tapState(wrong[0]);
  assert.equal(lastSaid(), wrong[0], "after the round, taps just name states");
  assert.equal(stars(), before + 1);
  await tap("🔁 New one");
  assert.deepEqual(litStates(), []);
});

for (const [tab, targets] of [
  ["🔤 Letters", () => NAMES.filter((n) => n[0] === text(".spot-glyph"))],
  ["🛒 Stores", () => STORES.find((s) => prompt() === `Light up every ${s.name} state!`).states.map((c) => STATES[c])],
]) {
  test(`${tab}: light up every state, with a dot for each`, async () => {
    await open("spotter");
    for (let i = 1; i < 60; i++) {
      seed(i);
      await tap(tab);
      if (targets().length >= 3) break;
    }
    const want = targets();
    const dots = $(".spot-dots");
    assert.equal(dots.children.length, want.length);
    const before = stars();
    for (const [i, name] of want.entries()) {
      await tapState(name);
      assert.equal(dots.getAttribute("aria-label"), `${i + 1} of ${want.length} found`);
      assert.equal($$(".got", dots).length, i + 1);
      if (i === 0) {
        assert.equal(lastSaid(), `${name}! ${want.length - 1} more!`);
        await tapState(name);
        assert.equal(lastSaid(), `${name}! You found that one.`);
      }
    }
    assert.deepEqual(litStates(), [...want].sort());
    assert.equal(stars(), before + 1, "one star for the whole round");
  });
}

test("Spotter reads its prompt on request", async () => {
  await open("spotter");
  spoken.length = 0;
  await tap("Hear it");
  assert.equal(spoken.length, 1);
  assert.match(lastSaid(), /^(Find|Light up)/);
});

// ---- Capitals ----
test("Capital?: the state is lit and outlined, wrong cities teach, the right one earns a star", async () => {
  await open("capitals");
  await tap("🏛️ Capital?");
  const state = prompt().match(/capital of (.+)\?/)[1];
  assert.equal(ringed(), state);
  const right = CAPITALS[codeOf(state)];
  const before = stars();
  const wrong = $$(".choice").find((b) => b.textContent !== right);
  await tap(wrong);
  assert.match(lastSaid(), new RegExp(`^${wrong.textContent} is (a big city|the capital of) .*Try again!$`));
  assert.equal(stars(), before);
  await tap($$(".choice").find((b) => b.textContent === right));
  assert.ok(lastSaid().includes(`The capital of ${state} is ${right}.`));
  assert.deepEqual(litStates(), [state]);
  assert.equal(stars(), before + 1);
  await tap("Next");
  assert.deepEqual(litStates(), [prompt().match(/capital of (.+)\?/)[1]]);
});

test("State?: the map keeps the secret until he answers", async () => {
  await tap("📍 State?");
  const city = prompt().match(/^(.+) is the capital/)[1];
  const state = STATES[Object.keys(CAPITALS).find((c) => CAPITALS[c] === city)];
  assert.equal(ringed(), undefined);
  assert.deepEqual(litStates(), []);
  await tap($$(".choice").find((b) => b.textContent !== state));
  assert.match(lastSaid(), new RegExp(`^${city} is not in `));
  assert.equal(ringed(), undefined);
  await tap($$(".choice").find((b) => b.textContent === state));
  assert.equal(ringed(), state);
});

test("Learn: tapping states says and collects their capitals", async () => {
  await tap("🗺️ Learn");
  await tapState("Utah");
  assert.equal(text(".cap-fact"), "Utah → Salt Lake City");
  assert.equal(lastSaid(), "The capital of Utah is Salt Lake City.");
  await tapState("Florida");
  assert.deepEqual(litStates(), ["Florida", "Utah"]);
  assert.equal(ringed(), "Florida");
});
