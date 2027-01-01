// The studio: a page for authoring a story skeleton.
// It lists a story's pieces, lets the student lay them out as routes with a link between
// each two pieces, and holds the characteristics of its readers, the adaptation rules and the
// fallback policy.
// A box saves into skeleton.yaml when the student leaves it. The file can still be edited
// by hand, and the page redraws when it is saved.
//
//   npm run studio                     in this folder, then open http://localhost:5180
//   npm run studio -- --port 5190      to use another port
//
// A piece is a file of the student's own under stories/<story>/pieces/. The studio shows
// it in a frame and never changes it. Under Test, the agent reads a piece's code and the
// studio serves a changed copy of it, kept in memory.

import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ready, stop } from "./lib/ready.mjs";

await ready();
const { edit, valueAt, sameAs } = await import("./lib/edit.mjs");
const { default: YAML } = await import("yaml");
const { report } = await import("./lib/report.mjs");
const { inspect, stories } = await import("./lib/skeleton.mjs");
const { newStory } = await import("./lib/starter.mjs");
const { arrange, aside, give, leave, move, oneAudience, unplaced } = await import("./lib/openings.mjs");
const { library, reactBundle, reactPage, servedPage, intoHead, scan } = await import("./lib/pieces.mjs");
const { agentStatus, envNotes, plain } = await import("./lib/agent.mjs");
const reading = await import("./lib/read.mjs");
const saved = await import("./lib/saved.mjs");
const { spawn, execFile } = await import("node:child_process");

const home = path.dirname(fileURLToPath(import.meta.url));
// The stories, each in a folder of its own.
const root = path.join(home, "stories");
fs.mkdirSync(root, { recursive: true });
const pages = path.join(home, "studio");
// The course's worked examples. They are not deleted from the page, and the tab chosen on one is not written into its file.
const EXAMPLES = ["housing", "housing-final"];

// The one option is the port. Anything else on the command line is a slip, and is said so.
const PORT_HINT = "To choose a port, write it after --port, as in:  npm run studio -- --port 5190";
function portAsked() {
  // npm keeps --port for itself when the -- before it is left out, and passes the number on alone. The port is still read.
  const args = process.argv.slice(2), npm = process.env.npm_config_port;
  let asked = null;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--port") asked = args[++i] ?? "";
    else if (args[i].startsWith("--port=")) asked = args[i].slice(7);
    else if (npm === "true" && asked === null && /^\d+$/.test(args[i])) asked = args[i];
    else stop(args[i].startsWith("-") ? `The studio does not know the option ${args[i]}.` : `The studio takes nothing but a port on the command line, and was given ${args[i]}. The story is chosen on the page.`, PORT_HINT);
  }
  asked ??= npm === "true" ? "" : npm ?? process.env.PORT ?? null;
  if (asked === null) return 5180;
  if (!/^\d+$/.test(String(asked).trim()) || Number(asked) < 1 || Number(asked) > 65535) stop(asked === "" ? "The option --port needs a number after it." : `${asked} is not a port the studio can use. A port is a number from 1024 to 65535.`, PORT_HINT);
  return Number(asked);
}
const port = portAsked();
const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript" };
// What a piece's page may load from the project: the page itself, its own files and what
// they import, and the data, fonts, pictures, sound and video a piece may keep beside it.
// A file of any other kind is not served.
const source = {
  ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".map": "application/json",
  // data
  ".json": "application/json", ".geojson": "application/geo+json", ".topojson": "application/json", ".ndjson": "application/x-ndjson", ".jsonl": "application/x-ndjson",
  ".csv": "text/csv", ".tsv": "text/tab-separated-values", ".dsv": "text/plain", ".txt": "text/plain", ".md": "text/markdown", ".xml": "application/xml",
  ".yaml": "text/yaml", ".yml": "text/yaml", ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", ".xls": "application/vnd.ms-excel",
  ".parquet": "application/vnd.apache.parquet", ".arrow": "application/vnd.apache.arrow.file", ".feather": "application/vnd.apache.arrow.file",
  ".sqlite": "application/vnd.sqlite3", ".db": "application/vnd.sqlite3", ".zip": "application/zip", ".gz": "application/gzip", ".bin": "application/octet-stream",
  ".wasm": "application/wasm", ".pdf": "application/pdf",
  // pictures
  ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".gif": "image/gif", ".webp": "image/webp", ".avif": "image/avif", ".ico": "image/x-icon", ".bmp": "image/bmp",
  // fonts
  ".woff2": "font/woff2", ".woff": "font/woff", ".ttf": "font/ttf", ".otf": "font/otf",
  // sound and video
  ".mp4": "video/mp4", ".webm": "video/webm", ".mov": "video/quicktime", ".m4v": "video/mp4", ".mp3": "audio/mpeg", ".wav": "audio/wav", ".ogg": "audio/ogg", ".m4a": "audio/mp4", ".vtt": "text/vtt",
};

