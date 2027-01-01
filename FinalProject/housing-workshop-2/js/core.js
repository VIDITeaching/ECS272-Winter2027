// The shell both routes share: stage, copy panels, chart heading, progress rail, tooltip,
// optional visits and keyboard access. A scene describes itself; the shell moves between them.
import { FACTS, CITY_NAMES, cityOf, loadHomes, CITY, usd, area, bedText, bathText, num } from "./data.js";
import { Stage, houseShape } from "./stage.js";
import { Layouts } from "./layouts.js";

export const RAIL = 52;
const motion = matchMedia("(prefers-reduced-motion: reduce)");
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const el = (html) => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; };

export const cityTag = (c) => `<b class="${c}">${CITY[c]}</b>`;
export const question = (id, text) => `<button type="button" class="ask" data-visit="${id}">${text}</button>`;
export const icon = (name) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-${name}"/></svg>`;
export const describe = (d) => `${CITY[d.city]}, ${usd(d.price)}, ${bedText(d.beds)}, ${bathText(d.baths)}, ${area(d.area)}, built ${d.year}, ${usd(d.ppsf)} per square foot`;

// Colors every city name in the copy, including text that changes later. Names that already carry a
// city class, chart labels and form options are left alone.
const PLAIN = "svg,script,style,noscript,option,textarea,.live,.ny,.sf";
function tint(root) {
  if ((root.nodeType === 3 ? root.parentElement : root)?.closest?.(PLAIN) !== null) return;
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), found = [];
  for (let n = root.nodeType === 3 ? root : walk.nextNode(); n; n = walk.nextNode()) if (n.data.search(CITY_NAMES) >= 0 && !n.parentElement.closest(PLAIN)) found.push(n);
  for (const n of found) {
    const out = document.createDocumentFragment(); let from = 0;
    for (const m of n.data.matchAll(CITY_NAMES)) {
      const b = document.createElement("b"); b.className = `city ${cityOf(m[0])}`; b.textContent = m[0];
      out.append(n.data.slice(from, m.index), b); from = m.index + m[0].length;
    }
    out.append(n.data.slice(from)); n.replaceWith(out);
  }
}
function tintAll() {
  new MutationObserver((list) => { for (const m of list) { if (m.type === "characterData") { if (m.target.isConnected) tint(m.target); } else for (const n of m.addedNodes) if (n.isConnected) tint(n); } })
    .observe(document.body, { childList: true, subtree: true, characterData: true });
}

// Beats: the pause before each paragraph, control or action appears.
const BEATS = [230, 520, 800, 1080, 1330, 1550, 1750, 1900];
export const LONG = [0, 480, 980, 1640, 2050, 2300, 2500];
export function pace(root, beats = BEATS) {
  $$(":scope > *", root).forEach((n, i) => { n.classList.add("beat"); n.style.setProperty("--d", `${n.dataset.d ?? beats[Math.min(i, beats.length - 1)]}ms`); });
}

