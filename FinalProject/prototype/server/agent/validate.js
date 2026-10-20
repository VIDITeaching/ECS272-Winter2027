// Validates a story plan against the piece catalog, the rules' hard
// constraints, the audience tags, and the freedom level. Returns a list of
// human-readable errors; the agent gets them back and repairs the plan.

export const FREEDOM = ["select", "parameterize", "generate"];

export function validatePlan(plan, { pieces, rules, audience, freedom }) {
  const errors = [];
  const hard = rules.hard ?? {};
  const catalog = new Map(pieces.pieces.map((p) => [p.id, p]));

  if (!plan || typeof plan !== "object") return ["plan must be an object"];
  for (const k of ["goal", "throughline"]) if (typeof plan[k] !== "string" || !plan[k].trim()) errors.push(`${k} must be a non-empty string`);
  if (!Array.isArray(plan.steps)) return [...errors, "steps must be an array"];

  if (hard.min_steps && plan.steps.length < hard.min_steps) errors.push(`need at least ${hard.min_steps} steps, got ${plan.steps.length}`);
  if (hard.max_steps && plan.steps.length > hard.max_steps) errors.push(`at most ${hard.max_steps} steps allowed, got ${plan.steps.length}`);

  const forbidden = new Set();
  for (const tag of audience.tags ?? []) for (const id of hard.forbid_pieces_for_tags?.[tag] ?? []) forbidden.add(id);

  plan.steps.forEach((step, i) => {
    const where = `step ${i + 1}`;
    if (typeof step.title !== "string" || !step.title.trim()) errors.push(`${where}: title required`);
    if (typeof step.narrative !== "string" || step.narrative.trim().length < 20) errors.push(`${where}: narrative required (>= 20 chars)`);
    if (!Array.isArray(step.pieces) || step.pieces.length === 0) { errors.push(`${where}: pieces must be a non-empty array`); return; }
    const maxPer = hard.max_pieces_per_step ?? 2;
    if (step.pieces.length > maxPer) errors.push(`${where}: at most ${maxPer} pieces per step`);
    if (step.layout && !["single", "side-by-side"].includes(step.layout)) errors.push(`${where}: layout must be single or side-by-side`);
    if (step.pieces.length === 2 && step.layout !== "side-by-side") errors.push(`${where}: two pieces require layout "side-by-side"`);
    for (const c of step.controls ?? []) if (!(c in pieces.coordination.controls)) errors.push(`${where}: unknown control "${c}"`);
    if (step.view != null) {
      if (typeof step.view !== "object") errors.push(`${where}: view must be an object`);
      else {
        for (const k of Object.keys(step.view)) if (!(k in pieces.coordination.controls)) errors.push(`${where}: unknown view key "${k}"`);
        if (step.view.city != null && !["both", "SF", "NY"].includes(step.view.city)) errors.push(`${where}: view.city must be both, SF or NY`);
        const yr = step.view.yearRange;
        if (yr != null && !(Array.isArray(yr) && yr.length === 2 && yr.every((n) => Number.isInteger(n)) && yr[0] <= yr[1])) errors.push(`${where}: view.yearRange must be [minYear, maxYear]`);
      }
    }

    step.pieces.forEach((p, j) => {
      const pw = `${where}, piece ${j + 1}`;
      if (p.ref === "generated") {
        if (freedom !== "generate") { errors.push(`${pw}: generated pieces are not allowed at freedom level "${freedom}"`); return; }
        if (!p.spec || typeof p.spec !== "object") errors.push(`${pw}: generated piece needs a Vega-Lite "spec" object`);
        else {
          if (p.spec.data) errors.push(`${pw}: do not include "data" in the spec; the dataset is injected`);
          if (!p.spec.mark && !p.spec.layer && !p.spec.repeat && !p.spec.facet && !p.spec.hconcat && !p.spec.vconcat) errors.push(`${pw}: spec needs a mark (or layer/repeat/concat)`);
        }
        if (typeof p.caption !== "string") errors.push(`${pw}: generated piece needs a "caption"`);
        return;
      }
      const def = catalog.get(p.ref);
      if (!def) { errors.push(`${pw}: unknown piece "${p.ref}"`); return; }
      if (forbidden.has(p.ref)) errors.push(`${pw}: "${p.ref}" is forbidden for this audience (tags: ${audience.tags.join(", ")})`);
      const params = p.params ?? {};
      if (freedom === "select" && Object.keys(params).length) errors.push(`${pw}: params are not allowed at freedom level "select"`);
      for (const [k, v] of Object.entries(params)) {
        const schema = def.params?.[k];
        if (!schema) { errors.push(`${pw}: unknown param "${k}" for ${p.ref}`); continue; }
        const e = checkParam(v, schema);
        if (e) errors.push(`${pw}: param "${k}" ${e}`);
      }
    });
  });

  if (hard.require_opening_overview && plan.steps[0] && !plan.steps[0].pieces.some((p) => p.ref === "splom" || p.ref === "generated")) {
    errors.push("rules require the first step to be an overview (the splom piece)");
  }
  if (hard.must_end_with_takeaway && plan.steps.length) {
    const last = plan.steps[plan.steps.length - 1];
    if (!(last.controls?.length)) errors.push("rules require the final step to expose at least one control for reader exploration");
  }
  return errors;
}

function checkParam(v, schema) {
  if (schema.type === "array") {
    if (!Array.isArray(v)) return "must be an array";
    if (schema.minItems && v.length < schema.minItems) return `needs >= ${schema.minItems} items`;
    if (schema.maxItems && v.length > schema.maxItems) return `needs <= ${schema.maxItems} items`;
    const bad = v.filter((x) => schema.items?.enum && !schema.items.enum.includes(x));
    if (bad.length) return `has invalid values ${JSON.stringify(bad)}`;
    return null;
  }
  if (schema.type === "integer" || schema.type === "number") {
    if (typeof v !== "number") return "must be a number";
    if (schema.minimum != null && v < schema.minimum) return `must be >= ${schema.minimum}`;
    if (schema.maximum != null && v > schema.maximum) return `must be <= ${schema.maximum}`;
    return null;
  }
  if (schema.type === "string") {
    if (typeof v !== "string") return "must be a string";
    if (schema.enum && !schema.enum.includes(v)) return `must be one of ${schema.enum.join(", ")}`;
    return null;
  }
  return null;
}
