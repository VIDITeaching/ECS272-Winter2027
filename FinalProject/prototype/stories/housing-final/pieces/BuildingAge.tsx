// The piece "Building age" of the housing story, as a React component in TypeScript.
// One mosaic for each city. A column is one building age, as wide as its number of homes, and
// in it a tile for each number of bedrooms, as tall as its share of the column. So a tile's
// area is its number of homes, and its color is its median price per sq ft. Pointing at a tile
// reads the same group in both cities. A click keeps only that building age in the reader's list.
// React draws the svg, D3 does the numbers. The data is housing.csv, beside this file.
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent, ReactNode } from "react";
import * as d3 from "d3";
import csv from "./housing.csv";
import { choose, reader, usd } from "./common/homes.js";
import { fontsReady, printedWidth } from "./common/stage.js";
import "./common/piece.css";
import "./BuildingAge.css";

type Era = "old" | "mid" | "new";
interface Home { in_sf: 0 | 1; beds: number; price: number; year_built: number; price_per_sqft: number }
interface City { key: "NY" | "SF"; name: string; tint: string }
interface Age { era: Era; label: string; has: (d: Home) => boolean }
interface Beds { key: string; label: string; has: (d: Home) => boolean }
interface Search { budget: number; need: number; built: string } // what the reader chose on earlier pieces
interface Line { words: string; big?: boolean }
interface Tile { key: string; y: number; height: number; fill: string; light: boolean; lines: Line[]; read: string; label: string }
interface Column { city: City; age: Age; homes: number; median: number; x: number; width: number }
interface Foot { column: Column; name: string; count: string; room: number; center: number }
interface Panel { city: City; left: number; top: number; bottom: number; columns: (Column & { tiles: Tile[] })[]; feet: Foot[] }

const homes = d3.csvParse(csv, d3.autoType) as unknown as Home[];
const CITIES: City[] = [
  { key: "NY", name: "New York", tint: "var(--ny-t)" },
  { key: "SF", name: "San Francisco", tint: "var(--sf-t)" },
];
// The columns of a mosaic, oldest first.
const AGES: Age[] = [
  { era: "old", label: "Before 1950", has: (d) => d.year_built < 1950 },
  { era: "mid", label: "1950 to 1999", has: (d) => d.year_built >= 1950 && d.year_built < 2000 },
  { era: "new", label: "2000 or later", has: (d) => d.year_built >= 2000 },
];
// The tiles of a column, from the top.
const BEDS: Beds[] = [
  { key: "many", label: "3 or more beds", has: (d) => d.beds >= 3 },
  { key: "two", label: "2 beds", has: (d) => d.beds >= 2 && d.beds < 3 },
  { key: "few", label: "0 or 1 bed", has: (d) => d.beds < 2 },
];

// The homes of one city, of one age in it, or of one tile, and their median price per sq ft.
function groupOf(city: City, age?: Age, beds?: Beds) {
  const rows = homes.filter((d) => CITIES[d.in_sf] === city && (!age || age.has(d)) && (!beds || beds.has(d)));
  return { homes: rows.length, median: d3.median(rows, (d) => d.price_per_sqft) ?? 0 };
}
const plural = (count: number) => `${count} ${count === 1 ? "home" : "homes"}`;
const inWords = (label: string) => `${label[0].toLowerCase()}${label.slice(1)}`; // "Before 1950" inside a sentence

// One ramp for both cities, from the lowest tile median to the highest, on a log scale: darker is pricier.
const RAMP = ["#F6E6C7", "#E9C48B", "#D79952", "#B8692C", "#874220", "#552615"];
const [LOW, HIGH] = d3.extent(CITIES.flatMap((city) => AGES.flatMap((age) => BEDS.map((beds) => groupOf(city, age, beds).median)))) as [number, number];
const alongRamp = d3.scaleLog([LOW, HIGH], [0, 1]);
const rampColor = d3.scaleLinear<string>(RAMP.map((_, i) => i / (RAMP.length - 1)), RAMP);
// White words on a dark tile, ink on a light one, by which reads better.
function wordsAreLight(fill: string) {
  const { r, g, b } = d3.rgb(fill);
  const [red, green, blue] = [r, g, b].map((part) => (part / 255) ** 2.2);
  const brightness = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  return 1.05 / (brightness + 0.05) > (brightness + 0.05) / 0.066;
}

