// A test piece: a React component in JavaScript, with its chart drawn by D3.
// Its layout differs from the other housing pieces: the chart runs the full width under
// the title, and the words sit in three columns below it.
// The data is housing.csv, beside this file, loaded by name when the page opens.
import { useEffect, useMemo, useRef, useState } from "react";
import * as d3 from "d3";

const NY = "#2B6083", SF = "#C05A37", QUIET = "#CFCDC4", INK = "#23221F";
const W = 1128, H = 336, M = { left: 14, right: 14 };
const TOP = 240;          // feet at the right end of the scale
const STEP = 5;           // feet in one column of dots
const ACROSS = 3, PITCH = 6.6, R = 2.7;
const BASE = 226, AXIS = 26; // New York's dots stand on BASE; San Francisco's hang under the scale

// Where each home's dot goes: homes of the same city and the same five feet fill a column, three across.
function place(homes) {
  const filled = new Map();
  return d3.sort(homes, (d) => d.elevation).map((d) => {
    const band = Math.min(Math.floor(d.elevation / STEP), TOP / STEP - 1);
    const key = `${d.in_sf}:${band}`, i = filled.get(key) ?? 0;
    filled.set(key, i + 1);
    return { ...d, band, col: i % ACROSS, row: Math.floor(i / ACROSS) };
  });
}

const share = d3.format(".0%");

export default function TestElevation() {
  const [homes, setHomes] = useState(null);
  const [failed, setFailed] = useState("");
  const [above, setAbove] = useState(30);
  const axis = useRef(null);

  useEffect(() => {
    d3.csv("housing.csv", d3.autoType).then(setHomes).catch((e) => setFailed(String(e?.message ?? e)));
  }, []);

  const x = useMemo(() => d3.scaleLinear([0, TOP], [M.left, W - M.right]), []);
  const dots = useMemo(() => place(homes ?? []), [homes]);

  // D3 draws the scale into the <g> that React made.
  useEffect(() => {
    if (!axis.current) return;
    d3.select(axis.current)
      .call(d3.axisBottom(x).ticks(12).tickSize(4).tickPadding(4))
      .call((g) => g.select(".domain").remove());
  }, [x, homes]);

  if (failed) return <p className="te-wait">housing.csv could not be loaded: {failed}</p>;
  if (!homes) return <p className="te-wait">Loading the homes.</p>;

  const ny = homes.filter((d) => !d.in_sf), sf = homes.filter((d) => d.in_sf);
  const over = (rows) => rows.filter((d) => d.elevation >= above).length;
  const feet = (n) => `${Math.round(n)} feet`;

  return (
    <main className="te">
      <style>{css}</style>
      <h1>San Francisco is built on hills. New York is not.</h1>

      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img"
        aria-label="Every home as a dot along a scale of elevation. New York's homes are above the scale and San Francisco's below it.">
        <g>
          {dots.map((d, i) => (
            <circle key={i} r={R}
              cx={x(d.band * STEP) + 1.5 + R + d.col * PITCH}
              cy={d.in_sf ? BASE + AXIS + R + d.row * PITCH : BASE - 2 - R - d.row * PITCH}
              fill={d.elevation >= above ? (d.in_sf ? SF : NY) : QUIET} />
          ))}
        </g>
        <line x1={M.left} x2={W - M.right} y1={BASE} y2={BASE} stroke={INK} strokeWidth="1" />
        <g ref={axis} transform={`translate(0,${BASE})`} className="te-axis" />
        <g transform={`translate(${x(above)},0)`}>
          <line y1="6" y2={H - 26} stroke={INK} strokeWidth="1.5" strokeDasharray="4 3" />
          <text x="7" y="16" className="te-mark">{above} feet</text>
        </g>
        <text x={W - M.right} y={BASE - 58} textAnchor="end" className="te-city" fill={NY}>New York, {ny.length} homes</text>
        <text x={W - M.right} y={BASE + AXIS + 44} textAnchor="end" className="te-city" fill={SF}>San Francisco, {sf.length} homes</text>
        <text x={M.left} y={H - 6} className="te-note">Each dot is one home, placed by its elevation in feet above sea level.</text>
      </svg>

      <div className="te-below">
        <section>
          <label htmlFor="te-above">Homes at or above <strong>{above} feet</strong></label>
          <input id="te-above" type="range" min="0" max="120" step={STEP} value={above}
            onChange={(e) => setAbove(Number(e.target.value))} />
          <p className="te-count"><b style={{ color: NY }}>{share(over(ny) / ny.length)}</b> of New York's homes <span>({over(ny)} of {ny.length})</span></p>
          <p className="te-count"><b style={{ color: SF }}>{share(over(sf) / sf.length)}</b> of San Francisco's homes <span>({over(sf)} of {sf.length})</span></p>
        </section>
        <section>
          <p className="te-text">New York's homes are drawn above the scale and San Francisco's below it. Half of New York's homes stand below {feet(d3.median(ny, (d) => d.elevation))}. Half of San Francisco's stand above {feet(d3.median(sf, (d) => d.elevation))}, and the highest is at {feet(d3.max(sf, (d) => d.elevation))}.</p>
        </section>
        <section>
          <p className="te-claim"><strong>What this shows.</strong> No New York home here stands above {feet(d3.max(ny, (d) => d.elevation))}, so a higher home is in San Francisco. Lower down the two cities overlap, and elevation alone cannot tell them apart.</p>
        </section>
      </div>
    </main>
  );
}

const css = `
  .te { padding: 30px 36px; color: ${INK}; }
  .te h1 { margin: 0 0 18px; font-size: 30px; line-height: 1.2; font-weight: 500; }
  .te svg { display: block; }
  .te-axis text { font-size: 12px; fill: #55544C; }
  .te-axis line { stroke: ${INK}; }
  .te-mark { font-size: 13px; font-weight: 600; fill: ${INK}; }
  .te-city { font-size: 15px; font-weight: 600; }
  .te-note { font-size: 12.5px; fill: #55544C; }
  .te-below { display: grid; grid-template-columns: 1.15fr 1fr 1fr; gap: 40px; margin-top: 26px; align-items: start; }
  .te-below label { display: block; font-size: 15px; }
  .te-below input[type=range] { display: block; width: 100%; margin: 10px 0 14px; accent-color: ${INK}; }
  .te-count { margin: 0 0 4px; font-size: 15px; line-height: 1.4; }
  .te-count b { display: inline-block; min-width: 76px; font-size: 32px; font-weight: 600; font-variant-numeric: tabular-nums; }
  .te-count span { color: #55544C; }
  .te-text { margin: 0; font-size: 16.5px; line-height: 1.6; }
  .te-claim { margin: 0; font-size: 14px; line-height: 1.6; color: #55544C; }
  .te-claim strong { color: ${INK}; }
  .te-wait { margin: 36px; font-size: 16px; }
  @media (max-width: 760px) { .te-below { grid-template-columns: 1fr; gap: 22px; } }
`;
