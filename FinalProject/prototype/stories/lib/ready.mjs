// What the studio and the check script need before they can start: Node 20 or newer, and
// a few libraries. One reads the skeleton, one builds React pieces, one calls the model,
// and the rest are the ones a piece can import. When something is missing, the tools stop
// with a sentence a student can act on, instead of Node's own error.
//
// This file is read by older versions of Node too, so that it can say so. It keeps to
// what they understand.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const NODE = 20;
const home = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

// Stops with one plain sentence and a hint, and no stack trace.
export function stop(sentence, hint, code = 1) {
  console.error(`${sentence}${hint ? `\n${hint}` : ""}`);
  process.exit(code);
}

// A library is installed when its folder is in node_modules here, or in a folder above.
function installed(name) {
  for (let at = home; ; at = path.dirname(at)) {
    if (fs.existsSync(path.join(at, "node_modules", name, "package.json"))) return true;
    if (path.dirname(at) === at) return false;
  }
}

export async function ready() {
  const has = Number(process.versions.node.split(".")[0]);
  if (has < NODE) stop(`The studio needs Node ${NODE} or newer, and this computer runs Node ${process.versions.node}.`, "Install the current version from https://nodejs.org, open a new terminal, and start again.");
  let needed = [];
  try { needed = Object.keys(JSON.parse(fs.readFileSync(path.join(home, "package.json"), "utf8")).dependencies || {}); } catch (e) { /* the imports below still say what is missing */ }
  let whole = needed.every(installed);
  try {
    await import("yaml");
    await import("esbuild");
    await import("react");
    await import("@anthropic-ai/sdk");
  } catch (e) {
    whole = false;
  }
  if (whole) return;
  const here = path.relative(process.cwd(), home);
  stop("The studio needs libraries that are not installed yet. Run this once, then start again:", `\n${here ? `  cd ${here}\n` : ""}  npm install\n`);
}
