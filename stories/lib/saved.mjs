// Reads and writes skeleton.yaml for the studio.
//
// A save goes to a temporary file first, which then takes the place of skeleton.yaml in
// one move, so a studio stopped in the middle of a save cannot leave half a file.

import fs from "node:fs";
import path from "node:path";

// What the page shows of a file that is not to be written, kept while the studio runs. The studio
// does this for the tab chosen on a worked example. The example's file stays as the course repo has
// it, and a later `git pull` can bring a new version of it. Once the file itself changes, the file counts.
const held = new Map();
export const hold = (file, text) => { held.set(file, { over: fs.readFileSync(file, "utf8"), text }); };

export function bytes(file) {
  const now = fs.readFileSync(file), kept = held.get(file);
  if (kept && kept.over === now.toString("utf8")) return Buffer.from(kept.text);
  held.delete(file);
  return now;
}
export const read = (file) => bytes(file).toString("utf8");

// Puts `text` in the place of the file in one move.
export function put(file, text) {
  let real = file;
  try { real = fs.realpathSync(file); } catch { /* a file that is not there yet is made */ }
  const temp = path.join(path.dirname(real), `.${path.basename(real)}.${process.pid}.tmp`);
  try {
    let mode;
    try { mode = fs.statSync(real).mode; } catch { /* a new file gets the usual mode */ }
    fs.writeFileSync(temp, text, mode === undefined ? {} : { mode });
    fs.renameSync(temp, real);
  } catch {
    // Some computers refuse the move while another program holds the file open. The text is then written straight in.
    try { fs.rmSync(temp, { force: true }); } catch { /* nothing to clear away */ }
    fs.writeFileSync(real, text);
  }
}
