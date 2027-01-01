// News reader route: Smaller Homes, Bigger Price Tags (N0 to N12). The page scrolls; the stage stays.
import { App, $, $$, question, cityTag, count, pace, slider, onSlide, LONG } from "./core.js";
import { FACTS, CITY, CITIES, WINDOW, SIZE_BANDS, ELEV_BANDS, bandOf, usd, num, area, homes_, sum, median, mean } from "./data.js";
import { FAINT, at, stripGuides, centers, scatterAxes, windowGuides, rowGuides, stats } from "./parts.js";
import { visits, elevationPair } from "./visits.js";

const app = new App({ route: "news", label: "News reader", count: 13 });
const W = { lo: WINDOW[0], two: false };
const inWin = (d, lo = W.lo) => d.area >= lo && d.area < lo + 500;
const millions = (v) => `$${(v / 1e6).toFixed(2)} million`;
const STARTS = [...Array(26)].map((_, i) => 500 + i * 100);
const tally = `<div class="tally">${CITIES.map((c) => `<div><span>${cityTag(c)}</span><span><strong data-${c}></strong> homes, median <strong data-${c}-med></strong></span></div>`).join("")}</div>`;
const fillTally = (p, t) => { for (const c of CITIES) { count($(`[data-${c}]`, p), t[c].n); $(`[data-${c}-med]`, p).textContent = t[c].median == null ? "not available" : usd(t[c].median); } };
const field = (o) => { const f = app.L.field("split"); return at(f.pts, f.r, () => ({ o })); };
const sideLabels = () => { const { w, h, narrow } = app.L; return CITIES.map((c, i) => ({ key: "city:" + c, type: "text", front: true, x: narrow ? w / 2 : i ? w * 0.86 : w * 0.14, y: narrow ? (i ? h - 12 : 22) : 30, text: CITY[c], cls: "lab " + c, anchor: "middle" })); };
let top5, all, cut;

const sizeTable = () => `<details><summary>See these figures as a table</summary><div class="scroller"><table><thead><tr><th scope="col">Floor area (sq ft)</th><th scope="col">New York median (n)</th><th scope="col">San Francisco median (n)</th></tr></thead><tbody>${SIZE_BANDS.map(([a, b, n]) => { const t = sum(app.homes, (d) => d.area >= a && d.area < b); return `<tr><th scope="row">${n}</th>${CITIES.map((c) => `<td>${t[c].n ? `${usd(t[c].median)} (${t[c].n})` : "No homes (0)"}</td>`).join("")}</tr>`; }).join("")}</tbody></table></div></details>`;
const elevTable = () => `<details><summary>See these figures as a table</summary><div class="scroller"><table><thead><tr><th scope="col">Elevation (m)</th><th scope="col">Homes</th><th scope="col">Per sq ft</th><th scope="col">Total price</th><th scope="col">Floor area</th></tr></thead><tbody>${ELEV_BANDS.map(([a, b, n]) => { const g = app.homes.filter((d) => d.city === "sf" && d.elev >= a && d.elev < b); return `<tr><th scope="row">${n}</th><td>${g.length}</td><td>${usd(median(g.map((d) => d.ppsf)))}</td><td>${usd(median(g.map((d) => d.price)))}</td><td>${area(median(g.map((d) => d.area)))}</td></tr>`; }).join("")}</tbody></table></div></details>`;

const priceHead = () => ["Home prices in New York and San Francisco", "Each circle is one home. Homes stack up where prices are common."];
const strips = (look) => { const s = app.L.strips("price"); return at(s.pts, s.r, look); };
const lifted = () => { const s = app.L.strips("price"), up = app.L.narrow ? 18 : 46; return (d) => (top5.has(d.id) ? { x: s.pts[d.id].x + up * 0.4, y: s.pts[d.id].y - up, r: s.r, o: 0.22 } : { ...s.pts[d.id], r: s.r, o: 0.92 }); };
const rowsAt = (o) => { const R = app.L.rows("size"); return at(R.pts, R.r, () => ({ o })); };
const cityName = (c) => CITY[c];

