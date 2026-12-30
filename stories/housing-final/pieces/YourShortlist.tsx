// The piece "Your shortlist" of the housing story, as a React component in TypeScript.
// A ribbon for each city runs from every listing to the homes left, New York's above a
// middle line and San Francisco's below it. Each choice the reader makes is a stage, and a
// ribbon narrows there by the homes the choice removes. The homes left stand at the end as
// dots placed by size. The controls are drawn in the chart, under the stage each one sets.
// React draws the SVG, and D3 gives the scales. The data is housing.csv, beside this file.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { PointerEvent, ReactNode } from "react";
import * as d3 from "d3";
import csv from "./housing.csv";
import { usd, reader, choose } from "./common/homes.js";
import { fontsReady, printedWidth, handleBox, handleWidth, cardBox, dragX } from "./common/stage.js";
import "./common/piece.css";
import "./YourShortlist.css";

type City = "NY" | "SF";
type Era = "any" | "old" | "mid" | "new";
interface Home { id: number; city: City; beds: number; price: number; year_built: number; sqft: number }
interface Search { budget: number; need: number; built: Era }
interface Box { left: number; right: number; top: number; bottom: number }
type Line = [number, number, string]; // x, y and the words
interface Words { x: number; y: number; said: string; font: string; anchor: "start" | "end"; fill?: string }
interface Choice { label: string; short: string; part: Partial<Search> }
type Counts = number[][]; // for each stage, the homes left after it: [New York, San Francisco]

const homes: Home[] = d3.csvParse(csv).map((row, id) => ({
  id, city: row.in_sf === "1" ? "SF" : "NY", beds: Number(row.beds), price: Number(row.price), year_built: Number(row.year_built), sqft: Number(row.sqft),
}));

const CITIES: City[] = ["NY", "SF"];
const CITY_NAME = { NY: "New York", SF: "San Francisco" };
const COLOR = { NY: "var(--ny)", SF: "var(--sf)" }, TINT = { NY: "var(--ny-t)", SF: "var(--sf-t)" };
const ERAS: Record<Era, { label: string; has: (r: Home) => boolean }> = {
  any: { label: "Any year", has: () => true },
  old: { label: "Before 1950", has: (r) => r.year_built < 1950 },
  mid: { label: "1950 to 1999", has: (r) => r.year_built >= 1950 && r.year_built < 2000 },
  new: { label: "2000 or later", has: (r) => r.year_built >= 2000 },
};
// The stages in order. A home reaches a stage when it passes that stage's test and every test before it.
const STAGES: { name: string; short: string; cut: string; keeps: (r: Home, s: Search) => boolean }[] = [
  { name: "All listings", short: "All", cut: "", keeps: () => true },
  { name: "Up to budget", short: "Budget", cut: "over budget", keeps: (r, s) => r.price <= s.budget },
  { name: "Bedrooms", short: "Beds", cut: "too few beds", keeps: (r, s) => r.beds >= s.need },
  { name: "Built", short: "Built", cut: "wrong age", keeps: (r, s) => ERAS[s.built].has(r) },
];
// The lists of choices under the Bedrooms stage (2) and the Built stage (3).
const CHOICES: Record<2 | 3, Choice[]> = {
  2: [0, 1, 2, 3, 4].map((need) => ({ label: need ? `${need} or more` : "Any", short: need ? `${need}+` : "Any", part: { need } })),
  3: (Object.keys(ERAS) as Era[]).map((built) => ({ label: ERAS[built].label, short: ERAS[built].label, part: { built } })),
};

