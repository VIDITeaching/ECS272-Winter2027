// Optional pieces. Each is a scene drawn with the same marks, opened from a question link.
// Nothing here changes the route's own state unless the buyer asks.
import { $, $$, question, cityTag, count, slider, onSlide, budgetBox, onBudget, BUDGETS } from "./core.js";
import { FACTS, CITY, CITIES, ERAS, WINDOW, usd, num, area, bedText, bathText, homes_, sum, median, mean, matches, span } from "./data.js";
import { FAINT, at, stripGuides, centers, budgetLineX, budgetLineY, scatterAxes, limits, windowGuides, rowGuides, colGuides, brief, stats } from "./parts.js";
import { linear } from "./layouts.js";

const back = `<div class="acts" data-d="700"><button type="button" class="go" data-return>Back to story</button></div>`;
// The question follows the budget, so it is never asked of a budget that beats both averages.
export const averages = (homes) => stats(homes, "price", mean);
export const averageQuestion = (budget, avg) => (budget < Math.min(avg.ny, avg.sf) ? "Why is the average so far above my budget?" : budget < Math.max(avg.ny, avg.sf) ? `Why is ${CITY[avg.ny > avg.sf ? "ny" : "sf"]}'s average so far above my budget?` : "What is pushing the averages up?");
export const millions = (v) => `$${(v / 1e6).toFixed(2)} million`;
const rows = `<div class="tally">${CITIES.map((c) => `<div><span>${cityTag(c)}</span><span data-r-${c}></span></div>`).join("")}</div>`;
const small = (n) => (n && n < 10 ? " Small group." : "");

// N9 and its visit from H9. both: make room on the right for total price.
export function elevationPair(a, { first, dur }, both) {
  const share = both ? (a.L.narrow ? 0.46 : 0.44) : 1, R = a.L.rows("elev", share), E = a.L.elevation(), { F, narrow } = a.L, g = [];
  a.stage.arrange((d) => (d.city === "sf" ? { ...R.pts[d.id], r: R.r, o: both ? 0.24 : 0.34 } : { ...E.pts[d.id], r: E.r, o: 0 }), { dur: first ? 850 : dur, stagger: first && !both ? 160 : 0 });
  if (both) {
    const x0 = F.x + F.w * (narrow ? 0.58 : 0.55), x1 = F.x + F.w - (narrow ? 16 : 70), x = linear(0, 1250000, x0, x1);
    for (const v of [0, 500000, 1000000]) g.push({ key: "tot:" + v, type: "line", x1: x(v), x2: x(v), y1: F.y, y2: F.y + F.h, cls: v ? "grid" : "base" }, { key: `tot:${v}:t`, type: "text", x: x(v), y: F.y + F.h + (narrow ? 15 : 23), anchor: "middle", text: v ? (v < 1e6 ? "$500K" : "$1M") : "$0", cls: "tick" });
    g.push({ key: "tot:name", type: "text", x: (x0 + x1) / 2, y: F.y + F.h + (narrow ? 31 : 50), anchor: "middle", text: narrow ? "Total price" : "Median total price", cls: "axis" });
    R.bands.forEach((_, i) => {
      const h = a.homes.filter((d) => d.city === "sf" && R.pts[d.id].row === i), p = median(h.map((d) => d.price)), y = R.lane(i, "sf"), wait = first ? 500 + i * 110 : 0;
      g.push({ key: "sum:" + i, type: "line", x1: x(0), x2: x(p), y1: y, y2: y, cls: "link", from: { x2: x(0) }, delay: wait });
      g.push({ key: "sum:m" + i, type: "circle", front: true, cx: x(p), cy: y, r: narrow ? 5.5 : 8, cls: "medal sf", from: { cx: x(0) }, delay: wait });
      g.push({ key: "sum:t" + i, type: "text", front: true, x: x(p) + (narrow ? 14 : 0), y: y - (narrow ? 11 : 16), anchor: narrow ? "end" : "middle", text: usd(p), cls: "lab sf", delay: wait + 300 });
      g.push({ key: "sum:s" + i, type: "text", front: true, x: x(p) + (narrow ? 14 : 0), y: y + (narrow ? 18 : 27), anchor: narrow ? "end" : "middle", text: `${area(median(h.map((d) => d.area)))}`, cls: "lab small", delay: wait + 400 });
    });
  }
  const left = rowGuides(a, "elev", () => true, { fmt: (v) => usd(v), share, late: first ? (both ? 0 : 450) : 0, title: narrow && both ? "Per sq ft" : "Median price per sq ft" });
  if (!narrow) left.push({ key: "elev:rows", type: "text", x: R.x0, y: F.y - 10, text: "Meters", cls: "lab small" });
  a.stage.guides([...left, ...g], { dur: first ? 800 : dur, enter: first ? 420 : 0 });
}

