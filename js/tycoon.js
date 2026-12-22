/** @import { Kit } from "../types/kit.js" */
/** @import { Tycoon } from "../types/game.js" */
import { STATES } from "./data.js";
import { pick, present } from "./logic.js";
import {
  LEVELS, makeOrder, moneyChoices, money, moneyWords, loadTycoon, serve, upgrade, openStore, openCost, renameStore, renameBranch, storeName, chainBonus,
} from "./tycoon-logic.js";

const CSS = `
.ty-head { display: flex; align-items: center; gap: 10px; text-align: left; }
.ty-head .giant { font-size: 2.4rem; margin: 0; }
.ty-head .store-name { font-size: 1.3rem; font-weight: 900; }
.ty-head > div:nth-child(2) { min-width: 0; flex: 1; }
.ty-rename { min-height: 48px; padding: 4px 10px; margin-left: -10px; border-radius: 12px; background: none; text-align: left; }
.ty-rename .pen { font-size: 1rem; margin-left: 6px; opacity: .8; }
.ty-head:has(.ty-edit) .ty-cash { display: none; }
.ty-edit { display: grid; grid-template-columns: 1fr auto; gap: 8px; }
.ty-edit .ty-name { min-width: 0; }
.ty-edit button { min-height: 52px; padding: 0 14px; border-radius: 12px; background: var(--green); color: #fff; font-weight: 900; }
.ty-step-name { display: grid; gap: 10px; }
.ty-step-name .ty-btns { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.ty-step-name .ty-btns button { height: 52px; margin: 0; border-radius: 12px; font-weight: 900; }
.ty-step-name .ty-ok { background: var(--green); color: #fff; }
.ty-here { display: flex; align-items: center; justify-content: center; gap: 8px; font-weight: 900; font-size: 1.1rem; min-height: 28px; }
.ty-here button { min-height: 48px; min-width: 48px; border-radius: 12px; }
.ty-bonus { text-align: center; font-size: 1.2rem; font-weight: 900; color: var(--yellow); margin-top: 8px; }
.ty-cash { margin-left: auto; text-align: right; font-size: 1.4rem; font-weight: 900; color: var(--green); }
.ty-cash small { display: block; font-size: .8rem; color: var(--muted); font-weight: 700; }
.ty-cash.bump { animation: pop-in .4s cubic-bezier(.3, 1.6, .5, 1); }
.ty-order { display: grid; gap: 4px; margin: 8px 0; font-family: ui-monospace, "SF Mono", Menlo, monospace; font-size: 1.05rem; text-align: left; }
.ty-order div { display: flex; justify-content: space-between; gap: 8px; padding: 6px 10px; border-radius: 10px; background: var(--panel); }
.ty-order s { color: var(--muted); }
.ty-order .tag { color: var(--yellow); font-weight: 900; }
.ty-order .bill { background: none; border-top: 2px dashed var(--line); border-radius: 0; font-weight: 900; }
.ty-step { font-size: 1.2rem; font-weight: 900; margin: 6px 0; }
.ty-row { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 10px; }
.ty-name { width: 100%; min-height: 52px; font-size: 16px; padding: 10px 14px; border-radius: 12px; border: 2px solid var(--line);
  background: var(--panel); color: var(--ink); }
.ty-up { width: 100%; min-height: 56px; margin: 8px 0; border-radius: 14px; background: var(--panel); color: var(--ink); font-size: 1.1rem; font-weight: 900; }
.ty-up.ready { background: var(--green); color: #fff; }
.ty-note { min-height: 28px; text-align: center; font-weight: 800; }
`;

const TITLE = "Store Tycoon 🏪";
const KEY = "tycoon";
const SHOPPERS = ["🧑", "👩", "👨", "🧓", "👵", "👴", "🧑‍🦱", "👩‍🦰", "🧔", "👱"];
/** @type {Kit} */
let ui;
/** @type {Tycoon} */
let t;

function addStyle() {
  if (document.getElementById("tycoon-css")) return;
  document.head.append(Object.assign(document.createElement("style"), { id: "tycoon-css", textContent: CSS }));
}

