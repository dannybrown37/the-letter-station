import { test } from "node:test";
import assert from "node:assert/strict";
import { CAPITALS, FAMOUS_CITY, makeCapitalQuestion, capitalLine, capitalWrongLine } from "../js/capitals-logic.js";
import { STATES } from "../js/data.js";

const seeded = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const SEEDS = [1, 2, 3, 42, 99, 1234, 777, 31337];

test("every state has one capital, and no two share it", () => {
  assert.deepEqual(Object.keys(CAPITALS).sort(), Object.keys(STATES).sort());
  assert.equal(new Set(Object.values(CAPITALS)).size, 50);
});

test("famous cities are real states and never the capital", () => {
  for (const [code, city] of Object.entries(FAMOUS_CITY)) {
    assert.ok(code in STATES, code);
    assert.notEqual(CAPITALS[code], city);
  }
});

for (const seed of SEEDS) {
  for (const type of ["capital", "state"]) {
    test(`seed ${seed} ${type}: 4 unique choices, answer included`, () => {
      const q = makeCapitalQuestion(seeded(seed), type);
      assert.equal(q.choices.length, 4);
      assert.equal(new Set(q.choices).size, 4);
      assert.ok(q.choices.includes(q.answer));
      if (type === "capital") assert.equal(q.answer, CAPITALS[q.code]);
      else for (const c of q.choices) assert.ok(c in STATES, c);
    });
  }
}

for (const code of ["FL", "NY", "CA", "TX", "IL"]) {
  test(`${code} capital question always offers the famous-city trap`, () => {
    for (const seed of SEEDS) assert.ok(makeCapitalQuestion(seeded(seed), "capital", code).choices.includes(FAMOUS_CITY[code]));
  });
}

test("Ohio's famous city isn't Columbus, so it can't duplicate the answer", () => {
  const q = makeCapitalQuestion(seeded(5), "capital", "OH");
  assert.equal(new Set(q.choices).size, 4);
});

test("which-state questions offer a neighbor as a near miss", () => {
  for (const seed of SEEDS) assert.ok(makeCapitalQuestion(seeded(seed), "state", "GA").choices.some((c) => ["FL", "AL", "TN", "NC", "SC"].includes(c)));
});

const fl = { type: "capital", code: "FL", answer: "Tallahassee" };
const flState = { type: "state", code: "FL", answer: "FL" };
for (const [q, choice, line] of [
  [fl, "Miami", "Miami is a big city in Florida, but it's not the capital. Try again!"],
  [fl, "Atlanta", "Atlanta is the capital of Georgia. Try again!"],
  [flState, "GA", "Tallahassee is not in Georgia. Try again!"],
]) {
  test(`wrong line: ${choice}`, () => assert.equal(capitalWrongLine(q, choice), line));
}

test("capitalLine", () => assert.equal(capitalLine("UT"), "The capital of Utah is Salt Lake City."));
