// The openings of a story, and the new piece that follows each of them, for homeworks 3 and 4.
//
// Homework 3 asks for two openings, and each is written before its piece exists. So a story
// has two from the start, named Opening A and Opening B, and an opening waits for its file. The
// student saves the file in the pieces folder under any name, and the opening it belongs to
// takes the file's id and name.
//
// Homework 4 adds one new piece after each opening, for the same audience. An opening and what
// follows it are a route. So a story that is put on homework 4 is given two routes, each with
// its new piece, named New piece A and New piece B, and they wait for their files the same way.
//
// An opening or a new piece is an entry of `pieces` in skeleton.yaml. One that waits has
// planned: true. Which of them a new file belongs to is decided here only when there is no
// doubt. Otherwise the student chooses on the page.
//
// None of this is done for the final project.

import YAML from "yaml";
import { edit } from "./edit.mjs";
import { idOf } from "./pieces.mjs";

// How many openings homework 3 asks for, and how many routes homework 4 does.
export const OPENINGS = 2;

const list = (v) => (Array.isArray(v) ? v : []);
const objs = (v) => list(v).filter((x) => x && typeof x === "object");
const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
const has = (v) => (typeof v === "string" ? v.trim().length > 0 : v !== undefined && v !== null);
const flat = (s) => String(s ?? "").replace(/\s+/g, " ").trim();
// Whether any words are written in a value, however deep. A tick or an empty card is not writing.
const words = (v) => (typeof v === "string" ? v.trim().length > 0 : Array.isArray(v) ? v.some(words) : !!v && typeof v === "object" && Object.values(v).some(words));

export const waits = (p) => p.planned === true || p.planned === "yes";
export const written = (p) => Object.entries(p).some(([k, v]) => !["id", "name", "planned", "pieces"].includes(k) && words(v));
// Reading the same text again gives the same story, so the last one read is kept. Nothing here changes what it returns.
let last = [null, null];
const parse = (text) => { if (last[0] !== text) last = [text, obj(YAML.parse(text))]; return last[1]; };
const entries = (text) => objs(parse(text).pieces).filter((p) => has(p.id));
// A name the studio gave: the one that goes with the id. A name the student typed is kept.
const given = (p) => !has(p.name) || idOf(String(p.name)) === String(p.id);
// The names the studio gives before there is a file: Opening A to an opening, New piece A to the piece after it, and Route A.
const OPENING = "Opening", NEW = "New piece", ROUTE = "Route";
const letter = (n) => (n <= 26 ? String.fromCharCode(64 + n) : String(n));
// The ids that go with these names, with a letter or a number. `piece-1` counts as an opening too.
const GIVEN = { [OPENING]: /^(?:opening-[a-z]|(?:opening|piece)-\d+)$/, [NEW]: /^new-piece-(?:[a-z]|\d+)$/, [ROUTE]: /^route-(?:[a-z]|\d+)$/ };
// The first name of one kind that is not taken, counting from `n`.
function freeName(taken, n, kind = OPENING) { const name = () => `${kind} ${letter(n)}`; while (taken.has(idOf(name()))) n++; return { id: idOf(name()), name: name() }; }
const isGiven = (p, kind) => given(p) && GIVEN[kind].test(String(p.id));

// The routes with a piece of the story on them, each with its place in the file and its pieces in order.
export function routesOf(sk) {
  const known = new Set(objs(sk.pieces).map((p) => String(p.id)));
  return list(sk.routes).map((r, at) => ({ at, route: obj(r), ids: [...new Set(list(obj(r).pieces).map(String))].filter((id) => known.has(id)) })).filter((r) => r.ids.length);
}
// The pieces that follow another on a route. Every other piece is an opening, and so is one that follows on one route and starts another.
export function followers(sk) {
  const all = routesOf(sk), starts = new Set(all.map((r) => r.ids[0]));
  return new Set(all.flatMap((r) => r.ids.slice(1)).filter((id) => !starts.has(id)));
}

