// Homebuyer route: A Place to Call Home (H0 to H11). Next and Back move between scenes.
import { App, $, $$, question, cityTag, count, budgetBox, onBudget, slider, onSlide, AREAS, stepper, onStep, LONG } from "./core.js";
import { FACTS, CITY, CITIES, matches, usd, area, num, bedText, bathText, homes_, sum } from "./data.js";
import { FAINT, at, clusterLabels, stripGuides, budgetLineX, scatterAxes, limits } from "./parts.js";
import { visits } from "./visits.js";

const app = new App({ route: "buyer", label: "Homebuyer", count: 12 });
const KEY = "housing-story.buyer.v2", START = { budget: 1500000, area: 0, beds: 0, baths: 0, saved: [], choice: null, sort: "price", seen: [] };
export const S = { ...START };
try { Object.assign(S, JSON.parse(sessionStorage.getItem(KEY) ?? "{}")); } catch { /* start fresh */ }
const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(S)); } catch { /* choices last for this page only */ } };
const set = (part) => { Object.assign(S, part); save(); };
const crit = () => ({ budget: S.budget, area: S.area, beds: S.beds, baths: S.baths });
const ok = (d) => matches(d, crit());
const tally = (test) => sum(app.homes, test);
const go = (label, id) => `<button type="button" class="go" data-go="${id}">${label} <i aria-hidden="true">→</i></button>`;
const wants = (c = S) => [`up to ${usd(c.budget)}`, c.area ? `at least ${num(c.area)} sq ft` : "any size", c.beds ? `${c.beds}+ bedrooms` : "any bedrooms", c.baths ? `${c.baths}+ bathrooms` : "any bathrooms"].join(", ");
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
  { id: "budget", title: "Raise the budget by $100,000", keep: "Keep floor area, bedrooms and bathrooms", make: (c) => ({ ...c, budget: c.budget + 100000 }), can: () => true },
  { id: "area", title: "Accept 200 sq ft less", keep: "Keep budget, bedrooms and bathrooms", make: (c) => ({ ...c, area: Math.max(0, c.area - 200) }), can: (c) => c.area > 0, none: "You have not set a minimum size." },
  { id: "beds", title: "Need one fewer bedroom", keep: "Keep budget, floor area and bathrooms", make: (c) => ({ ...c, beds: c.beds - 1 }), can: (c) => c.beds > 0, none: "You have not asked for a number of bedrooms." },
];
let trade = null, undo = null;
const tradeCrit = () => (trade === "custom" ? S.custom : trade ? TRADES.find((t) => t.id === trade).make(crit()) : crit());
const gained = (c) => app.homes.filter((d) => matches(d, c) && !ok(d));

let zone = null, activeCard = null, arrive = true;
const inZone = (d) => { if (!zone) return true; const p = app.L.scatter().pts[d.id]; return p.x >= zone.x1 && p.x <= zone.x2 && p.y >= zone.y1 && p.y <= zone.y2; };
const SORTS = { price: ["Lowest price", (a, b) => a.price - b.price], area: ["Most space", (a, b) => b.area - a.area], ppsf: ["Lowest price per sq ft", (a, b) => a.ppsf - b.ppsf], year: ["Newest building", (a, b) => b.year - a.year] };

