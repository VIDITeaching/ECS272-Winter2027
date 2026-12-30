// What the agent does for a reader of a story, as the Test tab plays it.
//
// The model judges the student's words: whether a rule applies, and how to change a
// piece's code. Everything else is decided here, from the skeleton: which rules can act
// on a piece, where a wired reroute leads, which piece stands in for another, and what
// the reader has not seen. So a wired target is always the one the student chose.
//
// Every outcome is one of the three a test ask can record: modified, rerouted, declined.
//
// A changed piece is a copy of its main file's text, kept in memory under a token and
// served at the piece's own address. Nothing is written to the story's folder, and the
// student's files are only read.

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import YAML from "yaml";
import { inspect } from "./skeleton.mjs";
import { Said, chooseNext, contextOf, editPiece, judgeAsk, sortRules } from "./agent.mjs";

const has = (v) => (typeof v === "string" ? v.trim().length > 0 : v !== undefined && v !== null);
const list = (v) => (Array.isArray(v) ? v : []);
const objs = (v) => list(v).filter((x) => x && typeof x === "object");
const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
const one = (s) => String(s ?? "").replace(/\s+/g, " ").trim();
const WHEN = ["standing", "on_ask", "no"];

// ---------------------------------------------------------------- the story, read for the agent

function open(dir) {
  const insp = inspect(dir);
  if (insp.fatal) throw new Said(insp.fatal);
  const sk = insp.skeleton, pieceById = Object.fromEntries(objs(sk.pieces).map((p) => [String(p.id), p]));
  const name = (id) => one(pieceById[id]?.name) || String(id), named = (ids) => list(ids).filter((id) => pieceById[id]).map((id) => ({ id: String(id), name: name(id) }));
  // A rule can act once it has an id and says which of the two things it changes.
  const reads = insp.reads, rules = objs(obj(sk.adaptation).rules).filter((r) => has(r.id) && reads[r.id]?.action);
  const routes = insp.routes, routeById = Object.fromEntries(routes.map((r) => [r.id, r]));
  const routeName = (id) => one(objs(sk.routes).find((r) => r.id === id)?.name) || id;
  // A piece that can be shown: it is in the story and its file is there.
  const page = (id) => has(id) && !!pieceById[id] && !!insp.pages[id];
  const shown = Object.keys(pieceById).filter(page);
  const chars = objs(sk.characteristics);
  // The reader, as a position on each characteristic. One with no position is not known.
  const reader = (r) => chars.map((c) => { const pos = objs(c.spectrum).find((p) => p.id === obj(r)[c.id]); return { name: one(c.name) || c.id, position: pos ? String(pos.id) : "", is: one(pos?.is) }; });
  // Where a reader stands, for the agent: the piece, what they have seen, and what is still ahead.
  const where = ({ route, piece, seen, resume }) => { const on = routeById[route]?.pieces ?? [], i = on.indexOf(piece);
    return { piece: { id: piece, name: name(piece) }, route: routeById[route] ? routeName(route) : "", seen: named(list(seen).map(String).filter((id) => id !== piece)), ahead: named(has(resume) ? [resume] : i >= 0 ? on.slice(i + 1) : []) }; };
  // The piece that comes next with no rule: back from a detour, or along the route.
  const plainNext = ({ route, piece, resume }) => { const on = routeById[route]?.pieces ?? [], i = on.indexOf(piece); return has(resume) && pieceById[resume] ? String(resume) : i >= 0 ? on[i + 1] ?? null : null; };
  return { insp, sk, pieceById, name, rules, reads, routes, routeById, routeName, page, shown, reader, where, plainNext, context: contextOf(describe(sk, shown, rules, reads, name)) };
}

