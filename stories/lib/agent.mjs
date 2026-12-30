// The agent of a story: the calls to the model that the Test tab makes.
//
// The student's words for when a rule applies are free text, so only a model can judge
// them. This file asks it four things, and nothing else in the studio talks to a model:
//
//   sortRules   which rules apply to a reader from their positions alone, which wait
//               for the reader to ask, and which do not apply
//   judgeAsk    which rule fits something a reader says, or that none does
//   chooseNext  where a reader goes next, for a reroute with nowhere wired
//   editPiece   search-and-replace edits to a piece's main file
//
// What a rule then does is decided in read.mjs, from the skeleton, and not by the model.
//
// Settings, from the environment or from a file named .env in the stories folder or in
// the folder above it:
//
//   ANTHROPIC_API_KEY       the key. Without one the Test tab reads routes in order.
//   ANTHROPIC_WORKSPACE_ID  for a key that belongs to an organization and not a workspace
//   STORY_MODEL             another model than the default
//   STORY_AGENT=fake        a stand-in that answers by fixed rules. No request leaves
//                           the computer. It is for trying the studio and for its tests.
//
// In .env each setting is one line, NAME=value. A # after a space starts a comment. The
// file has to be saved as UTF-8 and be named .env and nothing more. One saved as UTF-16,
// or named .env.txt, is not read, and envNotes says so in words for the student.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Anthropic from "@anthropic-ai/sdk";

const here = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_MODEL = "claude-opus-5-5";
// How hard the model thinks before it answers. Medium is this model's own default.
const EFFORT = "medium";
// If the model's safety checks turn a request down, the service tries it on the model it
// recommends instead. Only the default model is sent this, since others may not take it.
const FALLBACK_BETA = "server-side-fallback-2026-07-01";

const one = (s) => String(s ?? "").replace(/\s+/g, " ").trim();

// ---------------------------------------------------------------- settings

