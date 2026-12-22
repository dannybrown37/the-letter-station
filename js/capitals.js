/** @import { Kit } from "../types/kit.js" */
/** @import { CapitalType } from "../types/game.js" */
import { STATES } from "./data.js";
import { CAPITALS, makeCapitalQuestion, capitalLine, capitalWrongLine } from "./capitals-logic.js";

const CSS = `
.cap-head { display: flex; align-items: center; gap: 10px; text-align: left; }
.cap-head .prompt { flex: 1; margin: 0; }
.cap-fact { min-height: 56px; display: grid; place-items: center; text-align: center; font-size: 1.25rem; font-weight: 900; }
.cap-fact b { color: var(--yellow); }
`;

/** @type {[mode: CapitalType | "learn", label: string][]} */
const TABS = [["capital", "🏛️ Capital?"], ["state", "📍 State?"], ["learn", "🗺️ Learn"]];
const TITLE = "State Capitals 🏛️";
/** @type {CapitalType | "learn"} */
let mode = "capital";
/** @type {Kit} */
let ui;

function addStyle() {
  if (document.getElementById("capitals-css")) return;
  document.head.append(Object.assign(document.createElement("style"), { id: "capitals-css", textContent: CSS }));
}

/** @param {Kit} kit */
export function capitals(kit) {
  ui = kit;
  addStyle();
  show();
}

const show = () => (mode === "learn" ? learn() : quiz());

function tabs() {
  const { h } = ui;
  return h("div", { class: "tabs" }, TABS.map(([k, lbl]) =>
    h("button", { class: mode === k ? "on" : "", onclick: () => { mode = k; show(); } }, lbl)));
}

function quiz() {
  const { h, screen, say, speak, stateMap, choiceButtons, streakLine, nextButton } = ui;
  const q = makeCapitalQuestion(Math.random, /** @type {CapitalType} */ (mode));
  const mapBox = h("div");
  const result = h("div");
  /** @param {boolean} shown */
  const drawMap = (shown) => mapBox.replaceChildren(stateMap((c) => (shown && c === q.code ? "var(--green)" : null), { ring: shown ? q.code : null }));
  drawMap(q.type === "capital");

  screen(TITLE,
    tabs(),
    h("div", { class: "card compact" },
      h("div", { class: "cap-head" },
        h("div", { class: "prompt" }, q.prompt),
        h("button", { class: "say round", "aria-label": "Hear it", onclick: () => speak(q.prompt) }, "🔊")),
      streakLine(),
      mapBox),
    choiceButtons(q.choices, {
      cols: 2,
      label: (c) => (q.type === "state" ? STATES[c] : c),
      isRight: (c) => c === q.answer,
      rightLine: () => capitalLine(q.code),
      wrongLine: (c) => capitalWrongLine(q, c),
      onRight: () => {
        drawMap(true);
        result.replaceChildren(nextButton(quiz));
        requestAnimationFrame(() => result.scrollIntoView({ behavior: "smooth", block: "end" }));
      },
    }),
    result);
  say(q.prompt);
}

function learn() {
  const { h, screen, speak, stateMap } = ui;
  /** @type {Set<string>} */
  const seen = new Set();
  const mapBox = h("div");
  const fact = h("div", { class: "cap-fact" }, "Tap a state to hear its capital.");
  /** @param {string | null} ring */
  const drawMap = (ring) => mapBox.replaceChildren(stateMap((c) => (seen.has(c) ? "var(--green)" : null), { ring, onTap: tap }));
  /** @param {string} code */
  function tap(code) {
    seen.add(code);
    drawMap(code);
    fact.replaceChildren(STATES[code], " → ", h("b", {}, CAPITALS[code]));
    speak(capitalLine(code));
  }
  drawMap(null);
  screen(TITLE, tabs(), h("div", { class: "card compact" }, fact, mapBox));
}
