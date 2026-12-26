// Changes one value in a skeleton.yaml and leaves the rest of the file as it was written:
// its comments, its blank lines and its layout. Used by the studio when a student types
// into one of its boxes.
//
// An edit is { op, path, value }:
//   set     put `value` at `path` (the key is added when it is not there yet)
//   add     append `value` to the list at `path`
//   remove  take out the list item, or the key of a map, at `path`
// A `set` may give its value as YAML text under `yaml` instead, which is how figures arrive.
// A path is a list of keys and list positions. A step written "#some-id" means the item
// of the list whose `id` is some-id, so an edit still lands on the right item when the
// file has changed since the page drew it.
//
// Each edit is first tried as a splice of the text. The result is parsed and compared with
// what the edit should have produced. If they differ, the file is written out whole by the
// YAML library instead, which keeps the comments but may re-wrap lines.
//
// Only what changed is written again. A list of lines saved whole keeps the text of every
// line that is the same as before, and an item of a list saved whole has only its changed
// keys written. An item that is removed goes with its own lines and the comment lines
// directly above it, and leaves the comments above the item after it where they are.

import YAML, { isMap, isSeq, isScalar, Scalar } from "yaml";

const WIDTH = 88;
// Short lists and small maps that read best on one line.
const FLOW = new Set(["at", "when", "for", "may", "pieces", "between", "of"]);
const FLOW_ITEMS = new Set(["figures", "off_skeleton", "fields"]);

const clean = (s) => s.replace(/\s+/g, " ").trim();
// A list item is written on one line only when it holds nothing nested.
const shallow = (v) => !v || typeof v !== "object" || Object.values(v).every((x) => !x || typeof x !== "object");

// Builds the YAML node for a value, choosing how it is laid out from the key it sits under.
function toNode(doc, value, key, room = WIDTH, flow = false) {
  if (typeof value === "string") {
    const s = new Scalar(clean(value));
    // Words an older YAML reader would take for true or false are quoted.
    if (/^(y|yes|n|no|on|off)$/i.test(s.value)) s.type = Scalar.QUOTE_DOUBLE;
    if (!flow && s.value.length + String(key ?? "").length + 2 > room) { s.type = Scalar.BLOCK_FOLDED; s.value += "\n"; }
    return s;
  }
  if (Array.isArray(value)) {
    const seq = new YAML.YAMLSeq();
    seq.flow = flow || (FLOW.has(key) && value.every((v) => !v || typeof v !== "object")) || !value.length;
    for (const v of value) seq.add(toNode(doc, v, null, room - 2, seq.flow || (FLOW_ITEMS.has(key) && shallow(v))));
    return seq;
  }
  if (value && typeof value === "object") {
    const map = new YAML.YAMLMap();
    map.flow = flow || FLOW.has(key) || !Object.keys(value).length;
    for (const [k, v] of Object.entries(value)) map.add(doc.createPair(k, toNode(doc, v, k, room - 2, map.flow || FLOW_ITEMS.has(key))));
    return map;
  }
  return doc.createNode(value);
}

// "key: value" as text, for a key that starts at column `col`. Lines after the first are indented to match.
function pairText(key, value, col, flow = false) {
  const d = new YAML.Document({});
  d.set(key, toNode(d, value, key, WIDTH - col, flow));
  // Figures and fields stay one to a line however long they are, which is how they are easiest to compare.
  const lines = d.toString({ lineWidth: flow || FLOW_ITEMS.has(key) ? 0 : Math.max(40, WIDTH - col), flowCollectionPadding: false }).replace(/\n+$/, "").split("\n");
  return lines.map((l, i) => (i && l ? " ".repeat(col) + l : l)).join("\n");
}
function itemText(value, col, key) {
  const d = new YAML.Document({});
  d.contents = toNode(d, value, null, WIDTH - col - 2, FLOW_ITEMS.has(key) && shallow(value));
  const lines = d.toString({ lineWidth: Math.max(40, WIDTH - col - 2), flowCollectionPadding: false }).replace(/\n+$/, "").split("\n");
  return lines.map((l, i) => (i ? (l ? " ".repeat(col + 2) + l : l) : " ".repeat(col) + "- " + l)).join("\n");
}

const lineStart = (src, at) => src.lastIndexOf("\n", at - 1) + 1;
// Where the line that holds `at` stops, before its line break.
const lineStop = (src, at) => { const stop = src.indexOf("\n", at); return stop < 0 ? src.length : stop; };
const column = (src, at) => at - lineStart(src, at);
// The end of a node's own text, without the blank lines and newline after it.
const trimEnd = (src, at) => { while (at > 0 && /\s/.test(src[at - 1])) at--; return at; };

