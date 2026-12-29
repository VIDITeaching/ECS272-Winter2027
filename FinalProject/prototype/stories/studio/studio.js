// The studio page. The three tabs at the top, one for each homework and one for the final project,
// say what the story is worked on for, and the page shows what that asks for. Homework 3 shows the openings. Homework 4 shows
// a route for each of them, with its new piece beside it. What was written about the opening is there to read, and is changed
// on the tab of homework 3. The final project shows whole routes, and has three tabs. Pieces is where each piece is justified. Story is the map: every route as a
// lane of pieces in the order a reader meets them, with a link written between every two, and the
// adaptation rules made on the pieces. Test plays the story. The right side is the final project's
// too, and holds what belongs to the whole story: the characteristics of its readers, the
// adaptation rules and the fallback policy. A box saves into skeleton.yaml when the student
// leaves it, and the page redraws from the file. What is typed is kept until the file holds
// it: through a redraw, while the studio is stopped, and when the page is closed. A box
// that was changed somewhere else in the meantime is not written over. A part with words in it is
// removed only once the question about it is answered. Progress checks the story for what it is worked on for.
//
// A piece is a page of the student's own. The studio shows it in a frame and never
// changes it. Under Test, the story is played as a reader would meet it, and the agent
// acts on the rules: there it reads a piece's code and shows a changed copy of it.
// The model behind the page is described in stories/INPUTS.md.

const app = document.getElementById("app");
// The smallest width of the two pieces of homework 4. Smaller than that they would be of no use, so they are gone instead.
const LEAST = 280;
const state = {
  names: [],
  name: new URLSearchParams(location.search).get("story"),
  data: null,
  sel: { kind: "characteristic" },   // what the right side shows: an option of its menu, and the part open under it
  progress: false,           // whether the Progress pop-up is open
  view: null,                // what the left side shows: "pieces", "map", "read" or "new". A story opens on "pieces"
  fresh: false,              // a panel has just been opened, so it comes in with a short motion
  asking: null,              // the part a button to delete or remove it is asking about, before it goes ahead
  pop: null,                 // what is open inside the map: a rule, a link, a piece or a route, as { kind, id, lane, ... }
  pick: null,                // a rule waiting for a route or a piece to be chosen on the map, as { id, what }
  focusRule: null,           // a rule just started on the map, whose first box takes the caret once it is drawn
  route: null,               // the route that is open
  saved: false,
  error: null,               // why the last change was refused
  lost: [],                  // texts that had nowhere to be saved. The page holds their only copy, so they are shown until that is closed
  offline: false,            // the studio did not answer, so changes are waiting to be sent again
  reveal: false,             // a panel has just been opened on the map, and is brought into view when it is drawn
  focusTo: null,             // the control that takes the place of the one just chosen, for the caret to go to
  newError: null,            // why a new story could not be made
  adding: null,              // the add button whose name box is open, as "kind" or "kind:of"
  addError: null,            // why the name typed for a new part was refused, shown beside its box
  hold: null,                // the control the caret is waiting to go back to, while it cannot be used
  focusNext: null,           // what takes the caret once it is drawn: a part just added, or what stands where one was taken away
  bridge: null,              // the link between two pieces a rule brings together, open under that rule
  last: {},                  // the part last opened under each option of the right side
  piece: null,               // the piece open under Pieces
  prow: null,                // the row it was chosen in: the id of its route, or "" for the pieces on no route
  ptab: "hw3",               // for the final project, which part of a piece is shown: "hw3" for Piece specification, "hw4" for Interaction and readability
  side: null,                // whether the side panel is showing, as chosen with its button. Until a choice is made, see sideShown
  read: freshRead(),         // the reading under Test. None of it is saved
  deleting: null,            // Delete this story: the name typed to confirm, why the story could not be moved, and whether it is being moved, as { typed, error, busy }
  back: null,                // the view to go back to from Delete this story
  told: null,                // what was just done to a story as a whole, such as moving it to the Trash, said at the foot of the page
  folded: new Set(),         // the long lists that are collapsed to their heading, each by its story and its place in the file
};
// The choice is kept as "open" or "closed". An earlier studio kept "shown" every time the panel
// was opened, when that was how every story started, so "shown" is not taken as a choice. Its
// "hidden" was one, and still counts.
try { state.side = { open: true, closed: false, hidden: false }[localStorage.getItem("studio.side")] ?? null; state.sideWidth = Number(localStorage.getItem("studio.sideWidth")) || null; const wide = parseFloat(localStorage.getItem("studio.pieceWidth")); state.pieceWidth = wide === 0 || wide >= LEAST ? wide : null; } catch { /* storage is off */ }
// The side panel holds what the final project adds, so only the final project has it. It shows until it is closed with its button.
const sideShown = (m) => m.stage === "final" && state.side !== false;
// What a story can be worked on for, chosen with the tabs at the top of the page: as skeleton.yaml writes it and as the page says it, with the names the homeworks use.
const STAGES = [["hw3", "HW3", "Piece specification"], ["hw4", "HW4", "Interaction and readability"], ["final", "Final project"]];
// The course's worked examples: housing for homework 3 and homework 4, and housing-final for the final project.
const EXAMPLES = ["housing", "housing-final"];
// The stage a value written in the file stands for, as the studio reads it: in any capitals, and as the page names it,
// so HW4 is hw4 and Final project is final. Anything else stands for none.
const stageOf = (v) => { const s = typeof v === "string" ? one(v).toLowerCase() : "", w = s === "final project" ? "final" : s; return STAGES.some(([x]) => x === w) ? w : null; };

// What changes in the data between two pieces that follow each other.
const TRANSITIONS = [["dialogue", "Dialogue"], ["temporal", "Temporal"], ["causal", "Causal"], ["granularity", "Granularity"], ["comparison", "Comparison"], ["spatial", "Spatial"], ["other", "None of these"]];
const TRANSITION_TIP = "Choose what changes in the data between the piece above and the piece below. Dialogue: the piece above asks a question and the piece below answers it. Temporal: the piece below shows another time. Causal: the piece below proposes a cause for what the piece above shows. Granularity: the piece below is more general or more specific. Comparison: the piece below changes one measure or one group and keeps the rest. Spatial: a comparison in which the piece below shows another place. For a piece with several charts, choose the main change.";
const DID = [["", "not tried yet"], ["modified", "changed a piece"], ["rerouted", "changed what came next"], ["declined", "declined"]];
const OK = [["", "did it answer?"], ["yes", "it answered the ask"], ["partly", "it partly answered"], ["no", "it did not answer"]];

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const list = (v) => (Array.isArray(v) ? v : []);
const objs = (v) => list(v).filter((x) => x && typeof x === "object");
const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
const has = (v) => (typeof v === "string" ? v.trim().length > 0 : v !== undefined && v !== null);
const one = (s) => String(s ?? "").replace(/\s+/g, " ").trim();
const plural = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`;
const slug = (s) => String(s).toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
// The id a file of that name gives its piece, as lib/pieces.mjs makes it, so PriceByCity.tsx and price-by-city.html both give price-by-city.
const pieceId = (s) => slug(String(s).replace(/([a-z0-9])([A-Z])/g, "$1-$2")).slice(0, 60).replace(/-+$/, "");
// The name a file of that name gives its piece, as lib/pieces.mjs makes it, so rent-map and RentMap both give Rent map.
const fileTitle = (s) => { const camel = /[a-z0-9][A-Z]/.test(s), t = String(s).replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/[-_]+/g, " ").trim(), said = camel ? t.toLowerCase() : t; return said.charAt(0).toUpperCase() + said.slice(1); };
const titled = (id) => id.charAt(0).toUpperCase() + id.slice(1).replace(/-/g, " ");
const linkId = (from, to) => `${from}--${to}`;
// A name as it reads inside a sentence, without the mark it ends on.
const bare = (s) => one(s).replace(/[?!.]+$/, "");
// A sentence that ends on a name gets its full stop, unless the name already ends on a mark, as "Is it size?" does.
const dot = (s) => (/[?!.](<\/(b|code|i)>)*$/.test(s) ? s : `${s}.`);

// ---------------------------------------------------------------- loading and saving

// A change the page made may land while the story is being read. `writes` counts them, so a
// reading that started before one is read again and the page never shows the file as it was.
let writes = 0;
// The stories moved to the Trash from this page. Nothing waiting for one is sent to it, and what it answers is not shown.
const gone = new Set();
async function load(changed = false) {
  const mark = writes, asked = state.name;
  const names = await fetch("/api/stories").then((r) => r.json());
  let name = state.name, last = null;
  try { last = localStorage.getItem("studio.story"); } catch { /* storage is off */ }
  if (!names.includes(name)) name = names.includes(last) ? last : names.find((n) => !EXAMPLES.includes(n)) ?? names[0];
  let data = name ? await fetch(`/api/story?name=${encodeURIComponent(name)}`).then((r) => r.json()).catch(() => ({ fatal: "The studio is not answering.", detail: "Start it again with: npm run studio" })) : null;
  // A button that is being pressed stays until it is let go, so that the press counts. A card dragged on the map is left out.
  let k = 0;
  for (; k < 40 && app.querySelector("button:active:not([draggable] *), summary:active, .orow:active"); k++) await new Promise((go) => setTimeout(go, 30));
  // What was read before the button was let go is read again.
  if (k % 40 || mark !== writes) return load(changed);
  // Another story was chosen while this one was being read, and is being read in its turn.
  if (state.name !== asked) return;
  if (data && !data.fatal && !data.skeleton) data = { fatal: data.error ?? "The studio could not read this story.", file: `stories/${name}/skeleton.yaml` };
  Object.assign(state, { names, name, data });
  // A story whose folder was put back from the Trash is a story again, and takes changes again.
  if (name) gone.delete(name);
  // The story that was being deleted is gone and another is shown, so the question about it goes too.
  if (name !== asked && state.view === "delete") Object.assign(state, { view: null, deleting: null });
  try { if (state.name) localStorage.setItem("studio.story", state.name); } catch { /* storage is off */ }
  // A story opens on its pieces, which come first.
  if (!state.view && state.data?.skeleton) state.view = "pieces";
  // A reading belongs to one story. Whether the agent can act is asked again, so a key that was just added counts.
  if (state.read.story !== state.name) state.read = { ...freshRead(), story: state.name };
  if (state.view === "read") await readStatus();
  if (state.data?.skeleton) { followIds(); reconcile(changed); }
  // The first reading that holds the homework that was chosen turns the page to it. One that ends while the page turns waits for that.
  while (turning) await turning;
  if (state.turn && state.data?.skeleton && model().stage === state.turn) return turnPage();
  render();
}
// A piece that waited for its file takes the file's id once it has one. This is the id it has now.
function idNow(id) {
  const ids = new Set(objs(obj(state.data?.skeleton).pieces).map((p) => String(p.id))), to = obj(state.data?.became);
  for (let k = 0; !ids.has(id) && to[id] && k < 20; k++) id = to[id];
  return id;
}
// The piece that is open, and what is being typed in its boxes, go with it.
function followIds() {
  if (state.piece) state.piece = idNow(String(state.piece));
  for (const rec of mine()) {
    const was = String(rec.path[1]), is = rec.path[0] === "pieces" && was.startsWith("#") ? `#${idNow(was.slice(1))}` : was;
    if (is === was) continue;
    records.delete(rec.key);
    rec.from ??= JSON.stringify(rec.path);
    rec.path[1] = is;
    rec.key = `${rec.story}\n${JSON.stringify(rec.path)}`;
    records.set(rec.key, rec);
  }
}
// The studio says when a file changes. When the studio has been started again, the story
// is read again and a change that was waiting is sent.
const events = new EventSource("/api/events");
let heard = false;
events.onmessage = () => load(true).catch(() => {});
events.onopen = () => { if (heard) load(true).catch(() => {}); heard = true; wake?.(); };
load();

const post = (url, body, more = {}) => fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), ...more }).then((r) => r.json());

// Changes are sent one after another, so a later change never lands before an earlier one.
// A change the studio does not answer is kept at the head of the line and sent again until
// it does, so nothing is lost while the studio is stopped and nothing overtakes it.
const outbox = [];
let pumping = false, wake = null;
function save(change, saved, more = {}) {
  // What the page last put at a place in the file, until the file has been read again.
  if (change.op === "set") {
    sentTo.set(`${state.name}\n${JSON.stringify(change.path)}`, change.value);
    // A box of a card saves one key of a list item. The item as the page now knows it is kept too,
    // so that the card's other boxes, and its Remove, start from the card as it was sent.
    const k = change.path.findLastIndex((s) => typeof s === "number"), item = change.path.slice(0, k + 1);
    if (k >= 0 && change.path.length === k + 2) { const had = known(item); if (had && typeof had === "object" && !Array.isArray(had)) sentTo.set(`${state.name}\n${JSON.stringify(item)}`, { ...had, [change.path.at(-1)]: change.value }); }
  }
  return new Promise((done) => { outbox.push({ story: state.name, change, saved, done, ...more }); status(); pump(); });
}
const sendJob = (job) => post("/api/save", { name: job.story, change: job.change, ...("was" in job ? { was: job.was ?? "" } : {}) }, job.lasting ? { keepalive: true } : {});
async function pump() {
  if (pumping) return;
  pumping = true;
  while (outbox.length) {
    const job = outbox[0];
    if (gone.has(job.story)) { outbox.shift(); job.done({ error: "This story was moved to the Trash." }); continue; }
    const out = await sendJob(job).catch(() => null);
    // The story went to the Trash while this was on its way. Its answer says nothing about the story now shown.
    if (gone.has(job.story)) { outbox.shift(); job.done(out ?? { error: "This story was moved to the Trash." }); continue; }
    if (!out) {
      // The studio is not running. The change waits here, and is tried again when the studio is heard from or after a short while.
      if (!state.offline) { state.offline = true; render(); }
      await new Promise((go) => { wake = go; setTimeout(go, 2500); });
      wake = null;
      continue;
    }
    outbox.shift();
    const back = state.offline;
    state.offline = false;
    writes++;
    // A box that was changed somewhere else says so beside itself. Any other refusal is shown where it stays in view.
    const clash = out.changed && job.rec;
    state.error = out.error && !clash ? out.error : null;
    state.saved = !out.error;
    if (job.rec) answered(job, out);
    if (!out.error) job.saved?.();
    job.done(out);
    // A change that was refused leaves the page showing something the file does not hold, so the file is read again.
    if (out.error) load().catch(() => render()); else if (back) render(); else status();
  }
  pumping = false;
}
function status() {
  const el = app.querySelector(".saved");
  if (!el) return;
  // "Saved" is said only when every box on the page holds what the file holds.
  const unsaved = state.offline || [...records.values()].some((r) => r.dirty || r.conflict);
  el.textContent = unsaved ? "Not saved yet" : outbox.length ? "Saving" : state.saved ? "Saved" : "";
  el.classList.toggle("not", unsaved);
  const waiting = app.querySelector(".alerts .waiting");
  if (waiting) waiting.textContent = outbox.length;
}

// ---------------------------------------------------------------- what is typed and not yet in the file
//
// A box that is being typed in has a record here until the file holds what it holds:
//
//   path       the box's place in skeleton.yaml, and `story`, the story it belongs to
//   was        what the file held there when the typing started, or what the page last sent there.
//              It goes with the save, and the studio refuses the save when the file holds something else
//   value      what the box stands for now, and `texts`, what each of its controls holds
//   dirty      whether `value` is still to be sent
//   sent       how many saves of it are on their way
//   conflict   set when the file was changed somewhere else in the meantime, as { now }. The
//              student then chooses between their text and the other
//   refused    why the studio refused the last save, when it did
//   base       what the box held before the student's changes, kept when the file was changed
//              somewhere else, to tell which boxes of a list item the student changed
//   pos        for a box that belongs to an item of a list kept in order, such as a test ask:
//              where in `path` the item's place is, and the item as it was, so that the text
//              follows its item when the list changes. `now` is the item as the file held it when
//              it was found changed somewhere else
//
// The records, and not the boxes on the page, are what a redraw puts back.
const records = new Map();
const sentTo = new Map();
const mine = () => [...records.values()].filter((r) => r.story === state.name);

// What the file holds at a path, as the page last read it. A step written "#id" is the item with that id.
function fileValue(path) {
  let here = state.data?.skeleton;
  for (const step of path) {
    if (here == null) return undefined;
    here = typeof step === "string" && step.startsWith("#") ? list(here).find((x) => x && String(x.id) === step.slice(1)) : here[step];
  }
  return here;
}
// Whether the part a path leads into is still in the file: every item it names by id, and every place in a list. A key that is not written yet does not count against it.
function standing(path) {
  let here = state.data?.skeleton;
  for (const step of path) {
    if (typeof step === "string" && step.startsWith("#")) { here = list(here).find((x) => x && String(x.id) === step.slice(1)); if (!here) return false; }
    else if (typeof step === "number") { if (!Array.isArray(here) || step >= here.length) return false; here = here[step]; }
    else here = here?.[step];
  }
  return true;
}
// What the file holds there as far as the page knows: what it last sent, or else what it last read.
const known = (path) => { const key = `${state.name}\n${JSON.stringify(path)}`; return sentTo.has(key) ? sentTo.get(key) : fileValue(path); };
// Whether two values read the same in a box: spacing does not count, and an empty box is the same as a key that is not there.
const plain = (v) => (v == null || v === false ? "" : v === true ? "yes" : typeof v !== "object" ? one(v) : Array.isArray(v) ? v.map(plain)
  : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, plain(x)]).filter(([, x]) => !['""', "[]", "{}"].includes(JSON.stringify(x))).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))));
const sameValue = (a, b) => { const t = (v) => { const j = JSON.stringify(plain(v)); return ['""', "[]", "{}"].includes(j) ? "" : j; }; return t(a) === t(b); };

const boxOf = (rec) => [...app.querySelectorAll("[data-path]")].find((el) => el.dataset.path === JSON.stringify(rec.path)) ?? null;
const controls = (box) => (box.matches("textarea, input, select") ? [box] : [...box.querySelectorAll("textarea, input:not([type=checkbox]), select")]);
// The record of a box, made when there is none yet.
function recordOf(box) {
  const key = `${state.name}\n${box.dataset.path}`;
  if (records.has(key)) return records.get(key);
  const path = JSON.parse(box.dataset.path), k = path.findLastIndex((step) => typeof step === "number");
  const rec = { key, story: state.name, path, was: known(path), value: undefined, texts: {}, dirty: false, sent: 0, conflict: null, refused: null,
    pos: k < 0 ? null : { k, item: known(path.slice(0, k + 1)) } };
  records.set(key, rec);
  return rec;
}
// Reads a box into its record. A box that holds what the file holds again needs no record.
function typed(box) {
  if (!state.data?.skeleton) return null;
  const rec = recordOf(box);
  rec.value = valueOf(box);
  rec.texts = Object.fromEntries(controls(box).map((el) => [el.dataset.key ?? "", el.value]));
  // A link that is not in the file yet is started when its first box is left.
  rec.fresh = !!box.dataset.newlink;
  // A box that shows a name the file does not hold, because none is written there yet, has not been changed while it still shows that name.
  rec.dirty = !sameValue(rec.value, rec.was) && !(box.dataset.fallback !== undefined && !has(rec.was) && one(rec.value) === box.dataset.fallback);
  if (!rec.dirty && !rec.sent && !rec.conflict) records.delete(rec.key);
  status();
  return rec;
}
// Sends what a record holds, with what the file held before it.
function commit(rec, lasting = false) {
  // In a list that something is being taken out of, it waits until the list has been read again, and is then sent by the next redraw.
  if (!rec.dirty || rec.conflict || unsettled(rec.path)) return;
  const was = rec.was, item = rec.pos?.item;
  Object.assign(rec, { was: rec.value, dirty: false, refused: null, sent: rec.sent + 1 });
  // A box that is itself an item of a list is known by what it now holds.
  if (rec.pos && rec.path.length === rec.pos.k + 1) rec.pos.item = rec.value;
  save({ op: "set", path: [...rec.path], value: rec.value }, null, { was, item, rec, lasting });
}
// The studio's answer to a save of a record.
function answered(job, out) {
  const rec = job.rec;
  rec.sent--;
  if (!out.error) return;
  // The file already holds what was typed, so there is nothing to choose between.
  if (out.changed && sameValue(out.now, rec.value)) return;
  rec.dirty = true;
  if (rec.pos) rec.pos.item = job.item;
  if (out.changed) Object.assign(rec, { conflict: { now: out.now }, was: out.now, base: job.was });
  else Object.assign(rec, { was: job.was, refused: out.error });
}
// After the file has been read again, each record is held against it. What the file now
// holds is no longer waiting. Text that was being typed follows its item when a list has
// changed, and a box whose text was changed somewhere else says so.
function reconcile(changed) {
  if (!outbox.length) sentTo.clear();
  for (const rec of mine()) {
    if (rec.sent) continue;
    if (!rec.dirty && !rec.conflict) { records.delete(rec.key); continue; }
    // The item of a list this box belongs to may have moved, because another item was added or removed. The text goes with it.
    // An item that was changed somewhere else is looked for as the file held it when that was found, and is still to be chosen about.
    const items = rec.pos ? list(fileValue(rec.path.slice(0, rec.pos.k))) : [], place = rec.pos ? rec.path[rec.pos.k] : -1, at = (item) => (sameValue(items[place], item) ? place : items.findIndex((x) => sameValue(x, item)));
    const asWas = rec.pos ? at(rec.pos.item) : -1, moved = asWas < 0 && rec.pos && "now" in rec.pos ? at(rec.pos.now) : asWas;
    if (moved >= 0 && moved !== place) {
      records.delete(rec.key);
      // Where its box is on the page until the next redraw, so that the caret can follow the text.
      rec.from ??= JSON.stringify(rec.path);
      rec.path[rec.pos.k] = moved;
      Object.assign(rec, { key: `${rec.story}\n${JSON.stringify(rec.path)}`, conflict: asWas < 0 ? rec.conflict : null, was: fileValue(rec.path) });
      records.set(rec.key, rec);
    }
    // The part the box belongs to was removed somewhere else, so there is nowhere to save to. What was typed is said once, so it can be copied.
    if (!rec.fresh && !standing(rec.path)) {
      records.delete(rec.key);
      state.lost.push(...Object.values(rec.texts).filter(has).map(one));
      // Its save was refused for the same reason, so that is not said a second time.
      if (state.error === rec.refused) state.error = null;
      continue;
    }
    const now = fileValue(rec.path);
    if (sameValue(now, rec.value)) { records.delete(rec.key); continue; }
    const here = () => { if (rec.pos) rec.pos.now = items[rec.path[rec.pos.k]]; };
    if (rec.conflict) { Object.assign(rec, { conflict: { now }, was: now }); here(); continue; }
    if (sameValue(now, rec.was)) {
      // The file holds here what it held when the typing started. A save that was refused is tried again once the file has changed.
      if (rec.refused && changed) commit(rec);
      continue;
    }
    Object.assign(rec, { conflict: { now }, base: rec.was, was: now, refused: null });
    here();
  }
}
// The student's choice for a box that was changed somewhere else: their text goes over
// the other, or the other takes its place in the box.
function settleClash(key, keep) {
  const rec = records.get(key);
  if (!rec?.conflict) return;
  const now = rec.conflict.now, isItem = (v) => !!v && typeof v === "object" && !Array.isArray(v);
  rec.conflict = null;
  // An item of a list, such as a test ask, is several boxes saved as one. "Keep mine" keeps
  // the boxes the student changed and takes the others as the file now holds them, so
  // that a result recorded somewhere else is not wiped by a change to the ask's words.
  if (keep && isItem(rec.value) && isItem(now)) {
    const base = obj(rec.base), mine = { ...now };
    for (const k of new Set([...Object.keys(rec.value), ...Object.keys(base)])) if (!sameValue(rec.value[k], base[k])) { if (has(rec.value[k])) mine[k] = rec.value[k]; else delete mine[k]; }
    Object.assign(rec, { value: mine, dirty: !sameValue(mine, now), texts: Object.fromEntries(Object.keys(rec.texts).map((k) => [k, k ? String(mine[k] ?? "") : rec.texts[k]])) });
    keep = rec.dirty;
  }
  delete rec.base;
  if (keep) { commit(rec); return render(); }
  records.delete(key);
  load().catch(() => render());
}
// The boxes of an item of a list, by the names they have on the page.
const ITEM_BOX = { at: "The piece the reader is on", ask: "The ask", did: "What the agent did", ok: "\"did it answer?\"", note: "What happened", mark: "Mark", channel: "Channel", represents: "What it represents", name: "Name", critique: "Critique", state: "State test", test: "Reader test" };
// Beside a box that was changed somewhere else: what it holds there now, and the two things that can be done.
function clash(path) {
  const rec = records.get(`${state.name}\n${JSON.stringify(path)}`), now = rec?.conflict?.now;
  if (!rec?.conflict) return rec?.refused && rec.dirty ? `<span class="clash" role="status">This is not saved. ${esc(rec.refused)}</span>` : "";
  // For an item of a list, the boxes that were changed there are named, each with what it now holds.
  const item = !!now && typeof now === "object" && !Array.isArray(now), base = obj(rec.base);
  const said = (k, v) => (!has(v) ? "empty" : k === "did" ? DID.find(([x]) => x === v)?.[1] ?? one(v) : k === "ok" ? OK.find(([x]) => x === plain(v))?.[1] ?? one(v) : one(v));
  const theirs = item ? [...new Set([...Object.keys(now), ...Object.keys(base)])].filter((k) => !sameValue(now[k], base[k])).map((k) => `${ITEM_BOX[k] ?? k}: ${said(k, now[k])}`).join("; ") : "";
  const reads = now == null || sameValue(now, "") ? "" : typeof now !== "object" ? one(now) : Array.isArray(now) ? now.map((x) => (typeof x === "object" ? one(Object.values(obj(x)).join(", ")) : one(x))).join("; ") : theirs || one(now.ask ?? Object.values(now).filter((x) => typeof x !== "object").join(", "));
  return `<span class="clash" role="group" aria-label="Changed somewhere else">
    <span>This was changed somewhere else while you were writing here.${item ? " Keep mine saves only the boxes you changed here, and takes the others from there." : ""} ${reads ? (theirs ? "What was changed there:" : `It now reads:`) : "It is now empty there."}</span>
    ${reads ? `<span class="quote">${esc(reads)}</span>` : ""}
    <span class="acts"><button class="tool" data-clash="${esc(rec.key)}" data-keep="yes">Keep mine</button><button class="tool" data-clash="${esc(rec.key)}" data-keep="">Take the other</button></span></span>`;
}
// A box that is being typed in is saved when the page is hidden or closed, in a way that
// outlives the page. Where the browser has no such request, a beacon carries it.
const lasting = () => "keepalive" in Request.prototype;
function flush() {
  for (const rec of records.values()) {
    if (!rec.dirty || rec.conflict || rec.sent) continue;
    // A save that is waiting its turn behind another would not leave before the page closes, so it goes by beacon as well.
    if (lasting() && !pumping) commit(rec, true);
    else navigator.sendBeacon?.("/api/save", JSON.stringify({ name: rec.story, change: { op: "set", path: rec.path, value: rec.value }, was: rec.was ?? "" }));
  }
}
addEventListener("pagehide", flush);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flush(); });
// A page brought back from the browser's memory reads the story again.
addEventListener("pageshow", (e) => { if (e.persisted) load().catch(() => {}); });

// ---------------------------------------------------------------- the model the page draws from

function model() {
  const d = state.data, sk = obj(d.skeleton);
  // A piece is its file. One whose file is gone is shown only where a route or a rule still uses it.
  // One that is planned is shown while it waits for its file, as `planned`.
  const wanted = new Set([...objs(sk.routes).flatMap((r) => list(r.pieces)), ...objs(obj(sk.adaptation).rules).flatMap((r) => [r.at, r.to, r.shows])].filter(has).map(String));
  const planned = new Set(list(d.planned));
  const pieces = objs(sk.pieces).map((p) => ({ ...p, name: has(p.name) ? one(p.name) : titled(String(p.id)), page: !!obj(d.pages)[p.id], planned: planned.has(String(p.id)), partOf: obj(d.partOf)[p.id] ?? null, form: obj(d.forms)[p.id] ?? null, main: obj(d.mains)[p.id] ?? null, url: obj(d.urls)[p.id] ?? null }))
    .filter((p) => p.page || p.planned || wanted.has(String(p.id)));
  const pieceById = Object.fromEntries(pieces.map((p) => [p.id, p]));
  const pieceName = (id) => pieceById[id]?.name ?? id;
  const chars = objs(sk.characteristics);
  const charName = (id) => one(chars.find((c) => c.id === id)?.name) || id;
  // A position and a rule are shown by the name typed for them, where there is one.
  const posName = (c, id) => one(objs(chars.find((x) => x.id === c)?.spectrum).find((p) => p.id === id)?.name) || id;
  const rules = objs(obj(sk.adaptation).rules);
  const ruleName = (id) => one(rules.find((r) => r.id === id)?.name) || id;
  // A reader is a position on a characteristic. A route lists the ones it serves, as [characteristic, position].
  const routes = objs(sk.routes).map((r) => ({ ...r, name: has(r.name) ? one(r.name) : titled(String(r.id)), pieces: list(r.pieces).map(String),
    readers: Object.entries(obj(r.for)).flatMap(([c, ps]) => list(ps).map((pos) => [c, pos])) }));
  // The routes that say they serve readers at one position.
  const serving = (c, pos) => routes.filter((r) => r.readers.some(([rc, rp]) => rc === c && rp === pos));
  const links = objs(sk.links);
  const linkOf = (from, to) => links.find((l) => l.from === from && l.to === to);
  // The other routes on which the same two pieces follow each other.
  const alsoOn = (from, to, but) => routes.filter((r) => r.id !== but && r.pieces.some((p, i) => p === from && r.pieces[i + 1] === to));
  const asks = objs(sk.tests);
  const found = (kind, id) => ({
    problems: d.problems.filter((p) => p.kind === kind && (id === undefined || p.id === id)),
    notes: d.notes.filter((p) => p.kind === kind && (id === undefined || p.id === id)),
  });
  const routeName = (id) => routes.find((r) => r.id === id)?.name ?? id;
  // The homework the story is worked on for, as the studio decided it from skeleton.yaml. A studio
  // started before there were stages sends none, and the page then reads the file the same way.
  const stage = STAGES.some(([v]) => v === d.stage) ? d.stage : stageOf(obj(sk.story).stage) ?? (routes.length || chars.length ? "final" : "hw3");
  // Each route with the pieces on it that are shown, in order, and the pieces that are on none. A piece that follows another
  // is not an opening, unless it also starts a route. The openings are what homework 3 asks for, and are all it shows.
  const laid = routes.map((route) => ({ route, ids: [...new Set(route.pieces)].filter((id) => pieceById[id]) })).filter((r) => r.ids.length);
  const on = new Set(laid.flatMap((r) => r.ids)), starts = new Set(laid.map((r) => r.ids[0]));
  const follows = (id) => on.has(String(id)) && !starts.has(String(id));
  const loose = pieces.filter((p) => !on.has(String(p.id))), openings = pieces.filter((p) => !follows(p.id));
  return { d, sk, stage, pieces, pieceById, pieceName, laid, loose, openings, follows, chars, charName, posName, rules, ruleName, routes, routeName, serving, links, linkOf, alsoOn, asks, found, reads: obj(d.reads), effects: obj(d.effects) };
}

// ---------------------------------------------------------------- input boxes
//
// Every box carries the place in skeleton.yaml it writes to, as data-path. A group of
// controls that together make one value (the position a rule is for, say) carries the
// path on the group and says how to read itself with data-as.

const P = (...path) => `data-path="${esc(JSON.stringify(path))}"`;
// Panels carry names only. What a name needs explained sits behind an info mark beside it,
// in full sentences, and opens when the mark is chosen.
const info = (tip, about) => (has(tip) ? `<details class="info" name="info"><summary aria-label="About ${esc(String(about).replace(/<[^>]*>/g, ""))}"><span aria-hidden="true">i</span></summary><span class="tip">${tip}</span></details>` : "");
// A box takes the name shown above it as the name a screen reader says, unless it was given one of its own.
const labelled = (label, control) => { const name = String(label).replace(/<details[\s\S]*?<\/details>/g, "").replace(/<[^>]*>/g, "").trim();
  return name ? String(control).replace(/<(textarea|input|select)\b[^>]*>/, (tag) => (/\saria-label=/.test(tag) ? tag : tag.replace(/^<\w+/, `$& aria-label="${name.replace(/"/g, "&quot;")}"`))) : control; };