export class App {
  constructor({ route, label, count }) {
    this.label = label; this.count = count; this.timers = new Set(); this.visits = {}; this.visit = null; this.pinned = null; this.hover = null;
    document.body.dataset.route = route; this.route = route; tintAll();
    document.body.prepend(...$$(":scope > *", el(`<div>
      <div class="backdrop"></div>
      <svg class="stage" tabindex="0" role="group" aria-label="Homes in this scene. Use the arrow keys to move between homes."></svg>
      <div class="heads"></div><p class="foot"></p>
      <div class="panels"></div>
      <div class="tip" hidden></div><div class="live" aria-live="polite"></div>
      <nav class="rail" aria-label="Story progress">
        <button type="button" class="quiet back">← <span>Back</span></button>
        <span class="where"></span>
        <span class="track" role="progressbar" aria-label="Story progress" aria-valuemin="0" aria-valuemax="100"><i></i></span>
        <span class="count"></span>
        <button type="button" class="quiet next"><span>Next</span> →</button>
      </nav>
      <dialog class="note"></dialog>
      <svg width="0" height="0" style="position:absolute" aria-hidden="true">
        <symbol id="i-beds" viewBox="0 0 24 24"><path d="M3 5v14M3 15.5h18M21 19v-6a3 3 0 0 0-3-3h-7v5.5"/><circle cx="7" cy="11.2" r="1.9"/></symbol>
        <symbol id="i-baths" viewBox="0 0 24 24"><path d="M2.5 12h19M4 12v2.5A4.5 4.5 0 0 0 8.5 19h7a4.5 4.5 0 0 0 4.5-4.5V12M7 19l-1 2M17 19l1 2M6 12V5.8a2.3 2.3 0 0 1 4.5-.7M8.5 6.8l3.7-1.3"/></symbol>
      </svg>
    </div>`)));
    this.svg = $(".stage"); this.heads = $(".heads"); this.footEl = $(".foot"); this.panels = $(".panels"); this.tip = $(".tip"); this.live = $(".live"); this.note = $(".note");
  }
  async start() {
    this.homes = await loadHomes();
    this.L = new Layouts(this.homes, this.route === "buyer");
    this.stage = new Stage(this.svg, this.homes);
    this.house = houseShape(this.svg);
    this.stage.setReduced(motion.matches);
    motion.addEventListener("change", () => { this.stage.setReduced(motion.matches); this.redraw(0); });
    this.measure();
    let w = innerWidth, h = innerHeight;
    addEventListener("resize", () => {
      // Phone toolbars change the height by a few pixels while scrolling. That is not a new layout.
      if (innerWidth === w && Math.abs(innerHeight - h) < 90 && this.L.narrow) return;
      w = innerWidth; h = innerHeight; this.measure(); this.redraw(0); this.onresize?.();
    });
    this.listen();
    return this;
  }
  get reduced() { return this.stage.reduced; }
  measure() {
    const narrow = innerWidth < 951, h = innerHeight - RAIL;
    this.w = innerWidth; this.h = h;
    this.L.size(innerWidth, h, narrow);
    const L = this.L, s = document.documentElement.style;
    document.body.classList.toggle("narrow", narrow);
    this.svg.setAttribute("width", innerWidth); this.svg.setAttribute("height", h);
    s.setProperty("--split", `${narrow ? L.split : 0}px`);
    s.setProperty("--copy-x", `${narrow ? innerWidth * 0.05 : L.copy.x}px`); s.setProperty("--copy-w", `${narrow ? innerWidth * 0.9 : L.copy.w}px`);
    s.setProperty("--chart-x", `${L.head.x}px`); s.setProperty("--chart-y", `${L.head.y}px`); s.setProperty("--chart-w", `${L.head.w}px`);
  }

  // Timers belong to one scene. Leaving it cancels everything it had planned.
  after(ms, fn) {
    if (this.reduced || ms <= 0) return fn();
    const t = setTimeout(() => { this.timers.delete(t); fn(); }, ms); this.timers.add(t);
  }
  cancel() { for (const t of this.timers) clearTimeout(t); this.timers.clear(); }

  // Point the stage at a scene. The marks start from wherever they are now.
  play(scene, dir = 1) {
    this.cancel(); this.scene?.leave?.(this);
    this.scene = scene; this.pin(null); this.showTip(null);
    document.body.classList.toggle("charting", scene.kind === "chart");
    this.house.hide(); this.stage.svg.classList.toggle("quieted", !scene.inspect);
    this.stage.drift(scene.drift ?? 0, scene.repel);
    this.heading(scene.head?.(this)); this.setFoot(scene.foot);
    this.brushing = null;
    scene.draw(this, { first: true, dur: 800, dir });
    this.svg.tabIndex = scene.inspect ? 0 : -1;
  }
  redraw(dur = 300) { this.cancel(); if (!this.scene) return; this.scene.draw(this, { first: false, dur, dir: 1 }); this.syncTip(); }

  heading(h) {
    const key = h ? h.join("|") : "";
    if (this.headKey === key) return;
    this.headKey = key;
    for (const old of $$(".head", this.heads)) { if (old.classList.contains("gone")) old.remove(); else { old.classList.add("gone"); setTimeout(() => old.remove(), 260); } }
    if (h) this.heads.append(el(`<div class="head"><h2>${h[0]}</h2><p>${h[1]}</p></div>`));
  }
  setFoot(text) { this.footEl.textContent = text ?? `Example data adapted from R2D3. ${FACTS.all} homes, for teaching, not to describe either housing market.`; this.footEl.classList.toggle("on", this.scene.kind === "chart"); }

