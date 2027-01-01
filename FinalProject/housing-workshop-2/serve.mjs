// Local server with no dependencies: node serve.mjs [port]
// It serves this folder and nothing else.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { dirname, extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url)), port = +(process.argv[2] ?? 5272);
const BASE = "/FinalProject/housing-story/";
const TYPE = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".csv": "text/csv", ".mp4": "video/mp4" };
createServer(async (req, res) => {
  const end = (code, body = "", head = {}) => { res.writeHead(code, head); res.end(body); };
  try {
    const path = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (!path.startsWith(BASE)) return end(302, "", { location: BASE + (path === "/" ? "" : path.slice(1)) });
    const file = normalize(join(here, path.slice(BASE.length) || "index.html"));
    if (!file.startsWith(here + sep)) return end(404, "Not found");
    end(200, await readFile(file), { "content-type": `${TYPE[extname(file)] ?? "application/octet-stream"}; charset=utf-8`, "cache-control": "no-store" });
  } catch { end(404, "Not found"); }
}).listen(port, "127.0.0.1", () => console.log(`Housing stories: http://127.0.0.1:${port}/`));