// The page is told when a file changes. Each story's folder is watched by itself, and a
// node_modules folder, which can hold thousands of files, is left alone.
const listeners = new Set();
const watching = new Map();
let timer = null, unwatched = false;
function changed(file) {
  if (file && String(file).split(/[\\/]/).some((part) => part === "node_modules" || part.startsWith("."))) return;
  clearTimeout(timer);
  timer = setTimeout(() => { for (const res of listeners) res.write("data: changed\n\n"); }, 80);
}
// A folder that cannot be watched does not stop the studio. The page is then reloaded by hand.
const cannotWatch = () => { if (!unwatched) console.error("The studio cannot watch some files for changes on this computer. Reload the page after you change a file outside the studio."); unwatched = true; };
// Returns whether the folders watched have changed.
function watch() {
  let dirs = [], moved = false;
  try { dirs = fs.readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory() && !d.name.startsWith(".") && d.name !== "node_modules").map((d) => d.name); } catch { return false; }
  for (const [name, w] of watching) if (!dirs.includes(name)) { w.close(); watching.delete(name); moved = true; }
  for (const name of dirs) {
    if (watching.has(name)) continue;
    try {
      const w = fs.watch(path.join(root, name), { recursive: true }, (_event, file) => changed(file));
      // A folder that is deleted or renamed ends its watch. It is watched again if it comes back.
      w.on("error", () => { w.close(); watching.delete(name); });
      watching.set(name, w);
      moved = true;
    } catch { cannotWatch(); }
  }
  return moved;
}
watch();
// A story folder that appears is watched from then on, and one that goes is let go. The
// page is told at once, and once more a moment later, for files copied in with the folder.
try { fs.watch(root, () => { if (watch()) { changed(); setTimeout(changed, 400); } }).on("error", cannotWatch); } catch { cannotWatch(); }

// The answer is put into text before anything is sent, so one that cannot be put into text is answered in words.
const json = (res, body, status = 200) => {
  const text = JSON.stringify(body);
  res.writeHead(status, { "content-type": "application/json", "cache-control": "no-store" });
  res.end(text);
};
// What went wrong, for the page. A fault the computer reports about a file is said in the studio's own words, not the computer's.
const wrong = (e, otherwise) => (e?.constructor === Error && !e.code ? e.message : e?.code ? `${otherwise} The computer would not let a file or folder of the story be read or written (${e.code}).` : otherwise);
// The requests the Test tab can make, and no other name.
const READS = new Map([["start", reading.start], ["arrive", reading.arrive], ["change", reading.change], ["next", reading.next], ["ask", reading.ask]]);