// Turns "#id" steps into positions, against the plain data.
function resolve(data, path) {
  const out = [];
  let here = data;
  for (const step of path) {
    let k = step;
    if (typeof step === "string" && step.startsWith("#")) {
      k = Array.isArray(here) ? here.findIndex((x) => x && String(x.id) === step.slice(1)) : -1;
      if (k < 0) throw new Error(`There is no item with the id ${step.slice(1)} any more.`);
    }
    out.push(k);
    here = here?.[k];
  }
  return out;
}

function expected(data, { op, value }, path) {
  const out = structuredClone(data);
  const parent = path.slice(0, -1).reduce((o, k) => o[k], out), last = path.at(-1);
  if (op === "set") parent[last] = normal(value);
  else if (op === "add") (parent[last] ??= []).push(normal(value));
  else if (op === "remove") { if (Array.isArray(parent)) parent.splice(last, 1); else delete parent[last]; }
  return out;
}
// What a value reads back as: strings on one line, everything else unchanged.
function normal(v) {
  if (typeof v === "string") return clean(v);
  if (Array.isArray(v)) return v.map(normal);
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, normal(x)]));
  return v;
}
const same = (a, b) => JSON.stringify(normal(a)) === JSON.stringify(normal(b));

// One figure or one field, saved by itself, is written on one line like its neighbors.
const inline = (path, value) => FLOW_ITEMS.has(path.at(-2)) && !!value && typeof value === "object";

