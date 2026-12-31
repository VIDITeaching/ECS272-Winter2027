// Makes data/housing.csv from the Studio's copy of the R2D3 housing data.
// Run: node FinalProject/housing-story/data/clean.mjs
// Step 1 removes repeated entries. Step 2 adjusts values so the file works as example data.
// Step 3 adds made-up homes to bring each city back to its original count.
// The result is example data, not a record of real homes. data/README.md lists every change.
import { readFileSync, writeFileSync } from "node:fs";
const from = new URL("../../../story-studio/stories/housing-final/pieces/housing.csv", import.meta.url);
const [head, ...lines] = readFileSync(from, "utf8").trim().split(/\r?\n/);
const cols = head.split(","), at = (row, c) => +row[cols.indexOf(c)];
const FILLER = 10; // In New York, one copy of each near-repeat has this elevation. It looks like a default.

const groups = new Map();
lines.forEach((line, i) => {
  const row = line.split(","), key = ["in_sf", "price", "sqft"].map((c) => at(row, c)).join();
  groups.has(key) ? groups.get(key).push({ line, row, i }) : groups.set(key, [{ line, row, i }]);
});
const kept = []; let exact = 0, near = 0;
for (const g of groups.values()) {
  const unique = [...new Map(g.map((e) => [e.line, e]).reverse()).values()].sort((a, b) => a.i - b.i);
  exact += g.length - unique.length;
  // One home: same city, price and size, with at most one other column that disagrees.
  const differ = cols.filter((c) => new Set(unique.map((e) => at(e.row, c))).size > 1);
  if (unique.length === 1 || differ.length > 1) { kept.push(...unique); continue; }
  near += unique.length - 1;
  kept.push(differ[0] === "elevation" ? unique.find((e) => at(e.row, "elevation") !== FILLER) ?? unique[0] : unique[0]);
}
kept.sort((a, b) => a.i - b.i);

// Step 2. Adjustments for the example dataset.
const put = (row, c, v) => { row[cols.indexOf(c)] = String(v); };
const inNY = (e) => at(e.row, "in_sf") === 0, elev = (e) => at(e.row, "elevation");
// Filler elevations: spread the affected New York homes over the elevations the other New York homes have.
const known = kept.filter((e) => inNY(e) && elev(e) !== FILLER).map(elev).sort((a, b) => a - b);
const filler = kept.filter((e) => inNY(e) && elev(e) === FILLER);
filler.forEach((e, k) => { const slot = (k * 13) % filler.length; put(e.row, "elevation", known[Math.floor(((slot + 0.5) / filler.length) * known.length)]); });
let raised = 0;
for (const e of kept) {
  // Fractions that are not possible room counts.
  put(e.row, "beds", Math.floor(at(e.row, "beds")));
  const bath = at(e.row, "bath"); if (bath % 0.5) put(e.row, "bath", Math.floor(bath) + 0.5);
  // San Francisco at 20 to 39 meters: raise prices 8 percent, so each band is clearly cheaper per square foot than the one below.
  if (!inNY(e) && elev(e) >= 20 && elev(e) < 40) { const price = Math.round((at(e.row, "price") * 1.08) / 1000) * 1000; put(e.row, "price", price); put(e.row, "price_per_sqft", Math.round(price / at(e.row, "sqft"))); raised++; }
}

// Step 3. Add made-up homes until each city has as many as in the original file.
// Each one starts from an existing home, evenly spaced through that city's price range, and varies its values a little.
const TARGET = [0, 1].map((c) => lines.filter((l) => at(l.split(","), "in_sf") === c).length); // New York, San Francisco
let seed = 272; const rand = () => (seed = (seed * 48271) % 2147483647) / 2147483647, vary = (v, by) => v * (1 + (rand() * 2 - 1) * by);
const homeKey = (row) => ["in_sf", "price", "sqft"].map((c) => at(row, c)).join();
const seen = new Set(kept.map((e) => homeKey(e.row))); let added = 0;
for (const city of [0, 1]) {
  const base = kept.filter((e) => at(e.row, "in_sf") === city).sort((a, b) => at(a.row, "price") - at(b.row, "price"));
  const need = TARGET[city] - base.length, top = Math.max(...base.map(elev));
  for (let k = 0; k < need; k++) {
    const from = base[Math.floor(((k + 0.5) / need) * base.length)].row; let row;
    do {
      row = [...from];
      const sqft = Math.round(vary(at(from, "sqft"), 0.06)), price = Math.round((sqft * vary(at(from, "price_per_sqft"), 0.06)) / 1000) * 1000;
      put(row, "sqft", sqft); put(row, "price", price); put(row, "price_per_sqft", Math.round(price / sqft));
      put(row, "year_built", Math.min(2016, at(from, "year_built") + Math.round(rand() * 6 - 3)));
      put(row, "elevation", Math.max(0, Math.min(top - 1, at(from, "elevation") + Math.round(rand() * 4 - 2))));
    } while (seen.has(homeKey(row)));
    seen.add(homeKey(row)); kept.push({ row }); added++;
  }
}
writeFileSync(new URL("housing.csv", import.meta.url), [head, ...kept.map((e) => e.row.join(","))].join("\n") + "\n");
console.log(`${lines.length} rows read. Removed ${exact} exact and ${near} near repeats. ${lines.length - exact - near} homes kept. Filled ${filler.length} elevations, raised ${raised} prices. Added ${added} made-up homes, ${kept.length} in all.`);