// The body of a request from the page. Only JSON is read, which a page on another site
// cannot send here. A save sent as the page closes arrives as plain text, because that is
// all a closing page can send. It is taken only when the request says it comes from the
// studio's own page.
function body(req, { limit = 200_000, closing = false } = {}) {
  return new Promise((resolve, reject) => {
    const type = String(req.headers["content-type"] ?? ""), own = req.headers["sec-fetch-site"] === "same-origin" || sameHost(req.headers.origin, req.headers.host);
    if (!type.startsWith("application/json") && !(closing && type.startsWith("text/plain") && own)) return reject(new Error("Expected JSON."));
    let text = "";
    req.on("data", (chunk) => { text += chunk; if (text.length > limit) reject(new Error("That is too large for the studio to take.")); });
    req.on("end", () => { try { resolve(JSON.parse(text)); } catch { reject(new Error("Expected JSON.")); } });
    req.on("error", reject);
  });
}
const has = (v) => v !== undefined && v !== null && String(v) !== "";
const sameHost = (origin, host) => { try { return !!origin && !!host && new URL(origin).host === host; } catch { return false; } };
// The stories being moved to the Trash. Nothing is read from or written to one meanwhile.
const leaving = new Set();
const folder = (name) => (!leaving.has(name) && stories(root).includes(name) ? path.join(root, name) : null);

// A file a student has added under pieces/ is a piece. It is listed in the skeleton here,
// under the name its file gives it, so that what is written about it has somewhere to go.
// A piece that was planned before its file existed keeps what was written about it, and
// loses its mark once the file is there, so it is an ordinary piece from then on.
function adopt(dir) {
  const file = path.join(dir, "skeleton.yaml");
  try {
    const before = saved.read(file), insp = inspect(dir);
    let text = before;
    // For homeworks 3 and 4, a new file goes to the piece that waits for it, and for homework 4 each opening has its route and the new piece after it.
    if (insp.stage !== "final") {
      const a = arrange(before, scan(dir), insp.stage === "hw4");
      if (a.text !== before) { saved.put(file, a.text); tell(dir, a.gave); }
      return;
    }
    const listed = (insp.skeleton?.pieces ?? []).map((p) => String(p.id)), had = new Set((YAML.parse(text)?.pieces ?? []).map((p) => String(p?.id)));
    const files = scan(dir).pieces, fresh = files.filter((p) => listed.includes(p.id) && !had.has(p.id));
    for (const p of fresh) text = edit(text, { op: "add", path: ["pieces"], value: { id: p.id, name: p.title } });
    const entries = YAML.parse(text)?.pieces, made = (Array.isArray(entries) ? entries : []).filter((p) => p && p.planned !== undefined && files.some((f) => f.id === String(p.id)));
    for (const p of made) try { text = edit(text, { op: "remove", path: ["pieces", `#${p.id}`, "planned"] }); } catch { /* two entries share the id, which the checks report */ }
    if (text !== before) saved.put(file, text);
  } catch { /* a skeleton that cannot be read is reported when the story is opened */ }
}

// A piece that is given its file takes the file's id. A page drawn before that still knows the
// piece by the id it had, so the change is remembered while the studio runs: the page follows
// it, and a box saved under the old id is saved to the same piece.
const became = new Map();
const tell = (dir, gave) => { const of = became.get(dir) ?? {}; for (const g of gave) of[g.from] = g.to; became.set(dir, of); };
function idNow(dir, text, id) {
  const listed = new Set((YAML.parse(text)?.pieces ?? []).map((p) => String(p?.id))), of = became.get(dir) ?? {};
  for (let hops = 0; !listed.has(id) && of[id] && hops < 20; hops++) id = of[id];
  return id;
}

// Shows a file or folder in the computer's own file manager: picked out in the folder that
// holds it, or, when `pick` is false, opened.
function show(at, pick) {
  const [cmd, args] = process.platform === "darwin" ? ["open", pick ? ["-R", at] : [at]] : process.platform === "win32" ? ["explorer", [pick ? `/select,${at}` : at]] : ["xdg-open", [pick ? path.dirname(at) : at]];
  try { spawn(cmd, args, { detached: true, stdio: "ignore" }).on("error", () => {}).unref(); } catch { /* the page shows the path as well */ }
}

