// Reads and checks a story skeleton, alongside the model in stories/INPUTS.md.
// Used by the command line check (stories/check.mjs) and by the studio page.
//
// A story is pieces, the characteristics of its readers, routes, links, adaptation rules
// and a fallback policy. A reader is a position on each characteristic. Nobody is named.
// This checks structure only: that every part is present and that the parts name each
// other correctly. It does not open a piece, and it does not judge whether the design is
// good. That is for a person.

import fs from "node:fs";
import path from "node:path";
import YAML from "yaml";
import { arrange, followers, OPENINGS, routesOf } from "./openings.mjs";
import { scan } from "./pieces.mjs";
import * as saved from "./saved.mjs";

// The homework a story is being worked on for, written under `story` as `stage`. It decides
// what the studio's Progress checks: the pieces as homework 3 asks for them, the same and
// the interaction and readability homework 4 adds, or everything for the final project.
export const STAGES = ["hw3", "hw4", "final"];

// What the agent can do. It never makes a new piece.
// What changes in the data between two pieces that follow each other. The first six are
// the transition types of Hullman and colleagues (2013), who count spatial as a kind of
// comparison.
export const TRANSITIONS = ["dialogue", "temporal", "causal", "granularity", "comparison", "spatial", "other"];
// A rule changes one of two things: what a piece shows, or which piece comes next.
export const ACTIONS = ["modify", "reroute"];
// What the agent did with a test ask, and whether that answered it.
export const DID = ["modified", "rerouted", "declined"];
export const OK = ["yes", "partly", "no"];

const has = (v) => (typeof v === "string" ? v.trim().length > 0 : Array.isArray(v) ? v.length > 0 : v !== undefined && v !== null);
const list = (v) => (Array.isArray(v) ? v : []);
const objs = (v) => list(v).filter((x) => x && typeof x === "object");
const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
const flat = (s) => String(s ?? "").replace(/\s+/g, " ").trim();

// Whether a file's bytes are UTF-16: they start with its mark, or every other byte is empty.
export function utf16(bytes) {
  if (bytes.length >= 2 && ((bytes[0] === 0xff && bytes[1] === 0xfe) || (bytes[0] === 0xfe && bytes[1] === 0xff))) return true;
  const head = bytes.subarray(0, 400);
  let empty = 0;
  for (const b of head) if (b === 0) empty++;
  return head.length >= 4 && empty >= head.length * 0.3;
}

// The name a link goes by: the two pieces it joins.
export const linkId = (from, to) => `${from}--${to}`;

// Returns { fatal, detail } when the file cannot be read at all, and otherwise
// { skeleton, stage, shown, planned, problems, notes, rubric, pages, version, routes, served, names, effects }.
// `stage` is the homework the story is checked for: hw3, hw4 or final.
// `shown` lists the pieces the story has now, by id: the ones with a file, the ones planned
// and waiting for their file, and any that a route or a rule still uses. The studio, the
// check and the grading sheet all list those. `planned` lists the ones waiting for a file.
// `served` maps "characteristic/position" to the routes that say they serve readers
// there. `names` maps a piece to the pieces its Assumes names. `reads` maps an
// adaptation rule to what the studio reads in its sentence, and `effects` to what it
// does to the routes.
export function inspect(dir) {
  try {
    return read(dir);
  } catch (e) {
    // A skeleton this script cannot get through is still shown to the student, with the reason.
    return { fatal: "The studio could not read this skeleton.", detail: `${e.message}\n\nThis is a fault in the checks, not in your story. Undo your last change to skeleton.yaml to carry on, and report this message.` };
  }
}

