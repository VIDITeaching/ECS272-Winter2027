// Renderers for the "housing" pieces module. Each renderer is
//   (rows, params, view) -> HTMLElement
// where `rows` is the full dataset, `params` the (validated) piece params
// merged over defaults, and `view` the shared coordination state
// { city: "both"|"SF"|"NY", yearRange: [min,max] }. Ports of the charts in
// the ECS272 workshop notebook, Observable Plot throughout.
import * as Plot from "@observablehq/plot";
import * as d3 from "d3";

const COLOR = { 0: "#164883", 1: "#459c2d" };
const colorScale = { legend: true, type: "categorical", domain: [0, 1], range: [COLOR[0], COLOR[1]], tickFormat: (d) => (d == 0 ? "NY" : "SF") };
const label = (f) => ({ price: "Price (USD)", price_per_sqft: "Price per sqft (USD)", sqft: "Size (sqft)", year_built: "Year built", elevation: "Elevation (ft)", beds: "Bedrooms", bath: "Bathrooms" }[f] ?? f);

export function applyView(rows, view) {
  let r = rows;
  if (view.city === "SF") r = r.filter((d) => d.in_sf === 1);
  if (view.city === "NY") r = r.filter((d) => d.in_sf === 0);
  if (view.yearRange) r = r.filter((d) => d.year_built >= view.yearRange[0] && d.year_built <= view.yearRange[1]);
  return r;
}

export const renderers = {
  splom(rows, { dimensions }) {
    const flatten = rows.flatMap((d) => dimensions.map((dim) => ({ dim, val: d[dim] })));
    const scales = d3.rollup(flatten, (v) => d3.scaleLinear().domain(d3.extent(v, (d) => d.val)).range([0.05, 0.95]), (d) => d.dim);
    const dots = d3.cross(dimensions, dimensions)
      .filter(([x, y]) => dimensions.indexOf(x) < dimensions.indexOf(y))
      .flatMap(([dimx, dimy]) => rows.map((d) => ({ dimx, dimy, posX: scales.get(dimx)(d[dimx]), posY: scales.get(dimy)(d[dimy]), color: d.in_sf })));
    const labels = dimensions.map((dim) => ({ label: dim, dimx: dim, dimy: dim }));
    return Plot.plot({
      facet: { data: dots, x: "dimx", y: "dimy" },
      fx: { domain: dimensions, label: null, axis: null }, fy: { domain: dimensions, label: null, axis: null },
      x: { axis: null, domain: [0, 1] }, y: { axis: null, domain: [0, 1] },
      color: colorScale,
      marks: [
        Plot.dot(dots, { x: "posX", y: "posY", fill: "color", r: 2, fillOpacity: 0.5 }),
        Plot.text(labels, { fx: "dimx", fy: "dimy", x: 0.5, y: 0.5, text: "label", textAnchor: "middle" }),
      ],
      margin: 10, aspectRatio: 1, width: Math.min(640, 110 * dimensions.length),
    });
  },

  scatter(rows, { x, y }) {
    return Plot.plot({
      color: colorScale, x: { label: label(x) }, y: { label: label(y) },
      marks: [Plot.dot(rows, { x, y, fill: "in_sf", fillOpacity: 0.5, r: 4, tip: true, channels: { beds: "beds", bath: "bath" } })],
    });
  },

  "city-ticks"(rows, { y }) {
    return Plot.plot({
      y: { label: `${label(y)} →`, labelAnchor: "center" },
      x: { label: null, domain: [0, 1], tickFormat: (d) => (d == 0 ? "NY" : "SF") },
      color: colorScale,
      marks: [
        Plot.tickY(rows, { x: "in_sf", y, strokeOpacity: 0.1, stroke: "in_sf", strokeWidth: 4 }),
        Plot.crosshairY(rows, { y, color: "red", opacity: 1 }),
      ],
      marginLeft: 50,
    });
  },

  dodge(rows, { x }) {
    return Plot.plot({
      color: colorScale, x: { label: label(x) },
      marks: [
        Plot.dotX(rows, Plot.dodgeY({ x, fill: "in_sf", anchor: "bottom" })),
        Plot.crosshairX(rows, { x, color: "red", opacity: 1 }),
      ],
      height: 320,
    });
  },

  waffle(rows, { field }) {
    return Plot.waffleY(rows, Plot.groupZ({ y: "sum" }, { fill: "in_sf", y: (d) => (d.in_sf === 0 ? 1 : -1), sort: "in_sf", fx: field, unit: 1 }))
      .plot({ color: colorScale, fx: { label: label(field) }, y: { label: "Homes (NY ↑ / SF ↓)" } });
  },

  trend(rows, { y, window }) {
    return Plot.plot({
      color: colorScale, y: { label: label(y) }, x: { tickFormat: (d) => d.toString(), label: "Year built" },
      marks: [Plot.lineY(rows, Plot.windowY(Plot.sort("year_built", { x: "year_built", y, z: "in_sf", k: window, reduce: "mean", stroke: "in_sf" })))],
    });
  },

  heatmap(rows, { city, y }) {
    const target = city === "SF" ? 1 : 0;
    const ticks = d3.range(1880, 2017, 10).concat([2016]);
    return Plot.plot({
      width: 640,
      color: { legend: true, scheme: city === "SF" ? "Greens" : "Blues", zero: true, label: `Homes (${city})` },
      x: { tickFormat: (d) => d.toString(), ticks, label: "Year built" }, y: { label: label(y) },
      marks: [Plot.cell(rows.filter((d) => d.in_sf === target), Plot.group({ fill: "sum" }, { x: "year_built", y, inset: 0.5, tip: true }))],
    });
  },
};

export function renderImage(piecesId, def) {
  const img = document.createElement("img");
  img.src = `/modules/pieces/${piecesId}/${def.file}`;
  img.alt = def.title;
  return img;
}
