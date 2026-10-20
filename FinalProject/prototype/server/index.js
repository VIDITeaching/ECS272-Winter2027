import express from "express";
import { listModules, loadPieces, loadRules, loadAudience, loadPlan, savePlan, MODULES_DIR } from "./modules.js";
import { plan } from "./agent/planner.js";
import { validatePlan } from "./agent/validate.js";

const app = express();
app.use(express.json({ limit: "2mb" }));
app.use("/modules", express.static(MODULES_DIR));

app.get("/api/modules", (_req, res) => res.json(listModules()));

app.get("/api/catalog/:pieces", (req, res) => {
  const { rows, dir, ...catalog } = loadPieces(req.params.pieces);
  res.json(catalog);
});

app.get("/api/plans/:id", (req, res) => {
  try { res.json({ plan: loadPlan(req.params.id), trace: [] }); }
  catch { res.status(404).json({ error: "no such plan" }); }
});

// Validate a hand-written plan without calling any model.
app.post("/api/validate", (req, res) => {
  const { plan: p } = req.body;
  const pieces = loadPieces(p.meta?.pieces ?? "housing");
  const rules = loadRules(p.meta?.rules ?? "default");
  const audience = loadAudience(p.meta?.audience ?? "homebuyer");
  res.json({ errors: validatePlan(p, { pieces, rules, audience, freedom: p.meta?.freedom ?? "parameterize" }) });
});

// Run the agent. Streams progress events as NDJSON, final line is {done, plan, trace}.
app.post("/api/plan", async (req, res) => {
  const { pieces: piecesId = "housing", rules: rulesId = "default", audience: audienceId, freedom, request, provider, model, effort, save } = req.body;
  res.setHeader("content-type", "application/x-ndjson");
  const send = (o) => res.write(JSON.stringify(o) + "\n");
  try {
    const result = await plan({
      pieces: loadPieces(piecesId), rules: loadRules(rulesId), audience: loadAudience(audienceId),
      freedom, request, provider, model, effort, onEvent: send,
    });
    if (save) savePlan(save, result.plan);
    send({ done: true, ...result });
  } catch (e) {
    send({ done: true, error: String(e.message) });
  }
  res.end();
});

const port = process.env.PORT ?? 3001;
app.listen(port, () => console.log(`storyteller server on http://localhost:${port}`));