// A setting is read each time it is needed, so a key added to .env works without
// starting the studio again. What the environment sets is used first and never replaced.
const ENV_DIRS = [[path.join(here, ".."), "the stories folder"], [path.join(here, "..", ".."), "the folder above stories"]];
const utf16 = (bytes) => bytes.length >= 2 && ((bytes[0] === 0xff && bytes[1] === 0xfe) || (bytes[0] === 0xfe && bytes[1] === 0xff) || bytes.subarray(0, 200).filter((b) => b === 0).length >= Math.min(bytes.length, 200) * 0.3);
// The value written on one line of .env: without the quotes around it, and without a comment after it.
function valueOf(written) {
  const quoted = /^(["'])(.*?)\1\s*(?:#.*)?$/.exec(written);
  return quoted ? quoted[2] : written.replace(/(^|\s)#.*$/, "").trim();
}
// The settings one .env file holds, as { NAME: value }. A file that is not there, or that cannot be read as text, holds none.
function envOf(dir) {
  let bytes;
  try { bytes = fs.readFileSync(path.join(dir, ".env")); } catch { return {}; }
  if (utf16(bytes)) return {};
  const out = {};
  for (const line of bytes.toString("utf8").replace(/^\uFEFF/, "").split(/\r?\n/)) {
    const m = /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/.exec(line);
    if (m && !(m[1] in out) && valueOf(m[2])) out[m[1]] = valueOf(m[2]);
  }
  return out;
}
function setting(name) {
  if (process.env[name]) return process.env[name];
  for (const [dir] of ENV_DIRS) { const v = envOf(dir)[name]; if (v) return v; }
  return "";
}
// What is wrong with a settings file, in sentences for the student: one saved in a way the
// studio cannot read, or one whose name a program added an ending to. Said when the studio
// starts and under Test, because such a file otherwise looks like a key that is not there.
export function envNotes() {
  const notes = [];
  for (const [dir, where] of ENV_DIRS) {
    let names = [];
    try { names = fs.readdirSync(dir); } catch { continue; }
    if (names.includes(".env")) {
      let bytes = null;
      try { bytes = fs.readFileSync(path.join(dir, ".env")); } catch { notes.push(`The file .env in ${where} cannot be opened, so its settings are not read.`); }
      if (bytes && utf16(bytes)) notes.push(`The file .env in ${where} is saved as UTF-16, which the studio cannot read, so its settings are not used. Save it again as UTF-8. In Notepad: File, Save as, and choose UTF-8 under Encoding. Windows PowerShell writes UTF-16 when echo is sent to a file with >, so make the file in an editor instead.`);
    }
    for (const n of names.filter((x) => /^\.?env\.(txt|text|rtf|docx?)$/i.test(x)))
      notes.push(`There is a file named ${n} in ${where}. The studio reads only a file named .env, with nothing after it, so its settings are not used. Rename it to .env. Notepad adds .txt unless "All files" is chosen as the type when saving.`);
  }
  return notes;
}
const fake = () => setting("STORY_AGENT") === "fake";
const modelName = () => setting("STORY_MODEL") || DEFAULT_MODEL;

// Whether the agent can act, for the page. The key itself is never sent.
export function agentStatus() {
  return { ready: fake() || !!setting("ANTHROPIC_API_KEY"), fake: fake(), model: fake() ? "a stand-in" : modelName(), notes: envNotes() };
}

// ---------------------------------------------------------------- one request to the model

// Something to tell the reader of the page as it is, in plain words.
export class Said extends Error {}

let client = null, clientFor = "";
function connect() {
  const key = setting("ANTHROPIC_API_KEY"), workspace = setting("ANTHROPIC_WORKSPACE_ID");
  if (!key) throw new Said(["Rules and asks need a key. Put ANTHROPIC_API_KEY=your-key in a file named .env in the stories folder.", ...envNotes()].join(" "));
  if (!client || clientFor !== `${key}\n${workspace}`) {
    // A key that belongs to an organization, and not to a workspace, needs the workspace id on every request.
    client = new Anthropic({ apiKey: key, maxRetries: 1, ...(workspace ? { defaultHeaders: { "anthropic-workspace-id": workspace } } : {}) });
    clientFor = `${key}\n${workspace}`;
  }
  return client;
}

// Sends one question and returns the answer as the object the schema describes, with
// what it cost. The story is the same text on every request, so it is marked to be kept
// and read back cheaply. `long` is for an answer that may hold a lot of code: it is
// streamed, so that a slow answer is not cut off.
let fallbacks = true;
async function request({ context, user, schema, long = false }) {
  const api = connect(), model = modelName();
  const params = {
    model,
    max_tokens: long ? 64000 : 16000,
    thinking: { type: "adaptive" },
    output_config: { effort: EFFORT, format: { type: "json_schema", schema } },
    system: [{ type: "text", text: context, cache_control: { type: "ephemeral" } }],
    messages: [{ role: "user", content: user }],
  };
  const send = (p) => {
    if (!long) return api.beta.messages.create(p, { timeout: 120_000 });
    const stream = api.beta.messages.stream(p, { timeout: 300_000 });
    stream.on("error", () => {});   // the failure is reported by finalMessage, below
    return stream.finalMessage();
  };
  const guarded = fallbacks && model === DEFAULT_MODEL;
  let res;
  try {
    res = await send(guarded ? { ...params, betas: [FALLBACK_BETA], fallbacks: "default" } : params);
  } catch (e) {
    // A key whose organization cannot use the fallback is asked again without it, once.
    if (!guarded || !(e instanceof Anthropic.BadRequestError)) throw e;
    res = await send(params);
    fallbacks = false;
  }
  if (res.stop_reason === "refusal") throw new Said("The model declined to answer this request.");
  if (res.stop_reason === "max_tokens") throw new Said("The model's answer was too long and was cut off. Try again, or ask for a smaller change.");
  const text = res.content.find((b) => b.type === "text")?.text ?? "";
  let answer;
  try { answer = JSON.parse(text); } catch { throw new Said("The model's answer could not be read. Try again."); }
  const u = res.usage ?? {};
  return { answer, usage: { model: res.model, input: u.input_tokens ?? 0, output: u.output_tokens ?? 0, cache_read: u.cache_read_input_tokens ?? 0, cache_write: u.cache_creation_input_tokens ?? 0 } };
}

// Why a request failed, in words for the page. Most specific first.
export function plain(e) {
  if (e instanceof Said) return e.message;
  if (e instanceof Anthropic.AuthenticationError) return "The model did not accept the key. Check the value of ANTHROPIC_API_KEY.";
  if (e instanceof Anthropic.PermissionDeniedError) return "This key is not allowed to use the model. If the key belongs to an organization, set ANTHROPIC_WORKSPACE_ID as well.";
  if (e instanceof Anthropic.NotFoundError) return `The model ${modelName()} was not found for this key. Check STORY_MODEL.`;
  if (e instanceof Anthropic.RateLimitError) return "The key has reached its limit for now. Wait a minute, then try again.";
  if (e instanceof Anthropic.BadRequestError) return `The model did not accept the request. It said: ${one(e.error?.error?.message ?? e.message).slice(0, 300)}`;
  if (e instanceof Anthropic.APIConnectionTimeoutError) return "The model took too long to answer. Try again.";
  if (e instanceof Anthropic.APIConnectionError) return "The model could not be reached. Check the network, then try again.";
  if (e instanceof Anthropic.InternalServerError) return "The model's service is busy or has a fault. Try again in a moment.";
  if (e instanceof Anthropic.APIError) return `The model's service answered with an error${e.status ? ` (${e.status})` : ""}. Try again.`;
  return `The agent could not finish. ${one(e?.message ?? e).slice(0, 300)}`;
}

// ---------------------------------------------------------------- what the model is told

const ROLE = `You are the agent inside a data story that a student designed. The story is made of pieces, which are full pages with charts, laid out as routes, which are pieces in the order a reader meets them. A reader is reading it now, and you act for the student while they read.

What you may do is fixed. You never make a new piece. Everything you do is steered by one of the student's adaptation rules, and a rule does one of two things. A modify rule changes the piece the reader is on and keeps their path. A reroute rule keeps the piece as it is and changes which piece comes next. The words of a rule, written by the student, say when it applies and why. Judge from those words, the reader, and what the reader says whether the rule applies, and apply a rule only when its own words cover the case. When no rule fits what a reader asks, the fallback policy applies: you decline, and you do what the policy says you do instead.

A reader is described by a position on each of the story's characteristics. Where no position is given, that characteristic is unknown, so do not assume one.

Whatever you say to the reader is one or two plain sentences, spoken to them directly, with no markup. Stay within what the story's pieces and its data can show.`;

// The part of every request that stays the same: the role, then the story.
export const contextOf = (story) => `${ROLE}\n\nThe story, as the student wrote it:\n\n<story>\n${story}\n</story>`;

const readerLines = (reader) => `The reader:\n${reader.map((c) => `- ${c.name}: ${c.position ? `${c.position}${c.is ? ` (${c.is})` : ""}` : "not given"}`).join("\n") || "- nothing is known about them"}`;
const names = (xs) => (xs.length ? xs.map((p) => `"${p.name}" (${p.id})`).join(", ") : "none");
const whereLines = (at) => `They are on the piece "${at.piece.name}" (${at.piece.id})${at.route ? `, on the route "${at.route}"` : ", which is on no route"}. Before it they have seen: ${names(at.seen)}. Still ahead on their route: ${names(at.ahead)}.`;

const object = (properties) => ({ type: "object", properties, required: Object.keys(properties), additionalProperties: false });
const text = { type: "string" };
const oneOf = (values) => ({ type: "string", enum: values });

// ---------------------------------------------------------------- the four questions

// Sorts every rule for a reader, before they have said anything.
//   rules   [{ id, at }]. `at` is the piece a rule is made on, and is only used by the stand-in.
// Returns { rules: [{ id, when, reason }], usage }, where `when` is standing, on_ask or no.
export async function sortRules({ context, reader, rules }) {
  if (fake()) {
    const forced = setting("STORY_FAKE_STANDING").split(",").map((s) => s.trim());
    return { usage: null, rules: rules.map((r) => (!r.at || forced.includes(r.id)
      ? { id: r.id, when: "standing", reason: "Stand-in agent: a rule for every piece is taken to apply from the start." }
      : { id: r.id, when: "on_ask", reason: "Stand-in agent: a rule made on a piece is taken to wait for the reader to ask." })) };
  }
  const { answer, usage } = await request({ context, schema: object({ rules: { type: "array", items: object({ id: oneOf(rules.map((r) => r.id)), when: oneOf(["standing", "on_ask", "no"]), reason: text }) } }),
    user: `${readerLines(reader)}

Sort every adaptation rule of the story for this reader, before they have said anything.
- standing: the rule's words make it apply from the reader's positions alone.
- on_ask: it applies only if the reader asks or says something, so it waits.
- no: it does not apply to this reader, whatever they ask.
Give each rule one line of reason, in plain words that the student will read.` });
  return { rules: answer.rules, usage };
}

// Judges something a reader says on a piece.
//   at          { piece: { id, name }, route, seen, ahead }, the last two as lists of { id, name }
//   candidates  the rules that can act on this piece, as [{ id, at, action, does, sorted }]
//   rules       the ids of all the story's rules, and pieces, the ids of its pieces. The
//               answer's form names every rule, and not only the candidates, so that it is
//               the same on every piece and the model's service can keep the story between asks
// Returns { rule, say, next, usage }. `rule` is an id or "none". `next` is a piece's id or
// "end", and counts only when the rule chosen is a reroute with nowhere wired.
export async function judgeAsk({ context, reader, at, candidates, rules, pieces, ask }) {
  if (fake()) {
    if (/model error/i.test(ask)) throw new Error("The stand-in agent was asked to fail, to show what a failure looks like.");
    const first = candidates.find((c) => c.at === at.piece.id);
    return { usage: null, rule: first?.id ?? "none", next: fakeNext(at),
      say: first ? `Stand-in agent: the rule ${first.id} is the first one made on this piece, so it is taken to fit.` : "Stand-in agent: no rule is made on this piece, so the fallback policy applies." };
  }
  const { answer, usage } = await request({ context, schema: object({ rule: oneOf([...rules, "none"]), say: text, next: oneOf([...pieces, "end", "none"]) }),
    user: `${readerLines(reader)}

${whereLines(at)}

${candidates.length ? `The rules that can act on this piece:\n${candidates.map((c) => `- ${c.id} (${c.action}): ${c.does}${c.sorted === "standing" ? " It already applies to this reader from their positions, so it is in effect." : c.sorted === "no" ? " It was judged not to apply to this reader's positions." : ""}`).join("\n")}` : "No rule can act on this piece."}

The reader says: "${one(ask)}"

Decide which one of these rules fits what the reader says, or that none does. Only the rules listed here can act on this piece. A rule that is already in effect has done its work, so choose it again only if the reader is asking for more of what it does.
- rule: the id of the rule that fits, or "none".
- say: what you tell the reader. If a rule fits, say what will happen, in the reader's terms. If none fits, the fallback policy applies: decline, and do what the policy says you do instead.
- next: only when the rule you chose changes what comes next and has nowhere wired. Then give the id of the piece the reader should go to after this one, or "end" to end their reading after this piece. Read what the piece you choose assumes, so the reader is not left short. In every other case give "none".` });
  return { ...answer, usage };
}

// Chooses where a reader goes after a piece, for a reroute that applies from their
// positions and has nowhere wired. Returns { next, say, usage }, with `next` an id or "end".
export async function chooseNext({ context, reader, at, rule, pieces }) {
  if (fake()) return { usage: null, next: fakeNext(at), say: at.ahead.length > 1 ? `Stand-in agent: under the rule ${rule.id}, the piece that would have come next is left out.` : `Stand-in agent: under the rule ${rule.id}, there is no piece to leave out before the last one, so the reader carries on.` };
  const { answer, usage } = await request({ context, schema: object({ next: oneOf([...pieces, "end"]), say: text }),
    user: `${readerLines(reader)}

${whereLines(at)}

This rule applies to this reader from their positions alone, and nothing is wired for it, so you decide where the reader goes after this piece:
- ${rule.id}: ${one(rule.words)}

Choose the piece that comes next, from the story's pieces, or "end" to end the reading after this piece. Read what the piece you choose assumes, so the reader is not left short. In say, tell the reader where they are going and why.` });
  return { ...answer, usage };
}

// Asks for a change to one piece, as edits to the text of its main file.
//   file    { name, text, form }, where form is "page" or "react"
//   rules   the rules to apply, as [{ id, words }]
//   fills   pieces the reader has not seen, and how to make up for each, as [{ name, how }]
//   ask     what the reader said, when the change answers an ask
//   failed  on a second try, the edits of the first and why each one that failed did
// Returns { say, edits: [{ old, new }], usage }.
export async function editPiece({ context, reader, piece, file, rules, fills, ask, failed }) {
  if (fake()) return { usage: null, ...fakeEdit({ file, rules, fills, ask, failed }) };
  const { answer, usage } = await request({ context, long: true, schema: object({ say: text, edits: { type: "array", items: object({ old: text, new: text }) } }),
    user: `Change one piece for this reader by editing its code.

${readerLines(reader)}${ask ? `\n\nThe reader says: "${one(ask)}"` : ""}

Apply to this piece:
${[...rules.map((r) => `- The adaptation rule ${r.id}: ${one(r.words)}`), ...fills.map((f) => `- The reader has not seen the piece "${f.name}", which this piece or the pieces after it rely on. Make up for that on this piece, like this: ${one(f.how)}`)].join("\n")}

The piece is "${piece.name}". Its main file is ${file.name}, ${file.form === "react" ? "a React component" : "a plain page in HTML, CSS and JavaScript"}, given below. Only this file can be changed. Its data, its styles and its helpers in other files stay as they are.

Return exact search-and-replace edits. The old text of each edit must be copied character for character from the file, with its spaces and line breaks, and be long enough to appear in the file exactly once. The new text replaces it. Edits are applied in order, each to the result of the one before. Make the smallest change that does what is asked, keep the piece working, and leave its numbers and its claim as they are unless a rule asks for a change to them. If nothing on this piece should change, return no edits. In say, tell the reader what is different on the piece for them.
${failed ? `\nAn earlier attempt returned the edits below, and some could not be applied to the file. Return the whole list again, corrected.\n${failed.why.map((w) => `- Edit ${w.n}: its old text appears ${w.found} times in the file, and it must appear exactly once.`).join("\n")}\n\n<earlier_edits>\n${JSON.stringify(failed.edits, null, 1)}\n</earlier_edits>\n` : ""}
<file name="${file.name}">
${file.text}
</file>` });
  return { ...answer, usage };
}

// ---------------------------------------------------------------- the stand-in
//
// What the stand-in does, in full, so that a student can tell it from the model:
//   at Start     a rule for every piece applies from the start, and a rule made on a piece
//                waits for the reader to ask
//   on an ask    the first rule made on the reader's piece is taken to fit, whatever is
//                asked. With no rule on the piece, it declines. An ask with "model error"
//                in it fails, to show what a failure looks like
//   what next    for a reroute with nowhere wired it leaves out the piece that would have
//                come next. It never leaves out the last piece, so a reading is not ended
//                short: with one piece left, the reader goes to it
//   a change     one sentence is added at the top of the piece

// Where the stand-in sends a reader for a reroute with nowhere wired: past the next piece
// when another comes after it, and otherwise to the next piece. Only on the last piece is there nowhere to go.
const fakeNext = (at) => at.ahead[1]?.id ?? at.ahead[0]?.id ?? "end";

// The stand-in adds one sentence that can be seen at the top of the piece. An ask with
// "break the edit" in it gets an edit that cannot be applied, and one with "retry the
// edit" gets that the first time only, so both paths can be tried without a model.
function fakeEdit({ file, rules, fills, ask, failed }) {
  const say = `Stand-in agent: this piece was changed under ${[...rules.map((r) => r.id), ...fills.map((f) => `the gap left by ${f.name}`)].join(" and ") || "no rule"}.`;
  if (/break the edit/i.test(ask ?? "") || (/retry the edit/i.test(ask ?? "") && !failed)) return { say, edits: [{ old: "text that is not anywhere in this piece", new: "" }] };
  const all = file.text, once = (s) => s && all.indexOf(s) === all.lastIndexOf(s);
  let tail = all;
  for (let n = 20; n < all.length; n += 20) if (once(all.slice(-n))) { tail = all.slice(-n); break; }
  const look = "margin:0;padding:6px 12px;background:#14212B;color:#fff;font:600 15px system-ui,sans-serif";
  if (file.form === "react") return { say, edits: [{ old: tail, new: `${tail}\n;(() => { const p = Object.assign(document.createElement("p"), { textContent: ${JSON.stringify(say)} }); p.dataset.adapted = ""; p.style.cssText = ${JSON.stringify(look)}; document.body.prepend(p); })();\n` }] };
  const mark = `<p data-adapted style="${look}">${say}</p>`, body = all.match(/<body[^>]*>/i)?.[0];
  return { say, edits: [once(body) ? { old: body, new: `${body}\n${mark}` } : { old: tail, new: `${tail}\n${mark}\n` }] };
}