const H = 560; // the chart's height
const STACKED = 680; // below this width the controls run across the chart in rows
const PHONE = 520; // below this width the homes left take less room and the Built list takes two rows
const TOP = 124; // the summary and the stage names sit over the ribbons
const NAMES_Y = 92; // the row of stage names
const GAP = 28; // between the two ribbons, where the size axis runs
const MIN_RIBBON = 2; // a single home must still show
const PITCH = 8.5; // one home in the stacks at the end of the flow
const DOT = 2.8; // a dot's radius before it is scaled to its stack
const TITLE_ROOM = 16; // the stacks stop short of the words over them
const HOVER_REACH = 11; // how near the pointer must be to read a home
const ROW = 25; // one choice under a stage
const INSET = 66; // half the widest handle, so the handle's middle is always the budget
const BUDGET = [300000, 30000000], BUDGET_TICKS = [300000, 1000000, 5000000, 30000000];
const SIZES = [300, 8000]; // the size axis, in sq ft. The largest home is 7,800.
const SIZE_TICKS: [number, string][] = [[500, "500"], [1000, "1,000"], [3000, "3,000 sq ft"]];
const PHONE_SIZE_TICKS: [number, string][] = [[2000, "2,000 sq ft"]];
const MIN_HOMES = 5; // no median is printed on fewer homes than this
const GLIDE_MS = 420; // how long the ribbons take to reach new heights
const COUNT_CLEAR = 10; // the least paper between a count and the label beside it
const LABEL_LINE = 19; // from one line of a label to the next
const REASON_IN = { NY: 21, SF: -24 }; // from a label's line to its reason's line, inside the band
const REASON_DEPTH = 18; // the band a reason needs under its first letter
const WORDS_DESCENT = 4; // how far letters reach under their line

// ---------- the numbers ----------

const reaches = (r: Home, s: Search, stage: number) => STAGES.slice(0, stage + 1).every(({ keeps }) => keeps(r, s));
const fits = (r: Home, s: Search) => reaches(r, s, 3);
const flowCounts = (s: Search): Counts => STAGES.map((_, stage) => CITIES.map((city) => homes.filter((r) => r.city === city && reaches(r, s, stage)).length));

const num = (v: number) => d3.format(",")(Math.round(v * 10) / 10);
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
const shortMoney = (v: number) => (v >= 1e6 ? `$${v / 1e6}M` : `$${v / 1e3}K`);
const roundBudget = (v: number) => Math.max(BUDGET[0], Math.min(BUDGET[1], Math.round(v / 10000) * 10000));
const needLabel = (need: number) => (need ? `${need} or more bedrooms` : "any number of bedrooms");
const bedsLabel = (beds: number) => (beds < 1 ? "Studio" : beds === 1 ? "1 bed" : `${beds} beds`);
const homeLine = (r: Home) => `${CITY_NAME[r.city]}: ${usd(r.price)}, ${bedsLabel(r.beds)}, ${num(r.sqft)} sq ft, built ${r.year_built}`;

// The size of the homes left in a city: their median, or their whole span when they are too few for one.
function sizeLeft(s: Search, city: City): string {
  const areas = homes.filter((r) => r.city === city && fits(r, s)).map((r) => r.sqft);
  if (!areas.length) return "none";
  if (areas.length >= MIN_HOMES) return `median ${num(d3.median(areas) ?? 0)} sq ft`;
  const [low, high] = [Math.min(...areas), Math.max(...areas)];
  return `${low === high ? num(low) : `${num(low)} to ${num(high)}`} sq ft`;
}

// What the reader chose on the pieces before, or the story's starting choices.
function startingSearch(): Search {
  const kept = reader();
  return { budget: kept.budget, need: kept.need, built: kept.built as Era };
}

// ---------- where everything sits ----------

function flowShape(w: number, all: number[]) {
  const stacked = w < STACKED, phone = w < PHONE;
  const blockRight = w - 8; // the block of homes left ends here
  const fullLeft = blockRight - Math.max(phone ? 104 : 170, Math.min(320, Math.round(0.31 * w)));
  const step = (fullLeft - 28) / 3; // from one stage to the next
  const xs = STAGES.map((_, i) => 2 + i * step);
  const listRows = { 2: 1, 3: phone ? 2 : 1 }; // the rows a stacked list of choices takes
  const controls = stacked ? H - (60 + 24 + 30 * listRows[2] + 24 + 30 * listRows[3]) : H - 150;
  const laneMax = (controls - (stacked ? 26 : 28) - TOP - GAP) / 2; // the room of one ribbon
  const spineTop = TOP + laneMax, blockLeft = xs[3] + 26;
  return {
    stacked, phone, xs, step, controls, laneMax, spineTop, spineBottom: spineTop + GAP, blockLeft, blockRight, listRows,
    shortNames: step < 90,
    perHome: laneMax / Math.max(...all),
    sizeX: d3.scaleLog().domain(SIZES).range([blockLeft, blockRight]),
  };
}
type Flow = ReturnType<typeof flowShape>;

