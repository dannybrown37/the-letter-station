export type Rng = () => number;

/** Parsed localStorage. It can be any shape, so the load* functions check every field. */
export type Saved = any;

export interface Store {
  name: string;
  wiki?: string;
  emoji: string;
  color: string;
  kind: string;
  states: string[];
  hotels?: number;
}
export type Hotel = Store & { hotels: number };

export interface Character {
  id: string;
  video: string;
  x: number;
  zoom?: number;
  name: string;
  emoji: string;
  color: string;
  what: string;
  facts: string[];
  clues: string[];
}

export interface Video {
  id: string;
  title: string;
  questions: string[];
}

export interface BigNumber {
  name: string;
  zeros: number;
  emoji: string;
  fact: string;
}

export interface StoreQuestion {
  store: Store;
  has: boolean;
  answer: string;
  choices: string[];
}
export type HyattQuestion =
  | ({ type: "state" } & StoreQuestion)
  | { type: "brand"; state: string; answer: Hotel; choices: Hotel[] }
  | { type: "bigger"; answer: Hotel; choices: Hotel[] };
export type BigQuizType = "name" | "number" | "zeros" | "bigger";

export interface Grammar {
  right: string;
  wrong: string[];
  tip: string;
}
export interface GrammarContext {
  stateName: string;
  store: Store;
  noun: string;
  restaurant: Store | null;
}
export interface GrammarQuestion {
  rule: string;
  state: string;
  answer: string;
  choices: string[];
  tip: string;
}
export type TripStop =
  | { type: "store"; state: string; answer: Store; choices: Store[] }
  | { type: "letter"; state: string; letter: string; answer: string; choices: string[] }
  | ({ type: "grammar" } & GrammarQuestion);
export interface Passport {
  stamps: string[];
  at: string | null;
  trips: number;
}

export interface KeySpec {
  id: string;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
}
export type KeyRun = (string | [id: string, label?: string, w?: number, h?: number])[];
/** c = hex color, f = finish id, img = snapshot of what he painted. */
export interface PaintedKey {
  c: string;
  f: string;
  img?: string;
}
export type Board = Record<string, PaintedKey>;
export type MissionType = "vowels" | "spell" | "letter" | "finish";
export interface Mission {
  type: MissionType;
  letters: string[];
  color: string | null;
  colorName?: string;
  finish: string | null;
  word?: string | null;
  text: string;
}

export type SpotRound =
  | { type: "state"; state: string; targets: string[] }
  | { type: "letter"; letter: string; targets: string[] }
  | { type: "store"; store: Store; targets: string[] };
export type SpotType = SpotRound["type"];
export type SpotLines<Args extends unknown[] = []> = {
  [T in SpotType]: (round: Extract<SpotRound, { type: T }>, ...args: Args) => string;
};

export type CapitalType = "capital" | "state";
export interface CapitalQuestion {
  type: CapitalType;
  code: string;
  answer: string;
  prompt: string;
  choices: string[];
}

export interface LineUp {
  category: string;
  tricky: boolean;
  /** Set on Tricky only: the first letter all four words share. */
  letter?: string;
  words: string[];
  order: string[];
}

export interface ShoppingItem {
  word: string;
  letter: string;
  clue: "word" | "letter";
}

export interface Level {
  kind: string;
  label: string;
  emoji: string;
  items: [min: number, max: number];
  min: number;
  max: number;
  upgrade: number | null;
  bonus: number;
  sale?: number;
  decimal?: boolean;
  extras: string[];
}
export interface OrderItem {
  name: string;
  price: number;
  pay: number;
  sale?: boolean;
}
export interface Order {
  items: OrderItem[];
  total: number;
  bill: number;
  change: number;
  step: number;
  decimal: boolean;
}
export interface Tycoon {
  name: string;
  cash: number;
  level: number;
  states: string[];
  storeNames: Record<string, string>;
  served: number;
}

export interface Point {
  x: number;
  y: number;
  z: number;
}
export type Grade = "perfect" | "great" | "good" | "long" | "short";
export interface Hop {
  target: number;
  mouth: boolean;
  scale: number;
}
export interface Toss {
  grade: Grade;
  points: number;
  landed: boolean;
  offset: number;
}
export interface Flight {
  from: Point;
  end: Point;
  result: Toss;
  flips: number;
  apex: number;
  dur: number;
}

export type Zone = "town" | "nature" | "mystic" | "night" | "autumn" | "deep";
export type ZoneKind = "town" | "nature" | "mystic";
export type ZoneWeights = Record<Zone, number>;
export type Palette = Record<
  | "skyTop" | "skyMid" | "skyLow" | "fog"
  | "grassA" | "grassB" | "roadA" | "roadB"
  | "rumbleA" | "rumbleB" | "line" | "hillFar" | "hillNear",
  string
>;
export interface Feature {
  id: "bridge" | "rainbow" | "cave";
  kind: ZoneKind;
  from: number;
  to: number;
}
export interface Gate {
  x: number;
  letter: string;
  target: boolean;
  color?: string;
  caught?: number;
  bumped?: number;
}
export interface Row {
  gates: Gate[];
}
export interface TrackRow extends Row {
  letter: string;
  z: number;
  index: number;
}
export type GateResult =
  | { kind: "right" | "wrong"; gate: Gate }
  | { kind: "miss"; gate: null };
export type GateKind = GateResult["kind"];
export interface BikeRun {
  caught: number;
  hearts: number;
}

/** One scenery object beside the road. */
export interface Prop {
  kind:
    | "post" | "arch" | "crystal" | "sparkle"
    | "house" | "shop" | "mailbox" | "lamp"
    | "pine" | "tree" | "flowers" | "rock"
    | "mushroom" | "orb" | "island";
  z: number;
  rx: number;
  /** 0..1 hash that varies color and size. Posts and arches have none. */
  u: number;
  zone?: Zone;
  side?: number;
  word: string;
}
export interface LiveRow extends TrackRow {
  judged: boolean;
  glow: boolean;
}
export type DrawItem = Prop | { kind: "row"; z: number; row: LiveRow } | { kind: "bike"; z: number };