/** @param {Tycoon} next */
const save = (next) => { t = next; ui.store.set(KEY, t); };
/** @param {Tycoon} base @param {string} code */
const suggest = (base, code) => { const n = storeName(base, code); return n.length <= 20 ? n : STATES[code]; };
const shopName = () => t.name || "My Store";

/** @param {Kit} kit */
export function tycoon(kit) {
  ui = kit;
  addStyle();
  t = loadTycoon(kit.store.get(KEY, null));
  if (t.states.length) counter(); else setup();
}

function header() {
  const { h } = ui;
  const lv = LEVELS[t.level];
  return h("div", { class: "ty-head" },
    h("span", { class: "giant" }, lv.emoji),
    h("div", {},
      nameButton(),
      h("div", { class: "sub" }, `${lv.label} · ${t.states.length} ${t.states.length === 1 ? "store" : "stores"}`)),
    h("div", { class: "ty-cash" }, money(t.cash), h("small", {}, `${t.served} served`)));
}

function nameButton() {
  const { h } = ui;
  /** @type {HTMLButtonElement} */
  const btn = h("button", { class: "ty-rename store-name", "aria-label": `Rename ${shopName()}`, onclick: () => btn.replaceWith(nameEditor()) },
    shopName(), h("span", { class: "pen" }, "✏️"));
  return btn;
}

function nameEditor() {
  const { h, say, speak } = ui;
  const input = h("input", { class: "ty-name answer", type: "text", maxlength: "20", placeholder: "My Store", autocomplete: "off",
    autocapitalize: "words", spellcheck: "false", "aria-label": "New store name",
    onkeydown: (e) => { if (e.key === "Enter") done(); } });
  input.value = t.name;
  const row = h("div", { class: "ty-edit" }, input, h("button", { onclick: () => done() }, "✅ Save"));
  function done() {
    const next = renameStore(t, input.value);
    if (!next) { speak("Your store needs a name! Type one in."); input.focus(); return; }
    save(next);
    row.replaceWith(nameButton());
    say(`Your store is now called ${t.name}!`);
  }
  requestAnimationFrame(() => { input.focus(); input.select(); });
  return row;
}

/** @param {{ title: string, start: string, okLabel: string, onOk: (raw: string) => void, onCancel: () => void }} step */
function nameStep({ title, start, okLabel, onOk, onCancel }) {
  const { h, speak } = ui;
  const input = h("input", { class: "ty-name answer", type: "text", maxlength: "20", autocomplete: "off",
    autocapitalize: "words", spellcheck: "false", "aria-label": "Store name",
    onkeydown: (e) => { if (e.key === "Enter") ok(); } });
  input.value = start.slice(0, 20);
  function ok() {
    const raw = input.value;
    if (!raw.trim()) { speak("Your store needs a name! Type one in."); input.focus(); return; }
    onOk(raw);
  }
  requestAnimationFrame(() => { input.focus(); input.select(); });
  return h("div", { class: "ty-step-name" },
    h("div", { class: "prompt" }, title),
    input,
    h("div", { class: "ty-btns" },
      h("button", { class: "say", onclick: onCancel }, "↩️ Back"),
      h("button", { class: "ty-ok", onclick: ok }, okLabel)));
}

function setup() {
  const { h, screen, say, stateMap } = ui;
  const input = h("input", { class: "ty-name answer", type: "text", maxlength: "20", placeholder: "My Store", autocomplete: "off", autocapitalize: "words", spellcheck: "false" });
  input.value = t.name;
  const mapBox = h("div");
  /** @param {string} code */
  const pickState = (code) => {
    const shop = input.value.trim().slice(0, 20);
    const base = { ...t, name: shop };
    mapBox.replaceChildren(nameStep({
      title: `Name your store in ${STATES[code]}!`,
      start: suggest(base, code),
      okLabel: "✅ Open",
      onCancel: drawMap,
      onOk: (raw) => {
        save(/** @type {Tycoon} */ (openStore(base, code, raw)));
        say(`${storeName(t, code)} is open in ${STATES[code]}! Here comes your first customer.`);
        counter(false);
      },
    }));
    say(`What will you call your store in ${STATES[code]}?`);
  };
  const drawMap = () => mapBox.replaceChildren(stateMap(() => null, { onTap: pickState }));
  drawMap();
  screen(TITLE,
    h("div", { class: "card compact" },
      h("div", { class: "prompt" }, "Start your own store!"),
      h("div", { class: "sub" }, "1. Name your company"),
      input,
      h("div", { class: "sub", style: { marginTop: "10px" } }, "2. Tap a state to open your first store"),
      mapBox));
  say("Start your own store! Give it a name, then tap a state to open it.");
}

