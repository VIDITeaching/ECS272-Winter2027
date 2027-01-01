// Homebuyer route: A Place to Call Home (H0 to H12). Next and Back move between scenes.
import { App, $, $$, question, cityTag, count, budgetBox, onBudget, slider, onSlide, AREAS, stepper, onStep, LONG } from "./core.js";
import { FACTS, CITY, CITIES, matches, usd, area, num, homes_, sum, span } from "./data.js";
import { FAINT, at, clusterLabels, stripGuides, budgetLineY, scatterAxes, limits } from "./parts.js";
import { lateScenes } from "./explore.js";
import { visits, averages, averageQuestion, millions } from "./visits.js";

const app = new App({ route: "buyer", label: "Homebuyer", count: 12 }); // H11 is optional, so it does not count.
const KEY = "housing-story.buyer.v3", START = { budget: 1500000, area: 0, beds: 0, baths: 0, years: null, saved: [], tags: {}, active: null, axis: "year", budgetSet: false, trading: null };
export const S = { ...START };
// v3 starts with no saved homes. Other choices carry over from v2.
const v2 = () => { const { saved, tags, active, ...rest } = JSON.parse(sessionStorage.getItem("housing-story.buyer.v2") ?? "{}"); return rest; };
try { Object.assign(S, JSON.parse(sessionStorage.getItem(KEY)) ?? v2()); } catch { /* start fresh */ }
const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(S)); } catch { /* choices last for this page only */ } };
const set = (part) => { if ("budget" in part && part.budget !== S.budget) S.budgetSet = true; Object.assign(S, part); save(); };
const needs = () => ({ budget: S.budget, area: S.area, beds: S.beds, baths: S.baths });
const crit = () => ({ ...needs(), years: S.years });
const fits = (d, c) => matches(d, { ...c, years: S.years });
const ok = (d) => matches(d, crit());
const tally = (test) => sum(app.homes, test);
const go = (label, id) => `<button type="button" class="go" data-go="${id}">${label} <i aria-hidden="true">→</i></button>`;
const both = () => `${FACTS.all} homes in ${cityTag("sf")} and ${cityTag("ny")}`;
const wants = (c = S) => [`up to ${usd(c.budget)}`, c.area ? `at least ${num(c.area)} sq ft` : "any size", c.beds ? `${c.beds}+ bedrooms` : "any bedrooms", c.baths ? `${c.baths}+ bathrooms` : "any bathrooms", ...(c.years ? [`built ${span(c.years)}`] : [])].join(", ");
const cityRows = (id) => `<div class="tally" ${id}>${CITIES.map((c) => `<div><span>${cityTag(c)}</span><span><strong data-${c}></strong> <span data-${c}-of></span></span></div>`).join("")}</div>`;
const why = (d) => (ok(d) ? "" : question("o4", "Which requirement ruled this out?"));

// Two homes with the same floor area and very different room counts, from the homes still in play.
function twins() {
  const by = new Map(); let best = null, gap = 1;
  for (const d of app.homes) if (d.price <= S.budget && d.area >= S.area) { const l = by.get(d.area) ?? []; for (const e of l) if (Math.abs(e.beds - d.beds) > gap) { gap = Math.abs(e.beds - d.beds); best = e.beds < d.beds ? [e, d] : [d, e]; } l.push(d); by.set(d.area, l); }
  return best;
}

const field = (look) => { const f = app.L.field(); return at(f.pts, f.r, look); };
const TRADES = [
  { id: "budget", title: "Raise the budget by $100,000", make: (c) => ({ ...c, budget: c.budget + 100000 }), can: () => true },
  { id: "area", title: "Accept 200 sq ft less", make: (c) => ({ ...c, area: Math.max(0, c.area - 200) }), can: (c) => c.area > 0, none: "You have not set a minimum size." },
  { id: "beds", title: "Need one fewer bedroom", make: (c) => ({ ...c, beds: c.beds - 1 }), can: (c) => c.beds > 0, none: "You have not asked for a number of bedrooms." },
];
// Compromises take effect as soon as they are checked. S.trading remembers the choices the reader
// arrived with (origin), the numbers the boxes start from (base) and which boxes are checked (on).
const same = (a, b) => ["budget", "area", "beds", "baths"].every((k) => a[k] === b[k]);
const withTrades = (on, base) => TRADES.reduce((c, t) => (on.includes(t.id) && t.can(base) ? t.make(c) : c), base);
const setTrading = (t) => { const now = withTrades(t.on, t.base); set({ ...now, trading: { ...t, now } }); };
// H8 shows its suggestions and its own-number controls in the same space, one at a time.
let pane = "suggest";
const showPane = (p) => {
  $$("[data-view]", p).forEach((b) => b.setAttribute("aria-pressed", b.dataset.view === pane));
  $$("[data-pane]", p).forEach((b) => b.classList.toggle("away", b.dataset.pane !== pane));
};
// A choice changed on another page starts a fresh set of compromises.
const trading = () => { if (!S.trading || !same(S.trading.now, crit())) setTrading({ origin: needs(), base: needs(), on: [] }); return S.trading; };