  // Swap copy in a fixed panel. The old copy lifts away while the new copy arrives beat by beat.
  swap(scene, { focus = true } = {}) {
    for (const old of $$(".panel", this.panels)) {
      if (old.classList.contains("leaving")) { old.remove(); continue; }
      old.classList.add("leaving"); old.inert = true;
      setTimeout(() => old.remove(), this.reduced ? 0 : 380);
    }
    if (!scene) return null;
    const panel = el(`<section class="panel ${scene.kind} ${scene.cls ?? ""}"><div class="inner">${scene.html(this)}</div></section>`);
    pace($(".inner", panel), scene.beats);
    this.panels.append(panel); this.panel = panel;
    // A block arrives once. Without this, moving focus out of it would replay its entrance.
    const arrived = (e) => { const n = e.type === "focusin" ? !e.target.matches("h1") && e.target.closest(".beat") : e.target; if (n) n.classList.remove("beat"); };
    panel.addEventListener("animationend", arrived); panel.addEventListener("focusin", arrived);
    scene.mount?.(this, panel);
    if (focus) { const h = $("h1", panel); if (h) { h.tabIndex = -1; if (!scene.hush) h.classList.remove("beat"); h.focus({ preventScroll: true }); } }
    return panel;
  }
  progress(i, name) {
    const p = ((i + 1) / this.count) * 100;
    $(".track i").style.width = `${p}%`; $(".track").setAttribute("aria-valuenow", Math.round(p)); $(".track").setAttribute("aria-valuetext", `${i + 1} of ${this.count}`);
    $(".count").textContent = `${String(i + 1).padStart(2, "0")} / ${this.count}`; $(".where").textContent = name ?? this.label;
  }

  // Optional visits. The route keeps its own place; closing a visit restores it.
  openVisit(id, args = {}) {
    if (id === "methods") return this.openNote();
    const make = this.visits[id]; if (!make) return;
    const from = this.visit ? this.visit.from : this.suspend();
    const scene = make(this, args);
    const before = this.visit?.from ? this.visit.opener : document.activeElement;
    this.visit = { id, from, opener: before };
    document.body.classList.add("visiting");
    if (history.state?.visit) history.replaceState({ ...history.state, visit: id }, ""); else history.pushState({ ...history.state, visit: id }, "");
    this.swap(scene); this.play(scene);
    this.onvisit?.(true);
  }
  // Called by Back to story and by the browser's own Back button.
  closeVisit(viaHistory = false) {
    if (!this.visit) return;
    if (!viaHistory && history.state?.visit) return history.back();
    const { from, opener } = this.visit; this.visit = null;
    document.body.classList.remove("visiting");
    this.restore(from, opener);
    this.onvisit?.(false);
  }
  openNote() {
    this.note.innerHTML = `<h2>How we compared the homes</h2>
      <p><strong>The sample.</strong> ${FACTS.ny} New York homes and ${FACTS.sf} San Francisco homes, one circle each. This is example data, adapted from <a href="https://github.com/jadeyee/r2d3-part-1-data">the data R2D3 published</a> with its visual introduction to machine learning under a <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0 license</a>. R2D3 collected it for learning and asks readers not to draw conclusions about either housing market.</p><p><strong>What we changed.</strong> The original file has 492 rows. We took out 69 that repeat another home: exact copies, and rows with the same city, price and size where only one other detail differed. We also replaced 32 filler elevations in New York, corrected three room counts, and raised the prices of 29 San Francisco homes by 8 percent. Then we added 69 made-up homes, 46 in New York and 23 in San Francisco, so each city has as many homes as the original file.</p>
      <p><strong>Average and median.</strong> The average adds every price and divides by the number of homes, so a few very expensive homes pull it up. The median is the price in the middle. We use the median for a typical price.</p>
      <p><strong>Boundaries.</strong> A range includes its lower limit and stops just before its upper limit. A home with exactly 1,500 sq ft falls in 1,500–1,999. Price, size and price per square foot are drawn on scales where equal distances mean equal multiples.</p>
      <p><strong>What is missing.</strong> The file has no addresses, listing dates, property types, fees, renovation records or selection criteria. These comparisons cannot speak for either city as a whole or show what causes a price.</p><button type="button" class="go">Back to story</button>`;
    $("button", this.note).onclick = () => this.note.close();
    this.note.showModal();
  }

