// News reader route: Smaller Homes, Bigger Price Tags (N0 to N9). The page scrolls; the stage stays.
// N0 to N6 are here. The investigation from N7 on is in investigation.js.
import { App, $, $$, question, pace, slider, onSlide, LONG } from "./core.js";
import { FACTS, CITY, CITIES, WINDOW, SIZE_BANDS, usd, num, area, homes_, sum, median, mean } from "./data.js";
import { FAINT, at, stripGuides, centers, scatterAxes, windowGuides, rowGuides, gapZone, stats } from "./parts.js";
import { visits } from "./visits.js";
import { investigation } from "./investigation.js";
import { journey } from "./journey.js";

const app = new App({ route: "news", label: "News reader", count: 10 });
const W = { lo: WINDOW[0], two: false };
const inWin = (d, lo = W.lo) => d.area >= lo && d.area < lo + 500;
const millions = (v) => `$${(v / 1e6).toFixed(2)} million`;
const STARTS = [...Array(26)].map((_, i) => 500 + i * 100);
const field = (o) => { const f = app.L.field("split"); return at(f.pts, f.r, () => ({ o })); };
const sideLabels = () => { const { w, h, narrow } = app.L; return CITIES.map((c, i) => ({ key: "city:" + c, type: "text", front: true, x: narrow ? w / 2 : i ? w * 0.86 : w * 0.14, y: narrow ? (i ? h - 12 : 22) : 30, text: CITY[c], cls: "lab " + c, anchor: "middle" })); };
let top5, all, cut, least;


const priceHead = () => ["Home prices in New York and San Francisco", "Each circle is one home. Each gridline is double the last."];
const strips = (look) => { const s = app.L.strips("price"); return at(s.pts, s.r, look); };
const setAside = () => strips((d) => ({ o: 0.92, hollow: top5.has(d.id) ? 1 : 0 }));
const rowsAt = (o) => { const R = app.L.rows("size"); return at(R.pts, R.r, () => ({ o })); };
const cityName = (c) => CITY[c];

