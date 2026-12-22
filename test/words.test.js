import { test } from "node:test";
import assert from "node:assert/strict";
import { STATES, STORES } from "../js/data.js";
import { aOrAn, footprintLine, hasLine, listWords, phoneTurn, plural } from "../js/logic.js";

for (const [word, want] of [["Aldi", "an Aldi"], ["ikea", "an ikea"], ["Publix", "a Publix"], ["4 Rivers", "a 4 Rivers"]]) {
  test(`aOrAn: ${want}`, () => assert.equal(aOrAn(word), want));
}
for (const [n, want] of [[0, "0 stores"], [1, "1 store"], [2, "2 stores"]]) {
  test(`plural: ${want}`, () => assert.equal(plural(n, "store"), want));
}
for (const [xs, want] of [[[], ""], [["Utah"], "Utah"], [["A", "B", "C"], "A, B, and C"]]) {
  test(`listWords(${xs.join()}) = "${want}"`, () => assert.equal(listWords(xs), want));
}
for (const [angle, want] of [[90, "left"], [-90, "right"], [270, "right"], [0, null], [180, null], [undefined, null]]) {
  test(`phoneTurn(${angle}) = ${want}`, () => assert.equal(phoneTurn(angle), want));
}

test("hasLine says yes or no by name", () => {
  const publix = STORES.find((s) => s.name === "Publix");
  assert.equal(hasLine(publix, "FL"), "Yes! Florida has Publix");
  assert.equal(hasLine(publix, "UT"), "No, Utah doesn't have Publix");
});

const chain = (states) => ({ name: "Shop", emoji: "", color: "#000000", kind: "gas", states });
const ALL = Object.keys(STATES);
for (const [name, states, want] of [
  ["a small footprint lists where it is", ["UT", "FL", "GA"], "Shop is in Utah, Florida, and Georgia."],
  ["a big one lists where it isn't", ALL.filter((c) => c !== "HI"), "Shop is in 49 states. Not in Hawaii."],
]) {
  test(`footprintLine: ${name}`, () => assert.equal(footprintLine(chain(states)), want));
}
