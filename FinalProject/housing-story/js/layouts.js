// Where each home sits in each arrangement. Every function is deterministic, so returning to a
// scene returns each home to the same place.
import { FACTS, CITIES, SIZE_BANDS, ELEV_BANDS, ERAS, DECADES, bandOf, median, usdM, num } from "./data.js";

const rand = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hash = (id, k = 1) => (((id + 1) * 0.7548776662 * k) % 1);

export const log = (d0, d1, r0, r1) => { const f = (v) => r0 + ((Math.log(v) - Math.log(d0)) / (Math.log(d1) - Math.log(d0))) * (r1 - r0); f.invert = (p) => Math.exp(Math.log(d0) + ((p - r0) / (r1 - r0)) * (Math.log(d1) - Math.log(d0))); return f; };
export const linear = (d0, d1, r0, r1) => (v) => r0 + ((v - d0) / (d1 - d0)) * (r1 - r0);

const PRICE = [170000, 33000000], PRICE_TICKS = [250000, 500000, 1e6, 2e6, 4e6, 8e6, 16e6, 32e6];
const AREA = [280, 8600], AREA_TICKS = [500, 1000, 2000, 4000, 8000];
const PPSF = [240, 4900], PPSF_TICKS = [250, 500, 1000, 2000, 4000];
const SCALES = { price: [PRICE, PRICE_TICKS, usdM, "Price"], area: [AREA, AREA_TICKS, num, "Floor area in square feet"], ppsf: [PPSF, PPSF_TICKS, (v) => "$" + num(v), "Price per square foot"], year: [[1876, 2020], [1880, 1900, 1920, 1940, 1960, 1980, 2000, 2020], String, "Year built"] };
export const YEARS = [1880, 2016];

export class Layouts {
  // buyer: that route keeps price on the vertical axis in every chart, and San Francisco comes first.
  constructor(homes, buyer = false) { this.homes = homes; this.buyer = buyer; this.memo = new Map(); }
  size(w, h, narrow) {
    if (this.w === w && this.h === h) return;
    this.memo.clear(); this.w = w; this.h = h; this.narrow = narrow;
    const pad = narrow ? w * 0.05 : w * 0.04;
    if (narrow) {
      this.split = Math.round(h * (h < 640 ? 0.56 : 0.52));
      this.head = { x: pad, y: 12, w: w - pad * 2 };
      this.F = { x: pad + 30, y: 100, w: w - pad * 2 - 36, h: this.split - 100 - 42 };
      this.foot = null;
    } else {
      const inner = Math.min(w - pad * 2, 1480), left = (w - inner) / 2, gap = Math.min(70, Math.max(30, w * 0.04));
      const copy = Math.max(300, (inner - gap) * 0.348);
      this.copy = { x: left, w: copy };
      const cx = left + copy + gap, cw = inner - copy - gap;
      this.head = { x: cx, y: 30, w: cw };
      this.F = { x: cx + 58, y: 124, w: cw - 66, h: h - 124 - 92 };
      this.foot = { x: cx, y: h - 34, w: cw };
    }
    this.r = narrow ? 2.9 : Math.min(4.6, Math.max(3.4, this.F.w / 170));
  }
  once(key, fn) { if (!this.memo.has(key)) this.memo.set(key, fn()); return this.memo.get(key); }

