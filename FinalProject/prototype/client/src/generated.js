// Renders an agent-generated Vega-Lite spec (freedom level "generate") with
// the current filtered rows injected as data.
import embed from "vega-embed";

export async function renderGenerated(spec, rows) {
  const el = document.createElement("div");
  const full = { $schema: "https://vega.github.io/schema/vega-lite/v5.json", width: "container", ...spec, data: { values: rows } };
  try { await embed(el, full, { actions: false }); }
  catch (e) { el.textContent = `Vega-Lite error: ${e.message}`; el.style.color = "#b00020"; }
  return el;
}
