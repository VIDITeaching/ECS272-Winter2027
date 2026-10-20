// CLI: node server/cli.js --audience homebuyer [--rules default] [--freedom parameterize] [--request "..."] [--provider anthropic] [--save name]
import { loadPieces, loadRules, loadAudience, savePlan } from "./modules.js";
import { plan } from "./agent/planner.js";

const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, arr) => {
  if (a.startsWith("--")) acc.push([a.slice(2), arr[i + 1]?.startsWith("--") || arr[i + 1] == null ? true : arr[i + 1]]);
  return acc;
}, []));

if (!args.audience) { console.error("usage: node server/cli.js --audience <id> [--rules id] [--freedom select|parameterize|generate] [--request text] [--provider anthropic|openai] [--model id] [--effort low|medium|high] [--save name]"); process.exit(1); }

const t0 = Date.now();
const result = await plan({
  pieces: loadPieces(args.pieces ?? "housing"),
  rules: loadRules(args.rules ?? "default"),
  audience: loadAudience(args.audience),
  freedom: args.freedom ?? "parameterize",
  request: args.request === true ? "" : args.request,
  provider: args.provider ?? "anthropic",
  model: args.model,
  effort: args.effort,
  onEvent: (e) => console.error(`[${e.type}]`, e.name ?? "", e.errors?.length ? e.errors.join(" | ") : e.text?.slice(0, 120) ?? ""),
});
console.error(`done in ${((Date.now() - t0) / 1000).toFixed(1)}s, tokens in/out: ${result.plan.meta.usage.input}/${result.plan.meta.usage.output}`);
if (args.save) { savePlan(args.save, result.plan); console.error(`saved modules/plans/${args.save}.json`); }
console.log(JSON.stringify(result, null, 2));
