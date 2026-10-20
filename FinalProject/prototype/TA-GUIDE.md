# TA guide: running and testing the storyteller prototype

This gets the prototype running on a laptop in about ten minutes, then walks
through the tests that produced [FINDINGS.md](FINDINGS.md). Nothing here needs
to be installed globally except Node.

## 1. Prerequisites

- **Node 22.9 or newer.** Check with `node --version`. The scripts use
  `--env-file-if-exists`, which older Node rejects. Install from
  https://nodejs.org or `brew install node`.
- **An Anthropic API key** with credit on it. Each story costs roughly
  $0.10–0.20 on `claude-opus-5-5`; the full test matrix below is about $3.
  If your key is an org-level key (not tied to a workspace) you also need the
  workspace ID — see troubleshooting.
- A browser. Chrome, Safari and Firefox all work.

## 2. Install

```bash
git clone https://github.com/VIDITeaching/ECS272-Winter2027.git
cd ECS272-Winter2027/FinalProject/prototype
npm install
```

Create a file named `.env` in that same folder (it is gitignored, never commit it):

```
ANTHROPIC_API_KEY=sk-ant-...
```

## 3. Run

```bash
npm run dev
```

This starts two processes: the agent server on port 3001 and the Vite client
on port 5173. Open **http://localhost:5173**.

If you edit `.env` later, stop the servers (Ctrl-C) and run `npm run dev`
again — the key is read once at startup.

## 4. First test: no model needed

In the left panel, under "Or load a saved plan", pick `homebuyer-handwritten`.
Use the arrow buttons or the ← → keys to step through five slides. On the
last slide, click **SF** and drag the year sliders — both charts should
update together. This proves the renderer and the coordination work without
touching the API.

The dropdown also contains the 15 plans generated during the feasibility
test. They load instantly and are what the findings document describes.

## 5. Second test: generate a story live

Leave the defaults (home buyer, default rules, `parameterize`, Anthropic) and
click **Generate story**. The log under the form shows each data-tool call
as it happens, then `submit_plan accepted`, then the slideshow replaces the
previous one. Expect 20–45 seconds.

Things to look at:

- The **Inspect plan & agent trace** panel at the bottom. Left side is the
  accepted plan JSON; right side is every tool call with its input and
  result. This is what a grader would read.
- Change **Audience** to ML instructor and generate again. The story should
  now open with the scatterplot matrix and end with the model-comparison
  images, which were forbidden for the buyer.
- Change **Rules** to interactive-presentation. Every slide should now expose
  the city/year controls and read as questions.
- Type something in **Reader request**, e.g. `I only care about homes built
  before 1950 and I have two kids`. Slides should open pre-filtered to that
  year range (look for "Showing: both cities, built 1880–1949" above the chart).
- Set **Freedom** to `generate` and request `a histogram of listing prices`.
  You should get a Vega-Lite chart marked *(generated)* in its caption. Note
  how the price outlier flattens it — this is the limitation discussed in the
  findings.

Fill in **Save plan as** before generating if you want the result to appear
in the saved-plan dropdown afterwards. Saved plans are plain JSON files in
`modules/plans/`.

## 6. Command-line runs (for batches)

Each call is one story; output is the plan + trace as JSON on stdout and a
progress log on stderr.

```bash
npm run plan -- --audience journalist --freedom parameterize --save journalist-test
```

```bash
npm run plan -- --audience ml-instructor --rules interactive-presentation --freedom select
```

```bash
npm run plan -- --audience homebuyer --request "I have two kids" --effort low
```

Flags: `--audience` (required), `--rules`, `--freedom select|parameterize|generate`,
`--request "..."`, `--model <id>`, `--effort low|medium|high`, `--save <name>`,
`--provider anthropic|openai`.

To reproduce the full matrix from the findings, run the three audiences ×
three freedom levels, then the three audiences with
`--rules interactive-presentation`. Four at a time in parallel is fine.

## 7. Trying your own modules

Everything the agent knows lives in `modules/`. No code changes needed for:

- **A new audience:** copy `modules/audiences/journalist.json`, change the
  fields, save under a new name. It appears in the dropdown on reload.
  The `tags` are what the rules' `forbid_pieces_for_tags` keys on.
- **New rules:** copy `modules/rules/default.md`. The YAML block at the top
  holds the constraints the validator enforces (step counts, forbidden
  pieces per tag, must-end-with-controls); everything below it is sent to
  the agent as prose. Try deleting the "Honesty constraints" section and
  see whether the sample caveat disappears from the generated narrative.
- **Changing a piece's description:** edit `shows` in
  `modules/pieces/housing/catalog.json`. The agent reasons only from this
  text, so a misleading description produces a misleading story — a useful
  thing to demonstrate.

Adding a new chart piece does need code: a renderer in
`client/src/pieces/housing.js` keyed by the piece id, plus a catalog entry.

## 8. Troubleshooting

**"Could not resolve authentication method"** in the UI log, finished in
0.0s. The server was started before `.env` existed or before the key was
added. Stop with Ctrl-C and run `npm run dev` again. If it persists, confirm
the file is named exactly `.env`, sits in `FinalProject/prototype/`, and the
line has no quotes or spaces around `=`.

**"This API key is not scoped to a workspace"**. Add a second line to `.env`:
`ANTHROPIC_WORKSPACE_ID=wrkspc_...` (Console → Settings → Workspaces), or
create a key inside a workspace instead.

**"node: bad option: --env-file-if-exists"**. Node is older than 22.9.
Upgrade, or export the key in your shell instead of using `.env`:
`export ANTHROPIC_API_KEY=sk-ant-...` before `npm run dev`.

**Port 3001 or 5173 already in use**. Something else is running there.
`PORT=3002 npm run server` changes the API port, but then also change the
proxy target in `client/vite.config.js`.

**Generation takes more than a minute or errors with "no valid plan after
12 turns"**. The model kept failing validation. Open the trace in the
inspector to see the rejection messages; usually it's a rules file with
contradictory hard constraints (e.g. `min_steps: 6` with
`max_pieces_per_step: 1` and a short piece list).

**Blank charts after loading a plan**. Check the browser console. Most
likely a plan references a piece id or param not in the catalog — the
validator only runs on generation, not on load. `POST /api/validate` with
`{"plan": ...}` checks a hand-written plan.

## 9. What is where

```
server/agent/planner.js    the agent loop and system prompt — read this first
server/agent/validate.js   what makes a plan acceptable
server/agent/datatools.js  describe_field, count_by, correlation
modules/                   pieces, rules, audiences, saved plans
client/src/main.js         UI, slideshow, controls, inspector
FINDINGS.md                results of the feasibility test
README.md                  architecture overview
```
