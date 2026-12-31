// The pieces of a story, on disk. A piece is one file directly under pieces/:
//
//   a plain page   <name>.html, written in HTML, CSS and JavaScript
//   React          <name>.jsx or <name>.tsx, whose default export is the component
//
// A student makes a piece by adding such a file. Nothing else is needed: the studio
// finds the file and lists it. A piece that has many files of its own can be a folder
// instead, pieces/<name>/, holding index.html, or Piece.jsx or Piece.tsx.
//
// A React piece can be built from other components. A component file that a piece imports
// is a part of that piece, wherever it is kept, and is not listed as a piece itself.
//
// The studio shows either form as a page. A plain page is served as it is. A React piece
// is built when it is asked for, and a page is made around it. Nothing is written into
// the student's files. Both forms can import d3, vega, vega-lite, vega-embed and react
// by name, because the studio serves those libraries itself.

import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);

// The libraries a piece can import by name.
export const SHARED = ["d3", "vega", "vega-lite", "vega-embed", "react", "react-dom", "react-dom/client", "react/jsx-runtime", "react/jsx-dev-runtime"];
const PAGE = [".html"], REACT = [".jsx", ".tsx"];
const IN_FOLDER = ["index.html", "Piece.tsx", "Piece.jsx"];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const ext = (n) => path.extname(n).toLowerCase();
// What a name must have for an id to be made from it. Said wherever a name is refused for lacking it.
export const NAME_NEEDS = "its name has no letter from a to z and no digit, and the studio makes the name it uses in skeleton.yaml from those";
// The id a file name gives its piece: small letters, digits and dashes.
export const idOf = (name) => name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
const titled = (name) => { const camel = /[a-z0-9][A-Z]/.test(name), t = name.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/[-_]+/g, " ").trim(), said = camel ? t.toLowerCase() : t; return said.charAt(0).toUpperCase() + said.slice(1); };
const mtime = (p) => { try { return Math.round(fs.statSync(p).mtimeMs); } catch { return 0; } };

// ---------------------------------------------------------------- what the pieces folder holds

// The files of the story that one file imports, read from its import lines. A piece is
// told from its parts by this, so it is read again only when the file changes.
const CODE = [".jsx", ".tsx", ".js", ".ts", ".mjs"];
const isFile = (p) => { try { return fs.statSync(p).isFile(); } catch { return false; } };
const imports = new Map();
// The name a file has on disk, when it was asked for in other capitals. Such an import
// works on a Mac and on Windows, and fails on Linux.
function asNamed(found) {
  const dir = path.dirname(found), base = path.basename(found);
  let names = [];
  try { names = fs.readdirSync(dir); } catch { return found; }
  return names.includes(base) ? found : path.join(dir, names.find((n) => n.toLowerCase() === base.toLowerCase()) ?? base);
}
// The import lines are read again only when the file changes. Where each one leads is
// looked up every time, because a file it names may have been added since.
function importsOf(file, slips = null) {
  const at = mtime(file);
  let kept = imports.get(file);
  if (kept?.at !== at) {
    let text = "";
    try { text = fs.readFileSync(file, "utf8"); } catch { /* a file that cannot be read imports nothing */ }
    const asked = [...text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "").matchAll(/\b(?:from|import)\s*\(?\s*["'](\.{1,2}\/[^"']+)["']/g)].map((m) => m[1]);
    imports.set(file, kept = { at, asked });
  }
  const to = [], home = path.dirname(file);
  for (const name of kept.asked) {
    const named = path.resolve(home, name);
    const found = [named, ...CODE.map((e) => named + e), ...CODE.map((e) => path.join(named, `index${e}`))].find(isFile);
    if (!found || !CODE.includes(ext(found))) continue;
    const real = asNamed(found);
    if (real !== found) slips?.push({ file, asked: name, named: path.basename(real) });
    to.push(real);
  }
  return to;
}
// Every file a file is built from, itself left out, through as many imports as it takes.
function builtFrom(file, slips = null) {
  const seen = new Set(), next = [file];
  while (next.length) for (const f of importsOf(next.pop(), slips)) if (f !== file && !seen.has(f)) { seen.add(f); next.push(f); }
  return seen;
}