function counter(talk = true) {
  const { h, screen, say, speak, choiceButtons, streakLine } = ui;
  const order = makeOrder(Math.random, t.level);
  const bonusLine = () => {
    const bonus = chainBonus(t);
    return bonus ? `+${moneyWords(bonus)} from your other stores!` : "";
  };
  const shopper = pick(SHOPPERS);
  const step = h("div");
  const result = h("div");
  const lines = order.items.map((it) => h("div", {},
    h("span", {}, it.name, it.sale ? h("span", { class: "tag" }, " ½ off") : null),
    it.sale ? h("span", {}, h("s", {}, money(it.price)), " ", money(it.pay)) : h("span", {}, money(it.pay))));
  const receipt = h("div", { class: "ty-order" }, lines);
  const orderLine = `${order.items.map((it) => `${it.name}, ${moneyWords(it.pay)}`).join(". ")}.`;
  /** @param {string} text @param {string} [sayText] */
  const asks = (text, sayText) => [h("div", { class: "ty-step" }, text), h("button", { class: "say", onclick: () => speak(sayText ?? text) }, "🔊 Hear it")];

  const scrollEnd = () => requestAnimationFrame(() => result.scrollIntoView({ behavior: "smooth", block: "end" }));

  function askTotal() {
    step.replaceChildren(...asks("🧮 What's the total?", `${orderLine} What's the total?`),
      choiceButtons(moneyChoices(order.total, Math.random, order.step), {
        cols: 2, label: money,
        isRight: (c) => c === order.total,
        rightLine: () => `${moneyWords(order.total)}.`,
        wrongLine: (c) => `Not ${moneyWords(c)}. Add them up again!`,
        onRight: askChange,
      }));
  }

  function askChange() {
    receipt.append(h("div", { class: "bill" }, h("span", {}, "Total"), h("span", {}, money(order.total))),
      h("div", { class: "bill" }, h("span", {}, `${shopper} pays with`), h("span", {}, `💵 ${money(order.bill)}`)));
    const q = `They pay with a ${order.bill / 100} dollar bill. How much change?`;
    setTimeout(() => {
      step.replaceChildren(...asks(`🪙 They pay ${money(order.bill)}. Change?`, q),
        choiceButtons(moneyChoices(order.change, Math.random, order.step), {
          cols: 2, label: money,
          isRight: (c) => c === order.change,
          rightLine: () => `${moneyWords(order.change)} change. ${shopName()} made ${moneyWords(order.total)}! ${bonusLine()}`.trim(),
          wrongLine: (c) => `Not ${moneyWords(c)}. ${money(order.bill)} take away ${money(order.total)}.`,
          onRight: done,
        }));
      scrollEnd();
    }, 1600);
  }

  function done() {
    const bonus = chainBonus(t);
    save(serve(t, order));
    head.replaceWith(head = header());
    /** @type {Element} */ (head.querySelector(".ty-cash")).classList.add("bump");
    const next = LEVELS[t.level].upgrade;
    result.replaceChildren(...present([
      bonus ? h("div", { class: "ty-bonus" }, `🏪 +$${bonus / 100} from your other stores!`) : null,
      h("div", { class: "ty-row" },
        h("button", { class: "next", onclick: () => counter() }, `${pick(SHOPPERS)} Next`),
        h("button", { class: next != null && t.cash >= next ? "next" : "say", onclick: manage }, "🏗️ Grow")),
    ]));
    scrollEnd();
  }

  let head = header();
  screen(TITLE,
    h("div", { class: "card compact" }, head),
    h("div", { class: "card compact" },
      h("div", { class: "prompt" }, `${shopper} A customer is buying:`),
      receipt,
      streakLine(),
      step),
    result);
  askTotal();
  if (talk) say(`A customer is buying ${orderLine} What's the total?`);
}

