// Loads the three swappable modules (pieces, rules, audiences) plus fixed plans
// from the modules/ directory. Everything the agent knows comes from here.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import YAML from "yaml";
import { csvParse, autoType } from "d3";

const here = path.dirname(fileURLToPath(import.meta.url));
export const MODULES_DIR = path.resolve(here, "../modules");

function listDir(sub) {
  const dir = path.join(MODULES_DIR, sub);
  return fs.existsSync(dir) ? fs.readdirSync(dir) : [];
}

export function loadPieces(id) {
  const dir = path.join(MODULES_DIR, "pieces", id);
  const catalog = JSON.parse(fs.readFileSync(path.join(dir, "catalog.json"), "utf8"));
  const rows = csvParse(fs.readFileSync(path.join(dir, catalog.data.file), "utf8"), autoType);
  return { ...catalog, rows, dir };
}

// Rules files are markdown with a YAML front matter block holding the hard
// constraints the validator enforces; the prose body goes to the agent verbatim.
export function loadRules(id) {
  const text = fs.readFileSync(path.join(MODULES_DIR, "rules", `${id}.md`), "utf8");
  const m = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error(`rules/${id}.md has no front matter`);
  const meta = YAML.parse(m[1]);
  return { id: meta.id ?? id, title: meta.title ?? id, hard: meta.hard ?? {}, prose: m[2].trim() };
}

export function loadAudience(id) {
  return JSON.parse(fs.readFileSync(path.join(MODULES_DIR, "audiences", `${id}.json`), "utf8"));
}

export function loadPlan(id) {
  return JSON.parse(fs.readFileSync(path.join(MODULES_DIR, "plans", `${id}.json`), "utf8"));
}

export function savePlan(id, plan) {
  const dir = path.join(MODULES_DIR, "plans");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `${id}.json`), JSON.stringify(plan, null, 2));
}

export function listModules() {
  const strip = (f, ext) => f.endsWith(ext) ? f.slice(0, -ext.length) : null;
  return {
    pieces: listDir("pieces").filter((d) => fs.existsSync(path.join(MODULES_DIR, "pieces", d, "catalog.json"))),
    rules: listDir("rules").map((f) => strip(f, ".md")).filter(Boolean).map((id) => {
      const r = loadRules(id);
      return { id, title: r.title };
    }),
    audiences: listDir("audiences").map((f) => strip(f, ".json")).filter(Boolean).map((id) => {
      const a = loadAudience(id);
      return { id, name: a.name, tags: a.tags };
    }),
    plans: listDir("plans").map((f) => strip(f, ".json")).filter(Boolean),
  };
}
