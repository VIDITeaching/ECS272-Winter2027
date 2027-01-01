// The second half of the news story: the hub (N7), three optional branches, the summary (N8) and the
// ending (N9). Every figure in the copy is worked out here from the rows in the file.
import { $, $$, question, slider, onSlide, icon } from "./core.js";
import { FACTS, CITY, CITIES, ERAS, SIZE_BANDS, DECADES, erasFrom, usd, num, area, homes_, sum, median } from "./data.js";
import { at, stripGuides, centers, scatterAxes, windowGuides, rowGuides, roomGrid, clusterLabels, decadeGuides, gapZone } from "./parts.js";
import { elevationPair } from "./visits.js";
import { journey } from "./journey.js";

export const ENOUGH = 10; // Homes needed in each city before a median is quoted.
const WORDS = ["no", "one", "two", "three", "four", "five"];
const word = (n) => WORDS[n] ?? String(n);
const LO = 1000, RANGES = [500, 1000, 1500, 2000, 2500, 3000], STARTS = [...Array(26)].map((_, i) => 500 + i * 100);
const BEDS = [0, 1, 2, 3, 4, 5], BATHS = [1, 1.5, 2, 2.5, 3, 3.5, 4];
const sizes = (lo) => `${num(lo)}–${num(lo + 499)} sq ft`, sizeText = (lo) => `${num(lo)} to ${num(lo + 499)} square feet`;
const inSize = (lo) => (d) => d.area >= lo && d.area < lo + 500;
const list = (a) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a.at(-1)}`);
const more = (g) => `${usd(Math.abs(g))} ${g < 0 ? "less" : "more"}`;

export const TITLES = { age: "Building age", rooms: "Rooms", ground: "Geography" };
const ASK = { age: "Does the age of a building matter?", rooms: "Are we comparing similar living spaces?", ground: "Could geography play a role?" };

export function investigation({ app, field, sideLabels, sizeScene }) {
  const HOMES = app.homes, solid = (t) => CITIES.every((c) => t[c].n >= ENOUGH), gapOf = (t) => t.ny.median - t.sf.median;
  const cityName = (c) => CITY[c];

  /* Findings */
  const usual = { beds: 2, baths: 2, lo: LO }, same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const fits = (q) => (d) => d.beds === q.beds && d.baths === q.baths && inSize(q.lo)(d);
  const layout = (q) => { const bath = Number.isInteger(q.baths) ? word(q.baths) : q.baths; return q.beds ? `${word(q.beds)}-bedroom, ${bath}-bathroom homes` : `${bath}-bathroom studios`; };
  const twin = (q) => { const t = sum(HOMES, fits(q)), all = sum(HOMES, inSize(q.lo)); return { t, ok: solid(t), gap: gapOf(t), all: gapOf(all) }; };
  // Exact layouts with enough homes in both cities.
  const ready = RANGES.flatMap((lo) => BEDS.flatMap((beds) => BATHS.map((baths) => ({ beds, baths, lo })))).filter((q) => twin(q).ok);
  const built = ([a, b]) => (a === 0 ? `before ${b}` : b === Infinity ? `in ${a} or later` : `from ${a} to ${b - 1}`);
  const byEra = (bands) => {
    const rows = bands.map((b) => { const t = sum(HOMES, (d) => d.year >= b[0] && d.year < b[1], "ppsf"); return { b, t, ok: solid(t), gap: gapOf(t) }; });
    const good = rows.filter((r) => r.ok), up = good.filter((r) => r.gap > 0), by = [...good].sort((x, y) => x.gap - y.gap);
    return { rows, good, up, least: by[0], most: by.at(-1), every: up.length === good.length };
  };
  const eraTotals = ERAS.map((b) => ({ b, t: sum(HOMES, (d) => d.year >= b[0] && d.year < b[1]), a: sum(HOMES, (d) => d.year >= b[0] && d.year < b[1], "area") }));
  const dearer = eraTotals.find((r) => r.t.sf.median > r.t.ny.median && r.a.sf.median > r.a.ny.median);
  const all = sum(HOMES, inSize(LO)), low = (d) => inSize(LO)(d) && d.elev < 20, level = sum(HOMES, low), shared = SIZE_BANDS.map(([a, b]) => sum(HOMES, (d) => d.area >= a && d.area < b)).filter((t) => t.ny.n && t.sf.n);
  const top = Math.max(...HOMES.filter((d) => d.city === "ny").map((d) => d.elev)), peak = Math.max(...HOMES.map((d) => d.elev));

  /* Pictures. The hub previews, the branches and the summary draw from the same set. */
  const priceStrips = (test, late = 0, shade = false) => (a, { first, dur }) => {
    const s = a.L.strips("price"), t = sum(a.homes, test), shown = CITIES.filter((c) => t[c].n >= ENOUGH);
    a.stage.arrange(at(s.pts, s.r, (d) => ({ o: test(d) ? 0.92 : 0.1 })), { dur: first ? 850 : dur, stagger: first ? 140 : 0 });
    const mids = centers(a, "price", { ny: t.ny.median ?? 1e6, sf: t.sf.median ?? 1e6 }, "Median", usd).filter((g) => shown.some((c) => g.key.startsWith("mid:" + c)));
    a.stage.guides([...stripGuides(a, "price", (c) => `${CITY[c]}: ${homes_(t[c].n)}`), ...mids, ...(shade && shown.length === 2 ? gapZone(a, { ny: t.ny.median, sf: t.sf.median }, first ? 500 : 0) : [])], { dur: first ? 750 : dur, enter: first ? 450 + late : 0 });
  };
  let years = [1940, 1980], q = { ...usual };
  const see = {
    gap: { head: () => [`<span class="gap">The gap</span> that remains`, "Each circle is one home. Each gridline is double the last."], draw: priceStrips(inSize(LO), 0, true) },
    size: { head: () => sizeScene().head(app), draw: (a, o) => sizeScene().draw(a, o) },
    // Every home joins the others from its city and decade, so each circle on the lines is a group of homes.
    decades: { head: () => ["Median price by decade built", "Each circle gathers one decade's homes at their median price. Bigger circles hold more homes."],
      draw(a, { first, dur }) {
        const D = a.L.decades();
        a.stage.arrange((d) => ({ ...D.pts[d.id], o: 1 }), { dur: first ? 1000 : dur, stagger: first ? 260 : 0 });
        a.stage.guides(decadeGuides(a, first ? 750 : 0), { dur: first ? 800 : dur, enter: first ? 300 : 0 });
      } },
    eras: { head: () => ["Price per square foot by construction period", "Large circles are medians, with home counts in brackets. Small circles are homes."],
      draw(a, { first, dur }, bands = ERAS) {
        const R = a.L.rows("era", 1, bands);
        a.stage.arrange(at(R.pts, R.r, () => ({ o: 0.34 })), { dur: first ? 900 : dur, stagger: first ? 160 : 0 });
        a.stage.guides(rowGuides(a, "era", () => true, { late: first ? 450 : 0, bands, title: a.L.narrow ? "Median price per square foot" : "Median price per square foot. Each gridline is double the last." }), { dur: first ? 800 : dur, enter: first ? 400 : 0 });
      } },
    grid: { head: () => ["Rooms in homes of 1,000 to 1,499 sq ft", "New York is on the left of each box, San Francisco on the right. Half bathrooms round down."],
      draw(a, { first, dur }) {
        const b = a.L.rooms(LO);
        a.stage.arrange(at(b.pts, b.r, (d) => ({ o: inSize(LO)(d) ? 0.92 : 0.09 })), { dur: first ? 900 : dur, stagger: first ? 160 : 0 });
        a.stage.guides(roomGrid(a, b, inSize(LO)), { dur: first ? 800 : dur, enter: first ? 450 : 0 });
      } },
    twins: { head: () => ["Prices of homes with the same size and rooms", "Bright circles match on size, bedrooms and bathrooms. Each gridline is double the last."], draw: priceStrips(fits(usual), 0, true) },
    heights: { head: () => [`Elevation of the ground under ${FACTS.all} homes`, "Height is elevation in meters. Sideways spread only separates the circles. This is not a map."],
      draw(a, { first, dur }) { const e = a.L.elevation(); a.stage.arrange(at(e.pts, e.r, () => ({ o: 0.92 })), { dur: first ? 900 : dur }); a.stage.guides([...heightAxis(a), ...heightLine(a)], { dur, enter: first ? 500 : 0 }); } },
    hills: { head: () => ["San Francisco homes by elevation", "Left: price per square foot. Right: median total price, on its own scale."], draw: (a, o) => elevationPair(a, o, true) },
    level: { head: () => ["Homes of similar size, on low ground", `${level.ny.n} New York and ${level.sf.n} San Francisco homes of 1,000 to 1,499 sq ft, all below 20 meters.`],
      draw(a, { first, dur }) {
        const s = a.L.scatter(), wide = inSize(LO);
        const paint = (test) => at(s.pts, s.r, (d) => ({ o: test(d) ? 0.92 : wide(d) ? 0.2 : 0.07 })), g = (test) => [...scatterAxes(a), ...windowGuides(a, LO, LO + 500, test, { gap: true })];
        if (!first) { a.stage.arrange(paint(low), { dur }); return a.stage.guides(g(low), { dur }); }
        a.stage.arrange(paint(wide), { dur: 900, stagger: 160 }); a.stage.guides(g(wide), { dur: 850, enter: 700 });
        a.after(1500, () => { a.stage.arrange(paint(low), { dur: 480 }); a.stage.guides(g(low), { dur: 650 }); });
      } },
    cities: { head: () => [`${FACTS.all} homes in New York and San Francisco`, "Each circle is one home."],
      draw(a, { first, dur }) { const c = a.L.clusters(); a.stage.arrange(at(c.pts, c.r, () => ({ o: 0.85 })), { dur: first ? 950 : dur, stagger: first ? 160 : 0 }); a.stage.guides(clusterLabels(a), { enter: first ? 600 : 0 }); } },
  };
  const heightAxis = (a) => {
    const e = a.L.elevation(), { F, narrow } = a.L, g = [];
    for (const v of [0, 50, 100, 150, 200]) g.push({ key: "elev:" + v, type: "line", x1: F.x, x2: F.x + F.w, y1: e.y(v), y2: e.y(v), cls: v ? "grid" : "base" }, { key: `elev:${v}:t`, type: "text", x: F.x - (narrow ? 5 : 11), y: e.y(v) + 4, anchor: "end", text: narrow && v === 200 ? "200 m" : v, cls: "tick" });
    if (!narrow) g.push({ key: "elev:name", type: "text", x: F.x - 44, y: F.y + F.h / 2, rot: -90, anchor: "middle", text: "Elevation in meters", cls: "axis" });
    for (const c of CITIES) g.push({ key: "city:" + c, type: "text", front: true, x: e.mid[c], y: F.y + F.h + (narrow ? 18 : 28), anchor: "middle", text: CITY[c], cls: "lab " + c });
    return g;
  };
  const heightLine = (a) => { const e = a.L.elevation(), { F } = a.L, y = e.y(FACTS.nyTop) - e.r * 2; return [{ key: "ref", type: "line", front: true, x1: F.x, x2: F.x + F.w, y1: y, y2: y, cls: "limit" }, { key: "ref:t", type: "text", front: true, x: F.x + 4, y: y - 9, text: `Highest New York home, ${FACTS.nyTop} m`, cls: "lab red" }]; };
  const PREVIEW = { age: "decades", rooms: "grid", ground: "heights" };

  /* One-line findings, shown in the hub under a question the reader has finished. */
  const era = byEra(ERAS), pair = twin(usual), others = ready.filter((x) => !same(x, usual)).map(twin);
  const stays = others.filter((o) => o.gap > 0);
  const said = {
    age: era.every ? "It doesn't explain the gap, because New York costs more even among homes from the same period." : `It explains only part of the gap, because New York still costs more in ${word(era.up.length)} of ${word(era.good.length)} periods.`,
    rooms: `It doesn't explain the gap, because homes with the same size and rooms are still ${usd(pair.gap)} apart.`,
    ground: `It doesn't explain the gap, because homes on low ground are still ${usd(gapOf(level))} apart.`,
  };
  // The last scene of a branch: the reader's question, a plain answer, the reason, and the gap before and after.
  const answer = (k, says, why, figure, of) => `<p class="asked">${ASK[k]}</p><h1>${says}</h1><p>${why}</p><p class="figure"><strong>${figure}</strong> ${of}</p>${choices}`;
  const shift = (from, to) => `${usd(from)} <span aria-hidden="true">→</span><span class="sr"> to </span> <span class="gap">${usd(to)}</span>`;
  const choices = `<div class="acts" data-choices><button type="button" class="go" data-to="n7">Explore another explanation</button><button type="button" class="alt" data-to="n8">See what we've learned</button></div>`;

  /* N7 */
  let shown = null, wait = 0;
  const hub = { n: 7, kind: "chart", title: "What Else Could Explain the Gap?", rail: "What else?", inspect: () => shown !== "age", beats: [230, 520, 900, 1150, 1400], cls: "hub",
    head: () => see[shown ? PREVIEW[shown] : "gap"].head(app),
    html: () => `<h1>What Else Could Explain <span class="gap">the Gap</span>?</h1><p>We've accounted for the most expensive homes and compared homes of similar size. Yet the price difference remains.</p><p data-about>Take homes of 1,000 to 1,499 square feet, the bright circles in the chart. A typical one still costs <strong class="gap">${usd(gapOf(all))} more</strong> in New York.</p><div class="inquiry">${journey.sequence().map((k) => `<button type="button" data-branch="${k}"><span class="q">${ASK[k]}</span><span class="said" data-said></span></button>`).join("")}</div><button type="button" class="alt" data-to="n8">Go straight to what we've learned</button>`,
    mount(a, p) {
      const look = (k, ms) => { clearTimeout(wait); wait = setTimeout(() => { if (a.scene !== this || shown === k) return; shown = k; a.cancel(); a.pin(null); a.showTip(null); a.heading(this.head(a)); this.about(); this.picture(a, { first: true, dur: 800 }); }, ms); };
      $$("[data-branch]", p).forEach((b) => {
        const k = b.dataset.branch;
        b.addEventListener("pointerenter", (e) => { if (e.pointerType !== "touch") look(k, 140); });
        b.addEventListener("pointerleave", (e) => { if (e.pointerType !== "touch") look(null, 420); });
        b.addEventListener("focus", () => { if (b.matches(":focus-visible")) look(k, 60); });
        b.addEventListener("blur", () => look(null, 420));
      });
    },
    renew(p) {
      for (const b of $$("[data-branch]", p)) {
        const k = b.dataset.branch, done = journey.done(k), begun = journey.started(k);
        b.classList.toggle("known", done); $("[data-said]", b).textContent = done ? said[k] : begun ? "Pick up where you left off." : "";
      }
    },
    picture: (a, o) => see[shown ? PREVIEW[shown] : "gap"].draw(a, o),
    // The sentence about bright circles steps back while the chart previews something else.
    about() { $("[data-about]", this.el).classList.toggle("aside", !!shown); },
    leave() { clearTimeout(wait); shown = null; this.about(); },
    draw(a, o) { this.picture(a, o); } };

  /* Branch A */
  const decades = DECADES.map(([a, b, name]) => { const t = sum(HOMES, (d) => d.year >= a && d.year < b); return { a, name, t, gap: gapOf(t) }; });
  const newer = decades.filter((d) => d.a >= 1980), older = decades.filter((d) => d.a < 1980), widest = decades.reduce((m, d) => (d.gap > m.gap ? d : m));
  const eraText = (r) => {
    if (!r.good.length) return "None of these periods has enough homes in both cities to compare.";
    const where = r.every ? (r.good.length === 1 ? "in the one period we can compare" : r.good.length === 2 ? "in both periods we can compare" : `in all ${word(r.good.length)} periods`) : `in ${word(r.up.length)} of the ${word(r.good.length)} periods we can compare`;
    return `Per square foot, New York costs more ${where}.${r.good.length > 1 ? ` The gap goes from <strong class="gap">${usd(r.least.gap)}</strong> for homes built ${built(r.least.b)} to <strong class="gap">${usd(r.most.gap)}</strong> for those built ${built(r.most.b)}.` : ""}`;
  };
  const age = [
    { id: "a1", title: "Prices, decade by decade", head: see.decades.head, draw: see.decades.draw,
      html: () => `<h1>Prices, Decade by Decade</h1><p>If building age explained <span class="gap">the gap</span>, homes from the same decade should cost about the same in both cities.</p><p>${older.some((d) => d.gap > 0) && older.some((d) => d.gap < 0) ? "Before 1980, neither city is always more expensive. " : ""}${newer.every((d) => d.gap > 0) ? "From the 1980s on, New York costs more in every decade. " : ""}For homes built in the ${widest.name}, the gap reaches <strong class="gap">${usd(widest.gap)}</strong>.</p>` },
    { id: "a2", title: "Homes from the same era", inspect: true, head: see.eras.head,
      html: () => `<h1>Homes from the Same Era</h1><p data-finding></p><div class="controls">${slider("d1", "Older homes were built before", [1900, 1910, 1920, 1930, 1940, 1950], years[0], String)}${slider("d2", "Newer homes were built from", [1960, 1970, 1980, 1990, 2000], years[1], String)}</div><p class="caption" data-note></p>`,
      mount(a, p) {
        const set = [onSlide(p, "d1", [1900, 1910, 1920, 1930, 1940, 1950], String, (v) => { years = [v, years[1]]; a.redraw(450); }), onSlide(p, "d2", [1960, 1970, 1980, 1990, 2000], String, (v) => { years = [years[0], v]; a.redraw(450); })];
        $$("input", p).forEach((i) => i.addEventListener("change", () => journey.compare("age", { years })));
        const kept = journey.chosen("age"); if (kept) { years = kept.years; set.forEach((f, i) => f(years[i])); }
      },
      draw(a, o) {
        const bands = erasFrom(...years), r = byEra(bands), small = r.rows.filter((x) => !x.ok).map((x) => built(x.b));
        $("[data-finding]", this.el).innerHTML = eraText(r);
        const n = $("[data-note]", this.el); n.hidden = !small.length; n.textContent = small.length ? `Fewer than ${ENOUGH} homes in one city were built ${list(small)}. Treat that median with care.` : "";
        see.eras.draw(a, o, bands);
      } },
    { id: "a3", title: "What building age tells us", inspect: true, end: true, head: see.eras.head, draw: see.eras.draw,
      html: () => answer("age", era.every ? "Building age doesn't explain the gap." : "Building age explains only part of it.", era.every ? "That's because homes built in the same period still cost more in New York, whether they are old or new." : `New York still costs more in ${word(era.up.length)} of ${word(era.good.length)} periods.`, `<span class="gap">${usd(era.least.gap)} to ${usd(era.most.gap)}</span>`, "more per square foot in New York, depending on the period. If age were the reason, this would be close to zero.") },
  ];

  /* Branch B */
  const beds3 = (c) => HOMES.filter((d) => d.city === c && inSize(LO)(d) && d.beds >= 3).length;
  const rooms = [
    { id: "b1", title: "Same size, different layouts", inspect: true, head: see.grid.head, draw: see.grid.draw,
      html: () => `<h1>Same Size, Different Layouts</h1><p>A thousand square feet could mean a spacious one-bedroom apartment or a compact three-bedroom home.</p><p>In San Francisco, <strong>${beds3("sf")} of ${all.sf.n}</strong> homes this size have three or more bedrooms. In New York, only <strong>${beds3("ny")} of ${all.ny.n}</strong> do.</p>` },
    { id: "b2", title: "A closer comparison", inspect: true, head: see.twins.head, cls: "closer",
      html: () => `<h1>A Closer Comparison</h1><p data-finding></p><div class="controls">${[["beds", "Bedrooms"], ["baths", "Bathrooms"]].map(([k, n]) => `<div class="stepper" data-pick="${k}" role="group" aria-label="${n}, exact number"><span>${icon(k)}${n}</span><button type="button" data-by="-1" aria-label="Fewer ${n.toLowerCase()}">−</button><output aria-live="polite"></output><button type="button" data-by="1" aria-label="More ${n.toLowerCase()}">+</button></div>`).join("")}${slider("lo", "Floor area", STARTS, q.lo, sizes)}</div><p class="caption tries">Other layouts we can compare: ${ready.map((x, i) => `<button type="button" class="alt" data-try="${i}">${x.beds ? `${x.beds} bed` : "studio"}, ${x.baths} bath, ${sizes(x.lo)}</button>`).join(" ")}</p>`,
      mount(a, p) {
        const kept = journey.chosen("rooms"); if (kept) q = { ...kept };
        const note = () => journey.compare("rooms", { beds: q.beds, baths: q.baths, lo: q.lo });
        this.slide = onSlide(p, "lo", STARTS, sizes, (v) => { q = { ...q, lo: v }; a.redraw(350); }); $("input", p).addEventListener("change", note);
        for (const [k, vals] of [["beds", BEDS], ["baths", BATHS]]) $$(`[data-pick=${k}] button`, p).forEach((b) => (b.onclick = () => { q = { ...q, [k]: vals[Math.max(0, Math.min(vals.length - 1, vals.indexOf(q[k]) + +b.dataset.by))] }; note(); a.redraw(450); }));
        $$("[data-try]", p).forEach((b) => (b.onclick = () => { q = { ...ready[+b.dataset.try] }; note(); a.redraw(600); }));
      },
      draw(a, o) {
        const p = this.el, r = twin(q), none = CITIES.filter((c) => !r.t[c].n);
        this.slide(q.lo);
        for (const [k, vals] of [["beds", BEDS], ["baths", BATHS]]) { const b = $(`[data-pick=${k}]`, p), [less, plus] = $$("button", b); $("output", b).textContent = k === "beds" && !q.beds ? "Studio" : q[k]; less.disabled = q[k] === vals[0]; plus.disabled = q[k] === vals.at(-1); }
        $$("[data-try]", p).forEach((b) => b.setAttribute("aria-pressed", same(ready[+b.dataset.try], { beds: q.beds, baths: q.baths, lo: q.lo })));
        const kind = `${layout(q)} of ${sizeText(q.lo)}`;
        $("[data-finding]", p).innerHTML = r.ok ? `Among ${kind}, a typical New York home costs <strong class="gap">${more(r.gap)}</strong>. Before matching the rooms, it was ${more(r.all)}.`
          : none.length ? `The sample has no ${kind} in ${list(none.map(cityName))}, so there is nothing to compare.` : `Too few ${kind} match in ${list(CITIES.filter((c) => r.t[c].n < ENOUGH).map(cityName))} to say anything reliable about the gap.`;
        priceStrips(fits(q), 0, true)(a, o);
      } },
    { id: "b3", title: "What the rooms tell us", inspect: true, end: true, head: see.twins.head, draw: see.twins.draw,
      html: () => answer("rooms", pair.gap > 0 ? "The rooms don't explain the gap." : "The rooms explain the gap.", pair.gap > 0 ? "That's because homes with the same size, bedrooms and bathrooms still cost much more in New York." : "Once the rooms match, New York no longer costs more.", shift(pair.all, pair.gap), "The gap before and after matching the rooms, for two-bedroom, two-bathroom homes of 1,000 to 1,499 square feet.") },
  ];

  /* Branch C */
  const sfOnly = (d) => d.city === "sf";
  const ground = [
    { id: "c1", title: "Two cities at different heights", inspect: true, beats: [230, 480, 2700, 3000], head: see.heights.head,
      html: () => `<h1>Two Cities at Different Heights</h1><p>A home's location can matter as much as what lies inside it. San Francisco is known for its hills. Could elevation be part of the story?</p><p>Above ${top} meters, every home in the sample is in San Francisco.</p>`,
      draw(a, { first, dur, dir }) {
        const e = a.L.elevation(), rise = at(e.pts, e.r, () => ({ o: 0.92 })), g = heightAxis(a), up = a.stage.nodes.get("ref");
        // Already at their heights, coming back, or redrawing: go straight there.
        if (!first || dir < 0 || (up && !up.gone)) return see.heights.draw(a, { first, dur });
        a.after(650, () => { a.stage.arrange((d) => ({ x: e.pts[d.id].x, y: e.y(0) - e.r, r: e.r, o: 0.6 }), { dur: 620, stagger: 80 }); a.stage.guides(g, { enter: 420 }); });
        a.after(1610, () => a.stage.arrange((d) => ({ ...rise(d, d.id), delay: d.elev * 0.9 }), { dur: 900 }));
        a.after(2650, () => a.stage.guides([...g, ...heightLine(a)], { fade: 420 }));
      } },
    { id: "c2", title: "What gets cheaper as we go higher?", inspect: sfOnly,
      head: () => ["San Francisco homes by elevation", "Large circles are medians, with the number of homes in brackets."],
      html: () => `<h1>What Gets Cheaper as We Go Higher?</h1><p>In San Francisco, a square foot gets cheaper as we move uphill. Does the whole home get cheaper too?</p>`,
      draw: (a, o) => elevationPair(a, o, false) },
    { id: "c2b", title: "What gets cheaper as we go higher?", inspect: sfOnly, tall: true, beats: [230, 700, 1200, 1500, 1700], head: see.hills.head, draw: see.hills.draw,
      html: () => `<h2>No. The whole home costs more at the top.</h2><p>The highest homes cost the least per square foot. They are also the largest, so the total price is the highest of all.</p><p class="caption">Some prices here were adjusted. <button type="button" class="inline" data-visit="methods">See how</button></p>${question("o3", "How can the cheaper home cost more?")}` },
    { id: "c3", title: "Back on level ground", inspect: true, beats: [230, 480, 1500, 1850, 2100], head: see.level.head,
      html: () => `<h1>Back on Level Ground</h1><p>If the hills explained the gap between the cities, it should shrink when we leave them out.</p><p>It doesn't. On low ground, homes of similar size are <strong class="gap">${usd(gapOf(level))}</strong> apart. At all elevations, they were ${usd(gapOf(all))} apart.</p>${question("o5", "How much does the cutoff matter?")}`,
      draw: see.level.draw },
    { id: "c4", title: "What elevation tells us", inspect: true, end: true, head: see.level.head,
      html: () => answer("ground", "The hills don't explain the gap.", `That's because leaving out the hills doesn't ${gapOf(level) >= gapOf(all) ? "shrink it. Homes of similar size on low ground are even further apart." : "close it. Homes of similar size on low ground are still far apart."}`, shift(gapOf(all), gapOf(level)), "The gap before and after leaving out homes at 20 meters or higher."),
      draw: (a, { first, dur }) => see.level.draw(a, { first: false, dur: first ? 800 : dur }) },
  ];
  const branches = { age, rooms, ground };
  for (const [k, steps] of Object.entries(branches)) steps.forEach((s, i) => Object.assign(s, { n: 7, kind: "chart", branch: k, rail: `${TITLES[k]} · ${i + 1} of ${steps.length}` }));

  /* N8. The summary is written from the findings this reader reached, in the order they got to them. */
  function summary() {
    const got = { age: journey.has("a2", "a3"), decades: journey.has("a1"), rooms: journey.has("b2", "b3"), hills: journey.has("c2b", "c4"), level: journey.has("c3", "c4") };
    // point: the finding in one line. text: the evidence for it.
    const typical = sum(HOMES, () => true);
    const plan = [{ see: "size", point: "Size doesn't explain the gap, because New York costs more at every size.", text: `The typical New York home is smaller, yet it costs <strong class="gap">${usd(gapOf(typical))} more</strong>. Its median is higher in ${shared.every((t) => gapOf(t) > 0) ? `all ${word(shared.length)}` : "most of the"} size ranges we can compare.` }];
    const told = [];
    for (const k of journey.order()) {
      if (k === "age" && got.age) {
        const c = journey.chosen("age"), r = c && !same(c.years, [1940, 1980]) && byEra(erasFrom(...c.years));
        // The reader's own periods stand in for ours when they make the same comparison.
        const mine = r && r.every && r.good.length > 1, e = mine ? r : era, per = (x) => `<strong class="gap">${usd(x.gap)} more</strong>`;
        plan.push({ see: "eras", years: mine ? c.years : null, point: "Building age doesn't explain it, because homes from the same period still cost more in New York.", text: `${mine ? "In the periods you chose, a" : "A"} square foot in New York costs ${per(e.least)} among homes built ${built(e.least.b)}, and ${per(e.most)} among those built ${built(e.most.b)}.${r && !mine && r.good.length ? ` With your dividing years, ${c.years[0]} and ${c.years[1]}, New York is higher in ${word(r.up.length)} of the ${word(r.good.length)} periods we can compare.` : ""}` });
        told.push("Building age");
      }
      // Left after the first scene: only the decade comparison has been seen.
      if (k === "age" && !got.age && got.decades) {
        plan.push({ see: "decades", point: "Building age gives a mixed answer.", text: "From the 1980s on, New York costs more in every decade. Before that, neither city is always more expensive." });
        told.push("Building age");
      }
      if (k === "rooms" && got.rooms) {
        const c = journey.chosen("rooms"), r = c && !same(c, usual) && twin(c);
        const mine = r && r.ok && r.gap > 0, e = mine ? r : pair, kind = mine ? c : usual;
        plan.push({ see: "twins", rooms: mine ? c : null, point: "The rooms don't explain it, because homes with the same rooms and size are still far apart.", text: `${mine ? "In your comparison, " : "For "}${layout(kind)} of ${sizeText(kind.lo)}, matching the rooms takes the gap from ${usd(e.all)} to <strong class="gap">${usd(e.gap)}</strong>.${r && r.ok && !mine ? ` In your comparison, ${layout(c)} of ${sizeText(c.lo)}, New York costs ${more(r.gap)}.` : ""}` });
        told.push("The number of rooms");
      }
      if (k === "ground" && got.level) {
        plan.push({ see: "level", point: "The hills don't explain it, because the gap stays without them.", text: `Among homes of similar size, leaving out the higher ground takes the gap from ${usd(gapOf(all))} to <strong class="gap">${usd(gapOf(level))}</strong>.` });
        told.push("Elevation");
      } else if (k === "ground" && got.hills) {
        plan.push({ see: "hills", point: "Uphill, a square foot gets cheaper.", text: "That is a pattern inside San Francisco. It doesn't compare the two cities." });
        told.push(null);
      }
    }
    if (!told.length) plan.push({ see: "gap", point: "Homes of similar size, very different prices.", text: `Take homes of 1,000 to 1,499 square feet, the bright circles in the chart. A typical one costs <strong class="gap">${usd(gapOf(all))} more</strong> in New York.` });
    const left = journey.sequence().filter((k) => !journey.done(k)), G = '<span class="gap">the gap</span>';
    plan.push({ see: "cities", close: true, point: told.length > 1 ? `None of these explains ${G} on its own.` : told[0] ? `${told[0]} alone doesn't explain ${G}.` : `Size alone doesn't explain ${G}.`,
      act: `<button type="button" class="alt" data-to="n7">${!left.length ? "Return to the three questions" : told.length ? "Explore another explanation" : "Look into possible explanations"}</button>` });
    return plan;
  }
  const learned = { n: 8, kind: "chart", cls: "learned", title: "What Have We Learned?", rail: "What we've learned", inspect: true, sub: 0, plan: summary(),
    get pin() { return this.plan.length; },
    head() { return see[(this.plan[this.sub] ?? this.plan[0]).see].head(app); },
    html() { return `<h1>What Have We Learned?</h1>${this.plan.map((b, i) => `<div data-beat="${i}" class="${b.close ? "verdict" : "finding"}${i ? " late" : ""}"${i ? ` data-late="${i}"` : ""}><h2>${b.point}</h2>${b.text ? `<p>${b.text}</p>` : ""}</div>`).join("")}<div class="acts late" data-late="${this.plan.length - 1}">${this.plan.at(-1).act}</div>`; },
    // True when the reader's findings changed since this was last written.
    rewrite() { const plan = summary(); if (same(plan, this.plan)) return false; this.plan = plan; return true; },
    turn(a) { a.cancel(); a.pin(null); a.showTip(null); a.heading(this.head()); this.draw(a, { first: true, dur: 800 }); },
    // The chart shows the same comparison as the text, including one the reader set up.
    draw(a, o) {
      const b = this.plan[this.sub] ?? this.plan[0];
      if (b.rooms) return priceStrips(fits(b.rooms), 0, true)(a, o);
      see[b.see].draw(a, o, ...(b.years ? [erasFrom(...b.years)] : []));
    } };

  /* N9 */
  const open = (o) => (a, { first, dur }) => { a.stage.arrange(field(a.L.narrow ? o * 0.4 : o), { dur: first ? 1000 : dur, stagger: first ? 180 : 0 }); a.stage.guides(sideLabels(), { enter: first ? 700 : 0 }); };
  const beyond = [
    { html: () => `<h1>A Home Is More Than Its Square Footage</h1><p>The homes in our sample tell us something about the price gap between New York and San Francisco. They also reveal how much we still don't know.</p>`, draw: open(0.6) },
    { html: () => `<h2 class="lead">Picture two homes with the same floor area.</h2><p>One is renovated and close to a train. The other needs a new roof, and the commute is long. Buyers may well pay for those differences, but our data has no addresses, property types or repairs.</p>`, draw: open(0.3) },
    { html: () => `<h2 class="lead">Then there is the list itself.</h2><p>We don't know how these homes were chosen, or when. A list that leans toward expensive neighborhoods could make the gap look wider than it is.</p>`, draw: open(0.3) },
    { html: () => `<h1>To understand the price of a home, we need to look beyond its walls.</h1><div class="acts"><button type="button" class="alt" data-to="n7">Return to the three questions</button><button type="button" class="alt" data-visit="methods">How we compared the homes</button><a class="alt" href="buyer.html">Search the homes yourself</a></div>`, draw: open(0.75), beats: [300, 1300] },
  ].map((s) => ({ n: 9, kind: "center", title: "A Home Is More Than Its Square Footage", rail: "Beyond the data", drift: 0.7, ...s }));

  return { steps: [hub, ...age, ...rooms, ...ground, learned, ...beyond], branches, hub, learned, facts: { era, pair, others, ready, level, all } };
}
