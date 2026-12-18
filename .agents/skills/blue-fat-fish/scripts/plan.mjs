#!/usr/bin/env node
// Node >=22.18. No install, secrets, network or file writes.
import { parseArgs } from "node:util";
import { ideas, ideaById } from "./ideas.ts";
import { artPlan } from "./plan.ts";
import { moods, isMood, recipes, suggestMood } from "./recipes.ts";

try {
  const { values: v } = parseArgs({
    options: {
      mood: { type: "string" },
      text: { type: "string" },
      scene: { type: "string" },
      refs: { type: "string" },
      idea: { type: "string" },
      ideas: { type: "boolean" },
      list: { type: "boolean" },
      custom: { type: "boolean" },
      prompt: { type: "boolean" },
    },
  });
  if (v.ideas) console.log(JSON.stringify(ideas, null, 2));
  else if (v.list) {
    console.log(
      JSON.stringify(
        moods.map((id) => ({ id, name: recipes[id].name, caption: recipes[id].line })),
        null,
        2,
      ),
    );
  } else {
    const idea = ideaById(v.idea);
    const mood = v.mood ?? idea?.mood ?? suggestMood(v.text ?? "") ?? "salute";
    if (!isMood(mood)) throw Error("未知表情，请用 --list 查看");
    const result = artPlan({
      mood,
      caption: v.text ?? idea?.line ?? recipes[mood].line,
      references: Number(v.refs ?? idea?.roles.length ?? 1),
      scene: v.scene ?? idea?.scene ?? "",
      portrait: v.custom ? "custom" : "blue",
    });
    console.log(v.prompt ? result.prompt : JSON.stringify(result, null, 2));
  }
} catch (error) {
  console.error(JSON.stringify({ error: error.message }));
  process.exitCode = 1;
}
