// The piece "Bedrooms" of the housing story, as a React component in JavaScript.
// The chart is a building with a floor for each number of bedrooms. Every listing at or under
// the reader's budget is a window on its floor: New York's to the left of the middle, San
// Francisco's to the right. The reader drags the budget along the track under the building and
// picks the bedrooms needed on the building itself. Both are kept for the pieces that follow.
// React draws the svg, and D3 gives the scale. The data is housing.csv, beside this file.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as d3 from "d3";
import csv from "./housing.csv";
import { usd, area, reader, choose } from "./common/homes.js";
import { fontsReady, printedWidth, handleBox, dragX } from "./common/stage.js";
import "./common/piece.css";
import "./Bedrooms.css";

const CITIES = ["NY", "SF"], CITY_NAME = { NY: "New York", SF: "San Francisco" };
const FLOORS = ["Studio", "1 bed", "2 beds", "3 beds", "4 or more"]; // from the ground up
// Each row of the file is one home. Its floor is its bedrooms: 0 for a studio, 4 for 4 or more.
const homes = d3.csvParse(csv, d3.autoType).map((d, id) => ({ ...d, id, city: d.in_sf ? "SF" : "NY", floor: d.beds < 1 ? 0 : Math.min(4, Math.floor(d.beds)) }));
// A building age the reader kept on another piece narrows every count here.
const AGES = {
  old: { words: "built before 1950", has: (d) => d.year_built < 1950 },
  mid: { words: "built 1950 to 1999", has: (d) => d.year_built >= 1950 && d.year_built < 2000 },
  new: { words: "built 2000 or later", has: (d) => d.year_built >= 2000 },
};

// The budget runs on a log scale along the track and moves in steps of $10,000.
const BUDGET_MIN = 300000, BUDGET_MAX = 30000000, BUDGET_TICKS = [300000, 500000, 1000000, 2000000, 5000000, 10000000, 30000000];
const roundBudget = (v) => Math.max(BUDGET_MIN, Math.min(BUDGET_MAX, Math.round(v / 10000) * 10000));
const shortMoney = (v) => (v >= 1000000 ? `$${v / 1000000}M` : `$${v / 1000}K`);

// The chart from the top down: the two heads, the five floors, the ground, then the budget track.
const HEIGHT = 560, ROOF = 62, TRACK = HEIGHT - 66, GROUND = TRACK - 88, FLOOR = (GROUND - ROOF) / FLOORS.length, EDGE = 12;
const floorY = (floor) => GROUND - (floor + 0.5) * FLOOR;
const HOVER_REACH = 11; // how near the pointer must be to a window to read it

const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;
const needWords = (need) => (need ? `${need} or more bedrooms` : "any number of bedrooms");
const bedsWords = (beds) => (beds < 1 ? "Studio" : beds === 1 ? "1 bed" : `${beds} beds`);
const homeLine = (d) => `${CITY_NAME[d.city]}: ${usd(d.price)}, ${bedsWords(d.beds)}, ${area(d.sqft)}, built ${d.year_built}`;
// The floor with the most windows, in words. Floors that tie are all named.
function fullest(counts) {
  const most = Math.max(...counts);
  const names = FLOORS.filter((_, floor) => most && counts[floor] === most).map((name) => name.toLowerCase());
  return names.length ? [names.slice(0, -1).join(", "), names.at(-1)].filter(Boolean).join(" or ") : "none";
}

const N = ({ children }) => <b className="num">{children}</b>;

