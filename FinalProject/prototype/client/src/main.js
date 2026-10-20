import * as d3 from "d3";
import { renderers, renderImage, applyView } from "./pieces/housing.js";
import { renderGenerated } from "./generated.js";

const $ = (s) => document.querySelector(s);
const form = $("#form"), log = $("#log");
let catalog, rows, state = { plan: null, trace: [], i: 0, view: { city: "both", yearRange: null } };

async function init() {
  const mods = await (await fetch("/api/modules")).json();
  fill(form.audience, mods.audiences.map((a) => [a.id, `${a.name} (${a.tags.join(", ")})`]));
  fill(form.rules, mods.rules.map((r) => [r.id, r.title]));
  fill($("#plans"), [["", "—"], ...mods.plans.map((p) => [p, p])]);
  catalog = await (await fetch("/api/catalog/housing")).json();
  rows = await d3.csv(`/modules/pieces/housing/${catalog.data.file}`, d3.autoType);
}
function fill(sel, opts) { sel.innerHTML = opts.map(([v, t]) => `<option value="${v}">${t}</option>`).join(""); }
function logLine(s, cls = "") { const d = document.createElement("div"); d.textContent = s; d.className = cls; log.append(d); log.scrollTop = log.scrollHeight; }

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const body = Object.fromEntries(new FormData(form));
  for (const k of Object.keys(body)) if (body[k] === "") delete body[k];
  $("#go").disabled = true; log.innerHTML = ""; logLine(`planning for ${body.audience} / ${body.rules} / ${body.freedom} …`);
  const t0 = Date.now();
  try {
    const res = await fetch("/api/plan", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const reader = res.body.getReader(); const dec = new TextDecoder(); let buf = "";
    while (true) {
      const { value, done } = await reader.read(); if (done) break;
      buf += dec.decode(value, { stream: true });
      let nl; while ((nl = buf.indexOf("\n")) >= 0) { handle(JSON.parse(buf.slice(0, nl))); buf = buf.slice(nl + 1); }
    }
  } catch (err) { logLine(err.message, "err"); }
  logLine(`finished in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  $("#go").disabled = false;
  if (body.save) init();
});

function handle(ev) {
  if (ev.done) {
    if (ev.error) return logLine(ev.error, "err");
    logLine(`plan accepted: ${ev.plan.steps.length} steps, tokens ${ev.plan.meta.usage.input}/${ev.plan.meta.usage.output}`);
    return show(ev.plan, ev.trace);
  }
  if (ev.type === "tool") logLine(`tool ${ev.name}(${JSON.stringify(ev.input)})`);
  else if (ev.type === "submit_plan") logLine(ev.errors.length ? `submit_plan rejected:\n  - ${ev.errors.join("\n  - ")}` : "submit_plan accepted", ev.errors.length ? "err" : "");
  else if (ev.type === "text") logLine(`agent: ${ev.text}`);
}

$("#plans").addEventListener("change", async (e) => {
  if (!e.target.value) return;
  const { plan, trace } = await (await fetch(`/api/plans/${e.target.value}`)).json();
  show(plan, trace);
});

function show(plan, trace) {
  state = { plan, trace, i: 0, lastStep: -1, view: { city: "both", yearRange: null } };
  $("#empty").hidden = true; $("#deck").hidden = false;
  $("#deck-meta").textContent = `${plan.meta.audience} · rules: ${plan.meta.rules} · freedom: ${plan.meta.freedom} · ${plan.meta.model ?? ""}`;
  $("#deck-goal").textContent = plan.goal; $("#deck-through").textContent = plan.throughline;
  $("#plan-json").textContent = JSON.stringify(plan, null, 2);
  $("#trace-json").textContent = trace?.length ? JSON.stringify(trace, null, 2) : "(no trace — loaded from a saved plan)";
  renderStep();
}

$("#prev").onclick = () => { state.i = Math.max(0, state.i - 1); renderStep(); };
$("#next").onclick = () => { state.i = Math.min(state.plan.steps.length - 1, state.i + 1); renderStep(); };
document.addEventListener("keydown", (e) => { if (!state.plan) return; if (e.key === "ArrowRight") $("#next").click(); if (e.key === "ArrowLeft") $("#prev").click(); });

async function renderStep() {
  const step = state.plan.steps[state.i];
  // Entering a new step resets the view to the step's declared initial filter.
  if (state.i !== state.lastStep) { state.view = { city: "both", yearRange: null, ...(step.view ?? {}) }; state.lastStep = state.i; }
  $("#counter").textContent = `${state.i + 1} / ${state.plan.steps.length}`;
  $("#slide-title").textContent = step.title; $("#slide-text").textContent = step.narrative;
  $("#slide-hint").textContent = step.interaction_hint ?? "";
  renderControls(step.controls ?? []);
  const charts = $("#charts"); charts.innerHTML = ""; charts.className = step.layout === "side-by-side" ? "side-by-side" : "";
  const visible = applyView(rows, state.view);
  for (const p of step.pieces) {
    const fig = document.createElement("figure");
    if (p.ref === "generated") {
      fig.append(await renderGenerated(p.spec, visible));
      fig.insertAdjacentHTML("beforeend", `<figcaption>${p.caption ?? ""} <em>(generated)</em></figcaption>`);
    } else {
      const def = catalog.pieces.find((d) => d.id === p.ref);
      if (def.kind === "image") fig.append(renderImage(catalog.id, def));
      else {
        const defaults = Object.fromEntries(Object.entries(def.params).map(([k, s]) => [k, s.default]));
        fig.append(renderers[p.ref](visible, { ...defaults, ...(p.params ?? {}) }, state.view));
      }
      fig.insertAdjacentHTML("beforeend", `<figcaption>${def.title}${p.params && Object.keys(p.params).length ? ` · ${JSON.stringify(p.params)}` : ""}</figcaption>`);
    }
    charts.append(fig);
  }
}

function renderControls(controls) {
  const c = $("#controls"); c.innerHTML = "";
  const v = state.view;
  if (!controls.length && (v.city !== "both" || v.yearRange)) {
    c.insertAdjacentHTML("beforeend", `<span class="muted">Showing: ${v.city === "both" ? "both cities" : v.city}${v.yearRange ? `, built ${v.yearRange[0]}–${v.yearRange[1]}` : ""}</span>`);
  }
  if (controls.includes("city")) {
    const seg = document.createElement("span"); seg.className = "seg"; seg.append("City: ");
    for (const v of ["both", "SF", "NY"]) {
      const b = document.createElement("button"); b.textContent = v; b.className = state.view.city === v ? "on" : "";
      b.onclick = () => { state.view.city = v; renderStep(); }; seg.append(b);
    }
    c.append(seg);
  }
  if (controls.includes("yearRange")) {
    const [lo, hi] = d3.extent(rows, (d) => d.year_built);
    const cur = state.view.yearRange ?? [lo, hi];
    const wrap = document.createElement("span");
    wrap.innerHTML = `Year built: <input type="range" min="${lo}" max="${hi}" value="${cur[0]}" data-k="0"> <input type="range" min="${lo}" max="${hi}" value="${cur[1]}" data-k="1"> <span class="val">${cur[0]}–${cur[1]}</span>`;
    wrap.querySelectorAll("input").forEach((inp) => inp.oninput = () => {
      const r = [...wrap.querySelectorAll("input")].map((x) => +x.value).sort((a, b) => a - b);
      state.view.yearRange = r; wrap.querySelector(".val").textContent = `${r[0]}–${r[1]}`; renderStep();
    });
    c.append(wrap);
  }
}

init();
