// The new piece "Homes by budget" of the housing story, as a React component. It comes after the
// opening "Bedrooms" on Route B. The reader sets one budget, and two charts show it on one scale of
// price: each listing with enough bedrooms, up to $3 million, and how many of them are within each
// budget. The data is housing.csv, the data file beside this one.
// The data is from R2D3, A Visual Introduction to Machine Learning (CC BY-NC-SA 4.0).
// Do not copy the fonts, colors or layout of this example. Choose a style that fits your own
// story and audience.
import { useLayoutEffect, useRef, useState } from "react";
import * as d3 from "d3";
import csv from "./housing.csv";

// The page is laid out for a window of 1200 by 750, and grows or shrinks with the window it is in. When the reader zooms
// in or out, which changes devicePixelRatio, it is left alone, so that the zoom works.
const fill = () => { document.body.style.zoom = Math.min(innerWidth / 1200, innerHeight / 750); };
let ratio = devicePixelRatio;
fill();
addEventListener("resize", () => { if (devicePixelRatio === ratio) fill(); ratio = devicePixelRatio; });

const NEED = 3, START = 1000000; // the fewest bedrooms the family needs, and the most it can pay now, as in "Bedrooms"
const HIGH = 3000000, STEP = 50000; // the highest budget a reader can set, and the step between two budgets
const usd = d3.format("$,d");

// The price scale of the first chart, which is 792 wide. The scale ends at END; the names of the cities stand to its right.
const END = 652, x = d3.scaleLinear([0, HIGH], [0, END]), percent = (price) => (100 * x(price)) / 792;

// The listings with enough bedrooms, from the cheapest to the most expensive, for each city.
const homes = d3.sort(d3.csvParse(csv, d3.autoType).filter((d) => d.beds >= NEED), (d) => d.price);
const CITIES = [
  { name: "New York", color: "var(--ny)", base: 88, homes: homes.filter((d) => !d.in_sf) },
  { name: "San Francisco", color: "var(--sf)", base: 260, homes: homes.filter((d) => d.in_sf) },
];
const within = (city, budget) => city.homes.filter((d) => d.price <= budget);
const [NY, SF] = CITIES, added = (city) => within(city, 2 * START).length - within(city, START).length; // what a second million adds

const CSS = `
@import url("https://fonts.googleapis.com/css2?family=Libre+Franklin:wght@400;500;600&display=swap");
:root { --paper: #F4F4F0; --ink: #23221F; --soft: #55544C; --rule: #DAD9D0; --ny: #2B6083; --sf: #B04F2D; }
* { box-sizing: border-box; }
body { margin: 0; background: var(--paper); color: var(--ink); font: 17px/1.55 "Libre Franklin", Arial, sans-serif; }
main { display: grid; grid-template-columns: 312px minmax(0, 1fr); gap: 32px; max-width: 1200px; margin: 0 auto; padding: 22px 32px 10px; }
h1 { margin: 0 0 16px; font-size: 29px; line-height: 1.2; font-weight: 500; text-wrap: balance; }
h2 { margin: 0 0 6px; font-size: 17px; line-height: 1.5; font-weight: 600; }
p { margin: 0 0 16px; }
p:last-child { margin-bottom: 0; }
b { font-weight: 600; }
svg { display: block; width: 100%; overflow: visible; }
svg text { font-size: 15px; fill: var(--soft); }
svg .strong { font-weight: 600; fill: var(--ink); }
svg .city, svg .count { font-size: 19px; font-weight: 600; }
/* The budget is white on dark wherever it is named: under its handle and in the text. */
.chosen { padding: 1px 7px; border-radius: 4px; background: var(--ink); color: #FFFFFF; font-weight: 600; white-space: nowrap; }
/* The handle stands under the budget line: the slider is as long as its budgets are on the price scale, plus half a handle at each end. */
.budget { position: relative; height: 66px; margin-bottom: 12px; }
.budget input { position: absolute; top: 0; left: calc(${percent(START)}% - 11px); width: calc(${percent(HIGH) - percent(START)}% + 22px); height: 24px; margin: 0; border-radius: 12px; appearance: none; background: none; cursor: ew-resize; }
.budget input::-webkit-slider-runnable-track { height: 4px; border-radius: 2px; background: #8B8A80; }
.budget input::-moz-range-track { height: 4px; border-radius: 2px; background: #8B8A80; }
.budget input::-webkit-slider-thumb { box-sizing: border-box; appearance: none; width: 22px; height: 22px; margin-top: -9px; border: 4px solid var(--ink); border-radius: 50%; background: #FFFFFF; }
.budget input::-moz-range-thumb { box-sizing: border-box; width: 22px; height: 22px; border: 4px solid var(--ink); border-radius: 50%; background: #FFFFFF; }
.budget input:focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }
.budget output { position: absolute; top: 28px; transform: translateX(-50%); }
.legend { display: flex; flex-wrap: wrap; gap: 2px 20px; margin: 0 0 12px; font-size: 15px; line-height: 1.5; color: var(--soft); }
.legend span { display: flex; align-items: center; gap: 7px; }
.window { width: 10px; height: 15px; border: 1.4px solid; border-radius: 1px; background: currentColor; }
.ny { color: var(--ny); }
.sf { color: var(--sf); }
.over { background: none; }
.source { margin: 6px 0 0; font-size: 14px; line-height: 20px; color: var(--soft); }
`;