// The homebuyer's version of the same pair. Both prices run up, and elevation rises to the right.
function elevationColumns(a, { first, dur }) {
  const { F, narrow } = a.L, share = narrow ? 0.47 : 0.45, C = a.L.cols("elev", share), E = a.L.elevation(), x0 = F.x + F.w * 0.6, w = (F.x + F.w - x0) / C.bands.length, y = linear(0, 1250000, F.y + F.h, F.y), g = [];
  a.stage.arrange((d) => (d.city === "sf" ? { ...C.pts[d.id], r: C.r, o: 0.24 } : { ...E.pts[d.id], r: E.r, o: 0 }), { dur: first ? 850 : dur });
  for (const v of [0, 250000, 500000, 750000, 1000000]) g.push({ key: "tot:" + v, type: "line", x1: x0, x2: F.x + F.w, y1: y(v), y2: y(v), cls: v ? "grid" : "base" }, { key: `tot:${v}:t`, type: "text", x: x0 - (narrow ? 5 : 11), y: y(v) + 4, anchor: "end", text: v ? (v < 1e6 ? `$${v / 1e3}K` : "$1M") : "$0", cls: "tick" });
  if (narrow) g.push({ key: "elev:left", type: "text", x: F.x, y: F.y - 8, text: "Per sq ft", cls: "axis" }, { key: "tot:name", type: "text", x: x0, y: F.y - 8, text: "Total price", cls: "axis" });
  else g.push({ key: "tot:name", type: "text", x: x0 - 58, y: F.y + F.h / 2, rot: -90, anchor: "middle", text: "Median total price", cls: "axis" });
  [[F.x, C.right], [x0, F.x + F.w]].forEach(([l, r], i) => g.push({ key: "elev:name" + i, type: "text", x: (l + r) / 2, y: F.y + F.h + (narrow ? 31 : 50), anchor: "middle", text: narrow ? "Meters, from" : "Elevation in meters", cls: "axis" }));
  const groups = C.bands.map((_, i) => a.homes.filter((d) => d.city === "sf" && C.pts[d.id].row === i)), mids = groups.map((h) => median(h.map((d) => d.price)));
  C.bands.forEach(([, , name], i) => {
    // Where columns are tight, the lower of two close neighbors carries its label underneath.
    const h = groups[i], p = mids[i], x = x0 + w * (i + 0.5), wait = first ? 500 + i * 110 : 0, under = w < 74 && [i - 1, i + 1].some((k) => mids[k] > p && y(p) - y(mids[k]) < 32), top = under ? y(p) + (narrow ? 18 : 41) : y(p) - (narrow ? 11 : 16);
    g.push({ key: "sum:n" + i, type: "text", x, y: F.y + F.h + (narrow ? 15 : 23), anchor: "middle", text: brief(name, narrow), cls: "tick" });
    g.push({ key: "sum:" + i, type: "line", x1: x, x2: x, y1: y(0), y2: y(p), cls: "link", from: { y2: y(0) }, delay: wait });
    g.push({ key: "sum:m" + i, type: "circle", front: true, cx: x, cy: y(p), r: narrow ? 5.5 : 8, cls: "medal sf", from: { cy: y(0) }, delay: wait });
    g.push({ key: "sum:t" + i, type: "text", front: true, x, y: top - (narrow ? 0 : 17), anchor: "middle", text: narrow ? (p < 1e6 ? `$${Math.round(p / 1e3)}K` : `$${(p / 1e6).toFixed(2)}M`) : usd(p), cls: "lab sf", delay: wait + 300 });
    if (!narrow) g.push({ key: "sum:s" + i, type: "text", front: true, x, y: top, anchor: "middle", text: area(median(h.map((d) => d.area))), cls: "lab small", delay: wait + 400 });
  });
  a.stage.guides([...colGuides(a, "elev", () => true, { share, title: "Median price per sq ft" }), ...g], { dur: first ? 800 : dur, enter: first ? 420 : 0 });
}

