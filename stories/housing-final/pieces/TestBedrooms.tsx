// A test piece: a React component in TypeScript, with its charts drawn by Vega-Lite.
// Its layout differs from the other housing pieces: the words stand in the middle and the
// two cities' charts open outward from them, New York to the left and San Francisco to the right.
// The data is housing.csv, beside this file. Importing a .csv gives its text.
import { useEffect, useMemo, useRef, useState } from "react";
import embed from "vega-embed";
import type { Result, VisualizationSpec } from "vega-embed";
import * as d3 from "d3";
import csv from "./housing.csv";
import "./TestBedrooms.css";

interface Home { in_sf: 0 | 1; beds: number; price: number; price_per_sqft: number }
type City = "ny" | "sf";
type Measure = "price_per_sqft" | "price";
interface Bar { beds: string; value: number; label: string; homes: number }

const BEDS = ["Studio", "1 bed", "2 beds", "3 beds", "4 beds", "5 or more"] as const;
const COLOR: Record<City, string> = { ny: "#2B6083", sf: "#C05A37" };
const MEASURES: Record<Measure, { name: string; unit: string; format: (n: number) => string }> = {
  price_per_sqft: { name: "Price per square foot", unit: " per square foot", format: d3.format("$,.0f") },
  price: { name: "Asking price", unit: "", format: d3.format("$.2s") },
};

const homes = d3.csvParse(csv, d3.autoType) as unknown as Home[];
const bedsOf = (n: number): string => BEDS[Math.min(Math.round(n - 0.01), 5)];

// The middle home of each number of bedrooms in one city.
function bars(city: City, measure: Measure): Bar[] {
  const mine = homes.filter((d) => (d.in_sf === 1) === (city === "sf"));
  const groups = d3.group(mine, (d) => bedsOf(d.beds));
  return BEDS.filter((b) => groups.has(b)).map((b) => {
    const value = d3.median(groups.get(b)!, (d) => d[measure]) ?? 0;
    return { beds: b, value, label: MEASURES[measure].format(value), homes: groups.get(b)!.length };
  });
}

function spec(city: City, rows: Bar[], top: number, measure: Measure): VisualizationSpec {
  const left = city === "ny";
  return {
    $schema: "https://vega.github.io/schema/vega-lite/v5.json",
    width: "container",
    height: 460,
    data: { values: rows },
    config: { view: { stroke: null }, font: "system-ui, sans-serif" },
    encoding: {
      y: { field: "beds", type: "ordinal", sort: [...BEDS], scale: { domain: [...BEDS] },
        axis: { title: null, orient: left ? "right" : "left", domain: false, ticks: false, labelPadding: 10, labelFontSize: 14, labelColor: "#23221F" } },
      x: { field: "value", type: "quantitative", scale: { domain: [0, top], reverse: left }, axis: null },
      tooltip: [{ field: "beds", title: "Bedrooms" }, { field: "label", title: MEASURES[measure].name }, { field: "homes", title: "Homes" }],
    },
    layer: [
      { mark: { type: "bar", color: COLOR[city], height: { band: 0.62 } } },
      { mark: { type: "text", align: left ? "right" : "left", dx: left ? -7 : 7, fontSize: 14, color: "#23221F" }, encoding: { text: { field: "label" } } },
    ],
  };
}

function Chart({ spec }: { spec: VisualizationSpec }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let drawn: Result | undefined, gone = false;
    embed(el.current!, spec, { actions: false, renderer: "svg" }).then((r) => { if (gone) r.finalize(); else drawn = r; });
    return () => { gone = true; drawn?.finalize(); };
  }, [spec]);
  return <div className="tb-chart" ref={el} />;
}

export default function TestBedrooms() {
  const [measure, setMeasure] = useState<Measure>("price_per_sqft");
  const { ny, sf, top } = useMemo(() => {
    const ny = bars("ny", measure), sf = bars("sf", measure);
    return { ny, sf, top: (d3.max([...ny, ...sf], (d) => d.value) ?? 0) * 1.3 };
  }, [measure]);
  const nySpec = useMemo(() => spec("ny", ny, top, measure), [ny, top, measure]);
  const sfSpec = useMemo(() => spec("sf", sf, top, measure), [sf, top, measure]);

  const at = (rows: Bar[], beds: string): Bar => rows.find((d) => d.beds === beds) ?? { beds, value: 0, label: "nothing", homes: 0 };
  const times = (rows: Bar[]): string => d3.format(".1f")(at(rows, "4 beds").value / at(rows, "Studio").value);
  const unit = MEASURES[measure].unit;

  return (
    <main className="tb">
      <h1>Does another bedroom cost more per square foot?</h1>
      <div className="tb-three">
        <section>
          <h2 className="tb-city tb-ny">New York</h2>
          <Chart spec={nySpec} />
        </section>

        <section className="tb-words">
          <div className="tb-switch" role="group" aria-label="What the bars show">
            {(Object.keys(MEASURES) as Measure[]).map((m) => (
              <button key={m} type="button" aria-pressed={m === measure} onClick={() => setMeasure(m)}>{MEASURES[m].name}</button>
            ))}
          </div>
          <p className="tb-text">Each bar is the middle home of its size. A four-bedroom home in New York asks {at(ny, "4 beds").label}{unit}, {times(ny)} times a studio. In San Francisco it asks {at(sf, "4 beds").label}, {times(sf)} times a studio.</p>
          <p className="tb-claim"><strong>What this shows.</strong> Per square foot, New York's price climbs with bedrooms and San Francisco's falls. The top New York bars rest on few homes: {at(ny, "4 beds").homes} with four bedrooms and {at(ny, "5 or more").homes} with five or more.</p>
        </section>

        <section>
          <h2 className="tb-city tb-sf">San Francisco</h2>
          <Chart spec={sfSpec} />
        </section>
      </div>
    </main>
  );
}
