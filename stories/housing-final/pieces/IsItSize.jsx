// The piece "Is it size?" of the housing story, as a React component in JavaScript.
// React draws the chart as SVG, with D3 for the numbers: the homes are cut into seven size
// bands, each city gets a row of tiles colored by the band's median price per sq ft, and a
// row of columns shows New York's median as a multiple of San Francisco's. Pointing at a band
// reads it in the line over the chart. The data is housing.csv, beside this file.
import { useLayoutEffect, useRef, useState } from "react";
import * as d3 from "d3";
import csv from "./housing.csv";
import { usd, times } from "./common/homes.js";
import { fontsReady, printedWidth } from "./common/stage.js";
import "./common/piece.css";
import "./IsItSize.css";

const homes = d3.csvParse(csv, d3.autoType);
const CITIES = [
  { key: "ny", name: "New York", ink: "var(--ny-t)", has: (d) => d.in_sf === 0 },
  { key: "sf", name: "San Francisco", ink: "var(--sf-t)", has: (d) => d.in_sf === 1 },
];
// Seven size bands, the same in both cities, so a home is only compared with homes its size.
// A band holds the sizes from `low` up to, not including, `high`.
const BANDS = [
  { label: "Under 750", low: 0, high: 750 },
  { label: "750 to 999", low: 750, high: 1000 },
  { label: "1,000 to 1,249", low: 1000, high: 1250 },
  { label: "1,250 to 1,499", low: 1250, high: 1500 },
  { label: "1,500 to 1,999", low: 1500, high: 2000 },
  { label: "2,000 to 2,999", low: 2000, high: 3000 },
  { label: "3,000 or more", low: 3000, high: Infinity },
];

// One column of the chart: in each city the homes of one band and their median price per
// sq ft, and New York's median as a multiple of San Francisco's.
function column(band, keep = () => true) {
  const [ny, sf] = CITIES.map(({ has }) => {
    const prices = homes.filter((d) => has(d) && keep(d) && d.sqft >= band.low && d.sqft < band.high).map((d) => d.price_per_sqft);
    return { count: prices.length, value: d3.median(prices) };
  });
  return { band, ny, sf, multiple: ny.value / sf.value };
}
const columns = BANDS.map((band) => column(band));
const medians = (cols) => cols.flatMap(({ ny, sf }) => [ny.value, sf.value]);

// The original chart can also show old or new buildings alone, on three wider bands, and it
// keeps one scale for all of it. The same scale is kept here, so a color and the height of
// a column mean what they mean there.
const WIDER_BANDS = [{ low: 0, high: 1000 }, { low: 1000, high: 2000 }, { low: 2000, high: Infinity }];
const AGES = [(d) => d.year_built < 1950, (d) => d.year_built >= 2000];
const scaled = [...columns, ...AGES.flatMap((age) => WIDER_BANDS.map((band) => column(band, age)))];
const MOST = d3.max(scaled, (col) => col.multiple);

// One ramp from pale to dark brown. Price per sq ft runs along it on a log scale, so the same
// step of color is the same ratio of prices anywhere.
const RAMP = ["#F6E6C7", "#E9C48B", "#D79952", "#B8692C", "#874220", "#552615"];
const along = d3.scaleLog().domain(d3.extent(medians(scaled))).range([0, 1]);
const shade = d3.scaleLinear().domain(RAMP.map((_, i) => i / (RAMP.length - 1))).range(RAMP).clamp(true);
const color = (value) => shade(along(value));
// The legend's swatch runs between the least and the most a tile prints.
const [LEAST_PRINTED, MOST_PRINTED] = d3.extent(medians(columns));
const swatch = d3.range(6).map((i) => shade(along(LEAST_PRINTED) + ((along(MOST_PRINTED) - along(LEAST_PRINTED)) * i) / 5));