const n2v = () => {
  let mode = "all";
  return { kind: "chart", title: "Why is the average so high?", inspect: true,
    head: () => ["Every price in the sample", "The full sample, not only the homes within your budget."],
    html: (a) => `<h1>${averageQuestion(a.buyer?.S.budget ?? 0, averages(a.homes))}</h1><p data-say aria-live="polite"></p><div class="trades">${[["all", "Average of every home"], ["cut", "Leave out the five most expensive"], ["mid", "Use the middle home instead"]].map(([k, t]) => `<button type="button" class="trade" data-mode="${k}"><b>${t}</b></button>`).join("")}</div>${back}`,
    mount(a, p) { $$("[data-mode]", p).forEach((b) => (b.onclick = () => { mode = b.dataset.mode; a.redraw(800); })); },
    draw(a, { first, dur }) {
      const s = a.L.strips("price"), top = new Set(CITIES.flatMap((c) => a.homes.filter((d) => d.city === c).sort((x, y) => y.price - x.price || x.id - y.id).slice(0, 5).map((d) => d.id)));
      const v = mode === "mid" ? stats(a.homes, "price", median) : stats(a.homes.filter((d) => mode === "all" || !top.has(d.id)), "price", mean);
      $$("[data-mode]", a.panel).forEach((b) => b.setAttribute("aria-pressed", b.dataset.mode === mode));
      $("[data-say]", a.panel).textContent = { all: `A few very expensive homes pull the average up. It is ${millions(v.ny)} in New York and ${millions(v.sf)} in San Francisco.`, cut: `Without the five most expensive homes in each city, the averages drop to ${millions(v.ny)} and ${millions(v.sf)}.`, mid: `The middle home costs ${usd(v.ny)} in New York and ${usd(v.sf)} in San Francisco. Half of the homes cost less than that.` }[mode];
      const up = a.L.narrow ? 18 : 46;
      a.stage.arrange((d) => (mode === "cut" && top.has(d.id) ? { x: s.pts[d.id].x + up * (a.L.buyer ? 1 : 0.4), y: s.pts[d.id].y - (a.L.buyer ? 0 : up), r: s.r, o: 0.22 } : { ...s.pts[d.id], r: s.r, o: 0.85 }), { dur: Math.min(dur, 700) });
      a.stage.guides([...stripGuides(a, "price", (c) => CITY[c]), ...centers(a, "price", v, mode === "mid" ? "Median" : "Average", mode === "mid" ? usd : millions, a.buyer?.S.budget), ...(a.buyer ? budgetLineY(a, s.y, a.buyer.S.budget, v.ny >= a.buyer.S.budget) : [])], { dur: first ? 700 : Math.min(dur, 800), enter: first ? 350 : 0 });
    } };
};

const h3v = (a) => {
  const lo = a.news?.W.lo ?? 1000, two = a.news?.W.two; let budget = 1500000;
  return { kind: "chart", title: "What could I afford?", inspect: (d) => d.area >= lo && d.area < lo + 500,
    head: () => [`Prices of homes with ${num(lo)} to ${num(lo + 499)} sq ft`, "A temporary budget. The published figures in the story stay as they are."],
    html: () => `<h1>What could I afford in this range?</h1><p>These are the ${two ? "two-bedroom homes" : "homes"} from the window you were looking at. Set a budget to see how many fall within it.</p>${budgetBox(budget)}${rows}${back}`,
    mount(app, p) { onBudget(p, (v) => { budget = v; app.redraw(300); }); },
    draw(app, { first, dur }) {
      const s = app.L.strips("price"), test = (d) => d.area >= lo && d.area < lo + 500 && (!two || d.beds === 2), all = sum(app.homes, test), t = sum(app.homes, (d) => test(d) && d.price <= budget);
      for (const c of CITIES) $(`[data-r-${c}]`, app.panel).innerHTML = `<strong>${t[c].n}</strong> of ${all[c].n} homes`;
      app.stage.arrange(at(s.pts, s.r, (d) => ({ o: !test(d) ? 0.05 : d.price <= budget ? 0.92 : 0.25 })), { dur: first ? 800 : dur });
      app.stage.guides([...stripGuides(app, "price", (c) => `${CITY[c]}: ${t[c].n} of ${all[c].n}`), ...budgetLineX(app, s.x, budget)], { dur: first ? 700 : 200, enter: first ? 400 : 0 });
    } };
};