const STEPS = [
  { n: 0, kind: "center", title: "Opening", drift: 1, beats: LONG,
    html: () => `<h1>Smaller Homes, Bigger Price Tags</h1><p>The New York homes tend to be smaller than the ones in San Francisco. So why do they cost so much more?</p><p class="kick">Scroll to read ↓</p>`,
    draw(a, { first, dur }) { a.stage.arrange(field(0.75), { dur: first ? 1000 : dur, stagger: first ? 200 : 0 }); a.stage.guides(sideLabels(), { enter: first ? 700 : 0 }); } },

  { n: 1, kind: "chart", title: "Homes cost more in New York", inspect: true, head: priceHead,
    html: () => `<h1>Homes cost more in New York</h1><p>The average home in our sample costs ${millions(all.ny)} in New York and ${millions(all.sf)} in San Francisco. That makes New York almost twice as expensive.</p><p>What you get for your money also depends on the city. The same budget goes further in San Francisco than it does in New York.</p><div class="asks">${question("o1", "What does the same money buy?")}</div><p class="caption">Point at a circle, or tap it, to see that home.</p>`,
    draw(a, { first, dur }) {
      a.stage.arrange(strips(() => ({ o: 0.92 })), { dur: first ? 850 : dur, stagger: first ? 200 : 0 });
      const base = stripGuides(a, "price", cityName), full = [...base, ...centers(a, "price", all, "Average", millions)];
      if (!first) return a.stage.guides(full, { dur });
      if (a.stage.nodes.has("mid:ny")) return a.stage.guides(full, { enter: 300 });
      a.stage.guides(base, { enter: 500 }); a.after(1080, () => a.stage.guides(full, { fade: 420 }));
    } },

  { n: 2, kind: "chart", title: "Is it just a few expensive homes?", rail: "A few expensive homes", inspect: true, head: priceHead, beats: [230, 480, 1900],
    html: () => `<h1>Is it just a few expensive homes?</h1><p>One New York home costs ${millions(Math.max(...app.homes.filter((d) => d.city === "ny").map((d) => d.price))).replace("0 m", " m")}. A few prices like that can pull a whole average up. So let's set aside the five most expensive homes in each city, drawn here as dashed outlines.</p><p>Both averages drop, to ${millions(cut.ny)} in New York and ${millions(cut.sf)} in San Francisco. But New York still costs ${(cut.ny / cut.sf).toFixed(2)} times as much, down from ${(all.ny / all.sf).toFixed(2)}. A few expensive homes explain only a small part of the difference.</p>`,
    draw(a, { first, dur }) {
      const g = (v) => [...stripGuides(a, "price", cityName), ...centers(a, "price", v, "Average", millions)];
      a.stage.arrange(setAside(), { dur: first ? 700 : dur });
      if (!first) return a.stage.guides(g(cut), { dur });
      a.stage.guides(g(all), { enter: 300 }); a.after(1300, () => a.stage.guides(g(cut), { dur: 800 }));
    } },

  { n: 2, kind: "chart", title: "What does a typical home cost?", rail: "A typical home", inspect: true, head: priceHead, beats: [230, 700, 1200],
    html: () => { const m = stats(app.homes, "price", median); return `<h2>What does a typical home cost?</h2><p>We can describe a typical home without setting any aside. Line up a city's homes from cheapest to most expensive, and take the price in the middle. That is the median, and a few very expensive homes barely move it.</p><p>The median is ${usd(m.ny)} in New York and ${usd(m.sf)} in San Francisco. So a typical New York home costs <strong>${usd(m.ny - m.sf)}</strong> more than a typical San Francisco home.</p>`; },
    draw(a, { first, dur }) {
      const g = (v, n, f) => [...stripGuides(a, "price", cityName), ...centers(a, "price", v, n, f)], m = stats(a.homes, "price", median);
      a.stage.arrange(strips(() => ({ o: 0.92 })), { dur: first ? 650 : dur });
      if (!first) return a.stage.guides(g(m, "Median", usd), { dur });
      a.stage.guides(g(all, "Average", millions), { dur: 600, enter: 300 }); a.after(900, () => a.stage.guides(g(m, "Median", usd), { dur: 800 }));
    } },

  { n: 3, kind: "center", title: "What does the extra money buy?", rail: "The extra money", pin: 2, drift: 0.4,
    html: () => `<h1>What does the extra money buy?</h1><p class="line">A typical New York home costs <strong class="gap">${usd(FACTS.price.gap)}</strong> more than one in San Francisco. For that much extra, you might expect a bigger home.</p><p class="line late" data-late="1">In this sample, it's the other way around.</p>`,
    draw(a, { dur }) { const c = a.L.clusters(true); a.stage.arrange(at(c.pts, c.r, () => ({ o: a.L.narrow ? 0.18 : 0.26 })), { dur, stagger: 120 }); a.stage.guides([]); } },

  { n: 4, kind: "chart", title: "More money, less space", inspect: true,
    head: () => ["Floor area in New York and San Francisco", "The same homes, now arranged by size."],
    html: () => { const m = stats(app.homes, "area", median); return `<h1>More money, less space</h1><p>The median home has ${area(m.ny).replace("sq ft", "square feet")} in New York and ${area(m.sf).replace("sq ft", "square feet")} in San Francisco. So a typical New York home costs <strong class="gap">${usd(FACTS.price.gap)} more</strong>, yet it is about <strong class="gap">${Math.round(FACTS.areaGap / 50) * 50} square feet smaller</strong>.</p><p>These medians mix homes of every size, from ${num(Math.min(...app.homes.map((d) => d.area)))} to ${num(Math.max(...app.homes.map((d) => d.area)))} square feet. For a fair comparison, we need to look at homes of about the same size.</p>`; },
    draw(a, { first, dur }) {
      const s = a.L.strips("area"), m = stats(a.homes, "area", median), base = stripGuides(a, "area", cityName), full = [...base, ...centers(a, "area", m, "Median", area), ...gapZone(a, m, first ? 350 : 0, "area", `About ${Math.round(FACTS.areaGap / 50) * 50} sq ft`)];
      a.stage.arrange(at(s.pts, s.r, () => ({ o: 0.92 })), { dur: first ? 900 : dur, stagger: first ? 200 : 0 });
      if (!first) return a.stage.guides(full, { dur });
      a.stage.guides(base, { enter: 450 }); a.after(1080, () => a.stage.guides(full, { fade: 420 }));
    } },

  { n: 5, id: "n5", kind: "chart", title: "Same size, different price", inspect: true,
    head: () => [`Price and floor area of ${FACTS.all} homes`, "Move the shaded window to compare homes of another size."],
    html: () => `<h1>Same size, different price</h1><p data-finding></p><p data-hint></p>${slider("lo", "Move the window", STARTS, W.lo, (v) => `${num(v)}–${num(v + 499)} sq ft`)}<label class="check"><input type="checkbox" data-two> Only two-bedroom homes, 1,000–1,499 sq ft</label><button type="button" class="alt" data-reset hidden>Back to 1,000–1,499 sq ft</button><div class="asks">${question("o1", "What does the same money buy?")}${question("o5", "How much does the cutoff matter?")}</div>`,
    mount(a, p) {
      this.slide = onSlide(p, "lo", STARTS, (v) => `${num(v)}–${num(v + 499)} sq ft`, (v) => { W.lo = v; W.two = false; a.redraw(300); });
      $("[data-two]", p).onchange = (e) => { W.two = e.target.checked; if (W.two) W.lo = 1000; a.redraw(300); };
      $("[data-reset]", p).onclick = () => { W.lo = 1000; W.two = false; a.redraw(420); $("input[type=range]", p).focus({ preventScroll: true }); };
    },
    brush: { start(a, x) { const s = a.L.scatter(); this.off = Math.log(s.x.invert(x)) - Math.log(W.lo); }, move(a, x0, y0, x) { const v = Math.exp(Math.log(a.L.scatter().x.invert(x)) - this.off); W.lo = Math.max(500, Math.min(3000, Math.round(v / 100) * 100)); W.two = false; a.redraw(120); }, end() {} },
    leave(a) { if (a.opening) return; W.lo = 1000; W.two = false; },
    draw(a, { first, dur }) {
      const p = a.panel, s = a.L.scatter(), test = (d) => inWin(d) && (!W.two || d.beds === 2), t = sum(a.homes, test), home = W.lo === 1000 && !W.two;
      this.slide(W.lo); $("[data-two]", p).checked = W.two; $("[data-reset]", p).hidden = home;
      const gapOf = (x) => (x.ny.n && x.sf.n ? x.ny.median - x.sf.median : null), gap = gapOf(t), every = FACTS.price.gap;
      least ??= STARTS.reduce((m, lo) => { const v = gapOf(sum(a.homes, (d) => inWin(d, lo))); return v != null && v < m.v ? { lo, v } : m; }, { v: Infinity });
      $("[data-finding]", p).innerHTML = gap == null ? "One city has no homes in this window, so there is no gap to measure."
        : `Among ${W.two ? "two-bedroom " : ""}homes of ${num(W.lo)} to ${num(W.lo + 499)} square feet, a typical New York home costs <strong class="gap">${usd(gap)} more</strong> than one in San Francisco. Across all sizes, the gap was ${usd(every)}.`;
      $("[data-hint]", p).textContent = !W.two && W.lo === least.lo ? "This is the smallest gap of any window. Small homes come closest in price, but New York still costs more." : "Slide the window to find the size where the gap is smallest.";
      a.stage.arrange(at(s.pts, s.r, (d) => ({ o: test(d) ? 0.92 : FAINT })), { dur: first ? 900 : dur, stagger: first ? 180 : 0 });
      a.stage.guides([...scatterAxes(a), ...windowGuides(a, W.lo, W.lo + 500, test, { late: first ? 350 : 0 })], { dur: first ? 850 : Math.min(dur, 260), enter: first ? 700 : 0 });
    } },

  { n: 6, kind: "chart", title: "The bigger the home, the bigger the gap", rail: "Size and the gap", inspect: true,
    head: () => ["Median price in six size ranges", "Large circles are medians, with home counts in brackets. Small circles are homes."],
    html: () => {
      const g = SIZE_BANDS.map(([a, b, name]) => ({ name, t: sum(app.homes, (d) => d.area >= a && d.area < b) })).filter(({ t }) => t.ny.n && t.sf.n).map(({ name, t }) => ({ name: name.replace("–", " to "), gap: t.ny.median - t.sf.median })), low = g[0], mid = g[1], top = g.at(-1);
      return `<h1>The bigger the home, the bigger the gap</h1><p>Among homes of ${low.name} square feet, a typical New York home costs <strong class="gap">${usd(low.gap)}</strong> more than one in San Francisco. At ${mid.name} square feet, it costs <strong class="gap">${usd(mid.gap)}</strong> more. At 3,000 square feet and up, the difference reaches <strong class="gap">${usd(top.gap)}</strong>.</p><p>Comparing homes of similar size doesn't close the gap. New York costs more at every size we can compare, so something other than size must be playing a part.</p>`;
    },
    draw(a, { first, dur }) {
      const R = a.L.rows("size"), { F } = a.L, wide = F.x + F.w - R.x0, home = { x: R.x0, y: F.y + R.rowH * 2, width: wide, height: R.rowH };
      a.stage.arrange(rowsAt(0.3), { dur: first ? 900 : dur, stagger: first ? 160 : 0 });
      const bands = R.bands.map((_, i) => ({ key: i === 2 ? "win" : "band:" + i, type: "rect", ...home, y: F.y + R.rowH * i, o: i === 2 ? 1 : i % 2 ? 0 : 1, cls: i === 2 ? "win" : "band", from: i === 2 ? undefined : home }));
      a.stage.guides([...bands, ...rowGuides(a, "size", () => true, { late: first ? 650 : 0 })], { dur: first ? 850 : dur, enter: first ? 320 : 0 });
    } },

];

