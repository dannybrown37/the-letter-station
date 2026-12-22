import { test } from "node:test";
import assert from "node:assert/strict";
import { LEVELS, money } from "../js/tycoon-logic.js";
import { $, $$, key, lastSaid, litStates, open, saved, seed, stars, startApp, tap, tapState, text, texts, tick } from "./app.test.helper.js";

await startApp();
const play = async (save) => { localStorage.setItem("tycoon", JSON.stringify(save)); await open("tycoon"); };
const SHOP = { name: "Danny Mart", cash: 0, level: 0, states: ["UT"], storeNames: { UT: "Danny Mart Utah" }, served: 0 };
const cents = (label) => Math.round(Number(label.replace("$", "")) * 100);
const choose = (amount) => tap($$(".choice").find((b) => b.textContent === money(amount)));
/** What he adds up: the last price on each line of the order. */
const total = () => $$(".ty-order > div:not(.bill)").reduce((sum, row) => sum + cents(row.textContent.match(/\$[\d.]+$/)[0]), 0);
const cash = () => cents($(".ty-cash").firstChild.textContent);

async function serve() {
  const due = total();
  await choose(due);
  await tick(1600);
  const bill = cents($$(".ty-order .bill").at(-1).textContent.match(/\$[\d.]+/)[0]);
  await choose(bill - due);
  return due;
}

test("first run: name it, tap a state, and Back changes nothing", async () => {
  await play(null);
  $(".ty-name").value = "  Danny Mart  ";
  await tapState("Utah");
  assert.match(text(".ty-step-name .prompt"), /Name your store in Utah!/);
  assert.equal($(".ty-step-name input").value, "Danny Mart Utah");
  await tap("↩️ Back");
  assert.equal(saved("tycoon"), null);
  await tapState("Utah");
  await tick(20);
  assert.equal(document.activeElement, $(".ty-step-name input"), "ready to type");
  $(".ty-step-name input").value = "  ";
  await tap("✅ Open");
  assert.match(lastSaid(), /needs a name/);
  assert.equal(saved("tycoon"), null);
  $(".ty-step-name input").value = "Corner Shop";
  await key($(".ty-step-name input"), "x");
  await key($(".ty-step-name input"), "Enter");
  assert.deepEqual(saved("tycoon"), { name: "Danny Mart", cash: 0, level: 0, states: ["UT"], storeNames: { UT: "Corner Shop" }, served: 0 });
  assert.match(lastSaid(), /^Corner Shop is open in Utah!/);
  assert.match(text("#app"), /A customer is buying/);
});

for (const level of [0, 1, 2]) {
  test(`${LEVELS[level].label}: wrong totals can be retried, then the sale and the bonus are banked`, async () => {
    await play({ ...SHOP, level, cash: 1000, states: ["UT", "FL", "TX"] });
    const due = total();
    const wrong = $$(".choice").find((b) => cents(b.textContent) !== due);
    await tap(wrong);
    assert.match(lastSaid(), /^Not .*Add them up again!$/);
    assert.equal(cash(), 1000);
    const before = stars();
    const sale = await serve();
    const bonus = 2 * LEVELS[level].bonus;
    assert.equal(cash(), 1000 + sale + bonus);
    assert.equal(saved("tycoon").cash, 1000 + sale + bonus);
    assert.equal(saved("tycoon").served, 1);
    assert.equal(stars(), before + 2, "one for the total, one for the change");
    assert.equal(text(".ty-bonus"), `🏪 +$${bonus / 100} from your other stores!`);
    assert.match(lastSaid(), /from your other stores!/);
    await tap(" Next");
    assert.equal($$(".ty-order .bill").length, 0, "a new customer");
  });
}