// A story is deleted by moving its folder to the computer's Trash, from where it can be put
// back. The studio never deletes a story for good. On a Mac the folder goes into the Trash
// in the home folder under its own name, with " 2", " 3" and so on added when that name is
// taken there. On Windows it goes to the Recycle Bin, and on Linux to the Trash, with gio.
// A move that cannot be made throws, and leaves the folder where it was.
const BIN = process.platform === "win32" ? "Recycle Bin" : "Trash";
const run = (cmd, args, more = {}) => new Promise((done, fail) => execFile(cmd, args, { timeout: 60_000, windowsHide: true, ...more }, (e) => (e ? fail(e) : done())));
// Told not to ask anything, Windows deletes for good a folder its Recycle Bin cannot take, such
// as one on a network drive or a USB stick. So a folder that is not on one of this computer's
// own disks is not moved at all, and PowerShell ends with 3. The move itself is made with
// Windows' questions on, so that nothing is deleted for good unless the student says yes there.
// A question that is not answered, or not seen, ends when the move times out, and the folder
// stays where it was.
const WIN_TRASH = "$d = $env:STUDIO_STORY_FOLDER; $own = $false; try { $r = [System.IO.Path]::GetPathRoot($d); $own = ($r -match '^[A-Za-z]:') -and ((New-Object System.IO.DriveInfo -ArgumentList $r).DriveType -eq 'Fixed') } catch { $own = $false }; if (-not $own) { exit 3 }; "
  + "try { Add-Type -AssemblyName Microsoft.VisualBasic; [Microsoft.VisualBasic.FileIO.FileSystem]::DeleteDirectory($d, 'AllDialogs', 'SendToRecycleBin') } catch { exit 1 }";
async function toTrash(dir) {
  if (process.platform === "darwin") {
    const bin = path.join(os.homedir(), ".Trash"), base = path.basename(dir), taken = (at) => !!fs.lstatSync(at, { throwIfNoEntry: false });
    let to = path.join(bin, base);
    for (let k = 2; taken(to); k++) to = path.join(bin, `${base} ${k}`);
    fs.renameSync(dir, to);
  } else if (process.platform === "win32") {
    // The folder's path reaches PowerShell in a variable of its own, so nothing in it can be read as part of the command.
    await run("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", WIN_TRASH], { env: { ...process.env, STUDIO_STORY_FOLDER: dir } });
  } else await run("gio", ["trash", dir]);
}
// Why a move to the Trash failed, when the reason is one a student can do something about.
// On Windows, 3 is a folder on a drive with no Recycle Bin.
const noBin = (e) => process.platform === "win32" && e?.code === 3;
const whyNot = (e) => (e?.code === "EXDEV" ? `, because the ${BIN} is on another disk` : ["EACCES", "EPERM"].includes(e?.code) ? ", because the computer did not allow it" : noBin(e) ? `, because the drive it is on has no ${BIN}` : "");

// The route that has both pieces, for a link that is pressed on the studio's own page, where a piece is shown without its route.
function routeWith(name, ...pages) {
  const dir = folder(name), insp = dir ? inspect(dir) : {}, at = pages.map((p) => decodeURIComponent(p).split("/").slice(3).join("/"));
  const ids = at.map((p) => Object.keys(insp.urls ?? {}).find((id) => insp.urls[id] === p));
  return String(insp.routes?.find((r) => ids.every((id) => r.pieces.map(String).includes(id)))?.id ?? "");
}

