import { test } from "node:test";
import assert from "node:assert/strict";
import { STATES, STORES } from "../js/data.js";
import { $, $$, button, key, lastSaid, litStates, open, saved, seed, spoken, stars, startApp, tap, tapState, text, texts, tick } from "./app.test.helper.js";

const requests = [];
const WIKI_IMAGE = "https://upload.wikimedia.org/publix.jpg";
await startApp({
  saved: { storeImages: { Target_Corporation: "" } },
  globals: {
    fetch: async (url) => {
      requests.push(url);
      if (url.includes("Walmart")) return { ok: false };
      if (url.includes("Costco")) throw new Error("offline");
      return { ok: true, json: async () => (url.includes("Publix") ? { thumbnail: { source: WIKI_IMAGE } } : {}) };
    },
  },
});

const storeNamed = (name) => STORES.find((s) => s.name === name);
const shownStore = () => storeNamed(text(".store-name"));
const nameOf = (code) => STATES[code];
const codeOf = (name) => Object.keys(STATES).find((c) => STATES[c] === name);
const choice = (label) => $$(".choice").find((b) => b.textContent === label);

/** Redraws a random question until one matches, so each kind gets a test. */
async function until(redraw, matches) {
  for (let i = 1; i < 400; i++) {
    seed(i);
    await redraw();
    if (matches()) return;
  }
  throw new Error("that question never came up");
}

const huntTab = (label) => async () => { await tap(button(label)); };

for (const has of [true, false]) {
  test(`Which state ${has ? "has" : "does NOT have"} it? Wrong taps dim, the right one shows the map`, async () => {
    await open("storeHunt");
    await until(huntTab("Which state?"), () => text(".card .prompt").includes("NOT") !== has);
    const store = shownStore();
    const right = $$(".choice").filter((b) => store.states.includes(codeOf(b.textContent)) === has);
    const wrong = $$(".choice").filter((b) => !right.includes(b));
    assert.equal(right.length, 1, "one right answer");
    assert.equal(wrong.length, 3);

    const before = stars();
    await tap(wrong[0]);
    assert.ok(wrong[0].classList.contains("wrong"));
    assert.equal(lastSaid(), `Not ${wrong[0].textContent}. Try again!`);
    const said = spoken.length;
    await tap(wrong[0]);
    assert.equal(spoken.length, said, "a dimmed choice stays quiet");
    assert.equal(stars(), before);

    await tap(right[0], 50);
    assert.equal(stars(), before + 1);
    assert.match(lastSaid(), new RegExp(`${right[0].textContent} ${has ? "has" : "doesn't have"} an? `));
    assert.deepEqual(litStates(), store.states.map(nameOf).sort());
    assert.equal($(".us-state.ring").getAttribute("aria-label"), right[0].textContent);
    await tap(wrong[1]);
    assert.equal(stars(), before + 1, "the round is over");

    await tap($(".map-line"));
    assert.match(lastSaid(), new RegExp(`is in ${store.states.length > 25 ? `${store.states.length} states. Not in` : ""}`));
    await tapState(right[0].textContent);
    assert.match(lastSaid(), has ? /^Yes! / : /^No, /);
    await tap("Next");
    assert.ok($$(".choice").every((b) => !b.classList.contains("right")), "a fresh question");
  });
}

for (const answer of [true, false]) {
  test(`Yes or No? answer ${answer ? "yes" : "no"}`, async () => {
    await open("storeHunt");
    const state = () => $(".card .prompt span").textContent;
    await until(huntTab("Yes or No?"), () => shownStore().states.includes(codeOf(state())) === answer && shownStore().states.length < 50);
    const [yes, no] = $$(".choice");
    assert.ok(yes.classList.contains("yes") && no.classList.contains("no"));
    await tap(answer ? no : yes);
    assert.match(lastSaid(), answer ? /^Not NO/ : /^Not YES/);
    const [store, where] = [shownStore(), state()];
    await tap(answer ? yes : no);
    assert.ok(lastSaid().includes(answer ? `${where} has a` : `There is no ${store.name.replace(/&/g, " and ")} in ${where}.`));
    assert.equal($(".us-state.ring").getAttribute("aria-label"), where);
  });
}