// A box carries its name only. What a group of boxes needs explained sits behind the one info mark on the group's heading.
const field = (label, control) => `<div class="field"><span class="lab">${label}</span>${labelled(label, control)}</div>`;
// The text of a group's info mark: what the group is, then a short paragraph for each of its boxes.
const about = (lead, items = []) => `${lead}${items.map(([name, say]) => `<br><br><b>${dot(name)}</b> ${say}`).join("")}`;
const text = (path, value, rows = 2, extra = "") => `<textarea ${P(...path)} rows="${rows}" spellcheck="true" ${extra}>${esc(one(value))}</textarea>${clash(path)}`;
const lines = (path, values) => `<textarea ${P(...path)} data-as="lines" rows="${Math.max(3, list(values).length + 1)}">${esc(list(values).map(one).join("\n"))}</textarea>${clash(path)}`;
const options = (value, opts) => opts.map(([v, l]) => `<option value="${esc(v)}"${String(v) === String(value ?? "") ? " selected" : ""}>${esc(l ?? v)}</option>`).join("")
  + (has(value) && !opts.some(([v]) => String(v) === String(value)) ? `<option value="${esc(value)}" selected>${esc(value)} (not in the story)</option>` : "");
const choice = (path, value, opts) => `<select ${P(...path)}>${options(value, opts)}</select>${clash(path)}`;
const checks = (path, values, opts) => `<span class="checks" ${P(...path)} data-as="checks">${opts.map(([v, l]) =>
  `<label><input type="checkbox" value="${esc(v)}"${list(values).includes(v) ? " checked" : ""} />${l ?? esc(v)}</label>`).join("") || `<i>nothing to choose from yet</i>`}</span>`;
const readback = (label, body) => (has(body) ? `<p class="readback"><span class="lab">${label}</span>${body}</p>` : "");
const gtag = (n) => `<span class="gtag">Graded: criterion ${n}</span>`;
const graded = (name, n, tip) => `<h3>${name}${gtag(n)}${info(tip, name)}</h3>`;
// What is removed or deleted cannot be put back, so the page asks first, where the button is: the
// button turns into the question, with a button to go ahead and one to keep the thing. A part with nothing written
// in it goes at once. Which of the two it is, `toLose` says when the button is pressed, so that words just typed count.
const question = (ask, key) => `<span class="asking" role="alertdialog" aria-label="${esc(ask)}">${esc(ask)} <button class="remove" data-remove="${esc(key)}">${ask.split(" ")[0]}</button><button class="tool" data-asking="">Keep it</button></span>`;
const remove = (path, label, ask) => { const key = JSON.stringify(path); return state.asking === key ? question(ask, key) : `<button class="remove" data-remove="${esc(key)}">${label}</button>`; };
// An item of a list has a small Remove of its own. `of` says to a screen reader which piece it belongs to.
const removeItem = (path, what, of = "") => { const key = JSON.stringify(path);
  return state.asking === key ? question(`Remove ${what}?`, key) : `<button class="tool" data-remove="${esc(key)}" aria-label="${esc(`Remove ${what}${of}`)}">Remove</button>`; };
// Adding starts as a button. The box for the name appears once the button is chosen.
// Small line icons, drawn in the color of the text around them.
const icon = (d) => `<svg class="ic" viewBox="0 0 16 16" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const ICON = { full: icon("M6 2.5H2.5V6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10"), folder: icon("M2 12V4.2a1 1 0 0 1 1-1h3l1.7 1.9H13a1 1 0 0 1 1 1V12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1z"), up: icon("M8 13V3M3.5 7.5 8 3l4.5 4.5"), down: icon("M8 3v10M3.5 8.5 8 13l4.5-4.5"), off: icon("M4 4l8 8M12 4l-8 8"), more: `<svg class="ic" viewBox="0 0 16 16" aria-hidden="true"><circle cx="3" cy="8" r="1.4" fill="currentColor"/><circle cx="8" cy="8" r="1.4" fill="currentColor"/><circle cx="13" cy="8" r="1.4" fill="currentColor"/></svg>` };
// What can be done with one thing, kept behind a button and shown when the button is chosen.
const menu = (about, items) => `<details class="menu" name="menu"><summary aria-label="Options for ${esc(about)}">${ICON.more}</summary><span class="items" role="menu">${items.join("")}</span></details>`;
const menuItem = (path, value, glyph, label, off = false, danger = false) => `<button role="menuitem"${danger ? ` class="danger"` : ""} data-set="${esc(JSON.stringify(path))}" data-value="${esc(JSON.stringify(value))}"${off ? " disabled" : ""}>${glyph}${label}</button>`;
const adder = (kind, label, of) => { const key = of ? `${kind}:${of}` : kind;
  // A name that is refused says why under its box, and what was typed stays in the box.
  return state.adding === key
    ? `<form class="adder" data-new="${kind}"${of ? ` data-of="${esc(of)}"` : ""} novalidate><input name="id" placeholder="name" aria-label="${label}: name"${state.addError ? ` aria-invalid="true" aria-describedby="addwhy"` : ""} /><button>${label}</button><button type="button" class="tool" data-adding="">Cancel</button>${state.addError ? `<span class="clash refused" id="addwhy" role="alert">${esc(state.addError)}</span>` : ""}</form>`
    : `<button class="add" data-adding="${esc(key)}">${label}</button>`; };

// What a new part starts as. Its boxes are empty, so Progress lists what is left to write.
// A piece made here is planned: the studio writes no file, and the piece waits for one.
const fresh = {
  piece: (id, typed) => ({ id, name: typed || titled(id), planned: true }),
  route: (id, typed) => ({ id, name: typed || titled(id), pieces: [], for: {}, why: "" }),
  characteristic: (id, typed) => ({ id, name: typed || titled(id), why: "", spectrum: [] }),
  position: (id, typed) => ({ id, ...(typed && typed !== id ? { name: typed } : {}), is: "" }),
  rule: (id) => ({ id, action: "", rule: "" }),
};
const lists = {
  piece: () => ["pieces"], route: () => ["routes"], characteristic: () => ["characteristics"],
  rule: () => ["adaptation", "rules"], position: (form) => ["characteristics", `#${form.dataset.of}`, "spectrum"],
};

// ---------------------------------------------------------------- pieces, shown

// A piece is a full page, so it is shown as one: drawn at page size in a frame and scaled
// down. `scale` is the share of full size.
const pageUrl = (m, id) => `/repo/stories/${encodeURIComponent(state.name)}/${String(m.pieceById[id]?.url ?? "").split("/").map(encodeURIComponent).join("/")}?v=${obj(m.d.versions)[id] ?? m.d.version ?? 0}`;
function frame(m, id, scale, over) {
  const p = m.pieceById[id];
  if (!p) return `<div class="frame none" style="--s:${scale}"><span>This piece is no longer in the story.</span></div>`;
  if (!p.page) return `<div class="frame none" style="--s:${scale}"><span>${p.partOf ? `Now a part of ${esc(p.partOf)}` : p.planned ? "No file yet" : "Its file is gone"}</span>${over ?? ""}</div>`;
  return `<div class="frame" style="--s:${scale}" data-frame="${esc(pageUrl(m, id))}" data-piece="${esc(id)}">${over ?? `<button class="open" data-open="${esc(id)}" aria-label="Open the piece ${esc(p.name)} at full size"></button>`}</div>`;
}

// Where a piece's file is, for a sentence that starts "Its file is". A planned piece has none yet, which is not the same as one that is gone.
const fileSays = (m, id) => m.pieceById[id]?.main ?? (m.pieceById[id]?.planned ? "not saved yet" : "gone");

// The piece that is open under Pieces runs as itself: it takes clicks and keys, and is as large as the space it has.
const liveFrame = (m, id) => `<div class="frame fit" data-live data-frame="${esc(pageUrl(m, id))}" data-piece="${esc(id)}"></div>`;
// It is never drawn larger than it is: enlarged, its words and lines would blur. At its own size nothing is scaled at all.
const fitTo = (f, width) => { const s = Math.max(0, Math.min(1, (width - 3) / 1200)); f.style.setProperty("--s", s.toFixed(4)); f.classList.toggle("whole", s === 1); };
const fitter = new ResizeObserver((all) => { for (const e of all) { for (const f of e.target.querySelectorAll(":scope > .frame.fit")) fitTo(f, e.contentRect.width); if (e.target.matches(".modes")) fitBar(); } placeTop(); keepClear(); tellSize(); });
// The heights of the tabs and of the names of the two pieces of homework 4 are told to the styles, which place the rest under them.
const highOf = (q) => app.querySelector(q)?.offsetHeight ?? 0;
function placeTop() {
  document.documentElement.style.setProperty("--bar", `${highOf(".modes")}px`);
  document.documentElement.style.setProperty("--names", `${highOf(".pcell:first-child")}px`);
}
// What is scrolled to stops under what stays at the top of the window: the homework tabs, for homework 4 the two pieces with their names and the headings of the critiques and the reader tests, and a question about a new file.
// While a piece has the focus, that is only what is above it. The piece stays in view by itself, and the browser would scroll the page at every key to bring it out from under its own page.
const STAYS = ".pcell:first-child, .pcell.page, .phead, .ptail > .group > h3", stays = (el) => getComputedStyle(el).position === "sticky", inPiece = () => document.activeElement?.tagName === "IFRAME";
function keepClear() {
  const all = inPiece() ? app.querySelectorAll(".modes, .pcell:first-child") : [...app.querySelectorAll(".modes, .newfile"), ...[...app.querySelectorAll(STAYS)].filter(stays)];
  const ends = [...all].map((el) => parseFloat(getComputedStyle(el).top) + el.offsetHeight);
  const clear = `${Math.max(0, ...ends) + (inPiece() ? 0 : 12)}px`;
  document.documentElement.style.scrollPaddingTop = clear;
  document.documentElement.style.setProperty("--clear", clear);
}
// What stays at the top has an edge while the page runs under it. The routes show beside the tabs while the rows are out of view.
function atTop() {
  const bar = app.querySelector(".modes"), rows = app.querySelector(".prows");
  for (const el of app.querySelectorAll(STAYS)) el.classList.toggle("stuck", el.nextElementSibling?.getBoundingClientRect().top < el.getBoundingClientRect().bottom - 1);
  const was = bar?.classList.contains("past");
  bar?.classList.toggle("past", !!rows && rows.getBoundingClientRect().bottom < highOf(".modes") + highOf(".pcell:first-child") + 12);
  if (bar && bar.classList.contains("past") !== was) fitBar();
}
addEventListener("scroll", atTop, { passive: true });
function fitFrames() {
  fitBar();
  placeTop();
  fitter.disconnect();
  for (const f of app.querySelectorAll(".frame.fit")) { fitTo(f, f.parentElement.clientWidth); fitter.observe(f.parentElement); }
  for (const el of app.querySelectorAll(".modes, .pcell:first-child, .pcell.page")) fitter.observe(el);
  keepClear();
  atTop();
  tellSize();
}
// The row of the tabs also holds the folder, the routes and See at full size. What there is no room for goes, the least needed first, and the path only shows with some space left beside it.
const LESS = [["nopath", 40], ["nowords", 16], ["nofull", 0], ["noshow", 0], ["tight", 0], ["nonames", 0], ["noname", 0], ["nohelp", 0], ["nofolder", 0]];
function fitBar() {
  const bar = app.querySelector(".modes");
  if (!bar) return;
  bar.classList.remove(...LESS.map(([c]) => c));
  bar.classList.add("sizing");
  // The path and the words on the buttons show only where they also fit beside the routes, so that nothing moves when those come in. Only "Pieces and data" makes room for them.
  const past = bar.classList.contains("past"), less = (list) => { for (const [c, spare] of list) { if (bar.offsetWidth + spare <= app.clientWidth) break; bar.classList.add(c); } };
  bar.classList.add("past");
  less(LESS.slice(0, 4));
  bar.classList.toggle("past", past);
  if (!past) bar.classList.remove("nowords");
  less(LESS);
  bar.classList.remove("sizing");
}

// Homework 4: the two pieces are as large as the line under them is dragged, and gone when it is dragged further up than their smallest size. Until it is dragged, and again after a double click on it, studio.css says how large they are.
const wideNow = () => app.querySelector(".pcell.page > :not(.grip)")?.getBoundingClientRect().width;
function tellWide() {
  const page = document.documentElement, w = state.pieceWidth ?? null;
  page.classList.toggle("nopieces", w === 0);
  if (w === null) page.style.removeProperty("--wide"); else page.style.setProperty("--wide", `${w}px`);
}
tellWide();
function pieceWidth(w, keep) {
  state.pieceWidth = w === null ? null : w < LEAST - 1 ? 0 : w;
  tellWide();
  // They stop at the size of their page, at the width of their column, and where little would be left for what is written.
  if (state.pieceWidth) state.pieceWidth = wideNow() ?? state.pieceWidth;
  for (const f of app.querySelectorAll(".pcell.page .frame.fit")) fitTo(f, f.parentElement.clientWidth);
  // Keys that are pressed after that are not for a piece that is gone.
  if (state.pieceWidth === 0 && inPiece()) window.focus();
  keepClear();
  tellSize();
  if (keep) try { if (w === null) localStorage.removeItem("studio.pieceWidth"); else localStorage.setItem("studio.pieceWidth", state.pieceWidth); } catch { /* storage is off */ }
}
// The line says how large the pieces are, as a share of their page.
function tellSize() {
  const line = app.querySelector("[data-size]");
  line?.setAttribute("aria-valuenow", Math.round((wideNow() ?? 0) / 12.03));
  if (line) line.title = state.pieceWidth === 0 ? "Drag down to show the pieces" : "Drag to change the size of the pieces";
}
// What is under the line goes along with it, and the page stays where it is. Some browsers would scroll it to keep in place what is under the line.
const sizing = (on) => { document.body.classList.toggle("sizingpieces", on); holdPage(on); };
// Near its end every browser would scroll the page, because it gets shorter with the pieces. So it keeps its length while the line moves, and after that what is in the window, until it is scrolled up.
function holdPage(all) {
  const page = document.body.style, seen = scrollY + innerHeight;
  page.minHeight = all ? `${document.documentElement.scrollHeight}px` : app.getBoundingClientRect().bottom < innerHeight ? `${Math.min(parseFloat(page.minHeight) || seen, seen)}px` : "";
}
addEventListener("scroll", () => { if (document.body.style.minHeight && !document.body.matches(".sizingpieces")) holdPage(false); }, { passive: true });
app.addEventListener("pointerdown", (e) => {
  if (!e.target.closest?.("[data-size]") || e.button) return;
  e.preventDefault();
  const y = e.clientY, wide = wideNow() ?? 0;
  let moved = false;
  // The page may be drawn again while the line is dragged, so what stays holds the mouse.
  app.setPointerCapture(e.pointerId);
  sizing(true);
  const move = (ev) => {
    const by = ev.clientY - y, w = wide + by * 1.6;
    moved ||= Math.abs(by) > 2;
    // Pulled down from nothing, they are back at their smallest size at once. Gone within this drag, they come back a little lower than they went, so that they do not flicker there.
    if (moved) pieceWidth(!wide && by > 8 ? Math.max(LEAST, w) : wide && state.pieceWidth === 0 && w < LEAST + 16 ? 0 : w);
  };
  app.addEventListener("pointermove", move);
  app.addEventListener("lostpointercapture", () => { app.removeEventListener("pointermove", move); sizing(false); if (moved) pieceWidth(state.pieceWidth, true); }, { once: true });
});
app.addEventListener("keydown", (e) => {
  const by = { ArrowUp: -24, ArrowDown: 24 }[e.key];
  if (!by || !e.target.matches?.("[data-size]")) return;
  e.preventDefault();
  sizing(true);
  const w = (wideNow() ?? 0) + by * 1.6;
  pieceWidth(by > 0 ? Math.max(LEAST, w) : w, true);
  requestAnimationFrame(() => requestAnimationFrame(() => sizing(false)));
});
app.addEventListener("dblclick", (e) => {
  if (!document.elementFromPoint(e.clientX, e.clientY)?.matches("[data-size]")) return;
  sizing(true);
  pieceWidth(null, true);
  requestAnimationFrame(() => requestAnimationFrame(() => sizing(false)));
});

// Frames are kept across a redraw, so a piece is not loaded again each time a box is saved.
// Where the browser can move a frame without loading it again, the frames wait on a shelf
// while the page is replaced. Where it cannot, the page is changed in place around them.
const moves = () => "moveBefore" in Element.prototype;
const shelf = Object.assign(document.createElement("div"), { hidden: true });
document.body.append(shelf);
function shelve() {
  for (const el of app.querySelectorAll("iframe[data-key]")) shelf.moveBefore(el, null);
}
function mountFrames() {
  const waiting = new Map([...shelf.children].map((el) => [el.dataset.key, el]));
  // A frame left behind where no piece is shown any more is taken away.
  for (const el of app.querySelectorAll("iframe[data-key]")) if (!el.parentElement.matches(".frame[data-frame]")) el.remove();
  for (const slot of app.querySelectorAll(".frame[data-frame]")) {
    const key = `${slot.dataset.frame}@${slot.closest("[data-slot]")?.dataset.slot ?? ""}`, kept = waiting.get(key), own = slot.querySelector(":scope > iframe");
    // The frame stayed where it was.
    if (own?.dataset.key === key) continue;
    own?.remove();
    if (kept) { waiting.delete(key); slot.moveBefore(kept, slot.firstChild); continue; }
    const live = "live" in slot.dataset;
    const el = Object.assign(document.createElement("iframe"), { src: slot.dataset.frame, title: `The piece ${slot.dataset.piece}`, tabIndex: live ? 0 : -1, className: live ? "live" : "" });
    el.dataset.key = key;
    coming.add(el);
    el.addEventListener("load", () => coming.delete(el), { once: true });
    if (live) el.addEventListener("load", () => { try { el.contentWindow.addEventListener("focus", () => { fromPiece = true; keepClear(); }); } catch { /* a piece that has gone to another site */ } });
    slot.prepend(el);
  }
  shelf.replaceChildren();
  fitFrames();
}

// The frames whose page is still loading. `framesIn` waits for those on the page, and no longer than `most` milliseconds.
const coming = new Set();
const framesIn = (most) => Promise.race([new Promise((go) => setTimeout(go, most)), Promise.all([...coming].filter((el) => el.isConnected || !coming.delete(el)).map((el) => new Promise((go) => el.addEventListener("load", go, { once: true }))))]);

// From one homework to another the page changes in one movement, as studio.css says: the light of the tab slides to the one that was
// chosen, and what is under it changes with it. The tabs stay where they are in the window, and the page under them starts from its top.
// A browser with no view transitions only slides the tab, and one that is asked for less motion changes the page at once.
const TURN = { duration: 320, easing: "cubic-bezier(0.3, 0.7, 0.2, 1)" };
let turning = null, hurry = null;
const tabsNow = () => [...app.querySelectorAll('.modes [role="tab"]')];
async function turnPage() {
  const html = document.documentElement, tabs = tabsNow(), on = tabs.findIndex((t) => t.getAttribute("aria-selected") === "true"), to = STAGES.findIndex(([v]) => v === state.turn), y = scrollY;
  const was = tabs[on] && { left: tabs[on].offsetLeft, width: tabs[on].offsetWidth, colors: tabs.map((t) => getComputedStyle(t).color) };
  state.turn = null;
  const top = app.querySelector(".top")?.offsetHeight ?? 0, change = () => { html.style.removeProperty("--up"); render(); scrollTo({ top: Math.min(y, app.querySelector(".top")?.offsetHeight ?? 0) }); atTop(); };
  if (calm || !was) return change();
  if (!document.startViewTransition) { change(); return slideTab(was); }
  // A card that is in view before the change is known by one name before and after it. A piece that is on the page twice has the name once, and a card that is partly out of its row has none.
  const names = new Map(), cards = () => app.querySelectorAll(".rcard[data-piece]");
  const nameCards = (first) => { const had = new Set(); for (const el of cards()) { const id = el.dataset.piece, r = el.getBoundingClientRect(), o = (el.closest(".prows") ?? app).getBoundingClientRect();
    if (had.has(id) || r.bottom < 0 || r.top > innerHeight || r.left < o.left - 1 || r.right > o.right + 1) continue;
    had.add(id); if (first) names.set(id, `card-${names.size}`); el.style.viewTransitionName = names.get(id) ?? ""; } };
  html.classList.add("turning");
  // On a page that is scrolled, Safari leaves out of its picture what sticks to the top of the window, and shows a scroll made during the change before the new page is there.
  // So the tabs do not stick while the page turns. Tabs that are at the top are fixed there, and the page is scrolled before it turns, with everything under them moved up by as much.
  if (y > top) { html.classList.add("held"); html.style.setProperty("--up", `${top - y}px`); scrollTo({ top }); }
  html.style.setProperty("--dir", to < on ? -1 : 1);
  nameCards(true);
  // The new page is shown once the pages of its pieces are in, so that none of them comes in empty.
  const turn = document.startViewTransition(async () => { change(); nameCards(); await framesIn(260); });
  hurry = () => turn.skipTransition();
  turning = turn.finished.catch(() => {}).then(() => { turning = hurry = null; html.classList.remove("turning", "held"); html.style.removeProperty("--dir"); for (const el of cards()) el.style.viewTransitionName = ""; });
  turn.ready.then(() => slideTab(was), () => {});
  return turn.updateCallbackDone.catch(() => {});
}
// While the page turns, pictures stand in for the tabs and a press goes through them. A press on the band is given to the button it was meant for, on the page that has turned.
addEventListener("click", (e) => {
  const band = turning && !e.target.closest?.(".modes :is(button, summary)") && app.querySelector(".modes")?.getBoundingClientRect();
  if (!band || e.clientY < band.top || e.clientY > band.bottom) return;
  e.preventDefault(); e.stopPropagation(); hurry();
  turning.then(() => document.elementFromPoint(e.clientX, e.clientY)?.closest(".modes :is(button, summary)")?.click());
}, true);
function slideTab(was) {
  const nav = app.querySelector(".modes nav"), tabs = tabsNow(), on = tabs.find((t) => t.getAttribute("aria-selected") === "true");
  if (!on) return;
  const paper = Object.assign(document.createElement("span"), { className: "paper" }), at = (left, width) => ({ left: `${left}px`, width: `${width}px` });
  nav.prepend(paper);
  nav.classList.add("sliding");
  paper.animate([at(was.left, was.width), at(on.offsetLeft, on.offsetWidth)], { ...TURN, fill: "both" }).finished.catch(() => {}).then(() => { paper.remove(); nav.classList.remove("sliding"); });
  tabs.forEach((t, i) => t.animate([{ color: was.colors[i] }, { color: getComputedStyle(t).color }], TURN));
}

// A piece at full size, over the page: the whole piece at once, as in a slide show, with nothing to
// scroll. It is drawn at its own size, and made smaller only when it is larger than the window.
// A page that grows with its frame, as one of 100vh with a margin does, has no height of its own.
// It is shown one screen high, and scrolls.
const big = Object.assign(document.createElement("dialog"), { className: "big" });
document.body.append(big);
let bigSize = null;
// The pieces with a page that can be gone through there, each under the name of its route, and the one it opens with. For homework 3 they are the
// openings. For homework 4 they are the pieces of every route, and it opens with the new piece of the route that is open. For the final project they are those of the open route.
function sheets(m) {
  const { row, open } = m.stage === "hw3" ? {} : openIn(m), on = (r) => (r?.route ? r.route.name : "Not on a route"), pages = (ids) => ids.map((id) => m.pieceById[id]).filter((p) => p?.page);
  const at = m.stage === "final" && state.view === "map" && state.pop?.kind === "piece" ? m.laid.find((r) => String(r.route.id) === state.pop.lane && r.ids.includes(state.pop.id)) : null;
  const groups = m.stage === "hw3" ? [{ pieces: pages(m.openings.map((p) => p.id)) }] : m.stage === "hw4" ? [...m.laid, ...(row && !row.route ? [row] : [])].map((r) => ({ name: on(r), pieces: pages(r.ids) })) : [{ name: on(at ?? row), pieces: pages((at ?? row)?.ids ?? []) }];
  const all = groups.flatMap((g) => g.pieces), chosen = m.stage === "hw3" ? state.piece : at ? state.pop.id : m.stage === "hw4" && row?.route && row.ids.indexOf(String(open.id)) < 2 ? row.ids[1] ?? row.ids[0] : open?.id;
  return { groups: groups.filter((g) => g.pieces.length), first: all.find((p) => p.id === chosen) ?? all.find((p) => row?.ids.includes(String(p.id))) ?? all[0] };
}
const fullButton = (m) => (sheets(m).first ? `<button class="full" data-full aria-haspopup="dialog" aria-label="See at full size" title="See at full size">${ICON.full}<span>See at full size</span></button>` : "");
function openPiece(id) {
  const m = model(), p = m.pieceById[id], its = sheets(m).groups;
  if (!p?.page) return;
  const groups = its.some((g) => g.pieces.includes(p)) ? its : [{ pieces: [p] }];
  big.innerHTML = `<form method="dialog">${groups.flatMap((g) => g.pieces).length < 2 ? `<h2>${esc(p.name)}</h2>` : `<nav aria-label="Pieces">${groups.map((g) => `<span class="ofroute">${g.name ? `<span class="rn">${esc(g.name)}</span>` : ""}${g.pieces.map((q) => `<button type="button" data-sheet="${esc(q.id)}">${esc(q.name)}</button>`).join("")}</span>`).join("")}</nav>`}<button class="back">Close</button></form>
    <div class="show"></div>`;
  big.showModal();
  showSheet(m, p);
  big.querySelector('[aria-pressed="true"]')?.focus();
}
// One of them, in the window that is open.
function showSheet(m, p) {
  const room = big.querySelector(".show");
  for (const b of big.querySelectorAll("[data-sheet]")) b.setAttribute("aria-pressed", b.dataset.sheet === String(p.id));
  room.innerHTML = `<div class="sheet"><iframe src="${esc(pageUrl(m, p.id))}" title="The piece ${esc(p.name)}"></iframe></div>`;
  const el = room.querySelector("iframe"), sheet = room.querySelector(".sheet");
  let tall = 750, tries = 0;
  // How tall the page is in a frame of one height.
  const at = (h) => { el.style.height = `${h}px`; const doc = el.contentDocument; return Math.max(doc?.documentElement?.scrollHeight ?? 0, doc?.body?.scrollHeight ?? 0); };
  const fit = () => {
    if (!el.isConnected) return;
    // Asked again whenever the page changes size, because a chart may be drawn late.
    const needs = at(tall), more = needs - tall;
    if (tries < 16 ? more > 0 && at(needs) - needs >= Math.max(8, more) : more >= 8) [tall, tries] = [750, 16]; else if (more > 0 && tries < 16) { tall = needs; tries++; }
    const s = Math.min(1, room.clientWidth / 1200, room.clientHeight / tall);
    el.style.height = `${tall}px`;
    el.style.transform = `scale(${s})`;
    Object.assign(sheet.style, { width: `${1200 * s}px`, height: `${tall * s}px` });
  };
  el.addEventListener("load", () => { fit(); const w = el.contentWindow, d = el.contentDocument;
    if (d?.body && w.ResizeObserver) { const seen = new w.ResizeObserver(fit); seen.observe(d.documentElement); seen.observe(d.body); } });
  bigSize = fit;
  fit();
}
addEventListener("resize", () => bigSize?.());
big.addEventListener("close", () => { bigSize = null; big.replaceChildren(); });
big.addEventListener("click", (e) => { const id = e.target.closest("[data-sheet]")?.dataset.sheet, m = id && model();
  if (id) { if (m.pieceById[id]?.page) showSheet(m, m.pieceById[id]); } else if (e.target === big || e.target.matches(".show")) big.close(); });

// ---------------------------------------------------------------- the Pieces tab