const HEIGHT = 560;
const NARROW = 620; // below this width the two cities stack
const EDGE = 12; // the chart's side margin
const COLUMN_GAP = 3;
const PANEL_GAP = 16;
const TITLE_ROOM = 30; // the city name over its tiles
const TITLE_DROP = 10; // from a city's name down to its tiles
const FOOT_ROOM = 46; // an age's name and its count under the tiles
const NAME_DROP = 20; // from the tiles down to an age's name
const COUNT_LINE = 18; // from an age's name to its count
const LABEL_GAP = 10; // the least room between two age names
const TILE_GAP = 2; // the paper between two tiles
const PAD = 7; // from a tile's edge to its words
const LINE = 18;
const FIRST_LINE = 22; // from a tile's top edge to its first line
const LINE_SLACK = 10; // what a tile's top and bottom edges take from its lines
const READ_PAD = 12; // the line above the chart starts this far in
const NEARLY_EQUAL = 1.05; // "1.0 times" says nothing
const AGE_BAR = 3; // the bar under the age the reader chose
const FIGURES = 9.4; // how tall the figures of an age's name stand
const FADED = 0.45; // the other ages, while one is chosen

// A tile says as much as it has room for: its median with its count under it or beside it, then
// the median alone, then the count alone. The row's name goes on top only where it costs neither.
function tileWords(beds: Beds, group: { homes: number; median: number }, width: number, height: number, namesRow: boolean): Line[] {
  const fits = (words: string, cls = "tt") => printedWidth(words, cls) <= width - 2 * PAD;
  const room = Math.floor((height - LINE_SLACK) / LINE);
  const price = usd(group.median);
  const stacked = plural(group.homes).split(" "); // a count too wide for its tile sets its unit under its number
  const count: Line[] = fits(plural(group.homes)) ? [{ words: plural(group.homes) }] : stacked.every((words) => fits(words)) ? stacked.map((words) => ({ words })) : [];
  const median: Line[] = fits(price, "tt big") ? [{ words: price, big: true }] : fits(price) ? [{ words: price }] : [];
  const joined: Line[] = fits(`${group.homes} at ${price}`) ? [{ words: `${group.homes} at ${price}` }] : [];
  // `says` ranks what the lines give: the median and the count, then the median, then the count.
  const ways = [
    { lines: median.length && count.length ? [...median, ...count] : [], says: 3 },
    { lines: joined, says: 3 },
    { lines: median, says: 2 },
    { lines: count, says: 1 },
  ].filter(({ lines }) => lines.length && lines.length <= room);
  if (!ways.length) return [];
  const named = namesRow && printedWidth(beds.label, "tt") <= width - PAD - TILE_GAP ? ways.find(({ lines, says }) => says === ways[0].says && lines.length < room) : undefined;
  return named ? [{ words: beds.label }, ...named.lines] : ways[0].lines;
}

// What the line above the chart says of a tile: both cities side by side, longest wording first.
function comparison(age: Age, beds: Beds) {
  const [ny, sf] = CITIES.map((city) => groupOf(city, age, beds));
  const ratio = Math.max(ny.median, sf.median) / Math.min(ny.median, sf.median);
  const apart = ratio < NEARLY_EQUAL ? "nearly the same." : `${ratio.toFixed(1)} times.`;
  const name = `${beds.label}, ${inWords(age.label)}`;
  return [
    `${name}: ${ny.homes} in New York at ${usd(ny.median)}, ${sf.homes} in San Francisco at ${usd(sf.median)}, ${apart}`,
    `${name}: New York at ${usd(ny.median)}, San Francisco at ${usd(sf.median)}, ${apart}`,
  ];
}

// Under each column a foot: the age's name over its homes and their median. A foot wider than its
// column slides along until it clears its neighbours, and stays between `left` and `right`.
function feetOf(columns: Column[], left: number, right: number): Foot[] {
  const feet = columns.map((column) => {
    const name = column.age.label;
    const count = `${column.homes} at ${usd(column.median)}`;
    return { column, name, count, room: Math.max(printedWidth(name, "cl on"), printedWidth(count, "ax")), center: column.x + column.width / 2 };
  });
  let edge = left;
  for (const foot of feet) {
    foot.center = Math.max(foot.center, edge + foot.room / 2);
    edge = foot.center + foot.room / 2 + LABEL_GAP;
  }
  edge = right;
  for (const foot of [...feet].reverse()) {
    foot.center = Math.min(foot.center, edge - foot.room / 2);
    edge = foot.center - foot.room / 2 - LABEL_GAP;
  }
  return feet;
}