const nameOf = (stage: number, flow: Flow) => (flow.shortNames ? STAGES[stage].short : STAGES[stage].name);
const ribbonHeight = (count: number, flow: Flow) => (count ? Math.max(MIN_RIBBON, count * flow.perHome) : 0);
// New York's ribbon grows up from the middle line, and San Francisco's grows down from it.
const edgeY = (city: City, height: number, flow: Flow) => (city === "NY" ? flow.spineTop - height : flow.spineBottom + height);
// The line of the words at a ribbon's edge, on the paper side of it.
const wordsY = (city: City, height: number, flow: Flow) => edgeY(city, height, flow) + (city === "NY" ? -8 : 20);
const countY = (city: City, count: number, flow: Flow) => wordsY(city, ribbonHeight(count, flow), flow);

// Each city's homes stack away from the axis at their own size, so a dot's place is its floor
// area. The stacks squeeze when a budget brings in more homes than a lane can hold. A home that
// is out waits unseen in its ribbon, at the stage that took it.
function placeHomes(s: Search, flow: Flow) {
  const levels: Record<string, number> = {}, stacks = new Map<Home, { x: number; level: number }>();
  for (const r of homes.filter((home) => fits(home, s)).sort((a, b) => a.sqft - b.sqft || a.id - b.id)) {
    const column = Math.round((flow.sizeX(r.sqft) - flow.blockLeft) / PITCH), stack = `${r.city}${column}`;
    levels[stack] = (levels[stack] ?? 0) + 1;
    stacks.set(r, { x: flow.blockLeft + column * PITCH, level: levels[stack] });
  }
  const tallest = (city: City) => Math.max(1, ...Object.keys(levels).filter((stack) => stack.startsWith(city)).map((stack) => levels[stack]));
  const rise = Math.min(PITCH, ...CITIES.map((city) => (flow.laneMax - TITLE_ROOM) / tallest(city)));
  return homes.map((r) => {
    const place = stacks.get(r);
    if (place) return { x: place.x, y: edgeY(r.city, (place.level - 0.5) * rise + 3, flow), scale: (0.92 * rise) / (2 * DOT), shown: true };
    return { x: flow.xs[STAGES.findIndex(({ keeps }) => !keeps(r, s))], y: edgeY(r.city, 8, flow), scale: 0.6, shown: false };
  });
}

// A ribbon is flat at each stage and bends between two stages.
const bend = (x0: number, y0: number, x1: number, y1: number) => `C${(x0 + x1) / 2} ${y0} ${(x0 + x1) / 2} ${y1} ${x1} ${y1}`;
function ribbonPaths(city: City, heights: number[], flow: Flow) {
  const { xs } = flow, inner = edgeY(city, 0, flow), edge = heights.map((height) => edgeY(city, height, flow));
  const curves = edge.slice(1).map((y, i) => bend(xs[i], edge[i], xs[i + 1], y));
  return {
    body: `M${xs[0]} ${inner}V${edge[0]}${curves.join("")}V${inner}Z`,
    tail: `M${xs[3]} ${inner}V${edge[3]}H${flow.blockLeft}V${inner}Z`, // fades out toward the homes left
    cuts: curves.map((curve, i) => `M${xs[i]} ${edge[i]}${curve}V${edge[i]}Z`), // the homes each stage removes
  };
}
// How far a bend has moved off its first height at x, as a share of the whole move. The bend's
// x only grows along it, so halving finds the point.
function bendShare(x: number, x0: number, x1: number) {
  const along = (x - x0) / (x1 - x0);
  let [low, high] = [0, 1];
  for (let i = 0; i < 24; i++) {
    const t = (low + high) / 2;
    if (1.5 * t * (1 - t) + t ** 3 < along) low = t; else high = t;
  }
  return 3 * low ** 2 - 2 * low ** 3;
}