test("a store in all 50 states says so instead of drawing a full map", async () => {
  await open("storeHunt");
  await until(huntTab("Yes or No?"), () => shownStore().states.length === 50);
  const { name } = shownStore();
  await tap($(".choice.yes"));
  assert.match(text("#app"), new RegExp(`${name.replace(/[^\w ]/g, ".")} is in all 50 states!`));
  assert.equal($$(".us-map").length, 0);
});

test("the kind badge explains what kind of place it is", async () => {
  await open("storeFinder");
  await tap("🛒 Pick a store");
  await tap($$(".strip .chip").find((c) => c.textContent.endsWith("Publix")));
  await tap($(".kind"));
  assert.match(lastSaid(), /^Publix is a grocery store, /);
});

test("Where Is It? lights a store's states, and each state answers yes or no", async () => {
  const publix = storeNamed("Publix");
  assert.deepEqual(litStates(), publix.states.map(nameOf).sort());
  await tapState("Florida");
  assert.equal(lastSaid(), "Yes! Florida has Publix");
  await tapState("Utah");
  assert.equal(lastSaid(), "No, Utah doesn't have Publix");
});

test("the map works from the keyboard: Enter and Space tap a state, other keys don't", async () => {
  const utah = $$(".us-state").find((p) => p.getAttribute("aria-label") === "Utah");
  spoken.length = 0;
  assert.equal((await key(utah, "Tab")).defaultPrevented, false);
  assert.deepEqual(spoken, []);
  for (const k of ["Enter", " "]) assert.ok((await key(utah, k)).defaultPrevented);
  assert.equal(spoken.length, 2);
});

test("small states also get a chip under the map", async () => {
  assert.deepEqual(texts(".us-chip"), ["VT", "NH", "MA", "RI", "CT", "NJ", "DE", "MD"]);
  await tap($$(".us-chip").find((c) => c.textContent === "RI"));
  assert.match(lastSaid(), /Rhode Island/);
});

test("Pick a state lists its stores, and tapping one goes to its map", async () => {
  await tap("🗺️ Pick a state");
  await tapState("Utah");
  const here = STORES.filter((s) => s.states.includes("UT"));
  assert.equal($$(".chips .chip").length, here.length);
  assert.match(text("#app"), new RegExp(`${here.length} stores`));
  assert.match(lastSaid(), /^Utah has /);
  const chip = $$(".chips .chip")[3];
  await tap(chip);
  assert.ok(chip.textContent.endsWith(text(".store-name")));
  assert.ok(litStates().includes("Utah"));
});

test("store pictures come from Wikipedia once, then from the cache; the emoji stays if there is none", async () => {
  const pick = async (name) => tap($$(".strip .chip").find((c) => c.textContent.endsWith(` ${name}`)), 20);
  await pick("Publix");
  assert.equal(saved("storeImages").Publix, WIKI_IMAGE);
  const asked = requests.filter((u) => u.includes("Publix")).length;
  assert.equal(asked, 1, "cached after the first time");
  await pick("Walmart");
  assert.ok($(".store-pic .giant"));
  assert.ok(!("Walmart" in saved("storeImages")), "a failed lookup is tried again later");
  await pick("Costco");
  assert.ok($(".store-pic .giant"), "offline keeps the emoji");
});

// ---- Hyatt ----
const HYATTS = STORES.filter((s) => s.kind === "hotel");

