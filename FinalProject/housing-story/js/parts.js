// Chart furniture shared by both routes and the optional visits.
import { FACTS, CITY, CITIES, usd, usdM, num, median, mean } from "./data.js";

export const FAINT = 0.15;
export const at = (pts, r, look) => (d, i) => ({ x: pts[i].x, y: pts[i].y, r, ...look(d) });

export const clusterLabels = (app) => { const { c, R } = app.L.clusters(); return CITIES.map((k) => ({ key: "city:" + k, type: "text", front: true, x: c[k][0], y: c[k][1] - R - (app.L.narrow ? 8 : 20), text: `${CITY[k]} · ${FACTS[k]} homes`, cls: "lab " + k, anchor: "middle" })); };

// text(city) returns the line above each strip.
export function stripGuides(app, field, text) {
  const s = app.L.strips(field), { F, narrow } = app.L, out = app.L.axis(field, "x", { x: s.x, title: field === "price" ? "Price. Each gridline is double the last." : undefined });
  for (const c of CITIES) {
    out.push({ key: "base:" + c, type: "line", x1: F.x, x2: F.x + F.w, y1: s.base[c], y2: s.base[c], cls: "base" });
    out.push({ key: "city:" + c, type: "text", front: true, x: F.x + 2, y: s.top[c] + (narrow ? 10 : 14), text: text(c), cls: "lab " + c });
  }
  return out;
}
// A vertical marker for each city's average or median. It keeps its key, so it slides.
export function centers(app, field, values, name, fmt) {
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
export const scatterAxes = (app) => { const s = app.L.scatter(); return [...app.L.axis("area", "x", { x: s.x }), ...app.L.axis("price", "y", { y: s.y, title: "Price" })]; };
export function limits(app, c, was) {
  const s = app.L.scatter(), { F, narrow } = app.L, out = [], clampY = (v) => Math.max(F.y, Math.min(F.y + F.h, s.y(v))), y = clampY(c.budget);
  if (was && was.budget !== c.budget) { const p = clampY(was.budget); out.push({ key: "budget:was", type: "line", front: true, x1: F.x, x2: F.x + F.w, y1: p, y2: p, cls: "limit was" }); }
  if (was && was.area !== c.area && was.area) { const p = s.x(Math.max(280, was.area)); out.push({ key: "min:was", type: "line", front: true, x1: p, x2: p, y1: F.y, y2: F.y + F.h, cls: "limit was" }); }
  out.push({ key: "budget", type: "line", front: true, x1: F.x, x2: F.x + F.w, y1: y, y2: y, cls: "limit" });
  out.push({ key: "budget:t", type: "text", front: true, x: F.x + 6, y: y - 8, text: `Your budget ${usd(c.budget)}`, cls: "lab red" });
  if (c.area) {
    const x = s.x(Math.max(280, c.area)), end = x > F.x + F.w * 0.66;
    out.push({ key: "min", type: "line", front: true, x1: x, x2: x, y1: F.y, y2: F.y + F.h, cls: "limit" });
    out.push({ key: "min:t", type: "text", front: true, x: x + (end ? -8 : 8), y: F.y + (narrow ? 12 : 16), anchor: end ? "end" : "start", text: `At least ${num(c.area)} sq ft`, cls: "lab red" });
  }
  return out;
}
// Grouped medians: two large markers per row, joined by a line, each labelled with value and count.
export function rowGuides(app, kind, test, { fmt = usd, share = 1, late = 0, names = true, title } = {}) {
  const R = app.L.rows(kind, share), { F, narrow } = app.L, field = R.field, out = [];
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
export function windowGuides(app, lo, hi, test, { late = 0, label } = {}) {
  const s = app.L.scatter(), { F, narrow } = app.L, x1 = s.x(Math.max(280, lo)), x2 = s.x(Math.min(8600, hi)), out = [];
  out.push({ key: "win", type: "rect", x: x1, y: F.y, width: x2 - x1, height: F.h, cls: "win" });
  out.push({ key: "win:t", type: "text", front: true, x: (x1 + x2) / 2, y: F.y - (narrow ? 4 : 10), anchor: "middle", text: label ?? `${num(lo)} to under ${num(hi)} sq ft`, cls: "lab red" });
  const med = {}; for (const c of CITIES) med[c] = median(app.homes.filter((d) => d.city === c && test(d)).map((d) => d.price));
  const y = {}; for (const c of CITIES) if (med[c] != null) y[c] = s.y(med[c]);
  const ty = { ...y }; if (y.ny != null && y.sf != null && Math.abs(y.ny - y.sf) < 18) { const m = (y.ny + y.sf) / 2, u = y.ny <= y.sf ? -1 : 1; ty.ny = m + 9 * u; ty.sf = m - 9 * u; }
  const end = x2 > F.x + F.w * 0.72;
  for (const c of CITIES) if (y[c] != null) {
    out.push({ key: "mid:" + c, type: "line", front: true, x1, x2, y1: y[c], y2: y[c], cls: "mid " + c, delay: late });
    out.push({ key: "mid:" + c + ":t", type: "text", front: true, x: end ? x1 - 8 : x2 + 8, y: ty[c] + 5, anchor: end ? "end" : "start", text: `${narrow ? (c === "ny" ? "NY" : "SF") : CITY[c]} median ${narrow ? usdM(med[c]) : usd(med[c])}`, cls: "lab " + c, delay: late });
  }
  return out;
}
export const stats = (homes, field, f) => Object.fromEntries(CITIES.map((c) => [c, f(homes.filter((d) => d.city === c).map((d) => d[field]))]));
export { mean, median };
