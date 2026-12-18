import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { artPlan, cleanCaption, readmeForPlan, splitText } from "../../src/art/plan.ts";
import { moods, isMood, recipes, suggestMood } from "../../src/art/recipes.ts";
import { wrapCaption, settings, themeNames } from "../../src/art/compose.ts";

test("every recipe describes a distinct action, expression and beat", () => {
  assert.ok(moods.length >= 16);
  for (const key of ["face", "pose", "beat", "line"] as const)
    assert.equal(new Set(moods.map((m) => recipes[m][key])).size, moods.length);
  for (const mood of moods) {
    const recipe = recipes[mood],
      plan = artPlan({ mood });
    assert.equal(plan.caption, recipe.line);
    assert.ok(isMood(mood));
    assert.equal(suggestMood(recipe.line), mood);
    assert.ok(themeNames.includes(plan.style));
    for (const token of ["无字", recipe.cue, recipe.face, recipe.pose, recipe.beat, "alpha", "模切边"])
      assert.ok(plan.prompt.includes(token), mood + token);
    assert.equal(plan.review.length, 4);
  }
});

test("the drawing prompt excludes the chat line and handles reference roles", () => {
  const p = artPlan({ mood: "flat", caption: "独家测试台词", references: 3 });
  assert.ok(!p.prompt.includes(p.caption));
  assert.ok(readmeForPlan(p).includes(p.caption));
  assert.match(p.prompt, /图 2 只参考笔触/);
  assert.match(p.prompt, /图 3 只参考表情/);
  const single = artPlan({ mood: "salute", references: 1 });
  assert.doesNotMatch(single.prompt, /图 [23]/);
  assert.throws(() => artPlan({ mood: "salute", references: 0 }));
  assert.throws(() => artPlan({ mood: "salute", references: 4 }));
  assert.throws(() => artPlan({ mood: "salute", references: 1.25 }));
});

test("custom direction replaces props without leaking the blue character sheet", () => {
  const custom = artPlan({ mood: "focus", portrait: "custom", scene: "  举起一块\n饼干  " });
  assert.match(custom.prompt, /举起一块 饼干/);
  assert.doesNotMatch(custom.prompt, /笔记本电脑|键盘|女仆|深靛蓝/);
  assert.ok(custom.prompt.includes(recipes.focus.face));
  assert.throws(() => artPlan({ mood: "sulk", scene: "a".repeat(501) }));
  assert.throws(() => artPlan({ mood: "salute", scene: "\u202e" }));
  assert.throws(() => artPlan({ mood: "constructor" as never }));
  assert.throws(() => artPlan({ mood: "salute", portrait: "hidden" as never }));
});

test("mood suggestions respect specific words and avoid substring matches in English", () => {
  assert.equal(suggestMood("快来，不哭了"), "comfort");
  assert.equal(suggestMood("今天下班了吗？"), "rush");
  assert.equal(suggestMood("ＹＡＹ！"), "cheer");
  assert.equal(suggestMood("this notebook"), undefined);
  assert.equal(suggestMood(""), undefined);
  assert.equal(isMood("constructor"), false);
});

test("graphemes, normalisation and explicit line breaks survive composition", () => {
  assert.equal(splitText("👨‍👩‍👧‍👦✌️好").length, 3);
  assert.equal(cleanCaption(" 你好 \r\n e\u0301  "), "你好\né");
  assert.equal(cleanCaption(" \n"), "");
  assert.deepEqual(wrapCaption(""), []);
  assert.deepEqual(wrapCaption("好耶！"), ["好耶！"]);
  assert.deepEqual(wrapCaption("我先\n撤啦"), ["我先", "撤啦"]);
  assert.deepEqual(wrapCaption("再坚持一下，马上就好"), ["再坚持一下，", "马上就好"]);
  assert.deepEqual(wrapCaption("Hello friend"), ["Hello", "friend"]);
  const longest = "我".repeat(18);
  assert.deepEqual(wrapCaption(longest), ["我".repeat(9), "我".repeat(9)]);
  for (const bad of [
    "三\n行\n字",
    "鱼".repeat(19),
    "一\n" + "鱼".repeat(11),
    "你\u202e好",
    "中\t文",
    "x\u0000y",
  ])
    assert.throws(() => cleanCaption(bad));
});

test("invalid styles, bounds and types are rejected", () => {
  for (const bad of [
    { font: "__proto__" },
    { font: ["round"] },
    { style: "clear" },
    { layout: "left" },
    { lettering: "custom" },
    { typeScale: NaN },
    { typeScale: 64 },
    { typeScale: 126 },
    { artScale: 0 },
    { artScale: 109 },
    { clean: 1 },
  ])
    assert.throws(() => settings(bad as never), JSON.stringify(bad));
  assert.equal(settings({ typeScale: 125, artScale: 65 }).artScale, 65);
});

test("standalone zero-dependency Skill and library produce the same request", () => {
  const run = (...args: string[]) =>
    spawnSync(process.execPath, [".agents/skills/blue-fat-fish/scripts/plan.mjs", ...args], {
      encoding: "utf8",
    });
  const result = run("--text", "困了", "--refs", "2", "--scene", "抱着闹钟", "--custom");
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(
    JSON.parse(result.stdout),
    artPlan({ mood: "sleep", caption: "困了", references: 2, portrait: "custom", scene: "抱着闹钟" }),
  );
  assert.equal(JSON.parse(run("--list").stdout).length, moods.length);
  assert.match(run("--mood", "flat", "--prompt").stdout, /透明背景/);
  const failure = run("--refs", "7");
  assert.equal(failure.status, 1);
  assert.match(JSON.parse(failure.stderr).error, /参考图/);
});

test("bundled fonts cover default dialogue and warn before relying on fallback", async () => {
  const { missingGlyphs, glyphWarning } = await import("../../src/art/glyphs.ts");
  for (const mood of moods) assert.equal(glyphWarning(recipes[mood].line), "");
  assert.deepEqual(missingGlyphs("今天🐟🐟"), ["🐟"]);
  assert.match(glyphWarning("齉"), /随包字体/);
});

test("four editable examples yield complete captions and cues in standalone form", async () => {
  const { ideas, ideaById } = await import("../../src/art/ideas.ts");
  for (const [id, idea] of Object.entries(ideas)) {
    const entry = ideaById(id)!;
    const p = artPlan({
      mood: entry.mood,
      caption: entry.line,
      scene: entry.scene,
      references: entry.roles.length,
    });
    assert.ok(p.prompt.includes(idea.scene));
    assert.ok(!p.prompt.includes(idea.line));
    assert.equal(p.references, 2);
  }
  assert.throws(() => ideaById("constructor"));
});