test("wrong change explains the subtraction; the order can be heard again", async () => {
  await play(SHOP);
  const due = total();
  await tap("🔊 Hear it");
  assert.match(lastSaid(), /dollars?\. What's the total\?$/);
  await choose(due);
  await tick(1600);
  const bill = cents($$(".ty-order .bill").at(-1).textContent.match(/\$[\d.]+/)[0]);
  await tap("🔊 Hear it");
  assert.equal(lastSaid(), `They pay with a ${bill / 100} dollar bill. How much change?`);
  await tap($$(".choice").find((b) => cents(b.textContent) !== bill - due));
  assert.ok(lastSaid().endsWith(`${money(bill)} take away ${money(due)}.`));
  assert.equal(saved("tycoon").served, 0);
  await choose(bill - due);
  assert.equal($$(".ty-bonus").length, 0, "one store, no bonus line");
});

test("a half-off item shows both prices, and he adds the lower one", async () => {
  let row;
  for (let i = 1; i < 60 && !row; i++) {
    seed(i);
    await play({ ...SHOP, level: 2 });
    row = $$(".ty-order > div").find((d) => $("s", d));
  }
  const [full, half] = row.textContent.match(/\$[\d.]+/g).map(cents);
  assert.match(row.textContent, /½ off/);
  assert.equal(half * 2, full);
  assert.ok(texts(".choice").includes(money(total())));
});

test("tap the shop's name to change it; a blank name is refused", async () => {
  await play(SHOP);
  await tap("Rename Danny Mart");
  await tick(20);
  const input = $(".ty-edit input");
  input.value = "";
  await tap("✅ Save");
  assert.match(lastSaid(), /needs a name/);
  input.value = "Letter Mart";
  await key(input, "Enter");
  assert.equal(saved("tycoon").name, "Letter Mart");
  assert.equal(lastSaid(), "Your store is now called Letter Mart!");
  assert.ok(text(".ty-rename").startsWith("Letter Mart"));
});

const grow = async (save) => { await play(save); await serve(); await tap("🏗️ Grow"); };

test("a new store: too expensive says how much more, then opening spends the cash", async () => {
  await grow(SHOP);
  const have = saved("tycoon").cash;
  await tapState("Florida");
  assert.equal(text(".ty-note"), `Need ${money(2000 - have)} more for Florida.`);
  assert.match(lastSaid(), /^A store in Florida costs 20 dollars\. You need /);
  assert.deepEqual(saved("tycoon").states, ["UT"]);

  await grow({ ...SHOP, cash: 5000 });
  const rich = saved("tycoon").cash;
  await tapState("Florida");
  await tap("↩️ Back");
  assert.equal(saved("tycoon").cash, rich, "Back is free");
  await tapState("Florida");
  $(".ty-step-name input").value = "Beach Mart";
  const before = stars();
  await tap("✅ Open");
  assert.equal(saved("tycoon").cash, rich - 2000);
  assert.deepEqual(litStates(), ["Florida", "Utah"]);
  assert.equal(stars(), before + 1);
  assert.match(lastSaid(), /Beach Mart is open in Florida! That's 2 stores\. Every customer now brings 1 dollar extra!/);
});

test("tap a store he owns to hear and rename it", async () => {
  await grow(SHOP);
  await tapState("Utah");
  assert.equal(lastSaid(), "Danny Mart Utah is in Utah!");
  await tap($(".ty-here button"));
  assert.match(text(".ty-step-name .prompt"), /Rename your Utah store/);
  $(".ty-step-name input").value = "Snow Mart";
  await tap("✅ Save");
  assert.equal(saved("tycoon").storeNames.UT, "Snow Mart");
  assert.equal(lastSaid(), "Snow Mart is in Utah!");
});

test("upgrading needs the cash, then changes the shop, up to Supercenter", async () => {
  await grow(SHOP);
  await tap("🛒 Become a Grocery Store");
  assert.match(lastSaid(), /^You need .* more to become a Grocery Store\.$/);
  assert.equal(saved("tycoon").level, 0);
  await grow({ ...SHOP, cash: 30000 });
  assert.ok($(".ty-up.ready"));
  const before = saved("tycoon").cash;
  await tap("🛒 Become a Grocery Store");
  assert.equal(saved("tycoon").level, 1);
  assert.equal(saved("tycoon").cash, before - LEVELS[0].upgrade);
  assert.equal(lastSaid(), "Danny Mart is now a Grocery Store! Bigger orders, bigger sales.");
  await tap("🏬 Become a Supercenter");
  assert.equal(saved("tycoon").level, 2);
  assert.match(text("#app"), /Top level: Supercenter!/);
  await tap("🛎️ Back to the counter");
  assert.match(text(".ty-head .sub"), /^Supercenter · 1 store$/);
});