const n9v = () => ({ kind: "chart", title: "Do homes higher up cost less?", inspect: (d) => d.city === "sf",
  head: () => [`All ${FACTS.sf} San Francisco homes by elevation`, "Left: price per square foot. Right: median total price, on its own scale."],
  html: (a) => `<h1>Do homes higher up cost less per square foot?</h1><p>In San Francisco, yes. The median falls from ${usd(FACTS.lowPpsf)} per square foot at the lowest elevations to ${usd(FACTS.highPpsf)} at the highest. The whole home does not get cheaper. The highest group has the highest median price and the largest homes.</p><p class="caption">This uses the full San Francisco sample, not only the homes that fit your choices. It cannot show what elevation does to the price of any one home.</p>${back}`,
  draw(a, o) { (a.L.buyer ? elevationColumns : elevationPair)(a, o, true); } });

const o1 = (a) => {
  const mid = a.buyer?.S.budget ?? 1000000; let lo = Math.round((mid * 0.85) / 25000) * 25000, hi = Math.round((mid * 1.15) / 25000) * 25000, under = false;
  return { kind: "chart", title: "What does the same money buy?", inspect: true,
    head: () => ["Floor area of homes at a similar price", "Bright homes fall inside the price range you set."],
    html: () => `<h1>What does the same money buy?</h1><p>${a.buyer ? "We held size steady and compared prices. What happens if we hold price steady instead?" : "Give both cities the same price range. How much space does it get you in each?"}</p><div class="controls">${slider("lo", "From", BUDGETS, lo, usd)}${slider("hi", "To", BUDGETS, hi, usd)}${a.buyer ? `<label class="check"><input type="checkbox" data-under> Only homes within my ${usd(a.buyer.S.budget)} budget</label>` : ""}</div>${rows}<p class="caption" data-say></p><button type="button" class="alt" data-wide hidden>Try a wider price range</button>${back}`,
    mount(app, p) {
      const sl = onSlide(p, "lo", BUDGETS, usd, (v) => { lo = v; if (hi < lo) sh((hi = lo)); app.redraw(300); }), sh = onSlide(p, "hi", BUDGETS, usd, (v) => { hi = v; if (lo > hi) sl((lo = hi)); app.redraw(300); });
      this.sync = () => { $('[data-slide="lo"] output', p).textContent = usd(lo); $('[data-slide="hi"] output', p).textContent = usd(hi); };
      $("[data-under]", p)?.addEventListener("change", (e) => { under = e.target.checked; app.redraw(300); });
      $("[data-wide]", p).onclick = () => { sl((lo = Math.round((lo * 0.7) / 25000) * 25000)); sh((hi = Math.round((hi * 1.35) / 25000) * 25000)); app.redraw(420); };
    },
    draw(app, { first, dur }) {
      const s = app.L.strips("area"), p = app.panel, cap = under ? app.buyer.S.budget : Infinity, test = (d) => d.price >= lo && d.price <= hi && d.price <= cap, t = sum(app.homes, test, "area"), both = t.ny.n && t.sf.n; this.sync();
      for (const c of CITIES) $(`[data-r-${c}]`, p).innerHTML = t[c].n ? `<strong>${homes_(t[c].n)}</strong>, median <strong>${area(t[c].median)}</strong>` : "No homes";
      $("[data-wide]", p).hidden = !!both;
      const top = Math.min(hi, cap), over = app.buyer && hi > app.buyer.S.budget && !under ? ` Some of these homes cost more than your ${usd(app.buyer.S.budget)} budget.` : "";
      $("[data-say]", p).textContent = (both ? `Between ${usd(lo)} and ${usd(top)}, the median home ${t.sf.median === t.ny.median ? "has the same size in both cities" : `has ${num(Math.abs(t.sf.median - t.ny.median))} more square feet in ${t.sf.median > t.ny.median ? "San Francisco" : "New York"}`}.` : "One city has no homes in this range, so there is no comparison.") + over + small(Math.min(t.ny.n, t.sf.n));
      app.stage.arrange(at(s.pts, s.r, (d) => ({ o: test(d) ? 0.95 : 0.1 })), { dur: first ? 850 : dur, stagger: first ? 160 : 0 });
      const med = CITIES.filter((c) => t[c].n), marks = centers(app, "area", { ny: t.ny.median ?? 1000, sf: t.sf.median ?? 1000 }, "Median", area).filter((g) => med.some((c) => g.key.startsWith("mid:" + c)));
      app.stage.guides([...stripGuides(app, "area", (c) => `${CITY[c]}: ${homes_(t[c].n)}`), ...marks], { dur: first ? 800 : Math.max(200, dur), enter: first ? 500 : 0 });
    } };
};