  // Inspecting homes: hover, tap, or arrow keys on the stage.
  can(d) { const t = this.scene?.inspect; return t === true ? true : !!t?.(d, this); }
  showTip(d, pinned = false) {
    this.hover = d;
    if (!d) { this.tip.hidden = true; return; }
    // Some scenes print the selected home, or every home, in the copy instead of the tooltip.
    const told = this.scene.details; if (told === "all" || (told && d === this.pinned)) { this.tip.hidden = true; if (pinned) this.live.textContent = describe(d); return; }
    const extra = this.scene.tipExtra?.(d, this) ?? "";
    this.tip.innerHTML = `<b class="${d.city}">${CITY[d.city]}</b><strong>${usd(d.price)}</strong><span>Built ${d.year}</span><span>${bedText(d.beds)}, ${bathText(d.baths)}</span><span>${area(d.area)}, ${usd(d.ppsf)} per sq ft</span>${extra}`;
    this.tip.hidden = false; this.tip.classList.toggle("pinned", pinned && !!extra);
    this.syncTip();
    if (pinned) this.live.textContent = describe(d);
  }
  syncTip() {
    if (!this.hover || this.tip.hidden) return;
    const p = this.stage.at(this.hover.id), b = this.tip.getBoundingClientRect();
    // Try each corner. Take the first that stays on screen and leaves the selected home in view.
    const gap = p.r + 10, right = p.x + gap, left = p.x - b.width - gap, up = p.y - b.height - gap, down = p.y + gap, s = this.pinned && this.pinned !== this.hover ? this.stage.at(this.pinned.id) : null;
    const spots = [[right, up], [left, up], [right, down], [left, down]], on = spots.filter(([x, y]) => x >= 6 && x + b.width <= this.w - 6 && y >= 6 && y + b.height <= this.h - 6);
    const [x, y] = on.find(([x, y]) => !s || s.x < x - s.r - 8 || s.x > x + b.width + s.r + 8 || s.y < y - s.r - 8 || s.y > y + b.height + s.r + 8) ?? on[0] ?? [right, up];
    this.tip.style.transform = `translate(${Math.max(6, Math.min(x, this.w - b.width - 6))}px,${Math.max(6, Math.min(y, this.h - b.height - 6))}px)`;
  }
  // The home under a point. A scene that draws a home more than once answers for itself.
  find(x, y, reach) { return this.scene.hit ? this.scene.hit(this, x, y, reach) : this.stage.nearest(x, y, reach, (h) => this.can(h)); }
  // The highlight ring is a guide that follows one home. The city fill stays under it.
  ring(d) {
    const m = d && this.stage.marks[d.id];
    if (this.ringed && this.ringed !== m) { this.ringed.el.classList.remove("ringed"); }
    this.ringed = m || null;
    if (m) { m.el.classList.add("ringed"); this.stage.dots.appendChild(m.el); }
  }
  pin(d) { this.pinned = d; this.ring(d); }