await app.start();
all = stats(app.homes, "price", mean);
top5 = new Set(CITIES.flatMap((c) => app.homes.filter((d) => d.city === c).sort((a, b) => b.price - a.price || a.id - b.id).slice(0, 5).map((d) => d.id)));
cut = stats(app.homes.filter((d) => !top5.has(d.id)), "price", mean);
app.news = { W, inWin }; app.visits = visits;

// The second half: the hub, its optional branches, the summary and the ending.
const second = investigation({ app, field, sideLabels, sizeScene: () => STEPS.find((s) => s.n === 6) });
STEPS.push(...second.steps);
const { hub, learned } = second;
STEPS.forEach((s) => (s.key = s.branch ? s.id : "n" + s.n));

history.scrollRestoration = "manual";
const CUE = `<button type="button" class="cue" data-next>Scroll to continue<span aria-hidden="true">↓</span></button>`;
const article = document.createElement("main"); article.className = "article";
STEPS.forEach((s, i) => {
  const sec = document.createElement("section"); sec.className = `step ${s.kind} ${s.cls ?? ""}${s.tall ? " tall" : ""}`; sec.style.setProperty("--k", s.pin ?? 1); sec.dataset.i = i; sec.dataset.n = s.n;
  if (STEPS.findIndex((t) => t.key === s.key) === i) sec.id = "piece-" + s.key.replace(/^n/, "");
  article.append(sec); s.el = sec; fill(s); s.mount?.(app, sec);
});
document.body.append(article);
// Scenes inside a branch that have more below them say so.
function fill(s) {
  s.el.innerHTML = `<div class="inner">${s.html(app)}${s.branch && !s.end ? CUE : ""}</div>`; pace(s.el.firstChild, s.beats);
  $$("h1,h2", s.el).forEach((h) => (h.tabIndex = -1));
}