// Changes every place in the story that names one piece, so that it names another.
function refer(text, from, to) {
  const sk = parse(text), set = (path, value) => { text = edit(text, { op: "set", path, value }); };
  for (const [i, r] of list(sk.routes).entries()) if (list(r?.pieces).map(String).includes(from)) set(["routes", i, "pieces"], r.pieces.map((id) => (String(id) === from ? to : id)));
  for (const [i, l] of list(sk.links).entries()) {
    const ends = [l?.from, l?.to].map(String);
    if (!ends.includes(from)) continue;
    for (const k of ["from", "to"]) if (String(l[k]) === from) set(["links", i, k], to);
    // The page finds a link by the id made of its two pieces.
    if (l.id === ends.join("--")) set(["links", i, "id"], ends.map((x) => (x === from ? to : x)).join("--"));
  }
  for (const [i, r] of list(obj(sk.adaptation).rules).entries()) for (const k of ["at", "to", "shows"]) if (String(r?.[k]) === from) set(["adaptation", "rules", i, k], to);
  for (const [i, t] of list(sk.tests).entries()) if (String(t?.at) === from) set(["tests", i, "at"], to);
  return text;
}
// Changes the id of a piece, and every place in the story that names the piece by it.
const rename = (text, from, to) => (from === to ? text : edit(refer(text, from, to), { op: "set", path: ["pieces", `#${from}`, "id"], value: to }));

// Gives a file to a piece that waits for one. `file` is { id, title }, as lib/pieces.mjs lists it.
// For homework 4 it may be the file of a piece on no route, which then has an entry of its own.
export function give(text, from, file, hw4 = false) {
  const at = (id) => entries(text).find((x) => String(x.id) === id), p = at(from), q = from === file.id ? null : at(file.id);
  if (!p) throw new Error("That piece is no longer in the story.");
  if (q) {
    if (!hw4 || !waits(p) || routesOf(parse(text)).some((r) => r.ids.includes(file.id))) throw new Error("That file is already a piece of the story.");
    const out = (id) => { text = edit(text, { op: "remove", path: ["pieces", `#${id}`] }); }, bare = !written(p) && given(p);
    // The entry with something written in it is the one that is kept. When both have, the file's own
    // goes on the route, and the other waits on no route, so that nothing written is lost.
    if (bare || written(q)) { text = refer(text, from, file.id); if (bare) out(from); return text; }
    out(file.id);
    if (!given(q)) file = { ...file, title: q.name };
  }
  if (given(p)) text = edit(text, { op: "set", path: ["pieces", `#${from}`, "name"], value: file.title });
  text = rename(text, from, file.id);
  return p.planned === undefined ? text : edit(text, { op: "remove", path: ["pieces", `#${file.id}`, "planned"] });
}

