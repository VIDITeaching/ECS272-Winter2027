// The sample, the rules for counting it, and how numbers are printed.
// data/clean.mjs makes this file. See data/README.md for its source and what was removed.
const SOURCE = new URL("../data/housing.csv", import.meta.url);

// Figures quoted in the copy. They are filled in from the file, so text and charts always agree.
export const FACTS = {};

export const CITY = { ny: "New York", sf: "San Francisco" };
export const CITIES = ["ny", "sf"];

// One object per CSV row. The id is the row's place in the file, set before any sort or filter.
export async function loadHomes() {
  const res = await fetch(SOURCE);
  if (!res.ok) throw new Error(`housing.csv: ${res.status}`);
  const [head, ...rows] = (await res.text()).trim().split(/\r?\n/);
  const cols = head.split(",");
  const homes = rows.map((line, id) => {
    const v = Object.fromEntries(line.split(",").map((x, i) => [cols[i], +x]));
    return { id, city: v.in_sf ? "sf" : "ny", price: v.price, area: v.sqft, beds: v.beds, baths: v.bath, year: v.year_built, ppsf: v.price_per_sqft, elev: v.elevation };
  });
  const of = (c, test = () => true) => homes.filter((d) => d.city === c && test(d)), mid = (c, f, test) => median(of(c, test).map((d) => d[f]));
  const gap = (f, test) => mid("ny", f, test) - mid("sf", f, test), between = (f, a, b) => (d) => d[f] >= a && d[f] < b;
  Object.assign(FACTS, {
    all: homes.length, ny: of("ny").length, sf: of("sf").length,
    low: Math.min(...homes.map((d) => d.price)), high: Math.max(...homes.map((d) => d.price)),
    price: { ny: mid("ny", "price"), sf: mid("sf", "price"), gap: gap("price") },
    areaGap: -gap("area"), midGap: gap("price", between("area", 500, 1000)), tiny: of("ny", between("area", 0, 500)).length,
    lowGap: gap("price", (d) => d.area >= 1000 && d.area < 1500 && d.elev < 20),
    nyTop: Math.max(...of("ny").map((d) => d.elev)), lowPpsf: mid("sf", "ppsf", between("elev", 0, 20)), highPpsf: mid("sf", "ppsf", between("elev", 80, Infinity)),
  });
  return homes;
}

export const median = (a) => {
  const s = [...a].sort((x, y) => x - y), n = s.length;
  return n ? (n % 2 ? s[n >> 1] : (s[n / 2 - 1] + s[n / 2]) / 2) : null;
};
export const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null);
export const sum = (homes, test, field = "price") => {
  const out = {};
  for (const c of CITIES) {
    const rows = homes.filter((d) => d.city === c && test(d));
    out[c] = { n: rows.length, median: median(rows.map((d) => d[field])) };
  }
  out.n = out.ny.n + out.sf.n;
  return out;
};

// Inclusive at every limit: a home priced at the budget is affordable.
export const matches = (d, c) => d.price <= c.budget && d.area >= c.area && d.beds >= c.beds && d.baths >= c.baths && (!c.years || (d.year >= c.years[0] && d.year <= c.years[1]));
export const span = ([a, b]) => (a === b ? `${a}` : `${a} to ${b}`);

export const SIZE_BANDS = [[0, 500, "Under 500"], [500, 1000, "500–999"], [1000, 1500, "1,000–1,499"], [1500, 2000, "1,500–1,999"], [2000, 3000, "2,000–2,999"], [3000, Infinity, "3,000 and up"]];
export const ELEV_BANDS = [[0, 20, "0–19"], [20, 40, "20–39"], [40, 80, "40–79"], [80, Infinity, "80+"]];
export const ERAS = [[0, 1940, "Before 1940"], [1940, 1980, "1940–1979"], [1980, Infinity, "1980 onward"]];
// The same three periods with other dividing years.
export const erasFrom = (a, b) => [[0, a, `Before ${a}`], [a, b, `${a}–${b - 1}`], [b, Infinity, `${b} onward`]];
// The two decades before 1900 hold 11 homes between them, so they share a column.
export const DECADES = [[0, 1900, "1800s"], ...[...Array(12)].map((_, i) => [1900 + i * 10, 1910 + i * 10, `${1900 + i * 10}s`])];
export const WINDOW = [1000, 1500];
export const bandOf = (bands, v) => bands.findIndex(([a, b]) => v >= a && v < b);

// City names in running text. Both stories print them in the city color.
export const CITY_NAMES = /(New York|San Francisco)(?:['’]s|:)?/g;
export const cityOf = (name) => (name.startsWith("New") ? "ny" : "sf");

export const num = (v) => v.toLocaleString("en-US", { maximumFractionDigits: 1 });
export const usd = (v) => (v == null ? "Not available" : "$" + v.toLocaleString("en-US", { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 }));
export const usdM = (v) => (v >= 1e6 ? `$${Math.round(v / 1e4) / 100}M` : `$${Math.round(v / 1e3)}K`);
export const area = (v) => `${num(v)} sq ft`;
export const bedText = (v) => (v === 0 ? "Studio" : `${v} bed${v === 1 ? "" : "s"}`);
export const bathText = (v) => `${v} bath${v === 1 ? "" : "s"}`;
export const homes_ = (n) => `${n} home${n === 1 ? "" : "s"}`;