const o2 = (a) => {
  let mine = false;
  return { kind: "chart", title: "Does building age change the picture?", inspect: true,
    head: () => ["Median price per square foot by construction era", `Large circles are medians, with the number of homes in brackets.${a.buyer ? " Each gridline is double the last." : ""}`],
    html: () => `<h1>Does building age change the picture?</h1><p>Would the price difference shrink if we compared buildings from the same era?</p><p data-say aria-live="polite"></p>${a.buyer ? `<label class="check"><input type="checkbox" data-mine> Only homes that fit my choices</label>` : ""}<p class="caption">Year built does not tell us whether a home has been renovated.</p>${back}`,
    mount(app, p) { $("[data-mine]", p)?.addEventListener("change", (e) => { mine = e.target.checked; app.redraw(500); }); },
    draw(app, { first, dur }) {
      const R = app.L.buyer ? app.L.cols("era") : app.L.rows("era"), test = mine ? app.buyer.ok : () => true;
      const per = ERAS.map(([x, y]) => sum(app.homes, (d) => test(d) && d.year >= x && d.year < y, "ppsf")), can = per.filter((t) => t.ny.n && t.sf.n), up = can.filter((t) => t.ny.median > t.sf.median).length;
      const n = per.reduce((s, t) => s + t.n, 0), thin = per.some((t) => CITIES.some((c) => t[c].n && t[c].n < 10));
      $("[data-say]", app.panel).textContent = mine ? `Among the ${homes_(n)} that fit your choices, ${!can.length ? "no era has homes in both cities to compare." : `New York has the higher median in ${up} of the ${can.length} eras we can compare.`}${thin ? " Some of these groups are very small." : ""}` : "Across the full sample, the New York median stays higher in all three eras.";
      app.stage.arrange(at(R.pts, R.r, (d) => ({ o: test(d) ? 0.36 : 0.05 })), { dur: first ? 850 : dur, stagger: first ? 160 : 0 });
      app.stage.guides((app.L.buyer ? colGuides : rowGuides)(app, "era", test, { late: first ? 450 : 0, title: app.L.buyer ? "Price per square foot" : "Price per square foot. Each gridline is double the last." }), { dur: first ? 800 : dur, enter: first ? 400 : 0 });
    } };
};

