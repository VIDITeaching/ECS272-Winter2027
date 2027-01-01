// Where each home sits in each arrangement. Every function is deterministic, so returning to a
// scene returns each home to the same place.
import { CITIES, SIZE_BANDS, ELEV_BANDS, ERAS, bandOf, usdM, num } from "./data.js";

const rand = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hash = (id, k = 1) => (((id + 1) * 0.7548776662 * k) % 1);

export const log = (d0, d1, r0, r1) => { const f = (v) => r0 + ((Math.log(v) - Math.log(d0)) / (Math.log(d1) - Math.log(d0))) * (r1 - r0); f.invert = (p) => Math.exp(Math.log(d0) + ((p - r0) / (r1 - r0)) * (Math.log(d1) - Math.log(d0))); return f; };
export const linear = (d0, d1, r0, r1) => (v) => r0 + ((v - d0) / (d1 - d0)) * (r1 - r0);

const PRICE = [170000, 33000000], PRICE_TICKS = [250000, 500000, 1e6, 2e6, 4e6, 8e6, 16e6, 32e6];
const AREA = [280, 8600], AREA_TICKS = [500, 1000, 2000, 4000, 8000];
const PPSF = [240, 4900], PPSF_TICKS = [250, 500, 1000, 2000, 4000];
const SCALES = { price: [PRICE, PRICE_TICKS, usdM, "Price"], area: [AREA, AREA_TICKS, num, "Floor area in square feet"], ppsf: [PPSF, PPSF_TICKS, (v) => "$" + num(v), "Price per square foot"] };

export class Layouts {
  constructor(homes) { this.homes = homes; this.memo = new Map(); }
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