function splice(src, doc, { op, value }, path) {
  const parent = doc.getIn(path.slice(0, -1), true), last = path.at(-1);
  if (op === "set" && isSeq(parent) && !parent.flow && parent.items[last]) {
    const item = parent.items[last], col = column(src, item.range[0]) - 2;
    return src.slice(0, item.range[0]) + itemText(value, col, path.at(-2)).slice(col + 2) + src.slice(trimEnd(src, item.range[1]));
  }
  if (op === "set") {
    if (!isMap(parent) || parent.flow) return null;
    const pair = parent.items.find((p) => isScalar(p.key) && p.key.value === last);
    if (pair) {
      const kept = sameLines(src, pair.value, value, last);
      if (kept !== null) return kept;
      const start = pair.key.range[0], end = pair.value ? trimEnd(src, pair.value.range[1]) : pair.key.range[1] + 1;
      return src.slice(0, start) + pairText(last, value, column(src, start), inline(path, value)) + src.slice(end);
    }
    const tail = parent.items.at(-1);
    if (!tail?.value) return null;
    const col = column(src, parent.items[0].key.range[0]), end = trimEnd(src, tail.value.range[1]);
    return src.slice(0, end) + "\n" + " ".repeat(col) + pairText(last, value, col, inline(path, value)) + src.slice(end);
  }
  if (op === "add") {
    const seq = doc.getIn(path, true);
    if (!isSeq(seq) || seq.flow || !seq.items.length) return null;
    const starts = seq.items.map((n) => n.range[0]);
    const col = column(src, starts[0]) - 2, end = trimEnd(src, seq.items.at(-1).range[1]);
    // Keep the blank line between items when the list has one.
    const gap = seq.items.length > 1 && /\n[ \t]*\n/.test(src.slice(trimEnd(src, seq.items.at(-2).range[1]), starts.at(-1))) ? "\n\n" : "\n";
    return src.slice(0, end) + gap + itemText(value, col, path.at(-1)) + src.slice(end);
  }
  if (op === "remove" && isMap(parent)) {
    // One key of a block map goes with its whole line, or lines.
    const pair = parent.flow || parent.items.length < 2 ? null : parent.items.find((p) => isScalar(p.key) && p.key.value === last);
    if (!pair) return null;
    const stop = src.indexOf("\n", pair.value ? trimEnd(src, pair.value.range[1]) : pair.key.range[1]);
    return src.slice(0, lineStart(src, pair.key.range[0])) + (stop < 0 ? "" : src.slice(stop + 1));
  }
  if (op === "remove") {
    if (!isSeq(parent) || parent.flow || parent.items.length < 2) return null;
    // An item's own lines start at its dash, or at the comment lines directly above it. The
    // comments above the first item are left, because they may be about the whole list.
    let start = lineStart(src, parent.items[last].range[0]);
    for (let above = lineStart(src, start - 1); last > 0 && start > 0 && /^[ \t]*#/.test(src.slice(above, start - 1)); above = lineStart(src, start - 1)) start = above;
    // They stop after its last line. Whatever follows, the comments above the next item among it, stays.
    let end = Math.min(src.length, lineStop(src, trimEnd(src, parent.items[last].range[1])) + 1);
    const blank = (from) => { const stop = lineStop(src, from); return stop < src.length && !src.slice(from, stop).trim() ? stop + 1 : -1; };
    // One run of blank lines goes with the item: the one after it, or for the last item the one before it.
    if (last < parent.items.length - 1) for (let next = blank(end); next > 0; next = blank(end)) end = next;
    else while (start > 0 && !src.slice(lineStart(src, start - 1), start - 1).trim()) start = lineStart(src, start - 1);
    return src.slice(0, start) + src.slice(end);
  }
  return null;
}

// A list of lines, saved whole, with every line that is the same as before left as it is
// written, comment lines above it included. Only a line that is new or changed is written
// out. Returns null when the value is not such a list, and the list is then written whole.
function sameLines(src, seq, value, key) {
  if (!isSeq(seq) || seq.flow || !seq.items.length || !Array.isArray(value) || !value.length) return null;
  if (!seq.items.every((n) => isScalar(n) && typeof n.value === "string") || !value.every((v) => typeof v === "string")) return null;
  const items = seq.items, col = column(src, items[0].range[0]) - 2;
  const start = (i) => lineStart(src, items[i].range[0]), stop = (i) => lineStop(src, trimEnd(src, items[i].range[1]));
  const used = new Set();
  const lines = value.map((v) => {
    const k = items.findIndex((n, i) => !used.has(i) && clean(n.value) === clean(v));
    if (k < 0) return itemText(v, col, key);
    used.add(k);
    // What stands between the line before and this one, which is its comments, goes with it.
    return src.slice(k ? stop(k - 1) + 1 : start(0), stop(k));
  });
  return src.slice(0, start(0)) + lines.join("\n") + src.slice(stop(items.length - 1));
}

function whole(doc, { op, value }, path) {
  const key = path.at(-1);
  if (op === "set") doc.setIn(path, toNode(doc, value, key, WIDTH, inline(path, value)));
  else if (op === "add") {
    if (!isSeq(doc.getIn(path, true))) doc.setIn(path, new YAML.YAMLSeq());
    doc.addIn(path, toNode(doc, value, null, WIDTH, FLOW_ITEMS.has(key) && shallow(value)));
  } else if (op === "remove") doc.deleteIn(path);
  return doc.toString({ lineWidth: WIDTH, flowCollectionPadding: false });
}

// Returns the new text of the file. Throws with a message a student can read when the edit cannot be made.
export function edit(src, change) {
  // A file with Windows line endings keeps them.
  const crlf = src.includes("\r\n");
  try {
    const out = editText(crlf ? src.replace(/\r\n/g, "\n") : src, change ?? {});
    return crlf ? out.replace(/\n/g, "\r\n") : out;
  } catch (e) {
    if (e.constructor === Error) throw e;
    // Anything else is the file holding something other than the studio expects there, such as text where a list belongs.
    throw new Error("skeleton.yaml is not laid out as the studio expects at that part, so the change was not saved. Open the file and look at that part.");
  }
}

function editText(src, change) {
  const doc = YAML.parseDocument(src);
  if (doc.errors.length) throw new Error("skeleton.yaml is not valid YAML just now, so the change was not saved. Fix the file first.");
  const data = doc.toJS();
  if (typeof change.yaml === "string") {
    let value;
    try { value = YAML.parse(change.yaml) ?? {}; } catch (e) { throw new Error(`That is not valid YAML: ${e.message.split("\n")[0]}`); }
    if (typeof value !== "object" || Array.isArray(value)) throw new Error("Write one line per figure, as name: {stat: ..., of: ...}.");
    change = { op: "set", path: change.path, value };
  }
  if (!["set", "add", "remove"].includes(change.op) || !Array.isArray(change.path) || !change.path.length) throw new Error("That change is not one the studio knows how to make.");
  // A step is a key or a place in a list, and never a name every object carries.
  if (change.path.some((k) => !(typeof k === "string" || Number.isInteger(k)) || ["__proto__", "constructor", "prototype"].includes(k))) throw new Error("That change is not one the studio knows how to make.");
  if (change.path.length < 2 && change.op !== "add") throw new Error("A whole section cannot be replaced or removed from the studio.");
  let path = resolve(data, change.path);
  const at = (p) => p.reduce((o, k) => o?.[k], data);
  // A place in a list that is no longer there is refused, not padded out.
  path.forEach((k, j) => { const list = at(path.slice(0, j)); if (typeof k === "number" && Array.isArray(list) && (k < 0 || k >= list.length)) throw new Error("The part this box belongs to is no longer in the file."); });
  // A list that is not there yet is started, and so are the maps on the way to a new key.
  const target = at(path);
  if (change.op === "add" && (target == null || (Array.isArray(target) && !target.length))) change = { op: "set", value: [change.value] };
  // Taking out the last item leaves an empty list.
  if (change.op === "remove" && Array.isArray(at(path.slice(0, -1))) && at(path.slice(0, -1)).length === 1 && path.at(-1) === 0) { change = { op: "set", value: [] }; path = path.slice(0, -1); }
  // So does taking out the last key of a map.
  if (change.op === "remove" && typeof path.at(-1) === "string" && Object.keys(at(path.slice(0, -1)) ?? {}).length === 1 && at(path) !== undefined) { change = { op: "set", value: {} }; path = path.slice(0, -1); }
  if (change.op === "set") {
    let i = path.length - 1;
    while (i > 0 && at(path.slice(0, i)) == null) i--;
    if (path.slice(i + 1).some((k) => typeof k !== "string")) throw new Error("The part this box belongs to is no longer in the file.");
    change = { op: "set", value: path.slice(i + 1).reduceRight((v, k) => ({ [k]: v }), change.value) };
    path = path.slice(0, i + 1);
  }
  if (path.length > 1 && at(path.slice(0, -1)) == null) throw new Error("The part this box belongs to is no longer in the file.");
  if (change.op === "remove" && at(path) === undefined) throw new Error("That was already removed.");
  // A list or map written on one line is rewritten whole, on its line, with the change made.
  // The same goes for an empty one, which is written as [] or {}.
  if (change.op === "add" && isSeq(doc.getIn(path, true)) && doc.getIn(path, true).flow) change = { op: "set", value: [...at(path), change.value] };
  for (let parent = doc.getIn(path.slice(0, -1), true); path.length > 1 && (isMap(parent) || isSeq(parent)) && parent.flow; parent = doc.getIn(path.slice(0, -1), true)) {
    const whole = structuredClone(at(path.slice(0, -1))), last = path.at(-1);
    if (change.op === "set") whole[last] = change.value;
    else if (change.op === "add") (whole[last] ??= []).push(change.value);
    else if (Array.isArray(whole)) whole.splice(last, 1);
    else delete whole[last];
    change = { op: "set", value: whole };
    path = path.slice(0, -1);
  }
  // One item of a list, saved whole, is written key by key: a key that holds what it held
  // keeps its lines as they are, so saving a result does not wrap the ask beside it again.
  const old = at(path), plainMap = (v) => !!v && typeof v === "object" && !Array.isArray(v) && Object.keys(v).length > 0;
  if (change.op === "set" && typeof path.at(-1) === "number" && plainMap(old) && plainMap(change.value)) {
    try {
      let text = src;
      for (const [k, v] of Object.entries(change.value)) if (!same(old[k], v) || !(k in old)) text = editText(text, { op: "set", path: [...path, k], value: v });
      for (const k of Object.keys(old)) if (!(k in change.value)) text = editText(text, { op: "remove", path: [...path, k] });
      if (same(YAML.parse(text), expected(data, change, path))) return text;
    } catch { /* the item is then written whole, below */ }
  }
  const want = expected(data, change, path);
  let out = null;
  try { out = splice(src, doc, change, path); } catch { out = null; }
  if (out !== null) {
    const again = YAML.parseDocument(out);
    if (!again.errors.length && same(again.toJS(), want)) return out;
  }
  out = whole(doc, change, path);
  if (!same(YAML.parse(out), want)) throw new Error("The change could not be written without altering other parts of the file, so nothing was saved.");
  return out;
}

// ---------------------------------------------------------------- was it changed elsewhere

// The value a path leads to in the file as it is now. The studio compares it with what a
// box held when the student started typing, so a save never lands on text that was changed
// elsewhere in the meantime. `found` is false when the part the path names is gone, which
// the edit itself then reports.
export function valueAt(src, path) {
  try {
    const data = YAML.parse(src);
    if (!Array.isArray(path) || !path.length) return { found: false };
    // Text is given as a box shows it, on one line.
    return { found: true, value: normal(resolve(data, path).reduce((o, k) => o?.[k], data)) };
  } catch {
    return { found: false };
  }
}

// Whether two values would read the same in a box. Line breaks and spacing do not count,
// an empty box is the same as a key that is not there, and a list of lines is the same
// as those lines typed in one box.
const plainValue = (v) => {
  if (v === undefined || v === null || v === false) return "";
  if (v === true) return "yes";
  if (typeof v !== "object") return clean(String(v));
  if (Array.isArray(v)) return v.map(plainValue);
  const kept = Object.entries(v).map(([k, x]) => [k, plainValue(x)]).filter(([, x]) => !["\"\"", "[]", "{}"].includes(JSON.stringify(x)));
  return Object.fromEntries(kept.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
};
const lines = (v) => (Array.isArray(v) && v.every((x) => typeof x === "string") ? v.join(" ").trim() : v);
export function sameAs(a, b) {
  let x = plainValue(a), y = plainValue(b);
  if (typeof x === "string" && typeof y !== "string") y = lines(y);
  if (typeof y === "string" && typeof x !== "string") x = lines(x);
  const text = (v) => (typeof v === "string" ? v : ["[]", "{}"].includes(JSON.stringify(v)) ? "" : JSON.stringify(v));
  return text(x) === text(y);
}