// When a folder last changed, so that the page shown is the page on disk.
export function changedAt(at, depth = 0) {
  let t = 0, entries = [];
  try { entries = depth > 6 ? [] : fs.readdirSync(at, { withFileTypes: true }); } catch { return 0; }
  for (const e of entries) {
    if (e.name.startsWith(".") || e.name === "node_modules") continue;
    const p = path.join(at, e.name);
    t = Math.max(t, e.isDirectory() ? changedAt(p, depth + 1) : mtime(p));
  }
  return t;
}

// Every piece under a story's pieces/ folder, as
//   { id, title, form, file, url, version }
// `form` is "page" or "react". `file` is the file a student edits and `url` is the page
// the studio shows, both written from the story's folder. Also returns what is in the
// folder and is not a piece, with the reason, so the student can be told, and `parts`:
// the component files that are not listed because a piece imports them.
export function scan(dir) {
  const at = path.resolve(dir, "pieces"), found = [], odd = [], unsure = [];
  let entries = [];
  // `blocked` says that something named pieces is there and is not a folder, so no piece can be kept.
  try { entries = fs.readdirSync(at, { withFileTypes: true }).filter((e) => !e.name.startsWith(".") && e.name !== "node_modules"); } catch { return { pieces: [], odd: [], parts: [], hints: [], blocked: isFile(at) }; }
  // Whatever pieces share: data files and helpers beside them. A change there redraws every piece that is a single file.
  let shared = 0;
  for (const e of entries) {
    const full = path.join(at, e.name);
    if (e.isDirectory()) {
      const main = IN_FOLDER.find((f) => fs.existsSync(path.join(full, f)));
      if (main) {
        found.push({ id: idOf(e.name), title: titled(e.name), form: main === "index.html" ? "page" : "react", file: `pieces/${e.name}/${main}`, full: path.join(full, main),
          url: `pieces/${e.name}/${main === "index.html" ? "index.html" : `${main}.piece.html`}`, own: changedAt(full) });
        continue;
      }
      // A folder that looks like a piece and is not one yet.
      const inside = fs.readdirSync(full).filter((n) => [...PAGE, ...REACT, ".htm"].includes(ext(n)));
      if (inside.length) unsure.push({ name: e.name, full, inside });
      shared = Math.max(shared, changedAt(full));
    } else if (PAGE.includes(ext(e.name)) || REACT.includes(ext(e.name))) {
      // The name without its ending, which may be in capitals.
      const bare = e.name.slice(0, -ext(e.name).length);
      found.push({ id: idOf(bare), title: titled(bare), form: PAGE.includes(ext(e.name)) ? "page" : "react", file: `pieces/${e.name}`, full, single: true,
        url: `pieces/${PAGE.includes(ext(e.name)) ? e.name : `${e.name}.piece.html`}`, own: mtime(full) });
    } else {
      shared = Math.max(shared, mtime(full));
      if (ext(e.name) === ".htm") odd.push({ name: e.name, why: "ends in .htm. Name it .html" });
      else if ([".vue", ".svelte"].includes(ext(e.name))) odd.push({ name: e.name, why: "is written for Vue or Svelte. A piece is a plain page (.html) or a React component (.jsx or .tsx)" });
      else if ([".py", ".ipynb"].includes(ext(e.name))) odd.push({ name: e.name, why: "is Python. A piece is a plain page (.html) or a React component (.jsx or .tsx), with its chart in D3 or Vega-Lite" });
    }
  }
  // A component that a piece imports is a part of that piece. Two files that import each
  // other are both left as pieces, because neither is clearly the part.
  const slips = [], react = found.filter((p) => p.form === "react"), from = new Map(react.map((p) => [p.full, builtFrom(p.full, slips)])), parts = [], hints = [];
  for (const p of react.filter((q) => q.single)) {
    const user = react.find((q) => q !== p && from.get(q.full).has(p.full) && !from.get(p.full).has(q.full));
    if (!user) continue;
    parts.push({ id: p.id, name: p.file.slice(7), of: user.file.slice(7) });
    found.splice(found.indexOf(p), 1);
    shared = Math.max(shared, p.own);
  }
  // A folder of components that a piece imports is where its parts are kept. Any other
  // folder with a page or a component in it looks like a piece that is not one yet.
  const used = new Set(found.flatMap((p) => [...(from.get(p.full) ?? [])]));
  for (const u of unsure) if (![...used].some((f) => f.startsWith(u.full + path.sep)))
    odd.push({ name: u.name, why: `is a folder with ${u.inside.map((n) => `\`${n}\``).join(", ")} in it, and no piece imports from it. Name the piece's file \`index.html\`, \`Piece.jsx\` or \`Piece.tsx\`, or move it up into pieces/` });
  const pieces = [];
  for (const p of found) {
    if (!p.id) { odd.push({ name: p.single ? path.basename(p.file) : p.file.split("/")[1], why: `cannot be listed, because ${NAME_NEEDS}. Rename it, for example to \`my-piece${p.single ? ext(p.file) : ""}\`` }); continue; }
    const twin = pieces.find((q) => q.id === p.id);
    if (twin) { odd.push({ name: p.file.slice(7), why: `would be the same piece as \`${twin.file.slice(7)}\`. Give one of them another name` }); continue; }
    // A piece is shown again when its own files change, when what the pieces share changes,
    // and when any file it is built from changes, wherever that file is kept.
    pieces.push({ id: p.id, title: p.title, form: p.form, file: p.file, url: p.url, version: Math.max(p.own, shared, ...[...(from.get(p.full) ?? [])].map(mtime)) });
    if (p.form === "page" && plainImport(p.full)) hints.push({ id: p.id, msg: `uses \`import\` in a script that is not a module, so the browser stops at that line and the chart stays empty. In \`${path.basename(p.file)}\`, write the opening tag of that script as \`<script type="module">\`` });
  }
  // An import that names a file in other capitals than the file has.
  const told = new Set();
  for (const x of slips) {
    const key = `${x.file}>${x.asked}`;
    if (told.has(key)) continue;
    told.add(key);
    odd.push({ name: path.relative(at, x.file).split(path.sep).join("/"), why: `imports \`${x.asked}\`, and that file is named \`${x.named}\`. Write the name as the file has it, because the import fails on a computer that tells capitals apart` });
  }
  return { pieces, odd, parts, hints };
}