// Only the open branch is in the page, between the hub and the summary. The rest wait, hidden.
const live = () => STEPS.filter((s) => !s.branch || s.branch === journey.state.open);
// Every place Next can land: one per scene, plus the held beats of N3 and N8.
const stops = () => live().flatMap((s) => [...Array(s.pin ?? 1)].map((_, sub) => ({ s, sub })));
function refresh() {
  for (const s of STEPS) s.el.hidden = !!s.branch && s.branch !== journey.state.open;
  hub.renew(hub.el);
  if (learned !== now && learned.rewrite()) { fill(learned); learned.el.style.setProperty("--k", learned.pin); }
}
// The summary shows as many findings as fit beside the chart. The oldest ones fold away first.
function fold(sub) {
  const inner = learned.el.firstChild, parts = $$("[data-beat]", inner), room = innerHeight - 51 - parseFloat(getComputedStyle(inner).paddingTop) - $("h1", inner).offsetHeight - 70, gap = 26;
  let used = parts.slice(0, sub + 1).reduce((n, p) => n + p.scrollHeight + gap, 0);
  parts.forEach((p, i) => { const past = !app.L.narrow && i < sub && used > room; if (past) used -= p.scrollHeight + gap; p.classList.toggle("past", past); });
}
let now = null, stop = 0, aimed = null, aimTimer = 0, seenTimer = 0, trip = null, tripTimer = 0;
const stacked = (s) => app.L.narrow && s?.kind === "chart";
const line = () => (stacked(now) ? 0.8 : 0.58) * innerHeight;
const late = (s) => $$("[data-late]:not(.acts)", s.el);
function topOf({ s, sub }) {
  const y = s.el.offsetTop;
  if (stacked(s)) return sub ? late(s)[sub - 1].getBoundingClientRect().top + scrollY - app.L.split - 90 : y - app.L.split;
  return y + sub * innerHeight + (sub ? 40 : s === STEPS[0] ? 0 : Math.min(innerHeight * 0.06, 50));
}
function subOf(s) {
  if (!((s.pin ?? 1) > 1)) return 0;
  if (stacked(s)) { const y = app.L.split + 130; return late(s).filter((n) => n.getBoundingClientRect().top < y).length; }
  return Math.max(0, Math.min(s.pin - 1, Math.floor((scrollY - s.el.offsetTop) / innerHeight + 0.45)));
}
function activate(s, dir) {
  const old = now;
  if (old) { old.el.classList.add("off"); old.el.classList.remove("on"); clearTimeout(old.t); old.t = setTimeout(() => old.el.classList.remove("off"), 420); }
  clearTimeout(s.t); s.el.classList.remove("off"); s.el.classList.add("on");
  now = s; app.panel = s.el; app.play(s, dir); app.progress(s.n, s.rail ?? s.title);
  // Optional scenes hold the bar where the hub left it, and say where the reader is inside the branch.
  if (s.branch) $(".track").setAttribute("aria-valuetext", `${s.n + 1} of ${app.count}, optional: ${s.rail}`);
  history.replaceState(history.state, "", "#" + s.key);
  // A scene counts as seen once it has been on screen for a moment, so scrolling past does not count.
  clearTimeout(seenTimer); if (s.branch) seenTimer = setTimeout(() => { journey.saw(s.id, s.branch, s.end); refresh(); }, 900);
}
function read() {
  if (app.visit || trip) return;
  const all = live(), y = scrollY + line(); let s = all[0];
  for (const t of all) if (t.el.offsetTop <= y) s = t;
  if (scrollY + innerHeight >= document.documentElement.scrollHeight - 4) s = all.at(-1);
  const sub = subOf(s), turned = s === now && s.turn && s.sub !== sub;
  if (s.turn) s.sub = sub;
  if (s !== now) activate(s, STEPS.indexOf(s) > STEPS.indexOf(now) ? 1 : -1); else if (turned) s.turn(app);
  $$("[data-late]", s.el).forEach((n) => n.classList.toggle("in", app.reduced || sub >= +n.dataset.late));
  if (s === learned) fold(sub);
  const places = stops(); stop = places.findIndex((p) => p.s === s && p.sub === sub);
  $(".rail .back").disabled = stop === 0; $(".rail .next").disabled = stop === places.length - 1;
}
// Move between scenes that are not neighbors. The copy lifts away, the page moves, and the homes travel
// from wherever they are. A second press does not wait for the first.
function travel(change) {
  const leaving = now; trip?.();
  document.activeElement?.blur?.(); leaving?.el.classList.remove("on"); aimed = null;
  const land = () => {
    clearTimeout(tripTimer); trip = null; const s = change(); refresh();
    scrollTo({ top: topOf({ s, sub: 0 }), behavior: "auto" }); read(); $("h1,h2", s.el)?.focus({ preventScroll: true });
  };
  trip = land; if (app.reduced) land(); else tripTimer = setTimeout(land, 230);
}
function enter(branch) {
  const steps = second.branches[branch], from = now?.key ?? "n7";
  travel(() => { const next = journey.done(branch) ? steps[0] : steps.find((s) => !journey.has(s.id)) ?? steps[0]; journey.enter(branch, from); return next; });
}
const toHub = () => travel(() => { journey.open(null); return hub; });
const toSummary = () => travel(() => { if (now === hub) journey.open(null); return learned; });
article.addEventListener("click", (e) => {
  const b = e.target.closest("[data-branch]"); if (b) return enter(b.dataset.branch);
  if (e.target.closest("[data-next]")) return app.go(1);
  const t = e.target.closest("[data-to]"); if (t) (t.dataset.to === "n7" ? toHub : toSummary)();
});

