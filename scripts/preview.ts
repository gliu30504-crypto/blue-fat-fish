import { createServer } from "node:http";
import { createReadStream, statSync, realpathSync } from "node:fs";
import { join, resolve, dirname, sep, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
const { values } = parseArgs({
  options: {
    host: { type: "string", default: "127.0.0.1" },
    port: { type: "string", default: "4173" },
    review: { type: "boolean" },
  },
});
const folder = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "dist",
  values.review ? "review" : "public",
);
const types: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".webp": "image/webp",
  ".zip": "application/zip",
};
const port = Number(values.port);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error("无效端口");
if (!statSync(join(folder, "index.html"), { throwIfNoEntry: false })) throw Error("先构建对应版本");
const server = createServer((req, res) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Cache-Control", "no-store");
  if (!["GET", "HEAD"].includes(req.method ?? "")) {
    res.writeHead(405, { Allow: "GET, HEAD" });
    res.end();
    return;
  }
  try {
    const pathname = decodeURIComponent(new URL(req.url ?? "/", "http://localhost").pathname);
    const rel = pathname === "/" ? "index.html" : pathname.slice(1);
    if (
      !/^(?:(?:assets|previews|source|stickers)\/)?[a-z0-9-]+\.(?:html|png|zip|txt|json|webp)$/i.test(
        rel,
      )
    )
      throw Error();
    const file = realpathSync(join(folder, rel));
    if (!file.startsWith(realpathSync(folder) + sep)) throw Error();
    const info = statSync(file);
    if (!info.isFile()) throw Error();
    res.writeHead(200, {
      "Content-Type": types[extname(file)] ?? "application/octet-stream",
      "Content-Length": info.size,
    });
    if (req.method === "HEAD") {
      res.end();
      return;
    }
    const stream = createReadStream(file);
    stream.on("error", () => res.destroy());
    stream.pipe(res);
  } catch {
    res.writeHead(404);
    res.end("Not found");
  }
});
server.listen(port, values.host, () =>
  console.log("Blue Fat Fish", values.review ? "review" : "public", "listening on", values.host, port),
);