const o3 = () => ({ kind: "center", title: "How can the cheaper home cost more?", drift: 0.4, beats: [230, 480, 900, 1200, 1500],
  html: () => `<h1>How can the cheaper home cost more?</h1><p>Imagine two homes. Which one costs less to buy?</p><div class="cards2"><button type="button" data-p="a">1,000 sq ft<br>at $900 per square foot<strong>$900,000</strong></button><button type="button" data-p="b">1,500 sq ft<br>at $700 per square foot<strong>$1,050,000</strong></button></div><p data-say aria-live="polite">Pick one to see both prices.</p><p class="caption">These are made-up homes, chosen to make the sums easy.</p>${back}`,
  mount(a, p) { const box = $(".cards2", p), b = $$("button", box); $$("strong", box).forEach((s) => s.setAttribute("aria-hidden", "true")); b.forEach((n) => (n.onclick = () => { box.classList.add("shown"); $$("strong", box).forEach((s) => s.removeAttribute("aria-hidden")); b.forEach((m) => m.setAttribute("aria-pressed", m === n)); $("[data-say]", p).textContent = `${n.dataset.p === "a" ? "Yes, that one." : "It is the other one."} The larger home costs $200 less per square foot and $150,000 more overall.`; })); },
  draw(a, { dur }) { const f = a.L.field(a.news ? "split" : "mix"); a.stage.arrange(at(f.pts, f.r, () => ({ o: 0.12 })), { dur }); a.stage.guides([]); } });

const o4 = (a, { home }) => {
  const c = a.buyer?.crit(), d = home;
  const tests = d && c ? [["Budget", `Up to ${usd(c.budget)}`, usd(d.price), d.price > c.budget && `Raise by ${usd(d.price - c.budget)}`, { budget: d.price }], ["Floor area", c.area ? `At least ${area(c.area)}` : "Any size", area(d.area), d.area < c.area && `Lower by ${area(c.area - d.area)}`, { area: d.area }], ["Bedrooms", c.beds ? `${c.beds} or more` : "Any", bedText(d.beds), d.beds < c.beds && `Lower to ${Math.floor(d.beds)}`, { beds: Math.floor(d.beds) }], ["Bathrooms", c.baths ? `${c.baths} or more` : "Any", bathText(d.baths), d.baths < c.baths && `Lower to ${Math.floor(d.baths)}`, { baths: Math.floor(d.baths) }], ["Year built", c.years ? span(c.years) : "Any year", `${d.year}`, c.years && (d.year < c.years[0] || d.year > c.years[1]) && `Include ${d.year}`, c.years && { years: [Math.min(c.years[0], d.year), Math.max(c.years[1], d.year)] }]] : [];
  const fails = tests.filter((t) => t[3]), next = Object.assign({}, c, ...fails.map((t) => t[4]));
  return { kind: "chart", title: "Which requirement ruled this home out?", inspect: true,
    head: () => ["One home against your choices", "The ringed circle is this home. Gold lines show your budget and smallest size."],
    html: () => (!d ? `<h1>Which requirement ruled this home out?</h1><p>Pick a faded circle in the story first.</p>${back}` : `<h1>Which requirement ruled this home out?</h1><p>${a.buyer.S.saved.includes(d.id) ? "You saved this home. " : ""}${fails.length ? `This ${cityTag(d.city)} home misses ${fails.length === 1 ? "one of your choices" : `${fails.length} of your choices`} as they stand now.` : `This ${cityTag(d.city)} home fits all your choices.`}</p><div class="scroller"><table><thead><tr><th scope="col">Choice</th><th scope="col">Yours</th><th scope="col">This home</th><th scope="col">Smallest change</th></tr></thead><tbody>${tests.map(([n, y, t, f]) => `<tr class="${f ? "fail" : ""}"><th scope="row">${n}</th><td>${y}</td><td>${t}</td><td>${f || "None needed"}</td></tr>`).join("")}</tbody></table></div><div class="acts" data-d="700"><button type="button" class="go" data-return>Back to story</button>${fails.length ? `<button type="button" class="alt" data-try>Make ${fails.length === 1 ? "this change" : "these changes"}</button>` : ""}</div>`),
    mount(app, p) { $("[data-try]", p)?.addEventListener("click", () => app.makeTrade(next)); },
    draw(app, { first, dur }) { const s = app.L.scatter(); app.stage.arrange(at(s.pts, s.r, (e) => (e === d ? { o: 1, ring: 1, r: s.r * 1.7 } : { o: app.buyer.ok(e) ? 0.55 : 0.08 })), { dur: first ? 750 : dur }); app.stage.guides([...scatterAxes(app), ...limits(app, c)], { dur: 700, enter: first ? 350 : 0 }); } };
};