let ticking = false;
addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; read(); }); } }, { passive: true });
app.go = (by) => {
  if (app.visit) return;
  trip?.();
  const places = stops(); aimed = Math.max(0, Math.min(places.length - 1, (aimed ?? stop) + by)); // Rapid presses add up instead of fighting the scroll.
  clearTimeout(aimTimer); aimTimer = setTimeout(() => { aimed = null; }, 900);
  scrollTo({ top: topOf(places[aimed]), behavior: app.reduced ? "auto" : "smooth" });
};
$(".rail .back").onclick = () => app.go(-1); $(".rail .next").onclick = () => app.go(1);
app.suspend = () => { const kept = { y: scrollY, W: { ...W }, pinned: app.pinned, focus: document.activeElement }; app.opening = true; return kept; };
app.onvisit = () => { app.opening = false; };
app.restore = (from, opener) => {
  Object.assign(W, from.W); app.swap(null); scrollTo({ top: from.y, behavior: "auto" });
  const s = now; app.panel = s.el; app.play(s, 1);
  if (from.pinned) { app.pin(from.pinned); app.after(900, () => app.showTip(from.pinned, true)); }
  (opener?.isConnected ? opener : $("h1,h2", s.el))?.focus?.({ preventScroll: true });
};
app.onresize = () => { const s = stops()[stop]; if (s) scrollTo({ top: topOf(s), behavior: "auto" }); read(); };
app.context = () => now;
app.journey = journey;
// Links from before the branches existed still land on the matching scene.
const MOVED = { n10: "c3", n11: "n9", n12: "n9" };
const jump = (hash) => {
  const key = MOVED[hash.slice(1)] ?? hash.slice(1), s = STEPS.find((t) => t.key === key); if (!s || s === STEPS[0]) return;
  if (s.branch && s.branch !== journey.state.open) journey.enter(s.branch, "link");
  refresh(); scrollTo({ top: topOf({ s, sub: 0 }), behavior: "auto" });
};
refresh();
addEventListener("popstate", () => { if (app.visit) app.closeVisit(true); });
addEventListener("hashchange", () => { if (!app.visit) jump(location.hash); });
if (history.state?.visit) history.replaceState({}, "");
jump(location.hash); read();
window.story = app;