// Where everything goes in a chart `w` wide. Width comes from the number of homes in an age, on
// one scale for both cities, and height from the share of its bedrooms inside that age.
function layOut(w: number): Panel[] {
  const narrow = w < NARROW;
  const gaps = (AGES.length - 1) * COLUMN_GAP;
  const perHome = narrow
    ? Math.min(...CITIES.map((city) => (w - 2 * EDGE - gaps) / groupOf(city).homes))
    : (w - 2 * EDGE - PANEL_GAP - 2 * gaps) / homes.length;
  const tall = narrow ? (HEIGHT - 2 * (TITLE_ROOM + FOOT_ROOM)) / 2 : HEIGHT - TITLE_ROOM - FOOT_ROOM;
  let end = EDGE - PANEL_GAP; // where the city before this one ends

  return CITIES.map((city, index) => {
    const left = narrow ? EDGE : end + PANEL_GAP;
    const top = TITLE_ROOM + (narrow ? index * (tall + TITLE_ROOM + FOOT_ROOM) : 0);
    let x = left;
    const columns = AGES.map((age) => {
      const group = groupOf(city, age);
      const column = { city, age, ...group, x, width: group.homes * perHome };
      let y = top;
      const tiles = BEDS.map((beds): Tile => {
        const inTile = groupOf(city, age, beds);
        const height = (inTile.homes / group.homes) * tall;
        const fill = rampColor(alongRamp(inTile.median));
        const wordings = comparison(age, beds);
        const tile = {
          key: `${age.era}:${beds.key}`, y, height, fill, light: wordsAreLight(fill),
          // Only the oldest column names the rows, since that is the first one a reader meets.
          lines: tileWords(beds, inTile, column.width, height, age === AGES[0]),
          // The longest wording the line above the chart holds, so a number is never cut off.
          read: wordings.find((words) => printedWidth(words, "read on") + READ_PAD <= w) ?? wordings[1],
          label: `${city.name}. ${wordings[0]}`,
        };
        y += height;
        return tile;
      });
      x += column.width + COLUMN_GAP;
      return { ...column, tiles };
    });
    end = x - COLUMN_GAP;
    // Stacked, the whole width is a city's own.
    return { city, left, top, bottom: top + tall, columns, feet: feetOf(columns, left, narrow ? w - EDGE : end) };
  });
}

// What the chosen age did to the reader's list, against the list before it. A city that had no
// home and still has none is left out, and "down from" is only said when it is true.
function listLine(age: Age, before: Age | undefined, { budget, need }: Search) {
  const listed = (only?: Age) => CITIES.map((city) => homes.filter((d) => CITIES[d.in_sf] === city && d.price <= budget && d.beds >= need && (!only || only.has(d))).length);
  const now = listed(age);
  const was = listed(before);
  const head = `Your list, only ${inWords(age.label)}:`;
  const cities = CITIES.map((city, i) => ({ name: city.name, now: now[i], was: was[i] })).filter((city) => city.now || city.was);
  if (!cities.length) return `${head} no home in either city, as before.`;
  const counts = cities.map((city) => `${city.now} in ${city.name}`).join(", ");
  const fell = cities.every((city) => city.now <= city.was);
  const change = cities.every((city) => city.now === city.was) ? "no change." : `${fell ? "down from" : "was"} ${cities.map((city) => city.was).join(" and ")}.`;
  return `${head} ${counts}, ${change}`;
}

const N = ({ children }: { children: ReactNode }) => <b className="num">{children}</b>;
const ageOf = (era: Era | null) => AGES.find((age) => age.era === era);
const gap = (age: Age) => usd(Math.abs(groupOf(CITIES[0], age).median - groupOf(CITIES[1], age).median));

