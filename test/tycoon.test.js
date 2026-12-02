import { test } from "node:test";
import assert from "node:assert/strict";
import {
  LEVELS, BILLS, DECIMAL_CHANCE, makeOrder, moneyChoices, money, moneyWords, loadTycoon, NEW_TYCOON, serve, upgrade, openStore, openCost,
  renameStore, chainBonus, renameBranch, storeName,
} from "../js/tycoon-logic.js";

const seeded = (seed) => {
  const rng = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  rng(); rng(); // small seeds make tiny first draws, which would always roll the rare decimal order
  return rng;
};
const SEEDS = [1, 2, 3, 42, 99, 1234, 777, 31337, 5, 8];

for (const level of [0, 1, 2]) {
  for (const seed of SEEDS) {
    test(`level ${level} seed ${seed}: order adds up and pays with the next bill up`, () => {
      const o = makeOrder(seeded(seed), level);
      const [lo, hi] = o.decimal ? [2, 2] : LEVELS[level].items;
      assert.ok(o.items.length >= lo && o.items.length <= hi);
      assert.equal(new Set(o.items.map((i) => i.name)).size, o.items.length);
      assert.equal(o.total, o.items.reduce((s, i) => s + i.pay, 0));
      for (const i of o.items) {
        assert.ok(Number.isInteger(i.pay) && i.pay > 0);
        assert.equal(i.pay % 5, 0, "no pennies");
        assert.equal(i.price % o.step, 0);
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

const MANY = Array.from({ length: 2000 }, (_, i) => (i + 1) * 104729);

for (const level of [1, 2]) {
  const orders = MANY.map((seed) => makeOrder(seeded(seed), level));
  const whole = orders.filter((o) => !o.decimal);
  const decimal = orders.filter((o) => o.decimal);

  test(`level ${level}: most orders are 3-4 whole-dollar items, both sizes show up`, () => {
    assert.ok(whole.length > orders.length * 0.8);
    assert.deepEqual([...new Set(whole.map((o) => o.items.length))].sort(), [3, 4]);
    for (const o of whole) {
      assert.equal(o.step, 100);
      for (const i of o.items) assert.equal(i.pay % 100, 0, `${i.name} ${i.pay}`);
      assert.equal(o.total % 100, 0);
      assert.equal(o.change % 100, 0);
    }
  });

  test(`level ${level}: whole-dollar prices stay kid sized`, () => {
    const { min, max } = LEVELS[level];
    for (const o of whole) for (const i of o.items) assert.ok(i.price >= min && i.price <= max + 100, `${i.price}`);
    assert.ok(Math.max(...whole.map((o) => o.total)) <= 5000);
  });

  test(`level ${level}: about ${DECIMAL_CHANCE * 100}% are two items with cents`, () => {
    const share = decimal.length / orders.length;
    assert.ok(share > DECIMAL_CHANCE / 2 && share < DECIMAL_CHANCE * 2, `share ${share}`);
    for (const o of decimal) {
      assert.equal(o.items.length, 2);
      assert.ok(o.items.every((i) => i.pay % 100 !== 0 && !i.sale), JSON.stringify(o.items));
      assert.equal(o.total, o.items[0].pay + o.items[1].pay);
    }
  });

  test(`level ${level}: no floating point artifacts in any amount`, () => {
    for (const o of orders) {
      const amounts = [o.total, o.bill, o.change, ...o.items.flatMap((i) => [i.price, i.pay])];
      for (const a of amounts) {
        assert.ok(Number.isInteger(a), `${a}`);
        assert.match(money(a), /^\$\d+\.\d{2}$/);
      }
      for (const c of [...moneyChoices(o.total, seeded(o.total), o.step), ...moneyChoices(o.change, seeded(o.change), o.step)]) {
        assert.ok(Number.isInteger(c), `${c}`);
        assert.match(money(c), /^\$\d+\.\d{2}$/);
      }
    }
  });
}

test("gas station never has the rare decimal order", () => {
  assert.ok(MANY.every((seed) => !makeOrder(seeded(seed), 0).decimal));
});

test("decimal order happens when rng rolls under DECIMAL_CHANCE", () => {
  const rolls = [0, ...Array(20).fill(0.5)];
  const o = makeOrder(() => rolls.shift() ?? 0.5, 1);
  assert.equal(o.decimal, true);
  assert.equal(o.items.length, 2);
});

for (const answer of [300, 1200, 100, 4700]) {
  test(`moneyChoices whole dollars ${answer}: wrong choices are whole dollars too`, () => {
    for (const seed of SEEDS) for (const c of moneyChoices(answer, seeded(seed), 100)) assert.equal(c % 100, 0, `${c}`);
  });
}

for (const [raw, want] of [
  ["Kid Mart", "Kid Mart"],
  ["  Snack Shack  ", "Snack Shack"],
  ["A very very long store name here", "A very very long sto"],
  ["", null],
  ["    ", null],
  [null, null],
]) {
  test(`renameStore ${JSON.stringify(raw)}`, () => {
    const t = { ...NEW_TYCOON, name: "Old Name", cash: 700, states: ["FL"] };
    const got = renameStore(t, raw);
    assert.deepEqual(got, want == null ? null : { ...t, name: want });
  });
}

test("renamed store survives a save and load", () => {
  const t = renameStore({ ...NEW_TYCOON, name: "Old", states: ["UT"], cash: 300 }, " New Shop ");
  assert.deepEqual(loadTycoon(JSON.parse(JSON.stringify(t))), t);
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
  [{ name: "  Kid Mart  ", cash: 50, level: 1, states: ["FL", "FL", "ZZ"], served: 3 }, { name: "Kid Mart", cash: 50, level: 1, states: ["FL"], storeNames: {}, served: 3 }],
  [{ cash: -5, level: 9, served: 1.5, name: 4 }, NEW_TYCOON],
]) {
  test(`loadTycoon ${JSON.stringify(raw)}`, () => assert.deepEqual(loadTycoon(raw), want));
}

test("serve adds the sale to cash", () => {
  assert.deepEqual(serve({ ...NEW_TYCOON, cash: 10 }, { total: 325 }), { ...NEW_TYCOON, cash: 335, served: 1 });
});

const stores = (n) => ["FL", "GA", "UT", "TX", "CA", "NY"].slice(0, n);

for (const [level, owned, want] of [
  [0, 0, 0], [0, 1, 0], [0, 2, 100], [0, 5, 400],
  [1, 1, 0], [1, 2, 200], [1, 4, 600],
  [2, 1, 0], [2, 2, 500], [2, 6, 2500],
]) {
  test(`chainBonus level ${level} with ${owned} stores = ${want}`, () => {
    assert.equal(chainBonus({ ...NEW_TYCOON, level, states: stores(owned) }), want);
  });
}

test("every level's bonus is whole dollars", () => {
  for (const lv of LEVELS) assert.ok(lv.bonus > 0 && lv.bonus % 100 === 0);
});

for (const [level, owned, want] of [[0, 1, 1325], [1, 3, 1725], [2, 2, 1825]]) {
  test(`serve adds the chain bonus: level ${level}, ${owned} stores`, () => {
    const t = { ...NEW_TYCOON, cash: 1000, level, states: stores(owned) };
    assert.deepEqual(serve(t, { total: 325 }), { ...t, cash: want, served: 1 });
  });
}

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

for (const [t, code, name, want] of [
  [NEW_TYCOON, "FL", "Sun Shop", { ...NEW_TYCOON, states: ["FL"], storeNames: { FL: "Sun Shop" } }],
  [{ ...NEW_TYCOON, states: ["FL"], cash: 1999 }, "GA", "Peach", null],
  [{ ...NEW_TYCOON, states: ["FL"], cash: 2000 }, "GA", "  Peach  ", { ...NEW_TYCOON, states: ["FL", "GA"], cash: 0, storeNames: { GA: "Peach" } }],
  [{ ...NEW_TYCOON, states: ["FL"], cash: 2000 }, "GA", "A very very long store name here", { ...NEW_TYCOON, states: ["FL", "GA"], cash: 0, storeNames: { GA: "A very very long sto" } }],
  [{ ...NEW_TYCOON, states: ["FL"], cash: 2000 }, "GA", "   ", null],
  [{ ...NEW_TYCOON, states: ["FL"], cash: 2000 }, "GA", null, null],
  [{ ...NEW_TYCOON, states: ["FL"], cash: 400 }, "FL", "Again", null],
  [{ ...NEW_TYCOON, cash: 400 }, "ZZ", "Nope", null],
]) {
  test(`openStore ${code} ${JSON.stringify(name)} with $${t.cash} owning ${t.states}`, () => assert.deepEqual(openStore(t, code, name), want));
}

for (const [t, code, raw, want] of [
  [{ ...NEW_TYCOON, states: ["FL"] }, "FL", " Sunny ", { ...NEW_TYCOON, states: ["FL"], storeNames: { FL: "Sunny" } }],
  [{ ...NEW_TYCOON, states: ["FL"], storeNames: { FL: "Old" } }, "FL", "New", { ...NEW_TYCOON, states: ["FL"], storeNames: { FL: "New" } }],
  [{ ...NEW_TYCOON, states: ["FL"] }, "FL", "", null],
  [{ ...NEW_TYCOON, states: ["FL"] }, "GA", "Peach", null],
]) {
  test(`renameBranch ${code} ${JSON.stringify(raw)}`, () => assert.deepEqual(renameBranch(t, code, raw), want));
}

for (const [t, code, want] of [
  [{ ...NEW_TYCOON, name: "Diner", states: ["TX"] }, "TX", "Diner Texas"],
  [{ ...NEW_TYCOON, states: ["TX"] }, "TX", "My Store Texas"],
  [{ ...NEW_TYCOON, name: "Diner", states: ["TX"], storeNames: { TX: "Big Tex" } }, "TX", "Big Tex"],
]) {
  test(`storeName ${code} -> ${want}`, () => assert.equal(storeName(t, code), want));
}

test("old save without storeNames loads with empty storeNames and fallback names", () => {
  const t = loadTycoon({ name: "Diner", cash: 5, level: 0, states: ["TX"], served: 1 });
  assert.deepEqual(t.storeNames, {});
  assert.equal(storeName(t, "TX"), "Diner Texas");
});

test("loadTycoon keeps only clean names for owned states", () => {
  const t = loadTycoon({ states: ["TX", "FL"], storeNames: { TX: "  Big Tex  ", FL: "", GA: "Peach", ZZ: "x" } });
  assert.deepEqual(t.storeNames, { TX: "Big Tex" });
  assert.deepEqual(loadTycoon({ states: ["TX"], storeNames: { TX: 5 } }).storeNames, {});
  assert.deepEqual(loadTycoon({ states: ["TX"], storeNames: ["x"] }).storeNames, {});
  assert.deepEqual(loadTycoon({ states: ["TX"], storeNames: { TX: "x".repeat(40) } }).storeNames, { TX: "x".repeat(20) });
});
