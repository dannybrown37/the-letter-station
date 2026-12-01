import { STATES, WORDS } from "./data.js";
import { shuffle } from "./logic.js";

// Prices are play money for his own store, not real prices.
export const LEVELS = [
  { kind: "gas", label: "Gas Station", emoji: "⛽", items: 2, step: 100, min: 100, max: 500, upgrade: 5000,
    extras: ["Ice", "Water", "Gum", "Sunglasses", "Road Map", "Phone Charger"] },
  { kind: "grocery", label: "Grocery Store", emoji: "🛒", items: 3, step: 25, min: 75, max: 600, upgrade: 20000,
    extras: ["Milk", "Bread", "Eggs", "Apples", "Cheese", "Cereal", "Orange Juice"] },
  { kind: "superstore", label: "Supercenter", emoji: "🏬", items: 4, step: 5, min: 95, max: 1500, upgrade: null, sale: 0.4,
    extras: ["Headphones", "Socks", "Board Game", "Toy Car", "Backpack", "Flashlight", "Notebook"] },
];

export const BILLS = [500, 1000, 2000, 5000, 10000];
export const openCost = (owned) => (owned === 0 ? 0 : 2000 * owned);

const price = (lv, rng) => lv.min + lv.step * Math.floor(rng() * ((lv.max - lv.min) / lv.step + 1));

export function makeOrder(rng = Math.random, level = 0) {
  const lv = LEVELS[level];
  const names = shuffle([...new Set([...WORDS.snacks, ...lv.extras])], rng).slice(0, lv.items);
  const items = names.map((name) => ({ name, price: price(lv, rng) }));
  if (lv.sale && rng() < lv.sale) {
    const it = items[Math.floor(rng() * items.length)];
    it.price = Math.max(20, Math.round(it.price / 10) * 10);
    it.sale = true;
  }
  for (const it of items) it.pay = it.sale ? it.price / 2 : it.price;
  const total = items.reduce((s, it) => s + it.pay, 0);
  const bill = BILLS.find((b) => b > total);
  return { items, total, bill, change: bill - total };
}

export function moneyChoices(answer, rng = Math.random, step = 25) {
  const nudges = [100, -100, step, -step, 2 * step, 200, 10, -10, 1000];
  const wrong = [...new Set(nudges.map((n) => answer + n))].filter((v) => v > 0 && v !== answer);
  return shuffle([answer, ...shuffle(wrong, rng).slice(0, 3)], rng);
}

export const money = (cents) => `$${(cents / 100).toFixed(2)}`;

export function moneyWords(cents) {
  const d = Math.floor(cents / 100);
  const c = cents % 100;
  const part = (n, one) => `${n} ${one}${n === 1 ? "" : "s"}`;
  if (!c) return part(d, "dollar");
  if (!d) return part(c, "cent");
  return `${part(d, "dollar")} and ${part(c, "cent")}`;
}

export const NEW_TYCOON = { name: "", cash: 0, level: 0, states: [], served: 0 };
const count = (n) => (Number.isInteger(n) && n >= 0 ? n : 0);

export function loadTycoon(raw) {
  const t = raw && typeof raw === "object" ? raw : {};
  return {
    name: typeof t.name === "string" ? t.name.trim().slice(0, 20) : "",
    cash: count(t.cash),
    level: Number.isInteger(t.level) && t.level >= 0 && t.level < LEVELS.length ? t.level : 0,
    states: Array.isArray(t.states) ? [...new Set(t.states.filter((c) => c in STATES))] : [],
    served: count(t.served),
  };
}

export const serve = (t, order) => ({ ...t, cash: t.cash + order.total, served: t.served + 1 });

export function upgrade(t) {
  const cost = LEVELS[t.level].upgrade;
  if (cost == null || t.cash < cost) return null;
  return { ...t, cash: t.cash - cost, level: t.level + 1 };
}

export function openStore(t, code) {
  const cost = openCost(t.states.length);
  if (!(code in STATES) || t.states.includes(code) || t.cash < cost) return null;
  return { ...t, cash: t.cash - cost, states: [...t.states, code] };
}
