import { test } from "node:test";
import assert from "node:assert/strict";
import { SING_VIDEOS, VIDEO_CHANNELS, VIDEO_QUESTIONS } from "../js/data.js";
import { $, $$, button, lastSaid, open, saved, stars, startApp, tap, text, texts } from "./app.test.helper.js";

let answer = true;
const asked = [];
await startApp({ globals: { confirm: (q) => { asked.push(q); return answer; } } });

const fill = async (url, title = "", questions = "") => {
  const [urlIn, titleIn] = $$(".parent input");
  urlIn.value = url;
  titleIn.value = title;
  $(".parent textarea").value = questions;
  await tap("Add video");
};
const setVideos = async (videos) => { localStorage.setItem("videos", JSON.stringify(videos)); await open("videoStation"); };
const ID = "dQw4w9WgXcQ";

test("with no videos, one tap adds the Sing songs", async () => {
  await setVideos([]);
  assert.match(text("#app"), /No videos yet!/);
  await tap("Add the Sing songs");
  assert.deepEqual(saved("videos").map((v) => v.id), SING_VIDEOS.map((v) => v.id));
  assert.equal($$(".videos .row").length, SING_VIDEOS.length);
  assert.throws(() => button("Add all the Sing videos"), /no button/, "nothing left to add");
});

test("a grown-up pastes a link; a bad one is explained and not saved", async () => {
  await setVideos([]);
  await fill("https://example.com/watch");
  assert.equal(text(".err"), "That doesn't look like a YouTube link.");
  assert.deepEqual(saved("videos"), []);
  await fill(`https://youtu.be/${ID}`, "  Blippi at the store  ", "Who?\n\n  What color? \n");
  assert.deepEqual(saved("videos"), [{ id: ID, title: "Blippi at the store", questions: ["Who?", "What color?"] }]);
  await fill(`https://www.youtube.com/watch?v=${ID}`);
  assert.deepEqual(saved("videos"), [{ id: ID, title: "My video", questions: [] }], "same video replaces the old entry");
  await tap("Add all the Sing videos");
  assert.equal(saved("videos").length, SING_VIDEOS.length + 1);
});

test("a title can't put HTML on the page", async () => {
  await setVideos([{ id: ID, title: "<img src=x onerror=boom()>", questions: [] }]);
  assert.equal(text(".videos .row span"), "<img src=x onerror=boom()>");
  assert.equal($$(".videos .row span img").length, 0);
});

test("Remove asks first", async () => {
  await setVideos([{ id: ID, title: "Old one", questions: [] }]);
  answer = false;
  await tap("Remove");
  assert.deepEqual(asked, ['Remove "Old one"?']);
  assert.equal(saved("videos").length, 1);
  answer = true;
  await tap("Remove");
  assert.deepEqual(saved("videos"), []);
});

test("a deleted video's row is hidden, a live one stays", async () => {
  await setVideos([{ id: ID, title: "Gone", questions: [] }, { id: "aaaaaaaaaaa", title: "Here", questions: [] }]);
  for (const [i, width, height] of [[0, 120, 90], [1, 320, 180]]) {
    const img = $$(".videos img")[i];
    Object.defineProperties(img, { naturalWidth: { value: width }, naturalHeight: { value: height } });
    img.dispatchEvent(new window.Event("load"));
  }
  assert.deepEqual($$(".videos .row").map((r) => r.hidden), [true, false]);
});

test("watching: a private player, then thinking questions that each earn a star", async () => {
  await setVideos([{ id: ID, title: "My song", questions: ["Who sang?"] }]);
  await tap($(".videos .row"));
  assert.equal(text("#title"), "My song");
  assert.ok($("iframe").src.startsWith(`https://www.youtube-nocookie.com/embed/${ID}?`));
  const bank = new Set(["Who sang?", ...VIDEO_QUESTIONS]);
  const seen = new Set();
  const before = stars();
  for (let i = 0; i < bank.size; i++) {
    seen.add(text(".card .prompt"));
    await tap("🔊 Again");
    assert.equal(lastSaid(), text(".card .prompt"));
    await tap("I answered!");
  }
  assert.deepEqual(seen, bank, "every question comes up before one repeats");
  assert.equal(stars(), before + bank.size);
  await tap("More videos");
  assert.equal(location.hash, "#videoStation");
});

test("channel links search YouTube in a new tab", async () => {
  await setVideos([]);
  const links = $$("a.chip");
  assert.deepEqual(texts("a.chip"), VIDEO_CHANNELS.map((c) => `${c.emoji} ${c.name}`));
  for (const a of links) {
    assert.match(a.href, /^https:\/\/www\.youtube\.com\/results\?search_query=/);
    assert.equal(a.rel, "noopener");
  }
});