// Arranges the pieces around the files that are in the folder. `onDisk` is what `scan` of
// lib/pieces.mjs returns. Returns { text, gave, ask }: the file's new text, which pieces
// were given which file, as { from, to, title }, and the files the student has to place.
// For homework 3 only the openings are filled. A piece that follows another belongs to homework 4.
export function arrange(text, onDisk, hw4 = false) {
  const on = new Set(onDisk.pieces.map((f) => f.id)), part = new Set(onDisk.parts.map((p) => p.id)), gave = [], lost = [];
  const change = (op, path, value) => { text = edit(text, { op, path, value }); };
  const taken = () => new Set([...entries(text).map((p) => String(p.id)), ...on, ...part]);
  const openings = (inPlay) => { const later = followers(parse(text)); return entries(text).filter((p) => !later.has(String(p.id)) && inPlay(p)); };
  // A route written by hand may name a piece that is not listed. The piece is listed first, so that the route is not given it twice, or another in its place.
  if (hw4) for (const id of new Set(objs(parse(text).routes).flatMap((r) => list(r.pieces).filter(has).map(String)))) if (!entries(text).some((p) => String(p.id) === id)) {
    const f = onDisk.pieces.find((x) => x.id === id);
    change("add", ["pieces"], f ? { id, name: f.title } : { id, planned: true });
  }
  const shown = (p) => on.has(String(p.id)) || waits(p), routed = new Map(routesOf(parse(text)).flatMap((r, n) => r.ids.map((id, k) => [id, { n, k }])));
  for (const [i, p] of entries(text).entries()) {
    const id = String(p.id), at = ["pieces", `#${id}`];
    if (on.has(id)) { if (p.planned !== undefined) change("remove", [...at, "planned"]); continue; }
    // A piece whose file is gone waits for one again, so what was written about it stays in
    // view. That is what happens when a file is renamed. One with nothing written goes, unless it is
    // on a route or homework 3 would be left with fewer than its two openings. One that was taken off the page has
    // planned: false. One that waits is left as it is, unless a file that another piece imports has its id.
    const kept = (q) => written(q) || routed.has(String(q.id));
    if (waits(p) ? part.has(id) : p.planned === undefined && (kept(p) || (!hw4 && openings((q) => shown(q) || (q.planned === undefined && kept(q))).length < OPENINGS))) {
      change("set", [...at, "planned"], true);
      if (!part.has(id)) lost.push(id);
      // Its file may still be there as a part of another piece. The piece then needs an id of its own.
      if (part.has(id)) { const place = routed.get(id), next = place?.k ? freeName(taken(), place.n + 1, NEW) : freeName(taken(), i + 1); if (given(p)) change("set", [...at, "name"], next.name); text = rename(text, id, next.id); gave.push({ from: id, to: next.id, title: next.name }); }
    }
  }
  if (hw4) {
    // Two openings each start a route. A route is made for one that has none, and the opening too when it is missing.
    const sk = parse(text), made = routesOf(sk), used = new Set(made.flatMap((r) => r.ids)), free = entries(text).filter((p) => shown(p) && !used.has(String(p.id))).map((p) => String(p.id));
    const names = new Set(objs(sk.routes).map((r) => String(r.id))), [one, two] = [["route-a", "route-1"], ["route-b", "route-2"]].map((ids) => ids.some((id) => names.has(id))), place = (id) => entries(text).findIndex((p) => String(p.id) === id);
    for (let n = made.length + 1; n <= OPENINGS; n++) {
      const lone = made.length === 1 && two && !one, next = freeName(taken(), lone ? 1 : n), id = free.shift() ?? next.id;
      if (id === next.id) change("add", ["pieces"], { ...next, planned: true });
      // The route of the first opening comes first, also when the route of the other one is there already, unless that one is Route A.
      const first = lone || (made.length === 1 && !one && place(id) < place(made[0].ids[0])), route = { ...freeName(names, first ? 1 : n, ROUTE), pieces: [id], for: {}, why: "", critiques: [] };
      names.add(route.id);
      change("add", ["routes"], first ? made[0].route : route);
      if (first) change("set", ["routes", made[0].at], route);
    }
    // Each of them has a new piece after its opening. What the student made longer is left as it is.
    for (const [n, r] of routesOf(parse(text)).slice(0, OPENINGS).entries()) {
      const next = freeName(taken(), n + 1, NEW), [a, b] = r.ids.map((id) => entries(text).find((p) => String(p.id) === id));
      if (!b) { change("add", ["pieces"], { ...next, planned: true }); change("set", ["routes", r.at, "pieces"], [...r.route.pieces, next.id]); }
    }
    text = oneAudience(text);
  }
  const later = followers(parse(text)), listed = new Set(entries(text).map((p) => String(p.id))), fresh = onDisk.pieces.filter((f) => !listed.has(f.id));
  const waiting = entries(text).filter((p) => waits(p) && !on.has(String(p.id)) && (hw4 || !later.has(String(p.id)))), told = waiting.filter(written);
  // One file gone and one new, both at once, is a file that was renamed. With nothing written about
  // its piece yet, there is nothing to ask, and the piece takes the new name. A new piece of homework 4
  // keeps its file that way under homework 3 too, where it is not shown.
  const same = lost.length === 1 && fresh.length === 1 ? entries(text).find((p) => String(p.id) === lost[0] && (!written(p) || (!hw4 && later.has(lost[0])))) : null;
  // For homework 4, the student says which route each new file is for. Only one that was renamed goes back to its piece by
  // itself, when no other piece waits. For homework 3, with nothing written yet, the files go to the openings in order, and one
  // new file goes to the one opening that is written and waits. In any other case it takes the student to tell.
  const pairs = same ? [[same, fresh[0]]] : hw4 ? (lost.length && waiting.length === 1 && fresh.length === 1 ? [[waiting[0], fresh[0]]] : [])
    : !told.length ? waiting.map((p, i) => [p, fresh[i]]).filter(([, f]) => f) : told.length === 1 && fresh.length === 1 ? [[told[0], fresh[0]]] : [];
  const ask = waiting.length && !pairs.length ? fresh : [];
  for (const [p, f] of pairs) { text = give(text, String(p.id), f); gave.push({ from: String(p.id), to: f.id, title: f.title }); }
  for (const f of fresh) if (!ask.includes(f) && !pairs.some(([, x]) => x === f)) change("add", ["pieces"], { id: f.id, name: f.title });
  if (!hw4) for (let n = openings(shown).length; n < OPENINGS; n++) change("add", ["pieces"], { ...freeName(taken(), n + 1), planned: true });
  return { text, gave, ask: ask.map((f) => ({ id: f.id, name: f.file.replace(/^pieces\//, ""), title: f.title })) };
}

// The new piece of a route is for the opening's audience, which homeworks 3 and 4 keep with the opening alone, so that there
// is one to change. In the final project the new piece has it too. While the two are the same, it is taken out again.
export function oneAudience(text) {
  const later = followers(parse(text));
  for (const { ids } of routesOf(parse(text)).filter((r) => r.ids.length === 2 && later.has(r.ids[1]))) {
    const [a, b] = ids.map((id) => flat(entries(text).find((p) => String(p.id) === id).audience));
    if (b && a === b) text = edit(text, { op: "remove", path: ["pieces", `#${ids[1]}`, "audience"] });
  }
  return text;
}

// For when a story leaves homework 3 or 4 for `to`: takes out what the studio started and nobody
// used. Put back on that homework, the story has it again.
export function leave(text, to) {
  const change = (op, path, value) => { text = edit(text, { op, path, value }); }, entry = (id) => entries(text).find((p) => String(p.id) === id);
  const named = (id, ...parts) => JSON.stringify(parts).includes(JSON.stringify(id));
  // A new piece that still waits with nothing written goes. So does a route that is then an opening alone, when nothing is
  // written about it. That route is kept for the final project, and while the story has a third one, unless its opening is one
  // that was never used. From the last to the first, so that the places of those still to go stay the same.
  for (const r of routesOf(parse(text)).reverse()) {
    const sk = parse(text), others = [sk.links, sk.adaptation, sk.tests], id = r.ids[1], p = r.ids.length === 2 ? entry(id) : null;
    const spare = !!p && waits(p) && !written(p) && isGiven(p, NEW) && !named(id, others, list(sk.routes).filter((_, i) => i !== r.at));
    if (spare) { change("set", ["routes", r.at, "pieces"], r.route.pieces.filter((x) => String(x) !== id)); change("remove", ["pieces", `#${id}`]); }
    const first = entry(r.ids[0]), unused = waits(first) && !written(first) && isGiven(first, OPENING);
    if (((to !== "final" && routesOf(sk).length <= OPENINGS) || unused) && r.ids.length - (spare ? 1 : 0) === 1 && isGiven(r.route, ROUTE) && !written(r.route) && !named(String(r.route.id), others)) change("remove", ["routes", r.at]);
  }
  if (to !== "final") return text;
  // In the final project every piece has an audience of its own. One that has none yet starts with its opening's.
  const later = followers(parse(text));
  for (const r of routesOf(parse(text))) { const { audience } = entry(r.ids[0]); if (has(audience)) for (const id of r.ids.slice(1)) if (later.has(id) && !has(entry(id).audience)) change("set", ["pieces", `#${id}`, "audience"], audience); }
  // The openings it was started with go too, when they still wait, have nothing written, and are used nowhere. One that has a used
  // opening after it stays, because the place of an opening gives it its letter: what is written under Opening B stays under Opening B.
  const sk = parse(text), spare = (p) => waits(p) && !written(p) && isGiven(p, OPENING) && !named(String(p.id), sk.routes, sk.links, sk.adaptation, sk.tests);
  for (const [i, p] of [...list(sk.pieces).entries()].reverse()) {
    if (spare(obj(p))) change("remove", ["pieces", i]);
    else if (!later.has(String(obj(p).id)) && obj(p).planned !== false) break;
  }
  return text;
}

// For when a story is put on homework 4: a file that was saved before that is listed as a piece already, beyond the two
// openings, and nobody was asked which route it is for. While nothing is written about it, it is taken off the list here,
// and `arrange` then asks about it as about a new file. Once a story has routes, the student has been asked.
export function unplaced(text, onDisk) {
  const sk = parse(text), on = new Set(onDisk.pieces.map((f) => f.id)), used = JSON.stringify([sk.links, sk.adaptation, sk.tests]);
  if (routesOf(sk).length) return text;
  for (const p of entries(text).filter((x) => on.has(String(x.id)) || waits(x) || (x.planned === undefined && written(x))).slice(OPENINGS)) if (p.planned === undefined && !written(p) && given(p) && !used.includes(JSON.stringify(String(p.id)))) text = edit(text, { op: "remove", path: ["pieces", `#${p.id}`] });
  return text;
}

// Moves the file of one piece to another. When the other has a file as well, the two trade
// places. What is written stays where it is, and so do the routes: only the files change pieces.
export function move(text, id, to, onDisk) {
  const on = new Set(onDisk.pieces.map((f) => f.id)), all = entries(text), shown = all.filter((p) => on.has(String(p.id)) || waits(p));
  const a = shown.find((p) => String(p.id) === id), b = shown.find((p) => String(p.id) === to);
  if (!a || !b || a === b || !on.has(id)) throw new Error("That piece is no longer in the story.");
  const set = (at, key, value) => { text = edit(text, { op: "set", path: ["pieces", `#${at}`, key], value }); };
  const taken = new Set([...all.map((p) => String(p.id)), ...on]), hold = freeName(taken, 1).id, waited = waits(b) && !on.has(to);
  // The piece that is left without a file is named for its place, as it was before it had one.
  const sk = parse(text), route = routesOf(sk).findIndex((r) => r.ids.includes(id)), later = followers(sk), without = new Set([...taken].filter((x) => x !== to));
  const left = !waited ? { id: to, name: b.name } : later.has(id) ? freeName(without, route + 1, NEW) : freeName(without, all.indexOf(a) + 1);
  set(id, "name", left.name ?? to);
  set(to, "name", a.name ?? id);
  text = rename(rename(rename(text, id, hold), to, id), hold, left.id);
  if (!waited) return text;
  if (b.planned !== undefined) text = edit(text, { op: "remove", path: ["pieces", `#${id}`, "planned"] });
  // A piece on no route, beyond the two openings, is kept only for what is written in it.
  if (route < 0 && shown.filter((p) => !later.has(String(p.id))).length > OPENINGS && !written(a)) return edit(refer(text, left.id, id), { op: "remove", path: ["pieces", `#${left.id}`] });
  set(left.id, "planned", true);
  return text;
}

// Takes the file of a new piece off its route. The file is then a piece on no route, and what is
// written stays on the route, where the new piece waits for a file again.
export function aside(text, id, onDisk) {
  const file = onDisk.pieces.find((f) => f.id === id), p = entries(text).find((x) => String(x.id) === id), n = routesOf(parse(text)).findIndex((r) => r.ids.slice(1).includes(id));
  if (!file || !p || n < 0) throw new Error("That piece is no longer on a route.");
  const next = freeName(new Set([...entries(text).map((x) => String(x.id)), ...onDisk.pieces.map((f) => f.id)]), n + 1, NEW), at = ["pieces", `#${next.id}`];
  text = rename(text, id, next.id);
  text = edit(edit(text, { op: "set", path: [...at, "name"], value: next.name }), { op: "set", path: [...at, "planned"], value: true });
  return edit(text, { op: "add", path: ["pieces"], value: { id, name: p.name ?? file.title } });
}
