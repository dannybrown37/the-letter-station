/** @import { CapitalQuestion, CapitalType, Rng } from "../types/game.js" */
import { STATES } from "./data.js";
import { neighbors, pick, shuffle } from "./logic.js";

/** @type {Record<string, string>} */
export const CAPITALS = {
  AL: "Montgomery", AK: "Juneau", AZ: "Phoenix", AR: "Little Rock", CA: "Sacramento",
  CO: "Denver", CT: "Hartford", DE: "Dover", FL: "Tallahassee", GA: "Atlanta",
  HI: "Honolulu", ID: "Boise", IL: "Springfield", IN: "Indianapolis", IA: "Des Moines",
  KS: "Topeka", KY: "Frankfort", LA: "Baton Rouge", ME: "Augusta", MD: "Annapolis",
  MA: "Boston", MI: "Lansing", MN: "Saint Paul", MS: "Jackson", MO: "Jefferson City",
  MT: "Helena", NE: "Lincoln", NV: "Carson City", NH: "Concord", NJ: "Trenton",
  NM: "Santa Fe", NY: "Albany", NC: "Raleigh", ND: "Bismarck", OH: "Columbus",
  OK: "Oklahoma City", OR: "Salem", PA: "Harrisburg", RI: "Providence", SC: "Columbia",
  SD: "Pierre", TN: "Nashville", TX: "Austin", UT: "Salt Lake City", VT: "Montpelier",
  VA: "Richmond", WA: "Olympia", WV: "Charleston", WI: "Madison", WY: "Cheyenne",
};

// Well-known cities people guess instead of the capital. The classic trap, so it's always a choice.
/** @type {Record<string, string | undefined>} */
export const FAMOUS_CITY = {
  AK: "Anchorage", CA: "Los Angeles", CT: "Bridgeport", DE: "Wilmington", FL: "Miami",
  IL: "Chicago", KS: "Wichita", KY: "Louisville", LA: "New Orleans", ME: "Portland",
  MD: "Baltimore", MI: "Detroit", MN: "Minneapolis", MO: "Kansas City", MT: "Billings",
  NE: "Omaha", NV: "Las Vegas", NH: "Manchester", NJ: "Newark", NM: "Albuquerque",
  NY: "New York City", NC: "Charlotte", ND: "Fargo", OH: "Cleveland", OR: "Portland",
  PA: "Philadelphia", SC: "Charleston", SD: "Sioux Falls", TN: "Memphis", TX: "Houston",
  VT: "Burlington", WA: "Seattle", WI: "Milwaukee",
};

/** @type {CapitalType[]} */
export const CAPITAL_TYPES = ["capital", "state"];
const CODES = Object.keys(STATES);
const CHOICES = 4;

/** @param {string} code */
export const capitalLine = (code) => `The capital of ${STATES[code]} is ${CAPITALS[code]}.`;

/** @param {string[]} first @param {string[]} pool @param {Rng} rng */
function fill(first, pool, rng) {
  const out = [...new Set(first)];
  for (const x of shuffle(pool, rng)) {
    if (out.length === CHOICES) break;
    if (!out.includes(x)) out.push(x);
  }
  return shuffle(out, rng);
}

/** @type {(rng?: Rng, type?: CapitalType, code?: string) => CapitalQuestion} */
export function makeCapitalQuestion(rng = Math.random, type = pick(CAPITAL_TYPES, rng), code = pick(CODES, rng)) {
  if (type === "capital") {
    const answer = CAPITALS[code];
    const others = CODES.filter((c) => c !== code).map((c) => CAPITALS[c]);
    const trap = FAMOUS_CITY[code];
    return {
      type, code, answer,
      prompt: `What is the capital of ${STATES[code]}?`,
      choices: fill([answer, ...(trap && trap !== answer ? [trap] : [])], others, rng),
    };
  }
  const near = shuffle(neighbors(code), rng).slice(0, 2);
  return {
    type, code, answer: code,
    prompt: `${CAPITALS[code]} is the capital of which state?`,
    choices: fill([code, ...near], CODES.filter((c) => c !== code), rng),
  };
}

/** @param {CapitalQuestion} q @param {string} choice */
export function capitalWrongLine(q, choice) {
  if (q.type === "state") return `${CAPITALS[q.code]} is not in ${STATES[choice]}. Try again!`;
  if (choice === FAMOUS_CITY[q.code]) return `${choice} is a big city in ${STATES[q.code]}, but it's not the capital. Try again!`;
  const home = /** @type {string} */ (CODES.find((c) => CAPITALS[c] === choice));
  return `${choice} is the capital of ${STATES[home]}. Try again!`;
}