  listen() {
    const blocked = (t) => t.closest?.("button,input,a,label,select,.card,.rail,dialog,summary,.tip,table");
    const inFrame = (x, y) => { const F = this.L.F; return x > F.x - 12 && x < F.x + F.w + 12 && y > F.y - 12 && y < F.y + F.h + 12; };
    addEventListener("pointermove", (e) => {
      this.stage.pointer = e.pointerType === "touch" ? null : { x: e.clientX, y: e.clientY };
      if (this.stage.repel) this.stage.wake();
      if (this.brushing) return this.brushMove(e);
      if (e.pointerType === "touch" || !this.scene?.inspect) return;
      if (blocked(e.target) || this.tip.classList.contains("pinned") && !this.tip.hidden && this.pinned) return;
      const d = this.find(e.clientX, e.clientY, 16);
      const active = this.scene.kind !== "chart" || inFrame(e.clientX, e.clientY);
      document.body.style.cursor = active && d ? "pointer" : active && this.scene.brush ? "crosshair" : "";
      if ((active ? d : null) === this.hover) return this.syncTip();
      this.showTip(active ? d : this.pinned); this.ring(active && d ? d : this.pinned); this.scene.hover?.(active ? d : null, this);
    });
    document.addEventListener("pointerleave", () => { this.stage.pointer = null; });
    addEventListener("pointerdown", (e) => {
      const s = this.scene;
      if (!s?.brush || e.pointerType === "touch" || e.button || blocked(e.target) || !inFrame(e.clientX, e.clientY)) return;
      e.preventDefault(); this.brushing = { x: e.clientX, y: e.clientY, moved: false }; s.brush.start?.(this, e.clientX, e.clientY);
    });
    addEventListener("pointerup", () => { if (!this.brushing) return; const b = this.brushing; this.brushing = null; this.brushed = b.moved; if (b.moved) this.scene.brush.end?.(this); });
    addEventListener("click", (e) => {
      const v = e.target.closest?.("[data-visit]");
      if (v) return this.openVisit(v.dataset.visit, { home: v.dataset.home ? this.homes[+v.dataset.home] : this.pinned });
      if (e.target.closest?.("[data-return]")) return this.closeVisit();
      if (this.brushed) { this.brushed = false; return; }
      if (!this.scene?.inspect || blocked(e.target)) return;
      if (this.scene.kind === "chart" && !inFrame(e.clientX, e.clientY)) return;
      const d = this.find(e.clientX, e.clientY, this.scene.details && e.pointerType !== "touch" ? 14 : 24);
      this.pin(d); this.showTip(d, true); this.scene.pick?.(d, this);
    });
    addEventListener("keydown", (e) => {
      if (this.note.open) return;
      if (e.key === "Escape") {
        if (this.pinned || this.hover) { this.pin(null); this.showTip(null); if (this.scene.details) this.scene.pick?.(null, this); return; }
        if (this.visit) return this.closeVisit();
      }
      if (document.activeElement === this.svg && this.scene?.inspect && /^(Arrow|Enter$)/.test(e.key)) {
        e.preventDefault(); return this.walk(e.key);
      }
      if (e.target.closest?.("input,select,textarea,dialog") || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "ArrowRight") this.go?.(1); else if (e.key === "ArrowLeft") this.go?.(-1);
    });
    this.svg.addEventListener("blur", () => { if (!this.pinned) this.showTip(null); });
  }
  walk(key) {
    const list = this.stage.marks.filter((m) => m.to.o >= 0.35 && this.can(m.d));
    if (!list.length) return;
    if (key === "Enter") { if (this.pinned) this.scene.pick?.(this.pinned, this); return; }
    const flat = key === "ArrowLeft" || key === "ArrowRight", way = key === "ArrowRight" || key === "ArrowDown" ? 1 : -1;
    const v = (m) => (flat ? m.to.x : m.to.y) + m.d.id * 1e-5;
    list.sort((a, b) => v(a) - v(b));
    const i = this.pinned ? list.findIndex((m) => m.d === this.pinned) : way > 0 ? -1 : 0;
    const d = list[(i + way + list.length) % list.length].d;
    this.pin(d); this.showTip(d, true); if (this.scene.details) this.scene.pick?.(d, this);
  }
  brushMove(e) {
    const b = this.brushing;
    if (!b.moved && Math.hypot(e.clientX - b.x, e.clientY - b.y) < 5) return;
    if (!b.moved) { b.moved = true; this.showTip(null); }
    this.scene.brush.move(this, b.x, b.y, e.clientX, e.clientY);
  }
}

// Counts travel to their new value so the reader can see the change.
export function count(node, to, dur = 320) {
  if (!node) return;
  const from = +(node.dataset.v ?? to); node.dataset.v = to; cancelAnimationFrame(node._raf);
  if (from === to || motion.matches) { node.textContent = num(to); return; }
  const t0 = performance.now();
  const tick = (now) => { const t = Math.min(1, Math.max(0, now - t0) / dur); node.textContent = num(Math.round(from + (to - from) * t)); if (t < 1) node._raf = requestAnimationFrame(tick); };
  tick(t0);
}