function read(dir) {
  const file = path.join(dir, "skeleton.yaml");
  if (!fs.existsSync(file)) return { fatal: `There is no skeleton.yaml in ${path.basename(dir)}.` };
  let sk, bytes;
  try {
    if (!fs.statSync(file).isFile()) return { fatal: "skeleton.yaml is a folder here, and it has to be a file.", detail: `Rename or remove the folder ${path.basename(dir)}/skeleton.yaml, and put the story's skeleton.yaml file in its place.` };
    bytes = saved.bytes(file);
  } catch (e) {
    return { fatal: "The studio could not open skeleton.yaml.", detail: `The computer refused to let it be read${e.code ? ` (${e.code})` : ""}. Check that the file is not open in a program that locks it, and that you are allowed to read it.` };
  }
  // A file saved as UTF-16, which some Windows programs do, reads as nothing. It is said to be what it is.
  if (utf16(bytes)) return { fatal: "skeleton.yaml is saved as UTF-16, which the studio cannot read.", detail: "Save it again as UTF-8. In Notepad: File, Save as, and choose UTF-8 under Encoding. In VS Code: choose the encoding at the bottom right, then Save with Encoding, UTF-8.\nWindows PowerShell writes UTF-16 when a command's output is sent to a file with >, so do not make or change this file that way." };
  try {
    sk = YAML.parse(bytes.toString("utf8"));
  } catch (e) {
    return { fatal: "skeleton.yaml is not valid YAML.", detail: e.message };
  }
  if (!sk || typeof sk !== "object" || Array.isArray(sk)) return { fatal: "skeleton.yaml is empty." };
  // A part that holds itself has no end, so it can be neither checked nor shown.
  try { JSON.stringify(sk); } catch { return { fatal: "skeleton.yaml has a part that holds itself.", detail: "Somewhere an anchor, written &name, is used inside the part it names, written *name. Take that *name out, or write the part out in full." }; }

  const problems = [];
  const notes = [];
  const entry = (where, msg) => {
    const m = where.match(/^(piece|adaptation rule|characteristic|route|link) `([^`]*)`/);
    return { where, msg, kind: m ? m[1] : where.split(/[ .]/)[0], id: m ? m[2] : null };
  };
  const err = (where, msg) => problems.push(entry(where, msg));
  const note = (where, msg) => notes.push(entry(where, msg));
  // A flag is a note about work that is there and looks thin or copied.
  const flag = (where, msg) => notes.push({ ...entry(where, msg), flag: true });
  // A message names a box as the page labels it. Only a part with no `id`, which the page
  // cannot show at all, is named as it is written in the file.
  const noId = (where, what) => err(where, `${what} has no \`id\` in skeleton.yaml. Give it one there, or take it out`);

  if (!has(obj(sk.story).title)) err("story", "has no title");

  // The homework the story is checked for is decided once, here. A story that does not say,
  // such as one started before stages were written, is for the final project once it has a
  // route or an audience characteristic, and for homework 3 before that. A stage that is none
  // of the three is read the same way, and said so. A stage written by hand counts in any
  // capitals, and as the page names it, so `HW4` is hw4 and `Final project` is final.
  const own = obj(sk.story).stage, said = typeof own === "string" ? flat(own).toLowerCase() : "";
  const named = said === "final project" ? "final" : STAGES.includes(said) ? said : null;
  const stage = named ?? (objs(sk.routes).length || objs(sk.characteristics).length ? "final" : "hw3");
  if (has(own) && !named) note("story", `has the stage \`${typeof own === "string" ? flat(own) : JSON.stringify(own)}\`, which is not one of \`hw3\`, \`hw4\` and \`final\`, so it is checked as \`${stage}\`. Choose one of the tabs at the top of the studio`);
  // The name goes on the grading sheet, which is the final project's, so homeworks 3 and 4 have no box for it.
  if (stage === "final" && !has(obj(sk.story).author)) note("story", "has no author yet. Write your name under Progress");

  // ---------------------------------------------------------------- pieces

  // A piece is a file under pieces/. One the story does not list yet is a piece all the
  // same, with nothing written about it. The studio adds it to the file when it reads the story.
  const onDisk = scan(dir), fileOf = Object.fromEntries(onDisk.pieces.map((p) => [p.id, p]));
  // For homeworks 3 and 4 the pieces are read as the studio arranges them around the files, so a check made
  // before the studio has seen a new file says the same. `ask` holds the files the student has to place.
  let ask = [];
  if (stage !== "final") try { const a = arrange(bytes.toString("utf8"), onDisk, stage === "hw4"); ask = a.ask; sk = YAML.parse(a.text); } catch { /* a file that cannot be arranged is read as it is, and its faults are reported below */ }
  sk.pieces = [...objs(sk.pieces), ...onDisk.pieces.filter((p) => !objs(sk.pieces).some((q) => String(q.id) === p.id) && !ask.some((f) => f.id === p.id)).map((p) => ({ id: p.id, name: p.title }))];
  // A piece is removed by deleting its file. What was written about it stays in the file,
  // and it is a piece again if its file comes back. Until then it counts only where a route or a rule still uses it.
  const wanted = new Set([...objs(sk.routes).flatMap((r) => list(r.pieces)), ...objs(obj(sk.adaptation).rules).flatMap((r) => [r.at, r.to, r.shows])].filter(has).map(String));
  // A component file that another piece imports is a part of that piece, and not a piece.
  const partOf = Object.fromEntries(onDisk.parts.map((p) => [p.id, p]));
  const asPart = (id) => (partOf[id] ? `\`${partOf[id].name}\` is imported by \`${partOf[id].of}\`, so it is a part of that piece and not a piece itself` : "");
  // A piece can be planned before its file exists, with Plan a piece under Pieces, so that
  // what homework 3 asks of it can be written first. It is a piece with no file yet, and
  // becomes an ordinary piece once a file of its name is saved.
  const planned = (p) => !fileOf[p.id] && !partOf[p.id] && (p.planned === true || p.planned === "yes");
  const gone = objs(sk.pieces).filter((p) => !fileOf[p.id] && !wanted.has(String(p.id)) && !planned(p));
  // For homeworks 3 and 4 a piece without a file waits for one, so the only pieces not shown are the ones taken off the page there.
  for (const p of stage !== "final" ? gone.filter((q) => q.planned === undefined) : gone) if (Object.keys(p).some((k) => !["id", "name", "planned"].includes(k) && has(p[k]))) note("pieces", asPart(p.id) ? `${asPart(p.id)}. What was written about it is kept in skeleton.yaml` : `\`${p.id}\` has no file in pieces/, so it is not shown as a piece. What was written about it is kept in skeleton.yaml, and comes back with a file of that name, or when you plan a piece of that name`);
  const pieces = objs(sk.pieces).filter((p) => !gone.includes(p));
  const pieceById = Object.fromEntries(pieces.map((p) => [p.id, p]));
  const pages = {}, versions = {}, forms = {}, mains = {}, urls = {};
  let version = 0;
  if (!pieces.length) err("pieces", "no pieces yet. Add an .html, .jsx or .tsx file to the story's pieces folder, or choose Plan a piece under Pieces to write about one before its file exists");
  for (const p of pieces) {
    const at = `piece \`${p.id}\``, f = fileOf[p.id];
    if (!has(p.id)) noId("pieces", "a piece");
    else if (!has(p.name)) err(at, "has no name");
    pages[p.id] = !!f;
    if (!f && asPart(p.id)) { err(at, `is no longer a piece, and a route or a rule still uses it: ${asPart(p.id)}. Take it off the routes and rules that use it, or stop importing it`); continue; }
    // A planned piece names the file to save. The studio shows this in the piece's own place, so it is marked.
    // For homeworks 3 and 4, that a piece has no file yet is work still to do, and not a problem. It is said with the boxes still empty, below.
    if (!f && planned(p) && stage !== "final") continue;
    if (!f && planned(p)) { problems.push({ ...entry(at, `has no file yet. Save it as \`${p.id}.html\` in the pieces folder (or as \`${p.id}.jsx\` or \`${p.id}.tsx\` for React). What you write about it is kept`), plan: true }); continue; }
    if (!f) { err(at, `has no file in pieces/, and a route or a rule still uses it. Put its file back, or take it off the routes and rules that use it. If you renamed its file, the new file is listed as a new piece, and REFERENCE.md says how to keep what you wrote about this one`); continue; }
    Object.assign(forms, { [p.id]: f.form }); mains[p.id] = f.file; urls[p.id] = f.url; versions[p.id] = f.version;
    version = Math.max(version, f.version);
  }
  // Homework 3 asks for each of these boxes of an opening, named as the page labels them, and homework 4 for
  // the same ones of the new piece after it, whose audience is the opening's. One note on each piece names the
  // boxes still empty. Encodings counts once every box of every row is written. The boxes about the finished
  // piece, Encodings and Visualization objective, show once it has its file, so they are not asked for before that.
  // For the final project, its own checks take over and these notes are not made.
  const HW3 = [["audience", "Audience"], ["question", "Opening question"], ["reasoning", "Reasoning"], ["analysis", "Analysis tasks"], ["pattern", "Data pattern"], ["task", "Audience action"], ["encodings", "Encodings"], ["objective", "Visualization objective"]];
  const ENC = [["mark", "Mark"], ["channel", "Channel"], ["represents", "What it represents"]];
  const and = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}` : xs[0]);
  const noFile = (p) => !fileOf[p.id] && planned(p), later = followers(sk);
  function emptyOf(p, follows) {
    const rows = objs(p.encodings), enc = !rows.some((e) => has(e.mark)) ? ["Encodings"] : ENC.filter(([k]) => rows.some((e) => !has(e[k]))).map(([, label]) => label);
    return HW3.filter(([k]) => !(noFile(p) && ["encodings", "objective"].includes(k)) && !(follows && k === "audience")).flatMap(([k, label]) => (k === "encodings" ? enc : has(p[k]) ? [] : [follows && k === "question" ? "Question" : label]));
  }
  if (stage === "hw3") for (const p of pieces.filter((q) => has(q.id) && !later.has(String(q.id)))) {
    const empty = emptyOf(p, false);
    if (noFile(p)) notes.push({ ...entry(`piece \`${p.id}\``, "has no file yet"), hw3: true, noFile: true });
    if (empty.length) notes.push({ ...entry(`piece \`${p.id}\``, `has nothing written yet under ${and(empty)} (homework 3 asks for ${empty.length > 1 ? "each" : "it"})`), hw3: true, empty });
  }
  for (const f of ask) notes.push({ ...entry("pieces", `\`${f.name}\` is a new file, and the studio cannot tell which piece it is. Choose in the studio, under Pieces`), ask: f.id });
  // A file that was a piece until another piece imported it leaves its own piece without a file, so it is said why while one waits.
  if (stage !== "final" && pieces.some(planned)) for (const p of onDisk.parts) note("pieces", asPart(p.id));
  for (const o of onDisk.odd) note("pieces", `\`${o.name}\` in pieces/ ${o.why}`);
  if (onDisk.blocked) err("pieces", "`pieces` in this story's folder is a file, and it has to be a folder. Rename or remove that file, then make a folder named pieces and put your pieces in it");
  // Something in a piece's own file that stops it from drawing, which the studio can tell from the text.
  for (const h of list(onDisk.hints)) if (pieceById[h.id]) note(`piece \`${h.id}\``, h.msg);

  // ---------------------------------------------------------------- interaction and readability
  //
  // Homework 4 adds two things to the new piece of a route, each in the student's own words:
  //   interaction  how the piece works for a reader who changes it: what changes, which views
  //                respond, what stays the same, and how the text stays true
  //   states       the states the piece was looked at in, each a `state`
  // one list to a route, `critiques`: readability problems a first-time reader would have with its
  // pieces, each a `critique`, with `ai: true` when an AI found it, a `decision` and its `reason`,
  // and one list to the story, `readers`: tests on a person, each with `reader`, `expect`,
  // `after`, `missed` and `revised` (a test written before these boxes keeps one `test`).
  // A story from before critiques belonged to a route has them on its pieces. They count for the route.
  // None of it is needed for a story to be read, so all of it is a note, marked as homework 4's. While the
  // story is worked on for homework 4, the notes say what each route still lacks, and each carries which `part` of the work it
  // is about, and its `route` and `piece` where it has one. For the final project they say only what was started and is not finished.
  if (stage !== "hw3") {
    const written = (xs, k) => objs(xs).filter((x) => has(x[k])).length, some = (n, one, many) => (n === 1 ? one : `${n} ${many}`);
    const hw4 = (where, msg, more = {}) => notes.push({ ...entry(where, msg), hw4: true, ...more });
    // A critique is judged once it has a decision, to fix it, leave it or reject it, and the reason for it.
    const open = (xs) => objs(xs).filter((x) => has(x.critique) && (!["fix", "leave", "reject"].includes(x.decision) || !has(x.reason))).length;
    // A reader test counts once any of its boxes is written. A test written as one text before these boxes keeps it under test.
    const tests = objs(sk.readers), told = tests.filter((x) => ["reader", "expect", "after", "missed", "revised", "test"].some((k) => has(x[k]))).length, revised = tests.some((x) => has(x.revised) || has(x.test));
    if (stage === "hw4") {
      // One test with every box written is enough. While there is none, the one with the fewest empty boxes is told about, with its place in the list.
      const boxes = { reader: "Who the reader is", expect: "Question 1", after: "Question 2", missed: "Question 3", revised: "What you revised" };
      const [lacks] = tests.map((x, test) => ({ test, empty: has(x.test) ? [] : Object.keys(boxes).filter((k) => !has(x[k])).map((k) => boxes[k]) })).sort((a, b) => a.empty.length - b.empty.length);
      for (const { route, ids } of routesOf(sk).slice(0, OPENINGS)) {
        const at = String(route.id), of = (id, part, msg, more) => hw4(`piece \`${id}\``, msg, { route: at, piece: id, part, ...more });
        for (const [k, id] of ids.slice(0, 2).entries()) {
          const p = pieceById[id], part = k ? "new" : "opening", empty = p ? emptyOf(p, k > 0) : [];
          if (!p) continue;
          if (noFile(p)) of(id, part, "has no file yet", { noFile: true });
          if (empty.length) of(id, part, `has nothing written yet under ${and(empty)}`, { empty });
          if (k && !has(p.interaction)) of(id, "interaction", "has nothing written yet under Interaction");
          if (k && written(p.states, "state") < 3) of(id, "states", `has ${written(p.states, "state")} of 3 state tests`, { have: written(p.states, "state"), want: 3 });
        }
        const all = [route, ...ids.map((id) => obj(pieceById[id]))].flatMap((x) => objs(x.critiques)).filter((x) => has(x.critique)), ai = all.filter((x) => x.ai === true).length, own = all.length - ai;
        if (own < 2) hw4(`route \`${at}\``, `has ${own} of 2 critiques of your own`, { route: at, part: "own", have: own, want: 2 });
        if (ai < 2) hw4(`route \`${at}\``, `has ${ai} of 2 critiques found by AI`, { route: at, part: "ai", have: ai, want: 2 });
        if (open(all)) hw4(`route \`${at}\``, `has ${some(open(all), "a critique", "critiques")} without a decision and its reason`, { route: at, part: "undecided", have: open(all) });
      }
      if (!told) hw4("readers", "no reader test yet", { part: "readers" });
      else if (lacks.empty.length) hw4("readers", `reader test ${lacks.test + 1} has nothing written yet under ${and(lacks.empty)}`, { part: "readers", ...lacks });
    } else {
      // An empty card is reminded of, and so is a piece with an interaction and fewer than the three state tests homework 4 asks for.
      const interactive = (p) => has(p.interaction) || written(p.states, "state") > 0;
      for (const [where, x] of [...pieces.map((p) => [`piece \`${p.id}\``, p]), ...objs(sk.routes).map((r) => [`route \`${r.id}\``, r])]) {
        const blank = objs(x.critiques).length - written(x.critiques, "critique");
        if (blank) hw4(where, `has ${some(blank, "a critique", "critiques")} with nothing written under Problem yet`);
        if (open(x.critiques)) hw4(where, `has ${some(open(x.critiques), "a critique", "critiques")} without a decision and its reason yet`);
      }
      for (const p of pieces) {
        const at = `piece \`${p.id}\``, ns = written(p.states, "state");
        if (objs(p.states).length > ns) hw4(at, `has ${some(objs(p.states).length - ns, "a state test", "state tests")} with nothing written yet`);
        if (!has(p.interaction) && ns > 0) hw4(at, "has state tests and nothing written under Interaction yet");
        if (interactive(p) && ns < 3) hw4(at, `has ${ns === 0 ? "no state test" : some(ns, "1 state test", "state tests")} so far (homework 4 asks for three for an interactive piece)`);
      }
      if (tests.length > told) hw4("readers", "a reader test has nothing written yet");
      if (!told && (tests.length || pieces.some(interactive))) hw4("readers", "no reader test so far (homework 4 asks for one on your interactive pieces)");
      if (told && !revised) hw4("readers", "no reader test says what you revised yet (homework 4 asks you to revise at least one thing a test revealed)");
    }
  }

  // ---------------------------------------------------------------- 1. the characteristics of readers

  const chars = objs(sk.characteristics);
  const charById = Object.fromEntries(chars.map((c) => [c.id, c]));
  const positionsOf = (c) => objs(obj(charById[c]).spectrum).map((p) => p.id);
  if (!chars.length) err("characteristics", "at least one is needed");
  else if (!chars.some((c) => c.kind === "prior-knowledge")) err("characteristics", "one must be about prior knowledge");
  for (const c of chars) {
    const at = `characteristic \`${c.id}\``;
    if (!has(c.id)) noId("characteristics", "a characteristic");
    if (!has(c.name)) err(at, "has no name");
    if (!has(c.why)) err(at, "does not say why it matters for this dataset");
    if (objs(c.spectrum).length < 2) err(at, "its spectrum needs at least two positions");
    for (const p of objs(c.spectrum)) {
      if (!has(p.id)) noId(at, "a position");
      else if (!has(p.is)) err(at, `the position \`${flat(p.name) || p.id}\` is not described`);
    }
  }

  const routes = objs(sk.routes);
  const rules = objs(obj(sk.adaptation).rules);
  const links = objs(sk.links);
  // Two parts with one id cannot be told apart, here or in the studio.
  for (const [what, xs] of [["pieces", pieces], ["characteristics", chars], ["routes", routes], ["adaptation", rules]]) {
    const seen = new Set();
    for (const x of xs) {
      if (seen.has(String(x.id))) err(what, `two entries share the id \`${x.id}\`. Give each its own`);
      else if (has(x.id) && typeof x.id !== "string") err(what, `the id \`${x.id}\` must be written as text, in quotes`);
      seen.add(String(x.id));
    }
  }

  // ---------------------------------------------------------------- 3. routes

  if (!routes.length) err("routes", "at least one is needed");
  const served = {};
  // Every pair of pieces that follow each other on some route, once each.
  const pairs = [];
  const laid = [];
  for (const r of routes) {
    const at = `route \`${r.id}\``;
    if (!has(r.id)) noId("routes", "a route");
    if (!has(r.name)) err(at, "has no name");
    if (!has(r.why)) err(at, "does not say why it exists");
    const on = list(r.pieces).map(String);
    if (on.length < 2) err(at, "a route needs at least two pieces");
    for (const id of new Set(on)) {
      if (!pieceById[id]) err(at, `names an unknown piece \`${id}\``);
      if (on.filter((x) => x === id).length > 1) err(at, `has the piece \`${id}\` more than once`);
    }
    // A route serves readers at any positions the student names: one, several, or a
    // position on every characteristic. Nothing is required of the choice but that the
    // positions exist.
    const readers = Object.entries(obj(r.for)).flatMap(([c, ps]) => list(ps).map((pos) => [c, pos]));
    if (!readers.length) err(at, "does not say which readers it serves");
    for (const c of new Set(readers.map(([c]) => c))) if (!charById[c]) err(at, `serves readers by \`${c}\`, which is not one of the characteristics any more. Choose its readers again`);
    for (const [c, pos] of readers) {
      if (!charById[c]) continue;
      if (!positionsOf(c).includes(pos)) err(at, `serves readers at \`${pos}\`, which is not a position of ${flat(charById[c].name) || c} any more. Choose its readers again`);
      else (served[`${c}/${pos}`] ??= []).push(r.id);
    }
    const mine = on.slice(1).map((to, i) => ({ id: linkId(on[i], to), from: on[i], to }));
    for (const p of mine) if (!pairs.some((x) => x.id === p.id)) pairs.push({ ...p, route: r.id });
    laid.push({ id: r.id, pieces: on, pairs: mine });
  }
  const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
  for (const [i, r] of laid.entries()) if (r.pieces.length > 1 && laid.slice(0, i).some((x) => same(x.pieces, r.pieces))) flag(`route \`${r.id}\``, "has the same pieces in the same order as another route");
  const unused = pieces.filter((p) => !laid.some((r) => r.pieces.includes(p.id)));
  // Routes are the final project's, so that a piece is on none is said only for it.
  if (stage === "final") for (const p of unused) note(`piece \`${p.id}\``, "is on no route");
  // A piece on a route is justified in the terms of the two homeworks: its objective, as
  // the homework 2 sentence, and what it emphasizes, as in the homework 1 brief. What it
  // assumes of the reader is written too, and may be nothing, so it is never reported
  // as missing.
  const used = pieces.filter((p) => !unused.includes(p));
  for (const p of used) {
    if (!has(p.objective)) err(`piece \`${p.id}\``, "has no objective");
    if (!has(p.emphasis)) err(`piece \`${p.id}\``, "does not say what it emphasizes");
  }

  // ---------------------------------------------------------------- 2. links

  const linkOf = (from, to) => links.find((l) => l.from === from && l.to === to);
  for (const p of pairs) {
    const at = `link \`${p.id}\``, l = obj(linkOf(p.from, p.to));
    if (!has(l.type)) err(at, "does not name its kind of transition");
    else if (!TRANSITIONS.includes(l.type)) err(at, `has the transition \`${l.type}\`, which is not one of ${TRANSITIONS.join(", ")}`);
    if (!has(l.notices)) err(at, "does not say what the reader notices");
    if (!has(l.question)) err(at, "does not give the question it raises");
    else if (!String(l.question).trim().endsWith("?")) err(at, "the question should end with a question mark");
    if (!has(l.why)) err(at, "does not say why this transition suits this point in the route");
  }

  // ---------------------------------------------------------------- what a piece relies on
  //
  // A piece's Assumes names the pieces it relies on. A name counts when it is written as
  // the piece is named, or as its id. Every piece named is taken as needed, so a
  // sentence such as "it does not need X" is read as naming X. A person judges those.

  const quote = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const mentions = (t, q) => [q?.name, q?.id].some((n) => has(n) && new RegExp(`(^|[^A-Za-z0-9-])${quote(flat(n))}($|[^A-Za-z0-9-])`).test(t));
  const namesOf = (p) => { const t = flat(p.assumes); return !t ? [] : pieces.filter((q) => q.id !== p.id && mentions(t, q)).map((q) => q.id); };
  // The sentences of a piece's Assumes that name another piece.
  const saying = (p, n) => flat(pieceById[p]?.assumes).split(/(?<=\.)\s+/).filter((t) => mentions(t, pieceById[n])).join(" ");
  const names = Object.fromEntries(pieces.map((p) => [p.id, namesOf(p)]));
  const nameOf = (id) => flat(pieceById[id]?.name) || id;
  // For pieces met in this order, the ones that name a piece the reader has not seen by then.
  const unmetOn = (seq, seen = []) => seq.flatMap((id, i) => { const before = new Set([...seen, ...seq.slice(0, i)]); const miss = list(names[id]).filter((n) => !before.has(n)); return miss.length ? [{ piece: id, names: miss }] : []; });
  for (const r of laid) for (const u of unmetOn(r.pieces)) note(`piece \`${u.piece}\``, `its Assumes names ${u.names.map(nameOf).join(" and ")}, which ${u.names.length > 1 ? "are" : "is"} not before it on the route ${flat(routes.find((x) => x.id === r.id)?.name) || r.id}`);

  // ---------------------------------------------------------------- 5. adaptation rules

  // Every way the agent is steered is a rule. A rule is made on the map, on a piece, and
  // changes one of two things.
  //   at      the piece the rule is made on. A rule with none is for every piece.
  //   action  modify   the reader stays on their route, and the piece changes
  //           reroute  the piece stays as it is, and what comes after it changes
  // Either can be left as a suggestion, where the agent may do it and the words say
  // when, or wired:
  //   shows   modify: a piece adapted by hand that is shown in its place
  //   to      reroute: the piece that comes next, on `route`. `back: true` brings the
  //           reader back to where they were afterwards. `shows` names a piece adapted
  //           by hand that is shown in place of the piece they land on.
  //   fill    how the agent makes up, on the fly, for each piece the reader has not
  //           seen that the pieces ahead rely on
  //   rule    in the student's own words: when the rule applies, and why
  // What the rule does is read from the fields above, and never from its words. The words
  // are read only for how long they are, and for two rules that say the same.
  const routeById = Object.fromEntries(laid.map((r) => [r.id, r]));
  const given = (v) => (has(v) ? String(v) : null);
  const readRule = (r) => { const go = r.action === "reroute";
    return { id: r.id, action: ACTIONS.includes(r.action) ? r.action : null, at: given(r.at), piece: r.action === "modify" ? given(r.at) : null,
      to: go ? given(r.to) : null, route: go ? given(r.route) : null, back: go && (r.back === true || r.back === "yes"), shows: go || r.action === "modify" ? given(r.shows) : null, fill: obj(r.fill) }; };
  const reads = Object.fromEntries(rules.filter((r) => has(r.id)).map((r) => [r.id, readRule(r)]));
  if (rules.length < 2) err("adaptation", `write at least two rules (found ${rules.length})`);
  for (const r of rules) {
    const at = `adaptation rule \`${r.id}\``, x = readRule(r);
    if (!has(r.id)) noId("adaptation", "a rule");
    if (!has(r.action)) err(at, "does not say what the agent changes");
    else if (!x.action) err(at, `has the action \`${r.action}\`, which is not one of ${ACTIONS.join(" and ")}. A rule changes a piece (modify) or what comes next (reroute)`);
    if (x.at && !pieceById[x.at]) err(at, `is made on an unknown piece \`${x.at}\``);
    if (x.action === "reroute" && !x.at) err(at, "is not made on a piece");
    if (x.to && !pieceById[x.to]) err(at, `goes to an unknown piece \`${x.to}\``);
    else if (x.to && x.to === x.at) err(at, "goes to the piece it is made on");
    if (x.shows && !pieceById[x.shows]) err(at, `shows an unknown piece \`${x.shows}\``);
    if (!has(r.rule)) err(at, "does not say when it applies and why");
  }

  // ---------------------------------------------------------------- what each rule does to the routes
  //
  // A reroute is an arrow from one piece to another. Where it lands says what it does:
  //   skip    later on the same route, so the pieces between are left out
  //   back    earlier on the same route, so the reader meets a piece again
  //   cross   on another route, or on none, and the reader carries on from there
  //   detour  anywhere, and then back to the piece that would have come next
  // For each, list what the agent, or the student ahead of time, has to make good: the
  // link between the two pieces, and each piece the reader has not seen that the piece
  // they land on, or the pieces after it, rely on. Nothing here blocks a rule.

  const complete = (l) => TRANSITIONS.includes(l.type) && has(l.notices) && has(l.question) && has(l.why);
  const pairState = (from, to) => { const l = linkOf(from, to); return { id: linkId(from, to), from, to, link: !l ? "none" : complete(l) ? "written" : "started" }; };
  // What a reader who has seen `seen` lacks when shown `as` in the place of `first`, and
  // then the pieces in `rest`. One entry for each piece they have not seen that is relied
  // on, with the pieces that rely on it, what those say, and whether the rule tells the
  // agent how to make up for it.
  function gapsOf(r, first, as, rest, seen) {
    const miss = new Map(), add = (by, n) => miss.set(n, [...(miss.get(n) ?? []), by]), had = new Set([...seen, first, as]);
    for (const n of list(names[as])) if (!had.has(n)) add(as, n);
    for (const id of rest) { for (const n of list(names[id])) if (!had.has(n)) add(id, n); had.add(id); }
    return [...miss].map(([missing, by]) => ({ missing, by, says: by.map((p) => ({ piece: p, text: saying(p, missing) })), filled: has(r.fill[missing]) }));
  }
  function effect(r) {
    const A = r.at, B = r.to, cases = [];
    // A piece changed by hand: the adapted piece shown in its place is checked against what the reader has seen by then.
    if (r.action === "modify" && pieceById[A] && pieceById[r.shows]) for (const x of laid.filter((x) => x.pieces.includes(A)))
      cases.push({ route: x.id, kind: "swap", shown: r.shows, skipped: [], pairs: [], gaps: gapsOf(r, A, r.shows, [], x.pieces.slice(0, x.pieces.indexOf(A))) });
    if (r.action === "reroute" && pieceById[A] && pieceById[B] && A !== B) {
      const shown = pieceById[r.shows] ? r.shows : B, from = laid.filter((x) => x.pieces.includes(A));
      for (const x of from.length ? from : [{ id: null, pieces: [A] }]) {
        const i = x.pieces.indexOf(A), j = x.pieces.indexOf(B), seen = x.pieces.slice(0, i + 1), next = x.pieces[i + 1] ?? null;
        // Where the reader carries on from, when they do not come back.
        const T = j >= 0 ? x : (routeById[r.route]?.pieces.includes(B) ? routeById[r.route] : laid.find((y) => y.pieces.includes(B))) ?? null, k = T ? T.pieces.indexOf(B) : -1;
        // The piece that already comes next, shown as itself, changes nothing, whether or not the reader is said to come back.
        if (j === i + 1 && shown === B) continue;
        else if (r.back) cases.push({ route: x.id, kind: "detour", entry: B, shown, next, skipped: [], pairs: [pairState(A, shown), ...(next ? [pairState(shown, next)] : [])], gaps: gapsOf(r, B, shown, [], seen) });
        else cases.push({ route: x.id, kind: j > i ? "skip" : j >= 0 ? "back" : "cross", entry: B, shown, onto: T?.id ?? null, skipped: j > i ? x.pieces.slice(i + 1, j) : [],
          pairs: [pairState(A, shown)], gaps: j >= 0 && j < i ? [] : gapsOf(r, B, shown, T ? T.pieces.slice(k + 1) : [], seen) });
      }
    }
    return { action: r.action, at: A, cases };
  }
  const effects = Object.fromEntries(Object.values(reads).map((r) => [r.id, effect(r)]));
  // The pieces a wired rule sends a reader to. A piece on no route is still met that way.
  const landed = new Set(rules.flatMap((r) => [r.to, r.shows]).filter(has).map(String));
  for (const r of rules) {
    const e = effects[r.id], at = `adaptation rule \`${r.id}\``, x = reads[r.id];
    if (x?.action === "reroute" && x.to && pieceById[x.to] && !e.cases.length) note(at, "goes to the piece that already comes next, so it changes nothing");
    // A rule that no reader reaches, or that goes to a route that is gone, does nothing as it
    // stands. It is listed to look at again, with what to do about it.
    if (x?.route && !routeById[x.route]) flag(at, `goes to the route \`${x.route}\`, which is no longer in the story. Open the rule and choose again where it goes, or delete the rule`);
    if (x?.at && pieceById[x.at] && unused.some((p) => p.id === x.at) && !landed.has(x.at)) flag(at, `is made on ${nameOf(x.at)}, which is on no route, so no reader meets it there. Put the piece on a route, or delete the rule`);
    if (!e?.cases.length) continue;
    const open = new Set(e.cases.flatMap((c) => c.gaps.filter((g) => !g.filled).map((g) => g.missing))).size;
    const k = new Set(e.cases.flatMap((c) => c.pairs.filter((p) => p.link !== "written").map((p) => p.id))).size;
    if (open) note(at, `relies on ${open === 1 ? "a piece" : `${open} pieces`} the reader will not have seen, and does not say how the agent makes up for ${open === 1 ? "it" : "them"}`);
    // The agent does not write a link. One that is left unwritten is a reminder to the student, and nothing more.
    if (k) note(at, `puts together ${k === 1 ? "two pieces that have no link yet. Open the rule and write that link, because the agent does not write one" : `${k} pairs of pieces that have no link yet. Open the rule and write those links, because the agent does not write them`}`);
  }
  // A link is used when its two pieces follow each other on a route, or when a rule brings them together.
  const brought = new Set(Object.values(effects).flatMap((e) => e.cases.flatMap((c) => c.pairs.map((p) => p.id))));
  for (const l of links) if (!pairs.some((p) => p.from === l.from && p.to === l.to) && !brought.has(linkId(l.from, l.to))) note(`link \`${linkId(l.from, l.to)}\``, "joins two pieces that no route and no rule brings together, so it is not used");

  // ---------------------------------------------------------------- 4. fallback policy

  const fb = obj(sk.fallback);
  // The policy covers what the rules cannot: an ask no rule fits, and an action that
  // cannot be done. What the agent may do is written as rules, not here.
  if (has(fb.decline_when) && !Array.isArray(fb.decline_when)) err("fallback", "\"It declines when\" is written in skeleton.yaml as one line of text. Write it as a list, each ask on a line of its own that starts with a dash");
  else if (!list(fb.decline_when).length) err("fallback", "does not say when the agent declines");
  if (!has(fb.instead)) err("fallback", "does not say what the agent does instead");
  if (fb.may !== undefined) note("fallback", "still lists actions under `may`. What the agent may do is written as adaptation rules now, so the list is not used");
  const asks = objs(sk.tests);
  const asked = asks.filter((q) => has(q.at) && has(q.ask));
  // Whether the agent answered an ask, as written: yes, partly or no. A bare true or false in the file is read as yes or no.
  const answered = (q) => (q.ok === true ? "yes" : q.ok === false ? "no" : has(q.ok) ? String(q.ok).trim() : "");
  const count = (n) => `${n === 0 ? "no" : n} test ask${n === 1 ? "" : "s"}`;
  // An ask counts once it has both its piece and its words. One that is started and lacks either is said so below.
  if (stage !== "hw3" && asked.length < 5) note("tests", asks.length > asked.length ? `${asked.length === 0 ? "no test ask has" : asked.length === 1 ? "only 1 test ask has" : `only ${asked.length} test asks have`} both its piece and its ask so far (the rubric asks for about five)` : `${count(asked.length)} so far (the rubric asks for about five)`);
  // An ask is named by its place in the list, as the page numbers it.
  for (const [i, q] of asks.entries()) {
    const which = `test ask ${i + 1}`;
    if (!has(q.at)) err("tests", `${which} does not say which piece the reader is on`);
    else if (!pieceById[q.at]) err("tests", `${which} is asked on \`${q.at}\`, which is not a piece of the story any more. Choose the piece again`);
    if (!has(q.ask)) err("tests", `${which} has no ask written`);
    if (has(q.did) && !DID.includes(q.did)) err("tests", `${which} records \`${q.did}\` as what the agent did, which is not one of ${DID.join(", ")}`);
    if (answered(q) && !OK.includes(answered(q))) err("tests", `${which} has \`${q.ok}\` under "did it answer?", which is not one of ${OK.join(", ")}`);
  }
  // A result has two parts. What the agent did is recorded from Test. Whether that answered
  // the ask is the student's own judgement, chosen in the box the page labels "did it answer?".
  const ran = asked.filter((q) => has(q.did) && answered(q));
  // What each ask still lacks, by its number on the page and the name of the box.
  const numbers = (qs) => { const ns = qs.map((q) => asks.indexOf(q) + 1); return `test ask${ns.length > 1 ? "s" : ""} ${ns.length > 1 ? `${ns.slice(0, -1).join(", ")} and ${ns.at(-1)}` : ns[0]}`; };
  const untried = asked.filter((q) => !has(q.did) && !answered(q)), unjudged = asked.filter((q) => has(q.did) && !answered(q)), undone = asked.filter((q) => !has(q.did) && answered(q));
  const lacking = [
    untried.length ? `${numbers(untried)} ${untried.length > 1 ? "are" : "is"} not tried yet` : "",
    unjudged.length ? `${numbers(unjudged)} still ${unjudged.length > 1 ? "need" : "needs"} "did it answer?" chosen` : "",
    undone.length ? `${numbers(undone)} still ${undone.length > 1 ? "need" : "needs"} what the agent did` : "",
  ].filter(Boolean).join("; ");
  if (asked.length && ran.length < asked.length) note("tests", `${asked.length - ran.length} of ${count(asked.length)} ${asked.length - ran.length === 1 ? "has" : "have"} no full result yet: ${lacking}`);
  const failed = ran.filter((q) => answered(q) !== "yes");
  for (const q of failed) if (!has(q.note)) flag("tests", `the ask "${flat(q.ask)}" was not fully answered and has no note on what happened`);
  if (asked.length >= 5 && ran.length === asked.length && !failed.length) flag("tests", "no failure is recorded, which a grader will question");

  // Writing that is too short to be an argument, or pasted into more than one place.
  const prose = [];
  // Each is named by the label of its box on the page.
  const QUESTION = "The question it raises";
  for (const c of chars) prose.push([`characteristic \`${c.id}\``, "Why it matters for this dataset", c.why]);
  for (const r of routes) prose.push([`route \`${r.id}\``, "Why it exists", r.why]);
  for (const p of used) prose.push([`piece \`${p.id}\``, "objective", p.objective], [`piece \`${p.id}\``, "emphasis", p.emphasis]);
  for (const p of pairs) { const l = obj(linkOf(p.from, p.to)); prose.push([`link \`${p.id}\``, "What the reader notices", l.notices], [`link \`${p.id}\``, QUESTION, l.question], [`link \`${p.id}\``, "Why this transition", l.why]); }
  for (const r of rules) prose.push([`adaptation rule \`${r.id}\``, "When, and why", r.rule]);
  const box = (what) => (/^[A-Z]/.test(what) ? `"${what}"` : what);
  const words = (v) => String(v ?? "").trim().split(/\s+/).filter(Boolean).length;
  const bag = (v) => new Set(String(v ?? "").toLowerCase().match(/[a-z0-9]{3,}/g) ?? []);
  const alike = (a, b) => { const both = [...a].filter((w) => b.has(w)).length; return both / (a.size + b.size - both || 1); };
  const seenText = [];
  for (const [where, what, v] of prose) {
    if (!has(v)) continue;
    const mine = bag(v), twin = words(v) >= 4 && seenText.find((t) => !(t.where === where && t.what === what) && t.bag.size >= 3 && alike(mine, t.bag) >= (Math.min(mine.size, t.bag.size) <= 8 ? 0.6 : 0.8));
    if (words(v) < 4) flag(where, `its ${box(what)} is ${words(v) === 1 ? "one word" : `${words(v)} words`}, which ${what === QUESTION ? "is short for a question a reader would ask" : "reads as a topic and not an argument"}`);
    else if (twin) flag(where, `its ${box(what)} is the same, or nearly, as the ${box(twin.what)} of ${twin.where.replace(/`/g, "")}`);
    seenText.push({ where, what, bag: mine });
  }

  // ---------------------------------------------------------------- where the story stands on the rubric
  //
  // One line for each thing the tool holds for a criterion. `checked` means this script
  // verified it, `written` means it is there and a person judges it, and `missing` means
  // it is not there. `open` is the part to write it in.

  const all = (xs, test) => xs.length > 0 && xs.every(test);
  const first = (kind, xs, test) => { const x = xs.find((v) => !test(v)) ?? xs[0]; return x ? { kind, id: x.id } : { kind: "start" }; };
  const line = (text, state, open, say) => ({ text, state, open, ...(say ? { say } : {}) });
  const st = (present, checked = false) => (present ? (checked ? "checked" : "written") : "missing");
  const charOk = (c) => has(c.name) && has(c.why) && objs(c.spectrum).length >= 2 && objs(c.spectrum).every((p) => has(p.is));
  // A characteristic no route names shapes nothing in the story.
  const inUse = (c) => positionsOf(c.id).some((pos) => served[`${c.id}/${pos}`]);
  const linked = (p) => complete(obj(linkOf(p.from, p.to)));
  const routeOk = (r) => has(r.name) && list(r.pieces).length >= 2 && Object.values(obj(r.for)).some((ps) => list(ps).length) && has(r.why);
  const onRoute = pieces.filter((p) => laid.some((r) => r.pieces.includes(p.id)));
  const ruleOk = (r) => !problems.some((p) => p.kind === "adaptation rule" && p.id === r.id);
  const unlinked = pairs.find((p) => !linked(p));
  const justified = (p) => has(p.objective) && has(p.emphasis);
  const unjustified = used.find((p) => !justified(p));
  const rubric = [
    { n: 1, name: "Audience characteristics", lines: [
      line("Each way readers differ has a name, a reason it matters for this dataset, and at least two positions", st(all(chars, charOk)), first("characteristic", chars, charOk)),
      line("Each characteristic has a position that some route serves", st(all(chars, inUse), true), first("characteristic", chars, inUse), chars.length && !all(chars, inUse) ? "a characteristic is named by no route" : null),
    ] },
    { n: 2, name: "Branch reasoning", lines: [
      line("Every piece on a route has its objective and what it emphasizes", st(all(used, justified)), unjustified ? { kind: "just", id: unjustified.id, route: laid.find((r) => r.pieces.includes(unjustified.id))?.id } : routes[0] ? { kind: "route", id: routes[0].id } : { kind: "start" }),
      line("Every two pieces that follow each other on a route have a link: its kind of transition, what the reader notices, the question it raises, and why", st(all(pairs, linked)), unlinked ? { kind: "link", id: unlinked.id, route: unlinked.route } : routes[0] ? { kind: "route", id: routes[0].id } : { kind: "start" }),
    ] },
    { n: 3, name: "Destinations", lines: [
      line("Every route has its pieces in order, the positions of the readers it serves, and why it exists", st(all(routes, routeOk)), first("route", routes, routeOk)),
      line("Every piece on a route has its file in the pieces folder", st(all(onRoute, (p) => pages[p.id]), true), first("piece", onRoute, (p) => pages[p.id])),
    ] },
    { n: 4, name: "Fallback policy", lines: [
      line("The policy says when the agent declines and what it does instead", st(list(fb.decline_when).length > 0 && has(fb.instead)), { kind: "fallback" }),
      line("About five test asks are written", st(asked.length >= 5, true), { kind: "fallback" }),
      line("Each test ask has its result: what the agent did, and \"did it answer?\"", st(all(asked, (q) => ran.includes(q))), { kind: "fallback" }, asked.length && lacking ? lacking : null),
    ] },
    { n: 5, name: "Adaptation rules", lines: [
      line("At least two rules, each saying what the agent changes, and when and why in your words", st(rules.length >= 2 && all(rules, ruleOk)), first("rule", rules, ruleOk)),
    ] },
  ];

  // Each flag is filed under the criterion it bears on, so it is read beside that criterion.
  const critOf = (p) => (["characteristic", "characteristics"].includes(p.kind) ? 1 : p.kind === "link" || (p.kind === "piece" && /objective|emphasis/.test(p.msg)) ? 2
    : ["route", "routes", "piece", "pieces"].includes(p.kind) ? 3 : ["fallback", "tests"].includes(p.kind) ? 4
    : ["adaptation rule", "adaptation"].includes(p.kind) ? 5 : 0);
  for (const c of rubric) c.flags = notes.filter((p) => p.flag && critOf(p) === c.n);
  // A test ask that repeats a link's own question tests nothing off the routes.
  for (const q of asked) { const twin = links.find((l) => has(l.question) && alike(bag(q.ask), bag(l.question)) >= 0.8); if (twin) rubric[3].flags.push(entry("tests", `the ask "${flat(q.ask)}" is the question of a link, so the routes already cover it`)); }

  // The same thing found twice is said once.
  const once = (xs) => xs.filter((x, i) => xs.findIndex((y) => y.where === x.where && y.msg === x.msg) === i);
  return { skeleton: sk, stage, ask, shown: pieces.map((p) => String(p.id)), planned: pieces.filter(planned).map((p) => String(p.id)), problems: once(problems), notes: once(notes), rubric, pages, version, versions, forms, mains, urls, partOf: Object.fromEntries(onDisk.parts.map((p) => [p.id, p.of])), routes: laid, served, names, reads, effects };
}

// The folders under `root` that hold a skeleton.
export function stories(root) {
  return fs.readdirSync(root, { withFileTypes: true })
    .filter((d) => d.isDirectory() && fs.existsSync(path.join(root, d.name, "skeleton.yaml")))
    .map((d) => d.name);
}
