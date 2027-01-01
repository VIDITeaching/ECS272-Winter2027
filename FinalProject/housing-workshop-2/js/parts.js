// Chart furniture shared by both routes and the optional visits.
import { FACTS, CITY, CITIES, DECADES, usd, usdM, num, median, mean } from "./data.js";

export const FAINT = 0.15;
export const at = (pts, r, look) => (d, i) => ({ x: pts[i].x, y: pts[i].y, r, ...look(d) });

export const clusterLabels = (app) => { const { c, R } = app.L.clusters(); return CITIES.map((k) => ({ key: "city:" + k, type: "text", front: true, x: c[k][0], y: c[k][1] - R - (app.L.narrow ? 8 : 20), text: `${CITY[k]} · ${FACTS[k]} homes`, cls: "lab " + k, anchor: "middle" })); };

// text(city) returns the line above each strip.
export function stripGuides(app, field, text) {
  if (app.L.buyer && field === "price") {
    const s = app.L.towers(), { F, narrow } = app.L, out = app.L.axis("price", "y", { y: s.y });
    for (const c of CITIES) out.push({ key: "base:" + c, type: "line", x1: s.base[c], x2: s.base[c], y1: F.y, y2: F.y + F.h, cls: "base" }, { key: "city:" + c, type: "text", front: true, x: s.base[c], y: F.y - (narrow ? 6 : 14), text: text(c), cls: "lab" });
    return out;
  }
  const s = app.L.strips(field), { F, narrow } = app.L, out = app.L.axis(field, "x", { x: s.x });
  for (const c of CITIES) {
    out.push({ key: "base:" + c, type: "line", x1: F.x, x2: F.x + F.w, y1: s.base[c], y2: s.base[c], cls: "base" });
    out.push({ key: "city:" + c, type: "text", front: true, x: F.x + 2, y: s.top[c] + (narrow ? 10 : 14), text: text(c), cls: "lab" });
  }
  return out;
}
// A marker for each city's average or median. It keeps its key, so it slides. split: the budget, so
// labels sit on the far side of that line.
export function centers(app, field, values, name, fmt, split = 0) {
  if (app.L.buyer && field === "price") return CITIES.flatMap((c) => {
    const s = app.L.towers(), y = s.y(values[c]), x = s.base[c];
    return [{ key: "mid:" + c, type: "line", front: true, x1: x, x2: x + s.wide, y1: y, y2: y, cls: "mid " + c }, { key: "mid:" + c + ":t", type: "text", front: true, x: x + s.wide - 2, y: values[c] < split ? y + 17 : y - 7, anchor: "end", text: `${name} ${fmt(values[c])}`, cls: "lab " + c }];
  });
  const s = app.L.strips(field), { F, narrow } = app.L, out = [];
  for (const c of CITIES) {
    const x = s.x(values[c]), top = s.top[c] + (narrow ? 24 : 36), flip = x > F.x + F.w * 0.62;
    out.push({ key: "mid:" + c, type: "line", front: true, x1: x, x2: x, y1: top, y2: s.base[c], cls: "mid " + c });
    out.push({ key: "mid:" + c + ":t", type: "text", front: true, x: x + (flip ? -8 : 8), y: top + 10, anchor: flip ? "end" : "start", text: `${name} ${fmt(values[c])}`, cls: "lab " + c });
  }
  return out;
}
export const budgetLineX = (app, x, budget) => { const { F, narrow } = app.L, p = Math.max(F.x, Math.min(F.x + F.w, x(budget))), end = p > F.x + F.w * 0.7; return [
  { key: "budget", type: "line", front: true, x1: p, x2: p, y1: F.y - (narrow ? 2 : 8), y2: F.y + F.h, cls: "limit" },
  { key: "budget:t", type: "text", front: true, x: p + (end ? -7 : 7), y: F.y - (narrow ? 4 : 10), anchor: end ? "end" : "start", text: `Your budget ${usd(budget)}`, cls: "lab red" }]; };
// The homebuyer's budget line. Price has one axis in that route, so the line stays at one height.
export const budgetLineY = (app, y, budget, under = false) => { const { F, narrow } = app.L, p = Math.max(F.y, Math.min(F.y + F.h, y(budget))); return [
  { key: "budget", type: "line", front: true, x1: F.x, x2: F.x + F.w, y1: p, y2: p, cls: "limit" },
  { key: "budget:t", type: "text", front: true, x: F.x + F.w - 4, y: under ? p + (narrow ? 14 : 18) : p - (narrow ? 5 : 8), anchor: "end", text: `Your budget ${usd(budget)}`, cls: "lab red" }]; };