// A piece that Preview opens is its own page, with arrows to the pieces before and after it when it is opened on a route.
// `v` is the piece as it is shown, so that its page can tell when the piece has changed.
function steps(name, dir, route, file) {
  // While the file of the story cannot be read there are no arrows, and the page still waits for it to be mended.
  const insp = inspect(dir), urls = insp.urls ?? {}, here = Object.keys(urls).find((id) => path.join(dir, urls[id]) === file);
  const on = insp.routes?.find((r) => String(r.id) === route)?.pieces.map(String).filter((id) => urls[id]) ?? [], ids = on.includes(here) ? [...new Set(on)] : here ? [here] : [];
  const pieces = ids.map((id) => ({ name: String(insp.skeleton.pieces.find((p) => String(p.id) === id)?.name ?? id), url: `/stories/${[name, ...urls[id].split("/")].map(encodeURIComponent).join("/")}?preview=${encodeURIComponent(route)}` }));
  const about = JSON.stringify({ v: insp.versions?.[here] ?? 0, pieces, at: ids.indexOf(here) }).replace(/</g, "\\u003c");
  return `<style>@view-transition { navigation: auto; }</style><script type="application/json" id="story-steps">${about}</script><script defer src="/steps.js"></script>`;
}

// The studio answers its own page only. A request that names another host, or a change
// sent from another site's page, is refused.
const local = (value) => { try { return ["localhost", "127.0.0.1", "[::1]"].includes(new URL(value.includes("://") ? value : `http://${value}`).hostname); } catch { return false; } };