// White words on a dark tile, ink on a light one, by which reads better.
function wordsAreLight(fill) {
  const { r, g, b } = d3.rgb(fill);
  const [red, green, blue] = [r, g, b].map((part) => (part / 255) ** 2.2);
  const brightness = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  return 1.05 / (brightness + 0.05) > (brightness + 0.05) / 0.066;
}

// New York's premium in price per sq ft, by least squares on every home. Across all homes it
// is the gap between the cities' mean log price. Holding size, the log of size is one more
// term in the fit, which takes out of the gap what the sizes of the homes explain.
const covariance = (a, b) => {
  const [meanA, meanB] = [d3.mean(a), d3.mean(b)];
  return d3.mean(a, (value, i) => (value - meanA) * (b[i] - meanB));
};
const logPrice = homes.map((d) => Math.log(d.price_per_sqft)), logSize = homes.map((d) => Math.log(d.sqft)), inNewYork = homes.map((d) => 1 - d.in_sf);
const [priceCity, priceSize, citySize, cityCity, sizeSize] = [[logPrice, inNewYork], [logPrice, logSize], [inNewYork, logSize], [inNewYork, inNewYork], [logSize, logSize]].map(([a, b]) => covariance(a, b));
const premiumWords = (slope) => `${Math.round((Math.exp(slope) - 1) * 100)} percent`;
const PREMIUM_ALL = premiumWords(priceCity / cityCity);
const PREMIUM_HELD = premiumWords((priceCity * sizeSize - priceSize * citySize) / (cityCity * sizeSize - citySize ** 2));

// The sentence for one column, read in the line over the chart.
const atPrice = (name, { count, value }) => `${count} ${name} homes at ${usd(value)}`;
const sentence = ({ band, ny, sf, multiple }) => `${band.label} sq ft: ${atPrice("New York", ny)}, ${atPrice("San Francisco", sf)}, ${times(multiple)}.`;

// The chart's measures, in px.
const H = 560;
const NARROW = 620; // below this width the bands run down the chart
const EDGE = 12;
const GAP = 3; // the paper between two columns
const PAD = 8; // from a tile's edge to its words
const AXIS_NAME_Y = 14, AXIS_NUMBER_Y = 34, AXIS_Y = 42, TICK = 5; // the size axis over the tiles
const AXIS_CLEAR = 6; // paper between the axis and the first city's name
const TITLE = 32; // a row's name over its tiles
const FOOT_SHARE = 0.3; // of the chart, for the row of multiples
const BASE_ROOM = 26; // under the columns, for the line they stand on and its notes
const BAR_TOP = 32; // over the tallest column, for its multiple
const PREMIUM_GAP = 32; // between the two notes under the base line
const HEAD = 28; // narrow: the names over the three columns
const ROOMY = 110; // narrow: a tile this wide lets the first size label say sq ft

// Where each column's parts sit. Wide, the bands run across and the cities stack. Narrow, the
// bands run down and each one is a row of New York, San Francisco and the multiple.
function grid(w) {
  const count = columns.length;
  if (w >= NARROW) {
    const width = (w - 2 * EDGE - (count - 1) * GAP) / count;
    const head = AXIS_Y + AXIS_CLEAR;
    const tall = (H - head - 2 * TITLE - Math.round(H * FOOT_SHARE)) / 2;
    const top = { ny: head + TITLE, sf: head + 2 * TITLE + tall };
    const foot = top.sf + tall + TITLE;
    return {
      wide: true, top, foot,
      // A tick in the paper between two columns, at the size where one band ends and the next begins.
      ticks: BANDS.slice(1).map(({ low }, i) => ({ x: EDGE + (i + 1) * (width + GAP) - GAP / 2, words: d3.format(",")(low) })),
      place: (i) => {
        const x = EDGE + i * (width + GAP);
        return { ny: { x, y: top.ny, width, height: tall }, sf: { x, y: top.sf, width, height: tall }, times: { x, y: foot, width, height: H - foot } };
      },
    };
  }
  const width = (w - 2 * EDGE - 2 * GAP) / 3, pitch = (H - HEAD) / count;
  const lefts = [EDGE, EDGE + width + GAP, EDGE + 2 * (width + GAP)];
  return {
    wide: false, lefts,
    place: (i) => {
      const y = HEAD + i * pitch, cell = (x) => ({ x, y: y + 20, width, height: pitch - 22 });
      return { label: { x: EDGE, y: y + 15 }, ny: cell(lefts[0]), sf: cell(lefts[1]), times: cell(lefts[2]) };
    },
  };
}