test("Hyatt map: a brand lights its states, a state lists its Hyatts", async () => {
  await open("hyatt");
  const brand = HYATTS.find((s) => s.name === "Hyatt Place");
  await tap($$(".strip .chip").find((c) => c.textContent.endsWith(" Hyatt Place")));
  assert.deepEqual(litStates(), brand.states.map(nameOf).sort());
  assert.equal(lastSaid(), `Hyatt Place has ${brand.hotels} hotels in the U.S. It's in ${brand.states.length} states.`);
  await tapState("Florida");
  const here = HYATTS.filter((s) => s.states.includes("FL"));
  assert.equal($$(".chips .chip").length, here.length);
  assert.match(lastSaid(), /^Florida has /);
  await tap($$(".chips .chip")[0]);
  assert.ok(litStates().includes("Florida"));
  const none = Object.keys(STATES).find((c) => !HYATTS.some((s) => s.states.includes(c)));
  if (none) {
    await tapState(nameOf(none));
    assert.match(lastSaid(), /doesn't have a Hyatt on our list/);
  }
});

for (const [type, prompt, rightAnswer] of [
  ["state", /^Which state (has|does not have)/, (q, c) => shownStore().states.includes(codeOf(c)) === !q.includes("not")],
  ["brand", /^Which Hyatt is in/, (q, c) => HYATTS.find((s) => c.endsWith(` ${s.name}`) && s.states.includes(codeOf(q.match(/in (.+)\?/)[1])))],
  ["bigger", /more hotels/, (_q, c) => {
    const counts = texts(".choice").map((t) => HYATTS.find((s) => t.endsWith(` ${s.name}`)).hotels);
    return HYATTS.find((s) => c.endsWith(` ${s.name}`)).hotels === Math.max(...counts);
  }],
]) {
  test(`Hyatt quiz: ${type}`, async () => {
    await open("hyatt");
    await until(() => tap("❓ Quiz"), () => prompt.test(text(".card .prompt")));
    const q = text(".card .prompt");
    const right = $$(".choice").filter((b) => rightAnswer(q, b.textContent));
    assert.equal(right.length, 1);
    const before = stars();
    await tap($$(".choice").find((b) => b !== right[0]));
    assert.match(lastSaid(), /^Not .* Try again!$/);
    await tap(right[0]);
    assert.equal(stars(), before + 1);
    assert.ok($(".reveal").children.length >= 2, "shows why, and a Next button");
    await tap("Next");
    assert.equal($$(".choice.right").length, 0);
  });
}

test("Hyatt stay: state, then hotel, then a key card for that room", async () => {
  await open("hyatt");
  await tap("🛎️ Stay");
  assert.match(lastSaid(), /Where are we going/);
  const without = Object.keys(STATES).filter((c) => !HYATTS.some((s) => s.states.includes(c)));
  assert.equal(litStates().length, 50 - without.length);
  if (without.length) {
    await tapState(nameOf(without[0]));
    assert.match(lastSaid(), /Pick a purple state!/);
  }
  await tapState("Texas");
  assert.match(lastSaid(), /^Texas! Which Hyatt/);
  await tap("🗺️ Pick another state");
  await tapState("Texas");
  const hotel = $$(".choice")[0];
  const name = hotel.textContent;
  await tap(hotel);
  const room = Number(text(".keycard .room"));
  assert.ok(name === text(".keycard .brand"));
  assert.match(text("#app"), new RegExp(`Floor ${Math.floor(room / 100)}\\.`));
  assert.ok(lastSaid().includes(`in Texas! You are in room ${room}`));
  await tap("🧳 New trip");
  assert.match(text("#app"), /Where are we going/);
});

test("Hyatt count: most to fewest, the biggest bar is full width, tap to hear", async () => {
  await tap("📊 Count");
  const counts = $$(".bar-row b").map((b) => Number(b.textContent));
  assert.equal(counts.length, HYATTS.length);
  assert.deepEqual(counts, [...counts].sort((a, b) => b - a));
  assert.equal($(".bar").style.getPropertyValue("--w"), "100%");
  await tap($(".bar-row"));
  assert.match(lastSaid(), new RegExp(`has ${counts[0]} hotels in the U.S.`));
  await tick();
});