const tradeText = () => {
  const n = tally((d) => fits(d, trading().origin)).n;
  return `<p>${n ? `${n === 1 ? "One home meets" : `${n} homes meet`} everything you asked for.` : "No home meets everything you asked for."} To see more, something has to give<span class="more">: a little more money, a little less space, or a room you could live without</span>.</p><p class="more">Which of these could you accept? Check one, or combine a few, and watch new homes light up.</p>`;
};

let course = 1; // 1 when the reader is moving forward, -1 when going back.
const forward = () => course > 0 && !app.calm;

const SCENES = [
  { id: "h0", kind: "center", title: "Opening", beats: LONG, drift: 1, repel: true,
    html: () => `<h1>A Place to Call Home</h1><p class="line">${both()}.<br>Which one could be yours?</p><button type="button" class="go" data-go="h1">Begin your search <i aria-hidden="true">→</i></button>`,
    draw(a, { first, dur }) { a.stage.arrange(field(() => ({ o: 0.92 })), { dur: first ? 1000 : dur, stagger: first ? 200 : 0 }); a.stage.guides([]); } },

  { id: "h1", kind: "chart", title: "Where Will You Live?", drift: 0.35, inspect: true,
    head: () => [both(), "Each circle is one home. Point at a circle, or tap it, to see the details."],
    html: () => `<h1>Where Will You Live?</h1><p>You have narrowed it down to two cities, ${cityTag("sf")} and ${cityTag("ny")}. You could be happy in either one. Now you need a home.</p><p>Each dot is one you could consider. The least expensive costs ${usd(FACTS.low)}. The most expensive costs $${num(FACTS.high / 1e6)} million.</p><p>Before you fall in love with one, work out what you can spend.</p>${go("Set a budget", "h2")}`,
    draw(a, { first, dur }) { const c = a.L.clusters(); a.stage.arrange(at(c.pts, c.r, () => ({ o: 0.92 })), { dur: first ? 900 : dur, stagger: first ? 260 : 0 }); a.stage.guides(clusterLabels(a), { enter: first ? 820 : 0 }); } },

  { id: "h2", kind: "center", title: "Let's Talk Money", drift: 0.6,
    html: () => `<h1>Let's Talk Money</h1><p>How much are you willing to spend?</p>${budgetBox(S.budget)}<button type="button" class="go" data-go="h3">Show me what I can afford <i aria-hidden="true">→</i></button>`,
    mount(a, p) { onBudget(p, (v) => set({ budget: v })); $("[data-budget]", p).addEventListener("keydown", (e) => { if (e.key === "Enter") move("h3"); }); },
    draw(a, { dur }) { const c = a.L.clusters(true); a.stage.arrange(at(c.pts, c.r, () => ({ o: a.L.narrow ? 0.2 : 0.26 })), { dur, stagger: 120 }); a.stage.guides([]); } },

  { id: "h3", kind: "chart", title: "What Your Budget Buys", inspect: true, tipExtra: why,
    head: () => ["Home prices in San Francisco and New York", "Homes with similar prices share a row. Faded homes are above your budget."],
    html: () => `<h1>What Your Budget Buys</h1><p>Of the ${FACTS.all} homes you started with, <strong><span data-n></span></strong> are within your budget.</p>${budgetBox(S.budget)}<div><p class="stacked" data-avg></p>${question("n2v", "")}</div><div><p>Fitting your budget is only the start. The same money could get you a much bigger home in one city than in the other.</p>${question("o1", "What does the same money buy in each city?")}</div>${go("Is that enough?", "h4")}`,
    mount(a, p) { onBudget(p, (v) => { set({ budget: v }); a.redraw(300); }); },
    draw(a, { first, dur }) {
      const s = a.L.strips("price"), t = tally((d) => d.price <= S.budget), all = FACTS, p = a.panel;
      const pct = (c) => Math.round((t[c].n / all[c]) * 100);
      count($("[data-n]", p), t.n);
      // Every version of the paragraph holds its space, so the slider stays put while it moves.
      const avg = averages(a.homes), [lo, hi] = avg.ny < avg.sf ? ["ny", "sf"] : ["sf", "ny"], now = S.budget < avg[lo] ? 0 : S.budget < avg[hi] ? 1 : 2;
      $("[data-avg]", p).innerHTML = [
        `The average home costs ${millions(avg.ny)} in New York and ${millions(avg.sf)} in San Francisco. Both are above your budget${t.n ? ", yet some homes still fit" : ""}.`,
        `Your budget is above the average price in ${CITY[lo]}, ${millions(avg[lo])}. In ${CITY[hi]} the average is ${millions(avg[hi])}, yet some homes there still fit.`,
        `Your budget is above the average price in both cities, ${millions(avg.ny)} in New York and ${millions(avg.sf)} in San Francisco. Most homes cost less than that.`,
      ].map((text, i) => `<span${i === now ? "" : " class=\"off\""}>${text}</span>`).join("");
      $('[data-visit="n2v"]', p).textContent = averageQuestion(S.budget, avg);
      const paint = (lit) => at(s.pts, s.r, (d) => ({ o: !lit || d.price <= S.budget ? 0.92 : FAINT }));
      const guides = (withBudget) => [...stripGuides(a, "price", (c) => `${CITY[c]}${withBudget ? (a.L.narrow ? `: ${t[c].n}` : `: ${t[c].n} of ${all[c]}, ${pct(c)}%`) : ""}`), ...(withBudget ? budgetLineY(a, s.y, S.budget) : [])];
      if (!first) { a.stage.arrange(paint(true), { dur }); a.stage.guides(guides(true), { dur: Math.min(dur, 200) }); return; }
      // Settle into prices first, then draw the budget line and let the rest fade.
      a.stage.arrange(paint(false), { dur: 850, stagger: 180 }); a.stage.guides(guides(false), { enter: 420 });
      a.after(1080, () => { a.stage.guides(guides(true), { fade: 420 }); a.stage.arrange(paint(true), { dur: 480 }); });
    } },

  { id: "h4", kind: "center", title: "More Than a Price Tag", drift: 1, repel: true, beats: [230, 900, 1500, 2300],
    html: () => `<h1>But a home is more than a price tag.</h1><p>Think about the life you want to live.</p><p>How much space do you need?<br>Who will be living with you?</p>${go("Look for space", "h5")}`,
    draw(a, { dur }) { a.stage.arrange(field((d) => ({ o: d.price <= S.budget ? 0.8 : 0.05 })), { dur: Math.max(dur, 0) && 900, stagger: 180 }); a.stage.guides([]); } },

  // Going forward, H5 opens on the price columns from H3, then adds floor area. Text keeps pace with the chart.
  { id: "h5", kind: "chart", title: "Room to Live", inspect: true, tipExtra: why,
    get beats() { return forward() ? [0, 230, 2300, 4500, 4900, 5050, 5200] : undefined; },
    head: () => [`Price and floor area of ${FACTS.all} homes`, "Up means more money, right means more space. Each gridline is double the last."],
    html: () => `<h1>Room to Live</h1><p>With your budget, how much space could you get in each city?</p>${slider("area", "Smallest floor area", AREAS, S.area, (v) => (v ? area(v) : "Any size"))}${cityRows("")}<p data-twins></p><div class="asks">${question("o1", "What does the same money buy in each city?")}</div>${go("Count the rooms", "h6")}`,
    mount(a, p) { onSlide(p, "area", AREAS, (v) => (v ? area(v) : "Any size"), (v) => { set({ area: v }); a.redraw(300); }); },
    draw(a, { first, dur }) {
      const s = a.L.scatter(), c = { budget: S.budget, area: S.area }, fits = (d) => d.price <= c.budget && d.area >= c.area, t = tally(fits), p = a.panel, pair = twins();
      for (const k of CITIES) { count($(`[data-${k}]`, p), t[k].n); $(`[data-${k}-of]`, p).textContent = t[k].n === 1 ? "home left" : "homes left"; }
      const words = (n) => (n ? `${n} bedroom${n === 1 ? "" : "s"}` : "no separate bedroom");
      $("[data-twins]", p).innerHTML = pair ? `Look at the two ringed homes. Both have ${num(pair[0].area)} sq ft. One has ${words(pair[0].beds)}, the other has ${words(pair[1].beds)}.` : t.n ? "Two homes with similar floor areas can still have different room counts." : "No home in the sample fits both limits. You can keep going and recover options later.";
      const paint = (rings) => at(s.pts, s.r, (d) => ({ o: fits(d) ? 0.9 : FAINT, ...(rings && pair?.includes(d) ? { ring: 1, r: s.r * 1.45 } : {}) }));
      if (first && forward() && !a.reduced) {
        const f = a.L.strips("price"), all = (g) => at(g.pts, g.r, () => ({ o: 0.92 })), columns = stripGuides(a, "price", (k) => CITY[k]), area = a.L.axis("area", "x", { x: s.x });
        this.opening = true;
        // 1. Every home by price alone. 2. The floor area axis appears. 3. Homes slide sideways to their size.
        a.heading(["Home prices in San Francisco and New York", `All ${FACTS.all} homes. Homes with similar prices share a row.`]);
        a.stage.arrange(all(f), { dur: 850, stagger: 180 }); a.stage.guides(columns, { enter: 420 });
        a.after(2000, () => { a.heading(this.head(a)); a.stage.guides([...columns, ...area], { dur: 300, fade: 500 }); });
        a.after(2800, () => { a.stage.guides(scatterAxes(a), { dur: 300 }); a.stage.arrange(all(s), { dur: 1200, stagger: 300 }); });
        // 4. The reader's limits, then the two homes the text points to.
        a.after(4500, () => { a.stage.guides([...scatterAxes(a), ...limits(a, c)], { dur: 300, fade: 420 }); a.stage.arrange(paint(false), { dur: 480 }); });
        a.after(5300, () => { this.opening = false; a.stage.arrange(paint(true), { dur: 380 }); });
        return;
      }
      // A reader who acts during the opening goes straight to the finished chart.
      const cut = !first && this.opening; this.opening = false; a.heading(this.head(a));
      a.stage.guides([...scatterAxes(a), ...limits(a, c)], { dur: first ? 850 : Math.min(dur, 200), enter: first ? 700 : 0 });
      if (!first) return a.stage.arrange(paint(true), { dur: cut && dur ? 700 : dur });
      a.stage.arrange(paint(false), { dur: 850, stagger: 160 }); a.after(1500, () => a.stage.arrange(paint(true), { dur: 380 }));
    } },

  { id: "h6", kind: "chart", title: "Room for Everyone", inspect: true, tipExtra: why,
    head: () => ["The same homes by bedrooms and bathrooms", "San Francisco is on the left of each box, New York on the right. Faded homes miss a choice."],
    html: () => `<h1>Room for Everyone</h1><p>How many bedrooms and bathrooms do you need?</p><div class="controls">${stepper("beds", "Bedrooms", S.beds, 6)}${stepper("baths", "Bathrooms", S.baths, 6)}</div>${cityRows("")}<p class="caption" data-drop></p><p class="caption">Still in place: <span data-kept></span>.</p>${go("See what is left", "h7")}`,
    mount(a, p) {
      const change = (k) => (v) => { const was = tally(ok).n; set({ [k]: v }); const now = tally(ok).n; $("[data-drop]", p).textContent = now < was ? `That change ruled out ${homes_(was - now)}.` : now > was ? `That change brought back ${homes_(now - was)}.` : "That change made no difference."; a.redraw(300); };
      onStep(p, "beds", () => S.beds, change("beds")); onStep(p, "baths", () => S.baths, change("baths"));
    },
    draw(a, { first, dur }) {
      const b = a.L.rooms(), { F, narrow } = a.L, t = tally(ok), p = a.panel, g = [];
      for (const c of CITIES) { count($(`[data-${c}]`, p), t[c].n); $(`[data-${c}-of]`, p).textContent = t[c].n === 1 ? "home left" : "homes left"; }
      $("[data-kept]", p).textContent = `up to ${usd(S.budget)}, ${S.area ? "at least " + area(S.area) : "any size"}${S.years ? `, built ${span(S.years)}` : ""}`;
      a.stage.arrange(at(b.pts, b.r, (d) => ({ o: ok(d) ? 0.92 : FAINT })), { dur: first ? 850 : dur, stagger: first ? 200 : 0 });
      for (let i = 0; i <= 6; i++) {
        const x = F.x + b.col * i;
        g.push({ key: "col:" + i, type: "line", x1: x, x2: x, y1: F.y, y2: F.y + F.h, cls: "grid" });
        if (i < 6) g.push({ key: "bed:" + i, type: "text", x: x + b.col / 2, y: F.y + F.h + (narrow ? 15 : 24), anchor: "middle", text: i ? (i === 5 ? "5+" : `${i}`) : narrow ? "0" : "Studio", cls: "tick" });
      }
      for (let n = 1; n <= 6; n++) {
        const y = b.edge(n);
        g.push({ key: "row:" + n, type: "line", x1: F.x, x2: F.x + F.w, y1: y, y2: y, cls: n === 1 ? "base" : "grid" });
        if (n < 6) g.push({ key: "bath:" + n, type: "text", x: F.x - (narrow ? 5 : 11), y: y - b.row / 2 + 4, anchor: "end", text: `${n === 5 ? "5+" : n}${narrow ? " ba" : ""}`, cls: "tick" });
      }
      for (const [key, cell] of Object.entries(b.cells)) { const n = cell.filter(ok).length; if (n) g.push({ key: "cell:" + key, type: "text", front: true, x: b.mids[key], y: b.tops[key] - (narrow ? 2 : 5), anchor: "middle", text: num(n), cls: "lab " + key.slice(0, 2) }); }
      g.push({ key: "beds:name", type: "text", x: F.x + F.w / 2, y: F.y + F.h + (narrow ? 31 : 50), anchor: "middle", text: "Bedrooms", cls: "axis" }, { key: "beds:ico", type: "use", href: "#i-beds", x: F.x + F.w / 2 - (narrow ? 53 : 63), y: F.y + F.h + (narrow ? 18 : 34), width: narrow ? 17 : 21, height: narrow ? 17 : 21, cls: "ico" });
      g.push({ key: "baths:ico", type: "use", href: "#i-baths", x: narrow ? F.x - 25 : F.x - 59, y: narrow ? F.y - 17 : F.y + F.h / 2 + 46, width: narrow ? 17 : 21, height: narrow ? 17 : 21, cls: "ico" });
      if (!narrow) g.push({ key: "baths:name", type: "text", x: F.x - 44, y: F.y + F.h / 2, rot: -90, anchor: "middle", text: "Bathrooms", cls: "axis" });
      // Two crossing limits, as on the last chart. Homes above and to the right have enough rooms.
      if (S.beds) { const x = F.x + b.col * Math.min(5, S.beds); g.push({ key: "min:beds", type: "line", front: true, x1: x, x2: x, y1: F.y - (narrow ? 2 : 8), y2: F.y + F.h, cls: "limit" }, { key: "min:beds:t", type: "text", front: true, x: x + 7, y: F.y - (narrow ? 4 : 10), text: `${S.beds}+ bedrooms`, cls: "lab red" }); }
      if (S.baths) { const y = b.edge(Math.min(5, S.baths)), low = S.baths === 1; g.push({ key: "min:baths", type: "line", front: true, x1: F.x, x2: F.x + F.w, y1: y, y2: y, cls: "limit" }, { key: "min:baths:t", type: "text", front: true, x: low ? F.x + F.w - 4 : F.x + 5, y: y - (narrow ? 5 : 8), anchor: low ? "end" : "start", text: `${S.baths}+ bathrooms`, cls: "lab red" }); }
      a.stage.guides(g, { enter: first ? 780 : 0, dur: first ? 700 : 280 });
    } },

  { id: "h7", kind: "center", title: "The Cost of Your Choices", drift: 0.8, beats: [230, 700, 1100, 2700, 3300], inspect: (d) => !ok(d) || true, tipExtra: why,
    html: () => { const n = tally(ok).n; return `<h1>You started with ${FACTS.all} homes.</h1><p class="line">Now you're down to <strong class="big" data-n>${n}</strong></p><p class="caption">Your choices: ${wants()}. Pick any dot to see what ruled it in or out.</p><p class="line">${n ? "What if you changed just one thing?" : "Nothing fits every choice. One change might bring some homes back."}</p><button type="button" class="go" data-go="h8">Try a trade-off <i aria-hidden="true">→</i></button>`; },
    draw(a, { first, dur }) { const n = tally(ok).n, node = $("[data-n]", a.panel); if (first) { node.dataset.v = FACTS.all; count(node, n, 1100); } a.stage.arrange(field((d) => ({ o: ok(d) ? 1 : 0.13 })), { dur: first ? 950 : dur, stagger: 180 }); a.stage.guides([]); } },

  { id: "h8", kind: "chart", title: "What Are You Willing to Trade?", inspect: true, tipExtra: why,
    head: () => ["Homes each compromise adds", "Gold rings mark homes your changes add. Dashed lines show the limits you started with."],
    html: () => `<h1>What Are You Willing to Trade?</h1>${tradeText()}<div class="mixer"><div class="switch" role="group" aria-label="How to change your choices"><button type="button" data-view="suggest">Suggested changes</button><button type="button" data-view="own">Set my own numbers</button></div><div class="panes"><div class="trades" data-pane="suggest" role="group" aria-label="Suggested changes">${TRADES.map((t) => `<label class="trade pick"><input type="checkbox" data-trade="${t.id}"><b>${t.title}</b><em></em><small></small></label>`).join("")}</div><div class="controls" data-controls data-pane="own" role="group" aria-label="Set my own numbers"></div></div></div><div class="result"><p data-status aria-live="polite"></p><p class="caption now" data-now></p></div><div class="acts">${go("Think about age", "h9")}<button type="button" class="alt" data-undo hidden>Undo changes</button></div>${question("o2", "Does building age change the picture?")}`,
    mount(a, p) {
      trading();
      const box = $("[data-controls]", p), own = (part) => { setTrading({ ...S.trading, base: { ...needs(), ...part }, on: [] }); a.redraw(300); };
      const fill = () => {
        box.innerHTML = budgetBox(S.budget) + slider("area", "Smallest floor area", AREAS, S.area, (v) => (v ? area(v) : "Any size")) + stepper("beds", "Bedrooms", S.beds, 6) + stepper("baths", "Bathrooms", S.baths, 6);
        onBudget(box, (v) => own({ budget: v })); onSlide(box, "area", AREAS, (v) => (v ? area(v) : "Any size"), (v) => own({ area: v }));
        onStep(box, "beds", () => S.beds, (v) => own({ beds: v })); onStep(box, "baths", () => S.baths, (v) => own({ baths: v }));
      };
      fill(); showPane(p);
      $$("[data-view]", p).forEach((b) => (b.onclick = () => { pane = b.dataset.view; showPane(p); }));
      $$("[data-trade]", p).forEach((b) => (b.onchange = () => { const t = S.trading, id = b.dataset.trade; setTrading({ ...t, on: b.checked ? [...t.on, id] : t.on.filter((x) => x !== id) }); fill(); a.redraw(420); }));
      $("[data-undo]", p).onclick = () => { const { origin } = S.trading; setTrading({ origin, base: origin, on: [] }); fill(); a.redraw(420); $(`[data-view="${pane}"]`, p).focus({ preventScroll: true }); };
    },
    draw(a, { first, dur }) {
      const p = a.panel, { origin, base, on } = trading(), c = crit(), n = tally(ok).n, was = tally((d) => fits(d, origin)).n, s = a.L.scatter();
      const plus = new Set(a.homes.filter((d) => ok(d) && !fits(d, origin))); let most = 0;
      for (const t of TRADES) {
        // What this box adds, given the other boxes that are checked.
        const box = $(`[data-trade="${t.id}"]`, p), row = box.closest(".trade"), can = t.can(base), others = on.filter((x) => x !== t.id);
        const less = withTrades(others, base), more = withTrades([...others, t.id], base), g = can ? a.homes.filter((d) => fits(d, more) && !fits(d, less)) : [];
        most = Math.max(most, g.length); box.disabled = !can; box.checked = can && on.includes(t.id); row.classList.toggle("off", !can);
        $("em", row).textContent = can ? `+${g.length}` : "";
        $("small", row).textContent = !can ? t.none : g.length ? CITIES.map((k) => [CITY[k], g.filter((d) => d.city === k).length]).filter(([, m]) => m).map(([k, m]) => `${k} +${m}`).join(", ") : "Adds no homes";
      }
      const changed = !same(c, origin), stuck = !n && !most;
      if (stuck && first) { pane = "own"; showPane(p); }
      $("[data-status]", p).innerHTML = `<strong>${homes_(n)}</strong> ${n === 1 ? "fits" : "fit"}${stuck ? ". Try setting your own numbers." : ` your choices${changed ? (n > was ? `, up from ${was}` : n < was ? `, down from ${was}` : ", as before") : ""}.`}`;
      const mark = (k, text) => (c[k] === origin[k] ? text : `<b>${text}</b>`);
      $("[data-now]", p).innerHTML = `Now: ${mark("budget", `up to ${usd(c.budget)}`)}, ${mark("area", c.area ? `${num(c.area)}+ sq ft` : "any size")}, ${mark("beds", c.beds ? `${c.beds}+ beds` : "any beds")}, ${mark("baths", c.baths ? `${c.baths}+ baths` : "any baths")}${S.years ? `, built ${span(S.years)}` : ""}.`;
      $("[data-undo]", p).hidden = !changed;
      a.stage.arrange(at(s.pts, s.r, (d) => ({ o: ok(d) ? 0.92 : 0.08, ...(plus.has(d) ? { ring: 1, r: s.r * 1.4 } : {}), delay: plus.has(d) && !first ? 160 : 0 })), { dur: first ? 850 : dur, stagger: first ? 160 : 0 });
      a.stage.guides([...scatterAxes(a), ...limits(a, c, origin)], { dur: first ? 800 : Math.min(dur, 420), enter: first ? 700 : 0 });
    } },

  ...lateScenes({ S, set, needs, crit, ok, fits, tally, go, why, cityRows, same, move: (id) => move(id) }),
];
// H11 opens only from its own buttons. Next and Back pass it by, and it keeps H10's place on the rail.
const MAIN = SCENES.filter((s) => !s.side).map((s) => s.id);