const STEPS = [
  { n: 0, kind: "center", title: "Opening", drift: 1, beats: LONG,
    html: () => `<h1>Smaller Homes, Bigger Price Tags</h1><p>The New York homes in our sample tend to be smaller. So why do they cost so much more?</p><p class="kick">Scroll to read ↓</p>`,
    draw(a, { first, dur }) { a.stage.arrange(field(0.75), { dur: first ? 1000 : dur, stagger: first ? 200 : 0 }); a.stage.guides(sideLabels(), { enter: first ? 700 : 0 }); } },

  { n: 1, kind: "chart", title: "Twice the price?", inspect: true, head: priceHead,
    html: () => `<h1>Twice the price?</h1><p>Average a city's home prices and a striking number emerges. In this sample, New York costs about twice as much.</p><p>${cityTag("ny")} averages ${millions(all.ny)}. ${cityTag("sf")} averages ${millions(all.sf)}. Each gridline doubles the price, so the two averages sit about one gridline apart.</p><p class="caption">Look at the dots farthest to the right. Point at one, or tap it, to see what it is.</p><div class="asks">${question("o1", "What does the same money buy?")}${question("o6", "Which homes are missing from this sample?")}</div>`,
    draw(a, { first, dur }) {
      a.stage.arrange(strips(() => ({ o: 0.92 })), { dur: first ? 850 : dur, stagger: first ? 200 : 0 });
      const base = stripGuides(a, "price", cityName), full = [...base, ...centers(a, "price", all, "Average", millions)];
      if (!first) return a.stage.guides(full, { dur });
      if (a.stage.nodes.has("mid:ny")) return a.stage.guides(full, { enter: 300 });
      a.stage.guides(base, { enter: 500 }); a.after(1080, () => a.stage.guides(full, { fade: 420 }));
    } },

  { n: 2, kind: "chart", title: "Five homes leave the room", inspect: true, head: priceHead, beats: [230, 480, 1500, 1900],
    html: () => `<h1>Five homes leave the room</h1><p>Take away the five most expensive homes in each city. How much of the gap goes with them?</p><p>Not much. The averages move to ${millions(cut.ny)} and ${millions(cut.sf)}. The ratio slips from ${(all.ny / all.sf).toFixed(2)} to ${(cut.ny / cut.sf).toFixed(2)}.</p><p class="caption">This is a sensitivity check. It shows how much a few homes can move an average.</p>`,
    draw(a, { first, dur }) {
      const g = (v) => [...stripGuides(a, "price", cityName), ...centers(a, "price", v, "Average", millions)];
      a.stage.arrange(lifted(), { dur: first ? 700 : dur });
      if (!first) return a.stage.guides(g(cut), { dur });
      a.stage.guides(g(all), { enter: 300 }); a.after(760, () => a.stage.guides(g(cut), { dur: 800 }));
    } },

  { n: 2, kind: "chart", title: "The middle home", inspect: true, head: priceHead, beats: [230, 700, 1200],
    html: () => { const m = stats(app.homes, "price", median); return `<h2>Now put them back, and look at the middle.</h2><p>The middle home in New York costs ${usd(m.ny)}. In San Francisco, it costs ${usd(m.sf)}. That leaves a gap of <strong>${usd(m.ny - m.sf)}</strong>.</p><p>The middle price is called the median. A few very expensive homes barely move it, so we use it from here on as the typical price.</p>`; },
    draw(a, { first, dur }) {
      const g = (v, n, f) => [...stripGuides(a, "price", cityName), ...centers(a, "price", v, n, f)], m = stats(a.homes, "price", median);
      a.stage.arrange(strips(() => ({ o: 0.92 })), { dur: first ? 650 : dur });
      if (!first) return a.stage.guides(g(m, "Median", usd), { dur });
      a.stage.guides(g(all, "Average", millions), { dur: 600, enter: 300 }); a.after(900, () => a.stage.guides(g(m, "Median", usd), { dur: 800 }));
    } },

  { n: 3, kind: "center", title: "What does the extra money buy?", rail: "The extra money", pin: 2, drift: 0.4,
    html: () => `<h1>What does the extra money buy?</h1><p class="line">For another <strong>${usd(FACTS.price.gap)}</strong>, you might expect a bigger home.</p><p class="line late" data-late="1">In this sample, it's the other way around.</p>`,
    draw(a, { dur }) { const c = a.L.clusters(true); a.stage.arrange(at(c.pts, c.r, () => ({ o: a.L.narrow ? 0.18 : 0.26 })), { dur, stagger: 120 }); a.stage.guides([]); } },

  { n: 4, kind: "chart", title: "Four hundred square feet", inspect: true,
    head: () => ["Floor area in New York and San Francisco", "The same homes, now arranged by size."],
    html: () => { return `<h1>Four hundred square feet</h1><p>The median New York home is about ${Math.round(FACTS.areaGap / 50) * 50} square feet smaller. What happens when we compare homes in the same size range?</p><p class="caption">Median prices from before: ${usd(FACTS.price.ny)} in New York and ${usd(FACTS.price.sf)} in San Francisco. The home in the middle by size need not be the home in the middle by price.</p>`; },
    draw(a, { first, dur }) {
      const s = a.L.strips("area"), m = stats(a.homes, "area", median), base = stripGuides(a, "area", cityName), full = [...base, ...centers(a, "area", m, "Median", area)];
      a.stage.arrange(at(s.pts, s.r, () => ({ o: 0.92 })), { dur: first ? 900 : dur, stagger: first ? 200 : 0 });
      if (!first) return a.stage.guides(full, { dur });
      a.stage.guides(base, { enter: 450 }); a.after(1080, () => a.stage.guides(full, { fade: 420 }));
    } },

  { n: 5, id: "n5", kind: "chart", title: "A window on the market", inspect: true,
    head: () => [`Price and floor area of ${FACTS.all} homes`, "Move the shaded window to compare homes of another size."],
    html: () => `<h1>A window on the market</h1><p data-finding></p>${tally}${slider("lo", "Move the window", STARTS, W.lo, (v) => `${num(v)}–${num(v + 499)} sq ft`)}<label class="check"><input type="checkbox" data-two> Only two-bedroom homes, 1,000–1,499 sq ft</label><button type="button" class="alt" data-reset hidden>Reset to the published window</button><div class="asks">${question("h3v", "What could I afford in this range?")}${question("o1", "What does the same money buy?")}${question("o5", "How much does the cutoff matter?")}</div>`,
    mount(a, p) {
      this.slide = onSlide(p, "lo", STARTS, (v) => `${num(v)}–${num(v + 499)} sq ft`, (v) => { W.lo = v; W.two = false; a.redraw(300); });
      $("[data-two]", p).onchange = (e) => { W.two = e.target.checked; if (W.two) W.lo = 1000; a.redraw(300); };
      $("[data-reset]", p).onclick = () => { W.lo = 1000; W.two = false; a.redraw(420); $("input[type=range]", p).focus({ preventScroll: true }); };
    },
    brush: { start(a, x) { const s = a.L.scatter(); this.off = Math.log(s.x.invert(x)) - Math.log(W.lo); }, move(a, x0, y0, x) { const v = Math.exp(Math.log(a.L.scatter().x.invert(x)) - this.off); W.lo = Math.max(500, Math.min(3000, Math.round(v / 100) * 100)); W.two = false; a.redraw(120); }, end() {} },
    leave(a) { if (a.opening) return; W.lo = 1000; W.two = false; },
    draw(a, { first, dur }) {
      const p = a.panel, s = a.L.scatter(), test = (d) => inWin(d) && (!W.two || d.beds === 2), t = sum(a.homes, test), home = W.lo === 1000 && !W.two;
      this.slide(W.lo); $("[data-two]", p).checked = W.two; $("[data-reset]", p).hidden = home; fillTally(p, t);
      const has = t.ny.n && t.sf.n;
      $("[data-finding]", p).textContent = has ? `${W.two ? "Among two-bedroom homes in this window" : "Inside this window"}, the median is ${usd(t.ny.median)} in New York and ${usd(t.sf.median)} in San Francisco.` : "This window has no homes in one of the cities, so there is no comparison to make.";
      a.stage.arrange(at(s.pts, s.r, (d) => ({ o: test(d) ? 0.92 : FAINT })), { dur: first ? 900 : dur, stagger: first ? 180 : 0 });
      a.stage.guides([...scatterAxes(a), ...windowGuides(a, W.lo, W.lo + 500, test, { late: first ? 350 : 0 })], { dur: first ? 850 : Math.min(dur, 260), enter: first ? 700 : 0 });
    } },

  { n: 6, kind: "chart", title: "Was that window unusual?", inspect: true, tall: true,
    head: () => ["Median price in six size ranges", "Large circles are medians, with home counts in brackets. Small circles are homes."],
    html: () => `<h1>Was that window unusual?</h1><p>New York has a higher median in all five ranges we can compare. But the difference is only ${usd(FACTS.midGap)} in the 500–999 sq ft range. A single multiplier misses that variation.</p><p class="caption">The smallest range has ${FACTS.tiny} New York homes and none in San Francisco, so there is nothing to compare.</p>${sizeTable()}${question("o5", "How much does the cutoff matter?")}`,
    draw(a, { first, dur }) {
      const R = a.L.rows("size"), { F } = a.L, wide = F.x + F.w - R.x0, home = { x: R.x0, y: F.y + R.rowH * 2, width: wide, height: R.rowH };
      a.stage.arrange(rowsAt(0.3), { dur: first ? 900 : dur, stagger: first ? 160 : 0 });
      const bands = R.bands.map((_, i) => ({ key: i === 2 ? "win" : "band:" + i, type: "rect", ...home, y: F.y + R.rowH * i, o: i === 2 ? 1 : i % 2 ? 0 : 1, cls: i === 2 ? "win" : "band", from: i === 2 ? undefined : home }));
      a.stage.guides([...bands, ...rowGuides(a, "size", () => true, { late: first ? 650 : 0 })], { dur: first ? 850 : dur, enter: first ? 320 : 0 });
    } },

  { n: 7, kind: "chart", title: "Look up", foot: "", beats: [420, 900],
    html: () => `<h1>Look up</h1><p>We've measured the space inside these homes. What about the ground beneath them?</p>`,
    draw(a, { dur }) { a.stage.arrange(rowsAt(0.42), { dur: 420 }); a.stage.guides([]); } },

  { n: 8, kind: "chart", title: "Two cities at different heights", inspect: true, beats: [230, 1300, 1800],
    head: () => [`Elevation of the ground under ${FACTS.all} homes`, "Height is recorded elevation. Sideways spread only separates the circles. This is not a map."],
    html: () => { const hi = Math.max(...app.homes.filter((d) => d.city === "ny").map((d) => d.elev)); return `<h1>Two cities at different heights</h1><p>Above the highest New York home in this sample, every remaining dot belongs to San Francisco.</p><p class="caption">New York reaches ${hi} meters. San Francisco reaches ${Math.max(...app.homes.map((d) => d.elev))}. Elevation means the height of the ground, not the floor an apartment is on.</p>`; },
    draw(a, { first, dur, dir }) {
      const e = a.L.elevation(), { F, narrow } = a.L, g = [];
      for (const v of [0, 50, 100, 150, 200]) g.push({ key: "elev:" + v, type: "line", x1: F.x, x2: F.x + F.w, y1: e.y(v), y2: e.y(v), cls: v ? "grid" : "base" }, { key: `elev:${v}:t`, type: "text", x: F.x - (narrow ? 5 : 11), y: e.y(v) + 4, anchor: "end", text: v, cls: "tick" });
      if (!narrow) g.push({ key: "elev:name", type: "text", x: F.x - 44, y: F.y + F.h / 2, rot: -90, anchor: "middle", text: "Elevation in meters", cls: "axis" });
      for (const c of CITIES) g.push({ key: "city:" + c, type: "text", front: true, x: e.mid[c], y: F.y + F.h + (narrow ? 18 : 28), anchor: "middle", text: CITY[c], cls: "lab " + c });
      const ref = [{ key: "ref", type: "line", front: true, x1: F.x, x2: F.x + F.w, y1: e.y(FACTS.nyTop) - e.r * 2, y2: e.y(FACTS.nyTop) - e.r * 2, cls: "limit" }, { key: "ref:t", type: "text", front: true, x: F.x + 4, y: e.y(FACTS.nyTop) - e.r * 2 - 9, text: `Highest New York home, ${FACTS.nyTop} m`, cls: "lab red" }];
      const rise = at(e.pts, e.r, (d) => ({ o: 0.92 }));
      if (!first || dir < 0) { a.stage.arrange(rise, { dur: first ? 900 : dur }); return a.stage.guides([...g, ...ref], { dur, enter: first ? 700 : 0 }); }
      // Settle on the ground, wait a beat, then rise.
      a.stage.arrange((d) => ({ x: e.pts[d.id].x, y: e.y(0) - e.r, r: e.r, o: 0.6 }), { dur: 620, stagger: 80 }); a.stage.guides(g, { enter: 420 });
      a.after(960, () => a.stage.arrange((d) => ({ ...rise(d, d.id), delay: d.elev * 0.9 }), { dur: 900 }));
      a.after(2000, () => a.stage.guides([...g, ...ref], { fade: 420 }));
    } },

  { n: 9, kind: "chart", title: "Up the hill, what gets cheaper?", inspect: (d) => d.city === "sf",
    head: () => ["San Francisco homes by elevation", "Large circles are medians, with the number of homes in brackets."],
    html: () => `<h1>Up the hill, what gets cheaper?</h1><p>In San Francisco, a square foot gets cheaper as we move up these four elevation bands. Does the whole home get cheaper too?</p><p class="caption">Take a guess before you scroll.</p>`,
    draw(a, o) { elevationPair(a, o, false); } },

  { n: 9, kind: "chart", title: "Up the hill, what gets cheaper?", inspect: (d) => d.city === "sf", tall: true, beats: [230, 700, 1200, 1500, 1700],
    head: () => ["San Francisco homes by elevation", "Left: price per square foot. Right: median total price, on its own scale."],
    html: () => `<h2>No. The whole home costs more at the top.</h2><p>The highest group has the lowest price per square foot and the highest median total price. It also has the largest homes.</p><p class="caption">These are group medians within San Francisco. They cannot show that elevation changes the price of any one home.</p>${elevTable()}${question("o3", "How can the cheaper home cost more?")}`,
    draw(a, o) { elevationPair(a, o, true); } },

  { n: 10, kind: "chart", title: "Back on level ground", inspect: true, beats: [230, 480, 1500, 1850, 2100],
    head: () => ["Homes of similar size, on low ground", "Homes with 1,000 to 1,499 sq ft. Homes at 20 meters or higher fade out."],
    html: () => { const t = sum(app.homes, (d) => inWin(d, 1000) && d.elev < 20); return `<h1>Back on level ground</h1><p>If the hills explain the gap, what happens when we leave them out?</p>${tally}<p>Even here, the medians are <strong>${usd(t.ny.median - t.sf.median)}</strong> apart.</p><p class="caption">This is one comparison of ${t.n} homes. The two groups still differ in other ways, so no single cause can claim the rest of the gap.</p>${question("o5", "How much does the cutoff matter?")}`; },
    draw(a, { first, dur }) {
      const s = a.L.scatter(), p = a.panel, wide = (d) => inWin(d, 1000), low = (d) => wide(d) && d.elev < 20;
      const paint = (test) => at(s.pts, s.r, (d) => ({ o: test(d) ? 0.92 : wide(d) ? 0.2 : 0.07 })), g = (test) => [...scatterAxes(a), ...windowGuides(a, 1000, 1500, test, { label: "1,000 to under 1,500 sq ft" })];
      if (!first) { fillTally(p, sum(a.homes, low)); a.stage.arrange(paint(low), { dur }); return a.stage.guides(g(low), { dur }); }
      fillTally(p, sum(a.homes, wide)); a.stage.arrange(paint(wide), { dur: 900, stagger: 160 }); a.stage.guides(g(wide), { dur: 850, enter: 700 });
      a.after(1500, () => { fillTally(p, sum(a.homes, low)); a.stage.arrange(paint(low), { dur: 480 }); a.stage.guides(g(low), { dur: 650 }); });
    } },

  { n: 11, kind: "center", title: "What else comes with the address?", rail: "The address", drift: 0.5,
    html: () => `<h1>What else comes with the address?</h1><p>Two homes can have the same floor area and sit at the same elevation. One might be a renovated apartment beside a train station. The other might need repairs and a long commute.</p><p class="kick">An imagined pair, not homes from the sample.</p>`,
    draw(a, { first, dur }) { a.stage.arrange(field(0.2), { dur: first ? 1000 : dur, stagger: first ? 160 : 0 }); a.stage.guides([]); } },
  ...[
    ["Neighborhood and access", "A shorter commute or nearby services could attract more buyers. Addresses and travel times would let us compare homes with similar access to jobs.", ""],
    ["The building itself", "Condos, co-ops, and detached homes can differ in ownership costs and amenities. Property type, monthly fees, and renovation records could show whether the two samples contain different kinds of homes.", "o2"],
    ["Which homes made the list", "A sample concentrated in expensive neighborhoods or collected during a different market cycle could widen the apparent gap. Listing dates, geographic coverage, and selection criteria would help us check.", "o6"],
  ].map(([h, t, q]) => ({ n: 11, kind: "center", title: "What else comes with the address?", rail: "The address", drift: 0.5, html: () => `<h2 class="lead">${h}</h2><p>${t}</p>${q ? question(q, q === "o2" ? "Does building age change the picture?" : "Which homes are missing from this sample?") : ""}`,
    draw(a, { dur }) { a.stage.arrange(field(0.2), { dur }); a.stage.guides([]); } })),

  { n: 12, kind: "center", title: "What a price tag leaves out", drift: 0.8, tall: true, beats: [230, 700, 1500, 2300, 2700],
    html: () => `<h1>Smaller Homes, Bigger Price Tags</h1><p>New York's median price was higher in every size range the two samples shared. Even among similarly sized homes at low elevation, the gap was ${usd(FACTS.lowGap)}.</p><p>San Francisco's hills gave us a different clue. Higher up, the homes in our sample tended to offer more space for each dollar. Buying the whole home could still cost more.</p><p>The next question is what comes with the address. To tell whether buyers are paying for a shorter commute, a different kind of building, or simply looking at a different slice of the market, we'd need to know where, when, and how these homes were selected.</p><div class="acts"><button type="button" class="alt" data-visit="methods">How we compared the homes</button><a class="alt" href="buyer.html">Search the homes yourself</a></div>`,
    draw(a, { first, dur }) { a.stage.arrange(field(a.L.narrow ? 0.12 : 0.6), { dur: first ? 1000 : dur, stagger: first ? 200 : 0 }); a.stage.guides(a.L.narrow ? [] : sideLabels(), { enter: first ? 700 : 0 }); } },
];