// How tall figures stand over their line in one of the classes of the chart's words. Only a
// canvas can tell, and a canvas ignores font-size-adjust, so its size comes down by that rule.
const figureHeights = new Map<string, number>();
fontsReady.then(() => figureHeights.clear());
function printedHeight(className: string): number {
  if (!figureHeights.has(className)) {
    const probe = document.body.appendChild(Object.assign(document.createElement("span"), { className }));
    const { fontWeight, fontSize, fontFamily, fontSizeAdjust } = getComputedStyle(probe);
    probe.remove();
    const pen = document.createElement("canvas").getContext("2d")!;
    pen.font = `${fontWeight} ${fontSize} ${fontFamily}`;
    const adjust = parseFloat(fontSizeAdjust);
    const scale = adjust ? adjust / (pen.measureText("x").actualBoundingBoxAscent / parseFloat(fontSize)) : 1;
    figureHeights.set(className, pen.measureText("4").actualBoundingBoxAscent * scale);
  }
  return figureHeights.get(className)!;
}

// The box a line of words takes, so two lines can be kept apart.
function lineBox(x: number, y: number, said: string, font: string, anchor = "end"): Box {
  const width = printedWidth(said, font), left = anchor === "end" ? x - width : x;
  return { left, right: left + width, top: y - printedHeight(font), bottom: y + WORDS_DESCENT };
}
const apart = (a: Box, b: Box) => a.right + COUNT_CLEAR <= b.left || b.right + COUNT_CLEAR <= a.left || a.bottom <= b.top || b.bottom <= a.top;

// What a stage removes and why, at the end of its band. It is tried in these places, and takes
// the first that keeps clear of every count and label already placed: on the line of the count
// before it; a line further from the ribbon; the count on the line and the reason dropped into
// the band, if the band is deep enough; and on either line again, running on past the stage's line.
function cutLabel(flow: Flow, stage: number, city: City, before: number, after: number, hard: boolean, taken: Box[]): Words[] {
  const font = hard ? "ax hard" : "ax", reason = STAGES[stage].cut, cut = before - after, said = `${cut} ${reason}`;
  const from = flow.xs[stage - 1], x = flow.xs[stage] - 6, y = countY(city, before, flow);
  const outward = y + (city === "NY" ? -LABEL_LINE : LABEL_LINE);
  const inRows = outward >= wordsY("NY", flow.laneMax, flow) && outward <= wordsY("SF", flow.laneMax, flow);
  const depth = (ribbonHeight(before, flow) - ribbonHeight(after, flow)) * bendShare(x - printedWidth(reason, font), from, flow.xs[stage]);
  const pastLine = from + 5 + printedWidth(String(before), "cn") + COUNT_CLEAR + printedWidth(said, font);
  const ways: Line[][] = [[[x, y, said]]];
  if (inRows) ways.push([[x, outward, said]]);
  if (depth >= REASON_DEPTH) ways.push([[x, y, String(cut)], [x, y + REASON_IN[city], reason]]);
  if (inRows) ways.push([[Math.max(x, from + 5 + printedWidth(said, font)), outward, said]]);
  ways.push([[Math.max(x, pastLine), y, said]]);
  const boxes = (lines: Line[]) => lines.map((line) => lineBox(...line, font));
  // A label stays between the stage before and the homes left, clear of everything placed.
  const free = (lines: Line[]) => boxes(lines).every((box) => box.left >= from + 5 && box.right <= flow.blockLeft && taken.every((other) => apart(box, other)));
  const lines = ways.find(free) ?? [[x, y, `${cut} out`]];
  taken.push(...boxes(lines));
  return lines.map(([lx, ly, words]) => ({ x: lx, y: ly, said: words, font, anchor: "end" }));
}