export default function BuildingAge() {
  const svg = useRef<SVGSVGElement>(null);
  const [width, setWidth] = useState(0); // the chart is drawn at the measured width of its column
  const [fonts, setFonts] = useState(false);
  const [search] = useState<Search>(reader);
  // The building age in the reader's search. A click here remembers the age before it, so a
  // click on the chosen age puts that back. An age chosen on another piece goes back to any age.
  const [era, setEra] = useState<Era | null>(() => AGES.find((age) => age.era === search.built)?.era ?? null);
  const [picked, setPicked] = useState<{ was: Era | null } | null>(null);
  const [pointed, setPointed] = useState<Tile | null>(null);

  // Labels are placed by measuring them, so the chart is laid out again when the column changes
  // width and once the typeface has arrived.
  useLayoutEffect(() => {
    const el = svg.current;
    if (!el) return;
    const measure = () => setWidth(Math.max(320, Math.round(el.getBoundingClientRect().width)));
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    fontsReady.then(() => setFonts(true));
    return () => watch.disconnect();
  }, []);
  const panels = useMemo(() => (width ? layOut(width) : []), [width, fonts]);

  function pick(clicked: Era) {
    const back = clicked === era ? picked ?? { was: null } : null; // a click on the chosen age
    const next = back ? back.was : clicked;
    setPicked(back ? null : { was: picked ? picked.was : era });
    setEra(next);
    choose({ built: next ?? "any" });
  }
  const press = (event: KeyboardEvent, clicked: Era) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    pick(clicked);
  };

  const chosen = ageOf(era);
  const oldest = AGES[0];
  const studios = BEDS[2];
  return (
    <main className="piece">
      <section className="words">
        <h1>One corner where the two cities meet</h1>
        <p className="text">Each tile is one group of homes, and darker asks more a square foot. The gap between the cities is <N>{gap(AGES[0])}</N> among the oldest homes, <N>{gap(AGES[1])}</N> in the middle group and <N>{gap(AGES[2])}</N> among the newest. The gap differs by building age, and New York stays above in all three.</p>
        <p className="claim"><strong>What this shows.</strong> Studios and one bedrooms from the oldest group are the exception, at <N>{usd(groupOf(CITIES[0], oldest, studios).median)}</N> in New York and <N>{usd(groupOf(CITIES[1], oldest, studios).median)}</N> in San Francisco. Every other tile leaves New York well above. So the gap differs by age, and these listings cannot say what set it.</p>
      </section>
      <section className="chart">
        {/* The tile under the pointer, in both cities. Otherwise what the chosen age did to the list. */}
        <div className={pointed ? "read on" : "read"} role="status">{pointed ? pointed.read : chosen ? listLine(chosen, ageOf(picked?.was ?? null), search) : ""}</div>
        <svg ref={svg} className="vz" height={HEIGHT} viewBox={width ? `0 0 ${width} ${HEIGHT}` : undefined} role="group" aria-label="Two mosaics, New York and San Francisco. A column for each building age, a tile for each number of bedrooms, darker where the median price per square foot is higher.">
          <g className="over">
            {panels.map((panel) => (
              <g key={panel.city.key} data-city={panel.city.key}>
                <text className="cn" x={panel.left} y={panel.top - TITLE_DROP} fill={panel.city.tint}>{`${panel.city.name}, ${plural(groupOf(panel.city).homes)}`}</text>
                {panel.columns.map((column) => (
                  <g key={column.age.era}>
                    {column.tiles.map((tile) => (
                      <g key={tile.key} className={pointed?.key === tile.key ? "tile twin" : "tile"} role="button" tabIndex={0} aria-pressed={era === column.age.era} aria-label={tile.label}
                        onPointerEnter={() => setPointed(tile)} onPointerLeave={() => setPointed(null)} onClick={() => pick(column.age.era)} onKeyDown={(event) => press(event, column.age.era)}>
                        <rect x={column.x + TILE_GAP / 2} y={tile.y + TILE_GAP / 2} width={column.width - TILE_GAP} height={tile.height - TILE_GAP} rx={2} fill={tile.fill} />
                        {tile.lines.map((line, i) => (
                          <text key={line.words} className={`tt${tile.light ? " lt" : ""}${line.big ? " big" : ""}`} x={column.x + PAD} y={tile.y + FIRST_LINE + i * LINE}>{line.words}</text>
                        ))}
                      </g>
                    ))}
                    {/* The chosen age is marked by a short bar in the paper between its tiles and its name. */}
                    {era === column.age.era && (
                      <rect x={column.x + TILE_GAP / 2} y={panel.bottom - TILE_GAP / 2 + (NAME_DROP - FIGURES + TILE_GAP / 2 - AGE_BAR) / 2} width={column.width - TILE_GAP} height={AGE_BAR} rx={1} fill="var(--ink)" pointerEvents="none" />
                    )}
                  </g>
                ))}
                {panel.feet.map(({ column, name, count, center }) => (
                  <g key={column.age.era} className="foot" opacity={era && era !== column.age.era ? FADED : undefined}>
                    <text className={era === column.age.era ? "cl on" : "cl"} x={center} y={panel.bottom + NAME_DROP} textAnchor="middle">{name}</text>
                    <text className="ax" x={center} y={panel.bottom + NAME_DROP + COUNT_LINE} textAnchor="middle">{count}</text>
                  </g>
                ))}
              </g>
            ))}
          </g>
        </svg>
        <div className="note">
          <div className="legend">
            <span><i className="ktl" />a tile's area is its number of homes</span>
            <span><i className="krp" style={{ background: `linear-gradient(90deg,${RAMP.join(",")})` }} />darker is pricier per sq ft, {usd(LOW)} to {usd(HIGH)}</span>
            {chosen && <span><i className="kl" style={{ width: 20, height: 3, borderRadius: 1, background: "var(--ink)" }} />built {inWords(chosen.label)}</span>}
          </div>
        </div>
      </section>
    </main>
  );
}
