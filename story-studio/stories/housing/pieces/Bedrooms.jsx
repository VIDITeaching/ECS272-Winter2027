// The opening "Bedrooms" of the housing story, as a React component. Its chart is a building
// with one floor for each number of bedrooms. Each window is one listing within the budget:
// New York's are to the left of the middle, and San Francisco's are to the right.
// The data is housing.csv, the data file beside this one.
// The data is from R2D3, A Visual Introduction to Machine Learning (CC BY-NC-SA 4.0).
// Do not copy the fonts, colors or layout of this example. Choose a style that fits your own
// story and audience.
import * as d3 from "d3";
import csv from "./housing.csv";

// The page is laid out for a window of 1200 by 750, and grows or shrinks with the window it is in. When the reader zooms
// in or out, which changes devicePixelRatio, it is left alone, so that the zoom works.
const fill = () => { document.body.style.zoom = Math.min(innerWidth / 1200, innerHeight / 750); };
let ratio = devicePixelRatio;
fill();
addEventListener("resize", () => { if (devicePixelRatio === ratio) fill(); ratio = devicePixelRatio; });

const BUDGET = 1000000, NEED = 3; // the most the family can pay, and the fewest bedrooms it needs
const FLOORS = ["Studio", "1 bedroom", "2 bedrooms", "3 bedrooms", "4+ bedrooms"]; // from the ground up

// The listings within the budget, counted for each city on each floor.
const listings = d3.csvParse(csv, d3.autoType).filter((d) => d.price <= BUDGET);
const floorOf = (d) => Math.min(4, Math.floor(d.beds));
function city(name, inSf, color, side) {
  const counts = FLOORS.map((_, floor) => listings.filter((d) => d.in_sf === inSf && floorOf(d) === floor).length);
  return { name, color, side, counts, all: d3.sum(counts), fit: d3.sum(counts.slice(NEED)) };
}
const ny = city("New York", 0, "var(--ny)", -1), sf = city("San Francisco", 1, "var(--sf)", 1); // the side: left is -1

// The measures of the chart. A floor holds three windows in each column, from the middle outward.
const WIDTH = 792, MIDDLE = WIDTH / 2, ROOF = 60, FLOOR = 119, GROUND = ROOF + FLOOR * FLOORS.length;
const CORE = 60, COLUMN = 16.6, ROW = 31, IN_COLUMN = 3; // CORE is half of the strip that names the floors
const floorY = (floor) => GROUND - (floor + 0.5) * FLOOR;
const rowEnd = (count) => CORE + Math.ceil(count / IN_COLUMN) * COLUMN;
const braceAt = ({ side, counts }) => MIDDLE + side * (rowEnd(Math.max(...counts.slice(NEED))) + 36); // beside the floors with enough bedrooms

const CSS = `
@import url("https://fonts.googleapis.com/css2?family=Libre+Franklin:wght@400;500;600&display=swap");
:root { --paper: #F4F4F0; --ink: #23221F; --soft: #55544C; --rule: #DAD9D0; --ny: #2B6083; --sf: #B04F2D; }
* { box-sizing: border-box; }
body { margin: 0; background: var(--paper); color: var(--ink); font: 17px/1.55 "Libre Franklin", Arial, sans-serif; }
main { display: grid; grid-template-columns: 312px minmax(0, 1fr); gap: 32px; max-width: 1200px; margin: 0 auto; padding: 22px 32px 10px; }
h1 { margin: 0 0 16px; font-size: 29px; line-height: 1.2; font-weight: 500; text-wrap: balance; }
p { margin: 0 0 16px; }
p:last-child { margin-bottom: 0; }
b { font-weight: 600; }
svg { display: block; width: 100%; }
svg text { font-size: 15px; fill: var(--soft); }
svg .strong { font-weight: 600; fill: var(--ink); }
svg .city { font-size: 19px; font-weight: 600; }
.legend { display: flex; flex-wrap: wrap; gap: 2px 20px; margin: 10px 0 0; font-size: 15px; line-height: 1.5; color: var(--soft); }
.legend span { display: flex; align-items: center; gap: 7px; }
.window { width: 10px; height: 16px; border-radius: 1px; }
.ny { background: var(--ny); }
.sf { background: var(--sf); }
.pale { opacity: .35; }
.source { margin: 6px 0 0; font-size: 14px; line-height: 20px; color: var(--soft); }
`;