  // Open fields. end: like mix, with a taller clearing for the closing text. mix: every home anywhere. split: New York and San Francisco keep to their sides.
  field(kind = "mix") {
    return this.once("field" + kind, () => {
      const { w, h, narrow } = this, next = rand(kind === "split" ? 727 : 272), pts = [];
      const cw = kind !== "split" ? (narrow ? w * 0.96 : Math.min(760, w * 0.62)) : narrow ? w : Math.min(900, w * 0.66);
      const ch = kind === "end" ? Math.min(h * 0.86, 600) : kind === "mix" ? (narrow ? Math.min(400, h * 0.58) : 400) : narrow ? Math.min(430, h * 0.6) : Math.min(520, h * 0.66);
      const tag = (x, y) => kind === "split" && (narrow ? (y < 40 || y > h - 30) && Math.abs(x - w / 2) < 80 : y < 46 && Math.min(Math.abs(x - w * 0.14), Math.abs(x - w * 0.86)) < 78);
      const clear = (x, y) => tag(x, y) || Math.pow(Math.abs(x - w / 2) / (cw / 2), 4) + Math.pow(Math.abs(y - h / 2) / (ch / 2), 4) < 1;
      const pool = { all: [], ny: [], sf: [] };
      const out = [];
      for (const d of this.homes) {
        const near = kind !== "split" ? pool.all : pool[d.city];
        let best = null, far = -1;
        for (let k = 0; k < 14; k++) {
          let x, y, guard = 0;
          do {
            x = 14 + next() * (w - 28); y = 14 + next() * (h - 28);
            if (kind === "split") { if (narrow) y = d.city === "ny" ? 30 + y * 0.44 : h * 0.54 + (y - 14) * 0.42; else x = d.city === "ny" ? 14 + (x - 14) * 0.47 : w * 0.53 + (x - 14) * 0.465; }
          } while (clear(x, y) && ++guard < 80);
          let q = Infinity;
          for (const p of near) { const e = (p.x - x) ** 2 + (p.y - y) ** 2; if (e < q) q = e; }
          if (q > far) { far = q; best = { x, y }; }
        }
        near.push(best); out[d.id] = best;
      }
      return { pts: out, r: narrow ? 3.2 : 5 };
    });
  }
  // Two round clusters whose areas follow the counts. wide: pushed to the edges behind a question.
  clusters(wide = false) {
    return this.once("clusters" + wide, () => {
      const { F, w, h, narrow } = this, n = { ny: 0, sf: 0 }, pts = [];
      const R = wide ? (narrow ? w * 0.3 : Math.min(w * 0.125, h * 0.38)) : Math.min(F.w * 0.225, F.h * 0.4), s = R / Math.sqrt(this.homes.filter((d) => d.city === "sf").length);
      const c = wide ? (narrow ? { ny: [w * 0.5, h * 0.13], sf: [w * 0.5, h * 0.89] } : { ny: [w * 0.13, h * 0.5], sf: [w * 0.87, h * 0.5] })
        : { ny: [F.x + F.w * 0.23, F.y + F.h * 0.5], sf: [F.x + F.w * 0.74, F.y + F.h * 0.5] };
      if (this.buyer) { if (!wide) { c.ny[0] = F.x + F.w * 0.25; c.sf[0] = F.x + F.w * 0.76; } [c.ny, c.sf] = [c.sf, c.ny]; }
      for (const d of this.homes) {
        const i = n[d.city]++, a = i * 2.399963, q = s * Math.sqrt(i + 0.5);
        const flat = wide && narrow ? [1.5, 0.6] : [1, 1];
        pts[d.id] = { x: c[d.city][0] + Math.cos(a) * q * flat[0], y: c[d.city][1] + Math.sin(a) * q * flat[1] };
      }
      return { pts, r: Math.min(narrow ? 3.2 : 5, s * 0.78), c, R };
    });
  }
  // Two strips on one shared axis. Homes stack in straight columns, so a column holds similar values
  // and each home sits within half a circle of its exact place.
  strips(field) {
    if (this.buyer && field === "price") return this.towers();
    return this.once("strips" + field, () => {
      const { F, narrow } = this, [dom] = SCALES[field], x = (field === "year" ? linear : log)(dom[0], dom[1], F.x, F.x + F.w), half = F.h / 2;
      const base = { ny: F.y + half - (narrow ? 4 : 10), sf: F.y + F.h }, room = half - (narrow ? 34 : 62);
      let r = this.r, pts;
      for (; ; r *= 0.94) {
        pts = []; let top = 0;
        for (const c of CITIES) {
          const stack = new Map();
          for (const d of this.homes.filter((e) => e.city === c).sort((a, b) => a[field] - b[field] || a.id - b.id)) {
            const g = r * 2.08, k = Math.round((x(d[field]) - F.x) / g), n = stack.get(k) ?? 0; stack.set(k, n + 1);
            if (n * g > top) top = n * g;
            pts[d.id] = { x: F.x + k * g, y: base[c] - r - 1 - n * g };
          }
        }
        if (top <= room || r < 1.3) break;
      }
      return { pts, r, x, base, top: { ny: F.y, sf: F.y + half + (narrow ? 8 : 12) } };
    });
  }
  // The two cities side by side on one upright price axis. Homes with similar prices share a straight
  // row that starts at the city's base line.
  towers() {
    return this.once("towers", () => {
      const { F, narrow } = this, y = log(...PRICE, F.y + F.h, F.y), gap = narrow ? 12 : 30, wide = (F.w - gap) / 2, base = { sf: F.x, ny: F.x + wide + gap }, room = wide - (narrow ? 4 : 12);
      let r = this.r, pts;
      for (; ; r *= 0.94) {
        pts = []; let most = 0; const g = r * 2.08;
        for (const c of CITIES) {
          const row = new Map();
          for (const d of this.homes.filter((e) => e.city === c).sort((a, b) => a.price - b.price || a.id - b.id)) {
            const k = Math.round((F.y + F.h - y(d.price)) / g), n = row.get(k) ?? 0; row.set(k, n + 1); most = Math.max(most, (n + 1) * g);
            pts[d.id] = { x: base[c] + r + 2 + n * g, y: F.y + F.h - k * g };
          }
        }
        if (most <= room || r < 1.3) break;
      }
      return { pts, r, y, base, wide };
    });
  }
  scatter() {
    return this.once("scatter", () => {
      const { F } = this, x = log(...AREA, F.x, F.x + F.w), y = log(...PRICE, F.y + F.h, F.y), pts = [];
      for (const d of this.homes) pts[d.id] = { x: x(d.area), y: y(d.price) };
      return { pts, r: this.r, x, y };
    });
  }
  // Price runs up, and one other measure runs across.
  versus(field) {
    if (field === "rooms") return this.suites();
    return this.once("versus" + field, () => {
      const { F } = this, [dom] = SCALES[field], x = (field === "year" ? linear : log)(...dom, F.x, F.x + F.w), y = log(...PRICE, F.y + F.h, F.y), pts = [];
      for (const d of this.homes) pts[d.id] = { x: x(d[field]), y: y(d.price) };
      return { pts, r: this.r, x, y };
    });
  }
  // Price runs up. Bedrooms form groups, and each group has one lane per number of bathrooms. Only
  // combinations that exist get a lane. Homes spread within a lane until they stop overlapping.
  suites() {
    return this.once("suites", () => {
      const { F, r } = this, y = log(...PRICE, F.y + F.h, F.y), bed = (d) => Math.min(5, Math.floor(d.beds)), bath = (d) => Math.max(1, Math.min(4, Math.floor(d.baths)));
      const lanes = [...new Map(this.homes.map((d) => [bed(d) * 10 + bath(d), { beds: bed(d), baths: bath(d) }])).entries()].sort((a, b) => a[0] - b[0]).map(([key, l]) => ({ key, ...l }));
      const gap = 0.45, count = new Set(lanes.map((l) => l.beds)).size, w = F.w / (lanes.length + gap * count), pts = [], placed = new Map(), groups = [];
      let at = F.x;
      lanes.forEach((l, i) => {
        if (l.beds !== lanes[i - 1]?.beds) { groups.push({ beds: l.beds, x0: at, lanes: [] }); at += (gap / 2) * w; }
        l.x0 = at; l.x1 = at += w; const g = groups.at(-1); g.lanes.push(l); if (l.beds !== lanes[i + 1]?.beds) g.x1 = at += (gap / 2) * w;
      });
      const lane = new Map(lanes.map((l) => [l.key, l])), far = r * 2.5, half = Math.max(0, w / 2 - r * 1.3);
      for (const d of [...this.homes].sort((a, b) => a.price - b.price || a.id - b.id)) {
        const l = lane.get(bed(d) * 10 + bath(d)), col = placed.get(l) ?? []; placed.set(l, col);
        const py = y(d.price), near = col.filter((p) => py > p.y - far && p.y - py < far), step = r * 0.8; let o = null;
        for (let k = 0; k * step <= half && o === null; k++) for (const s of k ? [1, -1] : [1]) if (near.every((p) => Math.hypot(p.o - s * k * step, p.y - py) >= far)) { o = s * k * step; break; }
        o ??= (hash(d.id) - 0.5) * 2 * half; col.push({ o, y: py }); pts[d.id] = { x: (l.x0 + l.x1) / 2 + o, y: py };
      }
      return { pts, r, y, groups };
    });
  }
  // Six stacked rows, one per measure. Names sit to the left of each scale, exact values to the right.
  facets(n = 6) {
    const { F, narrow } = this, row = F.h / n, x0 = narrow ? F.x + 46 : F.x + 78, x1 = F.x + F.w - (narrow ? 66 : 168);
    return { row, x0, x1, name: narrow ? F.x - 26 : F.x - 58, value: x1 + (narrow ? 12 : 26), base: (i) => F.y - (narrow ? 14 : 24) + row * i + row * (narrow ? 0.62 : 0.68) };
  }
  // Bedrooms run across and bathrooms run up. Each box holds the two cities side by side, in the route's order.
  // lo: stack homes from that 500 sq ft range first, so they stay together.
  rooms(lo = null) {
    return this.once("rooms" + lo, () => {
      const first = this.buyer ? "sf" : "ny", outside = (d) => (lo !== null && (d.area < lo || d.area >= lo + 500) ? 1 : 0);
      const { F, narrow } = this, col = F.w / 6, row = F.h / 5, cells = {}, pts = [], tops = {}, mids = {};
      const bed = (d) => Math.min(5, Math.floor(d.beds)), bath = (d) => Math.max(1, Math.min(5, Math.floor(d.baths)));
      for (const d of [...this.homes].sort((a, b) => outside(a) - outside(b) || a.price - b.price || a.id - b.id)) (cells[d.city + bed(d) + bath(d)] ??= []).push(d);
      const most = Math.max(...Object.values(cells).map((c) => c.length)), half = col * 0.45, room = row - (narrow ? 15 : 24);
      let g = this.r * 2.25, across;
      for (; ; g *= 0.97) { across = Math.floor(half / g); if (Math.ceil(most / across) * g <= room) break; }
      const edge = (n) => F.y + F.h - row * (n - 1);
      for (const [key, list] of Object.entries(cells)) {
        const cx = F.x + col * (+key[2] + (key.startsWith(first) ? 0.26 : 0.74)), base = edge(+key[3]), n = Math.min(across, list.length);
        list.forEach((d, i) => { pts[d.id] = { x: cx + ((i % across) - (n - 1) / 2) * g, y: base - g / 2 - 2 - Math.floor(i / across) * g }; });
        tops[key] = base - 2 - Math.ceil(list.length / across) * g; mids[key] = cx;
      }
      return { pts, r: g / 2.25, cells, col, row, edge, tops, mids };
    });
  }
  // Decades run across and price runs up, in equal dollar steps. All homes of one city and decade meet at
  // their median price. The area of a circle follows how many homes it holds.
  decades() {
    return this.once("decades", () => {
      const { F, narrow } = this, y = linear(0, 5e6, F.y + F.h, F.y), w = F.w / DECADES.length, pts = [], dots = { ny: [], sf: [] };
      for (const c of CITIES) DECADES.forEach((b, i) => {
        const g = this.homes.filter((d) => d.city === c && bandOf(DECADES, d.year) === i); if (!g.length) return;
        const m = median(g.map((d) => d.price)), p = { x: F.x + w * (i + 0.5), y: y(m), r: Math.sqrt(g.length) * (narrow ? 0.95 : 1.75) };
        for (const d of g) pts[d.id] = p; dots[c].push({ ...p, i, m, n: g.length });
      });
      return { pts, dots, y, w };
    });
  }
  // Horizontal rows for grouped medians. Each home keeps its own value; the row is its group.
  rows(kind, share = 1, own) {
    return this.once("rows" + kind + share + (own ? own.map((b) => b[2]).join() : ""), () => {
      const { F, narrow } = this;
      const [usual, key, field, dom] = { size: [SIZE_BANDS, "area", "price", PRICE], era: [ERAS, "year", "ppsf", PPSF], elev: [ELEV_BANDS, "elev", "ppsf", [240, 2500]] }[kind], bands = own ?? usual;
      const gut = narrow ? (kind === "elev" ? 34 : 70) : 104, x0 = narrow ? F.x - 26 : F.x - 52, full = F.x + F.w - (x0 + gut);
      const x = log(dom[0], dom[1], x0 + gut, x0 + gut + full * share), rowH = F.h / bands.length, pts = [];
      // The highest elevation band sits at the top, so moving up the chart means moving uphill.
      const slot = (i) => (kind === "elev" ? bands.length - 1 - i : i);
      const lane = (i, c) => F.y + rowH * (slot(i) + (kind === "elev" ? 0.52 : c === "ny" ? 0.29 : 0.72));
      for (const d of this.homes) {
        const i = bandOf(bands, d[key]);
        pts[d.id] = { x: x(Math.min(d[field], dom[1])), y: lane(i, d.city) + (hash(d.id) - 0.5) * rowH * (kind === "elev" ? 0.5 : 0.26), row: i };
      }
      return { pts, r: narrow ? 2 : 3.2, x, x0, gut, rowH, bands, lane, slot, field, key };
    });
  }
  // The homebuyer's version of rows: price per square foot runs up, and each group is a column.
  cols(kind, share = 1) {
    return this.once("cols" + kind + share, () => {
      const { F, narrow } = this, [bands, key, dom] = { era: [ERAS, "year", PPSF], elev: [ELEV_BANDS, "elev", [240, 2500]] }[kind];
      const y = log(...dom, F.y + F.h, F.y), w = (F.w * share) / bands.length, pts = [];
      const lane = (i, c) => F.x + w * (i + (kind === "elev" ? 0.5 : c === "sf" ? 0.28 : 0.72));
      for (const d of this.homes) {
        const i = bandOf(bands, d[key]);
        pts[d.id] = { x: lane(i, d.city) + (hash(d.id) - 0.5) * w * (kind === "elev" ? 0.56 : 0.3), y: y(Math.min(d.ppsf, dom[1])), row: i };
      }
      return { pts, r: narrow ? 2 : 3.2, y, w, bands, lane, right: F.x + F.w * share };
    });
  }
  // Height is recorded elevation, in straight rows. Sideways spread only keeps homes from overlapping.
  elevation() {
    return this.once("elev", () => {
      const { F } = this, y = linear(0, 245, F.y + F.h, F.y), mid = { ny: F.x + F.w * 0.32, sf: F.x + F.w * 0.82 }, reach = { ny: F.w * 0.31, sf: F.w * 0.17 }, pts = [];
      let r = this.r;
      for (; ; r *= 0.95) {
        // Rows are measured from the highest New York home, so it sits exactly on its reference line.
        const g = r * 2.08, zero = y(FACTS.nyTop) - r, low = Math.floor((F.y + F.h - r - zero) / g); let over = false;
        for (const c of CITIES) {
          const rows = new Map();
          for (const d of this.homes.filter((e) => e.city === c).sort((a, b) => a.elev - b.elev || a.id - b.id)) {
            const n = Math.min(low, Math.round((y(d.elev) - r - zero) / g)), i = rows.get(n) ?? 0; rows.set(n, i + 1);
            const dx = Math.ceil(i / 2) * (i % 2 ? 1 : -1) * g; if (Math.abs(dx) > reach[c]) over = true;
            pts[d.id] = { x: mid[c] + dx, y: zero + n * g };
          }
        }
        if (!over || r < 1.2) break;
      }
      return { pts, r, y, mid };
    });
  }