await app.start();
all = stats(app.homes, "price", mean);
top5 = new Set(CITIES.flatMap((c) => app.homes.filter((d) => d.city === c).sort((a, b) => b.price - a.price || a.id - b.id).slice(0, 5).map((d) => d.id)));
cut = stats(app.homes.filter((d) => !top5.has(d.id)), "price", mean);
app.news = { W, inWin }; app.visits = visits;

history.scrollRestoration = "manual";
const article = document.createElement("main"); article.className = "article";
STEPS.forEach((s, i) => {
  const sec = document.createElement("section"); sec.className = `step ${s.kind}${s.tall ? " tall" : ""}`; sec.style.setProperty("--k", s.pin ?? 1); sec.dataset.i = i;
  if (STEPS.findIndex((t) => t.n === s.n) === i) sec.id = "piece-" + s.n;
  sec.innerHTML = `<div class="inner">${s.html(app)}</div>`; pace(sec.firstChild, s.beats); article.append(sec); s.el = sec;
  $$("h1", sec).forEach((h) => (h.tabIndex = -1)); s.mount?.(app, sec);
});
document.body.append(article);

// Every place Next can land: one per step, plus the held second beat of N3.
const STOPS = STEPS.flatMap((s, i) => [...Array(s.pin ?? 1)].map((_, sub) => ({ i, sub })));
let here = -1, stop = 0, aimed = null, aimTimer = 0;
const line = () => { const s = STEPS[here]; return (app.L.narrow && (s?.kind === "chart") ? 0.8 : 0.58) * innerHeight; };
function topOf({ i, sub }) {
  const s = STEPS[i], y = s.el.offsetTop;
  if (app.L.narrow && s.kind === "chart") return y - app.L.split;
  return y + sub * innerHeight + (sub ? 40 : 0) + (i && !sub ? Math.min(innerHeight * 0.06, 50) : 0);
}
function activate(i, dir) {
  const old = STEPS[here], s = STEPS[i];
  if (old) { old.el.classList.add("off"); old.el.classList.remove("on"); clearTimeout(old.t); old.t = setTimeout(() => old.el.classList.remove("off"), 420); }
  clearTimeout(s.t); s.el.classList.remove("off"); s.el.classList.add("on");
  here = i; app.panel = s.el; app.play(s, dir); app.progress(s.n, s.rail ?? s.title); document.title = `${s.title} · Smaller Homes, Bigger Price Tags`;
  history.replaceState(history.state, "", "#n" + s.n);
}
function read() {
  if (app.visit) return;
  let i = 0; const y = scrollY + line();
  STEPS.forEach((s, k) => { if (s.el.offsetTop <= y) i = k; });
  if (scrollY + innerHeight >= document.documentElement.scrollHeight - 4) i = STEPS.length - 1;
  if (i !== here) activate(i, i > here ? 1 : -1);
  const s = STEPS[i], sub = s.pin ? Math.max(0, Math.min(s.pin - 1, Math.floor((scrollY - s.el.offsetTop) / innerHeight + 0.45))) : 0;
  $$("[data-late]", s.el).forEach((n) => n.classList.toggle("in", app.reduced || sub >= +n.dataset.late));
  stop = STOPS.findIndex((p) => p.i === i && p.sub === sub);
  $(".rail .back").disabled = stop === 0; $(".rail .next").disabled = stop === STOPS.length - 1;
}
let ticking = false;
addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; read(); }); } }, { passive: true });
app.go = (by) => {
  if (app.visit) return;
  aimed = Math.max(0, Math.min(STOPS.length - 1, (aimed ?? stop) + by)); // Rapid presses add up instead of fighting the scroll.
  clearTimeout(aimTimer); aimTimer = setTimeout(() => { aimed = null; }, 900);
  scrollTo({ top: topOf(STOPS[aimed]), behavior: app.reduced ? "auto" : "smooth" });
};
$(".rail .back").onclick = () => app.go(-1); $(".rail .next").onclick = () => app.go(1);
app.suspend = () => { const kept = { y: scrollY, W: { ...W }, pinned: app.pinned, focus: document.activeElement }; app.opening = true; return kept; };
app.onvisit = () => { app.opening = false; };
app.restore = (from, opener) => {
  Object.assign(W, from.W); app.swap(null); scrollTo({ top: from.y, behavior: "auto" });
  const s = STEPS[here]; app.panel = s.el; app.play(s, 1);
  if (from.pinned) { app.pin(from.pinned); app.after(900, () => app.showTip(from.pinned, true)); }
  (opener?.isConnected ? opener : $("h1,h2", s.el))?.focus?.({ preventScroll: true });
};
app.onresize = () => { const s = STOPS[stop]; if (s) scrollTo({ top: topOf(s), behavior: "auto" }); read(); };
app.questions = () => {
  const names = { o1: "What does the same money buy?", h3v: "What could I afford in the size window?", o5: "How much does the cutoff matter?", o2: "Does building age change the picture?", o3: "How can the cheaper home cost more?", o6: "Which homes are missing from this sample?" };
  const first = { 1: ["o1", "o6"], 5: ["h3v", "o1", "o5"], 6: ["o5"], 9: ["o3"], 10: ["o5"], 11: ["o2"], 12: ["o6"] }[STEPS[here].n] ?? [];
  return [...new Set([...first, ...Object.keys(names)])].map((k) => [k, names[k]]);
};
app.context = () => STEPS[here];
const jump = (hash) => { const i = STEPS.findIndex((s) => "#n" + s.n === hash); if (i > 0) scrollTo({ top: topOf({ i, sub: 0 }), behavior: "auto" }); };
addEventListener("popstate", () => { if (app.visit) app.closeVisit(true); });
addEventListener("hashchange", () => { if (!app.visit) jump(location.hash); });
if (history.state?.visit) history.replaceState({}, "");
jump(location.hash); read();
window.story = app;
