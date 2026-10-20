# Agentic data storyteller — feasibility prototype

An agent that compiles a personalized slideshow data story out of pre-designed
story pieces. Built to test whether the ECS272 final project idea is feasible
and what template students would need.

The three things a student would author are separate, swappable modules:

| Module | Where | What it is |
|---|---|---|
| Story pieces | `modules/pieces/<id>/` | `catalog.json` (what each piece shows, its parameter schema), the data, images. Renderers live in `client/src/pieces/<id>.js`. |
| Rules | `modules/rules/<id>.md` | Plain-language instructions on how to compile a story, with a YAML front matter of hard constraints the validator enforces. |
| Audiences | `modules/audiences/<id>.json` | Who the story is for: background, wants, things to avoid, tone, tags. |

The agent (`server/agent/`) reads all three, gets data tools so it can compute
any number it states, and must call `submit_plan`. The validator rejects plans
that break the catalog schema, the rules' hard constraints, or the audience's
forbidden pieces, and the agent repairs and resubmits. The accepted plan is a
JSON document the client renders as a slideshow; the plan and the full tool
trace are shown in the inspector so the planning can be graded, not just the
output.

See [TA-GUIDE.md](TA-GUIDE.md) for step-by-step setup and test instructions, and [FINDINGS.md](FINDINGS.md) for the feasibility results.

## Run

```bash
npm install
# live agent: put ANTHROPIC_API_KEY=... in .env (gitignored), or export it
# org-level keys also need ANTHROPIC_WORKSPACE_ID=wrkspc_... (Console > Settings > Workspaces)
npm run dev          # server on :3001, client on :5173
```

Open http://localhost:5173. Pick an audience, rules, freedom level, and click
Generate. Or load `homebuyer-handwritten` from the saved-plan dropdown to see
the pipeline without a model.

CLI, useful for batch comparisons:

```bash
npm run plan -- --audience journalist --freedom parameterize --save journalist-v1
npm run plan -- --audience ml-instructor --rules interactive-presentation --freedom generate
```

Saved plans land in `modules/plans/` and appear in the dropdown.

## Freedom levels

How much the agent may change a piece. Set per run so the three can be compared.

- `select` — choose and order pieces, write the narrative. Params not allowed.
- `parameterize` — also set each piece's declared params (which attribute, which city, window size).
- `generate` — also add new Vega-Lite charts (`{"ref":"generated","spec":…}`) when no piece fits. The dataset is injected as the spec's data at render time.

Pre-designed pieces are Observable Plot (ported 1:1 from the workshop
notebook); generated pieces are Vega-Lite because a JSON spec is something a
model can emit and a validator can check.

## Coordinated views

Every step may expose shared controls (`city`, `yearRange`). All pieces in the
step re-render from the same filtered rows, so a side-by-side step is a
minimal coordinated view.

## Providers

`server/providers/` — `anthropic.js` (tested) and `openai.js` (OpenAI-compatible
chat completions: OpenAI, Gemini's OpenAI endpoint, Ollama; untested here).
Both expose the same `chat()` so the planner loop doesn't care. Set
`OPENAI_API_KEY`, `OPENAI_BASE_URL`, `OPENAI_MODEL` for the latter.

## Layout

```
server/
  index.js            express API: /api/modules, /api/catalog, /api/plan (NDJSON stream), /api/validate
  cli.js              same thing from the shell
  modules.js          loads the three modules + saved plans
  agent/planner.js    system prompt assembly + tool loop
  agent/datatools.js  describe_field, count_by, correlation
  agent/validate.js   plan validation (schema + hard rules + audience + freedom)
  providers/          anthropic.js, openai.js
client/
  src/main.js         config form, slideshow, controls, inspector
  src/pieces/housing.js  Observable Plot renderers for the housing pieces
  src/generated.js    Vega-Lite renderer for generated pieces
modules/              pieces/, rules/, audiences/, plans/
```
