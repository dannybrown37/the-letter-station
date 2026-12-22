import { test } from "node:test";
import assert from "node:assert/strict";
import { BIG_NUMBERS, CATEGORY_INFO, GONOODLE_CHARACTERS, LBB_CHARACTERS, LEARNING_STATION_CHARACTERS, SING_CHARACTERS } from "../js/data.js";
import { bigNumberText, wordsForLetter } from "../js/logic.js";
import { $, $$, button, lastSaid, open, seed, spoken, stars, startApp, tap, text, texts, tick } from "./app.test.helper.js";

await startApp();

// ---- Letter Train ----
const type = async (value) => {
  $(".answer").value = value;
  await tap("Check ✅");
};
const trainLetter = () => text(".card .giant")[0];

for (const [category, { label }] of Object.entries(CATEGORY_INFO)) {
  test(`Letter Train ${label}: wrong letter, unknown word, a hint on the third miss, then right`, async () => {
    await open("letterTrain");
    await tap(button(label));
    const letter = trainLetter();
    const words = wordsForLetter(letter, category);
    assert.ok(words.length, `${letter} has a ${category} word`);
    assert.equal($(".tabs .on").getAttribute("aria-label"), label);

    const said = spoken.length;
    await type("   ");
    assert.equal(spoken.length, said, "an empty box is not a miss");

    const other = letter === "Z" ? "Yak" : "Zzz";
    await type(other);
    assert.equal(text(".hint"), `That starts with ${other[0]}. We need ${letter}! Try again!`);
    await type(`${letter}qqq`);
    assert.match(text(".hint"), /^Hmm, I don't know that /);
    assert.doesNotMatch(text(".hint"), /Hint:/);
    await type(`${letter}qqq`);
    const hint = text(".hint").split("Hint: ")[1];
    assert.ok(words.includes(hint), hint);
    assert.equal(lastSaid(), text(".hint").replace(/&/g, " and "));

    const before = stars();
    await type(hint.toLowerCase());
    assert.equal(stars(), before + 1);
    assert.equal($(".answer").value, hint, "shows the real spelling");
    assert.ok($(".answer").readOnly);
    assert.equal(text(".hint"), "");
    await tap("Next ➡️");
    assert.equal($(".answer").value, "");
    assert.equal(stars(), before + 1, "Next is not another star");
  });
}

test("Letter Train Mix draws from more than one category", async () => {
  await open("letterTrain");
  const seen = new Set();
  for (let i = 0; i < 25; i++) { await tap("Mix"); seen.add($(".answer").placeholder); }
  assert.ok(seen.size > 1);
});

// ---- ABC Explorer ----
test("ABC Explorer: pick a letter, hear a word, and step around the alphabet", async () => {
  await open("letterExplorer");
  assert.equal($$(".letter").length, 26);
  await tap("A");
  assert.equal(text("#title"), "Letter A");
  await tap("Letter Z");
  assert.equal(text("#title"), "Letter Z", "back from A wraps to Z");
  await tap("Letter A");
  await tap("Letter B");
  assert.equal(text("#title"), "Letter B");
  await tap($(".letter-big"));
  assert.equal(lastSaid(), "B");
  await tap("All letters");
  assert.equal($$(".letter").length, 26);
});

test("ABC Explorer: tabs show real word counts, and empty ones can't be opened", async () => {
  for (const letter of "AQXZ") {
    await open("letterExplorer");
    await tap(letter);
    const tabs = $$(".tabs button");
    for (const [i, cat] of Object.keys(CATEGORY_INFO).entries()) {
      const count = wordsForLetter(letter, cat).length;
      assert.equal($(".count", tabs[i]).textContent, String(count));
      assert.equal(tabs[i].disabled, count === 0, `${letter} ${cat}`);
    }
    const usable = tabs.findIndex((t) => !t.disabled);
    if (usable < 0) continue;
    await tap(tabs[usable]);
    const words = wordsForLetter(letter, Object.keys(CATEGORY_INFO)[usable]);
    assert.deepEqual(texts(".chips .chip"), words);
    await tap($$(".chips .chip")[0]);
    assert.equal(lastSaid(), words[0].replace(/&/g, " and "));
  }
});

// ---- Letter Pop ----
const balloons = (letter) => $$(".balloon").filter((b) => b.getAttribute("aria-label") === `Balloon ${letter}`);
const popTarget = () => text(".pop-head .prompt").match(/every (.)!/)[1];

test("Letter Pop: wrong balloons wiggle and say their letter, all the right ones earn one star", async () => {
  await open("letterPop");
  await tap("ABC");
  const target = popTarget();
  const wrong = $$(".balloon").find((b) => b.getAttribute("aria-label") !== `Balloon ${target}`);
  const before = stars();
  await tap(wrong);
  assert.ok(wrong.classList.contains("nope") && !wrong.classList.contains("popped"));
  assert.equal(lastSaid(), `That's ${wrong.textContent}. Find ${target}!`);
  const right = balloons(target);
  assert.equal($$(".pop-count span").length, right.length);
  await tap(right[0]);
  assert.equal(lastSaid(), `Pop! ${right.length - 1} more!`);
  await tap(right[0]);
  assert.equal($$(".pop-count .got").length, 1, "a popped balloon doesn't count twice");
  for (const b of right.slice(1)) await tap(b);
  assert.equal(stars(), before + 1);
  assert.equal($$(".spark").length > 0, true);
  await tick(700);
  assert.equal($$(".spark").length, 0);
  await tap(`🔁 ${target} again`);
  assert.equal(popTarget(), target);
});

for (const [tab, shown] of [["ABC", /^[A-Z]$/], ["abc", /^[a-z]$/], ["AaBb", /^([A-Z][a-z])$/]]) {
  test(`Letter Pop ${tab}: case changes how letters look, not which one to find`, async () => {
    await open("letterPop");
    const target = popTarget();
    await tap(tab);
    assert.equal(popTarget(), target);
    assert.match(text(".pop-letter"), shown);
    for (const b of $$(".balloon")) {
      assert.equal(b.getAttribute("aria-label"), `Balloon ${b.textContent.toUpperCase()}`);
      if (tab !== "AaBb") assert.match(b.textContent, shown);
    }
    await tap("Hear it");
    assert.equal(lastSaid(), `Pop every ${target}! The letter ${target}.`);
  });
}

// ---- Friends ----
for (const [tab, list] of [["LBB", LBB_CHARACTERS], ["Sing", SING_CHARACTERS], ["Station", LEARNING_STATION_CHARACTERS], ["GoNoodle", GONOODLE_CHARACTERS]]) {
  test(`Friends ${tab}: every friend opens with their facts`, async () => {
    await open("friends");
    await tap(tab);
    assert.equal($$(".friend").length, list.length);
    for (const [i, c] of list.entries()) {
      await tap($$(".friend")[i]);
      assert.equal(text(".store-name"), c.name);
      assert.deepEqual(texts(".fact-chip"), c.facts);
      assert.ok(lastSaid().startsWith(`This is ${c.name.replace(/&/g, " and ")}!`));
    }
    await tap($(".fact-chip"));
    assert.equal(lastSaid(), list.at(-1).facts[0].replace(/&/g, " and "));
  });
}

test("a friend's picture replaces the emoji only if YouTube has a real thumbnail", async () => {
  await open("friends");
  const load = (width, height) => {
    // The <img> waits outside the page until it loads, so catch it as it's made.
    const make = document.createElement.bind(document);
    const made = [];
    document.createElement = (tag) => { const el = make(tag); if (tag === "img") made.push(el); return el; };
    return async () => {
      await tap("LBB");
      document.createElement = make;
      for (const img of made) {
        Object.defineProperties(img, { naturalWidth: { value: width }, naturalHeight: { value: height } });
        img.dispatchEvent(new window.Event("load"));
      }
    };
  };
  await load(120, 90)();
  assert.equal($$(".friend-pic img").length, 0, "the gray placeholder is not a picture");
  await load(320, 180)();
  assert.equal($$(".friend-pic img").length, LBB_CHARACTERS.length + 1);
  assert.equal($(".friend-pic img").alt, LBB_CHARACTERS[0].name);
});

// ---- Guess Who ----
const EVERYONE = [...SING_CHARACTERS, ...LBB_CHARACTERS, ...LEARNING_STATION_CHARACTERS, ...GONOODLE_CHARACTERS];
for (const [tab, list, choices] of [
  ["Mixed", EVERYONE, 4], ["Sing", SING_CHARACTERS, 4], ["LBB", LBB_CHARACTERS, 4], ["Station", LEARNING_STATION_CHARACTERS, 3], ["GoNoodle", GONOODLE_CHARACTERS, 4],
]) {
  test(`Guess Who ${tab}: the clue fits one friend, and the choices are pictures`, async () => {
    await open("guessWho");
    await tap(tab);
    const clue = text(".card .prompt").slice(1, -1);
    const who = EVERYONE.find((c) => c.clues.includes(clue));
    assert.ok(list.includes(who));
    assert.equal(lastSaid(), `${clue} Who am I?`.replace(/&/g, " and "));
    const buttons = $$(".choice.guess");
    assert.equal(buttons.length, choices);
    assert.ok(buttons.every((b) => $(".friend-pic", b)));
    const right = buttons.find((b) => b.textContent.endsWith(who.name));
    const before = stars();
    await tap(buttons.find((b) => b !== right));
    assert.equal(stars(), before);
    await tap(right);
    assert.equal(stars(), before + 1);
    assert.ok(lastSaid().includes(`It's ${who.name.replace(/&/g, " and ")}!`));
    await tap("Next");
    assert.equal($$(".right").length, 0);
  });
}

// ---- Big Numbers ----
test("Big Numbers climb: one zero per step, up to a googol and back to the start", async () => {
  await open("bigNumbers");
  assert.equal(text(".ladder-step"), `🧗 Step 1 of ${BIG_NUMBERS.length}`);
  assert.ok(button("Smaller").disabled);
  for (const [i, n] of BIG_NUMBERS.entries()) {
    assert.equal(text(".big-number"), bigNumberText(n.zeros));
    assert.equal(text(".store-name"), n.name);
    assert.equal($$(".rung.on").length, i + 1);
    assert.match(lastSaid(), new RegExp(`with ${n.zeros} zeros?\\.`));
    if (i < BIG_NUMBERS.length - 1) await tap("Bigger ⬆️");
  }
  assert.equal(text(".store-name"), "A Googol");
  assert.ok(button("Bigger ⬆️").disabled);
  await tap("⬇️ Smaller");
  assert.equal(text(".store-name"), BIG_NUMBERS.at(-2).name);
  await tap("Bigger ⬆️");
  await tap("Start over");
  assert.equal(text(".store-name"), BIG_NUMBERS[0].name);
});

test("Big Numbers colors each group of three zeros and reads the name when tapped", async () => {
  await open("bigNumbers");
  while (!button("Smaller").disabled) await tap("⬇️ Smaller");
  for (let i = 0; i < 6; i++) await tap("Bigger ⬆️");
  const groups = $$(".big-number span");
  assert.deepEqual(groups.map((g) => g.textContent), ["1,", "000,", "000"]);
  assert.equal(new Set(groups.map((g) => g.style.color)).size, 3);
  await tap($(".big-number"));
  assert.equal(lastSaid(), BIG_NUMBERS[6].name);
  await tap($(".fact"));
  assert.equal(lastSaid(), BIG_NUMBERS[6].fact);
});

const byName = (name) => BIG_NUMBERS.find((n) => n.name === name);
for (const [kind, prompt, solve] of [
  ["name", /^What is this number called/, () => BIG_NUMBERS.find((n) => bigNumberText(n.zeros) === text(".card .big-number")).name],
  ["number", /^Which one is/, (q) => bigNumberText(byName(q.match(/^Which one is (.+)\?/)[1]).zeros)],
  ["zeros", /^How many zeros/, (q) => String(byName(q.match(/are in (.+)\?/)[1]).zeros)],
  ["bigger", /^Which number is bigger/, () => texts(".choice").map(byName).sort((a, b) => b.zeros - a.zeros)[0].name],
]) {
  test(`Big Numbers quiz: ${kind}`, async () => {
    await open("bigNumbers");
    for (let i = 1; i < 200; i++) {
      seed(i);
      await tap("❓ Quiz");
      if (prompt.test(text(".card .prompt"))) break;
    }
    const answer = solve(text(".card .prompt"));
    const before = stars();
    await tap($$(".choice").find((b) => b.textContent !== answer));
    assert.equal(stars(), before);
    await tap($$(".choice").find((b) => b.textContent === answer));
    assert.equal(stars(), before + 1);
    assert.match(lastSaid(), /has \d+ zeros?!/);
    assert.ok($(".reveal .fact"), "then the fact card");
    await tap("Next");
    assert.equal($$(".reveal *").length, 0);
    await tap("🧗 Climb");
  });
}