// Said once in each group's info mark, because the file keeps the text of a box on one line.
const ONE_PARAGRAPH = ["One paragraph to a box", "A line break is saved as a space."];
const PIECE_TIP = about("A piece is one full page of your story: its charts, its own words and its claim. You make each piece and justify its design here, before you lay pieces out as a story. Each row is a route, in the order its reader meets the pieces. Add to a route, or start another, under Story.", [
  ["Making a piece", "Add a file to the story's pieces folder. It is listed here as soon as it is saved, under the name of the file. A plain page is a file ending in .html, written in HTML, CSS and JavaScript. A React piece is a file ending in .jsx, or .tsx for TypeScript, whose default export is the component. Draw the chart with D3 or Vega-Lite. Both can be imported by name, as in import * as d3 from \"d3\". In a plain page, put the import in &lt;script type=\"module\"&gt;."],
  ["Planning a piece", "To write about a piece before it has a file, choose Plan a piece and name it. The studio writes no file. The piece is listed with the file name to save, and Progress counts it as a problem until that file is saved. What you write is kept."],
  ["What a piece must hold", "Its own chart code: what draws the chart, and what answers the reader when they point, click or drag. A picture of a chart, or a page that borrows its chart from another app, stays still here and gives the agent nothing to change."],
  ["Changing a piece", "Edit its file with your own editor. The studio shows the change as soon as you save. Keep a data file beside the piece, in the same folder, and load it by its name."],
  ["Removing a piece", "Delete its file. A planned piece is taken off with Remove this plan. What you wrote about it stays in skeleton.yaml, and comes back with a file of that name, or when you plan a piece of that name. Renaming a file makes a new piece."],
]);
const HOW_TIPS = [
  ["Analysis tasks", "What must be calculated, filtered, grouped or compared to answer the question."],
  ["Data pattern", "The pattern in the resulting data that would provide evidence for an answer."],
  ["Audience action", "What the reader must do in the visualization to recognize that pattern, such as compare values, follow a trend, find an outlier, rank categories, or judge a distribution."],
  ONE_PARAGRAPH,
];
const OPENING_TIP = about("These say who the piece opens the story for and what it should let them answer first, as in homework 3. Write them before you make the piece: choose Plan a piece, at the top of Pieces, to get these boxes before the piece has a file.", [
  ["Audience", "Who this opening should serve."],
  ["Opening question", "The one concrete question the piece should help this audience answer first."],
  ["Reasoning", "Why this question is a useful place for this audience to begin."],
  ...HOW_TIPS,
]);
// A piece that comes after another on its route.
const FOLLOW_TIP = about("These say what the piece lets its audience answer, after the pieces before it on the route.", [
  ["Audience", "Who the piece should serve. The pieces on one route share one audience."],
  ["Question", "The one concrete question the piece should help this audience answer."],
  ["Reasoning", "Why this audience would ask it at this point of the route."],
  ...HOW_TIPS,
]);
const ENC_TIP = "List each important encoding of the finished piece: the mark, the visual channel it uses, and what information the encoding represents, as in homework 3. A mark is a point, a line, an area such as a bar, or text. A channel is horizontal or vertical position, length, color, size or shape. What it represents may be a field of the data or the result of a calculation, such as a median. The agent reads this to know what each part of the chart means before it changes one.";
// The three boxes of a piece's panel on the map.
const JUST_TIP = about("These boxes say why the piece is designed the way it is. They belong to the piece, so they read the same on every route it is on. Criterion 2 grades them.", [
  ["Objective", "One sentence, carried over from Pieces: This visualization should help [audience] answer [question] by making it easy to [action with the data pattern] by using [encodings]."],
  ["Emphasis", "What the piece emphasizes so that its reader can answer the question, and what it leaves secondary."],
  ["Assumes", "What the reader must already have for the piece to make sense. When an earlier piece gives it, name that piece. There are four kinds of assumption to think of. Visual: the chart forms, encodings and interactions the reader can read. Semantic: the terms, the data and the methods the reader knows the meaning of. Personal: who the reader is, and the choices they made earlier. Narrative: what the reader has been shown and accepts, and the question this piece answers. The agent reads this before it sends a reader past a piece or onto another route."],
  ONE_PARAGRAPH,
]);
// Homework 3 has its own words for these. They leave out what comes later: what a reader changes, the routes and the agent.
const ADDING_TIP = "Save the piece in the story's pieces folder, under any name. A plain page is a file ending in .html. A React piece is a file ending in .jsx, or .tsx for TypeScript, whose default export is the component. Draw the chart with D3 or Vega-Lite. Both can be imported by name, as in import * as d3 from \"d3\". In a plain page, put the import in &lt;script type=\"module\"&gt;. Keep the data file in the same folder, and load it by its name.";
const HW3_PIECE_TIP = about("A piece is one full page of your story, with its charts and its own words. HW3 asks for two, and each has a row at the top of the page.", [
  ["Before a piece has its file", "Fill in its boxes, under Opening A or Opening B. Once you add the file, the piece is named after it."],
  ["Adding the file", ADDING_TIP],
  ["Changing a piece", "Edit its file with your own editor. The studio shows the change as soon as you save."],
  ["Renaming or deleting a file", "What you wrote about the piece stays. The piece takes the new name, or waits for a file again. An extra file, such as a backup copy, is listed as a piece too. Keep it out of the folder."],
]);
const HW3_OPENING_TIP = OPENING_TIP.replace(/^[^<]*/, "These say who the piece opens the story for and what it should let them answer first. Write them before you make the piece.");
// Homework 4 has its own too: what a route is, and what the new piece on each of them needs.
const HW4_PIECE_TIP = about("Each row at the top of the page is a route: the pieces that one audience reads, in order. A route starts with an opening from HW3. Here you add one new piece after it, which the reader can change.", [
  ["The HW3 piece", "What you wrote about it is here to read."],
  ["Before the new piece has its file", "Fill in its boxes. Once you add the file, the piece is named after it."],
  ["Adding the file", ADDING_TIP],
  ["Which route a file is for", "The studio asks while a new piece waits for its file. To move a file later, use the button with three dots above its page."],
  ["Not on a route", "A piece on neither route is in the last row. Open it to put it on a route."],
]);
const NEW_TIP = about("These say what the new piece lets the same audience answer next. Write them before you make the piece.", [
  ["Audience", "The audience of your HW3 piece."],
  ["Question", "The one concrete question this audience would ask next, and that the HW3 piece cannot answer well."],
  ["Reasoning", "Why this question is useful to this audience, and why it needs interaction."],
  ...HOW_TIPS,
]);
const HW3_ENC_TIP = "List each important encoding of the finished piece: the mark, the visual channel it uses, and what information the encoding represents. A mark is a point, a line, an area such as a bar, or text. A channel is horizontal or vertical position, length, color, size or shape. What it represents may be a field of the data or the result of a calculation, such as a median.";
const LINK_TIP = about("A link says how two pieces that follow each other are connected. Criterion 2 grades the links.", [
  ["Transition", TRANSITION_TIP],
  ["What the reader notices", "What the reader notices on the piece above."],
  ["The question it raises", "The question this raises for the reader, which the piece below answers. End it with a question mark."],
  ["Why this transition", "Why this kind of transition suits this point in the route, for the readers the route serves."],
  ONE_PARAGRAPH,
]);
const ROUTE_TIP = about("A route is pieces in the order a reader meets them. Criterion 3 grades each route by the readers it names and its reason.", [
  ["Name", "A short name for the route. It is shown at the top of its lane."],
  ["Readers it serves", "The readers this route is for, named by their positions on your characteristics. Name as few or as many positions as you mean."],
  ["Why it exists", "What this route does for those readers that your other routes do not."],
  ["Delete this route", "Its pieces stay in the story."],
  ONE_PARAGRAPH,
]);
const OBJ_TIP = about("One sentence that connects what you planned for the piece to the encodings in the finished piece, as in homework 3: This visualization should help [audience] answer [opening question] by making it easy to [action with data pattern] by using [encodings].");
// How a piece the reader can change works, and the states it was looked at in, in the student's own words.
const INTERACT_TIP = about("For a piece the reader can change, as in homework 4. Say in your own words how the interaction works. A static piece from homework 3 does not have one.", [
  ["What to say", "What one thing the reader changes and the values it can take, and with which control or direct manipulation. Why that control suits the audience and the task, and why you chose it over a plausible alternative. Which views respond, what each one adds to the answer, why showing them together helps, and how the reader can tell they are linked. What stays the same across states, such as encodings, scales or reference values, so the reader can compare states, and how any changes affect comparison. What the piece shows when a selection is empty or at an extreme. How the title, the annotations and the concluding statement stay true as the state changes."],
  ONE_PARAGRAPH,
]);
const HW4_INTERACT_TIP = INTERACT_TIP.replace(/^[^<]*/, "How the interaction of the new piece works, in your own words.");
const STATES_TIP = about("Homework 4 asks you to look at each interactive piece in at least three states, at full size: the state it opens in, one other state a reader is likely to choose, and an empty or extreme state. Write each state test in its own box, in your own words.", [
  ["What a state test says", "Which state it is. Whether every view shows the same selection. Whether every number and claim in the text agrees with what is displayed. Whether anything is clipped, overlapping or unreadable. What you fixed, and any state you removed and why."],
  ONE_PARAGRAPH,
]);
const HW4_STATES_TIP = STATES_TIP.replace(/^[^<]*/, "Look at the new piece at full size in at least three states: the one it opens in, one other that a reader is likely to choose, and an empty or extreme one. Write each state test in its own box, in your own words.");
// What a first-time reader would misread or miss on the pieces of a route.
const CRIT_TIP = about("A critique is one readability problem that a first-time reader from this route's audience would have, on any piece of the route. Readability is whether a reader can make out what is on the page: read its text, tell its marks and colors apart, and find what each label, legend and control refers to. Open the pieces at full size, and look at an interactive piece in more than one state. For homework 4, first write the two most important problems yourself, without AI. Then add the two most important ones that an AI finds, and tick Found by AI on each.", [
  ["What a critique says", "Which piece, where the problem is, and what a reader would be unable to read, be slowed down by, or miss."],
  ["Your decision", "Choose Fix, Leave or Reject. Under Why, say why that is right for your audience. If you change an encoding or a scale, update the piece's Encodings and Interaction too, and say under Why how the change affects the reader's ability to compare states."],
  ["What to look for", "Text that is too small, too faint or too dense. Text, legends or marks that overlap, are clipped or run off the page. Colors that cannot be told apart, or more of them than a reader can keep track of. A legend or label far from what it names. A control far from what it changes, or with no sign of what it is set to. Anything that reads differently from one piece to the next. Information that the audience's question does not need, or that makes the main message harder to find."],
  ONE_PARAGRAPH,
]);
// A list of more than three items can be collapsed to its heading, which then says how many there are. It opens by itself when something in it could not be saved.
const LONG = 3, foldKey = (path) => `${state.name}\n${JSON.stringify(path)}`;
const folded = (path, n) => n > LONG && state.folded.has(foldKey(path)) && !mine().some((r) => (r.conflict || r.refused) && JSON.stringify(r.path).startsWith(`${JSON.stringify(path).slice(0, -1)},`));
const foldTool = (path, n, what) => (n > LONG ? `<button class="tool fold" data-fold="${esc(JSON.stringify(path))}" aria-expanded="${!folded(path, n)}" aria-label="${esc(folded(path, n) ? `Show all ${n} ${what}` : `Collapse ${what}`)}">${folded(path, n) ? `Show all ${n}` : "Collapse"}</button>` : "");
const groupOf = (path, n) => `group${folded(path, n) ? " folded" : ""}`;
// A list whose items are each one box of free text. `path` is the list, and `box` the key an item's text is kept under.
const freeList = (path, items, box, name, add, tip, notes = "") => `<section class="${groupOf(path, objs(items).length)}" data-list="${esc(String(path.at(-1)))}"><h3>${name}${info(tip, name.toLowerCase())}${foldTool(path, objs(items).length, `${add}s`)}</h3>
  ${notes}
  ${objs(items).map((x, i) => `<div class="crit" ${P(...path, i)} data-as="map"><textarea rows="3" data-key="${box}" spellcheck="true" aria-label="${esc(`${add} ${i + 1}`)}">${esc(one(x[box]))}</textarea>
    ${removeItem([...path, i], `${add} ${i + 1}`)}${clash([...path, i])}</div>`).join("")}
  <p class="acts"><button class="add plus" data-add="${esc(JSON.stringify(path))}" data-value="${esc(JSON.stringify({ [box]: "" }))}">Add a ${add}</button></p></section>`;
// A readability critique is a card: the problem, a tick when an AI found it, the decision (fix,
// leave or reject) and the reason for it. A critique written as one text before these boxes keeps
// that text as its problem. Critiques are written for a route, and `r` is its row. An older story may
// have some on a piece. They are shown before the route's own, each with the name of its piece, so that a new one is the last.
const DECISIONS = [["fix", "Fix"], ["leave", "Leave"], ["reject", "Reject"]];
function critList(m, r, notes = "") {
  const path = r.route ? ["routes", `#${r.route.id}`, "critiques"] : null, of = (id) => ["pieces", `#${id}`, "critiques"];
  const all = [...r.ids.flatMap((id) => objs(m.pieceById[id].critiques).map((x, i) => [[...of(id), i], x, m.pieceName(id)])), ...(path ? objs(r.route.critiques).map((x, i) => [[...path, i], x, ""]) : [])];
  if (!path && !all.length) return "";
  return `<section class="${path ? groupOf(path, all.length) : "group"}" data-list="critiques"><h3>Readability critiques${path ? ` of this route (${esc(r.route.name)})` : ""}${info(m.stage === "hw4" ? CRIT_TIP.replace("For homework 4, first", "First") : CRIT_TIP, "readability critiques")}${path ? foldTool(path, all.length, "critiques") : ""}</h3>${notes}
  ${all.map(([at, x, name], i) => { const ai = x.ai === true;
    return `<div class="hw4card" role="group" aria-label="Critique ${i + 1}">
      <div class="cardhead"><span class="cardname">Critique ${i + 1}${name ? `<span class="quiet"> on ${esc(name)}</span>` : ""}</span>
        <button type="button" class="tick" role="checkbox" aria-checked="${ai}" data-set="${esc(JSON.stringify([...at, "ai"]))}" data-value="${!ai}">Found by AI</button>
        ${removeItem(at, `critique ${i + 1}`)}${clash(at)}</div>
      <div class="critrow">${field("Problem", text([...at, "critique"], x.critique, 3))}
      <div class="field"><span class="lab">Decision</span><span class="seg" role="group" aria-label="Decision on critique ${i + 1}">${DECISIONS.map(([v, l]) =>
        `<button type="button" aria-pressed="${x.decision === v}" data-set="${esc(JSON.stringify([...at, "decision"]))}" data-value="${esc(JSON.stringify(x.decision === v ? "" : v))}">${l}</button>`).join("")}</span></div>
      ${field("Why", text([...at, "reason"], x.reason, 2))}</div>
    </div>`; }).join("")}
  ${path ? `<p class="acts"><button class="add plus" data-add="${esc(JSON.stringify(path))}" data-value="${esc(JSON.stringify({ critique: "", ai: false, decision: "", reason: "" }))}">Add a critique</button></p>` : ""}</section>`;
}
// A reader test is a card: who the reader is, their answers to the three questions homework 4
// asks, and what was revised because of it. A test written as one text before these boxes keeps
// that text, under Notes. The story has one list of them, shown whichever route or piece is open.
const READER_TIP = about("A reader test tries your interactive pieces on a person who has not seen them, as in homework 4. Without explaining the piece, ask what they can change and what they expect to happen. Have them change it, and ask what the page shows now. Then ask whether there was anything they could not read or had to search for.", [
  ["What a test says", "Who the reader is, and what they said and did for each of the three questions. Then what you revised because of it, and why."],
  ONE_PARAGRAPH,
]);
const READER_QS = [["expect", "What can you change here? <span>What do you expect to happen when you do?</span>"], ["after", "Now change it. <span>What is the page showing you now?</span>"], ["missed", "Was there anything you could not read or had to search for?"]];
const readerList = (m, whole = false) => `<section class="${groupOf(["readers"], objs(m.sk.readers).length)}${whole ? " whole" : ""}" data-list="readers"><h3>Reader tests${info(m.stage === "final" ? READER_TIP : READER_TIP.replace(", as in homework 4", ""), "reader tests")}${foldTool(["readers"], objs(m.sk.readers).length, "reader tests")}</h3>
  ${m.stage === "final" ? `<p class="quiet">One list for the whole story.</p>${found(m.found("readers"))}` : whole && m.laid.length > 1 ? `<p class="quiet">Show ${m.laid.length === 2 ? "your two" : "all your"} new pieces to someone who has not seen them, such as a final project teammate. They can comment on ${m.laid.length === 2 ? "either" : "any"} route.</p>` : ""}
  ${objs(m.sk.readers).map((x, i) => { const at = ["readers", i];
    return `<div class="hw4card" role="group" aria-label="Reader test ${i + 1}">
      <div class="cardhead"><span class="cardname">Reader test ${i + 1}</span>
        ${removeItem(at, `reader test ${i + 1}`)}${clash(at)}</div>
      ${field("Who the reader is", text([...at, "reader"], x.reader, 1))}
      <div class="askrow">${READER_QS.map(([k, q], n) => field(`${n + 1}. ${q}`, text([...at, k], x[k], 2))).join("")}</div>
      ${field("What you revised because of it, and why", text([...at, "revised"], x.revised, 2))}
      ${has(x.test) ? field("Notes", text([...at, "test"], x.test, 2)) : ""}
    </div>`; }).join("")}
  <p class="acts"><button class="add plus" data-add='["readers"]' data-value="${esc(JSON.stringify({ reader: "", expect: "", after: "", missed: "", revised: "" }))}">Add a reader test</button></p></section>`;

