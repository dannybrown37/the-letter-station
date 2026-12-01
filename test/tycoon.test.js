import { test } from "node:test";
import assert from "node:assert/strict";
import {
  LEVELS, BILLS, makeOrder, moneyChoices, money, moneyWords, loadTycoon, NEW_TYCOON, serve, upgrade, openStore, openCost,
} from "../js/tycoon-logic.js";

const seeded = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const SEEDS = [1, 2, 3, 42, 99, 1234, 777, 31337, 5, 8];

for (const level of [0, 1, 2]) {
  for (const seed of SEEDS) {
    test(`level ${level} seed ${seed}: order adds up and pays with the next bill up`, () => {
      const o = makeOrder(seeded(seed), level);
      assert.equal(o.items.length, LEVELS[level].items);
      assert.equal(new Set(o.items.map((i) => i.name)).size, o.items.length);
      assert.equal(o.total, o.items.reduce((s, i) => s + i.pay, 0));
      for (const i of o.items) {
        assert.ok(Number.isInteger(i.pay) && i.pay > 0);
        assert.equal(i.pay % 5, 0, "no pennies");
        if (!i.sale) assert.equal(i.price % LEVELS[level].step, 0);
      }
      assert.ok(o.bill > o.total);
      assert.ok(BILLS.includes(o.bill));
      assert.ok(BILLS.filter((b) => b < o.bill).every((b) => b <= o.total), "smallest bill that covers it");
      assert.equal(o.change, o.bill - o.total);
    });
  }
}

test("gas station orders are whole dollars", () => {
  for (const seed of SEEDS) for (const i of makeOrder(seeded(seed), 0).items) assert.equal(i.pay % 100, 0);
});

test("only supercenter orders have sales, and a sale is half price", () => {
  const sales = SEEDS.flatMap((s) => [0, 1, 2].flatMap((lv) => makeOrder(seeded(s), lv).items.filter((i) => i.sale).map((i) => [lv, i])));
  assert.ok(sales.length > 0);
  for (const [lv, i] of sales) {
    assert.equal(lv, 2);
    assert.equal(i.pay * 2, i.price);
  }
});

for (const [answer, step] of [[325, 25], [5, 5], [100, 100], [1995, 5], [25, 25]]) {
  test(`moneyChoices ${answer}: 4 unique positive, answer in`, () => {
    for (const seed of SEEDS) {
      const c = moneyChoices(answer, seeded(seed), step);
      assert.equal(c.length, 4);
      assert.equal(new Set(c).size, 4);
      assert.ok(c.includes(answer));
      assert.ok(c.every((v) => v > 0));
    }
  });
}

for (const [cents, text, words] of [
  [325, "$3.25", "3 dollars and 25 cents"],
  [100, "$1.00", "1 dollar"],
  [5, "$0.05", "5 cents"],
  [101, "$1.01", "1 dollar and 1 cent"],
]) {
  test(`money ${cents}`, () => {
    assert.equal(money(cents), text);
    assert.equal(moneyWords(cents), words);
  });
}

for (const [raw, want] of [
  [null, NEW_TYCOON],
  ["junk", NEW_TYCOON],
  [{ name: "  Kid Mart  ", cash: 50, level: 1, states: ["FL", "FL", "ZZ"], served: 3 }, { name: "Kid Mart", cash: 50, level: 1, states: ["FL"], served: 3 }],
  [{ cash: -5, level: 9, served: 1.5, name: 4 }, NEW_TYCOON],
]) {
  test(`loadTycoon ${JSON.stringify(raw)}`, () => assert.deepEqual(loadTycoon(raw), want));
}

test("serve adds the sale to cash", () => {
  assert.deepEqual(serve({ ...NEW_TYCOON, cash: 10 }, { total: 325 }), { ...NEW_TYCOON, cash: 335, served: 1 });
});

for (const [t, want] of [
  [{ ...NEW_TYCOON, cash: 4999 }, null],
  [{ ...NEW_TYCOON, cash: 5000 }, { ...NEW_TYCOON, cash: 0, level: 1 }],
  [{ ...NEW_TYCOON, cash: 99999, level: 2 }, null],
]) {
  test(`upgrade cash=${t.cash} level=${t.level}`, () => assert.deepEqual(upgrade(t), want));
}

test("openCost: first store free, then grows", () => {
  assert.deepEqual([0, 1, 2, 5].map(openCost), [0, 2000, 4000, 10000]);
});

for (const [t, code, want] of [
  [NEW_TYCOON, "FL", { ...NEW_TYCOON, states: ["FL"] }],
  [{ ...NEW_TYCOON, states: ["FL"], cash: 1999 }, "GA", null],
  [{ ...NEW_TYCOON, states: ["FL"], cash: 2000 }, "GA", { ...NEW_TYCOON, states: ["FL", "GA"], cash: 0 }],
  [{ ...NEW_TYCOON, states: ["FL"], cash: 400 }, "FL", null],
  [{ ...NEW_TYCOON, cash: 400 }, "ZZ", null],
]) {
  test(`openStore ${code} with $${t.cash} owning ${t.states}`, () => assert.deepEqual(openStore(t, code), want));
}