// ---- The first chart: every listing up to $3 million as a window on the price scale. The prices within the budget are white.
// A column of windows holds the listings of one step of the budget, so the budget line always runs between two columns.
const TOP = 24, BOTTOM = 266, ROW = 15.5, stepOf = (d) => Math.ceil(d.price / STEP), middleOf = (step) => x((step - 0.5) * STEP);
const words = (v) => (v < 1e6 ? usd(v) : `$${v / 1e6} million`);
function Prices({ budget, next }) {
  const end = next.price > HIGH ? END : middleOf(stepOf(next)), left = end > 460; // whether the words about the next listing go to the left of the line, where they have room. An arrow then points to it.
  return (
    <svg viewBox={`0 0 792 ${BOTTOM}`} role="img" aria-label="Listings with three or more bedrooms on a scale of asking price, New York above and San Francisco below. A line marks the budget. The listings within it are solid, and the others are outlines.">
      <rect y={TOP} width={x(budget)} height={BOTTOM - TOP} fill="#FFFFFF" />
      {d3.range(0, HIGH + 1, 500000).map((v) => (
        <g key={v}>
          <line x1={x(v)} x2={x(v)} y1={TOP} y2={BOTTOM} stroke="var(--rule)" />
          <text x={x(v)} y="15" textAnchor={v ? "middle" : "start"}>{words(v)}</text>
        </g>
      ))}
      {CITIES.map((city) => (
        <g key={city.name}>
          <line x1="0" x2={END} y1={city.base} y2={city.base} stroke="var(--soft)" />
          {[...d3.group(within(city, HIGH), stepOf)].map(([step, column]) => column.map((d, level) => (
            <rect key={`${step} ${level}`} data-home={homes.indexOf(d)} x={middleOf(step) - 3.6} y={city.base - 14.6 - level * ROW} width="7.2" height="12" rx="0.6" stroke={city.color} strokeWidth="1.2" fill={d.price <= budget ? city.color : "none"} />
          )))}
          <text className="city" x={END + 14} y={city.base - 46} style={{ fill: city.color }}>{city.name}</text>
          <text x={END + 14} y={city.base - 25}>{city.homes.length - within(city, HIGH).length} more over</text>
          <text x={END + 14} y={city.base - 5}>{words(HIGH)}</text>
        </g>
      ))}
      <line x1={x(budget)} x2={x(budget)} y1={TOP} y2={BOTTOM} stroke="var(--ink)" strokeWidth="2" />
      {/* The words have a rim in the color behind them, so that a line of the scale does not touch them. */}
      <path d={`M${x(budget)} ${NY.base + 15}H${end}${next.price > HIGH ? "" : "v-10"}`} fill="none" stroke="var(--ink)" strokeWidth="1.4" />
      <text className="strong" x={left ? x(budget) - 8 : end + 8} y={NY.base + 20} textAnchor={left ? "end" : "start"} style={{ paintOrder: "stroke", stroke: left ? "#FFFFFF" : "var(--paper)", strokeWidth: 5 }}>next in New York: {usd(next.price)}{left ? " \u2192" : ""}</text>
    </svg>
  );
}

// ---- The second chart: how many listings are within each budget, as one line for each city, on the price scale of the first chart.
const FOOT = 226, y = d3.scaleLinear([0, 120], [FOOT, 23]);
function Counts({ budget }) {
  return (
    <svg viewBox="0 0 792 250" role="img" aria-label="Two lines that count the listings within each budget. San Francisco's climbs from its first listing on. New York's stays near zero.">
      <rect width={x(budget)} height={FOOT} fill="#FFFFFF" />
      {[0, 40, 80, 120].map((v) => (
        <g key={v}>
          <line x1="0" x2={END} y1={y(v)} y2={y(v)} stroke={v ? "var(--rule)" : "var(--soft)"} />
          {v > 0 && <text x="4" y={y(v) - 5}>{v}</text>}
        </g>
      ))}
      {d3.range(0, HIGH + 1, 500000).map((v) => <text key={v} x={x(v)} y={FOOT + 20} textAnchor={v ? "middle" : "start"}>{words(v)}</text>)}
      <line x1={x(budget)} x2={x(budget)} y1="0" y2={FOOT} stroke="var(--ink)" strokeWidth="2" />
      {CITIES.map((city) => {
        const drawn = within(city, HIGH), from = city === SF ? x(drawn[0].price) : 0; // San Francisco's line starts at its first listing, so that New York's can be seen from $0
        return (
          <g key={city.name}>
            <path d={`M${from} ${FOOT}${drawn.map((d, i) => `H${x(d.price)}V${y(i + 1)}`).join("")}H${END}`} fill="none" stroke={city.color} strokeWidth="2.4" />
            <text className="city" x={END + 14} y={y(drawn.length) + 6} style={{ fill: city.color }}>{city.name}</text>
          </g>
        );
      })}
      {/* A ring on each line at the budget, with its number. San Francisco's number is to the left, where its line is lower. */}
      {CITIES.map((city) => {
        const count = within(city, budget).length, left = city === SF || x(budget) > 600;
        return (
          <g key={city.name}>
            <circle cx={x(budget)} cy={y(count)} r="5" fill="#FFFFFF" stroke={city.color} strokeWidth="2.4" />
            <text className="count" x={x(budget) + (left ? -10 : 13)} y={y(count) - 9} textAnchor={left ? "end" : "start"} style={{ fill: city.color, paintOrder: "stroke", stroke: left ? "#FFFFFF" : "var(--paper)", strokeWidth: 7 }}>{count}</text>
          </g>
        );
      })}
    </svg>
  );
}