// Budget steps: finer where most homes are. The slider moves by step; the text box takes any amount.
export const BUDGETS = (() => { const v = []; for (let x = 200000; x < 1e6; x += 25000) v.push(x); for (let x = 1e6; x < 3e6; x += 50000) v.push(x); for (let x = 3e6; x < 1e7; x += 250000) v.push(x); for (let x = 1e7; x <= 28e6; x += 1e6) v.push(x); return v; })();
export const AREAS = [0, ...[...Array(21)].map((_, i) => 500 + i * 100), 2750, 3000, 3500, 4000, 5000, 6000, 7000];
const near = (list, v) => list.reduce((b, x, i) => (Math.abs(x - v) < Math.abs(list[b] - v) ? i : b), 0);

export const slider = (name, label, list, value, show) => `<label class="slide" data-slide="${name}"><span>${label} <output>${show(value)}</output></span><input type="range" min="0" max="${list.length - 1}" step="1" value="${near(list, value)}" aria-valuetext="${show(value)}"></label>`;
export function onSlide(root, name, list, show, fn) {
  const box = $(`[data-slide="${name}"]`, root); if (!box) return () => {};
  const input = $("input", box), out = $("output", box);
  const set = (v) => { out.textContent = show(v); input.setAttribute("aria-valuetext", show(v)); input.style.setProperty("--p", `${(input.value / input.max) * 100}%`); };
  input.addEventListener("input", () => { const v = list[+input.value]; set(v); fn(v); });
  input.style.setProperty("--p", `${(input.value / input.max) * 100}%`); // The label keeps the exact value, even between steps.
  return (v) => { input.value = near(list, v); set(v); };
}
export const budgetBox = (value) => `<div class="budget"><label>Budget <span class="money"><i>$</i><input type="text" inputmode="numeric" data-budget value="${num(value)}" aria-label="Budget in dollars" autocomplete="off"></span></label><input type="range" data-budget-range min="0" max="${BUDGETS.length - 1}" value="${near(BUDGETS, value)}" aria-label="Budget"></div>`;
export function onBudget(root, fn) {
  const text = $("[data-budget]", root), range = $("[data-budget-range]", root); if (!text) return;
  const paint = (v) => { range.style.setProperty("--p", `${(range.value / range.max) * 100}%`); range.setAttribute("aria-valuetext", usd(v)); };
  const read = () => Math.round(+text.value.replace(/[^\d.]/g, ""));
  let kept = read();
  range.addEventListener("input", () => { const v = kept = BUDGETS[+range.value]; text.value = num(v); paint(v); fn(v); });
  text.addEventListener("input", () => { const v = read(); if (v >= 50000 && v <= 99e6) { kept = v; range.value = near(BUDGETS, v); paint(v); fn(v); } });
  text.addEventListener("blur", () => { text.value = num(kept); });
  text.addEventListener("keydown", (e) => { if (e.key === "Enter") text.blur(); });
  paint(kept);
}
export const stepper = (name, label, value, max) => `<div class="stepper" data-step="${name}" role="group" aria-label="${label}"><span>${icon(name)}${label}</span><button type="button" data-by="-1" aria-label="Fewer ${label.toLowerCase()}">−</button><output aria-live="polite">${value ? value + "+" : "Any"}</output><button type="button" data-by="1" data-max="${max}" aria-label="More ${label.toLowerCase()}">+</button></div>`;
export function onStep(root, name, get, fn) {
  const box = $(`[data-step="${name}"]`, root); if (!box) return () => {};
  const [less, more] = $$("button", box), out = $("output", box), max = +more.dataset.max;
  const paint = () => { const v = get(); out.textContent = v ? `${v}+` : "Any"; less.disabled = v <= 0; more.disabled = v >= max; };
  for (const b of [less, more]) b.onclick = () => { fn(Math.max(0, Math.min(max, get() + +b.dataset.by))); paint(); };
  paint(); return paint;
}