// One city's half of the building.
function Side({ city: { name, color, side, counts, all, fit }, brace }) {
  const at = (distance) => MIDDLE + side * distance, anchor = side < 0 ? "end" : "start";
  const top = ROOF + 18, foot = ROOF + 2 * FLOOR - 18;
  return (
    <g>
      <text className="city" x={at(CORE)} y="19" textAnchor={anchor} style={{ fill: color }}>{name}</text>
      <text x={at(CORE)} y="42" textAnchor={anchor}>{all} listings at $1,000,000 or less</text>
      {counts.map((count, floor) => (
        <g key={floor}>
          <g fill={color} opacity={floor >= NEED ? 1 : 0.35}>
            {d3.range(count).map((n) => (
              <rect key={n} x={at(CORE + (Math.floor(n / IN_COLUMN) + 0.5) * COLUMN) - 6.8} y={floorY(floor) + (n % IN_COLUMN - 1) * ROW - 11.5} width="13.6" height="23" rx="1" />
            ))}
          </g>
          <text className={floor >= NEED ? "strong" : ""} x={at(rowEnd(count) + 8)} y={floorY(floor) + 5} textAnchor={anchor}>{count}</text>
        </g>
      ))}
      {/* What the two floors with enough bedrooms add up to. */}
      <path d={`M${brace} ${top}h${side * 6}V${foot}h${-side * 6}`} fill="none" stroke="var(--ink)" strokeWidth="1.4" />
      <text className="city" x={brace + side * 17} y={ROOF + FLOOR - 2} textAnchor={anchor} style={{ fill: color }}>{fit} of {all}</text>
      <text className="strong" x={brace + side * 17} y={ROOF + FLOOR + 20} textAnchor={anchor}>listings fit</text>
    </g>
  );
}

export default function Bedrooms() {
  return (
    <main>
      <style>{CSS}</style>
      <section>
        <h1>In these listings, only San Francisco has three bedrooms for up to $1 million</h1>
        <p>Say your family needs three or more bedrooms and can pay up to $1,000,000. The first thing to know is which city has a home that fits.</p>
        <p>Each window is one listing at that price or less, on the floor for its number of bedrooms. The top two floors have enough bedrooms.</p>
        <p>On those floors New York is empty: <b>{ny.fit}</b> of its <b>{ny.all}</b> listings fit. In San Francisco, <b>{sf.fit}</b> of <b>{sf.all}</b> do.</p>
        <p>How much more would your family have to pay in New York?</p>
      </section>
      <section>
        <svg viewBox={`0 0 ${WIDTH} ${GROUND + 4}`} role="img" aria-label={`Listings at $1,000,000 or less as the windows of a building, with one floor for each number of bedrooms. On the floors for three and for four or more bedrooms, New York has ${ny.fit} and San Francisco has ${sf.fit}.`}>
          {/* The floors. The ones with enough bedrooms are white. */}
          <rect x="0" y={ROOF} width={WIDTH} height={(FLOORS.length - NEED) * FLOOR} fill="#FFFFFF" />
          {FLOORS.map((name, floor) => (
            <g key={name}>
              <line x1={floor > NEED ? braceAt(ny) : 0} x2={floor > NEED ? braceAt(sf) : WIDTH} y1={GROUND - floor * FLOOR} y2={GROUND - floor * FLOOR} stroke={floor ? "var(--rule)" : "var(--ink)"} strokeWidth={floor ? 1 : 1.6} />
              <text className={floor >= NEED ? "strong" : ""} x={MIDDLE} y={floorY(floor) + 5} textAnchor="middle">{name}</text>
            </g>
          ))}
          <Side city={ny} brace={braceAt(ny)} />
          <Side city={sf} brace={braceAt(sf)} />
        </svg>
        <div className="legend">
          <span><i className="window sf" />a listing with three or more bedrooms</span>
          <span><i className="window ny pale" /><i className="window sf pale" />a listing with too few bedrooms</span>
        </div>
        <p className="source">Source: R2D3 (2015)</p>
      </section>
    </main>
  );
}