// The story as text for the model. It is the same on every request while the skeleton is
// unchanged, which lets the model's service keep it between requests.
function describe(sk, shown, rules, reads, name) {
  const keep = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => (Array.isArray(v) ? v.length : typeof v === "object" && v ? Object.keys(v).length : has(v) && v !== "")));
  const wired = (x) => (x.action === "modify" ? (x.shows ? `the piece ${x.shows}, adapted by hand, is shown in its place` : "nothing, so the agent edits the piece")
    : x.to ? `the reader goes to ${x.to}${x.shows ? `, shown as ${x.shows}` : ""}, ${x.back ? "then comes back to the piece that would have come next" : "and carries on from there"}` : "nothing, so the agent chooses the piece that comes next");
  return YAML.stringify(keep({
    title: one(obj(sk.story).title),
    characteristics: objs(sk.characteristics).map((c) => keep({ id: c.id, name: one(c.name), why: one(c.why), positions: objs(c.spectrum).map((p) => keep({ id: p.id, is: one(p.is) })) })),
    pieces: objs(sk.pieces).filter((p) => shown.includes(String(p.id))).map((p) => keep({ id: p.id, name: one(p.name), question: one(p.question), pattern: one(p.pattern), objective: one(p.objective), emphasis: one(p.emphasis), assumes: one(p.assumes) })),
    routes: objs(sk.routes).map((r) => keep({ id: r.id, name: one(r.name), pieces: list(r.pieces), serves_readers_at: obj(r.for), why: one(r.why) })),
    links: objs(sk.links).map((l) => keep({ from: l.from, to: l.to, transition: l.type, reader_notices: one(l.notices), question: one(l.question), why: one(l.why) })),
    adaptation_rules: rules.map((r) => { const x = reads[r.id];
      return keep({ id: r.id, made_on: x.at ?? "every piece", changes: x.action === "modify" ? "the piece" : "what comes next", wired: wired(x), when_and_why: one(r.rule),
        make_up_for: Object.fromEntries(Object.entries(x.fill).filter(([, how]) => has(how)).map(([missing, how]) => [`not having seen ${name(missing)}`, one(how)])) }); }),
    fallback_policy: keep({ declines_when: list(obj(sk.fallback).decline_when).map(one), does_instead: one(obj(sk.fallback).instead) }),
  }), { lineWidth: 0 });
}

const standingOf = (sorted) => new Set(objs(sorted).filter((s) => s.when === "standing").map((s) => String(s.id)));
const reasonOf = (sorted, id) => one(objs(sorted).find((s) => s.id === id)?.reason);

// Where a reader who is sent to a piece carries on from: the route that piece is on, or
// back to the piece that would have come next. From a piece on no route they can only come back.
function land(S, from, to, back, named) {
  const onto = S.routeById[from.route]?.pieces.includes(to) ? from.route : S.routeById[named]?.pieces.includes(to) ? named : S.routes.find((r) => r.pieces.includes(to))?.id ?? null;
  return back || !onto ? { to, route: from.route, resume: S.plainNext(from) } : { to, route: onto, resume: null };
}
// Whether a wired reroute brings the reader back afterwards. One that goes to the piece
// that already comes next, shown as itself, has nowhere to come back to: coming back
// would show that piece twice. The reader then carries on along the route.
const comesBack = (S, from, x) => !!x.back && !(x.to === S.plainNext(from) && !S.page(x.shows));

// ---------------------------------------------------------------- what the page asks for

// On Start: every rule sorted for this reader. One request to the model.
export async function start(dir, { reader }) {
  const S = open(dir);
  if (!S.rules.length) return { rules: [] };
  const out = await sortRules({ context: S.context, reader: S.reader(reader), rules: S.rules.map((r) => ({ id: r.id, at: S.reads[r.id].at })) });
  const got = new Map(objs(out.rules).map((r) => [r.id, r]));
  return { usage: out.usage, rules: S.rules.map((r) => { const g = got.get(r.id);
    return { id: r.id, when: WHEN.includes(g?.when) ? g.when : "on_ask", reason: one(g?.reason) || "The agent gave no answer for this rule, so it waits for the reader to ask." }; }) };
}

// On arriving at a piece: what is shown, and what is still to be changed. No request to the model.
//   via   the reroute rule that brought the reader here, if one did
// A wired modify rule shows the piece adapted by hand. Suggested ones, and anything the
// rule that brought the reader says to make up for, are left as a change for the model.
export function arrive(dir, { piece, seen, sorted, via }) {
  const S = open(dir), standing = standingOf(sorted), had = new Set(list(seen).map(String)), x = S.reads[via];
  const came = x?.action === "reroute" && x.to === piece;
  const mine = S.rules.filter((r) => { const y = S.reads[r.id]; return y.action === "modify" && (!y.at || y.at === piece) && standing.has(r.id); });
  const byHand = (r) => S.reads[r.id].at === piece && S.page(S.reads[r.id].shows), swap = mine.find(byHand);
  const shows = swap ? S.reads[swap.id].shows : came && S.page(x.shows) ? x.shows : piece;
  const fills = came ? Object.entries(x.fill).filter(([missing, how]) => has(how) && S.pieceById[missing] && missing !== piece && !had.has(missing)).map(([missing]) => ({ rule: via, missing })) : [];
  const rules = mine.filter((r) => !byHand(r)).map((r) => r.id);
  return { shows, entries: swap ? [{ did: "modified", rules: [swap.id], say: reasonOf(sorted, swap.id) }] : [],
    change: S.page(shows) && (rules.length || fills.length) ? { piece: shows, rules, fills } : null };
}

