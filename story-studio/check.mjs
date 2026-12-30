// Checks a story skeleton from the command line.
//
//   npm run check -- <story>            e.g.  npm run check -- housing-final
//   npm run check -- <story> --report   also writes <story>/report.html, a grading sheet
//   npm run check -- --all              one line for every story
//
// It ends with a status other than 0 when a story has problems to fix, so that a script
// can tell. That goes for --all too, when any story has problems or cannot be read.
//
// <story> is a folder under stories/, or a path to any folder that holds a skeleton.yaml.
// The checks themselves are in lib/skeleton.mjs, which the studio page uses too, so this
// prints what the studio shows: the same pieces, problems, notes and rubric lines.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ready, stop } from "./lib/ready.mjs";

await ready();
const { report } = await import("./lib/report.mjs");
const { inspect, stories } = await import("./lib/skeleton.mjs");

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "stories");
const USAGE = "Check one story:    npm run check -- housing-final\nWith its report:    npm run check -- housing-final --report\nEvery story:        npm run check -- --all";
const args = process.argv.slice(2), names = args.filter((a) => !a.startsWith("-")), name = names[0];
// npm keeps an option for itself when the -- before it is left out. It is still read.
const flags = new Set([...args.filter((a) => a.startsWith("-")), ...["report", "all"].filter((f) => process.env[`npm_config_${f}`] === "true").map((f) => `--${f}`)]);
for (const f of flags) if (!["--report", "--all"].includes(f)) stop(`The check does not know the option ${f}.`, USAGE, 2);
if (names.length > 1) stop(`The check takes one story at a time, and was given ${names.length}: ${names.join(", ")}.`, USAGE, 2);

const dirOf = (n) => (fs.existsSync(path.join(path.resolve(n), "skeleton.yaml")) ? path.resolve(n) : path.resolve(root, n));
const short = { checked: "ok", written: "judge", missing: "MISSING" };
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

if (flags.has("--all")) {
  const all = stories(root), wide = Math.max(5, ...all.map((n) => n.length));
  console.log(`\nOne line for each story. Problems are to fix. Each group of five numbers is for rubric criteria 1 to 5, in order:\nthe lines of that criterion that are not written yet, then its notes to look at again.\n`);
  console.log(`${"story".padEnd(wide)}   problems   not written   to look at again`);
  let withProblems = 0, unread = 0;
  for (const n of all) {
    const r = inspect(path.join(root, n));
    if (r.fatal) { unread++; console.log(`${n.padEnd(wide)}   ${r.fatal}`); continue; }
    if (r.problems.length) withProblems++;
    const missing = r.rubric.map((c) => c.lines.filter((l) => l.state === "missing").length).join(" ");
    const flagged = r.rubric.map((c) => c.flags.length).join(" ");
    console.log(`${n.padEnd(wide)}   ${String(r.problems.length).padStart(8)}   ${missing.padEnd(11)}   ${flagged}`);
  }
  // The last line sums up, and the status says the same to a script.
  const stories_ = (k) => plural(k, "story", "stories");
  console.log(`\n${all.length ? `${stories_(all.length)} checked. ${withProblems ? `${stories_(withProblems)} ${withProblems === 1 ? "has" : "have"} problems to fix` : "None has problems to fix"}${unread ? `, and ${stories_(unread)} could not be read` : ""}.` : "There are no stories here yet."}\n`);
  process.exit(withProblems || unread ? 1 : 0);
}
if (!name) stop("The check needs the name of a story.", USAGE, 2);

const dir = dirOf(name);
if (!fs.existsSync(path.join(dir, "skeleton.yaml"))) {
  const have = stories(root);
  stop(`There is no story named ${name}: the check found no skeleton.yaml in stories/${name}.`, have.length ? `The stories here are: ${have.join(", ")}.` : "There are no stories yet. Start one in the studio:  npm run studio", 2);
}
const r = inspect(dir);
if (r.fatal) stop(r.fatal, r.detail ?? "");

