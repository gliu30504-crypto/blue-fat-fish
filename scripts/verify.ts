import { parseArgs } from "node:util";
import { resolve } from "node:path";
import { audit } from "./audit.ts";
const { values, positionals } = parseArgs({
  options: { review: { type: "boolean" } },
  allowPositionals: true,
});
if (positionals.length > 1 || (positionals.length && !values.review))
  throw Error("只有审阅版可以指定目录");
const report = await audit(
  values.review ? "review" : "public",
  positionals[0] ? resolve(positionals[0]) : undefined,
);
console.log(JSON.stringify(report));