  // Axes. The same tick keeps its key in every chart, so its gridline carries over.
  axis(field, side, { x, y, x0, title } = {}) {
    const { F, narrow } = this, [, ticks, fmt, name] = SCALES[field], out = [], left = x0 ?? F.x;
    const skip = narrow && field === "price" && side === "x" ? (v) => [500000, 2e6, 8e6, 32e6].includes(v) : () => true;
    for (const v of ticks) {
      const key = `${field}:${v}`;
      if (side === "x") {
        const p = x(v); if (p < left - 1 || p > F.x + F.w + 1) continue;
        out.push({ key, type: "line", x1: p, x2: p, y1: F.y, y2: F.y + F.h, cls: "grid" });
        if (skip(v)) out.push({ key: key + ":t", type: "text", x: p, y: F.y + F.h + (narrow ? 15 : 23), text: fmt(v), cls: "tick", anchor: "middle" });
      } else {
        const p = y(v); if (p < F.y - 1) continue;
        out.push({ key, type: "line", x1: F.x, x2: F.x + F.w, y1: p, y2: p, cls: "grid" });
        out.push({ key: key + ":t", type: "text", x: F.x - (narrow ? 5 : 11), y: p + 4, text: fmt(v), cls: "tick", anchor: "end" });
      }
    }
    if (side === "x") out.push({ key: field + ":name", type: "text", x: (left + F.x + F.w) / 2, y: F.y + F.h + (narrow ? 31 : 50), text: title ?? name, cls: "axis", anchor: "middle" });
    else if (!narrow) out.push({ key: field + ":namey", type: "text", x: F.x - 58, y: F.y + F.h / 2, rot: -90, text: title ?? name, cls: "axis", anchor: "middle" });
    return out;
  }
}