let here = -1;
const index = (id) => SCENES.findIndex((s) => s.id === id);
function show(i, dir, opts = {}) {
  if (SCENES[i].side && !S.saved.length) { i = index("h10"); history.replaceState({}, "", "#h10"); }
  here = i; course = dir; const s = SCENES[i], step = MAIN.indexOf(s.side ?? s.id);
  app.swap(s, opts); app.play(s, dir); app.progress(step, s.title);
  $(".rail .back").disabled = i === 0; $(".rail .next").disabled = i === SCENES.length - 1;
}
function move(id) {
  const i = index(id); if (i < 0 || i === here || app.visit) return;
  if (SCENES[here].id === "h2" && i > here) set({ budgetSet: true }); // Moving on accepts the budget shown.
  const dir = Math.sign(i - here); history.pushState({}, "", "#" + SCENES[i].id); show(i, dir);
}
app.go = (by) => { const s = SCENES[here], at = MAIN.indexOf(s.side ?? s.id); move(MAIN[s.side && by < 0 ? at : at + by]); };
app.suspend = () => ({ i: here, panel: app.panel?.scrollTop, pinned: app.pinned, focus: document.activeElement?.dataset?.visit });
app.restore = (from) => {
  const go = app.jump; app.jump = null; if (go) { history.replaceState({}, "", "#" + go); return show(index(go), 1); }
  app.calm = true; show(from.i, 1, { focus: false }); app.calm = false; const p = app.panel; p.scrollTop = from.panel ?? 0;
  if (from.pinned) { app.pin(from.pinned); app.after(900, () => app.showTip(from.pinned, true)); }
  ($(`[data-visit="${from.focus}"]`, p) ?? $("h1", p))?.focus({ preventScroll: true });
};
// "Which requirement ruled this home out?" can make its change and show the result in H8.
app.makeTrade = ({ years, ...c }) => { set({ years }); const origin = trading().origin; setTrading({ origin, base: c, on: [] }); app.jump = "h8"; app.closeVisit(); };
app.buyer = { S, crit, ok };
app.visits = visits;

await app.start();
S.saved = S.saved.filter((i) => app.homes[i]); if (S.axis === "beds") S.axis = "rooms"; if (S.budget !== START.budget) S.budgetSet = true;
document.addEventListener("click", (e) => { const b = e.target.closest?.("[data-go]"); if (b) move(b.dataset.go); });
$(".rail .back").onclick = () => app.go(-1); $(".rail .next").onclick = () => app.go(1);
addEventListener("popstate", () => { if (app.visit) return app.closeVisit(true); const i = Math.max(0, index(location.hash.slice(1))); if (i !== here) show(i, Math.sign(i - here)); });
if (history.state?.visit) history.replaceState({}, "");
const first = Math.max(0, index(location.hash.slice(1)));
show(first, 1, { focus: false });
window.story = app;
