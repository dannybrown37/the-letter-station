import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { CAPITALS } from "../js/capitals-logic.js";
import { STATES } from "../js/data.js";
import {
  $, $$, lastSaid, media, open, saved, scrolls, sounds, spoken, stars, startApp, tap, text, texts, tick, vibrations,
} from "./app.test.helper.js";

const registered = [];
await startApp({
  saved: { stars: 9 },
  globals: {
    navigator: { vibrate: (ms) => vibrations.push(ms), serviceWorker: { register: (path) => registered.push(path) } },
    visualViewport: new EventTarget(),
  },
});

const root = document.documentElement;
const topbar = () => root.style.getPropertyValue("--topbar");
const answerRight = async (wait = 0) => {
  await open("letterPop");
  const target = text(".pop-letter")[0];
  for (const b of $$(".balloon").filter((el) => el.getAttribute("aria-label") === `Balloon ${target}`)) await tap(b);
  await tick(wait);
};

beforeEach(() => { media.reducedMotion = false; });

test("home shows every game once, and a tile opens its game and says its name", async () => {
  await open("");
  const names = texts(".tile");
  assert.equal(names.length, 19);
  assert.equal(new Set(names).size, 19);
  spoken.length = 0;
  await tap("Guess Who?");
  assert.equal(location.hash, "#guessWho");
  assert.equal(spoken[0], "Guess Who?");
  assert.match(text("#title"), /Guess Who/);
  await tap($("#home-btn"), 20);
  assert.equal(text("#title"), "The Letter Station");
});