const o5 = (a) => {
  const hill = a.context?.().id === "c3"; let lo = hill ? 1000 : a.news?.W.lo ?? WINDOW[0], hi = lo + 500, cut = 20; const lo0 = lo, hi0 = hi;
  const LOS = [...Array(17)].map((_, i) => lo0 - 400 + i * 50).filter((v) => v >= 300 && v < hi0), HIS = [...Array(21)].map((_, i) => hi0 - 400 + i * 50).filter((v) => v > lo0), CUTS = [5, 10, 15, 20, 25, 30, 40, 50, 60, 80, 120, 240];
  const base = (d) => d.area >= lo0 && d.area < hi0 && (!hill || d.elev < 20), test = (d) => d.area >= lo && d.area < hi && (!hill || d.elev < cut);
  const pub = hill || lo0 === 1000 ? "Published" : "Your window";
  return { kind: "chart", title: "How much does the cutoff matter?", inspect: true,
    head: () => [hill ? "Homes of similar size below a chosen elevation" : "Homes inside a size window you can adjust", "Bright homes are inside the boundary."],
    html: () => `<h1>How much does the cutoff matter?</h1><p>Would a slightly different boundary change the headline?${hill ? "" : " Move one edge at a time. The other returns to where it started."}</p><div class="controls">${hill ? slider("cut", "Elevation below", CUTS, cut, (v) => `${num(v)} m`) : slider("lo", "Smallest size", LOS, lo, area) + slider("hi", "Up to, not including", HIS, hi, area)}</div><table><thead><tr><th scope="col"></th><th scope="col">${pub}</th><th scope="col">Yours</th></tr></thead><tbody data-body></tbody></table><p class="caption" data-say aria-live="polite"></p>${back}`,
    mount(app, p) {
      if (hill) return void onSlide(p, "cut", CUTS, (v) => `${num(v)} m`, (v) => { cut = v; app.redraw(300); });
      const sl = onSlide(p, "lo", LOS, area, (v) => { lo = v; sh((hi = hi0)); app.redraw(300); }), sh = onSlide(p, "hi", HIS, area, (v) => { hi = v; sl((lo = lo0)); app.redraw(300); });
    },
    draw(app, { first, dur }) {
      const p = app.panel, s = app.L.scatter(), t0 = sum(app.homes, base), t = sum(app.homes, test), gap = (x) => (x.ny.n && x.sf.n ? x.ny.median - x.sf.median : null), show = (x) => (x == null ? "Not available" : `${x < 0 ? "−" : ""}${usd(Math.abs(x))}`), cell = (x) => (x.n ? `${usd(x.median)} (${x.n})` : "No homes (0)");
      $("[data-body]", p).innerHTML = CITIES.map((c) => `<tr><th scope="row">${CITY[c]}</th><td>${cell(t0[c])}</td><td>${cell(t[c])}</td></tr>`).join("") + `<tr><th scope="row">Gap</th><td>${show(gap(t0))}</td><td>${show(gap(t))}</td></tr>`;
      const few = CITIES.filter((c) => t[c].n && t[c].n < 10);
      $("[data-say]", p).textContent = (gap(t) == null ? "One city has no homes here, so there is no comparison." : gap(t) > 0 ? "New York still has the higher median here." : "With this boundary, New York no longer has the higher median.") + (few.length ? ` ${few.map((c) => CITY[c]).join(" and ")} ${few.length > 1 ? "have" : "has"} fewer than 10 homes, so one home can move the median.` : "") + " This describes the sample. It does not explain the gap.";
      app.stage.arrange(at(s.pts, s.r, (d) => ({ o: test(d) ? 0.92 : 0.09 })), { dur: first ? 800 : dur });
      app.stage.guides([...scatterAxes(app), ...windowGuides(app, lo, hi, test)], { dur: first ? 800 : 260, enter: first ? 450 : 0 });
    } };
};

export const visits = { n2v, h3v, n9v, o1, o2, o3, o4, o5 };