const SCENES = [
  { id: "h0", kind: "center", title: "Opening", beats: LONG, drift: 1, repel: true,
    html: () => `<h1>A Place to Call Home</h1><p class="line">Two cities. ${FACTS.all} homes.<br>Which one could be yours?</p><button type="button" class="go" data-go="h1">Begin your search <i aria-hidden="true">→</i></button>`,
    draw(a, { first, dur }) { a.stage.arrange(field(() => ({ o: 0.92 })), { dur: first ? 1000 : dur, stagger: first ? 200 : 0 }); a.stage.guides([]); } },

  { id: "h1", kind: "chart", title: "Two Cities", drift: 0.35, inspect: true,
    head: () => [`${FACTS.all} homes in two cities`, "Each circle is one home. Point at a circle, or tap it, to see the details."],
    html: () => `<h1>Two Cities</h1><p>Every dot represents a home. Somewhere among them might be yours.</p><p>${cityTag("ny")} is blue and ${cityTag("sf")} is green, all the way through.</p>${go("Set a budget", "h2")}`,
    draw(a, { first, dur }) { const c = a.L.clusters(); a.stage.arrange(at(c.pts, c.r, () => ({ o: 0.92 })), { dur: first ? 900 : dur, stagger: first ? 260 : 0 }); a.stage.guides(clusterLabels(a), { enter: first ? 820 : 0 }); } },

  { id: "h2", kind: "center", title: "Let's Talk Money", drift: 0.6,
    html: () => `<h1>Let's Talk Money</h1><p>How much are you willing to spend?</p>${budgetBox(S.budget)}<button type="button" class="go" data-go="h3">Show me what I can afford <i aria-hidden="true">→</i></button>`,
    mount(a, p) { onBudget(p, (v) => set({ budget: v })); $("[data-budget]", p).addEventListener("keydown", (e) => { if (e.key === "Enter") move("h3"); }); },
    draw(a, { dur }) { const c = a.L.clusters(true); a.stage.arrange(at(c.pts, c.r, () => ({ o: a.L.narrow ? 0.2 : 0.26 })), { dur, stagger: 120 }); a.stage.guides([]); } },

  { id: "h3", kind: "chart", title: "What Your Budget Buys", inspect: true, tipExtra: why,
    head: () => ["Home prices in New York and San Francisco", "Homes stack up where prices are common. Faded homes are above your budget."],
    html: () => `<h1>What Your Budget Buys</h1><p>Of the ${FACTS.all} homes you started with, <strong><span data-n></span></strong> are within your budget.</p>${budgetBox(S.budget)}${cityRows("data-rows")}<div class="asks">${question("n2v", "Why is the average so far above my budget?")}${question("o1", "What does the same money buy in each city?")}</div>${go("Is that enough?", "h4")}`,
    mount(a, p) { onBudget(p, (v) => { set({ budget: v }); a.redraw(300); }); },
    draw(a, { first, dur }) {
      const s = a.L.strips("price"), t = tally((d) => d.price <= S.budget), all = FACTS, p = a.panel;
      const pct = (c) => Math.round((t[c].n / all[c]) * 100);
      count($("[data-n]", p), t.n);
      for (const c of CITIES) { count($(`[data-${c}]`, p), t[c].n); $(`[data-${c}-of]`, p).textContent = `of ${all[c]} (${pct(c)}%)`; }
      const paint = (lit) => at(s.pts, s.r, (d) => ({ o: !lit || d.price <= S.budget ? 0.92 : FAINT }));
      const guides = (withBudget) => [...stripGuides(a, "price", (c) => `${CITY[c]}${withBudget ? `: ${t[c].n} of ${all[c]}, ${pct(c)}%` : ""}`), ...(withBudget ? budgetLineX(a, s.x, S.budget) : [])];
      if (!first) { a.stage.arrange(paint(true), { dur }); a.stage.guides(guides(true), { dur: Math.min(dur, 200) }); return; }
      // Settle into prices first, then draw the budget line and let the rest fade.
      a.stage.arrange(paint(false), { dur: 850, stagger: 180 }); a.stage.guides(guides(false), { enter: 420 });
      a.after(1080, () => { a.stage.guides(guides(true), { fade: 420 }); a.stage.arrange(paint(true), { dur: 480 }); });
    } },

  { id: "h4", kind: "center", title: "More Than a Price Tag", drift: 1, repel: true, beats: [230, 900, 1500, 2300],
    html: () => `<h1>But a home is more than a price tag.</h1><p>Think about the life you want to live.</p><p>How much space do you need?<br>Who will be living with you?</p>${go("Look for space", "h5")}`,
    draw(a, { dur }) { a.stage.arrange(field((d) => ({ o: d.price <= S.budget ? 0.8 : 0.05 })), { dur: Math.max(dur, 0) && 900, stagger: 180 }); a.stage.guides([]); } },

  { id: "h5", kind: "chart", title: "Room to Live", inspect: true, tipExtra: why,
    head: () => [`Price and floor area of ${FACTS.all} homes`, "Right means more space, up means more money. Each gridline is double the last."],
    html: () => `<h1>Room to Live</h1><p>With your budget, how much space could you get in each city?</p>${slider("area", "Smallest floor area", AREAS, S.area, (v) => (v ? area(v) : "Any size"))}${cityRows("")}<p data-twins></p><div class="asks">${question("o1", "What does the same money buy in each city?")}</div>${go("Count the rooms", "h6")}`,
    mount(a, p) { onSlide(p, "area", AREAS, (v) => (v ? area(v) : "Any size"), (v) => { set({ area: v }); a.redraw(300); }); },
    draw(a, { first, dur }) {
      const s = a.L.scatter(), c = { budget: S.budget, area: S.area }, fits = (d) => d.price <= c.budget && d.area >= c.area, t = tally(fits), p = a.panel, pair = twins();
      for (const k of CITIES) { count($(`[data-${k}]`, p), t[k].n); $(`[data-${k}-of]`, p).textContent = t[k].n === 1 ? "home left" : "homes left"; }
      const words = (n) => (n ? `${n} bedroom${n === 1 ? "" : "s"}` : "no separate bedroom");
      $("[data-twins]", p).innerHTML = pair ? `Look at the two ringed homes. Both have ${num(pair[0].area)} sq ft. One has ${words(pair[0].beds)}, the other has ${words(pair[1].beds)}.` : t.n ? "Two homes with similar floor areas can still have different room counts." : "No home in the sample fits both limits. You can keep going and recover options later.";
      const paint = (rings) => at(s.pts, s.r, (d) => ({ o: fits(d) ? 0.9 : FAINT, ...(rings && pair?.includes(d) ? { ring: 1, r: s.r * 1.45 } : {}) }));
      a.stage.guides([...scatterAxes(a), ...limits(a, c)], { dur: first ? 850 : Math.min(dur, 200), enter: first ? 700 : 0 });
      if (!first) return a.stage.arrange(paint(true), { dur });
      a.stage.arrange(paint(false), { dur: 850, stagger: 160 }); a.after(1500, () => a.stage.arrange(paint(true), { dur: 380 }));
    } },

  { id: "h6", kind: "chart", title: "Room for Everyone", inspect: true, tipExtra: why,
    head: () => ["The same homes, grouped by bedrooms", "Bright homes meet all your choices so far. Faded homes miss at least one."],
    html: () => `<h1>Room for Everyone</h1><p>How many bedrooms and bathrooms do you need?</p><div class="controls">${stepper("beds", "Bedrooms", S.beds, 6)}${stepper("baths", "Bathrooms", S.baths, 6)}</div>${cityRows("")}<p class="caption" data-drop></p><p class="caption">Still in place: <span data-kept></span>.</p>${go("See what is left", "h7")}`,
    mount(a, p) {
      const change = (k) => (v) => { const was = tally(ok).n; set({ [k]: v }); const now = tally(ok).n; $("[data-drop]", p).textContent = now < was ? `That change ruled out ${homes_(was - now)}.` : now > was ? `That change brought back ${homes_(now - was)}.` : "That change made no difference."; a.redraw(300); };
      onStep(p, "beds", () => S.beds, change("beds")); onStep(p, "baths", () => S.baths, change("baths"));
    },
    draw(a, { first, dur }) {
      const b = a.L.bedrooms(), { F, narrow } = a.L, t = tally(ok), p = a.panel, g = [];
      for (const c of CITIES) { count($(`[data-${c}]`, p), t[c].n); $(`[data-${c}-of]`, p).textContent = t[c].n === 1 ? "home left" : "homes left"; }
      $("[data-kept]", p).textContent = `up to ${usd(S.budget)}, ${S.area ? "at least " + area(S.area) : "any size"}`;
      a.stage.arrange(at(b.pts, b.r, (d) => ({ o: ok(d) ? 0.92 : FAINT })), { dur: first ? 850 : dur, stagger: first ? 200 : 0 });
      for (let i = 0; i < 6; i++) {
        const x = F.x + b.col * (i + 0.5);
        g.push({ key: "bed:" + i, type: "text", x, y: F.y + F.h + (narrow ? 15 : 24), anchor: "middle", text: i ? (i === 5 ? "5+" : `${i}`) : narrow ? "0" : "Studio", cls: "tick" });
        for (const c of CITIES) { const cell = b.cells[c + i] ?? []; if (cell.length) g.push({ key: `cell:${c}${i}`, type: "text", front: true, x, y: b.tops[c + i] - (narrow ? 4 : 8), anchor: "middle", text: num(cell.filter(ok).length), cls: "lab " + c }); }
      }
      for (const c of CITIES) { g.push({ key: "base:" + c, type: "line", x1: F.x, x2: F.x + F.w, y1: b.base[c], y2: b.base[c], cls: "base" }); g.push({ key: "city:" + c, type: "text", front: true, x: F.x + F.w, anchor: "end", y: b.top[c] + (narrow ? 10 : 14), text: CITY[c], cls: "lab " + c }); }
      g.push({ key: "beds:name", type: "text", x: F.x + F.w / 2, y: F.y + F.h + (narrow ? 31 : 50), anchor: "middle", text: "Bedrooms", cls: "axis" });
      if (S.beds) { const x = F.x + b.col * Math.min(5, S.beds); g.push({ key: "min", type: "line", front: true, x1: x, x2: x, y1: F.y, y2: F.y + F.h, cls: "limit" }, { key: "min:t", type: "text", front: true, x: x + 7, y: F.y - (narrow ? 4 : 8), text: `At least ${S.beds}`, cls: "lab red" }); }
      a.stage.guides(g, { enter: first ? 780 : 0, dur: first ? 700 : 280 });
    } },

  { id: "h7", kind: "center", title: "The Cost of Your Choices", drift: 0.8, beats: [230, 700, 1100, 2700, 3300], inspect: (d) => !ok(d) || true, tipExtra: why,
    html: () => { const n = tally(ok).n; return `<h1>You started with ${FACTS.all} homes.</h1><p class="line">Now you're down to <strong class="big" data-n>${n}</strong></p><p class="caption">Your choices: ${wants()}. Pick any dot to see what ruled it in or out.</p><p class="line">${n ? "What if you changed just one thing?" : "Nothing fits every choice. One change might bring some homes back."}</p><button type="button" class="go" data-go="h8">Try a trade-off <i aria-hidden="true">→</i></button>`; },
    draw(a, { first, dur }) { const n = tally(ok).n, node = $("[data-n]", a.panel); if (first) { node.dataset.v = FACTS.all; count(node, n, 1100); } a.stage.arrange(field((d) => ({ o: ok(d) ? 1 : 0.13 })), { dur: first ? 950 : dur, stagger: 180 }); a.stage.guides([]); } },

  { id: "h8", kind: "chart", title: "What Are You Willing to Trade?", inspect: true, tipExtra: (d) => (matches(d, tradeCrit()) ? "" : why(d)),
    head: () => ["Homes you would gain from one change", "Red rings mark homes you would gain. A dashed line shows your current limit."],
    html: () => `<h1>What Are You Willing to Trade?</h1><p>Which compromise would give you the most new options? Make a guess, then try each one.</p><div class="trades">${TRADES.map((t) => `<button type="button" class="trade" data-trade="${t.id}" aria-pressed="false"><b>${t.title}</b><em></em><small></small></button>`).join("")}</div><p data-status aria-live="polite"></p><div class="acts" data-acts></div><details data-all><summary>Change several choices at once</summary><div class="controls" data-controls></div></details>${question("o2", "Does building age change the picture?")}${go("Meet your options", "h9")}`,
    mount(a, p) {
      $$("[data-trade]", p).forEach((b) => (b.onclick = () => { trade = trade === b.dataset.trade ? null : b.dataset.trade; if (trade && !S.seen.includes(trade)) set({ seen: [...S.seen, trade] }); a.redraw(420); }));
      const box = $("[data-controls]", p), touch = () => { trade = null; undo ??= null; set({ seen: [] }); a.redraw(300); };
      const fill = () => {
        box.innerHTML = budgetBox(S.budget) + slider("area", "Smallest floor area", AREAS, S.area, (v) => (v ? area(v) : "Any size")) + stepper("beds", "Bedrooms", S.beds, 6) + stepper("baths", "Bathrooms", S.baths, 6);
        onBudget(box, (v) => { set({ budget: v }); touch(); }); onSlide(box, "area", AREAS, (v) => (v ? area(v) : "Any size"), (v) => { set({ area: v }); touch(); });
        onStep(box, "beds", () => S.beds, (v) => { set({ beds: v }); touch(); }); onStep(box, "baths", () => S.baths, (v) => { set({ baths: v }); touch(); });
      };
      fill(); this.fill = fill;
      p.addEventListener("click", (e) => {
        const k = e.target.dataset.do; if (!k) return;
        if (k === "apply") { undo = crit(); const c = tradeCrit(); trade = null; set({ ...c, seen: [] }); }
        if (k === "keep") { trade = null; if (undo) { set({ ...undo, seen: [] }); undo = null; } }
        fill(); a.redraw(420);
        $("[data-trade]:not(:disabled)", p)?.focus({ preventScroll: true });
      });
    },
    leave() { trade = null; },
    draw(a, { first, dur }) {
      const p = a.panel, c = tradeCrit(), now = tally(ok), s = a.L.scatter(), plus = trade ? gained(c) : [], set_ = new Set(plus);
      const gains = Object.fromEntries(TRADES.map((t) => [t.id, t.can(crit()) ? gained(t.make(crit())) : null]));
      for (const t of TRADES) {
        const b = $(`[data-trade="${t.id}"]`, p), g = gains[t.id]; b.disabled = !g; b.setAttribute("aria-pressed", trade === t.id);
        $("em", b).textContent = !g ? "" : S.seen.includes(t.id) ? `+${g.length}` : "Preview";
        $("small", b).textContent = !g ? t.none : S.seen.includes(t.id) ? `New York +${g.filter((d) => d.city === "ny").length}, San Francisco +${g.filter((d) => d.city === "sf").length}` : t.keep;
      }
      const stuck = !now.n && TRADES.every((t) => !gains[t.id]?.length);
      if (stuck) $("[data-all]", p).open = true;
      const lost = trade ? app.homes.filter((d) => ok(d) && !matches(d, c)).length : 0;
      $("[data-status]", p).innerHTML = trade ? `<strong>${homes_(now.n)}</strong> now. This change adds <strong>${plus.length}</strong>${lost ? ` and drops ${lost}` : ""}.${plus.length ? " Pick a ringed home to look before you decide." : ""}` : stuck ? "No single change brings a home back. Try changing several choices below." : undo ? `Your choices are updated. <strong>${homes_(now.n)}</strong> now fit.` : `<strong>${homes_(now.n)}</strong> fit your choices now.`;
      $("[data-acts]", p).innerHTML = trade ? `<button type="button" class="go" data-do="apply">Make this change</button><button type="button" class="alt" data-do="keep">Keep my original choices</button>` : undo ? `<button type="button" class="alt" data-do="keep">Go back to my original choices</button>` : "";
      a.stage.arrange(at(s.pts, s.r, (d) => ({ o: ok(d) ? 0.9 : set_.has(d) ? 1 : 0.08, ...(set_.has(d) ? { ring: 1, r: s.r * 1.4 } : {}), delay: set_.has(d) && trade ? 220 : 0 })), { dur: first ? 850 : dur, stagger: first ? 160 : 0 });
      a.stage.guides([...scatterAxes(a), ...limits(a, c, trade ? crit() : null)], { dur: first ? 800 : 420, enter: first ? 700 : 0 });
    } },

  { id: "h9", kind: "chart", cls: "browse", title: "Meet Your Options", inspect: true, tipExtra: (d) => why(d),
    head: (a) => ["Homes that fit your choices", `${a.L.narrow ? "" : "Drag across the chart to narrow the list. "}Pick a circle to find its card.`],
    html: () => `<h1>Meet Your Options</h1><p>Which homes would you like to see in person?</p><div class="browsebar"><span data-showing></span><label>Sort by <select data-sort>${Object.entries(SORTS).map(([k, [n]]) => `<option value="${k}" ${S.sort === k ? "selected" : ""}>${n}</option>`).join("")}</select></label></div><ul class="deck"></ul><ul class="lost" hidden></ul><div class="acts">${go("Compare my shortlist", "h10")}<button type="button" class="alt" data-clear hidden>Clear the chart selection</button></div>${question("n9v", "Do homes higher up cost less per square foot?")}`,
    mount(a, p) {
      $("[data-sort]", p).onchange = (e) => { set({ sort: e.target.value }); this.deck(a, p, true); };
      $("[data-clear]", p).onclick = () => { zone = null; this.deck(a, p); a.redraw(300); };
      const deck = $(".deck", p);
      deck.addEventListener("click", (e) => {
        const li = e.target.closest(".card"); if (!li) return; const id = +li.dataset.id;
        if (e.target.closest(".save")) { set({ saved: S.saved.includes(id) ? S.saved.filter((x) => x !== id) : [...S.saved, id] }); this.marks(p); return; }
        activeCard = id; a.pin(a.homes[id]); a.showTip(a.homes[id], true); this.mark(p); a.redraw(300);
      });
      const over = (e) => { const li = e.target.closest?.(".card"); if (li) { a.ring(a.homes[+li.dataset.id]); a.showTip(a.homes[+li.dataset.id]); } };
      deck.addEventListener("pointerover", over); deck.addEventListener("focusin", over);
      deck.addEventListener("pointerleave", () => { a.ring(a.pinned); a.showTip(a.pinned); });
      this.deck(a, p);
    },
    deck(a, p, flip) {
      const deck = $(".deck", p), old = new Map($$(".card", deck).map((n) => [n.dataset.id, n.getBoundingClientRect().top]));
      const list = a.homes.filter((d) => ok(d) && inZone(d)).sort((x, y) => SORTS[S.sort][1](x, y) || x.id - y.id), all = tally(ok).n;
      $("[data-showing]", p).textContent = zone ? `${list.length} of ${all} homes` : homes_(all); $("[data-clear]", p).hidden = !zone;
      deck.innerHTML = list.map((d) => `<li class="card" data-id="${d.id}"><i class="dot ${d.city}"></i><button type="button" class="open"><strong>${usd(d.price)}</strong><span>${CITY[d.city]}</span><span>${bedText(d.beds)}, ${bathText(d.baths)}, ${area(d.area)}</span></button><button type="button" class="save"></button></li>`).join("") || `<li><p>${all ? "No homes in that part of the chart." : "Nothing fits every choice yet."}</p>${all ? "" : `<button type="button" class="alt" data-go="h8">Go back and change a choice</button>`}</li>`;
      if (flip && !a.reduced) $$(".card", deck).slice(0, 14).forEach((n) => { const y = old.get(n.dataset.id), dy = y == null ? 12 : y - n.getBoundingClientRect().top; n.animate([{ transform: `translateY(${Math.max(-500, Math.min(500, dy))}px)`, opacity: y == null ? 0 : 1 }, { transform: "none", opacity: 1 }], { duration: 420, easing: "cubic-bezier(.2,.7,.2,1)" }); });
      this.marks(p); this.mark(p);
    },
    marks(p) {
      $$(".card", p).forEach((n) => { const on = S.saved.includes(+n.dataset.id), b = $(".save", n); b.setAttribute("aria-pressed", on); b.textContent = on ? "Saved" : "Save"; b.setAttribute("aria-label", `Save the ${CITY[app.homes[+n.dataset.id].city]} home at ${usd(app.homes[+n.dataset.id].price)}`); });
      $(".go", p).firstChild.textContent = S.saved.length ? `Compare my shortlist (${S.saved.length}) ` : "Compare my shortlist ";
      const lost = S.saved.map((i) => app.homes[i]).filter((d) => !ok(d)), box = $(".lost", p); box.hidden = !lost.length;
      box.innerHTML = lost.map((d) => `<li><span>Saved, but no longer fits: ${cityTag(d.city)} at ${usd(d.price)}</span><button type="button" class="ask" data-visit="o4" data-home="${d.id}">What changed?</button></li>`).join("");
    },
    mark(p) { $$(".card", p).forEach((n) => n.classList.toggle("on", +n.dataset.id === activeCard)); },
    pick(d, a) { if (!d || !ok(d)) { activeCard = null; this.mark(a.panel); return a.redraw(200); } if (!inZone(d)) { zone = null; this.deck(a, a.panel); } activeCard = d.id; this.mark(a.panel); $(`.card[data-id="${d.id}"]`, a.panel)?.scrollIntoView({ block: "nearest", behavior: a.reduced ? "auto" : "smooth" }); a.redraw(200); },
    hover(d, a) { $$(".card", a.panel).forEach((n) => n.classList.toggle("on", d ? +n.dataset.id === d.id : +n.dataset.id === activeCard)); },
    brush: { start() {}, move(a, x0, y0, x1, y1) { const { F } = a.L, cx = (v) => Math.max(F.x, Math.min(F.x + F.w, v)), cy = (v) => Math.max(F.y, Math.min(F.y + F.h, v)); zone = { x1: cx(Math.min(x0, x1)), x2: cx(Math.max(x0, x1)), y1: cy(Math.min(y0, y1)), y2: cy(Math.max(y0, y1)) }; a.redraw(0.01); }, end(a) { SCENES[9].deck(a, a.panel); } },
    draw(a, { first, dur }) {
      const s = a.L.scatter(), p = a.panel, { F, narrow } = a.L, big = s.r * (narrow ? 1.5 : 1.45), g = [...scatterAxes(a), ...limits(a, crit())];
      if (first && activeCard != null) { a.pinned = a.homes[activeCard]; a.ring(a.pinned); this.mark(p); }
      if (zone) g.push({ key: "brush", type: "rect", front: true, x: zone.x1, y: zone.y1, width: zone.x2 - zone.x1, height: zone.y2 - zone.y1, cls: "brush" });
      a.stage.guides(g, { dur: first ? 800 : 200, enter: first ? 500 : 0, fade: 120 });
      a.stage.arrange(at(s.pts, big, (d) => (ok(d) ? { o: inZone(d) ? 0.92 : 0.22 } : { o: 0.05, r: s.r * 0.8 })), { dur: first ? 750 : dur });
      if (first && arrive && !a.reduced) {
        arrive = false; // Cards grow out of their own dots the first time they appear.
        $$(".card", p).slice(0, narrow ? 3 : 7).forEach((n, i) => { const b = n.getBoundingClientRect(), q = s.pts[+n.dataset.id], home = a.homes[+n.dataset.id];
          n.animate([{ transform: `translate(${q.x - b.left - 10}px,${q.y - b.top - b.height / 2}px) scale(.06)`, opacity: 0, transformOrigin: "0 50%" }, { opacity: 1, offset: 0.35 }, { transform: "none", opacity: 1, transformOrigin: "0 50%" }], { duration: 760, delay: 620 + i * 70, easing: "cubic-bezier(.3,.6,.2,1)", fill: "backwards" }); });
      }
    } },

  { id: "h10", kind: "center", cls: "compare", title: "Your Shortlist",
    html(a) {
      const list = S.saved.map((i) => a.homes[i]);
      if (!list.length) return `<h1>Your Shortlist</h1><p>You have not saved any homes yet. Save one or two to compare them side by side.</p><button type="button" class="go" data-go="h9">Back to the homes <i aria-hidden="true">→</i></button>`;
      const max = (f) => Math.max(...list.map((d) => d[f]), 1);
      const M = [["Price", "price", usd], ["Floor area", "area", area], ["Bedrooms", "beds", (v) => (v ? num(v) : "Studio")], ["Bathrooms", "baths", num], ["Year built", "year", String], ["Price per sq ft", "ppsf", usd]];
      const bar = (d, f) => (f === "year" ? `<span class="bar year ${d.city}"><i style="left:${((d.year - 1880) / 136) * 100}%"></i></span>` : `<span class="bar ${d.city}"><i style="width:${(d[f] / max(f)) * 100}%"></i></span>`);
      return `<div class="top"><div><h1>Your Shortlist</h1><p>What would you gain or give up by choosing one of these homes?</p></div><button type="button" class="alt" data-go="h9">Back to browsing</button></div>
        <div class="sheet" role="table" aria-label="Saved homes compared"><div class="row names" role="row"><span role="columnheader">Home</span>${M.map(([n]) => `<span role="columnheader">${n}</span>`).join("")}<span role="columnheader"></span></div>
        ${list.map((d) => `<div class="row" role="row" data-id="${d.id}"><div class="who" role="rowheader"><i class="spot"></i><span>${cityTag(d.city)}<br><small>${ok(d) ? "Fits your choices" : "Outside your choices"}</small></span></div>${M.map(([n, f, fmt]) => `<div class="meas" role="cell"><em>${n}</em><strong>${fmt(d[f])}</strong>${bar(d, f)}</div>`).join("")}<div class="pickrow" role="cell"><button type="button" class="go" data-choose="${d.id}">Choose</button><button type="button" class="alt" data-drop="${d.id}" aria-label="Remove the ${CITY[d.city]} home at ${usd(d.price)}">Remove</button></div></div>`).join("")}</div>
        <p class="caption">Bars in a column share one scale that starts at zero. Year built runs from 1880 to 2016.</p>${question("o3", "How can the cheaper home cost more?")}`;
    },
    mount(a, p) {
      p.addEventListener("scroll", () => { if (a.scene === this) a.redraw(0.01); }, { passive: true });
      p.addEventListener("click", (e) => {
        const c = e.target.dataset;
        if (c.choose) { set({ choice: +c.choose }); move("h11"); }
        if (c.drop) { set({ saved: S.saved.filter((x) => x !== +c.drop), choice: S.choice === +c.drop ? null : S.choice }); a.swap(this, { focus: true }); a.redraw(420); }
      });
    },
    draw(a, { first, dur }) {
      const p = a.panel, spots = new Map(), s = a.L.scatter(); // Offsets ignore the entrance animation, so dots land where rows will rest.
      $$(".row[data-id]", p).forEach((row) => { let n = $(".spot", row), x = n.offsetWidth / 2, y = n.offsetHeight / 2; while (n && n !== p) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; } spots.set(+row.dataset.id, { x: x + p.offsetLeft, y: y + p.offsetTop - p.scrollTop }); });
      a.stage.arrange((d) => (spots.has(d.id) ? { ...spots.get(d.id), r: 11, o: 1 } : { ...s.pts[d.id], r: s.r, o: 0 }), { dur: first ? 800 : dur });
      a.stage.guides([]);
    } },

  { id: "h11", kind: "center", title: "A Place to Call Home", drift: 0.9,
    beats: [230, 700, 1500, 2100],
    html(a) {
      const d = S.choice == null ? null : a.homes[S.choice];
      if (!d) return `<h1>A Place to Call Home</h1><p class="line">Two cities. ${FACTS.all} homes.</p><p>You have not chosen one yet. There is no rush.</p><button type="button" class="go" data-go="${S.saved.length ? "h10" : "h9"}">${S.saved.length ? "Open my shortlist" : "Look at the homes"} <i aria-hidden="true">→</i></button>`;
      return `<h1>A Place to Call Home</h1><p class="line">Two cities. ${FACTS.all} homes.</p><p class="line"><strong>And one you chose.</strong></p><p>${CITY[d.city]}, ${usd(d.price)}. ${bedText(d.beds)}, ${bathText(d.baths)}, ${area(d.area)}, built ${d.year}.</p><div class="acts"><button type="button" class="go" data-go="h10">Revisit my shortlist</button><a class="alt" href="news.html">Read the reporter's story</a></div>`;
    },
    draw(a, { first, dur }) {
      const f = a.L.field(), c = S.choice, chosen = c != null, edge = a.L.narrow ? 30 : 60;
      // The chosen home keeps its place in the opening field, nudged only if a house would not fit.
      const p = chosen && { x: Math.max(edge, Math.min(a.w - edge, f.pts[c].x)), y: Math.max(edge, Math.min(a.h - edge, f.pts[c].y)) };
      a.stage.arrange(field((d) => ({ ...(d.id === c ? p : {}),  o: d.id === c ? 1 : chosen ? 0.14 : 0.5, r: d.id === c ? f.r * 1.7 : f.r, hold: d.id === c })), { dur: first ? 1000 : dur, stagger: first ? 200 : 0 });
      a.stage.guides([]);
      if (!chosen) return;
      const d = a.homes[c], grown = a.L.narrow ? 15 : 22, hide = () => { const m = a.stage.marks[c]; m.cur.o = 0; m.to.o = 0; m.from.o = 0; m.live = false; m.dirty = true; a.stage.wake(); if (a.reduced) a.stage.render(performance.now()); };
      const build = (ms) => { a.house.show(d.city, p.x, p.y, f.r * 1.7, grown, ms); hide(); };
      if (first) a.after(1550, () => build(850)); else build(0);
    },
    leave(a) { if (S.choice != null) { const m = a.stage.marks[S.choice]; m.cur.o = 1; m.dirty = true; } } },
];