// Whether a plain page has an import line in a script that is not marked as a module. The
// browser refuses such a script, and says so only in its console, so the page stays empty.
// The file is read again only when it changes.
const scripts = new Map();
function plainImport(file) {
  const at = mtime(file), kept = scripts.get(file);
  if (kept?.at === at) return kept.found;
  let html = "";
  try { html = fs.readFileSync(file, "utf8"); } catch { /* a file that cannot be read is not judged */ }
  const found = [...html.replace(/<!--[\s\S]*?-->/g, "").matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)].some(([, attrs, code]) =>
    !/\btype\s*=\s*["']?\s*(module|importmap|application\/json|text\/plain)/i.test(attrs) && !/\bsrc\s*=/i.test(attrs)
    && /(^|[;\n])\s*import\s*(?:[\w*{$][^;"']*?\bfrom\s*)?["'][^"'\n]+["']/.test(code.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "")));
  scripts.set(file, { at, found });
  return found;
}

// ---------------------------------------------------------------- the libraries, served by name

// Lets a page write `import * as d3 from "d3"`. Each name leads to one file the studio builds once.
export const IMPORT_MAP = `<script type="importmap">${JSON.stringify({ imports: Object.fromEntries(SHARED.map((n) => [n, `/npm/${n}.js`])) })}</script>`;

// Only the names themselves are left for the browser to find. A plain `external` would
// also catch "react/jsx-runtime" under "react", and send that file to itself.
const shareExcept = (name) => ({ name: "shared", setup(build) {
  build.onResolve({ filter: /^[^./]/ }, (a) => {
    if (/^https?:\/\//.test(a.path)) return { path: a.path, external: true };
    if (!SHARED.includes(a.path) || a.path === name) return undefined;
    // A library written for Node asks for another with require(), which a browser does
    // not have. It is handed a small module that imports the other one instead.
    if (a.kind === "require-call" && a.namespace !== "shared") return { path: a.path, namespace: "shared" };
    return { path: a.path, external: true };
  });
  build.onLoad({ filter: /.*/, namespace: "shared" }, (a) => ({ contents: `export * from ${JSON.stringify(a.path)}; export { default } from ${JSON.stringify(a.path)};`, loader: "js" }));
} });
const built = new Map();
// One of the shared libraries as a single module a browser can import.
export async function library(name) {
  if (!SHARED.includes(name)) return null;
  if (!built.has(name)) built.set(name, (async () => {
    const common = { bundle: true, format: "esm", platform: "browser", write: false, minify: true, logLevel: "silent", absWorkingDir: here,
      plugins: [shareExcept(name)], define: { "process.env.NODE_ENV": '"development"' } };
    const first = await esbuild.build({ ...common, entryPoints: [name], metafile: true, outfile: "out.js" });
    const exported = Object.values(first.metafile.outputs)[0].exports;
    if (exported.length !== 1 || exported[0] !== "default") return first.outputFiles[0].text;
    // A library written for Node gives one object. Its parts are named again, so that
    // `import { useState } from "react"` finds them.
    const names = Object.keys(require(name)).filter((k) => /^[A-Za-z_$][\w$]*$/.test(k) && k !== "default");
    const stub = `import m from ${JSON.stringify(name)}; export default m; export const ${names.map((k) => `${k} = m.${k}`).join(", ")};`;
    return (await esbuild.build({ ...common, stdin: { contents: stub, resolveDir: here, loader: "js" }, outfile: "out.js" })).outputFiles[0].text;
  })());
  // A build that failed is tried again the next time, so the library works once it is installed.
  return built.get(name).catch((e) => { built.delete(name); throw e; });
}

// Puts something at the start of the head of a page. A page with no head gets it after its first line, so that
// <!doctype html> stays first. A tag that is only named in a comment or in a script does not count.
export function intoHead(html, what) {
  const bare = html.replace(/<!--[\s\S]*?-->|<script\b[\s\S]*?<\/script\s*>/gi, (x) => " ".repeat(x.length));
  const tag = [/<head(?=[\s>])[^>]*>/i, /<html(?=[\s>])[^>]*>/i, /<!doctype[^>]*>/i].map((t) => t.exec(bare)).find(Boolean), at = tag ? tag.index + tag[0].length : 0;
  return `${html.slice(0, at)}\n${what}\n${html.slice(at).replace(/^\n/, "")}`;
}
// A plain page as the studio serves it: the student's own HTML, with the import map
// added unless the page brings one.
export const servedPage = (html) => (/<script\b[^>]*type=["']importmap["']/i.test(html) ? html : intoHead(html, IMPORT_MAP));

// ---------------------------------------------------------------- a React piece, made into a page

const bundles = new Map();
// The page the studio makes around a React piece. `file` is the component's file name.
// `adapted` is the token of a copy the agent changed, which the page then asks for.
// The version comes from the address, so it is written into the page only as a part of an
// address. Left as it came, a crafted link could put a script into the studio's own page.
export const reactPage = (file, asked, adapted = "", version = encodeURIComponent(String(asked))) => `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${esc(file)}</title>
  <link rel="icon" href="data:," />
  ${IMPORT_MAP}
  <style>body { margin: 0; font: 16px/1.6 system-ui, sans-serif; color: #1c2328; } .builderror { margin: 24px; padding: 16px; border: 1.5px solid #a4372c; border-radius: 6px; color: #a4372c; font: 24px/1.5 ui-monospace, Menlo, monospace; white-space: pre-wrap; }</style>
  <link rel="stylesheet" href="./${encodeURIComponent(file)}.piece.css?v=${version}${adapted ? `&adapted=${encodeURIComponent(adapted)}` : ""}" />
</head>
<body>
  <div id="root"></div>
  <script type="module" src="./${encodeURIComponent(file)}.piece.js?v=${version}${adapted ? `&adapted=${encodeURIComponent(adapted)}` : ""}"></script>
</body>
</html>
`;

// Builds a React piece from its file. Returns { js, css }. A piece that does not compile
// gives a script that writes the reason onto the page, where the student will see it.
// `copy` is a copy of the file's text that the agent changed, as { text }. The piece is
// then built with that text in the place of the file's own, and everything it imports is
// still found beside the file. The file itself is not touched.
export async function reactBundle(file, copy = null) {
  if (!REACT.includes(ext(file)) || !fs.existsSync(file)) return null;
  if (copy?.out) return copy.out;
  const home = path.dirname(file), entry = path.basename(file);
  // A build is kept until one of the files it was made from changes, wherever that file is.
  const kept = copy ? null : bundles.get(file);
  if (kept && kept.inputs.every(([f, t]) => mtime(f) === t)) return kept.out;
  const real = fs.realpathSync(file);
  const swap = { name: "adapted", setup(build) { build.onLoad({ filter: /\.[jt]sx$/i }, (a) => (a.path === real || a.path === file ? { contents: copy.text, loader: ext(file).slice(1), resolveDir: home } : undefined)); } };
  const noDefault = `${entry} has no default export, so the studio does not know which component is the piece. Write: export default function Piece() { ... }`;
  // A piece that stops while it draws says so on the page, in place of an empty frame.
  const mount = `import * as file from ${JSON.stringify(`./${entry}`)};
import { createElement, Component } from "react";
import { createRoot } from "react-dom/client";
const Piece = file.default;
const say = (text) => createElement("pre", { className: "builderror" }, text);
class Guard extends Component {
  constructor(props) { super(props); this.state = { failed: null }; }
  static getDerivedStateFromError(e) { return { failed: e }; }
  render() { return this.state.failed ? say(${JSON.stringify(`${entry} stopped while it was drawing.\n\n`)} + String(this.state.failed?.message ?? this.state.failed)) : this.props.children; }
}
createRoot(document.getElementById("root")).render(typeof Piece !== "function" && !(Piece && typeof Piece === "object" && Piece.$$typeof) ? say(${JSON.stringify(noDefault)}) : createElement(Guard, null, createElement(Piece)));`;
  let out, inputs = null;
  try {
    const r = await esbuild.build({
      stdin: { contents: mount, resolveDir: home, loader: "tsx", sourcefile: "mount.tsx" }, absWorkingDir: home, outdir: home, write: false, bundle: true, format: "esm", metafile: true,
      platform: "browser", jsx: "automatic", sourcemap: "inline", logLevel: "silent", plugins: [...(copy ? [swap] : []), shareExcept(null)],
      // What a component may import beside code: map data as JSON, text as text, and pictures and fonts as an address.
      loader: { ".JSX": "jsx", ".TSX": "tsx", ".geojson": "json", ".topojson": "json", ".csv": "text", ".tsv": "text", ".txt": "text", ".md": "text", ".xml": "text", ".ndjson": "text", ".yaml": "text", ".yml": "text",
        ".svg": "dataurl", ".png": "dataurl", ".jpg": "dataurl", ".jpeg": "dataurl", ".gif": "dataurl", ".webp": "dataurl", ".avif": "dataurl", ".woff": "dataurl", ".woff2": "dataurl", ".ttf": "dataurl", ".otf": "dataurl" },
      define: { "process.env.NODE_ENV": '"development"' },
    });
    out = { js: r.outputFiles.find((f) => f.path.endsWith(".js"))?.text ?? "", css: r.outputFiles.find((f) => f.path.endsWith(".css"))?.text ?? "" };
    inputs = Object.keys(r.metafile.inputs).filter((f) => !f.includes(":") || path.isAbsolute(f)).map((f) => path.resolve(home, f)).filter(isFile).map((f) => [f, mtime(f)]);
    if (!inputs.some(([f]) => f === path.resolve(file))) inputs.push([file, mtime(file)]);
  } catch (e) {
    const said = (e.errors ?? []).map((x) => `${x.location ? `${x.location.file}, line ${x.location.line}: ` : ""}${x.text}${/Could not resolve/.test(x.text) && !/"\.{0,2}\//.test(x.text) ? `\nThe studio provides ${SHARED.slice(0, 5).join(", ")}. Load any other library from a CDN, by its full address. Section 1 of REFERENCE.md shows how.` : ""}`).join("\n\n") || e.message;
    out = { js: `const el = Object.assign(document.createElement("pre"), { className: "builderror", textContent: ${JSON.stringify(`This piece could not be built.\n\n${said}`)} }); document.body.replaceChildren(el);`, css: "" };
  }
  // A build that failed is not kept, so the piece is built again as soon as it is asked for.
  if (copy) copy.out = out; else if (inputs) bundles.set(file, { inputs, out }); else bundles.delete(file);
  return out;
}