const piecesFolder = () => `<code>stories/${esc(state.name)}/pieces/</code>`;
// How a piece's interaction works, in one box. It is there from the start for the new piece of homework 4, which is `asked` for it.
// Any other piece may be static, so its box is added with a button. A box that still holds text not saved stays drawn even when its
// key is gone from the file, so that the clash can be settled there.
const hasInteraction = (p) => p.interaction != null || records.has(`${state.name}\n${JSON.stringify(["pieces", `#${p.id}`, "interaction"])}`);
const interactionHtml = (p, tip, asked = false) => { const at = ["pieces", `#${p.id}`, "interaction"];
  return `<section class="group" data-list="interaction"><h3>Interaction${info(tip, "the interaction")}</h3>
    ${!asked && !hasInteraction(p) ? `<p class="acts"><button class="add plus" data-set="${esc(JSON.stringify(at))}" data-value="${esc(JSON.stringify(""))}" data-focus>Add the interaction</button></p>`
      : `<div class="crit one">${text(at, p.interaction, 5, 'aria-label="Interaction"')}${asked ? "" : removeItem(at, "the interaction")}</div>`}</section>`; };
const statesHtml = (p, tip) => freeList(["pieces", `#${p.id}`, "states"], p.states, "state", "States tested", "state test", tip);

// What a screen reader says for a box, where two pieces are side by side and have the same boxes: its name, and which of the two pieces it is of.
const sayOf = (label, who) => (who ? `aria-label="${esc(`${label}, ${who}`)}"` : "");
// The six boxes homework 3 asks for about an opening. A piece that comes after another on its route has the same ones, and its question is no longer the opening one.
const six = (follows) => [["audience", "Audience"], ["question", follows ? "Question" : "Opening question"], ["reasoning", "Reasoning"], ["analysis", "Analysis tasks"], ["pattern", "Data pattern"], ["task", "Audience action"]];
const sixBoxes = (p, follows, who = "") => six(follows).map(([key, label]) => field(label, text(["pieces", `#${p.id}`, key], p[key], 2, sayOf(label, who))));
// What is written on another tab is there to read: the same words, where the box would be.
const fixed = (v) => `<p class="fixed">${esc(one(v))}</p>`;
const fixedField = (label, v, note = "") => `<div class="field"><span class="lab">${label}</span>${fixed(v)}${note && `<span class="sub">${note}</span>`}</div>`;
// What homework 3 asks for about the finished piece: its encodings and its objective.
function encodingsHtml(m, p, who = "") {
  const at = ["pieces", `#${p.id}`, "encodings"], enc = objs(p.encodings), final = m.stage === "final", of = who ? `, ${who}` : "";
  return `<section class="${groupOf(at, enc.length)}"><h3>Encodings${info(final ? ENC_TIP : HW3_ENC_TIP, "encodings")}${foldTool(at, enc.length, `encodings${of}`)}</h3>
      ${enc.length ? `<div class="enc"><span class="lab">Mark</span><span class="lab">Channel</span><span class="lab">What it represents</span><span></span>
        ${enc.map((e, i) => `<span class="encrow" ${P(...at, i)} data-as="map">${[["mark", "Mark"], ["channel", "Channel"], ["represents", "What it represents"]].map(([k, label]) => `<textarea rows="1" data-key="${k}" aria-label="${label} of encoding ${i + 1}${of}"${final ? ` placeholder="${label}"` : ""}>${esc(one(e[k]))}</textarea>`).join("")}</span>${removeItem([...at, i], `encoding ${i + 1}`, of)}${clash([...at, i])}`).join("")}</div>` : ""}
      <p class="acts"><button class="add plus" data-add="${esc(JSON.stringify(at))}" data-value="${esc(JSON.stringify({ mark: "", channel: "", represents: "" }))}"${sayOf("Add an encoding", who) && ` ${sayOf("Add an encoding", who)}`}>Add an encoding</button></p></section>`;
}
const objectiveHtml = (m, p, who = "", asks = "opening question") => `<section class="group"><h3>Visualization objective${info((m.stage === "final" ? OBJ_TIP : OBJ_TIP.replace(", as in homework 3:", ":")).replace("[opening question]", `[${asks}]`), "the visualization objective")}</h3>
      ${text(["pieces", `#${p.id}`, "objective"], p.objective, 4, `aria-label="${esc(`Visualization objective${who ? `, ${who}` : ""}`)}"`)}</section>`;
// The same two under homework 4, for the piece of homework 3. The list is `shut` while the one of the new piece beside it is collapsed.
const encodingsRead = (p, shut = false) => { const enc = objs(p.encodings);
  return `<section class="group${shut ? " folded" : ""}"><h3>Encodings</h3>${enc.length ? `<div class="enc three"><span class="lab">Mark</span><span class="lab">Channel</span><span class="lab">What it represents</span>${enc.map((e) => fixed(e.mark) + fixed(e.channel) + fixed(e.represents)).join("")}</div>` : fixed("")}</section>`; };
const objectiveRead = (p) => `<section class="group"><h3>Visualization objective</h3>${fixed(p.objective)}</section>`;
// The boxes about the finished piece show once it has its file. They stay while they hold anything, saved or still being typed, so a file that is away for a moment takes nothing off the page.
const AFTER = ["encodings", "objective", "interaction", "states"];
const finished = (p) => p.page || AFTER.some((k) => (Array.isArray(p[k]) ? objs(p[k]).length > 0 : has(p[k]))) || mine().some((r) => r.path[1] === `#${p.id}` && AFTER.includes(r.path[2]));
// Whether anything is written about a piece, or is being written now.
const told = (p) => ["audience", "question", "reasoning", "analysis", "pattern", "task", "objective", "emphasis", "assumes", "interaction"].some((k) => has(p[k])) || ["encodings", "states", "critiques"].some((k) => objs(p[k]).length)
  || mine().some((r) => r.path[1] === `#${p.id}`) || !!document.activeElement?.closest?.("[data-path]")?.dataset.path.includes(`"#${p.id}"`);
const LATER = `<p class="later">Encodings and Visualization objective show here once this piece has its file.</p>`, LATER4 = `<p class="later">The rest of HW4 shows here once this piece has its file.</p>`;
// Beyond the two openings, a piece that waits for its file can be taken off the page, unless it is on a route. What was written about it stays in the file.
const removePiece = (p) => (p.planned ? `<p class="acts">${remove(["pieces", `#${p.id}`, "planned"], "Remove this piece", "Remove this piece? What you wrote about it stays in skeleton.yaml.")}</p>` : "");

// The page of a piece, running, under the name of its file. `items` is what can be done with the file, in a menu.
const fileName = (p) => String(p.main ?? "").replace(/^pieces\//, "");
const fileLine = (p, items = []) => (p.page ? `<div class="pfile"><code>${esc(fileName(p))}</code>${items.length ? menu(p.name, items) : ""}</div>` : "");
// A piece that waits for its file says so where its page will be. `spare` are pieces on no route, whose file it can take.
const pageBox = (m, p, spare = []) => (p.page ? `<div class="live1">${liveFrame(m, p.id)}</div>` : `<div class="nopage"><p>This piece shows here once you save its file (.html, .jsx or .tsx) in the <code>pieces</code> folder.</p>${!spare.length ? "" : `
    <p>Or use a file that is not on a route:</p><p class="spare">${spare.map((q) => `<button class="add" data-give="${esc(p.id)}" data-file="${esc(q.id)}">${esc(fileName(q))}</button>`).join("")}</p>`}</div>`);
// A file that went to the wrong piece is moved, or two pieces swap theirs.
const moveItem = (p, to, label) => `<button role="menuitem" data-move="${esc(p.id)}" data-to="${esc(to)}">${esc(label)}</button>`;
const moveItems = (p, others, place = (q) => q.name) => others.filter((q) => q.id !== p.id).map((q) => moveItem(p, q.id, q.planned ? `Move this file to ${place(q)}` : `Swap files with ${q.name}`));

// ---------------------------------------------------------------- pieces in rows
//
// A piece is a small card with its name and its page. Homework 3 has a row for each opening,
// with its audience beside it. Homework 4 and the final project have a row for each route, with
// its pieces in the order a reader meets them, and a last row for the pieces that are on none.

const ROW = 0.12; // the share of full size a piece is drawn at in its row
// An opening is Opening A or Opening B by its place, before it has its file and after. With its route it has one color, the same in every homework.
const letter = (n) => (n < 26 ? String.fromCharCode(65 + n) : String(n + 1)), tone = (n) => (n >= 0 && n < 4 ? ` t${n}` : "");
const openingName = (m, p) => `Opening ${letter(m.openings.indexOf(p))}`;
// Whether a piece has only the name the studio gave it while it waits for its file. In a story from before that is Piece 1 or New piece 1.
const givenName = (p) => (p?.planned && /^(?:New piece|Opening|Piece) ([A-Z]|\d+)$/.exec(p.name)) || null;
// The name of the piece itself, beside the name of its opening. A file called opening-a.html would only say the same again.
const ownName = (m, p) => (givenName(p) || String(p.name).toLowerCase() === openingName(m, p).toLowerCase() ? "" : p.name);
// Under homework 3 the card of an opening that waits has no name on it, because its row has the name.
const pieceCard = (m, id, on, slot) => { const name = esc(m.pieceName(id)), p = m.pieceById[id], bare = m.stage === "hw3" && givenName(p);
  return `<button class="rcard" data-piece="${esc(id)}" data-slot="${esc(slot)}" aria-pressed="${on}"${bare ? ` aria-label="${openingName(m, p)}, no file yet"` : ` title="${name}"`}>${bare ? "" : `<span class="nname">${name}</span>`}${frame(m, id, ROW, "")}</button>`; };
const audOf = (p) => `<span class="aud" data-aud="${esc(p.id)}">${esc(one(p.audience))}</span>`;
const openingRow = (m, p, on) => `<div class="orow${on ? " on" : ""}${tone(m.openings.indexOf(p))}" data-piece="${esc(p.id)}">
    <p class="oaud"><b class="oname">${openingName(m, p)}</b><span class="lab">Audience</span>${audOf(p)}</p>
    ${pieceCard(m, p.id, on, "row")}</div>`;
const rowId = (r) => (r.route ? String(r.route.id) : "");
const rowsOf = (m) => [...m.laid, ...(m.loose.length ? [{ route: null, ids: m.loose.map((p) => String(p.id)) }] : [])];
// The row that is open, and the piece open in it. A piece on two routes is in two rows, so the row it was chosen in is kept.
function openIn(m) {
  const rows = rowsOf(m), its = rows.filter((r) => r.ids.includes(state.piece)), row = its.find((r) => rowId(r) === state.prow) ?? its[0] ?? rows[0];
  return { rows, row, open: row ? m.pieceById[its.length ? state.piece : row.ids[0]] : null };
}
const arrow = (kind = "") => `<span class="rarrow${kind && ` ${kind}`}" aria-hidden="true"></span>`;
// `shown` are the pieces that are open under the rows. Under homework 4 a route is chosen as a whole, with a press anywhere in its row.
function routesHtml(m, rows, row, shown) {
  const hw4 = m.stage === "hw4", slot = (r, id) => (rows.find((x) => x.ids.includes(id)) === r ? "row" : `row ${rowId(r)}`);
  return `<nav class="prows${hw4 ? " across" : ""}" aria-label="The routes of this story"><div class="rwide">
    ${hw4 ? `<p class="rheads"><span class="rhead1"></span><span class="rc">HW3 piece</span>${arrow("blank")}<span class="rc">HW4 new piece</span></p>` : ""}
    ${rows.map((r) => { const first = m.pieceById[r.ids[0]];
      return `<div class="orow${r === row ? " on" : ""}${r.route ? tone(m.laid.indexOf(r)) : ""}"${hw4 && r.route ? ` data-piece="${esc(first.id)}"` : ""} data-row="${esc(rowId(r))}" role="group" aria-label="${esc(r.route ? r.route.name : "Not on a route")}">
      <p class="oaud">${r.route ? `<b class="oname">${esc(r.route.name)}</b>${audOf(first)}` : `<span class="lab">Not on a route</span>`}</p>
      <div class="rline">${r.ids.map((id, k) => `${k ? arrow(r.route ? "" : "blank") : ""}${pieceCard(m, id, r === row && shown.includes(id), slot(r, id))}`).join("")}</div></div>`; }).join("")}
    </div></nav>`;
}
// A file that is new while more than one piece waits: the student says where it goes. One is asked about at a time.
// When one piece waits and more than one file is new, the student says which file it takes. Under homework 4 every new file
// is asked about. It may also go in place of the file a route has, or nowhere, and is then listed as a piece on no route.
function newFileHtml(m) {
  const files = objs(m.d.ask), hw4 = m.stage === "hw4", waiting = (hw4 ? m.pieces : m.openings).filter((p) => p.planned), one = waiting.length === 1 && files.length > 1;
  if (!files.length || !waiting.length) return "";
  // While the openings have their files, only the new pieces wait, and each is told by its route.
  const routes = waiting.map((p) => m.laid.find((r) => r.ids[1] === String(p.id))?.route.name), byRoute = hw4 && routes.every(Boolean);
  const answers = one ? files.map((f) => [waiting[0], f, f.name]) : byRoute ? m.laid.filter((r) => r.ids[1]).map((r) => [m.pieceById[r.ids[1]], files[0], r.route.name]) : waiting.map((p) => [p, files[0], hw4 ? p.name : openingName(m, p)]);
  const asks = one ? `Which new file is ${byRoute ? `for ${esc(routes[0])}` : hw4 ? esc(waiting[0].name) : `for ${openingName(m, waiting[0])}`}?` : `New file <code>${esc(files[0].name)}</code>. ${byRoute ? "Which route is this new piece for?" : hw4 ? "Which piece is it?" : "Which opening is it for?"}`;
  const none = byRoute && !one ? "No route" : answers.length === 2 ? "Neither" : "None of these";
  return `<div class="newfile" role="group" aria-label="A new file"><p>${asks}</p>
    <span class="acts">${answers.map(([p, f, label]) => (p.planned ? `<button class="add" data-give="${esc(p.id)}" data-file="${esc(f.id)}">${esc(label)}</button>` : `<button class="add none" data-over="${esc(p.id)}" data-file="${esc(f.id)}">${esc(`${label}, in place of ${p.name}`)}</button>`)).join("")}${hw4 ? `<button class="add none" data-neither="${esc(JSON.stringify((one ? files : files.slice(0, 1)).map((f) => f.id)))}">${none}</button>` : ""}</span></div>`;
}
// For homeworks 3 and 4, where the files go is said in the row of the tabs, before See at full size. The final project has it under Pieces.
const folderLine = (m) => (m.stage === "final" ? "" : `<div class="folder"><span class="what">Pieces and data</span>${info(m.stage === "hw4" ? HW4_PIECE_TIP : HW3_PIECE_TIP, "pieces")}${piecesFolder()}<button class="full" data-reveal="" aria-label="Show the folder" title="Show the folder">${ICON.folder}<span>Show the folder</span></button></div>`);

// Pieces for homework 3. The boxes of the opening that is chosen are under the rows, and its page is shown beside them.
function openingHtml(m, p) {
  const all = m.found("piece", p.id);
  return `<article class="opening" data-slot="one">
    <h3 class="pname oline${tone(m.openings.indexOf(p))}"><span class="oname">${openingName(m, p)}</span>${ownName(m, p) && `<span class="its">${esc(p.name)}</span>`}${info(HW3_OPENING_TIP, "the opening")}</h3>
    ${found({ problems: all.problems.filter((x) => !routeOnly(m, x)), notes: all.notes.filter((x) => !x.hw3 && !x.hw4) })}
    <section class="group">${sixBoxes(p, false).join("")}</section>
    ${finished(p) ? encodingsHtml(m, p) + objectiveHtml(m, p) : LATER}
    ${m.openings.length > 2 && m.loose.includes(p) ? removePiece(p) : ""}
  </article>`;
}
// The critiques of a route and the reader tests are about finished pieces, so they show once the new piece of the route has its file, or once the route has a critique.
// The reader tests are the whole story's. One that is written shows on a route that still waits for its file only while no other route has its new piece.
const made = (m, r) => r.ids.slice(1).some((id) => finished(m.pieceById[id]));
// A card with no words in it is not a critique or a test yet. A part that is being written in stays.
const worded = (x) => ["critique", "reason", "reader", "expect", "after", "missed", "revised", "test"].some((k) => has(x[k]));
const tailShown = (m, r) => made(m, r) || [r.route?.critiques, m.laid.some((x) => made(m, x)) ? [] : m.sk.readers, ...r.ids.map((id) => m.pieceById[id].critiques)].some((x) => objs(x).some(worded))
  || mine().some((x) => (x.path[0] === "readers" ? !m.laid.some((q) => made(m, q)) : x.path.includes("critiques") && [r.route?.id, ...r.ids].some((id) => x.path[1] === `#${id}`))) || document.activeElement?.closest?.(".ptail")?.dataset.of === String(r.route?.id);
function openingsHtml(m) {
  // A piece that was open and is not an opening gives its place to the opening of its route.
  const open = m.openings.find((p) => p.id === state.piece) ?? m.pieceById[m.laid.find((r) => r.ids.includes(state.piece))?.ids[0]] ?? m.openings[0], all = m.found("pieces");
  return `<section class="stage pieces" aria-label="Pieces">
    ${found({ problems: all.problems, notes: all.notes.filter((x) => !x.hw4 && !x.ask) })}
    ${newFileHtml(m)}
    ${open ? `<div class="owork"><div class="ocol"><nav class="openings" aria-label="The pieces of this story">${m.openings.map((p) => openingRow(m, p, p === open)).join("")}</nav>${openingHtml(m, open)}</div>
      <aside class="oshow" data-slot="show">${fileLine(open, moveItems(open, m.openings, (q) => openingName(m, q)))}${pageBox(m, open)}</aside></div>` : ""}
    </section>`;
}

// Homework 4: the route that is open, as two columns. The opening is at the left and the new piece at the right, with their
// pages on top. What was written about the opening is there to read, and each text is lined up with the box of the new piece beside it.
// Each column is made of cells, and the cells at one place in the two columns share a line.
// From top to bottom the page goes as the homework does: the plan, the specification with its interaction, the states tested, and then the critiques and reader tests.
// The name over a piece says which of the two it is. One that waits for its file has only the name the studio gave it. New piece A becomes HW4 new piece A, and an opening is Opening A here too.
const nameOver = (p, next) => {
  const which = next ? "HW4 new piece" : "HW3 piece", given = !/^Opening /.test(p.name) && givenName(p);
  return `<h3 class="pname">${given ? `${which} ${given[1]}` : `<span class="which">${which}:</span> ${esc(p.name)}`}</h3>`;
};
// The line under the two pieces, which is dragged to change how large they are.
const sizeLine = `<div class="grip under" data-size role="separator" aria-orientation="horizontal" aria-valuemin="0" aria-valuemax="100" tabindex="0" aria-label="Size of the pieces. Drag, or use the up and down arrow keys." title="Drag to change the size of the pieces"></div>`;
function pairHtml(m, r) {
  const [a, b] = r.ids.map((id) => m.pieceById[id]), news = [...new Set(m.laid.map((x) => m.pieceById[x.ids[1]]).filter(Boolean))], spare = m.loose.filter((q) => q.page);
  // A file on no route comes to the piece whose menu is open, so the page stays on this route.
  const bring = (p) => spare.map((q) => moveItem(q, p.id, `Swap files with ${q.name}`));
  const cells = (p) => {
    const next = p === b, who = "new piece", all = m.found("piece", p.id), parts = next ? sixBoxes(p, next, who) : six(next).map(([key, label]) => fixedField(label, p[key]));
    // The new piece is for the opening's audience, so that is shown and not asked for again.
    if (next) parts[0] = fixedField("Audience", a.audience, "Not editable, because pieces on the same route need to follow the same audience.");
    return [
      `<div class="pline">${nameOver(p, next)}${fileLine(p, next ? [...moveItems(p, news, (q) => m.laid.find((x) => x.ids[1] === q.id).route.name), ...bring(p), moveItem(p, "", "Take this file off the route")] : [])}</div>`,
      found({ problems: all.problems.filter((x) => !routeOnly(m, x)), notes: all.notes.filter((x) => !x.hw3 && !x.hw4) }),
      pageBox(m, p, spare),
      next ? `<h3>Audience and question${info(NEW_TIP, "the audience and question")}</h3>` : "<h3>Audience and question</h3>",
      ...parts,
      finished(p) ? (next ? encodingsHtml(m, p, who) : encodingsRead(p, finished(b) && folded(["pieces", `#${b.id}`, "encodings"], objs(b.encodings).length))) : next ? LATER4 : LATER,
      finished(p) ? (next ? objectiveHtml(m, p, who, "question") : objectiveRead(p)) : "",
      // The opening of homework 3 is static. One that was given an interaction or state tests in the final project shows them, to be read like the rest.
      !next && has(p.interaction) ? `<section class="group"><h3>Interaction</h3>${fixed(p.interaction)}</section>` : "",
      !next && objs(p.states).length ? `<section class="group"><h3>States tested</h3>${objs(p.states).map((x) => fixed(x.state)).join("")}</section>` : "",
    ];
  };
  // A line starts each part. It is one line where both columns have the part.
  const [A, B] = [cells(a), cells(b)], ruled = [3, 10, 11, 12, 13];
  const column = (own, other, slot, label) => `<section class="pcol" data-slot="${slot}" aria-label="${label}">${own.map((html, i) => `<div class="pcell${i === 2 ? " page" : ""}${!ruled.includes(i) ? "" : html ? ` rule${other[i] ? " both" : ""}` : other[i] ? " norule" : ""}">${html}${i === 2 && slot === "next" && (a.page || b.page) ? sizeLine : ""}</div>`).join("")}</section>`;
  // What only the new piece has goes from side to side under the two, with its name over it. Then come the critiques of the route, and last the reader tests, which are of no one route.
  // The two columns go down beside all of it but the reader tests, so that their pages stay in view as far as that.
  const tail = (inner) => `<div class="ptail" data-of="${esc(r.route?.id ?? "")}">${inner}</div>`, shown = tailShown(m, r);
  return `<article class="pair${a.page || b.page ? "" : " blank"}">${column(A, B, "show", "HW3 piece")}${column(B, A, "next", "HW4 new piece")}
    ${!finished(b) ? "" : `<section class="pnew" aria-label="${esc(`Interaction and states of ${b.name}`)}"><div class="phead"><div class="pline">${nameOver(b, true)}${fileLine(b)}</div></div>
      <div class="ptwo">${interactionHtml(b, HW4_INTERACT_TIP, true)}${statesHtml(b, HW4_STATES_TIP)}</div></section>`}
    ${shown ? tail(critList(m, r)) : ""}</article>
    ${shown ? tail(readerList(m, true)) : ""}`;
}

// One piece by itself: any piece of the final project, and under homework 4 one that is later on its route, or on none.
// For the final project two tabs hold its specification, and its interaction with how its route reads. Homework 4 has both on one page.
function onePieceHtml(m, p, hw, r, bare) {
  const at = ["pieces", `#${p.id}`], all = m.found("piece", p.id), final = m.stage === "final", follows = m.follows(p.id);
  // A note about the interaction, the states tested or the critiques is shown on their tab, and every other note with the
  // specification. A studio started before the notes were marked is read by their words.
  // That a planned piece has no file yet is said where its preview will be, so it is not said twice.
  // For homework 4, a problem that only a piece on a route has is left to the final project, here as in Progress.
  const mine = (x) => !x.plan && (!final || (x.hw3 ? hw === "hw3" : (!!x.hw4 || /critique|state test|interaction/i.test(x.msg)) === (hw === "hw4"))), f = { problems: all.problems.filter((x) => mine(x) && !routeOnly(m, x)), notes: all.notes.filter(mine) };
  const file = (ext) => `<code>${esc(p.id)}${ext}</code>`;
  // A plan that a route or a rule uses would stay on the list without its mark, so it is taken off those first.
  const used = m.routes.some((q) => q.pieces.includes(String(p.id))) || m.rules.some((q) => [q.at, q.to, q.shows].filter(has).map(String).includes(String(p.id)));
  // Under homework 4, the file of a piece on no route can go on a route: to the new piece that waits there, or in place of the file it has.
  const takers = !final && !r.route && p.page ? m.laid.map((x) => [x.route.name, m.pieceById[x.ids[1]]]).filter(([, q]) => q).map(([on, q]) => (q.planned
    ? `<button class="add" data-give="${esc(q.id)}" data-file="${esc(p.id)}">${esc(`Put this file on ${on}`)}</button>`
    : `<button class="add" data-move="${esc(p.id)}" data-to="${esc(q.id)}">${esc(`Put this file on ${on} in place of ${q.name}`)}</button>`)) : [], puts = takers.length ? `<p class="acts puts">${takers.join("")}</p>` : "";
  const preview = !final ? `${puts}<div class="preview">${fileLine(p)}${pageBox(m, p)}</div>`
    : p.page ? `<div class="preview"><p class="pfile"><code>stories/${esc(state.name)}/${esc(p.main ?? "")}</code></p>${liveFrame(m, p.id)}</div>`
    : p.planned ? `<div class="preview"><div class="planned"><p><b>No file yet.</b> Save this piece as ${file(".html")} in ${piecesFolder()} (or as ${file(".jsx")} or ${file(".tsx")} for React). It shows here once that file is saved. What you write below stays with it.</p>
      <p class="acts"><button class="tool" data-reveal="">Show the folder</button>${used ? `<span class="sub">A route or a rule uses this piece. To remove this plan, take the piece off them first.</span>` : remove([...at, "planned"], "Remove this plan", "Remove this plan? What you wrote stays in skeleton.yaml, and comes back when you plan a piece of this name.")}</p></div></div>` : "";
  const spec = () => `<section class="group"><h3>${follows ? "Audience and question" : "Opening"}${info(follows ? FOLLOW_TIP : final ? OPENING_TIP : HW3_OPENING_TIP, follows ? "the audience and question" : "the opening")}</h3>
      ${sixBoxes(p, follows).join("")}</section>
    ${final || finished(p) ? encodingsHtml(m, p) + objectiveHtml(m, p, "", follows ? "question" : undefined) : LATER}
    ${!final && !r.route ? removePiece(p) : ""}`;
  // States tested shows once the piece has an interaction, or has a state test already.
  const reads = () => `${interactionHtml(p, final ? INTERACT_TIP : HW4_INTERACT_TIP)}
    ${hasInteraction(p) || objs(p.states).length ? statesHtml(p, final ? STATES_TIP : HW4_STATES_TIP) : ""}
    ${critList(m, r, final && r.route ? found({ problems: [], notes: m.found("route", r.route.id).notes.filter((x) => x.hw4) }) : "")}
    ${readerList(m)}`;
  return `<article class="onepiece" data-slot="show">
    ${final && hw === "hw3" ? field("Name", text([...at, "name"], p.name, 1)) : `<h3 class="pname">${esc(p.name)}</h3>`}
    ${found(f)}
    ${preview}
    ${bare ? `<p class="quiet bare">To write about this piece, put it on a route first.</p>${removePiece(p)}` : final ? (hw === "hw4" ? reads() : spec()) : `${spec()}${finished(p) ? reads() : ""}`}
  </article>`;
}
const ptabs = (hw) => `<nav class="ptabs" role="tablist" aria-label="What is shown of a piece">${[["hw3", "Piece specification"], ["hw4", "Interaction and readability"]].map(([id, label]) => `<button role="tab" data-ptab="${id}" aria-selected="${hw === id}">${label}</button>`).join("")}</nav>`;

function piecesHtml(m) {
  if (m.stage === "hw3") return openingsHtml(m);
  const final = m.stage === "final", hw = state.ptab === "hw4" ? "hw4" : "hw3", { rows, row, open } = openIn(m), all = m.found("pieces");
  const pair = !final && !!row?.route && row.ids.length > 1 && row.ids.indexOf(String(open.id)) < 2;
  // Homework 4 is about the routes, so a piece on none has its boxes only when something is written in them.
  const bare = !final && !!open && !row.route && !told(open);
  // For the final project, how to make a piece comes first, and under it what is said about the pieces as a whole.
  return `<section class="stage pieces" aria-label="Pieces">${final ? `<h2>Pieces${info(PIECE_TIP, "pieces")}</h2>
    <div class="quiet howto"><span>To make a piece, add an .html, .jsx or .tsx file to ${piecesFolder()}. To remove one, delete its file.</span> <button class="tool" data-reveal="">Show the folder</button>${adder("piece", "Plan a piece")}</div>` : ""}
    ${found({ problems: all.problems, notes: all.notes.filter((x) => !x.ask) })}
    ${final ? "" : newFileHtml(m)}
    ${open ? `${routesHtml(m, rows, row, pair ? row.ids.slice(0, 2) : [String(open.id)])}${!final && row.route ? `<h3 class="rname oline${tone(m.laid.indexOf(row))}"><span class="oname">${esc(row.route.name)}</span></h3>` : ""}${final ? ptabs(hw) : ""}${pair ? pairHtml(m, row) : onePieceHtml(m, open, hw, row, bare)}` : ""}
    </section>`;
}

// ---------------------------------------------------------------- the left side: pieces and routes

const isSel = (kind, id) => state.sel.kind === kind && state.sel.id === id;
const pick = (kind, id) => `data-kind="${kind}"${id !== undefined ? ` data-id="${esc(id)}"` : ""} aria-pressed="${isSel(kind, id)}"`;
const found = (f) => `${f.problems.length ? `<ul class="found bad">${f.problems.map((p) => `<li>${fmtMsg(p)}</li>`).join("")}</ul>` : ""}${f.notes.length ? `<ul class="found">${f.notes.map((p) => `<li>${fmtMsg(p)}</li>`).join("")}</ul>` : ""}`;
// A message without the name of the part it is shown under, starting with a capital.
const fmtMsg = (p) => { const t = `${p.where.replace(/^(piece|adaptation rule|characteristic|route|link) `[^`]*`\s*/, "").replace(/^(tests|readers|fallback|pieces|routes|adaptation|characteristics)\b\s*/, "")} ${p.msg}`.trim(); return esc(t.charAt(0).toUpperCase() + t.slice(1)).replace(/`([^`]+)`/g, "<code>$1</code>"); };

// The readers a route serves, without one position.
const without = (r, c, pos) => { const next = {}; for (const [k, ps] of Object.entries(obj(r.for))) { const left = list(ps).filter((x) => !(k === c && x === pos)); if (left.length) next[k] = left; } return next; };
// The readers a route serves, as positions that can be taken away, and a way to add one.
function readersHtml(m, r) {
  const at = ["routes", `#${r.id}`, "for"];
  const chips = r.readers.map(([c, pos]) => `<span class="rchip"><span class="quiet">${esc(m.charName(c))}</span> ${esc(m.posName(c, pos))}<button data-set="${esc(JSON.stringify(at))}" data-value="${esc(JSON.stringify(without(r, c, pos)))}" aria-label="Remove ${esc(m.posName(c, pos))}">×</button></span>`).join("");
  const groups = m.chars.map((c) => { const left = objs(c.spectrum).filter((p) => !r.readers.some(([rc, rp]) => rc === c.id && rp === p.id));
    return left.length ? `<optgroup label="${esc(c.name ?? c.id)}">${left.map((p) => `<option value="${esc(JSON.stringify([c.id, p.id]))}">${esc(m.posName(c.id, p.id))}</option>`).join("")}</optgroup>` : ""; }).join("");
  return `<span class="rchips">${chips}</span>
    ${m.chars.some((c) => objs(c.spectrum).length) ? (groups ? `<form class="addto addreader" data-route="${esc(r.id)}"><select name="reader" aria-label="A position of readers this route serves"><option value="">choose a position</option>${groups}</select><button>Add</button></form>` : "")
      : `<span class="quiet">Add a characteristic and its positions first, on the right.</span>`}`;
}

// The four boxes of a link. A link that is not in the file yet is started when one of them is written.
function linkFields(m, from, to) {
  const l = obj(m.linkOf(from, to)), lid = linkId(from, to), lat = ["links", `#${lid}`], isNew = m.linkOf(from, to) ? "" : `data-newlink="${esc(JSON.stringify({ id: lid, from, to }))}"`;
  return `${field("Transition", `<select class="kind" ${P(...lat, "type")} ${isNew}>${options(l.type, [["", "choose"], ...TRANSITIONS, ...(has(l.type) && !TRANSITIONS.some(([v]) => v === l.type) ? [[l.type, l.type]] : [])])}</select>${clash([...lat, "type"])}`)}
      <div class="two">
        ${field("What the reader notices", text([...lat, "notices"], l.notices, 3, isNew))}
        ${field("The question it raises", text([...lat, "question"], l.question, 3, isNew))}
      </div>
      ${field("Why this transition", text([...lat, "why"], l.why, 2, isNew))}`;
}

// ---------------------------------------------------------------- the map
//
// Every route as a lane of pieces, side by side. Everything about a rule happens here: it
// is started under a piece, its action is chosen from a menu, the route or piece it needs
// is chosen by pointing at it, and what it leaves to make good is listed and mended in the
// same place. A link, a piece and a route open here too, each in a panel beside it.

// A rule changes one of two things, and starts as a suggestion: the agent may do it.
const KINDS = [["modify", "may change this piece"], ["reroute", "may change what comes next"]];
const KINDS_ANY = [["modify", "may change every piece"]];
const popAttr = (v) => `data-pop="${esc(JSON.stringify(v))}"`;
const isPop = (v) => !!state.pop && Object.keys(v).every((k) => state.pop[k] === v[k]);

// What a wired reroute does, named from where its arrow lands.
function doesWhat(m, r) {
  const cases = list(obj(m.effects[r.id]).cases), c = cases[0], names = (ids) => ids.map((id) => `<b>${esc(m.pieceName(id))}</b>`).join(" and ");
  if (!c) return { word: "", says: "" };
  return { skip: { word: "skip", says: dot(`This skips ${names(c.skipped)}`) },
    back: { word: "go back", says: "This goes back to a piece the reader has already met." },
    cross: { word: "cross", says: c.onto ? `This crosses to the route <b>${esc(m.routeName(c.onto))}</b>, and the reader carries on from there.` : "This leaves the routes for a piece that is on none." },
    detour: { word: "detour", says: dot(`This is a detour${c.next ? `, back to ${names([c.next])}` : ""}`) } }[c.kind] ?? { word: "", says: "" };
}
// A rule said back in one line, from what was chosen for it. A rule with nothing wired
// is a suggestion, and says "may".
function ruleLine(m, r) {
  const x = obj(m.reads[r.id]), p = (id) => `<b>${esc(m.pieceName(id))}</b>`;
  return { modify: x.shows ? `The agent shows ${p(x.shows)} in place of ${p(x.at)}` : `The agent may change ${x.at ? p(x.at) : "<b>every piece</b>"}`,
    reroute: x.to ? `After ${p(x.at)}, the reader goes to ${p(x.to)}${x.shows ? `, shown as ${p(x.shows)}` : ""}${x.back ? ", then comes back" : ""}` : `After ${x.at ? p(x.at) : "this piece"}, the agent may take the reader elsewhere` }[x.action]
    ?? (has(r.at) ? `A rule on ${p(r.at)}, with nothing chosen yet` : "A rule for every piece, with nothing chosen yet");
}
// The word on a rule's mark: "may" for a suggestion, and what it does once it is wired.
const markWord = (m, r) => { const x = obj(m.reads[r.id]); return x.action === "modify" ? (x.shows ? "change" : "may change") : x.action === "reroute" ? (x.to ? doesWhat(m, r).word || "reroute" : "may reroute") : "rule"; };

// What a rule leaves to make good, with the box that mends each thing beside it: what the
// reader has not seen that a piece relies on, and the pieces that now follow each other
// with no link.
function owedHtml(m, r) {
  const x = obj(m.reads[r.id]), at = ["adaptation", "rules", `#${r.id}`], cases = list(obj(m.effects[r.id]).cases), piece = (id) => `<b>${esc(m.pieceName(id))}</b>`;
  if (!cases.length) return x.action === "reroute" && !x.to ? `<div class="owes"><p class="sub">Nothing is wired, so the agent decides where the reader goes. To say where yourself, drag this piece onto the one that should come next.</p></div>` : "";
  const pairLine = (p) => { const open = state.bridge === p.id, both = `${piece(p.from)} to ${piece(p.to)}`;
    return `<li class="${p.link === "written" ? "ok" : "todo"}">${p.link === "written" ? dot(`The link from ${both} is written`) : p.link === "started" ? `The link from ${both} is not finished.` : `There is no link from ${both} yet. The agent does not write one, so write it here.`}
      <button class="tool" data-bridge="${esc(p.id)}" aria-expanded="${open}">${open ? "Close" : p.link === "none" ? "Write this link" : "Open this link"}</button>
      ${open ? `<div class="bridge"><div class="dhead"><span class="lab">The link</span>${info(LINK_TIP, "the link")}</div>${linkFields(m, p.from, p.to)}</div>` : ""}</li>`; };
  const pairs = [...new Map(cases.flatMap((c) => c.pairs).map((p) => [p.id, p])).values()];
  const links = pairs.length ? `<div class="owes"><span class="lab">${pairs.length > 1 ? "The new links" : "The new link"}</span><ul class="owed">${pairs.map(pairLine).join("")}</ul></div>` : "";
  const gaps = [...new Map(cases.flatMap((c) => c.gaps).map((g) => [g.missing, g])).values()];
  const gapLine = (g) => `<li class="${g.filled ? "ok" : "todo"}">${dot(`This reader has not seen ${piece(g.missing)}`)}
      ${g.says.map((v) => `<span class="quote">${piece(v.piece)} assumes: ${esc(v.text)}</span>`).join("")}
      ${field("How the agent makes up for it", text([...at, "fill", g.missing], x.fill?.[g.missing], 2))}</li>`;
  // A piece adapted by hand can stand in for the piece a reroute lands on.
  const picking = state.pick?.id === r.id && state.pick.what === "shows";
  const adapted = x.action !== "reroute" ? "" : x.shows
    ? `<div class="field"><span class="lab">The adapted piece</span><span class="chosen">${dot(`${piece(x.shows)} is shown in place of ${piece(x.to)}`)}<button class="tool" data-set="${esc(JSON.stringify([...at, "shows"]))}" data-value="${esc(JSON.stringify(""))}">Stop using it</button></span>
        <span class="sub">Its file is ${esc(fileSays(m, x.shows))}. Change it so that it works for this reader, then say here what it still assumes.</span>
        ${text(["pieces", `#${x.shows}`, "assumes"], m.pieceById[x.shows]?.assumes, 3, `aria-label="What ${esc(m.pieceName(x.shows))} assumes"`)}</div>`
    : `<div class="field"><span class="lab">Or use a piece adapted by hand</span><span class="chosen"><button class="tool" data-pick="shows" data-rule="${esc(r.id)}">${picking ? "Cancel" : "Choose a piece on the map"}</button></span><span class="sub">To adapt ${esc(m.pieceName(x.to))} by hand, copy its file in pieces/ under another name and change the copy. It is then on the map to choose.</span>${picking ? `<span class="pickhint" role="status">Choose the piece to show in its place, on the map.</span>` : ""}</div>`;
  const landed = x.shows ?? x.to ?? x.at, after = x.action === "reroute" && !x.back && cases.some((c) => c.kind !== "back");
  // The pieces whose Assumes was read for this: the one the reader lands on, and the ones after it when they carry on. With nothing written there, nothing can be said to hold.
  const onto = m.routes.find((q) => q.id === (cases.find((c) => c.onto)?.onto ?? cases[0]?.route))?.pieces ?? [], rest = after && onto.includes(x.to) ? onto.slice(onto.indexOf(x.to) + 1) : [];
  const written = [landed, ...rest].some((id) => has(m.pieceById[id]?.assumes));
  return `<div class="owes"><span class="lab">What ${esc(m.pieceName(landed))}${after ? " and the pieces after it assume" : " assumes"}</span>
      ${gaps.length ? `<p class="sub">These do not hold for a reader who arrives this way. Tell the agent how to make up for each${x.action === "reroute" ? ", or use an adapted piece" : ""}.</p><ul class="owed">${gaps.map(gapLine).join("")}</ul>`
        : written ? `<p class="clear">Everything ${after ? "they assume" : "it assumes"} holds for a reader who arrives this way.</p>`
        : `<p class="sub">Nothing is written under Assumes for ${after ? "these pieces" : "this piece"}, so the studio cannot tell what a reader who arrives this way lacks. Open ${after ? "each piece" : "the piece"} on the map and say what it assumes.</p>`}
      ${gaps.length || (x.action === "reroute" && x.shows) ? adapted : ""}</div>${links}`;
}

// A rule, open beside the piece it was made on. Every part of it is set here.
function ruleDrawer(m, r) {
  const at = ["adaptation", "rules", `#${r.id}`], picking = state.pick?.id === r.id ? state.pick.what : null, x = obj(m.reads[r.id]), name = (id) => `<b>${esc(m.pieceName(id))}</b>`;
  const pickRow = (label, value, what, hint, extra = "") => `<div class="field"><span class="lab">${label}</span><span class="chosen">${value}<button class="tool" data-pick="${what}" data-rule="${esc(r.id)}">${picking === what ? "Cancel" : "Choose on the map"}</button>${extra}</span>${picking === what ? `<span class="pickhint" role="status">${hint}</span>` : ""}</div>`;
  const copyRow = `<div class="field"><span class="lab">Or show a piece adapted by hand</span><span class="chosen"><button class="tool" data-pick="shows" data-rule="${esc(r.id)}">${picking === "shows" ? "Cancel" : "Choose a piece on the map"}</button></span><span class="sub">To adapt ${esc(m.pieceName(r.at))} by hand, copy its file in pieces/ under another name and change the copy. It is then on the map to choose.</span>${picking === "shows" ? `<span class="pickhint" role="status">Choose the piece to show in its place, on the map.</span>` : ""}</div>`;
  const stands = `<div class="field"><span class="lab">The adapted piece</span><span class="chosen">${name(r.shows)} is shown in its place.<button class="tool" data-set="${esc(JSON.stringify([...at, "shows"]))}" data-value="${esc(JSON.stringify(""))}">Stop using it</button></span>
      <span class="sub">Its file is ${esc(fileSays(m, r.shows))}. Change it by hand, then say here what it assumes.</span>
      ${text(["pieces", `#${r.shows}`, "assumes"], m.pieceById[r.shows]?.assumes, 3, `aria-label="What ${esc(m.pieceName(r.shows))} assumes"`)}</div>`;
  // Where the reader would have gone next, and whether they can carry on from the piece they land on.
  const next = m.routes.map((q) => q.pieces[q.pieces.indexOf(r.at) + 1]).find((id, i) => id && m.routes[i].pieces.includes(r.at)), lands = m.routes.some((q) => q.pieces.includes(r.to));
  const target = r.action === "reroute" ? `${pickRow("What comes next", has(r.to) ? name(r.to) : "the agent decides", "to", "Choose the piece that comes next, on the map. You can also drag this piece onto it.", has(r.to) ? `<button class="tool" data-free="${esc(r.id)}">Let the agent decide</button>` : "")}
      ${has(r.to) ? `${field("Then", `<select ${P(...at, "back")} data-as="flag">${options(x.back ? "yes" : "", [...(lands ? [["", "the reader carries on from there"]] : []), ["yes", `the reader comes back${next ? ` to ${m.pieceName(next)}` : ""}`]])}</select>${clash([...at, "back"])}`)}<p class="does">${doesWhat(m, r).says}</p>` : ""}`
    : r.action === "modify" && has(r.at) ? (has(r.shows) ? stands : copyRow) : "";
  return `<div class="drawer rule">
    <div class="dhead"><span class="dtitle">${dot(ruleLine(m, r))}</span>${gtag(5)}<button class="tool" data-pop="">Close</button></div>
    ${found({ problems: m.found("adaptation rule", r.id).problems, notes: [] })}
    ${field("The agent", choice([...at, "action"], r.action, [["", "choose what it changes"], ...(has(r.at) ? KINDS : KINDS_ANY)]))}
    ${target}
    ${field(r.action === "modify" ? "What changes, when, and why" : "When, and why", text([...at, "rule"], r.rule, 4, `placeholder="When the reader …, because …"`))}
    ${owedHtml(m, r)}
    <p class="dfoot">${remove(at, "Delete this rule", `Delete this rule?`)}</p></div>`;
}

// A piece, a link and a route, each open in a panel on the map.
const pieceDrawer = (m, id, lane) => { const p = m.pieceById[id] ?? {}, r = m.routes.find((q) => q.id === lane), on = r?.pieces ?? [], i = on.indexOf(id), at = ["routes", `#${lane}`, "pieces"];
  const swap = (j) => { const next = [...on]; [next[i], next[j]] = [next[j], next[i]]; return next; };
  const place = r && i >= 0 ? `<p class="dfoot order">${menuItem(at, i ? swap(i - 1) : on, ICON.up, "Move earlier", !i)}${menuItem(at, i < on.length - 1 ? swap(i + 1) : on, ICON.down, "Move later", i === on.length - 1)}${menuItem(at, on.filter((x) => x !== id), ICON.off, "Take off this route", false, true)}</p>` : "";
  return `<div class="drawer"><div class="dhead"><span class="dtitle"><b>${esc(m.pieceName(id))}</b>: why it is designed this way</span>${gtag(2)}${info(JUST_TIP, "why the piece is designed this way")}<button class="tool" data-pop="">Close</button></div>
    ${found({ problems: m.found("piece", id).problems.filter((x) => !x.plan && /objective|emphasizes/.test(x.msg)), notes: m.found("piece", id).notes.filter((x) => !x.hw3 && /objective|emphasis|Assumes/.test(x.msg)) })}
    ${readback("Audience", esc(one(p.audience)))}${readback(m.follows(id) ? "Question" : "Opening question", esc(one(p.question)))}
    ${field("Objective", text(["pieces", `#${id}`, "objective"], p.objective, 4))}${field("Emphasis", text(["pieces", `#${id}`, "emphasis"], p.emphasis, 3))}${field("Assumes", text(["pieces", `#${id}`, "assumes"], p.assumes, 3))}
    ${p.page || p.planned ? `<p class="dfoot acts"><button class="tool" data-piece="${esc(id)}" data-prow="${esc(lane)}">Open under Pieces</button></p>` : ""}${place}</div>`; };
const linkDrawer = (m, from, to) => `<div class="drawer"><div class="dhead"><span class="dtitle">The link from <b>${esc(m.pieceName(from))}</b> to <b>${esc(m.pieceName(to))}</b></span>${gtag(2)}${info(LINK_TIP, "the link")}<button class="tool" data-pop="">Close</button></div>
    ${found(m.found("link", linkId(from, to)))}${linkFields(m, from, to)}</div>`;
const routeDrawer = (m, r) => `<div class="drawer"><div class="dhead"><span class="dtitle">The route</span>${gtag(3)}${info(ROUTE_TIP, "the route")}<button class="tool" data-pop="">Close</button></div>
    ${found({ problems: m.found("route", r.id).problems, notes: m.found("route", r.id).notes.filter((x) => !x.hw4) })}
    ${field("Name", `<input ${P("routes", `#${r.id}`, "name")} value="${esc(r.name)}" spellcheck="true" />${clash(["routes", `#${r.id}`, "name"])}`)}
    ${field("Readers it serves", readersHtml(m, r))}${field("Why it exists", text(["routes", `#${r.id}`, "why"], r.why, 5))}
    <p class="dfoot">${remove(["routes", `#${r.id}`], "Delete this route", `Delete the route "${bare(r.name)}"${objs(r.critiques).some((x) => has(x.critique)) ? " and its critiques" : ""}? Its pieces stay in the story.`)}</p></div>`;

function mapHtml(m) {
  const pop = state.pop ?? {}, open = pop.kind === "rule" ? m.rules.find((r) => r.id === pop.id) : null;
  const ox = open ? obj(m.reads[open.id]) : {}, cases = open ? list(obj(m.effects[open.id]).cases) : [];
  const pick = open && state.pick?.id === open.id ? state.pick.what : null;
  const mark = (r, lane, label) => { const word = label ?? markWord(m, r); return `<button class="rmark${/^may/.test(word) ? " may" : ""}" ${popAttr({ kind: "rule", id: r.id, lane })} aria-pressed="${open?.id === r.id}" title="${esc(m.ruleName(r.id))}">${word}</button>`; };
  // An open rule sits beside its piece, in the lane it was opened from when that lane has the piece.
  // Pieces on no route are kept at the side, so an arrow can go to one. Their lane is named "".
  const spare = m.pieces.filter((p) => !m.routes.some((q) => q.pieces.includes(p.id)));
  const home = open && has(open.at) ? (m.routes.find((q) => q.id === pop.lane && q.pieces.includes(open.at)) ?? m.routes.find((q) => q.pieces.includes(open.at)))?.id ?? (spare.some((p) => p.id === open.at) ? "" : null) : null;
  const loose = m.rules.filter((r) => !has(r.at));
  const canPick = (id) => (pick === "to" ? id !== open.at : pick === "shows" ? id !== (ox.to ?? ox.at) : false);
  const card = (id, lane, extra = "") => { const name = m.pieceName(id);
    return `<div class="pcard" draggable="true" data-drag="${esc(id)}">${extra}<span class="nname">${esc(name)}</span>${frame(m, id, 0.14, canPick(id) ? `<button class="open pickme" data-pick-value="${esc(id)}" aria-label="Choose ${esc(name)}"></button>` : `<button class="open" ${popAttr({ kind: "piece", id, lane })} aria-label="Open ${esc(name)}"></button>`)}</div>`; };
  const lanes = m.routes.map((route) => {
    const mine = cases.filter((c) => c.route === route.id);
    // A piece a rule brings in is drawn beside the lane: a detour, or a piece shown in place of another.
    const side = (id, r, says, kind = "") => `<li class="node side${kind}" data-node="${esc(route.id)}/${esc(id)}@${esc(r.id)}" data-slot="map:${esc(route.id)}:${esc(r.id)}">
        <div class="pcard"><span class="nname">${esc(m.pieceName(id))}</span>${frame(m, id, 0.14, `<button class="open" ${popAttr({ kind: "rule", id: r.id, lane: route.id })} aria-label="Open the rule that brings in ${esc(m.pieceName(id))}"></button>`)}</div>
        <span class="entry">${says}</span></li>`;
    const lands = (r) => r.route === route.id || (!m.routes.some((q) => q.id === r.route && q.pieces.includes(r.to)) && m.routes.find((q) => q.pieces.includes(r.to))?.id === route.id);
    const sides = (id) => `${m.rules.filter((r) => r.action === "reroute" && r.at === id && has(r.to) && obj(m.reads[r.id]).back && m.pieceById[r.shows ?? r.to]).map((r) => side(has(r.shows) && m.pieceById[r.shows] ? r.shows : r.to, r, "a detour, by a rule", " put")).join("")}${
      m.rules.filter((r) => r.action === "reroute" && r.to === id && has(r.shows) && m.pieceById[r.shows] && !obj(m.reads[r.id]).back && lands(r)).map((r) => side(r.shows, r, `shown in place of ${esc(m.pieceName(id))} to a reader a rule brings here`)).join("")}${
      m.rules.filter((r) => r.action === "modify" && r.at === id && has(r.shows) && m.pieceById[r.shows]).map((r) => side(r.shows, r, `shown in place of ${esc(m.pieceName(id))} by a rule`)).join("")}`;
    const node = (id) => `<li class="node${mine.some((c) => c.skipped.includes(id)) ? " gone" : ""}${open && open.at === id && home === route.id ? " from" : ""}${ox.action === "reroute" && !ox.back && ox.to === id && cases.some((c) => (c.onto ?? c.route) === route.id) ? " to" : ""}${m.rules.some((r) => r.action === "modify" && r.at === id) ? " varied" : ""}" data-node="${esc(route.id)}/${esc(id)}" data-slot="map:${esc(route.id)}">
        ${card(id, route.id)}
        <span class="marks">${m.rules.filter((r) => r.at === id).map((r) => mark(r, route.id)).join("")}<button class="addrule" data-rule-at="${esc(id)}" aria-label="Add a rule on ${esc(m.pieceName(id))}">+ Rule</button></span>
        ${isPop({ kind: "piece", id, lane: route.id }) ? pieceDrawer(m, id, route.id) : ""}${home === route.id && open.at === id ? ruleDrawer(m, open) : ""}</li>${sides(id)}`;
    const items = route.pieces.map((id, i) => { const next = route.pieces[i + 1], l = next ? m.linkOf(id, next) : null, lp = { kind: "link", from: id, to: next, lane: route.id };
      return `${node(id)}${next ? `<li class="conn"><button class="tool${l && has(l.type) ? "" : " none"}" ${popAttr(lp)} aria-expanded="${isPop(lp)}">${esc(has(l?.type) ? (TRANSITIONS.find(([v]) => v === l.type)?.[1] ?? l.type).toLowerCase() : "no link yet")}</button>${isPop(lp) ? linkDrawer(m, id, next) : ""}</li>` : ""}`; }).join("");
    // A lane is wide while a panel is open in it. A panel whose piece has left the lane is no longer open.
    const rp = { kind: "route", id: route.id }, wide = isPop(rp) || home === route.id || (pop.lane === route.id && (pop.kind === "piece" ? route.pieces.includes(pop.id) : pop.kind === "link" && route.pieces.some((x, i) => x === pop.from && route.pieces[i + 1] === pop.to)));
    return `<section class="lane${wide ? " open" : ""}" data-lane="${esc(route.id)}">
      <h3><button class="lname" ${popAttr(rp)} aria-expanded="${isPop(rp)}">${esc(route.name)}</button></h3>
      ${isPop(rp) ? routeDrawer(m, route) : ""}
      <ol class="nodes">${items}</ol>
      ${m.pieces.some((p) => !route.pieces.includes(p.id)) ? `<select class="addpiece" data-append="${esc(route.id)}" aria-label="Add a piece to the end of ${esc(route.name)}">${options("", [["", "+ Add a piece"], ...m.pieces.filter((p) => !route.pieces.includes(p.id)).map((p) => [p.id, p.name])])}</select>` : ""}</section>`; }).join("");
  // What is said about the routes as a whole sits with the button that starts one.
  const start = `<section class="lane start" data-lane="+">${m.routes.length ? "" : `<p class="sub">There are no routes yet.</p>`}${found(m.found("routes"))}${adder("route", "Start a route")}</section>`;
  // A rule on a piece that is on no route is marked on the piece and opens beside it, like any other.
  const tray = `<section class="lane tray${home === "" || (pop.kind === "piece" && pop.lane === "" && spare.some((p) => p.id === pop.id)) ? " open" : ""}" data-lane="">
      <h3><span class="lname">Not on a route</span></h3>
      <ol class="nodes">${spare.map((p) => { const on = m.rules.filter((r) => r.at === p.id);
        return `<li class="node${home === "" && open.at === p.id ? " from" : ""}" data-node="/${esc(p.id)}" data-slot="map:">${card(p.id, "")}${on.length ? `<span class="marks">${on.map((r) => mark(r, "")).join("")}</span>` : ""}
          ${isPop({ kind: "piece", id: p.id, lane: "" }) ? pieceDrawer(m, p.id, "") : ""}${home === "" && open.at === p.id ? ruleDrawer(m, open) : ""}</li>`; }).join("")}
        <li class="node new"><span class="sub">A piece is made by adding a file to the pieces folder, or planned first under Pieces.</span><button class="tool" data-view="pieces">Open Pieces</button></li></ol></section>`;
  return `<section class="stage"><h2>Map${info(about("The map shows every route as a lane of pieces. Adaptation rules are made here, on the piece they concern, and everything else about a route can be opened here too. Criterion 5 grades the rules. Write at least two.", [
      ["Two kinds of rule", "A rule changes one of two things. It changes a piece: the reader stays on their route and the piece is different. Or it changes what comes next: the piece stays as it is and the reader goes somewhere else after it."],
      ["Making a rule", "Choose + Rule under a piece and choose which of the two it changes. Then say in your own words when the rule applies and why, in one paragraph. Left like that, the rule is a suggestion: the agent may do it. It is marked with a dashed outline."],
      ["Wiring it", "To say where the reader goes, drag the piece onto the piece that should come next, or choose it on the map. Then say whether the reader carries on from there or comes back. The studio names what the arrow does: it skips pieces, it crosses to another route, or it is a detour. To wire a change to a piece, make a copy to adapt by hand, and it is shown in the piece's place."],
      ["What does not hold", "A reader who is sent somewhere may not have seen what that piece, and the pieces after it, assume. The rule lists each thing they have not seen, from the pieces each Assumes names. Tell the agent how to make up for it in the box beside it, or use a piece adapted by hand."],
      ["Arrows", "An arrow is a new link between two pieces. It is dashed until that link is written, and choosing it opens the link."],
      ["Routes", "A route is pieces in the order a reader meets them. Write as many as you can justify. Two routes may share pieces, and may serve the same readers. Start a route at the right of the lanes, and add pieces at the foot of its lane. Choose its name to open its readers and reason: name the readers by their positions on your characteristics, as few or as many as you mean, and say what the route does for them that the others do not. Criterion 3 grades each route by this."],
      ["Pieces and links", "Choose a piece to open its justification, where it can also be moved along its route or taken off. Choose the label between two pieces to open their link. Pieces on no route are kept at the right. A new piece is made by adding a file to the story's pieces folder, as Pieces explains. Criterion 2 grades the justifications and the links."],
    ]), "the map")}</h2>
    <div class="loose"><span class="lab">Rules for every piece</span>${loose.map((r) => mark(r, "", esc(m.ruleName(r.id)))).join("")}<button class="addrule" data-rule-at="" aria-label="Add a rule for every piece">+ Rule</button></div>
    ${open && home === null ? `<div class="loosedrawer">${ruleDrawer(m, open)}</div>` : ""}
    <div class="lanes${pick ? " picking" : ""}">${lanes}${start}${tray}<svg class="wires" aria-hidden="true"></svg></div></section>`;
}

// The arrows of the map, drawn once the lanes are laid out.
function drawWires() {
  const box = app.querySelector(".lanes"), svg = box?.querySelector("svg.wires");
  if (!svg || !state.data?.skeleton) return;
  const m = model(), o = box.getBoundingClientRect();
  // How much of the map shows, which a panel open in it is never wider than.
  box.style.setProperty("--room", `${box.clientWidth}px`);
  // A panel open beside a piece hangs out of its lane, so the lanes are made tall enough to hold it.
  const panel = box.querySelector(".lane .drawer");
  box.style.minHeight = panel ? `${Math.ceil(panel.getBoundingClientRect().bottom - o.top + box.scrollTop + 28)}px` : "";
  const spot = (key) => { const el = box.querySelector(`[data-node="${CSS.escape(key)}"] .pcard`); if (!el) return null; const r = el.getBoundingClientRect(), x = box.scrollLeft - o.left, y = box.scrollTop - o.top;
    return { l: r.left + x, r: r.right + x, t: r.top + y, b: r.bottom + y, cy: (r.top + r.bottom) / 2 + y }; };
  svg.setAttribute("width", box.scrollWidth);
  svg.setAttribute("height", box.scrollHeight);
  const wires = [], lines = [];
  for (const route of m.routes) route.pieces.slice(1).forEach((to, i) => { const a = spot(`${route.id}/${route.pieces[i]}`), b = spot(`${route.id}/${to}`); if (a && b) lines.push(`M${a.l + 9},${a.b} L${a.l + 9},${b.t}`); });
  // An arrow that turns keeps to straight runs with rounded corners, so its head sits on a straight run into the piece.
  const bracket = (x1, y1, x2, y2, gx) => { const k = 9, s = Math.sign(gx - x1) || 1, v = y2 < y1 ? -1 : 1;
    return `M${x1},${y1} H${gx - s * k} Q${gx},${y1} ${gx},${y1 + v * k} V${y2 - v * k} Q${gx},${y2} ${gx - s * k},${y2} H${x2}`; };
  for (const r of m.rules) {
    const x = obj(m.reads[r.id]), on = state.pop?.kind === "rule" && state.pop.id === r.id, cs = list(obj(m.effects[r.id]).cases);
    const add = (d, pair, lane) => wires.push({ d, on, open: !pair || pair.link !== "written", rule: r.id, lane, bridge: pair && pair.link !== "written" ? pair.id : "" });
    if (x.action !== "reroute") continue;
    for (const c of cs) {
      const lane = c.route ?? "", a = spot(`${lane}/${x.at}`);
      if (!a) continue;
      if (c.kind === "detour") {
        // Straight down: from the piece into the detour, and from the detour into the piece that comes next.
        const b = spot(`${lane}/${c.shown}@${r.id}`), n = c.next ? spot(`${lane}/${c.next}`) : null, col = a.r - 18;
        if (!b) continue;
        add(`M${col},${a.b} L${col},${b.t}`, c.pairs[0], lane);
        if (n) add(`M${col},${b.b} L${col},${n.t}`, c.pairs[1], lane);
        continue;
      }
      const onto = c.onto ?? (c.kind === "cross" ? "" : lane), b = spot(x.shows ? `${onto}/${x.shows}@${r.id}` : `${onto}/${x.to}`);
      if (!b) continue;
      // In one lane the arrow passes round the pieces between. Between lanes it goes straight across.
      const same = Math.abs(a.l - b.l) < 80, right = b.l >= a.r, x1 = same || right ? a.r : a.l, x2 = same || !right ? b.r : b.l, bend = Math.max(36, Math.abs(x2 - x1) / 2) * (right ? 1 : -1);
      add(same ? bracket(x1, a.cy, x2, b.cy, Math.max(a.r, b.r) + 66) : `M${x1},${a.cy} C${x1 + bend},${a.cy} ${x2 - bend},${b.cy} ${x2},${b.cy}`, c.pairs[0], lane);
    }
  }
  svg.innerHTML = `<defs>${["", "-on"].map((k) => `<marker id="tip${k}" class="tip${k}" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z"/></marker>`).join("")}</defs>`
    + lines.map((d) => `<path class="rline" d="${d}"/>`).join("")
    + wires.map((w) => `<g data-wire="${esc(w.rule)}" data-lane="${esc(w.lane)}" data-bridge="${esc(w.bridge)}"><path class="hit" d="${w.d}"/><path class="wire${w.on ? " on" : ""}${w.open ? " open" : ""}" d="${w.d}" marker-end="url(#tip${w.on ? "-on" : ""})"/></g>`).join("");
}

function newHtml() {
  return `<div class="pv"><p><button class="back" data-view="${esc(state.back ?? "pieces")}">Back</button></p><h2>Start a new story</h2>
    <form class="newstory">
      ${field(`Name of the story${info("Give a short title, such as Cost of living since 2018. It also names the story's folder under stories/.", "the name of the story")}`, `<input name="title" required maxlength="80" />`)}
      ${state.newError ? `<p class="notice bad" role="alert">${esc(state.newError)}</p>` : ""}
      <p><button class="go">Create the story</button></p>
    </form></div>`;
}

// Delete this story moves the story's folder to the computer's Trash, from where it can be put
// back. The story's folder name is typed to confirm it, so a story is never deleted by a slip.
// The box says the name to type, since the title shown at the top can differ from it.
// It is chosen under Story in Progress, with the story's title and author, or on the page of a
// story the studio cannot read. The course's worked examples cannot be deleted from here, so it is
// not offered for them.
const deleteButton = () => (EXAMPLES.includes(state.name) ? "" : `<p class="dfoot"><button class="remove" data-delstory>Delete this story…</button></p>`);
function deleteHtml() {
  const name = state.name, del = state.deleting ?? {}, bin = state.data?.trash ?? "Trash";
  return `<div class="pv"><h2>Delete this story</h2>
    <p class="delwhat">Delete the story <b>${esc(name)}</b>? Its folder, <code>stories/${esc(name)}/</code>, with its pieces, data and skeleton.yaml, moves to your computer's ${esc(bin)}.</p>
    <form class="delstory" novalidate>
      ${field(`<span>Type <code>${esc(name)}</code> to confirm</span>`, `<input name="confirm" value="${esc(del.typed ?? "")}" autocomplete="off" autocapitalize="off" spellcheck="false" />`)}
      ${del.error ? `<p class="notice bad" role="alert">${esc(del.error)}</p>` : ""}
      <p class="acts"><button class="go danger"${String(del.typed ?? "").trim() === name && !del.busy ? "" : " disabled"}>${del.busy ? `Moving it to the ${esc(bin)}` : `Move to ${esc(bin)}`}</button><button type="button" class="tool" data-view="${esc(state.back ?? "pieces")}">Cancel</button></p>
    </form></div>`;
}

// ---------------------------------------------------------------- the Test tab
//
// The story as a reader meets it: one piece at a time, with the agent acting on the
// adaptation rules and the fallback policy. The reading is kept in the page. Nothing of it
// is saved but a result the student chooses to record under a test ask. What the agent
// does is asked of the studio, which asks the model.
//
//   reader     the position chosen on each characteristic. One left out is not set
//   route      the route chosen
//   status     whether the agent can act: { ready, fake, model }
//   on         whether a reading has been started
//   run        counts readings, so an answer that comes back after another has started is dropped
//   busy       what the page is waiting for: "sorting", "next" or "ask"
//   error      what last went wrong, as { where, msg }: `where` is the control it is shown beside
//   storyAt    the story as it was when the reading started, to tell when it has changed since
//   asked      what an ask made come next from a piece, kept so that it holds going Back and forward again
//   sorted     the rules as the agent sorted them, and sortedFor, the reader they were sorted for
//   path       the pieces the reader has met, in order. The last is where they are. Each is
//              { piece, shows, route, resume, via, token, arrived, adapting, next, end }:
//              `shows` is the piece shown in its place, `token` names a copy the agent
//              changed, `via` is the rule that brought the reader, `resume` is where a
//              detour comes back to, and `next` is what an ask made come next
//   log        what the agent did, the newest first
//   said       what is already in the log, so coming to a piece again does not repeat it
//   nexts      where the agent chose to go, kept so that Back and Next do not ask twice
//   trials     the test asks tried from the side panel, by their place in the list
function freshRead() {
  return { story: null, reader: {}, route: null, status: null, on: false, run: 0, busy: "", error: null, sorted: null, sortedFor: null, storyAt: null, path: [], log: [], said: new Set(), nexts: {}, asked: {}, ask: "", trials: {} };
}
const DEED = { modified: "Changed this piece", rerouted: "Changed what comes next", declined: "Declined", failed: "Could not finish" };
const WHEN = { standing: "applies from the start", on_ask: "waits for an ask", no: "does not apply" };
const WAIT = { sorting: "Sorting the rules for this reader", next: "Choosing what comes next", ask: "Asking the agent" };
const READ_TIP = about("Test plays your story as a reader would meet it, with the agent acting on your adaptation rules and your fallback policy. Nothing here is graded. Nothing is saved either, apart from a result you choose to record under a test ask, and your pieces' files are never changed.", [
  ["The reader", "Choose a position on each characteristic. One left as not set tells the agent nothing about that characteristic. Then choose a route. A route is marked as serving this reader when it names one of the chosen positions and none that goes against them. Any route can be chosen."],
  ["Start", "Start begins the reading at the first piece of the route. After you change the reader, the route or the story itself, it starts the reading again. At the start the agent sorts your rules for this reader, and Rules in play lists them."],
  ["Back and Next", "Next goes to the piece that comes next on the route, unless a rule changes what comes next. Back returns to the piece seen before."],
  ["Ask", "Type something the reader says on this piece. The agent chooses the rule that fits and does what that rule says. When no rule fits, it declines and does what your fallback policy says. When the agent cannot finish, the reason is shown under the box and listed under What the agent did, and what you typed stays in the box."],
  ["A changed piece", "When a rule changes a piece, the agent edits a copy of the piece's main file and the copy is shown. An edit takes tens of seconds. Nothing checks it, so a copy can show a wrong number or stop working."],
  ["The key", "The agent is a model called with your own key. Each Start, each ask and each change to a piece is a call that is charged to that key. stories/REFERENCE.md says how to add the key."],
]);
// The reader as chosen, in one fixed order, to tell whether the rules were sorted for them.
const readerKey = () => JSON.stringify(Object.entries(state.read.reader).filter(([, pos]) => pos).sort());
// A route serves the reader when it names one of the chosen positions, and names no other position on a characteristic where one was chosen.
const servesReader = (r) => { const mine = Object.entries(state.read.reader).filter(([, pos]) => pos), named = (c) => list(obj(r.for)[c]);
  return mine.some(([c, pos]) => named(c).includes(pos)) && mine.every(([c, pos]) => !named(c).length || named(c).includes(pos)); };
// The route to read: the one chosen, or else the first that serves the reader.
const readRoute = (m) => m.routes.find((r) => r.id === state.read.route) ?? m.routes.find(servesReader) ?? m.routes[0] ?? null;
const readPost = (what, body) => post(`/api/read/${what}`, { name: state.name, reader: state.read.reader, ...body }).catch(() => ({ error: "The studio is not running, so the agent could not be asked." }));
const readStatus = () => fetch("/api/read/status").then((r) => r.json()).catch(() => null).then((s) => { state.read.status = s; });
// Adds what the agent did to the log, once for each piece and rule.
function readSaid(entry, at) {
  const rd = state.read, key = `${at}|${entry.did}|${list(entry.rules).join(",")}`;
  if (rd.said.has(key)) return;
  rd.said.add(key);
  rd.log.unshift({ ...entry, at });
}

// The agent could not finish. It is said where the reader is looking, beside the control
// they used, and listed with what the agent did. `where` is "start", "next", "piece" or "ask".
function readFail(where, msg, at, ask) {
  const rd = state.read;
  rd.error = { where, msg: one(msg) };
  rd.log.unshift({ did: "failed", where, say: one(msg), at: at ?? null, ask: one(ask) });
  // The message is brought into view when it is drawn.
  rd.show = true;
}
// The story as far as a reading depends on it. The test asks and their results are left out, so recording a result does not count as a change.
const storyNow = () => JSON.stringify(["pieces", "characteristics", "routes", "links", "adaptation", "fallback"].map((k) => state.data?.skeleton?.[k] ?? null));
// Where a reader stands, to remember what an ask made come next from there.
const standsAt = (e) => JSON.stringify([e.route, e.piece, e.resume ?? null]);

// Places the reader on a piece of a route and shows it at once. `piece` left out means
// the route's first, and a piece on no route is shown alone. The rules are sorted before
// anything else when they have not been sorted for this reader, or when the reading is
// started again.
async function readGo(m, { route, piece, again }) {
  const rd = state.read, run = ++rd.run, who = readerKey(), r = m.routes.find((x) => x.id === route), on = r?.pieces ?? [], i = piece ? on.indexOf(piece) : 0;
  const met = (id) => ({ piece: id, shows: id, route: i < 0 ? "" : r?.id ?? "", resume: null, via: null, token: null, arrived: false, adapting: false, next: null, end: "" });
  // The reader is placed afresh, so what an earlier ask made come next no longer holds.
  Object.assign(rd, { on: true, route: r?.id ?? rd.route, busy: "", error: null, asked: {}, path: (i < 0 ? [piece] : on.slice(0, i + 1)).map(met) });
  if (again || rd.sortedFor !== who || rd.storyAt !== storyNow()) {
    Object.assign(rd, { sorted: null, sortedFor: null, storyAt: storyNow(), log: [], said: new Set(), nexts: {}, busy: "sorting" });
    render();
    await readStatus();
    const out = run === rd.run && rd.status?.ready && m.rules.length ? await readPost("start", {}) : null;
    if (run !== rd.run) return false;
    rd.busy = "";
    if (out?.error) readFail("start", out.error);
    else if (out) Object.assign(rd, { sorted: out.rules, sortedFor: who });
  }
  render();
  await readArrive(run);
  return run === rd.run;
}

// On arriving at a piece, a rule that applies from the reader's positions acts: a wired
// one shows the piece adapted by hand, and a suggested one has the agent change a copy.
// The piece is shown as it is, with a note, until the copy is ready.
async function readArrive(run) {
  const rd = state.read, e = rd.path.at(-1);
  if (!e || e.arrived || !rd.sorted) return;
  e.arrived = true;
  const out = await readPost("arrive", { piece: e.piece, seen: rd.path.slice(0, -1).map((x) => x.piece), sorted: rd.sorted, via: e.via });
  if (run !== rd.run) return;
  if (out.error) { readFail("piece", out.error, e.piece); return render(); }
  e.shows = out.shows;
  for (const x of list(out.entries)) readSaid(x, e.piece);
  if (out.change) {
    e.adapting = true;
    render();
    const got = await readPost("change", out.change);
    if (run !== rd.run) return;
    e.adapting = false;
    if (got.error) readFail("piece", got.error, e.piece);
    else { if (got.ok) e.token = got.token; readSaid({ did: got.ok ? "modified" : "declined", rules: [...new Set([...out.change.rules, ...out.change.fills.map((f) => f.rule)])], say: got.say }, e.piece); }
  }
  render();
}

// Next: what an ask made come next, or else what the studio says comes next, which is
// the route's order unless a rule that applies from the reader's positions changes it.
async function readNext() {
  const rd = state.read, e = rd.path.at(-1), run = rd.run;
  if (!e || rd.busy || e.adapting) return;
  let go = e.next;
  if (!go) {
    // A rule moves a reader once, so one that brought them to a piece they are still past does not act again.
    const fired = rd.path.map((x) => x.via).filter(Boolean), key = JSON.stringify([e.route, e.piece, e.resume, fired]);
    Object.assign(rd, { busy: "next", error: null });
    render();
    go = rd.nexts[key] ?? await readPost("next", { route: e.route, piece: e.piece, seen: rd.path.map((x) => x.piece), sorted: rd.sorted ?? [], fired, resume: e.resume });
    if (run !== rd.run) return;
    rd.busy = "";
    if (go.error) { readFail("next", go.error, e.piece); return render(); }
    if (go.usage) rd.nexts[key] = go;
    if (go.entry) readSaid(go.entry, e.piece);
  }
  if (!go.to) { e.end = go.end ? "The agent ends the reading after this piece" : "This is the last piece of the route"; return render(); }
  const to = { piece: go.to, shows: go.to, route: go.route, resume: go.resume, via: go.via, token: null, arrived: false, adapting: false, next: null, end: "" };
  // What an ask made come next from that piece still holds when the reader comes to it again.
  to.next = rd.asked[standsAt(to)] ?? null;
  rd.path.push(to);
  render();
  await readArrive(run);
}

// Back: the piece seen before, as it was shown then.
function readBack() {
  const rd = state.read;
  if (rd.path.length < 2 || rd.busy) return;
  rd.path.pop();
  rd.error = null;
  render();
  readArrive(rd.run);
}

// Something the reader says on the piece they are on. The agent's answer is one of three
// things: it changed the piece, it changed what comes next, or it declined.
async function readAsk(said) {
  const rd = state.read, e = rd.path.at(-1), run = rd.run;
  if (!e || rd.busy || e.adapting || !has(said) || !rd.status?.ready) return null;
  Object.assign(rd, { busy: "ask", error: null });
  render();
  const out = await readPost("ask", { route: e.route, piece: e.piece, seen: rd.path.map((x) => x.piece), sorted: rd.sorted ?? [], resume: e.resume, ask: said });
  if (run !== rd.run) return null;
  rd.busy = "";
  if (out.error) { readFail("ask", out.error, e.piece, said); render(); return null; }
  const entry = { ...out.entry, at: e.piece, ask: one(said) };
  rd.log.unshift(entry);
  rd.ask = "";
  if (out.shows) Object.assign(e, { shows: out.shows, token: null });
  if (out.next) { Object.assign(e, { next: out.next, end: "" }); rd.asked[standsAt(e)] = out.next; }
  if (out.change) {
    // The change is made to what the reader is looking at, which may already be a changed copy.
    e.adapting = true;
    render();
    const got = await readPost("change", { piece: e.shows, base: e.token, rules: out.change.rules, fills: [], ask: said });
    if (run !== rd.run) return null;
    e.adapting = false;
    // The rule was chosen and the change to the piece then failed. The ask goes back in its box, to be sent again.
    if (got.error) { rd.log.splice(rd.log.indexOf(entry), 1); readFail("ask", got.error, e.piece, said); if (!has(rd.ask)) rd.ask = one(said); render(); return null; }
    if (got.ok) e.token = got.token; else Object.assign(entry, { did: "declined", say: got.say });
  }
  render();
  return entry;
}

// A test ask, tried from the side panel: the reader is placed on its piece, keeping
// their positions, and the ask is run. The route chosen is kept when it has the piece.
// Otherwise a route that has it is taken, and a piece on no route is shown alone.
const trialOf = (i, q) => { const t = state.read.trials[i]; return t && t.at === String(q?.at ?? "") && t.ask === one(q?.ask) ? t : null; };
async function readTry(i, box) {
  const m = model(), at = box?.querySelector('[data-key="at"]')?.value ?? "", ask = one(box?.querySelector('[data-key="ask"]')?.value);
  if (!at || !ask || !m.pieceById[at]) return;
  const chosen = readRoute(m), route = chosen?.pieces.includes(at) ? chosen : m.routes.filter((r) => r.pieces.includes(at)).sort((a, b) => servesReader(b) - servesReader(a))[0];
  const trial = state.read.trials[i] = { at, ask, did: null, say: "", running: true };
  state.view = "read";
  scrollTo({ top: 0 });
  const entry = (await readGo(m, { route: route?.id ?? "", piece: at })) ? await readAsk(ask) : null;
  // When it could not be tried, the reason is said under the ask as well as under Test.
  const why = entry ? "" : state.read.error?.msg ?? (state.read.status?.ready ? "Another reading was started before the agent answered." : "The agent has no key to answer with. Test says how to add one.");
  Object.assign(trial, { running: false, did: entry?.did ?? null, say: entry?.say ?? "", error: why });
  render();
}
// Keeps what the agent did with a test ask, through the same save as the box beside it.
// The note takes the agent's words when nothing is written there yet. Whether that
// answered the ask is the student's to judge, so that box is left for them to choose.
function readRecord(i, box) {
  const q = model().asks[i], t = trialOf(i, q);
  if (!t?.did) return;
  // The ask is saved whole, with what it held, so the result never lands on another ask that has taken its place in the list.
  const item = obj(known(["tests", i]) ?? q), note = !has(q.note) && !has(box?.querySelector('[data-key="note"]')?.value) && has(t.say);
  save({ op: "set", path: ["tests", i], value: { ...item, did: t.did, ...(note ? { note: t.say } : {}) } }, null, { was: item });
}
// Under a test ask: the control that tries it, and what the agent did when it was tried.
function triedHtml(q, i) {
  const t = trialOf(i, q), did = DID.find(([v]) => v && v === t?.did)?.[1];
  return `<p class="tried"><button class="tool" data-try="${i}"${has(q.at) && has(q.ask) ? "" : " disabled"}>Try it</button>${!t ? "" : t.running ? `<span class="quiet" role="status">Trying it under Test</span>`
    : !did ? `<span class="clash" role="status">It could not be tried. ${esc(t.error ?? "")}</span>`
    : `<span>The agent ${esc(did)}.</span>${q.did === t.did ? `<span class="quiet">Recorded what the agent did.</span>` : `<button class="tool" data-record="${i}">Record this result</button>`}`}
    ${has(q.did) && !has(q.ok) ? `<span class="still" role="status">Still to choose for this ask: "${esc(OK[0][1])}"</span>` : ""}</p>`;
}

// What Next does from where the reader is, as far as the page can tell without asking.
function readAhead(m, e) {
  const rd = state.read, name = (id) => esc(m.pieceName(id)), on = m.routes.find((r) => r.id === e.route)?.pieces ?? [], i = on.indexOf(e.piece), along = e.resume ?? (i >= 0 ? on[i + 1] : null);
  if (e.end) return { says: e.end, stop: true };
  if (e.next) return e.next.to ? { says: `Next is ${name(e.next.to)}${e.next.resume ? `, then back to ${name(e.next.resume)}` : ""}` } : { says: "The agent ends the reading after this piece", stop: true };
  const fired = rd.path.map((x) => x.via), standing = (id) => list(rd.sorted).some((s) => s.id === id && s.when === "standing");
  const r = m.rules.find((q) => { const x = obj(m.reads[q.id]); return x.action === "reroute" && x.at === e.piece && standing(q.id) && !fired.includes(q.id); });
  if (r) return { says: m.reads[r.id].to ? `Next is ${name(m.reads[r.id].to)}` : "The agent chooses what comes next" };
  return along ? { says: `Next is ${name(along)}` } : { says: e.route ? "This is the last piece of the route" : "This piece is on no route, so nothing comes next", stop: true };
}

function readHtml(m) {
  const rd = state.read, e = rd.path.at(-1), ready = !!rd.status?.ready, route = readRoute(m), words = (id) => one(m.rules.find((r) => r.id === id)?.rule);
  const short = (t) => (t.length > 150 ? `${t.slice(0, 150).replace(/\s+\S*$/, "")} …` : t);
  const setup = `<div class="rsetup">
      ${m.chars.map((c) => field(esc(c.name ?? c.id), `<select data-reader="${esc(c.id)}" aria-label="The reader's position on ${esc(c.name ?? c.id)}">${options(rd.reader[c.id] ?? "", [["", "not set"], ...objs(c.spectrum).map((p) => [p.id, m.posName(c.id, p.id)])])}</select>`)).join("")}
      ${field("Route", `<select data-read-route aria-label="The route to read">${options(route?.id ?? "", m.routes.map((r) => [r.id, `${r.name}${servesReader(r) ? " (serves this reader)" : ""}`]))}</select>`)}
      <button class="go" data-read-start${m.routes.length ? "" : " disabled"}>Start</button></div>`;
  // A failure is said beside the control that was used: Start, Next or the piece, or the Ask box.
  const fail = (...where) => (rd.error && (where.includes(rd.error.where) || !where.length) ? `<p class="notice bad rfail" role="alert">${esc(rd.error.msg)}</p>` : "");
  const piece = () => { const on = m.routes.find((r) => r.id === e.route)?.pieces ?? [], i = on.indexOf(e.piece), ahead = readAhead(m, e), wait = e.adapting ? "Adapting this piece" : WAIT[rd.busy] ?? "", shown = m.pieceById[e.shows];
    const url = shown?.page ? `${pageUrl(m, e.shows)}${e.token ? `&adapted=${encodeURIComponent(e.token)}` : ""}` : null;
    return `<div class="rpiece" data-slot="read">
      <p class="rhead"><b>${esc(m.pieceName(e.piece))}</b><span class="quiet">${i >= 0 ? `${esc(m.routeName(e.route))}, piece ${i + 1} of ${on.length}` : e.resume ? `a detour from ${esc(m.routeName(e.route))}` : "on no route"}${e.shows !== e.piece ? `, shown as ${esc(m.pieceName(e.shows))}` : ""}${e.token ? ", changed for this reader" : ""}</span>${wait ? `<span class="rwait" role="status">${wait}</span>` : ""}</p>
      ${url ? `<div class="frame fit" data-live data-frame="${esc(url)}" data-piece="${esc(e.shows)}"></div>` : frame(m, e.shows, 0.5, "")}
      <p class="acts"><button class="back" data-read-back${rd.path.length < 2 || rd.busy ? " disabled" : ""}>Back</button><button class="go" data-read-next${ahead.stop || rd.busy || e.adapting ? " disabled" : ""}>Next</button><span class="quiet">${ahead.says}</span></p>
      ${fail("next", "piece")}
    </div>
    <form class="rask"><textarea name="ask" rows="2" aria-label="What the reader asks on this piece" placeholder="Something the reader asks on this piece">${esc(rd.ask)}</textarea><button class="go"${!ready || rd.busy || e.adapting ? " disabled" : ""}>Ask</button></form>
    ${fail("ask")}`; };
  const deed = (x) => `<li class="deed ${esc(x.did)}"><span class="lab">${DEED[x.did] ?? esc(x.did)}</span><span class="quiet">${x.at ? `On ${esc(m.pieceName(x.at))}` : "At Start"}${x.ask ? `, when the reader asked: ${esc(x.ask)}` : x.where === "next" ? ", on Next" : x.where === "piece" ? ", while the piece was being changed" : ""}</span>
      ${x.did === "failed" ? "" : list(x.rules).length ? list(x.rules).map((id) => `<span class="sub">By the rule <code>${esc(m.ruleName(id))}</code>: ${esc(short(words(id)))}</span>`).join("") : `<span class="sub">No rule fit, so the fallback policy applied.</span>`}
      ${has(x.say) ? `<span class="said">${esc(x.say)}</span>` : ""}</li>`;
  const inplay = !m.rules.length ? `<p class="quiet">This story has no adaptation rules yet.</p>` : !rd.sorted ? `<p class="quiet">${rd.busy === "sorting" ? WAIT.sorting : !ready && rd.status ? "The rules are sorted once there is a key." : "Start a reading to see how the agent sorts your rules for this reader."}</p>`
    : `<ul class="deeds">${["standing", "on_ask", "no"].flatMap((when) => rd.sorted.filter((s) => s.when === when)).map((s) => { const r = m.rules.find((q) => q.id === s.id);
        return `<li class="deed ${s.when}"><span class="lab"><span>${r ? dot(ruleLine(m, r)) : esc(s.id)}</span><span class="chip">${WHEN[s.when]}</span></span><span class="sub"><code>${esc(m.ruleName(s.id))}</code> ${esc(s.reason)}</span></li>`; }).join("")}</ul>`;
  return `<section class="stage read"><h2>Test${info(READ_TIP, "reading the story")}</h2>
    ${rd.status && !ready ? `<p class="notice">Rules and asks need a key: put the line <code>ANTHROPIC_API_KEY=your-key</code> in a file named <code>.env</code> in the <code>stories</code> folder. To try Test with no key and at no cost, put the line <code>STORY_AGENT=fake</code> there instead, and a stand-in answers by fixed rules. Until then Test shows each route in order.</p>` : ""}
    ${list(rd.status?.notes).map((n) => `<p class="notice bad" role="status">${esc(n)}</p>`).join("")}
    ${rd.status?.fake ? `<p class="notice">A stand-in is answering in place of the model, by fixed rules, because <code>STORY_AGENT=fake</code> is set.</p>` : ""}
    ${setup}
    ${rd.on && rd.storyAt && rd.storyAt !== storyNow() ? `<p class="notice rchanged" role="status">The story has changed since this reading started, so what is shown here may no longer match it. Choose Start to read the story as it is now. <button class="tool" data-read-start>Start</button></p>`
      : rd.on && rd.sortedFor && rd.sortedFor !== readerKey() ? `<p class="quiet rchanged">The reader has changed since this reading started. Choose Start to read as this reader.</p>` : ""}
    ${e ? fail("start") : fail()}
    ${e ? piece() : rd.on ? `<p class="quiet rchanged">${m.routes.length ? "This route has no pieces yet. Add some under Story." : "There is no route to read yet. Start one under Story."}</p>` : ""}
    <div class="two rlog">
      <section><h3>What the agent did${info("Everything the agent has done in this reading, the newest first. Each entry says whether it changed the piece, changed what comes next or declined, then the adaptation rule it applied, and what it said to the reader. When no rule fit an ask, the fallback policy applied. When the agent could not finish, the entry gives the reason.", "what the agent did")}</h3>
        ${rd.log.length ? `<ol class="deeds">${rd.log.map(deed).join("")}</ol>` : `<p class="quiet">${rd.on ? "Nothing yet." : "Nothing yet. Start a reading first."}</p>`}</section>
      <section><h3>Rules in play${info("How the agent sorted your adaptation rules for this reader when the reading started, with its reason for each. A rule applies from the start when the reader's positions alone call for it. It waits for an ask when it needs the reader to say something. It does not apply when it is written for other readers.", "rules in play")}</h3>
        ${inplay}</section>
    </div></section>`;
}

// ---------------------------------------------------------------- the right side

const routeLinks = (rs) => rs.map((r) => `<button class="who" data-kind="route" data-id="${esc(r.id)}">${esc(r.name)}</button>`).join(" ");

// The three parts that belong to the whole story, as a menu. Choosing one shows it below.
function gradedNav() {
  const tab = (kind, label) => `<button class="tab" role="tab" data-kind="${kind}" aria-selected="${state.sel.kind === kind}">${label}</button>`;
  return `<nav class="tabs" role="tablist" aria-label="Parts that belong to the whole story">${tab("characteristic", "Audience characteristics")}${tab("rule", "Adaptation rules")}${tab("fallback", "Fallback policy")}</nav>`;
}

// One option's content: a titled card, cut into named parts.
const card = (title, body, foot = "", shut = false) => `<section class="card${shut ? " folded" : ""}"><h3>${title}</h3>${body}${foot ? `<p class="foot">${foot}</p>` : ""}</section>`;
const part = (name, body) => `<div class="part"><h4>${name}</h4>${labelled(name, body)}</div>`;
// The options of one part of the story, then the button that adds another.
const options_ = (m, kind, items, add) => `<div class="opts">${items.map(([id, label]) =>
  `<button class="glink" ${pick(kind, id)}>${label}${m.found(kind === "rule" ? "adaptation rule" : kind, id).problems.length ? `<span class="mark" title="has a problem to fix"></span>` : ""}</button>`).join("")}${add}</div>`;

function inspectorHtml(m) {
  const { kind, id } = state.sel, sk = m.sk;

  if (kind === "fallback") {
    const fb = obj(sk.fallback), f = m.found("fallback"), t = m.found("tests");
    const places = [["", "choose the piece the reader is on"], ...m.pieces.map((p) => [p.id, p.name])];
    return `<h2>Fallback policy${gtag(4)}${info(about("The fallback policy says what happens when your adaptation rules cannot help: a reader asks something no rule fits, or an action cannot be done without leaving a piece short of what it assumes. What the agent may do is written as rules, not here. Criterion 4 grades the policy and what happened when you tried it on about five asks.", [["It declines when", "List the asks the agent should decline, one to a line. Start from what your pieces and your dataset cannot show."], ["What it does instead", "Say what the agent says or offers when it declines, and what it does when an action from one of your rules cannot be done. This box holds one paragraph: a line break typed in it is saved as a space."]]), "the fallback policy")}</h2>
      ${card("Policy", `${found(f)}
        ${part("It declines when", lines(["fallback", "decline_when"], fb.decline_when))}
        ${part("What it does instead", text(["fallback", "instead"], fb.instead, 4))}`)}
      ${card(`Test asks${info("Write about five questions that your routes do not cover, and say which piece the reader is on when they ask each one. Some should set off one of your rules and some should fall to this policy. Choose Try it under an ask to run it under Test, where the agent answers the reader chosen there. Then choose Record this result to keep what the agent did, and say whether that answered the ask. Record the failures too, because an honest failure scores higher than a missing one. Each box holds one paragraph.", "test asks")}${foldTool(["tests"], m.asks.length, "test asks")}`, `${found(t)}
        ${m.asks.map((q, i) => `<div class="part ask" ${P("tests", i)} data-as="ask">
          <h4>Test ask ${i + 1}</h4>
          <select data-key="at" aria-label="The piece the reader is on">${options(q.at, places)}</select>
          <textarea data-key="ask" rows="2" aria-label="The ask">${esc(one(q.ask))}</textarea>
          <select data-key="did" aria-label="What the agent did">${options(q.did ?? "", DID)}</select>
          <select data-key="ok" aria-label="Did it answer the ask">${options(q.ok ?? "", OK)}</select>
          <textarea data-key="note" rows="1" placeholder="What happened" aria-label="What happened">${esc(one(q.note))}</textarea>
          ${triedHtml(q, i)}
          ${remove(["tests", i], "Remove this ask", `Remove test ask ${i + 1}?`)}${clash(["tests", i])}
        </div>`).join("")}`, `<button class="add" data-add="${esc(JSON.stringify(["tests"]))}" data-value="${esc(JSON.stringify({ at: "", ask: "" }))}">Add a test ask</button>`, folded(["tests"], m.asks.length))}`;
  }

  if (kind === "characteristic") {
    const c = m.chars.find((x) => x.id === id), at = ["characteristics", `#${id}`];
    return `<h2>Audience characteristics${gtag(1)}${info(about("A characteristic is one way readers of your dataset differ, written as a spectrum of positions. A reader is a position on each characteristic, so you do not name readers. Each route says which positions it serves. Criterion 1 grades the characteristics and those choices.", [["Name", "Name one way in which readers of this dataset differ. It should come from the data's context, not from readers in general."], ["Is it about prior knowledge?", "At least one characteristic must be about what readers already know."], ["Why it matters for this dataset", "Say what a reader at one end sees differently from a reader at the other, and what in this dataset's context makes readers differ this way."], ["Spectrum", "Add the positions in order, from one end of the spectrum to the other. A spectrum needs at least two positions. For each, say who sits there, meaning what they know or want in terms of this dataset. A position's name can be corrected in its own box. The name it has in skeleton.yaml stays as it was first given, so the routes that serve it keep it."], ONE_PARAGRAPH]), "audience characteristics")}</h2>
      ${found(m.found("characteristics"))}
      ${options_(m, "characteristic", m.chars.map((x) => [x.id, esc(x.name ?? x.id)]), adder("characteristic", "Add a characteristic"))}
      ${c ? card(esc(c.name ?? c.id), `${found(m.found("characteristic", id))}
        ${part("Name", text([...at, "name"], c.name, 1))}
        ${part("Is it about prior knowledge?", choice([...at, "kind"], c.kind === "prior-knowledge" ? "prior-knowledge" : "other", [["prior-knowledge", "Yes"], ["other", "No"]]))}
        ${part("Why it matters for this dataset", text([...at, "why"], c.why, 4))}
        ${part("Spectrum", `
          ${objs(c.spectrum).map((p) => `<div class="pos"><input class="posname" ${P(...at, "spectrum", `#${p.id}`, "name")} value="${esc(m.posName(c.id, p.id))}"${has(p.name) ? "" : ` data-fallback="${esc(p.id)}"`} aria-label="Name of the position" spellcheck="true" />${clash([...at, "spectrum", `#${p.id}`, "name"])}
            ${text([...at, "spectrum", `#${p.id}`, "is"], p.is, 2, `aria-label="Who sits at ${esc(m.posName(c.id, p.id))}"`)}
            ${readback("Routes that serve it", routeLinks(m.serving(c.id, p.id)) || "<i>none, so the story leaves these readers out</i>")}
            ${remove([...at, "spectrum", `#${p.id}`], "Remove this position", `Remove the position ${bare(m.posName(c.id, p.id))}?${m.serving(c.id, p.id).length ? " Routes that serve it will need fixing." : ""}`)}</div>`).join("")}
          <div class="foot">${adder("position", "Add a position", id)}</div>`)}`,
        remove(at, "Delete this characteristic", `Delete the characteristic ${bare(c.name ?? c.id)}? Routes and rules that use it will need fixing.`)) : ""}`;
  }

  if (kind === "rule") {
    return `<h2>Adaptation rules${gtag(5)}${info("Everything the agent does to your story is steered by a rule. Rules are made under Story, on the map, on the piece they concern. Each one is of one of two kinds: it changes a piece, or it changes what comes next. It also says when and why, in your own words. Choosing a rule here opens it on the map. Criterion 5 grades the rules. Write at least two.", "adaptation rules")}</h2>
      ${found(m.found("adaptation"))}
      <ul class="rlist">${m.rules.map((r) => `<li><button class="rrow" data-kind="rule" data-id="${esc(r.id)}"><span>${dot(ruleLine(m, r))}</span><span class="sub">${esc(one(r.rule))}</span></button>${found({ problems: m.found("adaptation rule", r.id).problems, notes: [] })}</li>`).join("")}</ul>
      ${m.rules.length ? "" : `<p class="sub">No rule yet. Choose + Rule under a piece on the map.</p>`}`;
  }

  return "";
}

// What Progress counts. For homeworks 3 and 4, that is the problems with the pieces and the
// title, which those homeworks ask for. A piece on a route with no objective or no emphasis is
// a problem of the final project's routes, and is left to it, in Progress and beside the piece.
// For the final project, every problem counts.
const ROUTE_ONLY = ["has no objective", "does not say what it emphasizes"];
const routeOnly = (m, p) => m.stage !== "final" && p.kind === "piece" && ROUTE_ONLY.includes(p.msg);
const forNow = (m) => (m.stage === "final" ? m.d.problems : m.d.problems.filter((p) => ["pieces", "piece", "story"].includes(p.kind) && !routeOnly(m, p)));

// The homework that is worked on, as tabs over the page and always in view. The whole page under them is that homework's. They have the names the homework texts use.
// With no stage in the file, or one the studio does not know, the one the studio reads it as is open.
const modeTabs = (m) => `<div class="modes"><nav role="tablist" aria-label="Homework">${STAGES.map(([v, name, what]) => `<button role="tab" data-stage="${v}" aria-selected="${m.stage === v}"><b>${name}</b>${what ? `<span> - ${what}</span>` : ""}</button>`).join("")}</nav>${routePick(m)}${folderLine(m)}${fullButton(m)}</div>`;
// Homework 4: the routes once more, at the end of that bar, for when the rows they are chosen in are scrolled away. While a new file is asked about, they are left out, because its answers have the same names.
const routePick = (m) => (m.stage !== "hw4" || state.view !== "pieces" || m.laid.length < 2 || newFileHtml(m) ? "" : `<div class="rpick" role="group" aria-label="Route">${m.laid.map((r) => `<button data-to-route="${esc(r.ids[0])}" data-to-row="${esc(rowId(r))}" aria-pressed="${openIn(m).row === r}">${esc(r.route.name)}</button>`).join("")}</div>`);

// Homeworks 3 and 4 have one list: what is still missing. Each line leads to the place where it is written. Homework 3 has a
// line for each opening. Homework 4 has a part for each route, and one for the reader tests. With `n` problems left, nothing is said to be complete.
const lack = (head, says, to) => `<li><button class="issue"${to}><b>${esc(head)}</b>${says.filter(Boolean).map((s) => `<span>${esc(s)}</span>`).join("")}</button></li>`;
const lackOf = (notes) => { const empty = notes.flatMap((x) => list(x.empty)); return [notes.some((x) => x.noFile) && "No file yet", empty.length && `Empty: ${empty.join(", ")}`]; };
function lackingHtml(m, n) {
  const at = (kind, more = {}) => Object.entries({ kind, ...more }).map(([k, v]) => ` data-${k}="${esc(v)}"`).join("");
  const mine = m.d.notes.filter((x) => x.hw3 || x.hw4);
  if (!mine.length) return n ? "" : `<p class="verdict">Nothing missing</p>`;
  const part = (name, items) => (items.length ? `${name ? `<h4>${esc(name)}</h4>` : ""}<ul class="issues lacking">${items.join("")}</ul>` : "");
  if (m.stage === "hw3") return `<h3>Still missing</h3>${part("", m.openings.map((p) => [p, mine.filter((x) => x.id === p.id)]).filter(([, its]) => its.length).map(([p, its]) => lack(`${openingName(m, p)}${ownName(m, p) && `: ${p.name}`}`, lackOf(its), at("piece", { id: p.id }))))}`;
  // What waits for the file of the new piece is listed once it is on the page.
  const routes = m.laid.map((r) => { const { route, ids } = r, next = m.pieceById[ids[1]], on = { interaction: !!next && finished(next), states: !!next && finished(next), own: tailShown(m, r), ai: tailShown(m, r), undecided: tailShown(m, r) };
    const its = mine.filter((x) => x.route === String(route.id) && on[x.part] !== false), of = (...names) => its.filter((x) => names.includes(x.part)), one = (name) => of(name)[0], to = { id: ids[0], route: route.id };
    return part(route.name, [
      ...(one("opening") ? [lack(m.pieceName(one("opening").piece), [...lackOf(of("opening")), "On the HW3 tab"], ` data-tohw3="${esc(one("opening").piece)}"`)] : []),
      ...(one("new") ? [lack(m.pieceName(one("new").piece), lackOf(of("new")), at("piece", { ...to, id: one("new").piece }))] : []),
      ...(one("interaction") ? [lack("Interaction", ["Empty"], at("interaction", to))] : []),
      ...(one("states") ? [lack("States tested", [`${one("states").have} of 3`], at("states", to))] : []),
      ...(of("own", "ai", "undecided").length ? [lack("Readability critiques", [one("own") && `Your own: ${one("own").have} of 2`, one("ai") && `Found by AI: ${one("ai").have} of 2`, one("undecided") && `Without a decision or a reason: ${one("undecided").have}`], at("critiques", to))] : []),
    ]); });
  const tests = m.laid.some((r) => tailShown(m, r)) && mine.find((x) => x.kind === "readers");
  return `<h3>Still missing</h3>${routes.join("")}${tests ? part("Whole story", [lack(objs(m.sk.readers).length > 1 && tests.empty ? `Reader test ${tests.test + 1}` : "Reader tests", tests.empty ? lackOf([tests]) : ["None yet"], at("readers", { test: tests.test ?? "" }))]) : ""}`;
}

// Progress opens as a pop-up from its button and takes no room on the page. For homeworks 3 and 4
// it lists what is still missing. For the final project it shows the order to work in, what the
// checks found, the rubric and the grading sheet.
function progressHtml(m) {
  const sk = m.sk, final = m.stage === "final";
  const to = (o) => (o && o.kind !== "start" ? ` data-kind="${o.kind}"${o.id ? ` data-id="${esc(o.id)}"` : ""}${o.route ? ` data-route="${esc(o.route)}"` : ""}${o.tab ? ` data-tab="${o.tab}"` : ""}` : "");
  const justOf = (p) => (p.kind === "piece" && !p.plan && !p.hw3 && /objective|emphasizes|emphasis|Assumes/.test(p.msg) ? { kind: "just", id: p.id, route: m.routes.find((x) => x.pieces.includes(p.id))?.id } : null);
  // For the final project, what homework 4 asks for is written on the second tab of a piece.
  const open = (p) => to(justOf(p) ?? { kind: { "adaptation rule": "rule", adaptation: "rule", tests: "fallback", pieces: "piece", routes: "route", characteristics: "characteristic" }[p.kind] ?? p.kind,
    id: p.id ?? { adaptation: m.rules[0]?.id, routes: m.routes[0]?.id, characteristics: m.chars[0]?.id }[p.kind], ...(p.hw4 ? { tab: "hw4" } : {}) });
  const item = (p) => `<li><button class="issue"${["story"].includes(p.kind) ? "" : open(p)}><b>${esc(p.where).replace(/`([^`]+)`/g, "$1")}</b> ${esc(p.msg).replace(/`([^`]+)`/g, "<code>$1</code>")}</button></li>`;
  const clean = (...kinds) => !m.d.problems.some((p) => kinds.includes(p.kind));
  const written = (n) => list(list(m.d.rubric).find((c) => c.n === n)?.lines).every((l) => l.state !== "missing");
  const now = forNow(m), n = now.length;
  const steps = !final ? [] : [
    ["Pieces", { kind: "piece" }, m.pieces.length > 0 && !m.d.problems.some((p) => p.kind === "pieces" || (p.kind === "piece" && !justOf(p)))],
    ["Audience characteristics", m.chars[0] ? { kind: "characteristic", id: (m.chars.find((x) => m.found("characteristic", x.id).problems.length) ?? m.chars[0]).id } : { kind: "characteristic" }, m.chars.length > 0 && clean("characteristic", "characteristics")],
    ["Routes", m.routes[0] ? { kind: "route", id: (m.routes.find((x) => m.found("route", x.id).problems.length) ?? m.routes[0]).id } : { kind: "route" }, m.routes.length > 0 && clean("route", "routes") && written(1)],
    ["Justification of each piece", m.routes[0] ? list(m.d.rubric)[1]?.lines[0]?.open : { kind: "route" }, m.routes.length > 0 && list(m.d.rubric)[1]?.lines[0]?.state !== "missing"],
    ["Links", m.routes[0] ? list(m.d.rubric)[1]?.lines[1]?.open : { kind: "route" }, m.routes.length > 0 && clean("link") && list(m.d.rubric)[1]?.lines[1]?.state !== "missing"],
    ["Adaptation rules", m.rules[0] ? { kind: "rule", id: (m.rules.find((x) => m.found("adaptation rule", x.id).problems.length) ?? m.rules[0]).id } : { kind: "rule" }, clean("adaptation rule", "adaptation") && written(5)],
    ["Fallback policy and test asks", { kind: "fallback" }, clean("fallback", "tests") && written(4)],
  ];
  const says = { checked: "checked by the studio", written: "written, for a person to judge", missing: "not written yet" };
  // The rubric, the grading sheet and what a grader may question are the final project's, so they are shown for it alone.
  // Your name goes on the grading sheet, which only the final project has, so the homeworks do not ask for it.
  const named = final || has(obj(sk.story).author);
  return `<h2>Story${named ? info("The title and your name appear at the top of the grading sheet.", "the story") : ""}</h2>
    ${field("Title", text(["story", "title"], obj(sk.story).title, 1))}
    ${named ? field("Your name", text(["story", "author"], obj(sk.story).author, 1)) : ""}
    ${deleteButton()}
    <h2 class="next">Progress${info(final ? "The studio can check that a part is there and that the parts name each other correctly. Whether the design is good is for a person to judge, so each line below says which of the two it is. The grading sheet shows what you wrote for each criterion, laid out against the rubric the way a grader reads it."
      : "For HW3 and HW4, the studio checks that each piece has its file and that the boxes the homework asks for are written. Whether the design is good is for a person to judge.", "progress")}</h2>
    ${!final ? `${n ? `<h3>Problems</h3><ul class="issues bad">${now.map(item).join("")}</ul>` : ""}${lackingHtml(m, n)}` : `<p class="verdict${n ? " bad" : ""}">${n ? `${plural(n, "problem")} to fix` : "No problems found"}</p>
    <div class="lab sheetline"><a class="sheet" href="/report?story=${encodeURIComponent(state.name)}" target="_blank" rel="noopener">Open the grading sheet</a></div>
    <h3>Order of work${info("This is the order to work in. Routes, with their pieces and links, are on the left. Audience characteristics, adaptation rules and the fallback policy are on this side.", "the order of work")}</h3>
    <ol class="order-steps">${steps.map(([label, o, done]) => `<li class="${done ? "done" : "todo"}"><button class="issue"${to(o)}>${label}<span class="state">${done ? "nothing missing" : o ? "has parts to write" : "none yet"}</span></button></li>`).join("")}</ol>
    ${n ? `<h3>Problems</h3><ul class="issues bad">${now.map(item).join("")}</ul>` : ""}`}
    ${!final ? "" : `<h3>Rubric${info("Each line is something the studio holds for one criterion of the rubric. It is marked as checked by the studio, as written and for a person to judge, or as not written yet. Selecting a line opens the place where it is written. Four more things the rubric asks for go in your written report and have no box here: who the story does not serve and why, a second fallback policy compared on the same asks, one piece shown adapted for two positions, and what no rule may change.", "the rubric")}</h3>
    ${list(m.d.rubric).map((c) => `<section class="crit"><h4>${c.n}. ${esc(c.name)}${list(c.flags).length ? ` <span class="chip warn">${list(c.flags).length} to look at again</span>` : ""}</h4><ul class="lines">${c.lines.map((l) =>
      `<li class="${l.state}"><button class="issue"${to(l.open)}>${esc(l.text)}<span class="state">${esc(l.say ?? says[l.state])}</span></button></li>`).join("")}</ul></section>`).join("")}
    ${m.d.notes.some((p) => p.flag) ? `<h3>To look at again${info("These are signs that a grader will read as thin or copied work. Each is also counted beside its criterion above.", "what to look at again")}</h3><ul class="issues">${m.d.notes.filter((p) => p.flag).map(item).join("")}</ul>` : ""}`}`;
}

// ---------------------------------------------------------------- the page

// What a redraw must keep that no record holds: the name being typed for a new part, and
// how far the side panel and Progress are scrolled.
function typing() {
  return {
    naming: app.querySelector(".adder input")?.value ?? "",
    namingFocus: !!document.activeElement?.closest?.(".adder"),
    scroll: app.querySelector(".inspector")?.scrollTop ?? 0,
    pop: app.querySelector(".pop")?.scrollTop ?? 0,
  };
}
function resume(was) {
  // Every box that has a record shows what was typed in it.
  for (const rec of mine()) { const box = boxOf(rec);
    for (const el of box ? controls(box) : []) { const t = rec.texts[el.dataset.key ?? ""]; if (t !== undefined && el.value !== t) el.value = t; }
    if (box) echo(rec.path, box.value); }
  const side = app.querySelector(".inspector");
  if (side) side.scrollTop = was.scroll;
  const pop = app.querySelector(".pop");
  if (pop) pop.scrollTop = was.pop;
  const naming = app.querySelector(".adder input");
  if (naming) { naming.value = state.opened ? "" : was.naming; if (was.namingFocus || state.opened) naming.focus({ preventScroll: true }); }
  state.opened = false;
}

// ---------------------------------------------------------------- keeping the caret across a redraw
//
// A redraw replaces the control that had the caret. The caret goes back to the same
// control, found by what it is and not by where it was, or to the control that took its place.
const FOCUSABLE = "button:not(:disabled), select:not(:disabled), textarea, input:not(:disabled), summary, a[href], [tabindex='0']";
const seen = (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden";
// What a control is: its kind, the box or form it belongs to, and what it carries. How it looks and whether it is pressed are left out.
function signature(el) {
  const box = el.closest("[data-path]"), form = el.closest("form");
  const own = [...el.attributes].filter((a) => (a.name.startsWith("data-") && a.name !== "data-value") || ["id", "name", "aria-label", "role"].includes(a.name));
  // A button that carries nothing to tell it from its neighbours is told by its words.
  const words = /^(BUTTON|SUMMARY|A)$/.test(el.tagName) && !own.some((a) => a.name.startsWith("data-") && a.name !== "data-set") ? one(el.textContent).slice(0, 40) : "";
  return [el.tagName, box && box !== el ? box.dataset.path : "", form && form !== el ? [form.className, form.dataset.new, form.dataset.of, form.dataset.route].join(" ") : "", ...own.map((a) => `${a.name}=${a.value}`).sort(), words].join("|");
}
function focusMark() {
  const el = document.activeElement;
  if (!el || !app.contains(el)) return null;
  const sig = signature(el), within = [".pop", ".inspector", ".left", ".top"].find((c) => el.closest(c)) ?? null;
  // A box whose text has moved with its item in a list takes the caret with it.
  const at = el.closest("[data-path]")?.dataset.path, rec = at ? mine().find((r) => (r.from ?? JSON.stringify(r.path)) === at) : null;
  let a = null, b = null;
  try { a = el.selectionStart; b = el.selectionEnd; } catch { /* not a text box */ }
  return { el, sig, path: at, rec: rec?.from ? rec : null, part: el.dataset.key ?? "", nth: [...app.querySelectorAll(el.tagName)].filter((x) => signature(x) === sig).indexOf(el), within,
    at: within ? [...el.closest(within).querySelectorAll(FOCUSABLE)].filter(seen).indexOf(el) : -1, a, b, text: a == null ? null : el.value };
}
// The first control of the box that writes to a path, when that box is on the page.
const boxAt = (path) => { const box = [...app.querySelectorAll("[data-path]")].find((el) => el.dataset.path === JSON.stringify(path)); return box ? controls(box)[0] ?? null : null; };
// Something that is not on the page yet takes the caret once it is drawn: the first box of
// a part that was just added, or what stands where a part was taken away. `find` returns
// it, or nothing while it is not there. It is given up after a few seconds, or when the
// student has gone on to another box, which `off` says.
function focusWhenDrawn(find, of = null) { state.focusNext = { find, of, until: Date.now() + 5000 }; }
const goneOn = () => { if (state.focusNext) state.focusNext.off = true; };
app.addEventListener("pointerdown", (e) => { if (e.target.closest?.("textarea, input, select")) goneOn(); });
app.addEventListener("keydown", (e) => { if (e.key === "Tab") goneOn(); });
// The first box of an item in which nothing is written yet, in the list at a path.
function emptyIn(path) {
  const start = `${JSON.stringify(path).slice(0, -1)},`, items = [];
  for (const box of app.querySelectorAll("[data-path]")) if (box.dataset.path.startsWith(start)) (items[JSON.parse(box.dataset.path)[path.length]] ??= []).push(...controls(box));
  return items.find((its) => its?.length && its.every((el) => !has(el.value)))?.[0] ?? null;
}
// What does not count as written: the name a part was given, the decision on a critique, and the piece a test ask is about.
const SILENT = ["id", "name", "decision", "at", "ok"];
const wordsIn = (v) => (v && typeof v === "object" ? Object.entries(v).some(([k, x]) => !SILENT.includes(k) && typeof x !== "boolean" && wordsIn(x)) : has(v));
// Whether something is written in the boxes on the page that write to a path or to a part of it. It counts before it is saved.
const filledIn = (path) => { const at = JSON.stringify(path), start = `${at.slice(0, -1)},`;
  return [...app.querySelectorAll("[data-path]")].some((b) => (b.dataset.path === at || b.dataset.path.startsWith(start)) && controls(b).some((c) => has(c.value) && !SILENT.includes(c.dataset.key ?? JSON.parse(b.dataset.path).at(-1)))); };
// Whether the page asks before it removes a part. A route and an audience characteristic are always asked about, and so is a position that a route serves, because other parts of the story go by them.
function toLose(path) {
  const m = model(), id = String(path[1]).slice(1);
  if (path.length === 2 && ["routes", "characteristics"].includes(path[0])) return true;
  if (path.at(-1) === "planned") return (!!m.pieceById[id] && told(m.pieceById[id])) || filledIn(path.slice(0, -1));
  return wordsIn(known(path)) || filledIn(path) || (path[2] === "spectrum" && m.serving(id, path[3].slice(1)).length > 0);
}
// A question stays open while the page shows what it was asked on, and while the item it is about is the same one, with the words that are still in its box.
const itemAt = (path) => records.get(`${state.name}\n${JSON.stringify(path)}`)?.value ?? known(path);
const askedOn = () => JSON.stringify([state.name, known(["story", "stage"]) ?? "", state.view, state.piece, state.prow, state.ptab, state.sel.kind, state.sel.id, state.pop]);
const stillAsked = () => { const path = JSON.parse(state.asking); return state.askOf?.on === askedOn() && (typeof path.at(-1) !== "number" || sameValue(itemAt(path), state.askOf.item)); };
// What was just removed shows until the story has been read again, and what comes after it in its list has its old place until then. A press on Remove does nothing there in the meantime.
// `state.leaving` is what was removed last, with what the part around it held then. It is let go as soon as the page has read something else there.
const stillThere = (l) => l.story === state.name && Date.now() < l.until && l.was === JSON.stringify(fileValue(l.path.slice(0, -1)));
const leaving = (path) => { const spot = (p) => JSON.stringify(typeof p.at(-1) === "number" ? p.slice(0, -1) : p), at = spot(path);
  return outbox.some((j) => j.story === state.name && (j.change?.op === "remove" || j.change?.path?.at(-1) === "planned") && spot(j.change.path) === at) || (!!state.leaving && stillThere(state.leaving) && spot(state.leaving.path) === at); };
// Whether a path leads into an item of a list that something is being taken out of. The places in it are about to change.
const unsettled = (path) => { const k = path.findLastIndex((step) => typeof step === "number"); return k >= 0 && leaving(path.slice(0, k + 1)); };
function focusDrawn() {
  const next = state.focusNext;
  if (!next) return;
  if (Date.now() > next.until) { state.focusNext = null; return; }
  const el = next.find();
  if (!el) return;
  state.focusNext = null;
  // The student has gone on to another box in the meantime, and stays there.
  if (next.off) return;
  state.hold = null;
  el.focus({ preventScroll: true });
  el.scrollIntoView?.({ block: "nearest", inline: "nearest" });
}
// The button on the map that opens what is open there, for the caret to go back to when it closes.
function popButton(pop) {
  return [...app.querySelectorAll("[data-pop]")].find((b) => { let v = null; try { v = JSON.parse(b.dataset.pop || "null"); } catch { /* not one of them */ }
    return v && v.kind === pop.kind && v.id === pop.id && v.from === pop.from && v.to === pop.to && (pop.lane === undefined || v.lane === pop.lane); }) ?? null;
}
function focusBack(was) {
  const to = state.focusTo;
  state.focusTo = null;
  // The caret is still where the page parked it, or nowhere, while the control it belongs on could not be used. It goes back there as soon as it can.
  const held = state.hold;
  if (held && (!was || was.sig === held.parked)) was = held.was; else state.hold = null;
  if (!was) return;
  let el = to ? app.querySelector(to) : null;
  if (!el && was.rec) { const box = boxOf(was.rec); el = box ? controls(box).find((x) => (x.dataset.key ?? "") === was.part) ?? null : null; }
  if (!el && was.el.isConnected && seen(was.el) && signature(was.el) === was.sig) el = was.el;
  if (!el) { const same = [...app.querySelectorAll(was.el.tagName)].filter((x) => seen(x) && signature(x) === was.sig); el = same[was.nth] ?? same.at(-1) ?? null; }
  // The control is gone. The caret goes to what now stands where it stood, or to the button of a pop-up that closed.
  if (!el && was.within) { const part = app.querySelector(was.within), order = part ? [...part.querySelectorAll(FOCUSABLE)].filter(seen) : [];
    el = part ? order[Math.min(Math.max(was.at, 0), order.length - 1)] ?? null : was.within === ".pop" ? app.querySelector("[data-progress]") : null;
    // What is typed in one box never goes on in another. The box of a piece that took the id of its file is still the same box.
    if (was.a != null && was.path) { const at = was.path.replace(/"#([^"]*)"/g, (_, id) => `"#${idNow(id)}"`), box = [...part?.querySelectorAll("[data-path]") ?? []].find((x) => x.dataset.path === at);
      el = box ? controls(box).find((x) => (x.dataset.key ?? "") === was.part) ?? null : null; } }
  if (!el) return;
  // A control that cannot be used just now cannot take the caret. The nearest one beside it
  // that can be used takes it for the time being, and the caret comes back when the control can be used again.
  if (el.matches(":disabled")) {
    const beside = [...el.parentElement.querySelectorAll(FOCUSABLE)].filter(seen), all = [...el.parentElement.querySelectorAll("*")], i = all.indexOf(el);
    const near = beside.sort((a, b) => Math.abs(all.indexOf(a) - i) - Math.abs(all.indexOf(b) - i))[0] ?? null;
    state.hold = { was, parked: near ? signature(near) : null };
    if (near && near !== document.activeElement) near.focus({ preventScroll: true });
    return;
  }
  state.hold = null;
  if (el !== document.activeElement) el.focus({ preventScroll: true });
  // The file keeps no space at the end of a text. The box that is being typed in keeps it, for the next word.
  if (was.text != null && el.value !== was.text && one(el.value) === one(was.text)) el.value = was.text;
  if (was.a != null && el.setSelectionRange && (el.selectionStart !== was.a || el.selectionEnd !== was.b)) try { el.setSelectionRange(was.a, was.b); } catch { /* not a text box */ }
}
// The selector for the control that carries one value, quoted so that any value can be looked for.
const carrying = (name, value) => `[${name}="${String(value).replace(/["\\]/g, "\\$&")}"]`;
// The button that asked the question that is open, once it is a button again.
const asker = () => carrying("data-remove", state.asking);

// ---------------------------------------------------------------- redrawing in place
//
// Where the browser cannot move a frame without loading it again, the page is not
// replaced. It is changed into the new page part by part, so that whatever stays, a frame
// above all, is left where it is. A part is known again by what it carries: the piece,
// the route or the box it is for.
const keyOf = (n) => (n.nodeType !== 1 ? null : ["data-node", "data-lane", "data-piece", "data-slot", "data-path", "data-key"].map((a) => (n.hasAttribute(a) ? `${a}=${n.getAttribute(a)}` : null)).find(Boolean) ?? (n.id || null));
// Two parts are the same part when they are the same kind of thing, carry the same thing, and are named alike: for a plain container, the first word of its class says what it is.
const named = (n) => (/^(DIV|P|SPAN|SECTION)$/.test(n.nodeName) ? (n.getAttribute("class") ?? "").split(" ")[0] : "");
const alike = (a, b) => a.nodeType === b.nodeType && a.nodeName === b.nodeName && keyOf(a) === keyOf(b) && named(a) === named(b);
// What the page sizes by itself after drawing: the map, a piece shown as large as its space, and a text box.
const SIZED = [".lanes", ".frame.fit", "textarea"];
function morph(from, to) {
  if (to.nodeType === 1) {
    // A size the page gave a part after drawing it stays until the page sets it again.
    const sized = SIZED.some((sel) => from.matches(sel) && to.matches(sel));
    for (const a of [...from.attributes]) if (!to.hasAttribute(a.name) && !(sized && a.name === "style")) from.removeAttribute(a.name);
    for (const a of to.attributes) if (from.getAttribute(a.name) !== a.value) from.setAttribute(a.name, a.value);
    // The arrows are drawn again after every redraw.
    if (from.matches("svg.wires")) return;
  }
  // The frames are not part of what is drawn. They are put in afterwards, and stay through this.
  const old = [...from.childNodes].filter((n) => !(n.nodeName === "IFRAME" && n.hasAttribute("data-key"))), wants = [...to.childNodes];
  let i = 0;
  wants.forEach((want, w) => {
    let have = old[i];
    if (!have || !alike(have, want)) {
      // Whether a part on the page is wanted further on. Text is made again at no cost, so it never counts.
      const needed = (n) => n.nodeType === 1 && wants.some((x, k) => k > w && alike(n, x));
      // The part may be further on. One known by what it carries is looked for everywhere. Any other is looked for only as far as the next part that is wanted.
      let j = -1;
      for (let x = i; x < old.length && j < 0; x++) {
        if (alike(old[x], want)) j = x;
        else if (!keyOf(want) && needed(old[x])) break;
      }
      // A new part goes in here.
      if (j < 0 || want.nodeType !== 1) { from.insertBefore(want, have ?? null); return; }
      // What lies before it and is no longer wanted goes. When something before it is wanted later, the two have changed places, and this one is moved up.
      if (old.slice(i, j).some(needed)) { const [it] = old.splice(j, 1); from.insertBefore(it, have); old.splice(i, 0, it); }
      else for (const gone of old.splice(i, j - i)) gone.remove();
      have = old[i];
    }
    i++;
    if (have.nodeType === 1) morph(have, want); else if (have.data !== want.data) have.data = want.data;
  });
  for (const gone of old.slice(i)) gone.remove();
}
// A control that stayed still holds what was typed or chosen in it. Each goes back to what
// the page was drawn with, and the records then put back what is still being typed.
function settleControls() {
  for (const el of app.querySelectorAll("textarea[data-path], input[data-path], [data-path] textarea, [data-path] input")) {
    if (el.type === "checkbox") el.checked = el.defaultChecked; else if (el.value !== el.defaultValue) el.value = el.defaultValue;
  }
  for (const el of app.querySelectorAll("select")) {
    if ([...el.options].some((o) => o.defaultSelected)) { for (const o of el.options) o.selected = o.defaultSelected; } else el.selectedIndex = 0;
  }
  const ask = app.querySelector(".rask textarea");
  if (ask && ask.value !== state.read.ask) ask.value = state.read.ask;
}
// True while the page is being redrawn. A box taken off the page while it holds the caret
// reports a change, which is not the student leaving it.
let drawing = false;
// The help of an i that the mouse rests on, as `restOn` keeps it.
const help = { under: null, shown: null, soon: 0 };
function draw(html) {
  drawing = true;
  // An info mark or a menu that is open stays open. It is known again by its name, and by its place among those of that name.
  const marks = (name) => [...app.querySelectorAll("details > summary")].filter((s) => s.getAttribute("aria-label") === name);
  const open = app.querySelector("details[open] > summary"), name = open?.getAttribute("aria-label"), nth = marks(name).indexOf(open);
  try {
    // A piece that is being typed in would lose the caret if it were moved, so the page is then changed in place around it.
    if (moves() && document.activeElement?.tagName !== "IFRAME") { shelve(); app.innerHTML = html; }
    else { const next = document.createElement("template"); next.innerHTML = html; morph(app, next.content); settleControls(); }
    const again = open && marks(name)[nth];
    if (again) again.parentElement.open = true;
    if (open && help.shown === open.parentElement) help.shown = help.under = again?.parentElement ?? null;
  } finally { drawing = false; }
}

// Where a text box does not grow with what is typed in it by itself, the page sets its height.
const grows = () => CSS.supports("field-sizing", "content");
function sizeBoxes(boxes = app.querySelectorAll("textarea")) {
  if (grows()) return;
  for (const el of boxes) { el.style.height = "0"; el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`; }
}
addEventListener("resize", () => { sizeBoxes(); fitFrames(); });

// The piece whose card was last brought into view in its row.
let inRow = null;
function render(keep = true) {
  const d = state.data;
  // What was just done to a story as a whole, such as moving it to the Trash, is said at the foot of the page until it is closed.
  const told = state.told ? `<p class="alerts told" role="status">${esc(state.told)} <button class="tool" data-dismiss>Close</button></p>` : "";
  if (!d) {
    app.innerHTML = `<div class="fatal"><h1>No stories yet</h1><form class="newstory">
      ${field(`Name of your story${info("Give a short title. It also names the folder under stories/.", "the name of the story")}`, `<input name="title" required maxlength="80" />`)}
      ${state.newError ? `<p class="notice bad" role="alert">${esc(state.newError)}</p>` : ""}
      <p><button class="go">Create the story</button></p></form></div>${told}`;
    return;
  }
  const picker = `<label class="picker">Story <select id="story">${state.names.map((n) => `<option value="${esc(n)}"${n === state.name ? " selected" : ""}>${esc(n)}${EXAMPLES.includes(n) ? " (example)" : ""}</option>`).join("")}<option value="+new">Start a new story…</option></select></label>`;
  if (d.fatal) {
    // A story the studio cannot read has no Progress, so it can be deleted from this page.
    const caret = focusMark();
    app.innerHTML = `<header class="top"><div class="title"><h1>${esc(state.name)}</h1></div>${picker}</header>
      ${state.view === "delete" ? `<main class="wide"><div class="left">${deleteHtml()}</div></main>` : `<div class="fatal"><h1>${esc(d.fatal)}</h1>${d.detail ? `<pre>${esc(d.detail)}</pre>` : ""}<p>Fix <code>${esc(d.file)}</code> and save. This page redraws by itself.</p>${deleteButton()}</div>`}${told}`;
    focusBack(caret);
    return;
  }
  const was = keep ? typing() : null, caret = focusMark();
  const m = model();
  if (state.asking && !stillAsked()) state.asking = null;
  if (state.leaving && !stillThere(state.leaving)) state.leaving = null;
  // For homeworks 3 and 4, Progress counts only the problems with the pieces and the title, and with none it is neither red nor green.
  const n = forNow(m).length, final = m.stage === "final", side = sideShown(m);
  // Homeworks 3 and 4 are all under Pieces, so a story that has just been put on one of them leaves the map and Test.
  if (!final && ["map", "read"].includes(state.view)) state.view = "pieces";
  // Where the lanes are now, so that they can slide to where they land.
  const lanesWere = new Map([...app.querySelectorAll(".lanes .lane")].map((el) => [el.dataset.lane, el.getBoundingClientRect().left])), scrolled = app.querySelector(".lanes, .prows")?.scrollLeft ?? 0, scrolledIn = app.querySelector(".lanes") ? "map" : "pieces";
  // Changes that are waiting for the studio, and a change it refused, are said where they stay in view however far the page is scrolled.
  const says = [state.lost.length && `The part you were writing in was removed somewhere else, so this was not saved: ${state.lost.map(esc).join(" / ")}`, state.error && esc(state.error)].filter(Boolean);
  const alerts = state.offline ? `The studio is not running, so nothing is being saved. Changes kept on this page: <span class="waiting">${outbox.length}</span>. They are saved when the studio is running again. Start it with <code>npm run studio</code> in the <code>stories</code> folder.` : says.length ? `${says.join("<br />")} <button class="tool" data-dismiss>Close</button>` : "";
  draw(`
    <header class="top">
      <div class="title"><h1>${esc(obj(m.sk.story).title ?? state.name)}</h1>
        <p class="quiet"><code>${esc(d.file)}</code> <span class="saved" role="status"></span></p></div>
      ${picker}
      ${final ? `<button class="sidetoggle" data-side aria-pressed="${side}" title="${side ? "Close the side panel" : "Open the side panel"}"><span class="sideicon" aria-hidden="true"></span>Side panel</button>` : ""}
      <button class="status ${n ? "bad" : final ? "ok" : "plain"}" data-progress aria-haspopup="dialog" aria-expanded="${state.progress}">Progress${n ? `: ${plural(n, "problem")}` : ""}</button>
      ${state.progress ? `<div class="pop" role="dialog" aria-label="Progress">${progressHtml(m)}</div>` : ""}
    </header>
    ${["new", "delete"].includes(state.view) ? "" : modeTabs(m)}
    ${alerts ? `<p class="alerts" role="alert">${alerts}</p>` : told}
    <main${side ? (state.sideWidth ? ` class="sized" style="--side:${state.sideWidth}px"` : "") : ` class="wide"`}>
      <div class="left">${["new", "delete"].includes(state.view) || !final ? "" : `<nav class="worktabs" aria-label="The parts of the story">${[["pieces", "Pieces"], ["map", "Story"], ["read", "Test"]].map(([v, l]) => `<button data-view="${v}" aria-pressed="${state.view === v}">${l}</button>`).join("")}</nav>`}
        ${state.view === "new" ? newHtml() : state.view === "delete" ? deleteHtml() : state.view === "pieces" ? piecesHtml(m) : state.view === "read" ? readHtml(m) : mapHtml(m)}</div>
      ${side ? `<div class="grip" data-grip role="separator" aria-orientation="vertical" tabindex="0" aria-label="Width of the side panel. Drag, or use the left and right arrow keys." title="Drag to change the width of the side panel"></div><aside class="inspector">${gradedNav()}<div class="gbody">${inspectorHtml(m)}</div></aside>` : ""}
    </main>`);
  // The pages of the pieces have their size before the caret goes back, so that nothing below them moves.
  fitFrames();
  status();
  if (was) resume(was);
  focusBack(caret);
  focusDrawn();
  for (const rec of mine()) delete rec.from;
  // A box that holds text the file does not, and that the student is no longer in, is saved.
  for (const rec of mine()) if (rec.dirty && !rec.conflict && !rec.refused && !rec.sent && !boxOf(rec)?.contains(document.activeElement)) commit(rec);
  sizeBoxes();
  mountFrames();
  // A rule just started on the map is ready to be made: its first box takes the caret.
  const first = state.focusRule && state.pop?.id === state.focusRule ? app.querySelector(".drawer.rule select") : null;
  if (first) { first.focus({ preventScroll: true }); state.focusRule = null; state.reveal = true; }
  const lanes = app.querySelector(".lanes");
  if (lanes && scrolledIn === "map") lanes.scrollLeft = scrolled;
  // A panel that has just been opened is brought into view, before the lanes slide to where they now are.
  // One that is waiting for the file to hold the thing it is for is brought into view when it appears.
  const opened = state.reveal ? app.querySelector(".lane .drawer, .loosedrawer .drawer") : null;
  if (opened || !state.pop) state.reveal = false;
  if (opened) revealPanel(opened, lanes);
  // The rows of pieces keep their place. When another piece has been opened, its card is brought into view in its row.
  const cards = app.querySelector(".prows"), card = cards?.querySelector('.rcard[aria-pressed="true"]'), openNow = card ? `${state.name}/${card.closest("[data-row]").dataset.row}/${card.dataset.piece}` : null;
  if (cards && scrolledIn === "pieces") cards.scrollLeft = scrolled;
  if (card && openNow !== inRow) beside(card);
  if (cards) inRow = openNow;
  // A panel that has just opened comes in, and the lanes it pushes aside slide over with their arrows.
  if (state.fresh) app.querySelector(".lane .drawer, .loosedrawer .drawer")?.classList.add("in");
  state.fresh = false;
  const slid = calm ? [] : [...app.querySelectorAll(".lanes .lane")].filter((el) => { const was = lanesWere.get(el.dataset.lane), dx = was === undefined ? 0 : was - el.getBoundingClientRect().left;
    if (Math.abs(dx) < 1) return false; el.style.transition = "none"; el.style.transform = `translateX(${dx}px)`; return true; });
  if (slid.length) { void app.offsetWidth; for (const el of slid) { el.style.transition = "transform 0.26s ease"; el.style.transform = ""; } follow(340);
    // However the slide went, the lanes end where they belong, with their arrows.
    setTimeout(() => { for (const el of slid) el.style.transition = "none"; drawWires(); }, 420); }
  drawWires();
  watchLanes();
  edges();
  // A failure under Test is brought into view, where the reader is looking.
  if (state.read.show) { state.read.show = false; if (state.view === "read") app.querySelector(".rfail")?.scrollIntoView({ block: "nearest" }); }
}
// Brings a card into view in its row: clear of the name of its route, which stays at the left, and of the edge that fades.
function beside(card) {
  const cards = card.closest(".prows"), a = card.getBoundingClientRect(), b = cards.getBoundingClientRect(), name = card.closest(".orow").querySelector(".oaud").getBoundingClientRect(), left = name.bottom > a.top ? name.right : b.left;
  cards.scrollLeft += a.right > b.right ? a.right - b.right + 64 : a.left < left ? a.left - left - 12 : 0;
}
app.addEventListener("focusin", (e) => { if (e.target.matches(".prows .rcard:focus-visible")) beside(e.target); });
// A box that the Tab key comes to is brought up whole, with its name. The browser is content with a part of it, and under two pieces that stay in view that can be one line.
// A Tab key pressed in a piece is not seen here, so a box that is reached from a piece without the mouse was reached by it.
let byTab = false, fromPiece = false;
addEventListener("keydown", (e) => { if (e.key !== "Tab") return; byTab = true; setTimeout(() => { byTab = false; }); }, true);
addEventListener("focus", () => keepClear());
addEventListener("pointerdown", () => { fromPiece = false; }, true);
app.addEventListener("focusin", (e) => {
  if (fromPiece) keepClear();
  if ((byTab || fromPiece) && e.target.matches("textarea, input, select")) (e.target.closest(".field") ?? e.target).scrollIntoView({ block: "nearest", inline: "nearest" });
  fromPiece = false;
});
// Brings a panel that opened on the map into view. The map scrolls sideways until the
// whole panel shows, with the lane it belongs to when both fit, and the page scrolls to the panel's top.
function revealPanel(panel, lanes) {
  if (lanes?.contains(panel)) {
    const p = panel.getBoundingClientRect(), b = lanes.getBoundingClientRect(), lane = panel.closest(".lane").getBoundingClientRect();
    const right = p.right + 14, left = right - lane.left <= b.width ? lane.left : p.left - 14;
    lanes.scrollLeft += right > b.right ? Math.min(right - b.right, left - b.left) : left < b.left ? left - b.left : 0;
  }
  const top = panel.getBoundingClientRect().top;
  if (top < 64 || top > innerHeight - 180) scrollBy({ top: top - 96 });
}
// The map, and the rows under Pieces, scroll sideways inside their own space. Where more lies past an edge, that edge fades.
function edges() {
  for (const el of app.querySelectorAll(".lanes, .prows")) {
    el.classList.toggle("more-l", el.scrollLeft > 2);
    el.classList.toggle("more-r", el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
  }
}
app.addEventListener("scroll", (e) => { if (e.target.matches?.(".lanes, .prows")) edges(); }, true);
// Motion is left out for a reader who has asked their system for less of it.
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
// The arrows keep up with pieces that are sliding.
function follow(ms) { const end = performance.now() + ms, tick = () => { drawWires(); if (performance.now() < end) requestAnimationFrame(tick); }; requestAnimationFrame(tick); }
// A panel goes out before what replaces it is drawn.
function leave(then) { const d = app.querySelector(".lane .drawer, .loosedrawer .drawer"); if (!d || calm) return then(); d.classList.add("out"); setTimeout(then, 150); }
addEventListener("resize", () => drawWires());
// The arrows follow the layout: when a box is dragged larger, a font arrives or a panel opens, they are drawn again.
const watcher = new ResizeObserver(() => requestAnimationFrame(() => { drawWires(); edges(); }));
function watchLanes() { watcher.disconnect(); for (const el of app.querySelectorAll(".lanes, .lanes .lane, .lanes .node, .lanes .drawer, .lanes textarea, .prows, .rwide")) watcher.observe(el); }
document.fonts?.ready.then(() => drawWires());
// The typeface may arrive after the page is drawn. The boxes and the arrows are then fitted to it.
document.fonts?.addEventListener?.("loadingdone", () => { fitBar(); sizeBoxes(); drawWires(); });

// The side panel is as wide as it is dragged. A double click gives it back its own width.
function sideWidth(w, keep) {
  const main = app.querySelector("main"), max = Math.max(300, Math.min(960, main.clientWidth - 380));
  state.sideWidth = Math.round(Math.min(max, Math.max(300, w)));
  main.classList.add("sized");
  main.style.setProperty("--side", `${state.sideWidth}px`);
  sizeBoxes();
  if (keep) try { localStorage.setItem("studio.sideWidth", state.sideWidth); } catch { /* storage is off */ }
}
app.addEventListener("pointerdown", (e) => {
  const grip = e.target.closest?.("[data-grip]");
  if (!grip || e.button) return;
  e.preventDefault();
  grip.setPointerCapture(e.pointerId);
  document.body.classList.add("resizing");
  const right = app.querySelector("main").getBoundingClientRect().right;
  const move = (ev) => sideWidth(right - ev.clientX);
  grip.addEventListener("pointermove", move);
  grip.addEventListener("lostpointercapture", () => { grip.removeEventListener("pointermove", move); document.body.classList.remove("resizing"); if (state.sideWidth) sideWidth(state.sideWidth, true); }, { once: true });
});
app.addEventListener("keydown", (e) => {
  if (!e.target.matches?.("[data-grip]") || !["ArrowLeft", "ArrowRight"].includes(e.key)) return;
  e.preventDefault();
  sideWidth((state.sideWidth ?? app.querySelector(".inspector").offsetWidth) + (e.key === "ArrowLeft" ? 24 : -24), true);
});
app.addEventListener("dblclick", (e) => {
  if (!e.target.closest?.("[data-grip]")) return;
  state.sideWidth = null;
  try { localStorage.removeItem("studio.sideWidth"); } catch { /* storage is off */ }
  render();
});
// What is typed in a box is recorded as it is typed, and a box that does not grow by itself is made to fit.
app.addEventListener("input", (e) => {
  if (e.target.matches?.("textarea")) sizeBoxes([e.target]);
  const box = e.target.closest?.("[data-path]");
  if (!box) return;
  typed(box);
  try { echo(JSON.parse(box.dataset.path), e.target.value); } catch { /* not a place in the file */ }
});
// A piece's name and its audience are shown in its row as they are typed, and so is the audience beside the new piece of its route.
function echo(path, value) {
  if (path.length !== 3 || path[0] !== "pieces" || !["name", "audience"].includes(path[2])) return;
  const id = String(path[1]).slice(1), shown = path[2] === "name" ? [`.rcard[data-piece="${CSS.escape(id)}"] .nname`, one(value) || titled(id)] : [`[data-aud="${CSS.escape(id)}"]`, one(value)];
  for (const el of app.querySelectorAll(shown[0])) el.textContent = shown[1];
}

// The reason a name was refused goes once the name is being changed.
app.addEventListener("input", (e) => { if (state.addError && e.target.closest?.(".adder")) { state.addError = null; const why = app.querySelector(".adder .refused"); why?.remove(); e.target.removeAttribute("aria-invalid"); } });
// What is typed as an ask under Test is kept as it is typed, and Enter sends it.
app.addEventListener("input", (e) => { if (e.target.matches?.(".rask textarea")) state.read.ask = e.target.value; });
app.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing && e.target.matches?.(".rask textarea")) { e.preventDefault(); readAsk(state.read.ask); } });
// The story's name, typed to delete it, is kept as it is typed. Move to Trash can be chosen once it is the name.
app.addEventListener("input", (e) => {
  if (!e.target.matches?.(".delstory input")) return;
  state.deleting = { ...state.deleting, typed: e.target.value };
  const go = app.querySelector(".delstory .go");
  if (go) go.disabled = e.target.value.trim() !== state.name || !!state.deleting.busy;
});

// Reads the value a box, or a group of controls, stands for.
function valueOf(box) {
  const as = box.dataset.as;
  if (as === "lines") return box.value.split("\n").map(one).filter(Boolean);
  if (as === "checks") return [...box.querySelectorAll("input:checked")].map((el) => el.value);
  // A yes or no is written in the file as true or false, which is how INPUTS.md gives it.
  if (as === "flag") return box.value === "yes";
  // One item of a list, such as an encoding. Anything written in the file that has no box here is kept.
  if (as === "map") return { ...obj(known(JSON.parse(box.dataset.path))), ...Object.fromEntries([...box.querySelectorAll("[data-key]")].map((el) => [el.dataset.key, el.value])) };
  if (as === "ask") {
    // A test ask, with what happened once it has been tried.
    const get = (k) => one(box.querySelector(`[data-key="${k}"]`)?.value);
    return { at: get("at"), ask: get("ask"), ...Object.fromEntries(["did", "ok", "note"].map((k) => [k, get(k)]).filter(([, v]) => v)) };
  }
  if (as === "when") {
    const c = box.querySelector('[data-part="char"]').value, pos = box.querySelector('[data-part="pos"]').value;
    const stops = objs(model().chars.find((x) => x.id === c)?.spectrum).map((p) => p.id);
    return c ? { [c]: stops.includes(pos) ? pos : "" } : {};
  }
  return box.value;
}

// The links the page has asked the file to start, so two boxes of one new link start it once.
const starting = new Set();

app.addEventListener("change", (e) => {
  if (e.target.id === "story" && e.target.value === "+new") {
    Object.assign(state, { back: ["new", "delete"].includes(state.view) ? state.back : state.view, view: "new", newError: null, deleting: null, told: null });
    return render();
  }
  if (e.target.id === "story") {
    state.name = e.target.value;
    Object.assign(state, { sel: { kind: "characteristic" }, view: null, piece: null, prow: null, ptab: "hw3", pop: null, pick: null, error: null, lost: [], saved: false, deleting: null, back: null, told: null });
    history.replaceState(null, "", `?story=${encodeURIComponent(state.name)}`);
    return load();
  }
  // The reader and the route under Test are chosen, and take effect at the next Start.
  if (e.target.dataset?.reader) { state.read.reader[e.target.dataset.reader] = e.target.value; return render(); }
  if (e.target.dataset?.readRoute !== undefined) { state.read.route = e.target.value; return render(); }
  if (e.target.dataset?.append) { const r = model().routes.find((q) => q.id === e.target.dataset.append), at = r && ["routes", `#${r.id}`, "pieces"]; return r && e.target.value ? save({ op: "set", path: at, value: [...list(known(at)).map(String), e.target.value] }, null, { was: known(at) }) : null; }
  const box = e.target.closest("[data-path]");
  if (box) leftBox(box);
});
// A box is saved when the student leaves it. A box whose text a redraw put back reports no change when it is left, so leaving it is listened for as well.
app.addEventListener("focusout", (e) => {
  const box = e.target.closest?.("[data-path]");
  if (box && !(e.relatedTarget && box.contains(e.relatedTarget))) leftBox(box);
});
function leftBox(box) {
  // A box also reports a change when a redraw takes it off the page. What it holds is in its record, and is put back.
  if (drawing || !state.data?.skeleton) return;
  // What was typed stays in the box's record until the file holds it, so a save that is refused or cannot be sent loses nothing.
  const path = JSON.parse(box.dataset.path), rec = typed(box);
  if (!rec?.dirty) return;
  // A link is started in the file the first time one of its two boxes is written.
  if (box.dataset.newlink) {
    const l = JSON.parse(box.dataset.newlink), key = `${state.name}/${l.id}`;
    if (!model().linkOf(l.from, l.to) && !starting.has(key)) { starting.add(key); save({ op: "add", path: ["links"], value: { ...l, type: "", notices: "", question: "", why: "" } }).then((out) => { if (out.error) starting.delete(key); }); return commit(rec); }
  }
  if (path[0] === "adaptation" && path.at(-1) === "action") state.pick = null;
  commit(rec);
}

app.addEventListener("submit", async (e) => {
  if (e.target.closest(".newstory")) {
    e.preventDefault();
    const out = await post("/api/new", { title: e.target.elements.title.value }).catch(() => ({ error: "The studio is not running, so nothing was made." }));
    if (out.error) { state.newError = out.error; return render(); }
    // The first box to fill in takes the caret.
    focusWhenDrawn(() => boxAt(["pieces", "#opening-a", "audience"]));
    Object.assign(state, { name: out.name, sel: { kind: "characteristic" }, view: null, piece: null, prow: null, ptab: "hw3", pop: null, pick: null, error: null, lost: [], saved: false, newError: null, deleting: null, back: null, told: null });
    history.replaceState(null, "", `?story=${encodeURIComponent(state.name)}`);
    return load();
  }
  // Move to Trash: the studio moves the story's folder to the computer's Trash. The page then
  // reads the stories again and opens another, and says where the story went.
  if (e.target.closest(".delstory")) {
    e.preventDefault();
    const name = state.name, typed = String(e.target.elements.confirm?.value ?? "");
    if (typed.trim() !== name || state.deleting?.busy) return;
    state.deleting = { typed, busy: true, error: null };
    render();
    const out = await fetch("/api/delete", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name, typed }) })
      .then((r) => r.json().catch(() => ({ error: "The studio did not answer as expected, so nothing was deleted. Stop the studio and start it again, then try once more." })))
      .catch(() => ({ error: "The studio is not running, so nothing was deleted." }));
    if (!out.ok) {
      if (state.name === name) { state.deleting = { typed, busy: false, error: out.error ?? "The studio could not delete this story." }; render(); }
      return;
    }
    // What was still waiting to be saved to the story goes with it, so nothing is written to it afterwards.
    gone.add(name);
    for (const [key, rec] of records) if (rec.story === name) records.delete(key);
    for (let i = outbox.length - 1; i >= (pumping ? 1 : 0); i--) if (outbox[i].story === name) outbox.splice(i, 1)[0].done({ error: "This story was moved to the Trash." });
    try { if (localStorage.getItem("studio.story") === name) localStorage.removeItem("studio.story"); } catch { /* storage is off */ }
    Object.assign(state, { name: null, sel: { kind: "characteristic" }, view: null, piece: null, prow: null, ptab: "hw3", pop: null, pick: null, error: null, lost: [], saved: false, progress: false, deleting: null, back: null,
      told: `Moved ${name} to the ${out.trash ?? state.data?.trash ?? "Trash"}. To bring it back, move its folder back into the stories folder.` });
    await load().catch(() => render());
    history.replaceState(null, "", state.name ? `?story=${encodeURIComponent(state.name)}` : location.pathname);
    return;
  }
  if (e.target.closest(".rask")) { e.preventDefault(); return void readAsk(state.read.ask); }
  const m = model();
  let form = e.target.closest(".addreader");
  if (form) {
    e.preventDefault();
    const r = m.routes.find((x) => x.id === form.dataset.route), picked = form.elements.reader.value;
    if (!r || !picked) return;
    const [c, pos] = JSON.parse(picked), next = { ...obj(r.for) };
    next[c] = [...list(next[c]), pos];
    return save({ op: "set", path: ["routes", `#${r.id}`, "for"], value: next });
  }
  form = e.target.closest(".adder");
  if (!form) return;
  e.preventDefault();
  const kind = form.dataset.new, said = one(form.elements.id.value);
  // A piece may be named as its file, such as rent-map.html. It is then planned under the name that file will give it, Rent map.
  const asFile = kind === "piece" && /\.(html|jsx|tsx)$/i.test(said), typed = asFile ? one(said.replace(/\.(html|jsx|tsx)$/i, "")) : said, named = asFile ? fileTitle(typed) : typed;
  // The reason is said in the page, under the box, and what was typed stays there to be changed.
  const refuse = (msg) => { state.addError = msg; render(); app.querySelector(".adder input")?.focus({ preventScroll: true }); };
  if (!typed) return refuse("Type a name first. A name needs at least one letter, digit or other mark that is not a space.");
  const taken = { piece: m.pieces, route: m.routes, characteristic: m.chars, rule: m.rules, position: objs(m.chars.find((c) => c.id === form.dataset.of)?.spectrum) }[kind];
  // A piece is known by the id its file will give it, so that the file is found once it is saved.
  const made = kind === "piece" ? pieceId : slug;
  const twin = taken.find((x) => one(x.name ?? x.id).toLowerCase() === named.toLowerCase()) ?? taken.find((x) => String(x.id) === made(typed));
  if (twin) return refuse(`There is already a ${kind} named ${one(twin.name) || twin.id}${kind === "position" ? " on this characteristic" : " in this story"}${one(twin.name ?? twin.id).toLowerCase() === named.toLowerCase() ? "" : `, and ${said} would be written the same way in the file`}. Give this one another name.`);
  // A piece planned under the name of a file that another piece imports would not be shown, because that file is a part of the other piece.
  if (kind === "piece" && obj(m.d.partOf)[made(typed)]) return refuse(`The pieces folder already has a file of this name, which ${obj(m.d.partOf)[made(typed)]} imports as a part of itself. Give this piece another name.`);
  // A piece whose file is gone is not shown, and what was written about it is kept. Planned again under its name, it comes back with that.
  const hidden = kind === "piece" && made(typed) ? objs(m.sk.pieces).find((x) => String(x.id) === made(typed)) : null;
  // The name in the file is made from the letters a to z and the digits of what was typed. A name
  // with none of those, such as one in another script, is kept as typed and filed under a number.
  // A new piece's id is not that of any piece in the file, shown or not.
  let id = hidden ? String(hidden.id) : made(typed);
  const ids = kind === "piece" ? objs(m.sk.pieces) : taken;
  for (let k = taken.length + 1; !id || (!hidden && ids.some((x) => String(x.id) === id)); k++) id = `${kind}-${k}`;
  Object.assign(state, { adding: null, addError: null });
  const into = lists[kind](form);
  if (hidden) save({ op: "set", path: [...into, `#${id}`, "planned"], value: true });
  else save({ op: "add", path: into, value: fresh[kind](id, named) });
  // A new position's description is the box to write next, so the caret goes there once it is drawn.
  if (kind === "position") focusWhenDrawn(() => boxAt([...into, `#${id}`, "is"]));
  // A planned piece opens, and its first box takes the caret.
  if (kind === "piece") { state.piece = id; if (state.ptab !== "hw4") focusWhenDrawn(() => boxAt([...into, `#${id}`, "audience"])); }
  // A new route opens on the map, ready for its readers and reason.
  if (kind === "route") Object.assign(state, { view: "map", pop: { kind: "route", id }, pick: null, fresh: true, reveal: true });
  if (kind === "characteristic" || kind === "rule") { state.sel = { kind, id }; state.last[kind] = id; }
  render();
});

app.addEventListener("click", (e) => {
  const on = (sel) => e.target.closest(sel);
  let el;
  // The caret is where the student now put it, and no longer waits to go back anywhere.
  state.hold = null;
  // A question that is answered with Keep it gives the caret back to the button it came from.
  if (state.asking && on("[data-asking]")) { state.focusTo = asker(); state.asking = null; return render(); }
  if ((el = on("[data-dismiss]"))) { Object.assign(state, { error: null, lost: [], told: null }); return render(); }
  if ((el = on("[data-clash]"))) return settleClash(el.dataset.clash, !!el.dataset.keep);
  // Under Test: a reading is started, and the reader moves along it. A test ask is tried there, and its result recorded.
  if ((el = on("[data-read-start]"))) { const m = model(); return void readGo(m, { route: readRoute(m)?.id ?? "", again: true }); }
  if ((el = on("[data-read-back]"))) return readBack();
  if ((el = on("[data-read-next]"))) return void readNext();
  if ((el = on("[data-try]"))) return void readTry(Number(el.dataset.try), el.closest(".ask"));
  if ((el = on("[data-record]"))) return readRecord(Number(el.dataset.record), el.closest(".ask"));
  // Another homework is chosen. What was open stays open where it is shown, and otherwise the opening of its route is. A press on the one in use changes nothing.
  if ((el = on("[data-stage]"))) {
    const m = model(), to = el.dataset.stage, was = known(["story", "stage"]);
    if (has(was) ? stageOf(was) === to : m.stage === to) return;
    const { row } = openIn(m);
    if (row?.route && (to === "hw3" || m.pieceById[state.piece]?.planned)) state.piece = row.ids[0];
    return toStage(to);
  }
  // What homework 4 only shows of a piece is written on the tab of homework 3. A line of Still missing about it opens that tab at the box.
  if ((el = on("[data-tohw3]"))) { const id = el.dataset.tohw3, enc = /Encodings/.test(el.textContent); Object.assign(state, { progress: false, piece: id });
    return toStage("hw3").then(() => { const box = model().stage === "hw3" && emptyOf(id, enc); if (box) goTo(box); }); }
  // Under Pieces, for the final project: one of the two parts of what is written about a piece.
  if ((el = on("[data-ptab]"))) { state.ptab = el.dataset.ptab; return render(); }
  // The other route of homework 4 opens at the part of the page that is in view, or at its two pieces where it does not have that part yet.
  if ((el = on("[data-to-route]"))) {
    const parts = () => [...app.querySelectorAll(".pcol > .pcell:not(:first-child, .page), .pnew [data-list], .ptail [data-list]")].filter((x) => x.offsetHeight), name = (x) => x.dataset.list ?? `${x.parentElement.dataset.slot} ${[...x.parentElement.children].indexOf(x)}`, top = (x) => x.getBoundingClientRect().top;
    // That is the first part that starts in the upper half of the window, which stays at its height, or else the one that started above it.
    const under = parseFloat(document.documentElement.style.scrollPaddingTop) - 14, clear = (x) => (x.closest(".pair") ? under : highOf(".modes")), first = parts().find((x) => top(x) >= clear(x) && top(x) < (under + innerHeight) / 2), here = first ?? parts().filter((x) => top(x) < clear(x)).at(-1), part = here && name(here), y = first && top(first);
    Object.assign(state, { piece: el.dataset.toRoute, prow: el.dataset.toRow });
    render();
    const there = here && parts().find((x) => name(x) === part);
    return there && first ? scrollBy(0, top(there) - y) : (there ?? app.querySelector(".pair"))?.scrollIntoView({ block: "start" });
  }
  if ((el = on("[data-progress]"))) { state.progress = !state.progress; return render(); }
  if ((el = on("[data-side]"))) { state.side = !sideShown(model()); try { localStorage.setItem("studio.side", state.side ? "open" : "closed"); } catch { /* storage is off */ } render(); return state.side ? sideIntoView() : undefined; }
  // An arrow on the map opens its rule under the piece it leaves, and the link it is waiting for when there is one.
  if ((el = on("[data-wire]"))) { Object.assign(state, { fresh: !(state.pop?.kind === "rule" && state.pop.id === el.dataset.wire), pop: { kind: "rule", id: el.dataset.wire, lane: el.dataset.lane }, pick: null, bridge: el.dataset.bridge || null, reveal: true }); render(); return app.querySelector(".bridge")?.scrollIntoView({ block: "nearest" }); }
  // A rule is started under a piece, or for every piece, and opens there to be made.
  if ((el = on("[data-rule-at]"))) {
    const m = model(), piece = el.dataset.ruleAt, lane = el.closest("[data-lane]")?.dataset.lane ?? "";
    // A rule with nothing chosen and nothing written yet is made before another is added, so that one opens.
    const empty = m.rules.find((r) => String(r.at ?? "") === piece && !toLose(["adaptation", "rules", `#${r.id}`]));
    let id = empty?.id ?? (piece ? `on-${piece}` : "every-piece");
    for (let k = 2; !empty && m.rules.some((r) => r.id === id); k++) id = `${piece ? `on-${piece}` : "every-piece"}-${k}`;
    // One that was just asked for is waited for.
    if (!empty && state.focusRule === id) return;
    Object.assign(state, { pop: { kind: "rule", id, lane }, pick: null, bridge: null, focusRule: id, fresh: true });
    return empty ? render() : save({ op: "add", path: ["adaptation", "rules"], value: { id, ...(piece ? { at: piece } : {}), action: "", rule: "" } }).then((out) => { if (out.error) state.focusRule = null; });
  }
  // A rule that needs a route or a piece waits for one to be chosen on the map.
  if ((el = on("[data-pick]"))) { const same = state.pick?.id === el.dataset.rule && state.pick.what === el.dataset.pick; state.pick = same ? null : { id: el.dataset.rule, what: el.dataset.pick }; return render(); }
  // A reroute with nowhere chosen is left to the agent.
  if ((el = on("[data-free]"))) { const at = ["adaptation", "rules", `#${el.dataset.free}`]; for (const k of ["route", "back", "shows", "to"]) { const now = known([...at, k]); if (k === "back" ? now === true || now === "yes" : has(now)) save({ op: "set", path: [...at, k], value: k === "back" ? false : "" }); } return; }
  if ((el = on("[data-pick-value]")) && state.pick) {
    // What was chosen is read before the redraw, which may leave this button standing for something else.
    const { id, what } = state.pick, lane = el.closest("[data-lane]")?.dataset.lane ?? "", at = ["adaptation", "rules", `#${id}`], chosen = el.dataset.pickValue;
    state.pick = null;
    render();
    // The piece that comes next is on one route, so the route goes with it. From a piece on no route the reader can only come back.
    if (what === "to") { save({ op: "set", path: [...at, "route"], value: lane }); if (!lane) save({ op: "set", path: [...at, "back"], value: true }); }
    return save({ op: "set", path: [...at, what], value: chosen });
  }
  // A rule, a link, a piece or a route opens inside the map, and closes when chosen again.
  if ((el = on("[data-pop]"))) { const v = el.dataset.pop ? JSON.parse(el.dataset.pop) : null, next = v && isPop(v) && Object.keys(state.pop).length === Object.keys(v).length ? null : v;
    return leave(() => { Object.assign(state, { pop: next, pick: null, bridge: null, asking: null, fresh: !!next, reveal: !!next }); render(); }); }
  if ((el = on("[data-bridge]"))) { state.bridge = state.bridge === el.dataset.bridge ? null : el.dataset.bridge; return render(); }
  if ((el = on("[data-adding]"))) { state.adding = el.dataset.adding || null; state.opened = !!state.adding; state.addError = null; return render(); }
  if ((el = on("[data-open]"))) return openPiece(el.dataset.open);
  if (on("[data-full]")) return openPiece(sheets(model()).first.id);
  if ((el = on("[data-view]"))) { Object.assign(state, { view: el.dataset.view, pick: null, deleting: null }); render(); if (state.view === "read") readStatus().then(() => render()); return scrollTo({ top: 0 }); }
  // Delete this story asks for the story's name first. Nothing is moved until Move to Trash is chosen.
  if ((el = on("[data-delstory]"))) {
    Object.assign(state, { back: state.view === "delete" ? state.back : state.view, view: "delete", deleting: { typed: "" }, progress: false, told: null });
    render();
    scrollTo({ top: 0 });
    return app.querySelector(".delstory input")?.focus();
  }
  // A new file is given to the piece it is for, or to none, or a file is moved to another piece or off its route.
  // The question goes once it is answered and the menu closes once an item is chosen, so neither is answered twice.
  if ((el = on("[data-give]"))) { const { give, file } = el.dataset; Object.assign(state, { piece: give, prow: null }); state.data.ask = []; render(); toChosen(give); return save({ op: "give", path: ["pieces", `#${give}`], value: file }); }
  if ((el = on("[data-over]"))) { const { over, file } = el.dataset, f = objs(state.data.ask).find((x) => x.id === file); Object.assign(state, { piece: over, prow: null }); state.data.ask = []; render(); toChosen(over); state.piece = file; save({ op: "add", path: ["pieces"], value: { id: f.id, name: f.title } }); return save({ op: "move", path: ["pieces", `#${file}`], value: over }); }
  if ((el = on("[data-neither]"))) { const ids = JSON.parse(el.dataset.neither), files = objs(state.data.ask).filter((f) => ids.includes(f.id)); state.data.ask = []; render(); for (const f of files) save({ op: "add", path: ["pieces"], value: { id: f.id, name: f.title } }); return; }
  if ((el = on("[data-move]"))) { const { move, to } = el.dataset, box = el.closest("details"), m = model(); if (box) { box.open = false; box.querySelector("summary").focus(); }
    // The route a file is taken off stays open, on its opening.
    state.piece = to ? move : m.laid.find((r) => r.ids.indexOf(move) > 0)?.ids[0] ?? move;
    return save({ op: "move", path: ["pieces", `#${move}`], value: to }); }
  // A piece is opened under Pieces, or its folder is shown.
  if ((el = on("[data-piece]:not([data-live])"))) { const row = el.closest(".orow"); Object.assign(state, { view: "pieces", piece: el.dataset.piece, prow: row?.dataset.row ?? el.dataset.prow ?? null, pick: null, progress: false }); render(); if (!row) scrollTo({ top: 0 });
    // The card of a new piece that has no file yet leads to the first box to fill in.
    const id = el.dataset.piece, box = el.matches(".rcard") && model().pieceById[id]?.planned && firstEmpty([...app.querySelectorAll('.pcol[data-slot="next"] textarea[data-path]')].filter((t) => JSON.parse(t.dataset.path)[1] === `#${id}`));
    return box ? goTo(box) : toChosen(id); }
  if ((el = on("[data-reveal]"))) return post("/api/reveal", { name: state.name, id: el.dataset.reveal }).catch(() => ({ error: "The studio is not running." })).then((out) => { if (out.error) { state.error = out.error; render(); } });
  if ((el = on("[data-remove]"))) {
    const path = JSON.parse(el.dataset.remove), last = path.at(-1);
    if (leaving(path)) return;
    // The page asks first when there is something to lose, and the caret goes to Keep it. The answer is the button inside the question.
    if (!el.closest(".asking") && toLose(path)) { Object.assign(state, { asking: el.dataset.remove, askOf: { on: askedOn(), item: itemAt(path) }, focusTo: '.asking [data-asking=""]' }); return render(); }
    state.asking = null;
    state.leaving = { story: state.name, path, was: JSON.stringify(fileValue(path.slice(0, -1))), until: Date.now() + 5000 };
    const sent = (out) => { if (!out.error) return; state.leaving = null; for (const r of waiting) if (!records.has(r.key)) records.set(r.key, r); };
    // What was typed in the part and is still waiting goes with it, and comes back if the studio refuses to take the part out.
    const waiting = mine().filter((r) => JSON.stringify(r.path.slice(0, path.length)) === JSON.stringify(path));
    for (const r of waiting) records.delete(r.key);
    // A piece that waits for its file is taken off the page, and the file keeps what was written about it.
    if (last === "planned") return save({ op: "set", path, value: false }, null, { was: known(path) }).then(sent);
    // The caret goes to the Remove of the item that takes the place of this one, or of the last one, and to the button that adds one when the list is empty.
    if (typeof last === "number") {
      const all = path.slice(0, -1), n = list(fileValue(all)).length;
      focusWhenDrawn(() => { const left = list(fileValue(all)).length; return left >= n ? null : app.querySelector(left ? carrying("data-remove", JSON.stringify([...all, Math.min(last, left - 1)])) : carrying("data-add", JSON.stringify(all))); });
    }
    // The caret goes to the button that adds a box again when the box was removed by its key, such as a piece's Interaction.
    if (typeof path.at(-1) === "string" && !path.at(-1).startsWith("#")) state.focusTo = carrying("data-set", JSON.stringify(path));
    // The option that was open is gone, so its menu stays open with nothing chosen.
    if (typeof path.at(-1) === "string" && path.at(-1).slice(1) === state.sel.id) { delete state.last[state.sel.kind]; state.sel = { kind: state.sel.kind }; }
    // An item kept by its place in a list goes with what it held, so that another item which has since taken that place is not the one removed.
    return save({ op: "remove", path }, null, typeof last === "number" ? { was: known(path) } : {}).then(sent);
  }
  if ((el = on("[data-add]"))) {
    // An item with nothing written in it is filled in before another is added, so the caret goes there. One that was just asked for is waited for.
    const path = JSON.parse(el.dataset.add), at = JSON.stringify(path), n = list(known(path)).length, empty = emptyIn(path);
    // The empty item may be the one that is being taken out.
    if (leaving([...path, 0])) return;
    if (empty) { empty.focus({ preventScroll: true }); return empty.scrollIntoView({ block: "nearest" }); }
    if ((state.focusNext?.of === at && Date.now() < state.focusNext.until) || outbox.some((j) => j.story === state.name && j.change?.op === "add" && JSON.stringify(j.change.path) === at)) return;
    // The new item goes at the end of its list, which is shown again if it was collapsed, and its first box takes the caret once it is drawn.
    state.folded.delete(foldKey(path));
    // A card has no box of its own, so its first box takes the caret.
    const first = Object.keys(obj(JSON.parse(el.dataset.value)))[0];
    focusWhenDrawn(() => boxAt([...path, n]) ?? (first ? boxAt([...path, n, first]) : null), at);
    return save({ op: "add", path, value: JSON.parse(el.dataset.value) }).then((out) => { if (out.error && state.focusNext?.of === at) state.focusNext = null; });
  }
  // A long list is collapsed to its heading, or shown again. The heading stays where it is in the window.
  if ((el = on("[data-fold]"))) {
    const same = carrying("data-fold", el.dataset.fold), key = foldKey(JSON.parse(el.dataset.fold)), y = el.getBoundingClientRect().top;
    if (!state.folded.delete(key)) state.folded.add(key);
    state.focusTo = same;
    render();
    const now = app.querySelector(same);
    return now ? scrollBy(0, now.getBoundingClientRect().top - y) : undefined;
  }
  // A button that sets a value was drawn from what the file held, so it says what that was.
  if ((el = on("[data-set]"))) {
    const path = JSON.parse(el.dataset.set), value = JSON.parse(el.dataset.value), node = el.closest(".order")?.closest("[data-node]");
    if (unsettled(path)) return;
    // A piece taken off its route takes its panel with it. The caret stays in that route: on the piece that now stands there, or the one before it, or the route's name.
    if (node && Array.isArray(value) && value.length < list(known(path)).length) {
      const [lane, id] = [node.dataset.node.slice(0, node.dataset.node.indexOf("/")), node.dataset.node.slice(node.dataset.node.indexOf("/") + 1)], was = list(known(path)).map(String), i = was.indexOf(id);
      const at = (piece) => (piece ? app.querySelector(`[data-node="${CSS.escape(`${lane}/${piece}`)}"] .pcard button.open`) : null);
      focusWhenDrawn(() => (app.querySelector(`[data-node="${CSS.escape(`${lane}/${id}`)}"]`) ? null : at(was[i + 1]) ?? at(was[i - 1]) ?? app.querySelector(`[data-lane="${CSS.escape(lane)}"] .lname`)));
    }
    // A box added with its button, such as a piece's Interaction, takes the caret once it is drawn.
    if (el.hasAttribute("data-focus")) focusWhenDrawn(() => boxAt(path));
    state.asking = null;
    return save({ op: "set", path, value }, null, { was: known(path) });
  }
  if ((el = on("[data-kind]"))) {
    state.error = null;
    // A line of Progress leads to where it is written, and the pop-up gets out of the way.
    state.progress = false;
    const { kind, id, route, tab, test } = el.dataset;
    // A list it leads into is not left collapsed.
    for (const key of state.folded) { const path = JSON.parse(key.slice(key.indexOf("\n") + 1)); if (path.at(-1) === kind || (kind === "piece" && path[1] === `#${id}`) || (kind === "fallback" && path[0] === "tests")) state.folded.delete(key); }
    // A rule is made on the map, so a rule chosen anywhere opens there.
    if (kind === "rule" && id) { Object.assign(state, { view: "map", pop: { kind: "rule", id }, pick: null, bridge: null, reveal: true }); return render(); }
    // Pieces, routes and links are on the left. Everything else opens on the right.
    // A piece opens on the tab the line is about. A line of Still missing leads to the first empty box of its piece, and
    // the lines of homework 4 lead to the part of that tab they are about.
    if (kind === "piece") {
      const lacks = el.closest(".lacking");
      Object.assign(state, { view: "pieces", ptab: tab === "hw4" ? "hw4" : "hw3", piece: id ?? state.piece, prow: route ?? null });
      render();
      // The boxes of its interaction and its states have lines of their own.
      const box = lacks && emptyOf(id, /Encodings/.test(el.textContent));
      return box ? goTo(box) : scrollTo({ top: 0 });
    }
    if (["interaction", "states", "critiques", "readers"].includes(kind)) { Object.assign(state, { view: "pieces", ptab: "hw4", ...(id ? { piece: id, prow: route ?? null } : {}) }); render(); const find = () => app.querySelector(`.pnew [data-list="${kind}"]`) ?? app.querySelector(`.ptail [data-list="${kind}"], .onepiece [data-list="${kind}"]`);
      // The reader tests are on the page of every route whose new piece is made. A part that waits for a file leads to the piece it waits for.
      if (!find() && kind === "readers") { const m = model(), r = m.laid.find((x) => tailShown(m, x)); if (r) { Object.assign(state, { piece: r.ids[0], prow: String(r.route.id) }); render(); } }
      // The caret goes to the first box of that part with nothing in it, to a decision that is not made, or to the button that adds to the list.
      const part = find() ?? app.querySelector('.pcol[data-slot="next"]'), it = part?.querySelectorAll(".hw4card")[test || -1] ?? part, box = it && firstEmpty(it.querySelectorAll("textarea, .seg, [data-add]"));
      return box ? goTo(box) : it?.scrollIntoView({ block: "start" }); }
    if (kind === "route" || kind === "link" || kind === "just") {
      const m = model(), lane = route ?? m.routes.find((q) => q.pieces.includes(kind === "link" ? id.split("--")[0] : id))?.id ?? "";
      const pop = kind === "route" ? (id ? { kind: "route", id } : null) : kind === "link" ? { kind: "link", from: id.split("--")[0], to: id.split("--")[1], lane } : { kind: "piece", id, lane };
      Object.assign(state, { view: "map", pop, pick: null, bridge: null, fresh: !!pop, reveal: !!pop });
      render();
      return app.querySelector(".lane .drawer")?.querySelector("input, textarea, select")?.focus({ preventScroll: true });
    }
    // What opens on the right needs the side panel, so a hidden one comes back.
    const outside = !el.closest(".inspector");
    state.side = true;
    // Choosing a part of the menu reopens the option last looked at there, if it is still in the story.
    const m = model(), kept = { characteristic: m.chars, rule: m.rules }[kind]?.some((x) => x.id === state.last[kind]) ? state.last[kind] : undefined;
    state.sel = { kind, id: id ?? kept };
    if (state.sel.id) state.last[kind] = state.sel.id;
    state.adding = null;
    render();
    if (outside) sideIntoView();
  }
});
// The first of some controls that is still to be filled in: a box with nothing in it, a choice that is not made, or a button that adds a part.
const firstEmpty = (all) => { const el = [...all].find((x) => (x.matches(".seg") ? !x.querySelector('[aria-pressed="true"]') : x.dataset.add ? true : !has(x.value))); return el?.matches(".seg") ? el.firstElementChild : el; };
function goTo(box) { box.focus({ preventScroll: true }); box.scrollIntoView({ block: "center" }); }
// The first box about a piece with nothing in it, or the button that adds its encodings when those are missing.
const emptyOf = (id, enc) => firstEmpty([...app.querySelectorAll(".left textarea, .left [data-add]")].filter((t) => (t.dataset.add ? enc && t.dataset.add === JSON.stringify(["pieces", `#${id}`, "encodings"]) : t.closest("[data-path]") && JSON.parse(t.closest("[data-path]").dataset.path)[1] === `#${id}` && !t.closest("[data-list]"))));
// Another homework is opened: the choice is saved, and the first reading of the story that holds it turns the page.
async function toStage(to) {
  const path = ["story", "stage"];
  state.turn = to;
  await save({ op: "set", path, value: to }, null, { was: known(path) }).then((out) => (out.error ? null : load())).catch(() => {});
  if (state.turn === to) state.turn = null;
  await turning;
}
// The piece chosen in its row opens under the rows. When its name is below the window, the window goes to it.
function toChosen(id) {
  const col = app.querySelector(`.pcol[data-slot="${openIn(model()).row?.ids[1] === id ? "next" : "show"}"]`), box = col ?? app.querySelector(".onepiece"), name = box?.querySelector(".pname, .field");
  const at = name?.getBoundingClientRect().top;
  if (at < 0 || at > innerHeight - 40) (col ?? app.querySelector(".ptabs") ?? box).scrollIntoView({ block: "start" });
}
// On a narrow window the side panel sits under the left side, so what opens in it is scrolled to.
function sideIntoView() { if (matchMedia("(max-width: 900px)").matches) app.querySelector(".inspector")?.scrollIntoView({ block: "start" }); }
addEventListener("click", (e) => { for (const d of document.querySelectorAll("details.info[open], details.menu[open]")) if (!d.contains(e.target)) d.open = false; });
// The help behind an i shows while the mouse rests on the i or on the help. A press on the i keeps it open.
// `under` is the one the mouse is on, and `shown` the one that opened by itself. It waits a moment before it opens, so that a mouse on its way past opens nothing, and before it closes, so that the mouse can cross over to the help.
function restOn(d) {
  if (d === help.under) return;
  help.under = d;
  clearTimeout(help.soon);
  help.soon = setTimeout(() => {
    if (help.shown && help.shown !== help.under) { help.shown.open = false; help.shown = null; }
    if (help.under?.isConnected && !help.under.open) { help.under.open = true; help.shown = help.under; }
  }, 250);
}
addEventListener("pointerover", (e) => { if (e.pointerType === "mouse") restOn(e.target.closest?.("details.info") ?? null); });
document.documentElement.addEventListener("pointerleave", () => restOn(null));
addEventListener("click", (e) => {
  const d = e.target.closest?.("details.info > summary")?.parentElement;
  if (!d) return;
  clearTimeout(help.soon);
  if (d === help.shown && d.open) e.preventDefault();
  help.shown = null;
}, true);
// Help on the page of homework 4 that would end below the window opens beside its i, as much higher as it needs.
new MutationObserver((all) => { for (const { target: d } of all) {
  if (!d.matches(":is(.pair, .pair ~ .ptail) .info[open]")) continue;
  const tip = d.querySelector(".tip"); tip.style.translate = "";
  const t = tip.getBoundingClientRect(), i = d.querySelector("summary").getBoundingClientRect(), up = Math.min(t.bottom - innerHeight + 12, t.top - highOf(".modes") - 8);
  if (up > 0) tip.style.translate = `${Math.round(Math.min(i.right + 8, innerWidth - t.width - 12) - t.left)}px ${-Math.round(up)}px`;
} }).observe(app, { attributes: true, attributeFilter: ["open"], subtree: true });
// The arrow keys go from tab to tab. Enter or Space chooses one.
addEventListener("keydown", (e) => {
  const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key], all = by && !e.metaKey && !e.ctrlKey && !e.altKey && e.target.matches?.('[role="tab"]') ? [...e.target.closest('[role="tablist"]').querySelectorAll('[role="tab"]')] : [];
  if (all.length) { e.preventDefault(); all.at((all.indexOf(e.target) + by) % all.length).focus(); }
});
// Escape closes a panel that is open on the map, and the caret goes back to what opened it.
// Anything else that Escape answers first, such as an info mark or a question, is left to do so.
addEventListener("keydown", (e) => {
  if (e.key !== "Escape" || !state.pop || state.view !== "map" || state.progress || state.pick || state.asking || state.adding || big.open || document.querySelector("details.info[open], details.menu[open]")) return;
  const was = state.pop;
  leave(() => { Object.assign(state, { pop: null, pick: null, bridge: null, hold: null }); render(); popButton(was)?.focus({ preventScroll: true }); });
});
// The Progress pop-up closes when anything outside it is chosen, or on Escape.
addEventListener("click", (e) => { if (state.progress && e.target.isConnected && !e.target.closest(".pop, [data-progress]")) { state.progress = false; render(); } });
addEventListener("keydown", (e) => { if (e.key === "Escape" && state.progress && !document.querySelector("details.info[open]")) { state.progress = false; render(); app.querySelector("[data-progress]")?.focus(); } });
addEventListener("keydown", (e) => { if (e.key === "Escape" && state.adding && e.target.closest?.(".adder")) { Object.assign(state, { adding: null, addError: null }); return render(); } });
addEventListener("keydown", (e) => { if (e.key === "Escape" && state.pick) { state.pick = null; render(); } });
// Escape answers a question asked in the page with "Keep it", and the caret goes back to the button that asked.
addEventListener("keydown", (e) => { if (e.key === "Escape" && state.asking && !document.querySelector("details.info[open]")) { state.focusTo = asker(); state.asking = null; render(); } });