  // Open fields. mix: every home anywhere. split: New York and San Francisco keep to their sides.
  field(kind = "mix") {
    return this.once("field" + kind, () => {
      const { w, h, narrow } = this, next = rand(kind === "mix" ? 272 : 727), pts = [];
      const cw = kind === "mix" ? (narrow ? w * 0.96 : Math.min(760, w * 0.62)) : narrow ? w : Math.min(900, w * 0.66);
      const ch = kind === "mix" ? (narrow ? Math.min(400, h * 0.58) : 400) : narrow ? Math.min(430, h * 0.6) : Math.min(520, h * 0.66);
      const tag = (x, y) => kind === "split" && (narrow ? (y < 40 || y > h - 30) && Math.abs(x - w / 2) < 80 : y < 46 && Math.min(Math.abs(x - w * 0.14), Math.abs(x - w * 0.86)) < 78);
      const clear = (x, y) => tag(x, y) || Math.pow(Math.abs(x - w / 2) / (cw / 2), 4) + Math.pow(Math.abs(y - h / 2) / (ch / 2), 4) < 1;
      const pool = { all: [], ny: [], sf: [] };
      const out = [];
      for (const d of this.homes) {
        const near = kind === "mix" ? pool.all : pool[d.city];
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
      for (const d of this.homes) {
        const i = n[d.city]++, a = i * 2.399963, q = s * Math.sqrt(i + 0.5);
        const flat = wide && narrow ? [1.5, 0.6] : [1, 1];
        pts[d.id] = { x: c[d.city][0] + Math.cos(a) * q * flat[0], y: c[d.city][1] + Math.sin(a) * q * flat[1] };
      }
      return { pts, r: Math.min(narrow ? 3.2 : 5, s * 0.78), c, R };
    });
  }
  // Two strips on one shared axis. Homes stack upward from each city's baseline.
  strips(field) {
    return this.once("strips" + field, () => {
      const { F, narrow } = this, [dom] = SCALES[field], x = log(dom[0], dom[1], F.x, F.x + F.w), half = F.h / 2;
      const base = { ny: F.y + half - (narrow ? 4 : 10), sf: F.y + F.h }, room = half - (narrow ? 34 : 62);
      let r = this.r, pts;
      for (; ; r *= 0.94) {
        pts = []; let top = 0;
        for (const c of CITIES) {
          const placed = [];
          for (const d of this.homes.filter((e) => e.city === c).sort((a, b) => a[field] - b[field] || a.id - b.id)) {
            const px = x(d[field]), g = r * 2.08, near = placed.filter((p) => Math.abs(p.x - px) < g);
            const tries = [0]; for (const p of near) tries.push(p.up + Math.sqrt(Math.max(0, g * g - (p.x - px) ** 2)));
            const up = tries.sort((a, b) => a - b).find((t) => near.every((p) => (p.x - px) ** 2 + (p.up - t) ** 2 >= g * g - 0.01));
            placed.push({ x: px, up }); if (up > top) top = up;
            pts[d.id] = { x: px, y: base[c] - r - 1 - up };
          }
        }
        if (top <= room || r < 1.3) break;
      }
      return { pts, r, x, base, top: { ny: F.y, sf: F.y + half + (narrow ? 8 : 12) } };
    });
  }
  scatter() {
    return this.once("scatter", () => {
      const { F } = this, x = log(...AREA, F.x, F.x + F.w), y = log(...PRICE, F.y + F.h, F.y), pts = [];
      for (const d of this.homes) pts[d.id] = { x: x(d.area), y: y(d.price) };
      return { pts, r: this.r, x, y };
    });
  }
  // Unit groups: one column per bedroom count, one row per city.
  bedrooms() {
    return this.once("beds", () => {
      const { F, narrow } = this, col = F.w / 6, half = F.h / 2, cells = {}, pts = [];
      const group = (d) => Math.min(5, Math.floor(d.beds));
      for (const d of [...this.homes].sort((a, b) => a.price - b.price || a.id - b.id)) (cells[d.city + group(d)] ??= []).push(d);
      const most = Math.max(...Object.values(cells).map((c) => c.length)), room = half - (narrow ? 46 : 74);
      let g = this.r * (narrow ? 2.25 : 2.9), across;
      for (; ; g *= 0.96) { across = Math.floor((col * 0.84) / g); if (Math.ceil(most / across) * g <= room) break; }
      const base = { ny: F.y + half - (narrow ? 8 : 16), sf: F.y + F.h };
      const tops = {};
      for (const [key, list] of Object.entries(cells)) {
        const c = key.slice(0, 2), b = +key.slice(2), cx = F.x + col * (b + 0.5);
        list.forEach((d, i) => { pts[d.id] = { x: cx + ((i % across) - (across - 1) / 2) * g, y: base[c] - g / 2 - 1 - Math.floor(i / across) * g }; });
        tops[key] = base[c] - Math.ceil(list.length / across) * g;
      }
      return { pts, r: g / 2.25, cells, base, col, tops, group, top: { ny: F.y, sf: F.y + half + 6 } };
    });
  }
  // Horizontal rows for grouped medians. Each home keeps its own value; the row is its group.
  rows(kind, share = 1) {
    return this.once("rows" + kind + share, () => {
      const { F, narrow } = this;
      const [bands, key, field, dom] = { size: [SIZE_BANDS, "area", "price", PRICE], era: [ERAS, "year", "ppsf", PPSF], elev: [ELEV_BANDS, "elev", "ppsf", [240, 2500]] }[kind];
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
  // Height is recorded elevation. Sideways spread only keeps homes from overlapping.
  elevation() {
    return this.once("elev", () => {
      const { F } = this, y = linear(0, 245, F.y + F.h, F.y), mid = { ny: F.x + F.w * 0.32, sf: F.x + F.w * 0.82 }, reach = { ny: F.w * 0.31, sf: F.w * 0.17 }, pts = [];
      let r = this.r;
      for (; ; r *= 0.95) {
        let over = false;
        for (const c of CITIES) {
          const placed = [];
          for (const d of this.homes.filter((e) => e.city === c).sort((a, b) => a.elev - b.elev || a.id - b.id)) {
            const py = y(d.elev) - r, g = r * 1.7, near = placed.filter((p) => Math.abs(p.y - py) < g), tries = [0];
            for (const p of near) { const s = Math.sqrt(Math.max(0, g * g - (p.y - py) ** 2)); tries.push(p.x + s, p.x - s); }
            const dx = tries.sort((a, b) => Math.abs(a) - Math.abs(b)).find((t) => near.every((p) => (p.x - t) ** 2 + (p.y - py) ** 2 >= g * g - 0.01));
            placed.push({ x: dx, y: py }); if (Math.abs(dx) > reach[c]) over = true;
            pts[d.id] = { x: mid[c] + dx, y: py };
          }
        }
        if (!over || r < 1.2) break;
      }
      return { pts, r, y, mid };
    });
  }

  // Axes. The same tick keeps its key on either axis, so a price axis can turn from
  // horizontal to vertical and carry its gridlines with it.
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