export default function Bedrooms() {
  // What the reader chose: the budget, the bedrooms needed and, from another piece, a building age.
  const [{ budget, need, built }, setChosen] = useState(reader);
  const set = (part) => setChosen((now) => ({ ...now, ...part }));
  useEffect(() => { choose({ budget, need }); }, [budget, need]);
  const age = AGES[built];

  // The chart is drawn at the width of its column, and again once the typeface has arrived.
  const svg = useRef(null);
  const [w, setW] = useState(0);
  const [, setFonts] = useState(false);
  useLayoutEffect(() => {
    const measure = () => setW(Math.max(320, Math.round(svg.current.getBoundingClientRect().width)));
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(svg.current);
    fontsReady.then(() => setFonts(true));
    return () => watch.disconnect();
  }, []);

  const center = w / 2, narrow = w < 620;
  const lines = narrow ? 5 : 3; // windows in one column of a floor
  const core = narrow ? 78 : 92; // the width of the middle column
  const reach = core / 2 + 6; // from the middle to the first window
  const priceX = useMemo(() => d3.scaleLog([BUDGET_MIN, BUDGET_MAX], [EDGE, w - EDGE]), [w]);
  const lit = (floor) => floor >= need;

  // Where every window goes. A floor fills in columns from the middle outward, in the order
  // of the file. Windows shrink only when the fullest floor would run off the chart.
  const { counts, windows, size, gapX } = useMemo(() => {
    const counts = { NY: [0, 0, 0, 0, 0], SF: [0, 0, 0, 0, 0] };
    const turns = homes.map((d) => (d.price <= budget && (!age || age.has(d)) ? counts[d.city][d.floor]++ : null));
    const most = Math.max(1, ...counts.NY, ...counts.SF);
    const gapX = Math.min(narrow ? 9 : 15, (center - reach - 34) / Math.ceil(most / lines));
    const gapY = Math.min(narrow ? 11 : 19, (FLOOR - 14) / lines);
    const windows = homes.map((d, i) => {
      const turn = turns[i], out = d.city === "NY" ? -1 : 1;
      // A home over the budget waits unseen at the middle of its floor.
      if (turn === null) return { home: d, shown: false, x: center + out * reach, y: floorY(d.floor) };
      return { home: d, shown: true, x: center + out * (reach + (Math.floor(turn / lines) + 0.5) * gapX), y: floorY(d.floor) + ((turn % lines) - (lines - 1) / 2) * gapY };
    });
    return { counts, windows, gapX, size: { w: Math.max(3, gapX - 2.5), h: Math.max(3, gapY - 4) } };
  }, [w, budget, age]);

  const listed = { NY: d3.sum(counts.NY), SF: d3.sum(counts.SF) };
  const fit = { NY: d3.sum(counts.NY.slice(need)), SF: d3.sum(counts.SF.slice(need)) };
  const common = { NY: fullest(counts.NY), SF: fullest(counts.SF) };

  // The heads say the age too if that fits over both cities. On a phone they are the city alone.
  const heads = [(city) => `${CITY_NAME[city]}, ${age?.words}, ${plural(listed[city], "listing")}`, (city) => `${CITY_NAME[city]}, ${plural(listed[city], "listing")}`];
  const head = narrow ? (city) => CITY_NAME[city] : age && CITIES.every((city) => printedWidth(heads[0](city), "cn") <= center - reach) ? heads[0] : heads[1];
  const fitWords = (city) => (narrow ? `${fit[city]} of ${listed[city]}` : `${fit[city]} fit`);

  // The ticks on the track: every listing with the bedrooms needed, at its price. New York's
  // stand over the track and San Francisco's under it. A home under the track's lowest
  // budget is ticked at its start, and says its price when the pointer is on it.
  const onTrack = homes.filter((d) => d.price <= BUDGET_MAX && lit(d.floor) && (!age || age.has(d)));
  const ticks = (city) => onTrack.filter((d) => d.city === city).map((d) => {
    const x = priceX(Math.max(BUDGET_MIN, d.price));
    return city === "NY" ? `M${x} ${TRACK - 12}V${TRACK - 1}` : `M${x} ${TRACK + 1}V${TRACK + 12}`;
  }).join("");
  const cheap = onTrack.filter((d) => d.price < BUDGET_MIN);
  const cheapWords = `Homes under ${usd(BUDGET_MIN)}, ticked at the start: ${cheap.map((d) => `${usd(d.price)} in ${CITY_NAME[d.city]}`).join(", ")}`;

  // Dragging anywhere on the track sets the budget, and the arrow keys move it by 5 percent.
  const dragging = useRef(false);
  useEffect(() => {
    const stop = dragX(svg.current, {
      budget: {
        to: (x) => { dragging.current = true; set({ budget: roundBudget(priceX.invert(x)) }); },
        step: (direction) => setChosen((now) => ({ ...now, budget: roundBudget(now.budget * 1.05 ** direction) })),
        done: () => { dragging.current = false; },
      },
    });
    return () => { stop(); dragging.current = false; };
  }, [priceX]);
  const budgetX = priceX(Math.min(BUDGET_MAX, budget));
  const pill = handleBox(budgetX, TRACK, "", { left: EDGE, right: w - EDGE });

  // The line over the chart reads the window nearest the pointer, or a mark that says what it is.
  const [read, setRead] = useState(null);
  const point = (event) => {
    if (dragging.current) return;
    const box = svg.current.getBoundingClientRect(), x = event.clientX - box.left, y = event.clientY - box.top;
    const near = d3.least(windows.filter((p) => p.shown), (p) => (p.x - x) ** 2 + (p.y - y) ** 2);
    if (near && (near.x - x) ** 2 + (near.y - y) ** 2 < HOVER_REACH ** 2) return setRead((now) => (now?.id === near.home.id ? now : { id: near.home.id, words: homeLine(near.home) }));
    const mark = event.target.closest("[data-read]");
    setRead(mark ? { words: mark.dataset.read } : null);
  };
  const ringed = windows[read?.id]?.shown ? windows[read.id] : null;

  return (
    <main className="piece">
      <section className="words">
        <h1>Bedrooms are where New York gets tight</h1>
        <p className="text">Every window is one home up to <N>{usd(budget)}</N>, on the floor for its bedrooms. With <N>{needWords(need)}{age ? ` ${age.words}` : ""}</N>, New York's count is <N>{fit.NY}</N> of <N>{listed.NY}</N> and San Francisco's is <N>{fit.SF}</N> of <N>{listed.SF}</N>. The fullest floor is <N>{common.NY === common.SF ? `${common.NY} in both cities` : `${common.NY} in New York and ${common.SF} in San Francisco`}</N>.</p>
        <p className="claim"><strong>What this shows.</strong> San Francisco has the long list here, and a short list can turn on one home. Keeping New York means changing the budget or the bedrooms. Building age is the next cost to check.</p>
      </section>
      <section className="chart">
        <div className={`read${read ? " on" : ""}`} role="status">{read?.words}</div>
        <svg ref={svg} className="vz" viewBox={`0 0 ${w} ${HEIGHT}`} height={HEIGHT} role="group" aria-label="A building with a floor for each number of bedrooms. New York's listings within the budget are windows to the left of the middle, San Francisco's to the right. The budget is set on the track under the building."
          onPointerMove={point} onPointerUp={() => setRead(null)} onPointerLeave={() => setRead(null)}>
          {w > 0 && <>
            {/* The floors, the ground the building stands on, and the budget track with its prices. */}
            {FLOORS.map((name, floor) => <line key={name} x1="0" x2={w} y1={GROUND - (floor + 1) * FLOOR} y2={GROUND - (floor + 1) * FLOOR} stroke="var(--grid)" />)}
            <line x1="0" x2={w} y1={GROUND} y2={GROUND} stroke="var(--ink)" strokeWidth="1.6" />
            <line x1={EDGE} x2={w - EDGE} y1={TRACK} y2={TRACK} stroke="var(--border)" />
            {BUDGET_TICKS.map((tick, i) => (!narrow || i % 2 === 0) && (
              <text key={tick} className="ax" x={priceX(tick)} y={TRACK + 36} textAnchor={i === 0 ? "start" : i === BUDGET_TICKS.length - 1 ? "end" : "middle"}>{shortMoney(tick)}</text>
            ))}
            <path className="tick" stroke="var(--ny)" d={ticks("NY")} />
            <path className="tick" stroke="var(--sf)" d={ticks("SF")} />

            {/* The windows. Those on a floor with too few bedrooms are faint. */}
            {windows.map(({ home, shown, x, y }) => (
              <rect key={home.id} className={`win ${home.city.toLowerCase()}`} x={-size.w / 2} y={-size.h / 2} width={size.w} height={size.h} rx={size.w / 11} ry={size.h / 11}
                style={{ transform: `translate(${x}px,${y}px) scale(${shown ? 1 : 0.3})`, opacity: !shown ? 0 : lit(home.floor) ? 1 : 0.2 }} />
            ))}
            {ringed && <rect className="hover-ring" x={ringed.x - size.w / 2 - 1.5} y={ringed.y - size.h / 2 - 1.5} width={size.w + 3} height={size.h + 3} rx="1" />}

            <g className="over">
              {CITIES.map((city) => {
                const out = city === "NY" ? -1 : 1, anchor = city === "NY" ? "end" : "start";
                return (
                  <g key={city}>
                    <text className="cn" x={center + out * reach} y="28" textAnchor={anchor} fill={`var(--${city.toLowerCase()}-t)`}>{head(city)}</text>
                    <text className="an" x={center + out * reach} y="50" textAnchor={anchor}>{fitWords(city)}</text>
                    {/* Each floor's count stands past its last column of windows. */}
                    {FLOORS.map((name, floor) => (
                      <text key={name} className="cnn" x={center + out * (reach + Math.ceil(counts[city][floor] / lines) * gapX + 8)} y={floorY(floor) + 6} textAnchor={anchor}>{counts[city][floor]}</text>
                    ))}
                  </g>
                );
              })}
              {/* The middle column names the floors. A click on one says: I need this many bedrooms. */}
              {FLOORS.map((name, floor) => (
                <g key={name} className={`rp${lit(floor) ? " on" : ""}`} tabIndex="0" role="button" aria-label={`Need ${name}`} aria-pressed={need === floor}
                  onClick={() => set({ need: floor })} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); set({ need: floor }); } }}>
                  <rect x={center - core / 2} y={floorY(floor) - FLOOR / 2} width={core} height={FLOOR} />
                  <text x={center} y={floorY(floor) + 5} textAnchor="middle">{name}</text>
                </g>
              ))}
              {/* The budget: its words, then the track to drag on, shaded up to the budget, with the handle. */}
              <text className="quiet" x={EDGE} y={TRACK - 42}>Your budget</text>
              <text className="cnn" x="100" y={TRACK - 42}>up to {usd(budget)}</text>
              <g className="grabx" data-drag="budget" tabIndex="0" role="slider" aria-label="Your budget" aria-valuemin={BUDGET_MIN} aria-valuemax={BUDGET_MAX} aria-valuenow={budget} aria-valuetext={usd(budget)}>
                <rect x="0" y={TRACK - 22} width={w} height="44" fill="transparent" />
                <rect className="bandr" x={EDGE} y={TRACK - 17} width={budgetX - EDGE} height="34" rx="5" />
                <g className="hdl"><rect {...pill.rect} /><path d={pill.arrows} /></g>
                {cheap.length > 0 && <rect x={EDGE - 7} y={TRACK - 13} width="14" height="26" fill="transparent" data-read={cheapWords} />}
              </g>
            </g>
          </>}
        </svg>
        <div className="note">
          <div className="legend">
            <span><i className="kw" />{`one listing${age ? ` ${age.words}` : ""} at or under your budget`}</span>
            {need > 0 && <span><i className="kw f" />too few bedrooms</span>}
            <span><i className="kt" />{need ? "each tick is a listing with these bedrooms, at that price" : "each tick is one listing at that price"}</span>
          </div>
        </div>
      </section>
    </main>
  );
}