const sk = r.skeleton, arr = (v) => (Array.isArray(v) ? v : []), objs = (v) => arr(v).filter((x) => x && typeof x === "object");
const pieceName = (id) => objs(sk.pieces).find((p) => p.id === id)?.name ?? id;
// A position is printed by the name typed for it, where there is one.
const posName = (c, id) => String(objs(objs(sk.characteristics).find((x) => x.id === c)?.spectrum).find((p) => p.id === id)?.name ?? "").replace(/\s+/g, " ").trim() || id;
const readers = (f) => Object.entries(f && typeof f === "object" && !Array.isArray(f) ? f : {}).flatMap(([c, ps]) => arr(ps).map((pos) => `${c} = ${posName(c, pos)}`)).join(", ");
const line = (e) => `  - ${e.where}: ${e.msg}`;

// The pieces counted are the ones the studio shows: each file under pieces/, and any piece a route or a rule still uses.
const onRoute = r.shown.filter((id) => r.routes.some((x) => x.pieces.includes(id))).length;
console.log(`\n${sk.story?.title ?? name}  (${plural(r.shown.length, "piece")}: ${onRoute} on a route, ${r.shown.length - onRoute} on none)\n`);
console.log("Routes:\n");
if (!objs(sk.routes).length) console.log("  none yet\n");
for (const x of objs(sk.routes)) {
  console.log(`  ${x.name ?? x.id}`);
  console.log(`    pieces  ${arr(x.pieces).map(pieceName).join(" > ") || "none yet"}`);
  console.log(`    for     ${readers(x.for) || "no readers yet"}\n`);
}
console.log("Where it stands on the rubric:\n\n  ok       checked by this script\n  judge    written, and for a person to judge\n  MISSING  not written yet\n");
for (const c of r.rubric) {
  console.log(`  ${c.n}. ${c.name}`);
  // A line that is not written says what is still to do, when the checks can tell.
  for (const l of c.lines) console.log(`     ${short[l.state].padEnd(8)} ${l.text}${l.state === "missing" && l.say ? `\n              (${l.say})` : ""}`);
}
console.log();
// The notes the studio shows. They are reminders, and a story can be handed in with them.
const notes = r.notes.filter((p) => !p.flag), looks = r.rubric.flatMap((c) => c.flags);
if (notes.length) console.log(`Notes, which are reminders and not problems (${notes.length}):\n\n${notes.map(line).join("\n")}\n`);
if (looks.length) console.log(`To look at again (${looks.length}):\n\n${looks.map(line).join("\n")}\n`);
if (flags.has("--report")) {
  const out = path.join(dir, "report.html");
  try { fs.writeFileSync(out, report(r, path.basename(dir))); } catch (e) { stop(`The grading sheet could not be written to ${out}.`, String(e.message).split("\n")[0]); }
  console.log(`Grading sheet written to ${out}\n`);
}
// The last line is a summary whatever was found, and says only what is true: no problems in
// the structure is not the same as nothing left to write.
const unwritten = r.rubric.flatMap((c) => c.lines).filter((l) => l.state === "missing").length;
const left = unwritten ? `${plural(unwritten, "line")} of the rubric ${unwritten === 1 ? "is" : "are"} not written yet, marked MISSING above.` : "Every line of the rubric is written.";
if (r.stage !== "final") console.log(`This story is set to ${r.stage.toUpperCase()}, and these are the checks of the final project. What homework ${r.stage.slice(2)} still needs is under Progress in the studio.\n`);
if (r.problems.length) {
  console.log(`${plural(r.problems.length, "problem")} to fix:\n`);
  console.log(r.problems.map(line).join("\n") + "\n");
  console.log(`${plural(r.problems.length, "problem")} to fix, listed above. ${left} This checks that the parts are present, not that the design is good.\n`);
  process.exit(1);
}
console.log(`${unwritten ? `The structure has no problems. ${left}` : "The structure has no problems, and every line of the rubric is written."} This checks that the parts are present, not that the design is good.\n`);