function manage() {
  const { h, screen, say, speak, stateMap, celebrate, confetti } = ui;
  const lv = LEVELS[t.level];
  const note = h("div", { class: "ty-note" }, `New store: ${money(openCost(t.states.length))}. Tap a state!`);
  const perStore = h("div", { class: "ty-bonus" }, `🏪 Each new store earns $${lv.bonus / 100} more per customer!`);
  const mapBox = h("div");
  const drawMap = () => mapBox.replaceChildren(stateMap((c) => (t.states.includes(c) ? "var(--green)" : null), { onTap: tap }));

  /** @param {string} code */
  function showHere(code) {
    const line = `${storeName(t, code)} is in ${STATES[code]}!`;
    note.replaceChildren(h("div", { class: "ty-here" }, line,
      h("button", { class: "say", "aria-label": `Rename ${storeName(t, code)}`, onclick: () => rename(code) }, "✏️")));
    speak(line);
  }

  /** @param {string} code */
  function rename(code) {
    mapBox.replaceChildren(nameStep({
      title: `Rename your ${STATES[code]} store`,
      start: storeName(t, code),
      okLabel: "✅ Save",
      onCancel: drawMap,
      onOk: (raw) => {
        save(/** @type {Tycoon} */ (renameBranch(t, code, raw)));
        drawMap();
        showHere(code);
      },
    }));
  }

  /** @param {string} code */
  function tap(code) {
    if (t.states.includes(code)) { showHere(code); return; }
    const cost = openCost(t.states.length);
    if (t.cash < cost) {
      speak(`A store in ${STATES[code]} costs ${moneyWords(cost)}. You need ${moneyWords(cost - t.cash)} more.`);
      note.textContent = `Need ${money(cost - t.cash)} more for ${STATES[code]}.`;
      return;
    }
    note.textContent = "";
    mapBox.replaceChildren(nameStep({
      title: `Name your new store in ${STATES[code]}!`,
      start: suggest(t, code),
      okLabel: "✅ Open",
      onCancel: drawMap,
      onOk: (raw) => {
        const next = openStore(t, code, raw);
        if (!next) return;
        save(next);
        const bonus = chainBonus(t);
        celebrate(`${storeName(t, code)} is open in ${STATES[code]}! That's ${t.states.length} stores.${bonus ? ` Every customer now brings ${moneyWords(bonus)} extra!` : ""}`);
        manage();
      },
    }));
    speak(`What will you call your store in ${STATES[code]}?`);
  }

  const nextLv = LEVELS[t.level + 1];
  const up = nextLv
    ? h("button", {
      class: t.cash >= /** @type {number} */ (lv.upgrade) ? "ty-up ready" : "ty-up",
      onclick: () => {
        const next = upgrade(t);
        if (!next) { speak(`You need ${moneyWords(/** @type {number} */ (lv.upgrade) - t.cash)} more to become a ${nextLv.label}.`); return; }
        save(next);
        confetti(40);
        say(`${shopName()} is now a ${nextLv.label}! Bigger orders, bigger sales.`);
        manage();
      },
    }, `${nextLv.emoji} Become a ${nextLv.label}: ${money(/** @type {number} */ (lv.upgrade))}`)
    : h("div", { class: "ty-note" }, "🏆 Top level: Supercenter!");

  drawMap();
  screen(TITLE,
    h("div", { class: "card compact" }, header(), up),
    h("div", { class: "card compact" }, note, perStore, mapBox),
    h("button", { class: "next", onclick: () => counter() }, "🛎️ Back to the counter"));
}