export const scatterAxes = (app) => { const s = app.L.scatter(); return [...app.L.axis("area", "x", { x: s.x }), ...app.L.axis("price", "y", { y: s.y, title: "Price" })]; };
// The buyer's limits on the scatterplot: budget is a level line, smallest floor area an upright one.
export function limits(app, c, was) {
  const s = app.L.scatter(), { F, narrow } = app.L, out = [], priceY = (v) => Math.max(F.y, Math.min(F.y + F.h, s.y(v))), areaX = (v) => s.x(Math.max(280, v));
  if (was && was.budget !== c.budget) { const p = priceY(was.budget); out.push({ key: "budget:was", type: "line", front: true, x1: F.x, x2: F.x + F.w, y1: p, y2: p, cls: "limit was" }); }
  if (was && was.area !== c.area && was.area) { const p = areaX(was.area); out.push({ key: "min:was", type: "line", front: true, x1: p, x2: p, y1: F.y, y2: F.y + F.h, cls: "limit was" }); }
  out.push(...budgetLineY(app, s.y, c.budget));
  if (c.area) {
    const x = areaX(c.area), end = x > F.x + F.w * 0.7;
    out.push({ key: "min", type: "line", front: true, x1: x, x2: x, y1: F.y, y2: F.y + F.h, cls: "limit" });
    out.push({ key: "min:t", type: "text", front: true, x: x + (end ? -7 : 7), y: F.y - (narrow ? 4 : 10), anchor: end ? "end" : "start", text: `At least ${num(c.area)} sq ft`, cls: "lab red" });
  }
  return out;
}
// Grouped medians: two large markers per row, joined by a line, each labelled with value and count.
export function rowGuides(app, kind, test, { fmt = usd, share = 1, late = 0, names = true, title, bands } = {}) {
  const R = app.L.rows(kind, share, bands), { F, narrow } = app.L, field = R.field, out = [];
  out.push(...app.L.axis(field, "x", { x: R.x, x0: R.x0 + R.gut, title }).map((g) => (share < 1 && g.key !== field + ":name" && (g.x > F.x + F.w * share + 20 || (narrow && /:(250|1000):t$/.test(g.key))) ? null : g)).filter(Boolean));
  if (share < 1) for (const g of out) if (g.key === field + ":name") g.x = (R.x(240) + R.x(2500)) / 2;
  const cities = kind === "elev" ? ["sf"] : CITIES;
  R.bands.forEach(([, , name], i) => {
    if (names) out.push({ key: `row:${kind}:${i}`, type: "text", front: true, x: R.x0, y: F.y + R.rowH * (R.slot(i) + 0.52) + 4, text: name, cls: "lab" });
    if (i) out.push({ key: `rule:${kind}:${i}`, type: "line", x1: R.x0, x2: F.x + F.w, y1: F.y + R.rowH * i, y2: F.y + R.rowH * i, cls: "grid" });
    for (const c of cities) {
      const g = app.homes.filter((d) => d.city === c && test(d) && R.pts[d.id].row === i), y = R.lane(i, c);
      if (!g.length) { out.push({ key: `none:${kind}:${i}:${c}`, type: "text", front: true, x: R.x0 + R.gut + 6, y: y + 4, text: `${CITY[c]}: no homes here`, cls: "lab small", delay: late }); continue; }
      const tight = narrow && share < 1, m = median(g.map((d) => d[field])), x = R.x(m), end = x > F.x + F.w * share * (narrow ? 0.45 : 0.72);
      out.push({ key: `med:${kind}:${i}:${c}`, type: "circle", front: true, cx: x, cy: y, r: narrow ? 5.5 : 8, cls: "medal " + c, from: { r: 0 }, delay: late });
      out.push({ key: `med:${kind}:${i}:${c}:t`, type: "text", front: true, x: tight ? x : x + (end ? -1 : 1) * (narrow ? 9 : 14), y: tight ? y - 11 : y + 5, anchor: tight ? "middle" : end ? "end" : "start", text: tight ? fmt(m) : `${narrow && m >= 1e4 ? usdM(m) : fmt(m)} (${g.length})`, cls: "lab " + c, delay: late + 60 });
    }
  });
  return out;
}
// One line per city through its median price in each decade. Yellow fills the space between the lines.
export function decadeGuides(app, late = 0) {
  const D = app.L.decades(), { F, narrow } = app.L, out = [], xy = (p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
  for (let v = 0; v <= 5e6; v += 1e6) out.push({ key: "dec:y" + v, type: "line", x1: F.x, x2: F.x + F.w, y1: D.y(v), y2: D.y(v), cls: v ? "grid" : "base" }, { key: `dec:y${v}:t`, type: "text", x: F.x - (narrow ? 5 : 11), y: D.y(v) + 4, anchor: "end", text: v ? usdM(v) : "$0", cls: "tick" });
  out.push({ key: "dec:gap", type: "path", d: `M${D.dots.ny.map(xy).join("L")}L${[...D.dots.sf].reverse().map(xy).join("L")}Z`, cls: "gapzone", delay: late + 900 });
  for (const c of CITIES) D.dots[c].forEach((p, k) => {
    const q = D.dots[c][k + 1], up = c === "ny";
    if (q) out.push({ key: `dec:${c}:${k}`, type: "line", x1: p.x, y1: p.y, x2: q.x, y2: q.y, cls: "mid " + c, from: { x2: p.x, y2: p.y }, delay: late + k * 55 });
    else out.push({ key: "city:" + c, type: "text", front: true, x: F.x + F.w, y: up ? p.y - p.r - 9 : Math.max(...D.dots[c].slice(narrow ? -5 : -3).map((s) => s.y + s.r)) + (narrow ? 13 : 19), anchor: "end", text: `${CITY[c]} ${usdM(p.m)}`, cls: "lab " + c, delay: late });
  });
  DECADES.forEach(([, , name], i) => { if (!narrow || i % 3 === 1) out.push({ key: "dec:" + i, type: "text", x: F.x + D.w * (i + 0.5), y: F.y + F.h + (narrow ? 15 : 23), anchor: "middle", text: name, cls: "tick" }); });
  out.push({ key: "dec:name", type: "text", x: F.x + F.w / 2, y: F.y + F.h + (narrow ? 31 : 50), anchor: "middle", text: "Decade built", cls: "axis" });
  if (!narrow) out.push({ key: "dec:namey", type: "text", x: F.x - 58, y: F.y + F.h / 2, rot: -90, anchor: "middle", text: "Median price", cls: "axis" });
  return out;
}
// The distance between the two medians on a strip, shaded from top to bottom.
export function gapZone(app, m, late = 0, field = "price", text = `${usd(Math.abs(m.ny - m.sf))} gap`) {
  const s = app.L.strips(field), { F, narrow } = app.L, x = s.x(Math.min(m.ny, m.sf)), width = s.x(Math.max(m.ny, m.sf)) - x;
  return [{ key: "gap", type: "rect", front: true, x, y: F.y, width, height: F.h, cls: "gapzone", from: { width: 0 }, delay: late },
    { key: "gap:t", type: "text", front: true, x: x + width / 2, y: F.y - (narrow ? 4 : 10), anchor: "middle", text, cls: "lab red", delay: late + 300 }];
}
// Bedrooms across, bathrooms up, the two cities side by side in each box. Counts cover homes that pass test.
export function roomGrid(app, b, test) {
  const { F, narrow } = app.L, g = [], ico = narrow ? 17 : 21;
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
  for (const [key, cell] of Object.entries(b.cells)) { const n = cell.filter(test).length; if (n) g.push({ key: "cell:" + key, type: "text", front: true, x: b.mids[key], y: b.tops[key] - (narrow ? 2 : 5), anchor: "middle", text: num(n), cls: "lab " + key.slice(0, 2) }); }
  g.push({ key: "beds:name", type: "text", x: F.x + F.w / 2, y: F.y + F.h + (narrow ? 31 : 50), anchor: "middle", text: "Bedrooms", cls: "axis" }, { key: "beds:ico", type: "use", href: "#i-beds", x: F.x + F.w / 2 - (narrow ? 53 : 63), y: F.y + F.h + (narrow ? 18 : 34), width: ico, height: ico, cls: "ico" });
  g.push({ key: "baths:ico", type: "use", href: "#i-baths", x: narrow ? F.x - 25 : F.x - 59, y: narrow ? F.y - 17 : F.y + F.h / 2 + 46, width: ico, height: ico, cls: "ico" });
  if (!narrow) g.push({ key: "baths:name", type: "text", x: F.x - 44, y: F.y + F.h / 2, rot: -90, anchor: "middle", text: "Bathrooms", cls: "axis" });
  return g;
}
// On a phone an elevation band shows only where it starts.
export const brief = (name, short) => (short ? name.split("–")[0] : name);
// The same medians for the homebuyer, where price per square foot runs up and groups are columns.
export function colGuides(app, kind, test, { share = 1, late = 0, title } = {}) {
  const C = app.L.cols(kind, share), { F, narrow } = app.L, out = app.L.axis("ppsf", "y", { y: C.y, title });
  for (const g of out) if (g.type === "line") g.x2 = C.right;
  C.bands.forEach(([, , name], i) => {
    const mid = F.x + C.w * (i + 0.5);
    out.push({ key: `row:${kind}:${i}`, type: "text", x: mid, y: F.y + F.h + (narrow ? 15 : 23), anchor: "middle", text: brief(name, narrow && kind === "elev"), cls: "tick" });
    if (i) out.push({ key: `rule:${kind}:${i}`, type: "line", x1: F.x + C.w * i, x2: F.x + C.w * i, y1: F.y, y2: F.y + F.h, cls: "grid" });
    for (const c of kind === "elev" ? ["sf"] : CITIES) {
      const g = app.homes.filter((d) => d.city === c && test(d) && C.pts[d.id].row === i), x = C.lane(i, c);
      if (!g.length) { out.push({ key: `none:${kind}:${i}:${c}`, type: "text", front: true, x, y: F.y + F.h - 10, anchor: "middle", text: narrow ? "None" : "No homes", cls: "lab small", delay: late }); continue; }
      const m = median(g.map((d) => d.ppsf)), y = C.y(m), r = narrow ? 5.5 : 8, tag = (k, dy, text) => out.push({ key: `med:${kind}:${i}:${c}:${k}`, type: "text", front: true, x, y: y + dy, anchor: "middle", text, cls: "lab " + c, delay: late + 60 });
      out.push({ key: `med:${kind}:${i}:${c}`, type: "circle", front: true, cx: x, cy: y, r, cls: "medal " + c, from: { r: 0 }, delay: late });
      tag("t", -r - 6, usd(narrow ? Math.round(m) : m)); tag("n", r + 16, `(${g.length})`);
    }
  });
  return out;
}
export function windowGuides(app, lo, hi, test, { late = 0, label, gap } = {}) {
  const s = app.L.scatter(), { F, narrow } = app.L, x1 = s.x(Math.max(280, lo)), x2 = s.x(Math.min(8600, hi)), out = [];
  out.push({ key: "win", type: "rect", x: x1, y: F.y, width: x2 - x1, height: F.h, cls: gap ? "win plain" : "win" });
  out.push({ key: "win:t", type: "text", front: true, x: (x1 + x2) / 2, y: F.y - (narrow ? 4 : 10), anchor: "middle", text: label ?? `${num(lo)} to under ${num(hi)} sq ft`, cls: gap ? "lab" : "lab red" });
  const med = {}; for (const c of CITIES) med[c] = median(app.homes.filter((d) => d.city === c && test(d)).map((d) => d.price));
  const y = {}; for (const c of CITIES) if (med[c] != null) y[c] = s.y(med[c]);
  const ty = { ...y }; if (y.ny != null && y.sf != null && Math.abs(y.ny - y.sf) < 18) { const m = (y.ny + y.sf) / 2, u = y.ny <= y.sf ? -1 : 1; ty.ny = m + 9 * u; ty.sf = m - 9 * u; }
  const end = x2 > F.x + F.w * 0.72;
  for (const c of CITIES) if (y[c] != null) {
    out.push({ key: "mid:" + c, type: "line", front: true, x1, x2, y1: y[c], y2: y[c], cls: "mid " + c, delay: late });
    out.push({ key: "mid:" + c + ":t", type: "text", front: true, x: end ? x1 - 8 : x2 + 8, y: ty[c] + 5, anchor: end ? "end" : "start", text: `${narrow ? (c === "ny" ? "NY" : "SF") : CITY[c]} median ${narrow ? usdM(med[c]) : usd(med[c])}`, cls: "lab " + c, delay: late });
  }
  // With gap on, yellow marks the distance between the medians and the size window turns gray.
  if (gap && y.ny != null && y.sf != null) {
    const tall = Math.abs(y.ny - y.sf), room = tall > 44 !== end;
    out.push({ key: "gap", type: "rect", front: true, x: x1, y: Math.min(y.ny, y.sf), width: x2 - x1, height: tall, cls: "gapzone strong", from: { width: 0 }, delay: late });
    out.push({ key: "gap:t", type: "text", front: true, x: room ? x2 + 8 : x1 - 8, y: (y.ny + y.sf) / 2 + 5, anchor: room ? "start" : "end", text: `${usd(Math.abs(med.ny - med.sf))} gap`, cls: "lab red", delay: late });
  }
  return out;
}
export const stats = (homes, field, f) => Object.fromEntries(CITIES.map((c) => [c, f(homes.filter((d) => d.city === c).map((d) => d[field]))]));
export { mean, median };