let here = -1;
const index = (id) => SCENES.findIndex((s) => s.id === id);
function show(i, dir, opts = {}) {
  here = i; const s = SCENES[i];
  app.swap(s, opts); app.play(s, dir); app.progress(i, s.title); document.title = `${s.title} · A Place to Call Home`;
  $(".rail .back").disabled = i === 0; $(".rail .next").disabled = i === SCENES.length - 1;
}
function move(id) {
  const i = typeof id === "number" ? id : index(id); if (i < 0 || i >= SCENES.length || i === here || app.visit) return;
  const dir = Math.sign(i - here); history.pushState({}, "", "#" + SCENES[i].id); show(i, dir);
}
app.go = (by) => move(here + by);
app.suspend = () => ({ i: here, deck: $(".deck", app.panel)?.scrollTop, panel: app.panel?.scrollTop, pinned: app.pinned, trade, open: $("[data-all]", app.panel)?.open, focus: document.activeElement?.dataset?.visit });
app.restore = (from) => {
  const go = app.jump; app.jump = null; if (go) { history.replaceState({}, "", "#" + go); return show(index(go), 1); }
  show(from.i, 1, { focus: false }); trade = from.trade; const p = app.panel;
  if ($("[data-all]", p)) $("[data-all]", p).open = !!from.open;
  if ($(".deck", p)) $(".deck", p).scrollTop = from.deck; p.scrollTop = from.panel ?? 0;
  if (from.pinned) { app.pin(from.pinned); app.after(900, () => app.showTip(from.pinned, true)); }
  if (trade) app.redraw(700);
  ($(`[data-visit="${from.focus}"]`, p) ?? $("h1", p))?.focus({ preventScroll: true });
};
// H8 can open with a set of changes from "Which requirement ruled this home out?"
app.previewTrade = (c) => { set({ custom: c }); app.jump = "h8"; app.pendingTrade = true; app.closeVisit(); };
app.onvisit = (open) => { if (!open && app.pendingTrade) { app.pendingTrade = false; trade = "custom"; app.redraw(700); } };
app.buyer = { S, crit, ok };
app.visits = visits;
app.questions = () => {
  const all = { n2v: "Why is the average so far above my budget?", o1: "What does the same money buy?", o2: "Does building age change the picture?", o3: "How can the cheaper home cost more?", n9v: "Do homes higher up cost less per square foot?", o6: "Which homes are missing from this sample?" };
  const first = { h3: ["n2v", "o1"], h5: ["o1"], h8: ["o2"], h9: ["o2", "o3", "n9v"], h10: ["o3"], h7: ["o6"] }[SCENES[here]?.id] ?? [];
  return [...new Set([...first, ...Object.keys(all)])].map((k) => [k, all[k]]);
};

await app.start();
S.saved = S.saved.filter((i) => app.homes[i]); if (S.choice != null && !app.homes[S.choice]) S.choice = null;
document.addEventListener("click", (e) => { const b = e.target.closest?.("[data-go]"); if (b) move(b.dataset.go); });
$(".rail .back").onclick = () => app.go(-1); $(".rail .next").onclick = () => app.go(1);
addEventListener("popstate", () => { if (app.visit) return app.closeVisit(true); const i = Math.max(0, index(location.hash.slice(1))); if (i !== here) show(i, Math.sign(i - here)); });
if (history.state?.visit) history.replaceState({}, "");
const first = Math.max(0, index(location.hash.slice(1)));
show(first, 1, { focus: false });
window.story = app;