// The count each stage leaves in each city, in the city's color, and what the stage removed.
// The stage that takes the largest share of the homes reaching it reads strongest.
function countLabels(counts: Counts, flow: Flow, summaryCard: Box): Words[] {
  const taken = [summaryCard, ...counts.flatMap((left, i) => CITIES.map((city, c) => lineBox(flow.xs[i] + 5, countY(city, left[c], flow), String(left[c]), "cn", "start")))];
  const harshest = CITIES.map((_, c) => d3.maxIndex(counts, (left, i) => (i && counts[i - 1][c] ? 1 - left[c] / counts[i - 1][c] : 0)));
  const labels: Words[] = [];
  for (let i = counts.length - 1; i >= 0; i--) {
    CITIES.forEach((city, c) => {
      const count = counts[i][c], before = i ? counts[i - 1][c] : count, hard = before > count && i === harshest[c];
      // A chart too narrow for the labels bolds the count that stage leaves instead.
      labels.push({ x: flow.xs[i] + 5, y: countY(city, count, flow), said: String(count), font: hard && flow.shortNames ? "cn hard" : "cn", anchor: "start", fill: count ? TINT[city] : "var(--sec)" });
      if (before > count && !flow.shortNames) labels.push(...cutLabel(flow, i, city, before, count, hard, taken));
    });
  }
  return labels;
}

// A city with no homes left keeps a thin line to the end, and a card says which stage ended it.
function noneLeft(city: City, counts: Counts, flow: Flow) {
  const c = CITIES.indexOf(city), gone = counts.findIndex((left) => left[c] === 0);
  if (gone < 0) return null;
  const inner = edgeY(city, 0, flow), lost = counts[gone - 1][c];
  const title = `No ${flow.shortNames ? city : CITY_NAME[city]} homes left`, reason = `${nameOf(gone, flow)} took the last ${lost === 1 ? "one" : lost}`;
  // Wider than the block, the words end at its edge and stand clear of the last count.
  const over = Math.max(printedWidth(title, "an"), printedWidth(reason, "ax")) > flow.blockRight - flow.blockLeft, clear = over ? 14 : 0;
  return { city, from: flow.xs[gone], inner, title, reason, x: over ? flow.blockRight : flow.blockLeft, anchor: over ? "end" : "start", y: city === "NY" ? inner - 34 - clear : inner + 26 + clear };
}

// Where each choice of a list sits. A wide chart hangs the list under its stage, and a narrow
// one runs it across the chart.
function choiceCells(stage: 2 | 3, flow: Flow, w: number) {
  const rows = d3.range(CHOICES[stage].length);
  if (!flow.stacked) return rows.map((i) => ({ x: flow.xs[stage] - 8, y: flow.controls + 9 + i * ROW, width: Math.min(flow.step - 8, 180), height: ROW - 2 }));
  const top = flow.controls + 76 + (stage === 3 ? 24 + 30 * flow.listRows[2] : 0);
  const across = Math.ceil(rows.length / flow.listRows[stage]), width = (w - 4 - (across - 1) * 4) / across;
  return rows.map((i) => ({ x: 2 + (i % across) * (width + 4), y: top + Math.floor(i / across) * 30, width, height: 26 }));
}

// ---------- the parts drawn ----------