// ---- For a reader who comes from "Bedrooms": the windows that fit there move to their prices in the first chart here.
// Everything else on the charts waits until they have arrived. A home stands with the others of its floor, by price.
const FLOORS = [{ y: 178.5, has: (d) => Math.floor(d.beds) === 3 }, { y: 59.5, has: (d) => d.beds >= 4 }]; // the middle of the top two floors, from the top of the building
function comeFromBedrooms(charts) {
  if (!decodeURIComponent(document.referrer).includes("/Bedrooms.jsx") || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const svg = charts.querySelector("svg"), box = svg.getBoundingClientRect(), scale = box.width / 792, top = (22 * document.body.style.zoom - box.top) / scale; // the building starts 22 below the top of the page
  const moving = new Set();
  for (const { y, has } of FLOORS) within(SF, START).filter(has).forEach((d, n) => {
    const home = svg.querySelector(`[data-home="${homes.indexOf(d)}"]`), to = home.getBBox();
    const from = { x: 456 + (Math.floor(n / 3) + 0.5) * 16.6 - 6.8, y: top + 60 + y + ((n % 3) - 1) * 31 - 11.5 };
    moving.add(home);
    home.style.transformBox = "fill-box";
    home.style.transformOrigin = "0 0";
    home.animate([{ transform: `translate(${from.x - to.x}px, ${from.y - to.y}px) scale(${13.6 / 7.2}, ${23 / 12})` }, { transform: "none" }], { delay: 450, duration: 1300, easing: "ease-in-out", fill: "backwards" });
  });
  const waiting = [...charts.querySelectorAll("h2, .legend, .budget, .source, svg:not(:first-of-type), svg:first-of-type > :not(g), svg:first-of-type > g > *")].filter((el) => !moving.has(el));
  for (const el of waiting) el.animate([{ opacity: 0 }, { opacity: 1 }], { delay: 1550, duration: 500, fill: "backwards" });
}

export default function HomesByBudget() {
  const charts = useRef(null);
  useLayoutEffect(() => comeFromBedrooms(charts.current), []);
  const [budget, setBudget] = useState(START);
  const [ny, sf] = CITIES.map((city) => within(city, budget).length), next = NY.homes.find((d) => d.price > budget);
  const chosen = <span className="chosen">{usd(budget)}</span>;
  return (
    <main>
      <style>{CSS}</style>
      <section>
        <h1>In these listings, three bedrooms in New&nbsp;York start at {usd(NY.homes[0].price)}</h1>
        <p>Your family needs three or more bedrooms, and New York has no such listing at {usd(START)} or less. What would a higher budget add?</p>
        <p>Drag the white handle under the first chart to set your budget, and see what you could choose from in each city.</p>
        <p aria-live="polite">At {chosen} or less, New York has <b>{ny}</b> {ny === 1 ? "listing" : "listings"} with enough bedrooms and San Francisco has <b>{sf}</b>. The next one in New York asks <b>{usd(next.price)}</b>, which is <b>{usd(next.price - budget)}</b> over your budget.</p>
        <p><b>What to notice.</b> Going from {usd(START)} to {usd(2 * START)} adds <b>{added(SF)}</b> of San Francisco's {SF.homes.length} listings with enough bedrooms, and only <b>{added(NY)}</b> of New York's {NY.homes.length}.</p>
      </section>
      <section ref={charts}>
        <h2>Listings with three or more bedrooms, by asking price in steps of $50,000</h2>
        <div className="legend">
          <span><i className="window ny" /><i className="window sf" />a listing within your budget</span>
          <span><i className="window ny over" /><i className="window sf over" />a listing over it</span>
        </div>
        <Prices budget={budget} next={next} />
        <div className="budget">
          <input type="range" min={START} max={HIGH} step={STEP} value={budget} onChange={(e) => setBudget(Number(e.target.value))} aria-label="Your budget" aria-valuetext={usd(budget)} />
          <output className="chosen" style={{ left: `clamp(110px, ${percent(budget)}%, 100% - 110px)` }}>Your budget: {usd(budget)}</output>
        </div>
        <h2>Number of listings with three or more bedrooms within each budget</h2>
        <Counts budget={budget} />
        <p className="source">Source: R2D3 (2015)</p>
      </section>
    </main>
  );
}
