// One persistent stage. It owns one circle per home for the life of the page, plus keyed guides (axes,
// lines, labels, bands). Every change is a tween from whatever is on screen right now, so any
// move can be interrupted or reversed.
import { CITY_NAMES, cityOf } from "./data.js";
const NS = "http://www.w3.org/2000/svg";
const make = (tag, parent) => parent.appendChild(document.createElementNS(NS, tag));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const KEYS = { line: ["x1", "y1", "x2", "y2"], text: ["x", "y"], rect: ["x", "y", "width", "height"], circle: ["cx", "cy", "r"], use: ["x", "y", "width", "height"], path: [] };

// City names take their city color wherever they appear in a label.
function write(el, text) {
  el.textContent = ""; let from = 0;
  for (const m of text.matchAll(CITY_NAMES)) {
    if (m.index > from) make("tspan", el).textContent = text.slice(from, m.index);
    const t = make("tspan", el); t.setAttribute("class", cityOf(m[0])); t.textContent = m[0]; from = m.index + m[0].length;
  }
  if (!from) el.textContent = text; else if (from < text.length) make("tspan", el).textContent = text.slice(from);
}
function aim(item, to, dur, delay, now) {
  let same = true;
  for (const k in to) if (Math.abs((item.to[k] ?? NaN) - to[k]) > 0.01 || item.to[k] === undefined) { same = false; break; }
  if (same && dur > 0) return;
  item.from = { ...item.cur };
  item.to = { ...item.to, ...to };
  item.t0 = now + delay; item.dur = dur; item.live = true;
  if (!(dur > 0)) { Object.assign(item.cur, item.to); item.live = false; item.dirty = true; }
}
function step(item, now) {
  if (!item.live) return false;
  if (now < item.t0) return true;
  const t = item.dur > 0 ? Math.min(1, (now - item.t0) / item.dur) : 1, k = ease(t);
  for (const p in item.to) item.cur[p] = item.from[p] + (item.to[p] - item.from[p]) * k;
  item.dirty = true;
  if (t >= 1) item.live = false;
  return item.live;
}

export class Stage {
  constructor(svg, homes) {
    this.svg = svg;
    this.back = make("g", svg); this.dots = make("g", svg); this.front = make("g", svg);
    this.back.setAttribute("aria-hidden", "true"); this.dots.setAttribute("aria-hidden", "true"); this.front.setAttribute("aria-hidden", "true");
    this.nodes = new Map();
    this.amp = 0; this.ampTo = 0; this.repel = false; this.pointer = null; this.reduced = false;
    this.marks = homes.map((d) => {
      const el = make("circle", this.dots);
      el.setAttribute("class", `home ${d.city}`); el.dataset.id = d.id;
      const h = (d.id * 0.61803398875) % 1;
      const cur = { x: innerWidth / 2, y: innerHeight / 2, r: 0.01, o: 0, ring: 0, hollow: 0 };
      return { d, el, cur, from: { ...cur }, to: {}, live: false, dirty: true, phase: h * 6.283, pace: 0.7 + ((d.id * 7) % 10) / 14, px: 0, py: 0, still: false };
    });
    this.frame = this.frame.bind(this);
  }
  wake() { if (!this.raf) this.raf = requestAnimationFrame(this.frame); }

  // place(d, i) returns { x, y, r, o, ring, delay, hold, outside }. outside dashes the ring. hollow empties the circle to a dashed outline in its city color. Missing values keep their last target.
  arrange(place, { dur = 800, stagger = 0 } = {}) {
    const now = performance.now(), still = this.reduced, top = [];
    for (const m of this.marks) {
      const { delay = 0, hold = false, outside = false, ...to } = place(m.d, m.d.id);
      to.ring ??= 0; to.hollow ??= 0; m.el.classList.toggle("hollow", to.hollow > 0); m.still = hold; m.el.classList.toggle("outside", outside);
      aim(m, to, still ? 0 : dur, still ? 0 : delay + stagger * ((m.d.id * 0.618) % 1), now);
      if (to.ring > 0) top.push(m);
    }
    for (const m of top) this.dots.appendChild(m.el);
    if (still) this.render(now);
    this.wake();
  }