const GAMES = [
  ["storeHunt", /Store Hunt/], ["roadTrip", /Road Trip/], ["storeFinder", /Where Is It/], ["letterPop", /Letter Pop/],
  ["letterTrain", /Letter Train/], ["letterExplorer", /ABC Explorer/], ["friends", /Friends/], ["guessWho", /Guess Who/],
  ["bigNumbers", /Big Numbers/], ["keyShop", /Key Shop/], ["videoStation", /Video Station/], ["hyatt", /Hyatt/],
  ["spotter", /State Spotter/], ["lineUp", /ABC Line Up/], ["shopping", /Shopping Trip/], ["pancake", /Pancake Flip/],
  ["bike", /Bike Ride/], ["tycoon", /Store Tycoon/], ["capitals", /State Capitals/],
];
for (const [id, title] of GAMES) {
  test(`#${id} opens its screen in its own top-bar color, with no stray null on the page`, async () => {
    await open("");
    const homeColor = topbar();
    await open(id);
    assert.match(text("#title"), title);
    assert.notEqual(topbar(), homeColor);
    assert.equal($('meta[name="theme-color"]').content, topbar());
    assert.doesNotMatch(text("#app"), /null|undefined|NaN|\[object/);
    assert.ok($$("#app button, #app canvas").length > 0, "something to tap");
  });
}

test("an unknown #hash goes home, and the old #yesNo link opens the Yes or No? tab", async () => {
  await open("nope");
  assert.equal(text("#title"), "The Letter Station");
  await open("yesNo");
  assert.equal(location.hash, "#storeHunt");
  assert.match($$(".tabs .on").map((b) => b.textContent).join(), /Yes or No/);
});

test("a right answer adds a star, saves it, flies it to the counter and celebrates once", async () => {
  const before = stars();
  vibrations.length = 0;
  sounds.length = 0;
  await answerRight();
  assert.equal(saved("stars"), before + 1);
  assert.equal(stars(), before + 1);
  assert.deepEqual(vibrations, [20]);
  assert.equal($$(".fly-star").length, 1);
  assert.match(lastSaid(), /You popped all the .s!.* Wow! 10 stars!/);
  assert.equal($$("#confetti span").length, 40, "10 stars is a party");
  assert.ok(sounds.every((s) => ["sine", "triangle"].includes(s.type)), "no harsh sounds");
  await tick(4000);
  assert.equal($$(".fly-star").length, 0);
  assert.ok($(".stars").classList.contains("bump"));
  assert.equal($$("#confetti span").length, 0, "confetti cleans up");
});

test("five right answers fill the star trail", async () => {
  const trail = async () => { await open("storeHunt"); return $(".trail").getAttribute("aria-label"); };
  for (let i = 0; i < 5 && await trail() !== "4 of 5 stars"; i++) await answerRight();
  assert.equal(await trail(), "4 of 5 stars");
  assert.equal($$(".trail .on").length, 4);
  await answerRight();
  assert.match(lastSaid(), /Your star trail is full!/);
});

test("the 🔥 streak counts right answers in a row; a wrong tap resets it but not the trail", async () => {
  await open("capitals");
  const solve = async ({ missFirst = false } = {}) => {
    const right = CAPITALS[Object.keys(STATES).find((c) => text(".card .prompt") === `What is the capital of ${STATES[c]}?`)];
    if (missFirst) await tap($$(".choice").find((b) => b.textContent !== right));
    await tap($$(".choice").find((b) => b.textContent === right));
    await tap("Next");
  };
  const streak = () => text(".streak");
  assert.equal(streak(), "");
  await solve();
  assert.equal(streak(), "", "one is not a streak yet");
  await solve();
  assert.equal(streak(), "🔥 2 in a row!");
  const filled = $$(".trail .on").length;
  await solve({ missFirst: true });
  assert.equal(streak(), "");
  assert.equal($$(".trail .on").length, (filled + 1) % 5);
  await solve();
  assert.equal(streak(), "🔥 2 in a row!");
});

test("reduced motion skips the flying star and the balloon sparks", async () => {
  media.reducedMotion = true;
  const before = stars();
  await tick(5000);
  await answerRight();
  assert.equal(stars(), before + 1);
  assert.equal($$(".fly-star, .spark").length, 0);
});

test("the talking toggle silences narration but not things he taps to hear", async () => {
  await open("storeHunt");
  const toggle = $("#narration-btn");
  media.speechCancels = 0;
  await tap(toggle);
  assert.equal(toggle.textContent, "🔇");
  assert.equal(toggle.getAttribute("aria-label"), "Talking off");
  assert.equal(saved("narration"), false);
  assert.equal(media.speechCancels, 1, "stops mid-sentence");
  spoken.length = 0;
  await open("capitals");
  assert.deepEqual(spoken, []);
  await tap("Hear it");
  assert.match(lastSaid(), /capital/);
  await tap(toggle);
  assert.equal(lastSaid(), "Talking is on!");
  assert.equal(saved("narration"), true);
});

test("& is read as and", async () => {
  await open("storeFinder");
  await tap($$(".strip .chip").find((c) => c.textContent.includes("&")));
  assert.match(lastSaid(), / and /);
  assert.doesNotMatch(lastSaid(), /&/);
});

test("turning the phone marks which way, except in the Key Shop", async () => {
  await open("capitals");
  for (const [angle, want] of [[90, "left"], [-90, "right"], [270, "right"], [0, undefined]]) {
    window.orientation = angle;
    window.dispatchEvent(new window.Event("orientationchange"));
    assert.equal(root.dataset.turn, want, `${angle}`);
  }
  window.orientation = 90;
  await open("keyShop");
  assert.equal(root.dataset.turn, undefined);
  window.orientation = 0;
});

test("typing an answer compacts the page and pins it to the top", async () => {
  await open("letterTrain");
  const input = $(".answer");
  input.blur();
  await tick();
  assert.ok(!root.classList.contains("typing"));
  input.focus();
  assert.ok(root.classList.contains("typing"));
  let pinned = 0;
  Object.defineProperty(window, "scrollTo", { value: () => { pinned += 1; }, configurable: true });
  Object.defineProperty(window, "scrollY", { value: 80, configurable: true });
  window.visualViewport.dispatchEvent(new Event("resize"));
  window.visualViewport.dispatchEvent(new Event("scroll"));
  assert.equal(pinned, 2);
  input.blur();
  await tick();
  assert.ok(!root.classList.contains("typing"));
  window.visualViewport.dispatchEvent(new Event("resize"));
  assert.equal(pinned, 2, "leaves the page alone when he isn't typing");
});

test("registers the service worker by a relative path", () => assert.deepEqual(registered, ["sw.js"]));

test("the picked chip scrolls into view in a swipe strip", async () => {
  await open("storeFinder");
  scrolls.length = 0;
  const chip = $$(".strip .chip")[20];
  const name = chip.textContent;
  await tap(chip, 50);
  assert.equal(scrolls[0].textContent, name);
  assert.ok(scrolls[0].classList.contains("on"));
});

test("a broken save never stops the game", async () => {
  localStorage.setItem("tycoon", "{oops");
  await open("tycoon");
  assert.match(text("#app"), /Start your own store/);
});