// The two ribbons. They ease from the heights on screen to the new ones, and a fresh chart
// opens with the whole stream, which the reader's choices then cut down.
function Ribbons({ heights, flow }: { heights: number[][]; flow: Flow }) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const [shown, setShown] = useState(() => (calm ? heights : heights.map((city) => city.map(() => city[0]))));
  const onScreen = useRef(shown);
  onScreen.current = shown;
  useEffect(() => {
    const start = onScreen.current, began = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const t = calm ? 1 : Math.max(0, Math.min(1, (now - began) / GLIDE_MS));
      setShown(heights.map((city, c) => city.map((height, i) => start[c][i] + (height - start[c][i]) * d3.easeCubicOut(t))));
      if (t < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [heights.join()]);
  return <>{CITIES.map((city, c) => {
    const { body, tail, cuts } = ribbonPaths(city, shown[c], flow);
    return (
      <g key={city}>
        <defs><linearGradient id={`tail-${city}`} gradientUnits="userSpaceOnUse" x1={flow.xs[3]} x2={flow.blockLeft} y1="0" y2="0">
          <stop offset="0" stopColor={COLOR[city]} stopOpacity=".9" /><stop offset="1" stopColor={COLOR[city]} stopOpacity="0" />
        </linearGradient></defs>
        {cuts.map((d, i) => <path key={i} d={d} fill={COLOR[city]} opacity=".13" />)}
        <path d={body} fill={COLOR[city]} opacity=".9" />
        <path d={tail} fill={`url(#tail-${city})`} />
      </g>
    );
  })}</>;
}

// A label that may land on marks, on a card of paper measured from its own words.
function Card({ children }: { children: ReactNode }) {
  const words = useRef<SVGGElement>(null);
  const [card, setCard] = useState<ReturnType<typeof cardBox> | null>(null);
  useLayoutEffect(() => {
    const next = cardBox(words.current!.getBBox());
    if (JSON.stringify(next) !== JSON.stringify(card)) setCard(next);
  });
  return <g className="chip">{card && <rect className="chipbg" {...card} />}<g ref={words}>{children}</g></g>;
}

const N = ({ children }: { children: ReactNode }) => <b className="num">{children}</b>;

export default function YourShortlist() {
  const [search, setSearch] = useState<Search>(startingSearch);
  const [moved, setMoved] = useState(false); // once the reader has changed something, the dots move fast and together
  const [w, setW] = useState(0); // the measured width of the chart, 0 before it is in the page
  const [, setFontsIn] = useState(false);
  const [under, setUnder] = useState<Home | null>(null); // the home under the pointer
  const svg = useRef<SVGSVGElement>(null);

  // A choice is kept for the other pieces too.
  const set = (part: Partial<Search>) => { choose(part); setMoved(true); setSearch((now) => ({ ...now, ...part })); };

  const counts = flowCounts(search), fit = counts[3], total = fit[0] + fit[1];
  const sizes = CITIES.map((city) => sizeLeft(search, city));
  const inWords = (size: string) => (size.startsWith("median") ? `a ${size}` : size);

  const flow = flowShape(w, counts[0]);
  const trackY = flow.controls + (flow.stacked ? 14 : 34);
  const budgetX = d3.scaleLog().domain(BUDGET).range([2 + INSET, (flow.stacked ? w - 2 : flow.xs[2] - 24) - INSET]);
  const [trackLeft, trackRight] = budgetX.range();

  // The chart is drawn at the width of its column, and again once the typeface is in, since
  // its labels are placed by measuring them.
  useLayoutEffect(() => {
    const measure = () => setW(Math.max(320, Math.round(svg.current!.getBoundingClientRect().width)));
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(svg.current!);
    fontsReady.then(() => setFontsIn(true));
    return () => watch.disconnect();
  }, []);

  // The budget's handle. It is wide, and taking it off center must not move the budget, so a
  // drag keeps that distance, and a press on the bare track still jumps there.
  const live = useRef({ budget: search.budget, budgetX });
  live.current = { budget: search.budget, budgetX };
  useEffect(() => {
    let heldAt: number | null = null;
    return dragX(svg.current!, { budget: {
      jump: true,
      to(x: number) {
        const { budget, budgetX: scale } = live.current, fromMiddle = x - scale(budget);
        heldAt ??= Math.abs(fromMiddle) <= handleWidth(usd(budget)) / 2 ? fromMiddle : 0;
        set({ budget: roundBudget(scale.invert(x - heldAt)) });
      },
      step(direction: number) { set({ budget: roundBudget(live.current.budget * 1.05 ** direction) }); },
      done() { heldAt = null; },
    } });
  }, []);

  // The nearest home left reads in the line over the chart, unless the reader is dragging.
  const places = w ? placeHomes(search, flow) : [];
  function readUnder(e: PointerEvent<SVGSVGElement>) {
    const box = e.currentTarget.getBoundingClientRect(), x = e.clientX - box.left, y = e.clientY - box.top;
    const near = e.currentTarget.hasPointerCapture(e.pointerId) ? undefined : d3.least(homes.filter((r) => places[r.id].shown), (r) => Math.hypot(places[r.id].x - x, places[r.id].y - y));
    setUnder(near && Math.hypot(places[near.id].x - x, places[near.id].y - y) < HOVER_REACH ? near : null);
  }
  const read = under && places[under.id]?.shown ? under : null; // a choice may have just removed it

  const summary = [`${plural(total, "home")} ${total === 1 ? "fits" : "fit"} everything you chose`, ...CITIES.map((city, c) => `${CITY_NAME[city]}: ${plural(fit[c], "home")}${fit[c] ? `, ${sizes[c]}` : ""}`)];
  function chart() {
    // The card behind the summary, which no label may run into.
    const summaryCard = { left: 1, right: 19 + Math.max(printedWidth(summary[0], "cn"), printedWidth(summary[1], "an"), printedWidth(summary[2], "an")), top: 0, bottom: 62 + WORDS_DESCENT + 7 };
    const { xs, spineTop, spineBottom, blockLeft, blockRight } = flow;
    // The homes that fit are named last, over their stacks, in the longest wording there is room for.
    const fitX = Math.max(blockLeft + 13, xs[3] + 5 + printedWidth(nameOf(3, flow), "chn") + 16);
    const fitName = ["Homes that fit everything you chose", "Homes that fit all your choices", "Homes that fit"].find((said) => printedWidth(said, "chn") <= blockRight - fitX);
    const pill = handleBox(budgetX(search.budget), trackY, usd(search.budget), { left: trackLeft - INSET, right: trackRight + INSET });
    const none = CITIES.map((city) => noneLeft(city, counts, flow));
    return (
      <>
        {xs.map((x) => <line key={x} x1={x} x2={x} y1={NAMES_Y - printedHeight("chn")} y2={flow.stacked ? spineBottom + flow.laneMax : flow.controls - 16} stroke="var(--grid)" />)}
        <Ribbons heights={CITIES.map((_, c) => counts.map((left) => ribbonHeight(left[c], flow)))} flow={flow} />
        {none.map((gone) => gone && <path key={gone.city} d={`M${gone.from} ${gone.inner}H${blockLeft}`} stroke={COLOR[gone.city]} strokeDasharray="2 4" fill="none" />)}
        <text className="chn" x={xs[0] + 10} y={spineTop - 12} fill="#fff">{flow.shortNames ? "NY" : "New York"}</text>
        <text className="chn" x={xs[0] + 10} y={spineBottom + 22} fill="#fff">{flow.shortNames ? "SF" : "San Francisco"}</text>

        <g className={moved ? "homes quick" : "homes"}>
          {homes.map((r, i) => <circle key={r.id} className={r.city.toLowerCase()} r={DOT} style={{ transform: `translate(${places[i].x}px,${places[i].y}px) scale(${places[i].scale})`, opacity: places[i].shown ? 1 : 0, transitionDelay: moved ? "0ms" : `${Math.round((places[i].x / w) * 240) + (i % 11) * 9}ms` }} />)}
        </g>
        {read && <circle className="hover-ring" cx={places[read.id].x} cy={places[read.id].y} r={places[read.id].scale * DOT + 1.5} />}

        <g className="over">
          {countLabels(counts, flow, summaryCard).map((label, i) => <text key={i} className={label.font} x={label.x} y={label.y} textAnchor={label.anchor} fill={label.fill}>{label.said}</text>)}
          <Card>
            <text className="cn" x="10" y="24">{summary[0]}</text>
            <text className="an" x="10" y="44">{summary[1]}</text>
            <text className="an" x="10" y="62">{summary[2]}</text>
          </Card>
          {STAGES.map((_, i) => <text key={i} className="chn" x={xs[i] + 5} y={NAMES_Y}>{nameOf(i, flow)}</text>)}
          {fitName && <text className="chn" x={fitX} y={NAMES_Y}>{fitName}</text>}
          {(flow.phone ? PHONE_SIZE_TICKS : SIZE_TICKS).map(([sqft, label]) => <text key={sqft} className="ax" x={flow.sizeX(sqft)} y={spineTop + GAP / 2 + 5} textAnchor="middle">{label}</text>)}
          {none.map((gone) => gone && (
            <Card key={gone.city}>
              <text className="an" x={gone.x} y={gone.y} textAnchor={gone.anchor}>{gone.title}</text>
              <text className="ax" x={gone.x} y={gone.y + 19} textAnchor={gone.anchor}>{gone.reason}</text>
            </Card>
          ))}

          {/* The budget: a dark pill on a small axis of its own. */}
          <g className="grabx" data-drag="budget" tabIndex={0} role="slider" aria-label="Your budget" aria-valuemin={BUDGET[0]} aria-valuemax={BUDGET[1]} aria-valuenow={search.budget} aria-valuetext={usd(search.budget)}>
            <rect x={trackLeft - INSET} y={trackY - 18} width={trackRight - trackLeft + 2 * INSET} height="36" fill="transparent" />
            <line x1={trackLeft} x2={trackRight} y1={trackY} y2={trackY} stroke="var(--border)" />
            <g className="hdl"><rect {...pill.rect} /><path d={pill.arrows} /><text className="pl" {...pill.text} textAnchor="middle">{usd(search.budget)}</text></g>
          </g>
          {BUDGET_TICKS.map((tick) => (
            <g key={tick}>
              <line x1={budgetX(tick)} x2={budgetX(tick)} y1={trackY + 16} y2={trackY + 21} stroke="var(--border)" />
              <text className="ax" x={budgetX(tick)} y={trackY + 37} textAnchor="middle">{shortMoney(tick)}</text>
            </g>
          ))}

          {/* The bedrooms and the building age: a list each. A row shows what choosing it would
              leave in each city at that stage, so a choice shows its price before the click. */}
          {([2, 3] as const).map((stage) => {
            const cells = choiceCells(stage, flow, w);
            return (
              <g key={stage}>
                {flow.stacked && <text className="chn" x="2" y={cells[0].y - 6}>{STAGES[stage].name}</text>}
                {CHOICES[stage].map((choice, i) => {
                  const { x, y, width, height } = cells[i], middle = y + height / 2 + 5;
                  const after = { ...search, ...choice.part }, on = after.need === search.need && after.built === search.built;
                  const [ny, sf] = flowCounts(after)[stage];
                  return (
                    <g key={choice.label} className={`rp fc${on ? " on" : ""}`} tabIndex={0} role="button" aria-pressed={on} aria-label={`${STAGES[stage].name}, ${choice.label}: leaves ${ny} in New York and ${sf} in San Francisco`}
                      onClick={() => set(choice.part)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); set(choice.part); } }}>
                      <rect x={x} y={y} width={width} height={height} rx={height / 2 - 5} />
                      <text className="cl" x={x + 8} y={middle}>{width < 90 ? choice.short : choice.label}</text>
                      {!flow.stacked && width >= 140 && <text className="ct ny" x={x + width - 42} y={middle} textAnchor="end">{ny}</text>}
                      {!flow.stacked && width >= 140 && <text className="ct sf" x={x + width - 8} y={middle} textAnchor="end">{sf}</text>}
                    </g>
                  );
                })}
              </g>
            );
          })}
        </g>
      </>
    );
  }

  return (
    <main className="piece">
      <section className="words">
        <h1>What's left on your list?</h1>
        <p className="text">Two ribbons run from every listing to the homes left, and each choice you make thins them. Up to <N>{usd(search.budget)}</N> with <N>{needLabel(search.need)}</N>, built <N>{ERAS[search.built].label.toLowerCase()}</N>, New York's count is <N>{fit[0]}</N> and San Francisco's is <N>{fit[1]}</N>. What's left in New York has <N>{inWords(sizes[0])}</N>, and San Francisco's has <N>{inWords(sizes[1])}</N>.</p>
        <p className="claim"><strong>What this shows.</strong> Your list stands at <N>{total}</N> across both cities. The bold label on a ribbon is the choice that removes the largest share of the homes still in the running, so loosen that one first if the list runs short.</p>
      </section>
      <section className="chart">
        <div className={read ? "read on" : "read"} role="status">{read ? homeLine(read) : ""}</div>
        <svg ref={svg} className="vz" role="group" aria-label="A ribbon for each city from every listing through budget, bedrooms and building age to the homes that fit, with the three choices to change below it" viewBox={`0 0 ${w || 320} ${H}`} height={H} onPointerMove={readUnder} onPointerUp={() => setUnder(null)} onPointerLeave={() => setUnder(null)}>
          {w > 0 && chart()}
        </svg>
        <div className="note"><div className="legend">
          <span><i className="kb" />homes a choice removes, the largest share of those left in bold</span>
          <span><i className="kd" />one home that fits, placed by size</span>
        </div></div>
      </section>
    </main>
  );
}