  // Guides are matched by key. A key that survives a scene change travels to its new place.
  // enter: wait before new guides appear. from: where a new guide starts.
  guides(list, { dur = 750, enter = 0, fade = 380 } = {}) {
    const now = performance.now(), still = this.reduced, seen = new Set();
    for (const g of list) {
      seen.add(g.key);
      let n = this.nodes.get(g.key);
      const to = { o: g.o ?? 1 };
      for (const k of KEYS[g.type]) to[k] = g[k];
      const fresh = !n;
      if (fresh) {
        const el = make(g.type, g.front ? this.front : this.back);
        const cur = { ...to, ...g.from, o: 0 };
        n = { type: g.type, el, cur, from: { ...cur }, to: {}, live: false, dirty: true };
        this.nodes.set(g.key, n);
      }
      const back = n.gone; n.gone = false;
      n.el.setAttribute("class", g.cls ?? "");
      if (g.top) this.front.appendChild(n.el);
      if (g.type === "path") n.el.setAttribute("d", g.d);
      if (g.type === "use") n.el.setAttribute("href", g.href);
      if (g.type === "text") {
        if (n.el.textContent !== String(g.text)) write(n.el, String(g.text));
        n.el.setAttribute("text-anchor", g.anchor ?? "start");
        n.rot = g.rot ?? 0;
      }
      const wait = fresh || back ? enter + (g.delay ?? 0) : 0;
      aim(n, to, still ? 0 : fresh && !g.from ? fade : dur, still ? 0 : wait, now);
    }
    for (const [key, n] of this.nodes) {
      if (seen.has(key) || n.gone) continue;
      n.gone = true;
      if (still) { n.el.remove(); this.nodes.delete(key); } else aim(n, { o: 0 }, 240, 0, now);
    }
    if (still) this.render(now);
    this.wake();
  }

  drift(amount, repel = false) {
    this.ampTo = this.reduced ? 0 : amount; this.repel = repel && !this.reduced;
    if (this.reduced) { this.amp = 0; for (const m of this.marks) m.px = m.py = 0; }
    for (const m of this.marks) m.dirty = true;
    this.wake();
  }
  setReduced(on) {
    this.reduced = on;
    if (!on) return;
    for (const it of [...this.marks, ...this.nodes.values()]) if (it.live) { Object.assign(it.cur, it.to); it.live = false; it.dirty = true; }
    this.drift(0); this.render(performance.now());
  }

  frame(now) {
    this.raf = 0;
    let busy = false;
    for (const m of this.marks) if (step(m, now)) busy = true;
    for (const n of this.nodes.values()) if (step(n, now)) busy = true;
    if (Math.abs(this.ampTo - this.amp) > 0.003) { this.amp += (this.ampTo - this.amp) * 0.06; busy = true; } else this.amp = this.ampTo;
    this.render(now);
    if (busy || this.amp > 0 || this.pushing) this.wake();
  }
  render(now) {
    const moving = this.amp > 0, p = this.pointer;
    this.pushing = false;
    for (const m of this.marks) {
      let tx = 0, ty = 0;
      if (this.repel && p) {
        const dx = m.cur.x - p.x, dy = m.cur.y - p.y, q = Math.hypot(dx, dy) || 1;
        if (q < 110) { const f = (1 - q / 110) * 34; tx = (dx / q) * f; ty = (dy / q) * f; }
      }
      if (m.px || m.py || tx || ty) {
        m.px += (tx - m.px) * 0.12; m.py += (ty - m.py) * 0.12;
        if (Math.abs(m.px) + Math.abs(m.py) < 0.05 && !tx && !ty) m.px = m.py = 0;
        else this.pushing = true;
        m.dirty = true;
      }
      if (!moving && !m.dirty) continue;
      const a = m.still ? 0 : this.amp, t = now * 0.00042 * m.pace;
      m.sx = m.cur.x + m.px + a * 9 * Math.sin(t + m.phase);
      m.sy = m.cur.y + m.py + a * 9 * Math.cos(t * 0.83 + m.phase * 1.7);
      const el = m.el, c = m.cur;
      el.setAttribute("cx", m.sx.toFixed(2)); el.setAttribute("cy", m.sy.toFixed(2));
      if (m.dirty) {
        el.setAttribute("r", Math.max(0, c.r).toFixed(2));
        // Fill and stroke opacity avoid a compositing group for each circle.
        const ring = c.ring > 0.02, hollow = !ring && c.hollow > 0.02, dash = c.r * 0.7;
        el.style.fillOpacity = (c.o * (1 - c.hollow)).toFixed(3); el.style.strokeOpacity = (ring ? c.ring * Math.min(1, c.o * 3) : hollow ? c.o * c.hollow : c.o).toFixed(3);
        el.style.stroke = ring ? "var(--highlight)" : hollow ? `var(--${m.d.city})` : "";
        el.style.strokeDasharray = hollow ? `${(dash * 0.95).toFixed(2)} ${(dash * 0.62).toFixed(2)}` : "";
        el.style.strokeWidth = ring ? 1 + Math.min(1.7, c.r * 0.3) * c.ring : hollow ? 1.4 : "";
      }
      m.dirty = false;
    }
    for (const [key, n] of this.nodes) {
      if (!n.dirty) continue;
      n.dirty = false;
      if (n.gone && !n.live) { n.el.remove(); this.nodes.delete(key); continue; }
      for (const k of KEYS[n.type]) n.el.setAttribute(k, (k === "width" || k === "height" ? Math.max(0, n.cur[k]) : n.cur[k]).toFixed(2));
      if (n.type === "text") n.rot ? n.el.setAttribute("transform", `rotate(${n.rot} ${n.cur.x.toFixed(1)} ${n.cur.y.toFixed(1)})`) : n.el.removeAttribute("transform");
      n.el.style.opacity = n.cur.o.toFixed(3);
    }
  }