// One tile: its color is the median, and it prints the median and its homes at its top left.
function Tile({ x, y, width, height, cell }) {
  const fill = color(cell.value), words = wordsAreLight(fill) ? "tt lt" : "tt";
  return (
    <>
      <rect x={x + 1} y={y + 1} width={width - 2} height={height - 2} rx="2" fill={fill} />
      <text className={`${words} big`} x={x + PAD} y={y + 22}>{usd(cell.value)}</text>
      <text className={words} x={x + PAD} y={y + 41}>{`${cell.count} homes`}</text>
    </>
  );
}

// The multiple of one band. Wide, it stands on a column that starts at 1, where the cities
// would ask the same, so the widening reads across the row before a number does.
function Multiple({ x, y, width, height, multiple, wide }) {
  if (!wide) return <text className="ratio" x={x + PAD} y={y + 22}>{times(multiple)}</text>;
  const bottom = y + height - BASE_ROOM;
  const rise = ((multiple - 1) / (MOST - 1)) * (height - BASE_ROOM - BAR_TOP);
  return (
    <>
      <rect className="sizebar" x={x + 1} y={bottom - rise} width={width - 2} height={rise} />
      <text className="ratio" x={x + PAD} y={bottom - rise - 8}>{times(multiple)}</text>
    </>
  );
}

// What stands round the tiles when the bands run across: the size axis over them, each
// row's name, and the line the columns stand on with its two notes.
function Frame({ shape, w }) {
  // A size whose words would run into the one before it is left to its tick.
  let clear = EDGE;
  const named = shape.ticks.filter(({ x, words }) => {
    const half = printedWidth(words, "cl") / 2;
    if (x - half < clear + PAD) return false;
    clear = x + half;
    return true;
  });
  const base = H - BASE_ROOM;
  const same = "1 time: both cities ask the same per sq ft";
  const room = w - 2 * EDGE - printedWidth(same, "ax") - PREMIUM_GAP;
  // The longest wording of the premium that fits beside the first note, or none.
  const premium = [`New York's premium: ${PREMIUM_ALL} across all homes, ${PREMIUM_HELD} holding size`, `New York's premium: ${PREMIUM_ALL}, or ${PREMIUM_HELD} holding size`].find((words) => printedWidth(words, "ax") <= room);
  return (
    <>
      {CITIES.map(({ key, name, ink }) => <text key={key} className="cn" x={EDGE} y={shape.top[key] - 10} fill={ink}>{`${name}, ${d3.sum(columns, (col) => col[key].count)} homes`}</text>)}
      <text className="cnn" x={EDGE} y={shape.foot - 10}>New York's price per sq ft, as a multiple of San Francisco's</text>
      <line x1={EDGE} x2={w - EDGE} y1={base} y2={base} stroke="var(--ink)" />
      <text className="ax" x={EDGE} y={base + 19}>{same}</text>
      {premium && <text className="ax" x={w - EDGE} y={base + 19} textAnchor="end">{premium}</text>}
      <text className="chn" x={EDGE} y={AXIS_NAME_Y}>Home size, sq ft</text>
      <line x1={EDGE} x2={w - EDGE} y1={AXIS_Y} y2={AXIS_Y} stroke="var(--ink)" />
      {shape.ticks.map(({ x }) => <line key={x} x1={x} x2={x} y1={AXIS_Y - TICK} y2={AXIS_Y} stroke="var(--ink)" />)}
      {named.map(({ x, words }) => <text key={x} className="cl" x={x} y={AXIS_NUMBER_Y} textAnchor="middle">{words}</text>)}
    </>
  );
}