// On Next: the piece that comes next. A reroute that applies from the reader's positions
// acts here: a wired one follows its arrow, and one with nowhere wired asks the model.
//   fired   the rules that have already moved this reader, so that none moves them twice
export async function next(dir, { reader, route, piece, seen, sorted, fired, resume }) {
  const S = open(dir), from = { route, piece, seen, resume }, standing = standingOf(sorted), done = new Set(list(fired).map(String));
  const along = { to: S.plainNext(from), route, resume: null, via: null };
  const r = S.rules.find((q) => { const x = S.reads[q.id]; return x.action === "reroute" && x.at === piece && standing.has(q.id) && !done.has(q.id); });
  if (!r) return { ...along, entry: null };
  const x = S.reads[r.id];
  if (x.to) return S.pieceById[x.to] && x.to !== piece ? { ...land(S, from, x.to, comesBack(S, from, x), x.route), via: r.id, entry: { did: "rerouted", rules: [r.id], say: reasonOf(sorted, r.id) } } : { ...along, entry: null };
  const out = await chooseNext({ context: S.context, reader: S.reader(reader), at: S.where(from), rule: { id: r.id, words: r.rule }, pieces: S.shown });
  const entry = { did: "rerouted", rules: [r.id], say: one(out.say) };
  if (out.next === "end") return { to: null, end: true, route, resume: null, via: r.id, entry, usage: out.usage };
  if (!S.page(out.next) || out.next === piece) return { ...along, entry: { did: "declined", rules: [r.id], say: "The agent named no piece to go to, so the route carries on as it was." }, usage: out.usage };
  return { ...land(S, from, out.next, false, null), via: r.id, entry, usage: out.usage };
}

// On an ask: the model says which rule fits, or none, and what the agent says. What the
// rule then does is read from the skeleton. With no rule, the agent has declined under
// the fallback policy, and its words say what the policy has it do instead.
export async function ask(dir, { reader, route, piece, seen, sorted, resume, ask: said }) {
  const S = open(dir), from = { route, piece, seen, resume };
  if (!has(said)) throw new Said("Type what the reader asks first.");
  if (!S.pieceById[piece]) throw new Said("The reader is not on a piece of this story.");
  const kind = Object.fromEntries(objs(sorted).map((s) => [s.id, s.when])), after = S.plainNext(from), q = (id) => `"${S.name(id)}"`;
  const does = (r, x) => `${x.action === "modify" ? (x.at === piece && S.page(x.shows) ? `it shows ${q(x.shows)}, adapted by hand, in place of this piece.` : "it changes this piece.")
    : x.to ? `after this piece the reader goes to ${q(x.to)}, ${comesBack(S, from, x) ? `then comes back${after ? ` to ${q(after)}` : ""}.` : "and carries on from there."}` : "nothing is wired, so you choose the piece that comes next, or end the reading after this piece."} The student's words: ${one(r.rule)}`;
  const candidates = S.rules.filter((r) => !S.reads[r.id].at || S.reads[r.id].at === piece).map((r) => ({ id: r.id, at: S.reads[r.id].at, action: S.reads[r.id].action, does: does(r, S.reads[r.id]), sorted: kind[r.id] }));
  const out = await judgeAsk({ context: S.context, reader: S.reader(reader), at: S.where(from), candidates, rules: S.rules.map((c) => c.id), pieces: S.shown, ask: said });
  const r = S.rules.find((c) => c.id === out.rule && candidates.some((k) => k.id === c.id)), say = one(out.say), usage = out.usage;
  // A rule made on another piece cannot act here, so naming one does nothing.
  if (!r) return { entry: { did: "declined", rules: [], say: S.rules.some((c) => c.id === out.rule) ? one(`${say} The rule the agent named, ${out.rule}, is not made on this piece, so nothing was done.`) : say }, usage };
  const x = S.reads[r.id], entry = { did: x.action === "modify" ? "modified" : "rerouted", rules: [r.id], say };
  if (x.action === "modify") return x.at === piece && S.page(x.shows) ? { entry, shows: x.shows, usage } : { entry, change: { rules: [r.id] }, usage };
  if (!x.to && out.next === "end") return { entry, next: { to: null, end: true, route, resume: null, via: r.id }, usage };
  const to = x.to ? x.to : out.next;
  if (!S.page(to) || to === piece) return { entry: { did: "declined", rules: [r.id], say: one(`${say} The agent named no piece to go to, so the route carries on as it was.`) }, usage };
  return { entry, next: { ...land(S, from, to, x.to ? comesBack(S, from, x) : false, x.to ? x.route : null), via: r.id }, usage };
}

