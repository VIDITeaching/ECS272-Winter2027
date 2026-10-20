// The storyteller agent. Assembles a system prompt from the three modules,
// gives the model data tools + submit_plan, and loops until a plan passes
// validation (or the turn budget runs out). Returns the plan and a trace of
// every tool call so the planning process can be inspected and graded.
import { makeDataTools } from "./datatools.js";
import { validatePlan, FREEDOM } from "./validate.js";
import { getProvider } from "../providers/index.js";

const MAX_TURNS = 12;

export function buildSystemPrompt({ pieces, rules, audience, freedom }) {
  const catalog = pieces.pieces.map((p) => ({
    id: p.id, title: p.title, kind: p.kind, shows: p.shows,
    ...(freedom !== "select" && Object.keys(p.params).length ? { params: p.params } : {}),
  }));
  const freedomText = {
    select: "You may only choose which pieces to show and in what order. Do not pass params; each piece renders with its defaults.",
    parameterize: "You may choose pieces, order them, and set their declared params (within the documented enums/ranges). You may not create new charts.",
    generate: "You may choose and parameterize pieces, AND you may add new charts as {\"ref\":\"generated\",\"spec\":<Vega-Lite spec without data>,\"caption\":\"...\"}. The dataset rows are injected as the spec's data at render time; field names are the dataset fields. Prefer the pre-designed pieces; generate only when none of them shows what the story needs.",
  }[freedom];

  return [
    `# Role\nYou are a data storyteller. You compile a personalized data story for one audience out of pre-designed story pieces. You do not write code. You produce a JSON story plan via the submit_plan tool.`,
    `# Rules module: ${rules.title}\n${rules.prose}\n\nHard constraints (enforced by the validator): ${JSON.stringify(rules.hard)}`,
    `# Audience module\n${JSON.stringify(audience, null, 2)}`,
    `# Freedom level: ${freedom}\n${freedomText}`,
    `# Pieces module: ${pieces.title}\n${pieces.description}\n\nDataset fields:\n${Object.entries(pieces.data.fields).map(([k, v]) => `- ${k}: ${v}`).join("\n")}\n\nShared view state: a step may set an initial "view" (filter) and may expose controls that let the reader change it. If your narrative describes a filtered subset (e.g. homes built before 1950), you MUST set "view" so the chart shows that subset. Controls: ${JSON.stringify(pieces.coordination.controls)}\n\nAvailable pieces:\n${JSON.stringify(catalog, null, 2)}`,
    `# Plan format (argument to submit_plan)\n${PLAN_FORMAT}`,
  ].join("\n\n");
}

const PLAN_FORMAT = `{
  "goal": "one-sentence communicative goal for this audience",
  "throughline": "the single claim every step serves",
  "steps": [
    {
      "title": "short slide title",
      "narrative": "2-4 sentences in the audience's voice; numbers must come from the data tools",
      "layout": "single" | "side-by-side",
      "pieces": [ { "ref": "<piece id>", "params": { ... } } ],   // 1 or 2 entries
      "view": { "city": "both" | "SF" | "NY", "yearRange": [1900, 1949] },   // optional; initial filter the step opens with (all pieces in the step are filtered by it)
      "controls": ["city", "yearRange"],                           // optional; which shared controls to expose so the reader can change the view
      "interaction_hint": "what the reader should try, if controls are exposed"
    }
  ],
  "omitted": [ { "ref": "<piece id>", "why": "one line" } ],       // pieces you deliberately left out
  "rationale": "a short paragraph on how the audience profile shaped the sequence"
}`;

export async function plan({ pieces, rules, audience, freedom = "parameterize", request = "", provider = "anthropic", model, effort, onEvent = () => {} }) {
  if (!FREEDOM.includes(freedom)) throw new Error(`freedom must be one of ${FREEDOM.join(", ")}`);
  const prov = getProvider(provider);
  const data = makeDataTools(pieces);
  const tools = [
    ...data.definitions,
    {
      name: "submit_plan",
      description: "Submit the finished story plan. Returns {ok:true} or a list of validation errors to fix. Call it again after fixing.",
      input_schema: { type: "object", properties: { plan: { type: "object" } }, required: ["plan"] },
    },
  ];
  const system = buildSystemPrompt({ pieces, rules, audience, freedom });
  const messages = [{
    role: "user",
    content: `Compile the story now.${request ? `\n\nAdditional request from the reader: ${request}` : ""}\n\nUse the data tools first, then call submit_plan.`,
  }];

  const trace = [];
  let accepted = null;
  let usage = { input: 0, output: 0 };

  for (let turn = 0; turn < MAX_TURNS && !accepted; turn++) {
    const res = await prov.chat({ system, messages, tools, model, effort });
    usage.input += res.usage?.input_tokens ?? res.usage?.prompt_tokens ?? 0;
    usage.output += res.usage?.output_tokens ?? res.usage?.completion_tokens ?? 0;
    messages.push({ role: "assistant", content: res.content });

    for (const b of res.content) if (b.type === "text" && b.text.trim()) { trace.push({ type: "text", text: b.text }); onEvent({ type: "text", text: b.text }); }
    const calls = res.content.filter((b) => b.type === "tool_use");
    if (!calls.length) {
      if (res.stopReason === "refusal") throw new Error("model refused the request");
      // Model stopped without submitting: nudge once, then give up.
      messages.push({ role: "user", content: "You have not called submit_plan yet. Call it now with the full plan." });
      trace.push({ type: "nudge" });
      continue;
    }
    const results = [];
    for (const call of calls) {
      let result;
      if (call.name === "submit_plan") {
        // Models occasionally pass the plan as a JSON string instead of an object.
        let candidate = call.input.plan;
        if (typeof candidate === "string") { try { candidate = JSON.parse(candidate); } catch { /* validator reports it */ } }
        const errors = validatePlan(candidate, { pieces, rules, audience, freedom });
        result = errors.length ? { ok: false, errors } : { ok: true };
        if (!errors.length) accepted = candidate;
        trace.push({ type: "submit_plan", errors, plan: candidate });
        onEvent({ type: "submit_plan", errors });
      } else if (data.handlers[call.name]) {
        try { result = data.handlers[call.name](call.input); }
        catch (e) { result = { error: String(e.message) }; }
        trace.push({ type: "tool", name: call.name, input: call.input, result });
        onEvent({ type: "tool", name: call.name, input: call.input });
      } else {
        result = { error: `unknown tool ${call.name}` };
      }
      results.push({ type: "tool_result", tool_use_id: call.id, content: JSON.stringify(result) });
    }
    messages.push({ role: "user", content: results });
  }

  if (!accepted) throw new Error(`no valid plan after ${MAX_TURNS} turns; last errors: ${JSON.stringify(trace.filter((t) => t.type === "submit_plan").at(-1)?.errors)}`);
  return {
    plan: {
      meta: { pieces: pieces.id, rules: rules.id, audience: audience.id, freedom, request, provider, model: model ?? prov.defaultModel, generated_at: new Date().toISOString(), usage },
      ...accepted,
    },
    trace,
  };
}
