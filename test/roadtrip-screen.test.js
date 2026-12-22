import { test } from "node:test";
import assert from "node:assert/strict";
import { STATES, STORES } from "../js/data.js";
import { firstLetter, neighborLine, neighbors, PASSPORT_ORDER } from "../js/logic.js";
import { $, $$, lastSaid, litStates, open, saved, seed, spoken, stars, startApp, tap, tapState, text, texts } from "./app.test.helper.js";

await startApp();
const nameOf = (code) => STATES[code];
const passport = (p) => localStorage.setItem("passport", JSON.stringify(p));
const prompt = () => $$(".card .prompt").at(-1).textContent;

/** Visits a state until the question is the wanted kind. */
async function visit(state, wanted, from = 1) {
  for (let i = from; i < from + 300; i++) {
    seed(i);
    await open("roadTrip");
    await tapState(nameOf(state));
    if ($(".trip-here")) await tap("We're here!");
    if (wanted.test(prompt())) return;
  }
  throw new Error(`no ${wanted} question`);
}
const choices = () => $$(".choice");

test("a new trip starts anywhere, then neighbors are a drive and the rest a flight", async () => {
  await open("roadTrip");
  assert.equal(lastSaid(), "Where should we start?");
  await tapState("Utah");
  assert.equal(lastSaid(), "Let's start in Utah!");
  await tap("We're here!");
  assert.match(text(".trip-welcome"), /Welcome to Utah!/);
  assert.equal(saved("passport").at, "UT");

  await open("roadTrip");
  assert.equal(lastSaid(), "We're in Utah! Where next?");
  assert.equal($(".us-state.ring").getAttribute("aria-label"), "Utah");
  assert.deepEqual($$(".us-state.near").map((s) => s.getAttribute("aria-label")).sort(), neighbors("UT").map(nameOf).sort());
  assert.equal(text(".us-label"), "🚗");
  await tapState("Nevada");
  assert.equal(lastSaid(), "Let's drive to Nevada!");
  assert.equal(text(".trip-car"), "🚗");
  await open("roadTrip");
  await tapState("Florida");
  assert.equal(lastSaid(), "That's far! Let's fly to Florida!");
  assert.equal(text(".trip-car"), "✈️");
  assert.match(text(".trip-go .sub"), /Utah ➡️ Florida/);
  await open("roadTrip");
  await tapState("Utah");
  assert.match(text(".trip-welcome"), /Utah/, "already there, so no drive");
});

const RIGHT = {
  store: (label) => STORES.some((s) => label.endsWith(` ${s.name}`) && s.states.includes("UT")),
  letter: (label) => firstLetter(label) === "U",
};
for (const [kind, wanted] of [["store", /^Which one is in Utah/], ["letter", /^Utah starts with U/]]) {
  test(`${kind} stop: the right answer stamps the passport once`, async () => {
    passport({ stamps: [], at: null, trips: 0 });
    await visit("UT", wanted);
    const right = choices().filter((b) => RIGHT[kind](b.textContent));
    assert.equal(right.length, 1);
    const before = stars();
    await tap(choices().find((b) => b !== right[0]));
    assert.match(lastSaid(), /^Not .* Try again!$/);
    assert.deepEqual(saved("passport").stamps, []);
    await tap(right[0]);
    assert.deepEqual(saved("passport").stamps, ["UT"]);
    assert.equal(stars(), before + 1);
    assert.match(text(".reveal"), /New stamp! 1 of 50/);
    await tap("Where next?");
    assert.deepEqual(litStates(), ["Utah"]);

    await visit("UT", wanted);
    assert.match(text("#app"), /You have this stamp/);
    await tap(choices().find((b) => RIGHT[kind](b.textContent)));
    assert.deepEqual(saved("passport").stamps, ["UT"]);
    assert.match(text(".reveal"), /1 of 50 stamps/);
  });
}

test("grammar stop: a wrong sentence is never read aloud, and the tip explains the right one", async () => {
  let all;
  // The first sentence may be the right one, so visit again until it's a wrong one.
  for (let from = 1; from < 900; from += 30) {
    passport({ stamps: [], at: null, trips: 0 });
    await visit("UT", /^Which sentence is right/, from);
    all = texts(".choice");
    spoken.length = 0;
    await tap(choices()[0]);
    if (choices()[0].classList.contains("wrong")) break;
  }
  assert.deepEqual(spoken, ["Hmm, not that one. Read it again!"]);
  for (const b of choices().slice(1)) if (!$(".choice.right")) await tap(b);
  const right = text(".choice.right");
  for (const s of all.filter((x) => x !== right)) assert.ok(!spoken.some((line) => line.includes(s.replace(/&/g, " and "))), s);
  await tap($(".fact"));
  assert.equal(`✏️ ${lastSaid()}`, text(".fact").replace(/&/g, " and "));
  assert.deepEqual(saved("passport").stamps, ["UT"]);
});

test("the 50th stamp: a trophy, the finished passport, and a new trip that keeps the car", async () => {
  passport({ stamps: PASSPORT_ORDER.filter((c) => c !== "UT"), at: "NV", trips: 0 });
  await visit("UT", /^Utah starts with U/);
  await tap(choices().find((b) => RIGHT.letter(b.textContent)));
  assert.match(lastSaid(), /You visited all 50 states! Amazing!/);
  await tap("See your passport!");
  assert.match(text("#app"), /You visited all 50 states!/);
  assert.equal($$(".pp-slot.got").length, 50);
  await tap("Start a new trip");
  assert.equal(saved("passport").stamps.length, 50, "one tap clears nothing");
  await tap("Tap again to clear your stamps");
  assert.deepEqual(saved("passport"), { stamps: [], at: "UT", trips: 1 });
  assert.equal(lastSaid(), "New trip! Where should we start?");
  await tap("🛂 Passport");
  assert.match(text("#app"), /Trips finished: 1/);
});

test("passport book: 50 slots A to Z, stamped or not, each says its neighbors", async () => {
  passport({ stamps: ["FL"], at: "FL", trips: 0 });
  await open("roadTrip");
  await tap("🛂 Passport");
  assert.deepEqual(texts(".pp-slot b"), PASSPORT_ORDER);
  assert.equal(lastSaid(), "You have 1 stamps. Tap a stamp to hear about it.");
  await tap("Florida, stamped");
  assert.equal(lastSaid(), `Florida! You got this stamp. ${neighborLine("FL")}`);
  await tap("Hawaii, not yet");
  assert.equal(lastSaid(), `Hawaii. Not yet! ${neighborLine("HI")}`);
  assert.equal($(".pp-bar").style.getPropertyValue("--w"), "2%");
  await tap("🗺️ Map");
  assert.equal($$(".us-map").length, 1);
});