// One request. Nothing a request holds can stop the studio: whatever goes wrong is answered in words.
async function answer(req, res) {
  try {
    const url = new URL(String(req.url).replace(/^\/+/, "/"), "http://localhost");
    if (!local(String(req.headers.host ?? "")) || (req.headers.origin && !local(req.headers.origin))) { res.writeHead(403); return res.end("The studio only answers its own page."); }
    if (url.pathname === "/api/stories") return json(res, stories(root));

    if (url.pathname === "/api/story") {
      const name = url.searchParams.get("name") ?? "", dir = folder(name);
      if (!dir) return json(res, { fatal: `There is no story folder named ${name}.` }, 404);
      adopt(dir);
      // `trash` is what this computer calls the place a deleted story goes.
      return json(res, { name, file: `stories/${name}/skeleton.yaml`, trash: BIN, ...inspect(dir), became: became.get(dir) ?? {} });
    }

    // The grading sheet: the whole skeleton laid out against the rubric, to read and not to edit.
    if (url.pathname === "/report") {
      const name = url.searchParams.get("story") ?? "", dir = folder(name), insp = dir && inspect(dir);
      res.writeHead(insp && !insp.fatal ? 200 : 404, { "content-type": "text/html", "cache-control": "no-store" });
      return res.end(insp && !insp.fatal ? report(insp, name, `/stories/${encodeURIComponent(name)}/`) : "There is no readable story by that name.");
    }

    // Saves one box into skeleton.yaml. `was` is what the box held when the student started
    // typing in it. When the file holds something else by now, it was changed elsewhere, and
    // nothing is written: the page is told what the file holds, and the student chooses.
    if (url.pathname === "/api/save" && req.method === "POST") {
      const sent = await body(req, { closing: true }), { name, change } = sent, dir = folder(name);
      if (!dir) return json(res, { error: `There is no story folder named ${name}.` }, 404);
      const file = path.join(dir, "skeleton.yaml");
      adopt(dir);
      try {
        const before = saved.read(file);
        if (change?.path?.[0] === "pieces" && String(change.path[1]).startsWith("#")) change.path[1] = `#${idNow(dir, before, String(change.path[1]).slice(1))}`;
        // For homeworks 3 and 4: the student says which piece a file is for, moves a file to another piece, or takes it
        // off its route, which is a move to nothing. What follows from it is one change with it.
        if (["give", "move"].includes(change?.op)) {
          const disk = scan(dir), hw4 = inspect(dir).stage === "hw4", id = String(change.path?.[1]).slice(1), f = disk.pieces.find((p) => p.id === String(change.value));
          if (change.op === "give" && !f) return json(res, { error: "That file is no longer in the pieces folder." }, 409);
          const a = arrange(change.op === "give" ? give(before, id, f, hw4) : has(change.value) ? move(before, id, idNow(dir, before, String(change.value)), disk) : aside(before, id, disk), disk, hw4);
          saved.put(file, a.text);
          tell(dir, [...(change.op === "give" ? [{ from: id, to: f.id }] : !has(change.value) || f ? [] : [{ from: String(change.value), to: id }]), ...a.gave]);
          return json(res, { ok: true });
        }
        // A piece planned on a page that has not yet heard of a file saved under that name would
        // be listed twice. It is not added, and the page reads the story again and shows the piece that is there.
        if (change?.op === "add" && JSON.stringify(change.path) === '["pieces"]') {
          const listed = YAML.parse(before)?.pieces, id = String(change.value?.id);
          if (Array.isArray(listed) && listed.some((p) => p && String(p.id) === id)) return json(res, { error: `There is already a piece ${id} in this story, so it was not added again.` }, 409);
        }
        // The tab of an example. An open page may still know the one from before the studio was started again, so it is not compared.
        const tab = EXAMPLES.includes(name) && JSON.stringify(change?.path) === '["story","stage"]';
        if ("was" in sent && change?.op !== "add" && !tab) {
          const now = valueAt(before, change?.path);
          if (now.found && !sameAs(now.value, sent.was)) return json(res, { error: "This was changed somewhere else after you started on it, so your change was not saved.", changed: true, now: now.value ?? null }, 409);
        }
        // A story put on another homework leaves behind what the studio started for the last one and nobody used, and
        // is given what this one starts with.
        const from = JSON.stringify(change?.path) === '["story","stage"]' ? inspect(dir).stage : null;
        let after = edit(before, change);
        if (from && from !== change.value) try {
          const hw4 = change.value === "hw4", left = from === "final" ? oneAudience(after) : leave(after, change.value);
          const a = change.value === "final" ? { text: left, gave: [] } : arrange(hw4 ? unplaced(left, scan(dir)) : left, scan(dir), hw4);
          after = a.text;
          tell(dir, a.gave);
        } catch { /* a file that cannot be arranged keeps its parts, and its faults are reported on the page */ }
        if (after !== before && tab) { saved.hold(file, after); changed(); }
        else if (after !== before) {
          // What is typed on an example goes into its file without the tab, which stays held over it.
          const own = EXAMPLES.includes(name) ? fs.readFileSync(file, "utf8") : before;
          let text = after;
          if (own !== before) try { text = edit(own, change); } catch { /* only the held text has that part, so all of it is written */ }
          saved.put(file, text);
          if (text !== after) saved.hold(file, after);
        }
        return json(res, { ok: true });
      } catch (e) {
        return json(res, { error: wrong(e, "The studio could not save that change.") }, 409);
      }
    }

    // The Test tab: a story read as a reader would, with the agent acting on its rules.
    // A request that fails at the model is answered in plain words, for the page to show.
    if (url.pathname === "/api/read/status") return json(res, agentStatus());
    if (url.pathname.startsWith("/api/read/") && req.method === "POST") {
      const act = READS.get(url.pathname.slice(10));
      const { name, ...what } = await body(req), dir = folder(name);
      if (!act || !dir) return json(res, { error: act ? `There is no story folder named ${name}.` : "The studio does not know that request." }, 404);
      try { return json(res, await act(dir, what)); } catch (e) { return json(res, { error: plain(e) }); }
    }

    // Starts a new story folder with an empty skeleton.
    if (url.pathname === "/api/new" && req.method === "POST") {
      const { title } = await body(req);
      try { const name = newStory(root, title); watch(); changed(); return json(res, { name }); } catch (e) { return json(res, { error: e.message }, 409); }
    }

    // Moves a story's folder to the computer's Trash. The page sends the name typed to
    // confirm it, which must be the story's own. The course's worked examples, housing and
    // housing-final, are not deleted from here. When the move cannot be made, the story stays as
    // it is, and its folder is shown in the file manager, to be moved by hand.
    if (url.pathname === "/api/delete" && req.method === "POST") {
      const { name, typed } = await body(req), dir = typeof name === "string" ? folder(name) : null;
      if (!dir) return json(res, { error: `There is no story folder named ${name}.` }, 404);
      if (EXAMPLES.includes(name)) return json(res, { error: `The story ${name} is one of the course's worked examples, so the studio does not delete it.` }, 409);
      if (String(typed ?? "").trim() !== name) return json(res, { error: `What was typed is not the story's name, ${name}, so nothing was deleted.` }, 409);
      leaving.add(name);
      // The folder is let go of first, because some computers do not move a folder that is being watched.
      watching.get(name)?.close();
      watching.delete(name);
      let failed = null;
      try { await toTrash(dir); } catch (e) { failed = e; }
      leaving.delete(name);
      // Whatever the move reported, the answer goes by whether the folder is still there.
      const gone = !fs.existsSync(dir);
      watch();
      changed();
      if (gone) return json(res, { ok: true, name, trash: BIN });
      show(dir, true);
      // A folder on a drive with no Recycle Bin cannot go there by hand either, so the student is told what deleting it would do.
      return json(res, { error: `The studio could not move stories/${name}/ to the ${BIN}${whyNot(failed)}. The story is still there. ${noBin(failed) ? "Deleting that folder by hand would delete it for good." : `Move that folder to the ${BIN} by hand.`} It is shown in a window now.`, path: `stories/${name}/` }, 409);
    }

    // Tells the page when a file changes, so that it reads the story again.
    if (url.pathname === "/api/events") {
      res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-store", connection: "keep-alive" });
      res.write("retry: 1000\n\n");
      listeners.add(res);
      req.on("close", () => listeners.delete(res));
      return;
    }

    // Shows the pieces folder in the computer's own file manager.
    if (url.pathname === "/api/reveal" && req.method === "POST") {
      const { name, id } = await body(req), dir = folder(name);
      if (!dir) return json(res, { error: `There is no story folder named ${name}.` }, 404);
      const piece = scan(dir).pieces.find((p) => p.id === String(id)), at = piece ? path.join(dir, piece.file) : path.join(dir, "pieces");
      try { if (!piece) fs.mkdirSync(at, { recursive: true }); } catch { return json(res, { error: `The studio could not open the pieces folder. There is a file named pieces in stories/${name}, where the folder has to be. Rename or remove that file.` }, 409); }
      show(at, !!piece);
      return json(res, { ok: true, path: at });
    }

    // The libraries a piece can import by name, each built once.
    if (url.pathname.startsWith("/npm/") && url.pathname.endsWith(".js")) {
      const name = decodeURIComponent(url.pathname.slice(5, -3));
      const code = await library(name).catch((e) => { console.error(`The studio could not build the library ${name} for your pieces: ${String(e?.message ?? e).split("\n")[0]}\nRun npm install in the story-studio folder again.`); return null; });
      if (code === null) { res.writeHead(404); return res.end("Not found"); }
      res.writeHead(200, { "content-type": "text/javascript", "cache-control": "max-age=3600" });
      return res.end(code);
    }

    // A piece's page, and the files it loads. Nothing hidden and no packages.
    if (url.pathname.startsWith("/stories/")) {
      const parts = decodeURIComponent(url.pathname.slice(9)).split("/");
      // A file's kind is read from its ending, in small or capital letters.
      const file = path.join(root, ...parts), kind = path.extname(file).toLowerCase(), type = source[kind];
      const open = parts.every((p) => p && !p.startsWith(".") && !p.includes("\\") && p.toLowerCase() !== "node_modules");
      // From one piece to another by a link or a button of the piece's own: that one opens in Preview, on the same route.
      const from = URL.canParse(req.headers.referer ?? "") ? new URL(req.headers.referer) : null, react = [".jsx", ".tsx"].includes(kind);
      if (open && from?.pathname.startsWith(`/stories/${url.pathname.split("/")[2]}/`) && !url.searchParams.has("preview") && req.headers["sec-fetch-dest"] === "document" && (react || kind === ".html")) {
        url.searchParams.set("preview", from.searchParams.get("preview") ?? routeWith(parts[0], from.pathname, `${url.pathname}${react ? ".piece.html" : ""}`));
        res.writeHead(302, { location: `${url.pathname}${react ? ".piece.html" : ""}${url.search}` });
        return res.end();
      }
      const route = url.searchParams.get("preview"), withSteps = (html) => (route !== null && parts[0] && folder(parts[0]) ? intoHead(html, steps(parts[0], path.join(root, parts[0]), route, file)) : html);
      const send = (as, text) => { res.writeHead(200, { "content-type": as, "cache-control": "no-store" }); return res.end(text); };
      // A React piece has no page of its own. The studio makes one, and builds the component for it.
      const made = /^(.+\.(?:jsx|tsx))\.piece\.(html|js|css)$/i.exec(path.basename(file)), component = made && path.join(path.dirname(file), made[1]);
      // A piece the agent changed is served from its copy, at the piece's own address, so what it loads by a relative path is still found.
      const adapted = url.searchParams.get("adapted");
      if (open && made && fs.existsSync(component)) {
        const copy = reading.copyOf(adapted, component), part = made[2].toLowerCase();
        if (part === "html") return send("text/html", withSteps(reactPage(made[1], url.searchParams.get("v") ?? Date.now(), copy ? adapted : "")));
        const out = await reactBundle(component, copy);
        return send(part === "css" ? "text/css" : "text/javascript", part === "css" ? out.css : out.js);
      }
      if (!open || !type || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); return res.end("Not found"); }
      // A page can import the studio's libraries by name.
      if (kind === ".html") return send(type, withSteps(servedPage(reading.copyOf(adapted, file)?.text ?? fs.readFileSync(file, "utf8"))));
      return send(type, fs.readFileSync(file));
    }

    const name = url.pathname === "/" ? "index.html" : path.basename(url.pathname);
    const file = path.join(pages, name);
    if (!types[path.extname(name)] || !fs.existsSync(file)) { res.writeHead(404); return res.end("Not found"); }
    res.writeHead(200, { "content-type": types[path.extname(name)], "cache-control": "no-store" });
    res.end(fs.readFileSync(file));
  } catch (e) {
    if (res.headersSent) return res.end();
    json(res, { error: wrong(e, "The studio could not answer that request.") }, 400);
  }
}

