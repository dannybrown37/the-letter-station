/** @import { Level, Order, OrderItem, Rng, Saved, Tycoon } from "../types/game.js" */
import { STATES, WORDS } from "./data.js";
import { shuffle } from "./logic.js";

// Prices are play money for his own store, not real prices. All amounts are integer cents.
// He adds 3-4 whole numbers; cents only show up in the rare DECIMAL_CHANCE order.
/** @type {Level[]} */
export const LEVELS = [
  { kind: "gas", label: "Gas Station", emoji: "⛽", items: [2, 2], min: 100, max: 500, upgrade: 5000, bonus: 100,
    extras: ["Ice", "Water", "Gum", "Sunglasses", "Road Map", "Phone Charger"] },
  { kind: "grocery", label: "Grocery Store", emoji: "🛒", items: [3, 4], min: 100, max: 900, upgrade: 20000, bonus: 200, decimal: true,
    extras: ["Milk", "Bread", "Eggs", "Apples", "Cheese", "Cereal", "Orange Juice"] },
  { kind: "superstore", label: "Supercenter", emoji: "🏬", items: [3, 4], min: 100, max: 1200, upgrade: null, bonus: 500, sale: 0.4, decimal: true,
    extras: ["Headphones", "Socks", "Board Game", "Toy Car", "Backpack", "Flashlight", "Notebook"] },
];

export const DECIMAL_CHANCE = 0.1;
export const BILLS = [500, 1000, 2000, 5000, 10000];
/** @param {number} owned */
export const openCost = (owned) => (owned === 0 ? 0 : 2000 * owned);

/** @param {Rng} rng @param {number} lo @param {number} hi */
const between = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
/** @param {Level} lv @param {Rng} rng */
const dollars = (lv, rng) => 100 * between(rng, lv.min / 100, lv.max / 100);
/** @param {Rng} rng */
const dollarsAndQuarters = (rng) => 100 * between(rng, 1, 5) + 25 * between(rng, 1, 3);

/** @type {(rng?: Rng, level?: number) => Order} */
export function makeOrder(rng = Math.random, level = 0) {
  const lv = LEVELS[level];
  const decimal = Boolean(lv.decimal) && rng() < DECIMAL_CHANCE;
  const count = decimal ? 2 : between(rng, ...lv.items);
  const names = shuffle([...new Set([...WORDS.snacks, ...lv.extras])], rng).slice(0, count);
  /** @type {OrderItem[]} */
  const items = /** @type {OrderItem[]} */ (names.map((name) => ({ name, price: decimal ? dollarsAndQuarters(rng) : dollars(lv, rng) })));
  if (!decimal && lv.sale && rng() < lv.sale) {
    const it = items[Math.floor(rng() * items.length)];
    it.price += it.price % 200;
    it.sale = true;
  }
  for (const it of items) it.pay = it.sale ? it.price / 2 : it.price;
  const total = items.reduce((s, it) => s + it.pay, 0);
  const bill = /** @type {number} */ (BILLS.find((b) => b > total));
  return { items, total, bill, change: bill - total, step: decimal ? 25 : 100, decimal };
}

/** @param {number} answer */
export function moneyChoices(answer, rng = Math.random, step = 25) {
  const nudges = [100, -100, step, -step, 2 * step, 200, -200, 300, 10, -10, 1000];
  const wrong = [...new Set(nudges.filter((n) => n % step === 0).map((n) => answer + n))].filter((v) => v > 0 && v !== answer);
  return shuffle([answer, ...shuffle(wrong, rng).slice(0, 3)], rng);
}

/** @param {number} cents */
export const money = (cents) => `$${(cents / 100).toFixed(2)}`;

/** @param {number} cents */
export function moneyWords(cents) {
  const d = Math.floor(cents / 100);
  const c = cents % 100;
  /** @param {number} n @param {string} one */
  const part = (n, one) => `${n} ${one}${n === 1 ? "" : "s"}`;
  if (!c) return part(d, "dollar");
  if (!d) return part(c, "cent");
  return `${part(d, "dollar")} and ${part(c, "cent")}`;
}

/** @type {Tycoon} */
export const NEW_TYCOON = { name: "", cash: 0, level: 0, states: [], storeNames: {}, served: 0 };
/** @param {unknown} raw */
const cleanName = (raw) => (typeof raw === "string" ? raw.trim().slice(0, 20) : "");
/** @param {Saved} n */
const count = (n) => (Number.isInteger(n) && n >= 0 ? n : 0);

/** @type {(raw: Saved) => Tycoon} */
export function loadTycoon(raw) {
  const t = raw && typeof raw === "object" ? raw : {};
  const states = Array.isArray(t.states) ? [...new Set(t.states.filter((/** @type {string} */ c) => c in STATES))] : [];
  const names = t.storeNames && typeof t.storeNames === "object" && !Array.isArray(t.storeNames) ? t.storeNames : {};
  /** @type {Tycoon["storeNames"]} */
  const storeNames = {};
  for (const c of states) if (cleanName(names[c])) storeNames[c] = cleanName(names[c]);
  return {
    name: cleanName(t.name),
    cash: count(t.cash),
    level: Number.isInteger(t.level) && t.level >= 0 && t.level < LEVELS.length ? t.level : 0,
    states,
    storeNames,
    served: count(t.served),
  };
}

/** @type {(t: Tycoon, raw: string) => Tycoon | null} */
export function renameStore(t, raw) {
  const name = cleanName(raw);
  return name ? { ...t, name } : null;
}

/** @param {Tycoon} t @param {string} code */
export const storeName = (t, code) => t.storeNames[code] || `${t.name || "My Store"} ${STATES[code]}`;

/** @type {(t: Tycoon, code: string, raw: string) => Tycoon | null} */
export function renameBranch(t, code, raw) {
  const name = cleanName(raw);
  if (!name || !t.states.includes(code)) return null;
  return { ...t, storeNames: { ...t.storeNames, [code]: name } };
}

/** @param {Tycoon} t */
export const chainBonus = (t) => Math.max(0, t.states.length - 1) * LEVELS[t.level].bonus;

/** @type {(t: Tycoon, order: Order) => Tycoon} */
export const serve = (t, order) => ({ ...t, cash: t.cash + order.total + chainBonus(t), served: t.served + 1 });

/** @type {(t: Tycoon) => Tycoon | null} */
export function upgrade(t) {
  const cost = LEVELS[t.level].upgrade;
  if (cost == null || t.cash < cost) return null;
  return { ...t, cash: t.cash - cost, level: t.level + 1 };
}

/** @type {(t: Tycoon, code: string, rawName: string) => Tycoon | null} */
export function openStore(t, code, rawName) {
  const cost = openCost(t.states.length);
  const name = cleanName(rawName);
  if (!name || !(code in STATES) || t.states.includes(code) || t.cash < cost) return null;
  return { ...t, cash: t.cash - cost, states: [...t.states, code], storeNames: { ...t.storeNames, [code]: name } };
}
