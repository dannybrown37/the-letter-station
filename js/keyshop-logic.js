/** @import { KeySpec, Rng } from "../types/game.js" */

/** @param {string} hex */
const rgbOf = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** @param {string} hex @param {string} other @param {number} t */
export const mix = (hex, other, t) => {
  const a = rgbOf(hex);
  const b = rgbOf(other);
  return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(",")})`;
};

/** @param {string} hex */
export const isLight = (hex) => {
  const [r, g, b] = rgbOf(hex);
  return 0.299 * r + 0.587 * g + 0.114 * b > 150;
};

// Same speckles for the same color, so a glitter key looks the same every time it's drawn.
/** @type {(str: string) => Rng} */
export function seededRng(str) {
  let s = [...str].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 2147483647, 7) || 7;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

// Share of the canvas he has rubbed, 0 to 1, checked every `step` pixels (all of them would be slow on phones).
/** @type {(rgba: ArrayLike<number>, width: number, height: number, step: number) => number} */
export function rubbed(rgba, width, height, step) {
  let hit = 0, all = 0;
  for (let y = step / 2; y < height; y += step) {
    for (let x = step / 2; x < width; x += step) {
      all++;
      if (rgba[(Math.floor(y) * width + Math.floor(x)) * 4 + 3] > 40) hit++;
    }
  }
  return hit / all;
}

// Tall keys (numpad Enter) get a tall canvas, wide ones (space bar) a short one that still fits the phone.
/** @type {(key: Pick<KeySpec, "w" | "h">) => { w: number, h: number }} */
export function studioSize({ w, h }) {
  const aspect = w / h;
  if (aspect < 1) return { w: 120, h: 220 };
  const height = aspect > 1.5 ? 130 : 170;
  return { w: Math.round(Math.min(310, height * aspect)), h: height };
}