const N = ({ children }) => <b className="num">{children}</b>;

export default function IsItSize() {
  const svg = useRef(null);
  const [w, setW] = useState(0); // the chart is drawn at the width of its column
  const [, setFonts] = useState(false);
  const [pointed, setPointed] = useState(null); // the column under the pointer, or the one the keyboard is on

  // Labels are placed by measuring them, so the chart is drawn again when the column changes
  // width and once the typeface has arrived.
  useLayoutEffect(() => {
    const measure = () => setW(Math.max(320, Math.round(svg.current.getBoundingClientRect().width)));
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(svg.current);
    fontsReady.then(() => setFonts(true));
    return () => watch.disconnect();
  }, []);

  const shape = w ? grid(w) : null;
  const [smallest, largest] = [columns[0], columns.at(-1)];
  const [lowest, highest] = d3.extent(columns, (col) => col.multiple);

  return (
    <main className="piece">
      <section className="words">
        <h1>Is it because New York's homes are small?</h1>
        <p className="text">Columns hold homes of one size, in both cities, so a small home only meets small homes. The smallest band asks <N>{usd(smallest.ny.value)}</N> in New York and <N>{usd(smallest.sf.value)}</N> in San Francisco. The largest asks <N>{usd(largest.ny.value)}</N> and <N>{usd(largest.sf.value)}</N>. New York's multiple climbs with size, from <N>{times(lowest)}</N> to <N>{times(highest)}</N>.</p>
        <p className="claim"><strong>What this shows.</strong> Larger homes ask more per square foot in New York and not in San Francisco. Holding size lifts New York's premium from <N>{PREMIUM_ALL}</N> to <N>{PREMIUM_HELD}</N>. Those homes may sit in pricier neighborhoods, but these listings name none, so the very top comes next.</p>
      </section>
      <section className="chart">
        <div className={pointed ? "read on" : "read"} role="status">{pointed ? sentence(pointed) : ""}</div>
        <svg ref={svg} className="vz" viewBox={`0 0 ${w || 320} ${H}`} height={H} role="group" aria-label="Median price per sq ft in seven size bands, a row of tiles for each city, and New York's median as a multiple of San Francisco's in each band.">
          {shape && (
            <g className="over">
              {shape.wide ? <Frame shape={shape} w={w} /> : (
                <>
                  {CITIES.map(({ key, name, ink }, i) => <text key={key} className="chn" x={shape.lefts[i]} y={HEAD - 12} fill={ink}>{name}</text>)}
                  <text className="chn" x={shape.lefts[2]} y={HEAD - 12}>Multiple</text>
                </>
              )}
              {columns.map((col, i) => {
                const at = shape.place(i);
                return (
                  <g key={col.band.label} className={col === pointed ? "tile twin" : "tile"} tabIndex="0" role="img" aria-label={sentence(col)}
                    onPointerEnter={() => setPointed(col)} onPointerLeave={() => setPointed(null)} onFocus={() => setPointed(col)} onBlur={() => setPointed(null)}>
                    {!shape.wide && <text className="cl" x={at.label.x} y={at.label.y}>{`${col.band.label}${i === 0 && at.ny.width >= ROOMY ? " sq ft" : ""}`}</text>}
                    <Tile {...at.ny} cell={col.ny} />
                    <Tile {...at.sf} cell={col.sf} />
                    <Multiple {...at.times} multiple={col.multiple} wide={shape.wide} />
                  </g>
                );
              })}
            </g>
          )}
        </svg>
        <div className="note">
          <div className="legend">
            <span><i className="krp" style={{ background: `linear-gradient(90deg,${swatch.join(",")})` }} />{`darker asks more per sq ft, ${usd(LEAST_PRINTED)} to ${usd(MOST_PRINTED)}`}</span>
            <span><i className="ktl" />sizes in sq ft, each tile prints its median and its homes</span>
          </div>
        </div>
      </section>
    </main>
  );
}