// Only this computer can reach the studio, because it writes files. It answers at both of
// the addresses a browser may take localhost to mean, 127.0.0.1 and ::1.
function listen(host) {
  return new Promise((resolve) => {
    const server = http.createServer(answer);
    server.once("error", (e) => resolve(e.code ?? "failed"));
    server.listen(port, host, () => { server.on("error", () => {}); resolve(null); });
  });
}
const failed = [await listen("127.0.0.1"), await listen("::1")];
const other = port >= 1024 && port < 65000 ? port + 10 : 5190, again = `To use another port:  npm run studio -- --port ${other}`;
if (failed.includes("EADDRINUSE")) stop(`Port ${port} is already in use, most likely by a studio that is still running in another terminal.`, `Stop that one with Ctrl-C, or start this one on another port:  npm run studio -- --port ${other}`);
if (failed.includes("EACCES")) stop(`This computer does not let the studio use port ${port}.`, again);
// A computer with only one of the two addresses still serves the page at http://localhost.
if (failed.every(Boolean)) stop(`The studio could not start on port ${port}.`, again);
console.log(`Studio at http://localhost:${port}`);
// A settings file the studio cannot use is said at once, because it otherwise looks like a key that was never added.
for (const n of envNotes()) console.error(`\n${n}`);

// A request to the model that fails after its answer was given up on must not stop the studio, and neither must a fault in answering one request.
process.on("unhandledRejection", (e) => console.error(`A request did not finish: ${String(e?.message ?? e).split("\n")[0]}`));
process.on("uncaughtException", (e) => console.error(`The studio met a fault and carried on: ${String(e?.message ?? e).split("\n")[0]}`));
