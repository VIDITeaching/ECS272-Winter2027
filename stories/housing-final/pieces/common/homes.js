// What the housing pieces share: the data, how numbers are printed, and what the reader
// has chosen. Each piece keeps its own chart code. The colors are in piece.css.
import * as d3 from "d3";

export const cityName = (d) => (d.in_sf ? "San Francisco" : "New York");

// Every listing, read from housing.csv beside the pieces. Each row is one home:
// in_sf, beds, bath, price, year_built, sqft, price_per_sqft, elevation.
export const loadHomes = () => d3.csv("housing.csv", d3.autoType);

// The lower quarter, the middle and the upper quarter of one field.
export function spread(rows, field) {
  const sorted = rows.map(field).sort(d3.ascending);
  return [0.25, 0.5, 0.75].map((p) => d3.quantile(sorted, p));
}

export const usd = (v) => `$${Number.isInteger(v) ? d3.format(",")(v) : d3.format(",.2f")(v)}`;
export const area = (v) => `${d3.format(",")(Math.round(v * 10) / 10)} sq ft`;
export const times = (v) => `${d3.format(".2f")(v)} times`;
export const percent = (v) => `${Math.round(v * 1000) / 10} percent`;

// Puts each number into the words of a plain page: <b data-n="name"></b> takes facts.name.
export function fill(facts) {
  for (const el of document.querySelectorAll("[data-n]")) {
    el.classList.add("num");
    el.textContent = facts[el.dataset.n] ?? "";
  }
}

// What the reader has chosen on any piece, kept for the next piece they open.
// budget is in dollars, need is the fewest bedrooms (0 to 4), built is "any", "old" (before
// 1950), "mid" (1950 to 1999) or "new" (2000 or later). A value kept that is none of these is
// read as the starting one.
const KEY = "housing.reader", START = { budget: 1000000, need: 3, built: "any" };
const BUDGET = [300000, 30000000], BUILT = ["any", "old", "mid", "new"];
export function reader() {
  let kept = {};
  try { kept = JSON.parse(localStorage.getItem(KEY) ?? "{}") ?? {}; } catch { /* nothing kept that can be read */ }
  const budget = Number(kept.budget);
  return {
    budget: Number.isFinite(budget) && typeof kept.budget !== "boolean" && kept.budget !== null ? Math.max(BUDGET[0], Math.min(BUDGET[1], Math.round(budget / 10000) * 10000)) : START.budget,
    need: [0, 1, 2, 3, 4].includes(kept.need) ? kept.need : START.need,
    built: BUILT.includes(kept.built) ? kept.built : START.built,
  };
}
export function choose(part) {
  const next = { ...reader(), ...part };
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage is off, so the choice lasts for this piece only */ }
  return next;
}