// A reroute is drawn: a piece's card is dragged onto the piece that should come next.
// Dropping it makes the rule, or fills in a suggestion already open on that piece.
let dragged = null;
const tempWire = (e) => { const box = app.querySelector(".lanes"), svg = box?.querySelector("svg.wires"), from = dragged && box?.querySelector(`[data-node="${CSS.escape(`${dragged.lane}/${dragged.piece}`)}"] .pcard`);
  if (!svg || !from) return; const o = box.getBoundingClientRect(), r = from.getBoundingClientRect();
  let t = svg.querySelector(".temp"); if (!t) { t = document.createElementNS("http://www.w3.org/2000/svg", "path"); t.setAttribute("class", "wire temp"); svg.append(t); }
  t.setAttribute("d", `M${r.right - o.left + box.scrollLeft},${(r.top + r.bottom) / 2 - o.top + box.scrollTop} L${e.clientX - o.left + box.scrollLeft},${e.clientY - o.top + box.scrollTop}`); };
app.addEventListener("dragstart", (e) => {
  const card = e.target.closest?.("[data-drag]"), lane = card?.closest(".lane");
  if (!card || !lane) return;
  dragged = { piece: card.dataset.drag, lane: lane.dataset.lane };
  e.dataTransfer.effectAllowed = "link";
  e.dataTransfer.setData("text/plain", dragged.piece);
  app.querySelector(".lanes")?.classList.add("wiring");
});
app.addEventListener("dragover", (e) => {
  if (!dragged) return;
  tempWire(e);
  const card = e.target.closest?.(".lanes [data-drag]");
  for (const el of app.querySelectorAll(".pcard.over")) if (el !== card) el.classList.remove("over");
  if (!card || card.dataset.drag === dragged.piece) return;
  e.preventDefault();
  card.classList.add("over");
});
app.addEventListener("dragend", () => { dragged = null; app.querySelector(".lanes")?.classList.remove("wiring"); for (const el of app.querySelectorAll(".pcard.over")) el.classList.remove("over"); drawWires(); });
app.addEventListener("drop", (e) => {
  const card = e.target.closest?.(".lanes [data-drag]");
  if (!card || !dragged || card.dataset.drag === dragged.piece) return;
  e.preventDefault();
  const m = model(), { piece, lane } = dragged, to = card.dataset.drag, onto = card.closest(".lane")?.dataset.lane ?? "";
  dragged = null;
  app.querySelector(".lanes")?.classList.remove("wiring");
  // A suggestion already open on this piece takes the arrow. Otherwise a new rule is made.
  const had = m.rules.find((r) => r.id === state.pop?.id && state.pop.kind === "rule" && r.at === piece && r.action === "reroute" && !has(r.to));
  let id = had?.id ?? `on-${piece}`;
  if (!had) for (let k = 2; m.rules.some((r) => r.id === id); k++) id = `on-${piece}-${k}`;
  Object.assign(state, { pop: { kind: "rule", id, lane }, pick: null, bridge: null, fresh: !had, reveal: true });
  if (!had) return save({ op: "add", path: ["adaptation", "rules"], value: { id, at: piece, action: "reroute", route: onto, to, ...(onto ? {} : { back: true }), rule: "" } });
  const at = ["adaptation", "rules", `#${id}`];
  save({ op: "set", path: [...at, "route"], value: onto });
  if (!onto) save({ op: "set", path: [...at, "back"], value: true });
  save({ op: "set", path: [...at, "to"], value: to });
});
addEventListener("keydown", (e) => { if (e.key === "Escape") for (const d of document.querySelectorAll("details.info[open], details.menu[open]")) { d.open = false; if (d !== help.shown) d.querySelector("summary").focus(); } });