// ---------------------------------------------------------------- changing a piece

// The copies the agent has made, by token, and the changes already made, so that the
// same change to the same text is not asked of the model twice.
const copies = new Map(), made = new Map();
// The copy to serve in place of a file, when the address names one that was made from it.
export const copyOf = (token, file) => { const c = has(token) ? copies.get(String(token)) : null; return c && c.file === path.resolve(file) ? c : null; };

// Applies exact search-and-replace edits to a text, in order. An edit whose old text is
// missing, or is there more than once, is left out and reported.
export function applyEdits(text, edits) {
  const failed = [];
  let out = text;
  objs(edits).forEach((e, i) => {
    const old = String(e.old ?? ""), found = old ? out.split(old).length - 1 : 0;
    if (found !== 1) return failed.push({ n: i + 1, found });
    out = out.replace(old, () => String(e.new ?? ""));
  });
  return { text: out, failed };
}

// Changes one piece for a reader: the model edits a copy of the text of its main file.
//   piece   the piece shown, whose file is edited
//   base    the token of the copy now shown, when the piece was already changed
//   rules   the rules to apply, by id
//   fills   what the reader has not seen, as [{ rule, missing }], made up for as that rule says
//   ask     what the reader said, when the change answers an ask
// Returns { ok: true, token, say } or { ok: false, say }, where the piece stays as it was.
export async function change(dir, { reader, piece, base, rules, fills, ask: said }) {
  const S = open(dir), main = S.insp.mains[piece];
  if (!S.page(piece) || !main) throw new Said("This piece has no file to change.");
  const file = path.resolve(dir, main), text = copyOf(base, file)?.text ?? fs.readFileSync(file, "utf8");
  const job = { context: S.context, reader: S.reader(reader), piece: { id: piece, name: S.name(piece) }, file: { name: path.basename(main), text, form: S.insp.forms[piece] }, ask: one(said),
    rules: S.rules.filter((r) => list(rules).includes(r.id)).map((r) => ({ id: r.id, words: one(r.rule) })),
    fills: objs(fills).map((f) => ({ name: S.name(f.missing), how: one(S.reads[f.rule]?.fill?.[f.missing]) })).filter((f) => has(f.how)) };
  if (!job.rules.length && !job.fills.length) throw new Said("There is no rule to change this piece by.");
  const key = crypto.createHash("sha256").update(JSON.stringify([file, text, job.reader, job.rules, job.fills, job.ask])).digest("hex"), kept = made.get(key);
  if (kept && copies.has(kept.token)) return { ...kept, usage: [] };
  let out = await editPiece(job), tried = applyEdits(text, out.edits);
  const usage = [out.usage];
  // An edit that does not fit the text is sent back once, with what was wrong with it.
  if (tried.failed.length) {
    out = await editPiece({ ...job, failed: { edits: objs(out.edits), why: tried.failed } });
    tried = applyEdits(text, out.edits);
    usage.push(out.usage);
  }
  if (tried.failed.length) return { ok: false, usage, say: "The agent could not change this piece, so it is shown as it was. The edits it gave did not match the text of the piece's file." };
  if (tried.text === text) return { ok: false, usage, say: one(`The agent left this piece as it was. ${out.say ?? ""}`) };
  const token = crypto.randomBytes(9).toString("hex"), done = { ok: true, token, say: one(out.say) };
  copies.set(token, { file, text: tried.text });
  made.set(key, done);
  // Only the copies of late are kept, so a long session does not fill memory.
  for (const old of [...copies.keys()].slice(0, -200)) copies.delete(old);
  for (const old of [...made.keys()].slice(0, -200)) made.delete(old);
  return { ...done, usage };
}