  at(id) { const m = this.marks[id]; return { x: m.sx ?? m.cur.x, y: m.sy ?? m.cur.y, r: m.cur.r }; }
  // The visible home nearest a point. Bright homes win over faded neighbours.
  nearest(x, y, reach, ok = () => true) {
    let best = null, score = reach;
    for (const m of this.marks) {
      if (m.to.o < 0.04 || !ok(m.d)) continue;
      const q = Math.hypot(m.sx - x, m.sy - y) + (m.to.o < 0.35 ? 5 : 0);
      if (q < score) { score = q; best = m.d; }
    }
    return best;
  }
}

// A dot that becomes a house: both outlines are sampled along the same rays, then blended.
export function houseShape(svg) {
  const g = make("g", svg), body = make("path", g), door = make("rect", g);
  g.setAttribute("class", "house"); g.style.display = "none"; g.setAttribute("aria-hidden", "true");
  const outline = [[0, -1.15], [1.18, -0.12], [0.86, -0.12], [0.86, 0.95], [-0.86, 0.95], [-0.86, -0.12], [-1.18, -0.12]];
  const ray = (a) => {
    const cx = Math.cos(a), cy = Math.sin(a); let far = 0;
    outline.forEach(([x1, y1], i) => {
      const [x2, y2] = outline[(i + 1) % outline.length], ex = x2 - x1, ey = y2 - y1, det = cx * ey - cy * ex;
      if (Math.abs(det) < 1e-9) return;
      const t = (x1 * ey - y1 * ex) / det, u = (x1 * cy - y1 * cx) / det;
      if (t > 0 && u >= -1e-6 && u <= 1 + 1e-6) far = Math.max(far, t);
    });
    return far;
  };
  const angles = [...Array(180)].map((_, i) => (i / 180) * Math.PI * 2);
  for (const [x, y] of outline) angles.push((Math.atan2(y, x) + Math.PI * 2) % (Math.PI * 2));
  angles.sort((a, b) => a - b);
  const reach = angles.map(ray);
  let raf = 0;
  const draw = (x, y, r0, r1, k) => {
    const s = r0 + (r1 - r0) * k;
    body.setAttribute("d", "M" + angles.map((a, i) => { const q = s * (1 + (reach[i] - 1) * k); return `${(x + Math.cos(a) * q).toFixed(2)},${(y + Math.sin(a) * q).toFixed(2)}`; }).join("L") + "Z");
    door.setAttribute("x", x - s * 0.22); door.setAttribute("y", y + s * 0.28); door.setAttribute("width", s * 0.44); door.setAttribute("height", s * 0.67);
    door.style.opacity = Math.max(0, (k - 0.6) / 0.4);
  };
  return {
    show(city, x, y, r0, r1, dur, outside = false) {
      cancelAnimationFrame(raf); g.style.display = ""; g.classList.toggle("outside", outside); g.style.opacity = 1; body.setAttribute("class", city);
      const t0 = performance.now();
      const tick = (now) => { const t = dur ? Math.min(1, Math.max(0, now - t0) / dur) : 1; draw(x, y, r0, r1, ease(t)); if (t < 1) raf = requestAnimationFrame(tick); };
      tick(t0);
    },
    hide() { cancelAnimationFrame(raf); g.style.display = "none"; },
  };
}
