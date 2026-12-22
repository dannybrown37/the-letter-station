import { test } from "node:test";
import assert from "node:assert/strict";
import { WORDS } from "../js/data.js";
import { firstLetter } from "../js/logic.js";
import { abcKey } from "../js/lineup-logic.js";
import { $, $$, lastSaid, open, sounds, stars, startApp, tap, text, texts, tick } from "./app.test.helper.js";

await startApp();
const aloud = (s) => s.replace(/&/g, " and ");

// ---- ABC Line Up ----
for (const [tab, underlined] of [["🔤 ABC", 0], ["🧐 Tricky", 1]]) {
  test(`${tab}: words only board the train in A to Z order`, async () => {
    await open("lineUp");
    await tap(tab);
    const words = texts(".lu-word");
    const order = [...words].sort((a, b) => abcKey(a).localeCompare(abcKey(b)));
    assert.equal(words.length, 4);
    if (underlined) assert.equal(new Set(words.map((w) => abcKey(w)[0])).size, 1, "Tricky: same first letter");
    for (const b of $$(".lu-word")) assert.equal($("i", b).textContent.toLowerCase(), abcKey(b.textContent)[underlined]);

    const button = (w) => $$(".lu-word").find((b) => b.textContent === w);
    const last = button(order[3]);
    const before = stars();
    await tap(last);
    assert.ok(last.classList.contains("nope"));
    assert.ok(lastSaid().startsWith(aloud(`Not ${order[3]} yet. `)));
    await tap(last);
    assert.doesNotMatch(lastSaid(), /^Not /, "the second miss goes straight to the hint");
    assert.equal($$(".lu-car.full").length, 0);

    for (const [i, w] of order.entries()) {
      await tap(button(w));
      const car = $$(".lu-car")[i];
      assert.ok(car.classList.contains("full"));
      assert.equal(car.textContent, `${i + 1}${w}`);
      if (i === 0) {
        assert.equal(lastSaid(), aloud(w));
        await tap(button(w));
        assert.equal($$(".lu-car.full").length, 1, "a boarded word can't board twice");
      }
    }
    assert.equal(stars(), before + 1);
    assert.ok(lastSaid().includes(aloud(`${order.join(", ")}. That's A B C order!`)));
    await tap("🔊 Hear the line");
    assert.equal(lastSaid(), aloud(order.join(", ")));
    await tap("Next");
    assert.equal($$(".lu-car.full").length, 0);
    await tap("Hear it");
    assert.match(lastSaid(), /A B C order!$/);
  });
}

// ---- Shopping Trip ----
test("Shopping Trip: match the list, check out, scan, and get a thank-you from that store", async () => {
  await open("shopping");
  assert.equal(text(".store-name"), "Publix");
  await tap($$(".strip .chip").find((c) => c.textContent.endsWith(" Costco")));
  assert.match(lastSaid(), /^Let's shop at Costco! We need /);

  const rows = $$(".shop-item");
  assert.equal(rows.length, 3);
  const letterOf = (row) => $("b", row)?.textContent;
  const fits = (row, word) => (letterOf(row) ? firstLetter(word) === letterOf(row) : $(".what", row).textContent === word);
  await tap(rows[0]);
  assert.ok(letterOf(rows[0]) ? lastSaid() === `a snack that starts with ${letterOf(rows[0])}` : WORDS.snacks.includes($(".what", rows[0]).textContent));

  const snacks = $$(".shop-snack");
  const extra = snacks.find((b) => !rows.some((r) => fits(r, b.textContent)));
  await tap(extra);
  assert.ok(extra.classList.contains("nope"));
  assert.equal(lastSaid(), aloud(`We don't need ${extra.textContent}. Check the list!`));
  assert.match(text(".shop-cart"), /Cart is empty/);

  const cart = [];
  for (const row of rows) {
    const b = snacks.find((s) => fits(row, s.textContent));
    await tap(b);
    cart.push(b.textContent);
    assert.ok(row.classList.contains("got"));
    assert.equal($(".box", row).textContent, "✓");
    assert.deepEqual(texts(".shop-cart .item"), cart);
    await tap(b);
    assert.equal($$(".shop-cart .item").length, cart.length, "taken once");
  }
  assert.doesNotMatch(text(".shop-cart"), /empty/);
  assert.match(lastSaid(), /Time to check out!$/);

  const before = stars();
  await tap("🧾 Check out");
  sounds.length = 0;
  for (const [i, b] of $$(".shop-belt .shop-snack").entries()) {
    await tap(b);
    if (i === 0) await tap(b);
    assert.equal($$(".rc-line").length, i + 1);
  }
  assert.deepEqual(texts(".rc-line"), cart.map((w, i) => `${i + 1}. ${w}`));
  assert.ok(sounds.length >= 3, "a beep each");
  assert.equal(text(".receipt .thanks"), "Thank you for shopping at Costco!");
  assert.equal(stars(), before + 1);
  assert.match(lastSaid(), /3 items\. Thank you for shopping at Costco!/);
  await tick(50);
  await tap("🧺 Shop again");
  assert.equal(text(".store-name"), "Costco", "stays at the same store");
  assert.equal($$(".shop-item.got").length, 0);
});
