// Homebuyer, H9 to H12: construction years, open exploration, the optional comparison and the ending.
import { $, $$, question, cityTag, count } from "./core.js";
import { FACTS, CITY, CITIES, usd, num, area, homes_, span, sum, matches } from "./data.js";
import { YEARS } from "./layouts.js";
import { at, budgetLineY } from "./parts.js";
import { houseShape } from "./stage.js";

const words = (n, one, many = one + "s") => `${num(n)} ${n === 1 ? one : many}`;
const million = (v) => (v >= 1e6 && v % 1e4 === 0 ? `$${v / 1e6} million` : usd(v));
const listed = (a) => (a.length < 3 ? a.join(" and ") : `${a.slice(0, -1).join(", ")}, and ${a.at(-1)}`);

export function lateScenes({ S, set, needs, crit, ok, fits, tally, go, why, cityRows, same, move }) {
  const home = (a, id) => a.homes[id];
  const isSaved = (id) => S.saved.includes(id);
  const describe = (d) => `${CITY[d.city]} home at ${usd(d.price)}`;

  // A saved home keeps one letter for as long as it stays saved, on every chart.
  const letter = (i) => (i >= 26 ? letter(Math.floor(i / 26) - 1) : "") + String.fromCharCode(65 + (i % 26));
  const tag = (id) => {
    if (!S.tags[id]) { const used = new Set(S.saved.map((k) => S.tags[k])); let i = 0; while (used.has(letter(i))) i++; set({ tags: { ...S.tags, [id]: letter(i) } }); }
    return S.tags[id];
  };
  const toggle = (id) => {
    if (!isSaved(id)) { set({ saved: [...S.saved, id] }); tag(id); return; }
    const { [id]: gone, ...tags } = S.tags; set({ saved: S.saved.filter((k) => k !== id), tags });
  };
  const bookmark = `<svg viewBox="0 0 13 17" aria-hidden="true"><path d="M1.5 1.5h10v14l-5-4-5 4z"/></svg>`;
  const saver = (d, on) => `<button type="button" class="save" data-save="${d.id}" aria-pressed="${on}" aria-label="${on ? "Remove" : "Save"} the ${describe(d)}">${bookmark}${on ? "Saved" : "Save this home"}</button>`;
  const badge = (d) => `<span class="tagged ${d.city}${ok(d) ? "" : " outside"}">${tag(d.id)}</span>`;
  // One home in running text. It names every field, so nothing needs a table.
  const story = (d) => `<p class="sort">${isSaved(d.id) ? badge(d) : ""}${cityTag(d.city)}</p><p class="price">${usd(d.price)}</p><p>${d.beds ? words(d.beds, "bedroom") : "A studio"} and ${words(d.baths, "bathroom")} in ${area(d.area)}, built in ${d.year}. That is ${usd(d.ppsf)} per square foot.</p>`;

  // ---------- H9
  const years = () => S.years ?? YEARS;
  const setYears = (a, b) => { const lo = Math.max(YEARS[0], Math.min(a, b)), hi = Math.min(YEARS[1], Math.max(a, b)); set({ years: lo <= YEARS[0] && hi >= YEARS[1] ? null : [lo, hi] }); };
  const yearAt = (a, px) => { const s = a.L.versus("year"); return Math.round(1880 + ((px - s.x(1880)) / (s.x(2016) - s.x(1880))) * 136); };
  function syncYears(p) {
    const [lo, hi] = years(), box = $(".span", p), a = $("[data-lo]", p), b = $("[data-hi]", p), pct = (v) => `${((v - YEARS[0]) / (YEARS[1] - YEARS[0])) * 100}%`;
    a.value = lo; b.value = hi; a.style.zIndex = lo > 1948 ? 2 : 1; b.style.zIndex = lo > 1948 ? 1 : 2;
    box.style.setProperty("--a", pct(lo)); box.style.setProperty("--b", pct(hi));
    const out = $("[data-span]", p); out.textContent = S.years ? span(S.years) : "Any year"; out.classList.toggle("set", !!S.years);
    $(".pref", p).setAttribute("aria-pressed", !S.years);
  }
  function yearGuides(a, s) {
    if (!S.years) return [];
    const { F, narrow } = a.L, x1 = s.x(S.years[0] - 0.5), x2 = s.x(S.years[1] + 0.5), mid = Math.max(F.x + 34, Math.min(F.x + F.w - 40, (x1 + x2) / 2)), y1 = F.y, y2 = F.y + F.h;
    return [
      { key: "yr:band", type: "rect", x: x1, y: y1, width: x2 - x1, height: F.h, cls: "win" },
      { key: "yr:lo", type: "line", front: true, x1, x2: x1, y1, y2, cls: "limit" }, { key: "yr:hi", type: "line", front: true, x1: x2, x2, y1, y2, cls: "limit" },
      { key: "yr:t", type: "text", front: true, x: mid, y: F.y - (narrow ? 4 : 10), anchor: "middle", text: span(S.years), cls: "lab red" },
    ];
  }
  let edge = null;
  const h9 = { id: "h9", kind: "chart", title: "Old Charm or Modern Living?", inspect: true, tipExtra: why,
    head: (a) => ["Price and year built", a.L.narrow ? "Bright homes fit all your choices so far." : "Drag across the chart to pick a range of years. Bright homes fit all your choices so far."],
    html: () => `<h1>Old Charm or Modern Living?</h1><p>Do you picture yourself in an older building or a newer one? Or does it not matter?</p><p data-found></p><div class="years"><div><span>Year built</span><output data-span></output></div><div class="span" role="group" aria-label="Range of construction years"><input type="range" data-lo min="${YEARS[0]}" max="${YEARS[1]}" aria-label="Earliest year"><input type="range" data-hi min="${YEARS[0]}" max="${YEARS[1]}" aria-label="Latest year"></div><button type="button" class="pref">No preference</button></div>${cityRows("")}<p class="caption">A year does not tell you whether a home was renovated, or what shape it is in today.</p>${go("Meet your options", "h10")}${question("o2", "Does building age change the picture?")}`,
    mount(a, p) {
      const lo = $("[data-lo]", p), hi = $("[data-hi]", p), put = (x, y) => { setYears(x, y); syncYears(p); a.redraw(300); };
      lo.oninput = () => put(Math.min(+lo.value, years()[1]), years()[1]);
      hi.oninput = () => put(years()[0], Math.max(+hi.value, years()[0]));
      $(".pref", p).onclick = () => put(...YEARS);
      syncYears(p);
    },
    // Drag to draw a new range. Drag from an edge to move only that edge.
    brush: {
      start(a, x) { const s = a.L.versus("year"), [lo, hi] = years(); edge = null; if (S.years) { const l = Math.abs(x - s.x(lo - 0.5)), h = Math.abs(x - s.x(hi + 0.5)); if (Math.min(l, h) < 9) edge = l < h ? hi : lo; } },
      move(a, x0, y0, x1) { setYears(edge ?? yearAt(a, x0), yearAt(a, x1)); syncYears(a.panel); a.redraw(160); },
      end() { edge = null; },
    },
    draw(a, { first, dur }) {
      const s = a.L.versus("year"), p = a.panel, plain = (d) => matches(d, needs()), t = tally(ok), all = tally(plain), pool = a.homes.filter(plain).map((d) => d.year);
      $("[data-found]", p).textContent = pool.length > 1 ? `The ${homes_(pool.length)} that meet your other needs were built between ${Math.min(...pool)} and ${Math.max(...pool)}.` : pool.length ? `The one home that meets your other needs was built in ${pool[0]}.` : `No home meets your other needs yet. The full sample was built between ${YEARS[0]} and ${YEARS[1]}.`;
      for (const c of CITIES) { count($(`[data-${c}]`, p), t[c].n); $(`[data-${c}-of]`, p).textContent = S.years ? `of ${homes_(all[c].n)}` : t[c].n === 1 ? "home" : "homes"; }
      a.stage.arrange(at(s.pts, s.r, (d) => ({ o: ok(d) ? 0.92 : plain(d) ? 0.28 : 0.07 })), { dur: first ? 900 : dur, stagger: first ? 160 : 0 });
      a.stage.guides([...a.L.axis("price", "y", { y: s.y }), ...a.L.axis("year", "x", { x: s.x }), ...budgetLineY(a, s.y, S.budget), ...yearGuides(a, s)], { dur: first ? 900 : Math.min(dur, 200), enter: first ? 650 : 0, fade: 260 });
    } };

  // ---------- H10
  const AXES = { year: ["Year built", "year built"], area: ["Floor area", "floor area"], rooms: ["Beds and baths", "rooms"], ppsf: ["Price per sq ft", "price per square foot"] };
  let zone = null, only = false; // zone: the homes inside a dragged box. only: the saved-homes spotlight.
  const seen = (d) => ok(d) || isSaved(d.id);
  function xLimits(a, s) {
    const { F, narrow } = a.L, y = F.y - (narrow ? 4 : 10), bar = (x, text) => [{ key: "min", type: "line", front: true, x1: x, x2: x, y1: F.y, y2: F.y + F.h, cls: "limit" }, { key: "min:t", type: "text", front: true, x: x + (x > F.x + F.w * 0.7 ? -7 : 7), y, anchor: x > F.x + F.w * 0.7 ? "end" : "start", text, cls: "lab red" }];
    if (S.axis === "year") return yearGuides(a, s);
    if (S.axis === "area" && S.area) return bar(s.x(Math.max(280, S.area)), `At least ${num(S.area)} sq ft`);
    return [];
  }
  // Bathrooms are numbered under each lane and bedrooms under each group. Shading marks the lanes
  // with enough of both, up to the reader's budget.
  function roomGuides(a, s) {
    const { F, narrow } = a.L, low = F.y + F.h, y1 = low + (narrow ? 14 : 20), y2 = low + (narrow ? 31 : 44), size = narrow ? 14 : 18, g = [], good = (l) => l.beds >= Math.min(5, S.beds) && l.baths >= Math.min(4, S.baths);
    let start = null;
    s.groups.forEach((q, i) => {
      if (i) g.push({ key: "suite:" + i, type: "line", x1: q.x0, x2: q.x0, y1: F.y, y2: y2 + 4, cls: "grid" });
      g.push({ key: `suite:${i}:t`, type: "text", x: (q.x0 + q.x1) / 2, y: y2, anchor: "middle", text: q.beds ? (q.beds === 5 ? "5+" : `${q.beds}`) : narrow ? "0" : "Studio", cls: "axis" });
      for (const l of q.lanes) g.push({ key: `lane:${l.key}`, type: "text", x: (l.x0 + l.x1) / 2, y: y1, anchor: "middle", text: l.baths === 4 ? "4+" : `${l.baths}`, cls: "tick" });
      const fit = q.lanes.filter(good); if (!fit.length || !(S.beds || S.baths)) return;
      const top = Math.max(F.y, Math.min(low, s.y(S.budget))); start ??= fit[0].x0;
      g.push({ key: "fit:" + i, type: "rect", x: fit[0].x0, y: top, width: fit.at(-1).x1 - fit[0].x0, height: low - top, cls: "fit" });
    });
    g.push({ key: "suite:bath", type: "use", href: "#i-baths", x: F.x - (F.w > 600 ? 64 : 26), y: y1 - size + 4, width: size, height: size, cls: "ico" }, { key: "suite:bed", type: "use", href: "#i-beds", x: F.x - (F.w > 600 ? 64 : 26), y: y2 - size + 4, width: size, height: size, cls: "ico" });
    if (F.w > 600) g.push({ key: "suite:bath:t", type: "text", x: F.x - 8, y: y1, anchor: "end", text: "Baths", cls: "tick" }, { key: "suite:bed:t", type: "text", x: F.x - 8, y: y2, anchor: "end", text: "Beds", cls: "axis" });
    if (start != null) { const end = start > F.x + F.w * 0.6; g.push({ key: "min:t", type: "text", front: true, x: end ? F.x + F.w : start, y: F.y - (narrow ? 4 : 10), anchor: end ? "end" : "start", text: listed([S.beds && `${S.beds}+ ${narrow ? "beds" : "bedrooms"}`, S.baths && `${S.baths}+ ${narrow ? "baths" : "bathrooms"}`].filter(Boolean)), cls: "lab red" }); }
    return g;
  }
  const h10 = { id: "h10", kind: "chart", cls: "explore", title: "Meet Your Options", details: "pinned", inspect: seen,
    head: (a) => [S.axis === "rooms" ? "Price, bedrooms and bathrooms" : `Price and ${AXES[S.axis][1]}`, S.axis === "rooms" ? `Grouped by bedrooms, then bathrooms.${S.beds || S.baths ? " Shading marks the rooms you need." : ""}` : a.L.narrow ? "Tap a bright circle to see that home." : "Click a circle to keep its details. Drag across the chart to pick out a group."],
    html: () => `<h1>Meet Your Options</h1><p data-say aria-live="polite"></p><div class="switch axes" role="group" aria-label="What to compare with price"><span>Compare price with</span>${Object.entries(AXES).map(([k, [n]]) => `<button type="button" data-axis="${k}">${n}</button>`).join("")}</div><div class="profile" data-profile></div><div class="kept" data-only-row><label class="check"><input type="checkbox" data-only> <span></span></label><button type="button" class="alt" data-wipe>Clear</button></div><div class="acts">${go("See what home looks like", "h12")}<button type="button" class="alt" data-go="h11" data-compare></button></div>${question("n9v", "Do homes higher up cost less per square foot?")}`,
    mount(a, p) {
      only = only && S.saved.length > 0; $("[data-only]", p).checked = only;
      $$("[data-axis]", p).forEach((b) => (b.onclick = () => { if (S.axis === b.dataset.axis) return; set({ axis: b.dataset.axis }); a.heading(this.head(a)); a.redraw(850); }));
      $("[data-only]", p).onchange = (e) => { only = e.target.checked; a.redraw(300); };
      p.addEventListener("click", (e) => {
        const b = e.target.closest("[data-save]"); if (b) { toggle(+b.dataset.save); if (!S.saved.length) { only = false; $("[data-only]", p).checked = false; } a.redraw(300); $("[data-save]", p)?.focus({ preventScroll: true }); }
        if (e.target.closest("[data-wipe]")) { set({ saved: [], tags: {} }); only = false; $("[data-only]", p).checked = false; a.redraw(300); $("[data-axis]", p).focus({ preventScroll: true }); }
        if (e.target.closest("[data-clear]")) { zone = null; a.redraw(300); $("[data-axis]", p).focus({ preventScroll: true }); }
      });
    },
    pick(d, a) { set({ active: d ? d.id : null }); if (zone && d && !zone.ids.has(d.id)) zone = null; a.redraw(300); },
    brush: {
      move(a, x0, y0, x1, y1) {
        const { F } = a.L, cx = (v) => Math.max(0, Math.min(1, (v - F.x) / F.w)), cy = (v) => Math.max(0, Math.min(1, (v - F.y) / F.h)), l = cx(Math.min(x0, x1)), r = cx(Math.max(x0, x1)), t = cy(Math.min(y0, y1)), b = cy(Math.max(y0, y1)), { pts } = a.L.versus(S.axis);
        const inside = (q) => { const u = (q.x - F.x) / F.w, v = (q.y - F.y) / F.h; return u >= l && u <= r && v >= t && v <= b; };
        zone = { axis: S.axis, box: [l, t, r - l, b - t], ids: new Set(a.homes.filter((d) => ok(d) && inside(pts[d.id])).map((d) => d.id)) }; a.redraw(0.01);
      },
    },
    draw(a, { first, dur }) {
      const p = a.panel, s = a.L.versus(S.axis), { F, narrow } = a.L, n = tally(ok).n, k = S.saved.length;
      if (S.active != null && !(home(a, S.active) && seen(home(a, S.active)))) set({ active: null });
      const d = S.active == null ? null : home(a, S.active); if (a.pinned !== d) a.pin(d);
      // Copy
      const t = zone && sum(a.homes, (e) => zone.ids.has(e.id)), z = t?.n;
      $("[data-say]", p).innerHTML = !n ? `No home fits every choice yet. You can go on from here, or <button type="button" class="alt" data-go="h8">loosen a choice</button>.`
        : zone ? `${z ? `You picked out ${homes_(z)}: ${listed(CITIES.filter((c) => t[c].n).map((c) => `${t[c].n} in ${CITY[c]}`))}.` : "No homes in that part of the chart."} <button type="button" class="alt" data-clear>Show all ${n}</button>`
        : `${n === 1 ? "One home fits" : `${n} homes fit`} your choices. Which ones catch your eye?`;
      $$("[data-axis]", p).forEach((b) => b.setAttribute("aria-pressed", b.dataset.axis === S.axis));
      $("[data-profile]", p).innerHTML = d ? `${story(d)}<div class="acts">${saver(d, isSaved(d.id))}${ok(d) ? "" : `<button type="button" class="ask" data-visit="o4" data-home="${d.id}">Which choice does it miss?</button>`}</div>` : `<p class="caption">${n || k ? `${narrow ? "Tap" : "Point at a circle for a quick look, or click"} one to read about it here. You can save any home you want to come back to.` : "There is no home to look at with these choices."}</p>`;
      const row = $("[data-only-row]", p); row.hidden = !k; $("[data-wipe]", p).setAttribute("aria-label", k === 1 ? "Clear my saved home" : `Clear my ${k} saved homes`); if (!first) row.classList.remove("beat"); $("span", row).textContent = k === 1 ? "Highlight my saved home" : `Highlight my ${k} saved homes`;
      const cmp = $("[data-compare]", p); cmp.hidden = !k; cmp.textContent = k === 1 ? "See how it compares" : `Compare my ${k} homes`;
      // Chart
      const big = s.r * (narrow ? 1.35 : 1.3), g = [...a.L.axis("price", "y", { y: s.y }), ...(S.axis === "rooms" ? roomGuides(a, s) : a.L.axis(S.axis, "x", { x: s.x })), ...budgetLineY(a, s.y, S.budget), ...xLimits(a, s)];
      if (zone && zone.axis === S.axis) { const [x, y, w, h] = zone.box; g.push({ key: "brush", type: "rect", front: true, x: F.x + x * F.w, y: F.y + y * F.h, width: w * F.w, height: h * F.h, cls: "brush" }); }
      for (const id of S.saved) { const q = s.pts[id]; g.push({ key: "tag:" + id, type: "text", front: true, x: q.x + big + (narrow ? 7 : 10) + (id === S.active ? big * 0.5 + 3 : 0), y: q.y - big - (id === S.active ? big * 0.5 : 0), anchor: "middle", text: tag(id), cls: "tagout", o: zone && !zone.ids.has(id) ? 0.3 : 1 }); }
      if (d) {
        const q = s.pts[d.id];
        g.push({ key: "drop:x", type: "line", x1: q.x, x2: q.x, y1: q.y, y2: F.y + F.h, cls: "drop" }, { key: "drop:y", type: "line", x1: F.x, x2: q.x, y1: q.y, y2: q.y, cls: "drop" });
        g.push({ key: "halo", type: "circle", front: true, cx: q.x, cy: q.y, r: big * 1.5 + 5, cls: "halo", from: { r: big } });
      }
      const move = first ? 850 : dur;
      a.stage.guides(g, { dur: move, enter: first ? 500 : dur > 600 ? 350 : 0, fade: 200 });
      a.stage.arrange(at(s.pts, big, (e) => {
        const kept = isSaved(e.id), out = !ok(e), dim = (zone && !zone.ids.has(e.id)) || (only && !kept);
        if (!kept && out) return { o: 0.05, r: s.r * 0.8 };
        return { o: dim ? 0.16 : out ? 0.45 : 0.92, r: e === d ? big * 1.5 : kept ? big * 1.25 : big, ring: kept && !(dim && !only) ? 1 : 0, outside: kept && out };
      }), { dur: move });
    } };

  // ---------- H11
  const MEASURES = [
    ["price", "Price", "Price", usd, 100000, (v) => (v >= 1e6 ? `$${+(v / 1e6).toFixed(2)}M` : v ? `$${+(v / 1e3).toFixed(1)}K` : "$0"), "More than"],
    ["area", "Floor area", "Area", (v) => area(v), 200, num, "Larger than"],
    ["beds", "Bedrooms", "Beds", (v) => (v ? num(v) : "Studio"), 2, num, "More than"],
    ["baths", "Bathrooms", "Baths", num, 2, num, "More than"],
    ["year", "Year built", "Built", String, 20, String, "Newer than"],
    ["ppsf", "Price per sq ft", "Per sq ft", usd, 100, (v) => "$" + num(v), "More than"],
  ];
  // A linear scale with round ends that covers every home on the row.
  function scaleOf(f, least, homes, x0, x1) {
    let lo = Math.min(...homes.map((d) => d[f])), hi = Math.max(...homes.map((d) => d[f]));
    if (hi - lo < least) { const m = (hi + lo) / 2; lo = m - least / 2; hi = m + least / 2; }
    const raw = (hi - lo) / 4, p = 10 ** Math.floor(Math.log10(raw)), whole = /beds|baths|year/.test(f), step = Math.max(whole ? 1 : 0, ([1, 2, 2.5, 5, 10].find((m) => m * p >= raw && !(whole && m === 2.5)) ?? 10) * p);
    const from = Math.max(0, Math.floor(lo / step) * step), to = Math.ceil(hi / step) * step, ticks = []; for (let v = from; v <= to + step / 1e3; v += step) ticks.push(+v.toFixed(4));
    return { x: (v) => x0 + ((v - from) / (to - from)) * (x1 - x0), ticks };
  }
  // The other homes on one row, stacked in small columns that stand on the axis.
  function swarm(f, homes, x, base, room, unit) {
    const wide = f === "beds" ? 0.7 : f === "baths" ? 0.36 : 0;
    for (let r = 3; ; r *= 0.92) {
      const g = r * 2.1, across = wide ? Math.max(1, Math.floor((unit * wide) / g)) : 1, cols = new Map(), spots = []; let top = 0;
      for (const d of [...homes].sort((a, b) => a[f] - b[f] || a.id - b.id)) {
        const key = wide ? d[f] : Math.round(x(d[f]) / g), i = cols.get(key) ?? 0; cols.set(key, i + 1); const level = Math.floor(i / across); if (level > top) top = level;
        spots.push({ d, x: wide ? x(d[f]) + ((i % across) - (across - 1) / 2) * g : key * g, y: base - r - 3 - level * g });
      }
      if ((top + 1) * g <= room || r < 0.8) return { r, spots };
    }
  }
  let look = null, spots = [];
  const h11 = { id: "h11", kind: "chart", side: "h10", title: "Compare Your Favorites", details: "all", inspect: (d) => isSaved(d.id),
    head: () => (S.saved.length === 1 ? ["Your saved home on six measures", "Small circles are the other homes that fit your choices. Each row has its own scale."] : [`Your ${S.saved.length} saved homes on six measures`, "Each letter is one home. Each row has its own scale."]),
    html: (a) => {
      const one = S.saved.length === 1;
      return `<h1>${one ? "How Does This One Compare?" : "Compare Your Favorites"}</h1><p>${one ? "" : `${a.L.narrow ? "Tap" : "Point at"} a home to find it on every row. ${a.L.narrow ? "Tap it again to let it go." : "Click to keep it highlighted."}`}</p>${one ? "" : `<div class="chips" role="group" aria-label="Your saved homes">${S.saved.map((id) => { const d = home(a, id); return `<button type="button" class="chip ${d.city}" data-chip="${id}" aria-label="${tag(id)}, ${describe(d)}">${tag(id)}</button>`; }).join("")}</div>`}<div class="profile" data-profile></div><div class="acts">${go("See what home looks like", "h12")}<button type="button" class="alt" data-go="h10">Back to exploring</button></div>${question("o3", "How can the cheaper home cost more?")}`;
    },
    mount(a, p) {
      look = null; if (S.active != null && !isSaved(S.active)) set({ active: null });
      const lead = $("h1 + p", p); if (!lead.textContent) lead.remove();
      $$("[data-chip]", p).forEach((b) => {
        const id = +b.dataset.chip; b.onpointerenter = (e) => { if (e.pointerType !== "touch") { look = id; a.redraw(180); } }; b.onpointerleave = () => { look = null; a.redraw(180); };
        b.onclick = () => { look = null; this.pick(S.active === id ? null : home(a, id), a); };
      });
      p.addEventListener("click", (e) => {
        const b = e.target.closest("[data-save]"); if (!b || !isSaved(+b.dataset.save)) return;
        toggle(+b.dataset.save); look = null; set({ active: null });
        if (!S.saved.length) return move("h10");
        a.swap(this, { focus: true }); a.pin(null); a.heading(this.head(a)); a.redraw(600);
      });
    },
    pick(d, a) { set({ active: d ? d.id : null }); a.redraw(220); },
    hover(d, a) { const id = d && d.id !== S.active ? d.id : null; if (id === look) return; look = id; a.redraw(180); },
    hit(a, x, y, reach) { let best = null, near = reach; for (const q of spots) { const e = Math.hypot(q.x - x, q.y - y); if (e < near) { near = e; best = q.d; } } return best; },
    draw(a, { first, dur }) {
      const p = a.panel, { F, narrow } = a.L, V = a.L.facets(), saved = S.saved.map((id) => home(a, id)), one = saved.length === 1, id = one ? saved[0].id : look ?? S.active, now = id == null ? null : home(a, id);
      const others = a.homes.filter((d) => ok(d) && !isSaved(d.id)), pool = [...others, ...saved], n = saved.length;
      const r = (narrow ? 0.72 : 1) * (n <= 8 ? 10 : n <= 16 ? 8.5 : 7), g = [], pts = new Map(), move = first ? 900 : dur; spots = [];
      MEASURES.forEach(([f, name, brief, fmt, least, tick, than], i) => {
        const s = scaleOf(f, least, pool, V.x0, V.x1), base = V.base(i), room = V.row * (narrow ? 0.5 : 0.56);
        g.push({ key: "row:" + f, type: "line", x1: V.x0 - 8, x2: V.x1 + 8, y1: base, y2: base, cls: "base" }, { key: "name:" + f, type: "text", x: V.name, y: base + 5, text: narrow ? brief : name, cls: "axis" });
        s.ticks.forEach((v, j) => { if (narrow && s.ticks.length > 4 && j % 2) return; g.push({ key: `tk:${f}:${j}`, type: "line", x1: s.x(v), x2: s.x(v), y1: base, y2: base + 5, cls: "base" }, { key: `tk:${f}:${j}:t`, type: "text", x: s.x(v), y: base + (narrow ? 17 : 25), anchor: "middle", text: tick(v), cls: "tick" }); });
        if (one && others.length) {
          const w = swarm(f, others, s.x, base, room, s.x(1) - s.x(0));
          if (i === 0) w.spots.forEach((q) => pts.set(q.d.id, { x: q.x, y: q.y, r: w.r }));
          else for (const c of CITIES) g.push({ key: `sw:${f}:${c}`, type: "path", d: w.spots.filter((q) => q.d.city === c).map((q) => `M${(q.x - w.r).toFixed(1)},${q.y.toFixed(1)}a${w.r.toFixed(2)},${w.r.toFixed(2)} 0 1 0 ${(w.r * 2).toFixed(2)},0a${w.r.toFixed(2)},${w.r.toFixed(2)} 0 1 0 ${(-w.r * 2).toFixed(2)},0`).join(""), cls: "swarm " + c, o: 0.4, delay: first ? 250 : 0 });
        }
        // Homes that would cover each other climb instead. The climb tightens if a pile gets tall.
        const row = saved.map((d) => ({ d, x: s.x(d[f]), up: 0 })).sort((u, v) => u.x - v.x || u.d.id - v.d.id);
        row.forEach((q, j) => { const taken = new Set(row.slice(0, j).filter((o) => q.x - o.x < r * 1.9).map((o) => o.up)); while (taken.has(q.up)) q.up++; });
        const tall = Math.max(...row.map((q) => q.up)), lift = Math.min(r * 2 + 1, tall ? (V.row * 0.62 - r) / tall : 0);
        for (const q of row) {
          const on = q.d === now, y = base - q.up * lift, dim = now && !on, out = !ok(q.d), start = a.stage.at(q.d.id), R = on ? r * 1.2 : r;
          spots.push({ d: q.d, x: q.x, y });
          if (f === "price") pts.set(q.d.id, { x: q.x, y, r: R, ring: on || out ? 1 : 0, o: dim ? 0.3 : 1, outside: out && !on });
          else g.push({ key: `dot:${q.d.id}:${f}`, type: "circle", front: true, top: on, cx: q.x, cy: y, r: R, o: dim ? 0.3 : 1, cls: `dotm ${q.d.city}${on ? " on" : out ? " outside" : ""}`, from: { cx: start.x, cy: start.y, r: start.r } });
          g.push({ key: f === "price" ? "tag:" + q.d.id : `tag:${q.d.id}:${f}`, type: "text", front: true, top: on, x: q.x, y: y + r * 0.42, anchor: "middle", text: tag(q.d.id), cls: "tagin", o: dim ? 0.35 : 1, ...(f === "price" ? {} : { from: { x: start.x, y: start.y + 4 } }) });
        }
        if (now) {
          const less = others.filter((d) => d[f] < now[f]).length;
          g.push({ key: "val:" + f, type: "text", front: true, x: V.value, y: base + (one && !narrow && others.length ? -3 : 5), text: narrow && f === "area" ? num(now[f]) : fmt(now[f]), cls: "lab", delay: first ? 600 : 0 });
          if (one && !narrow && others.length) g.push({ key: "cmp:" + f, type: "text", front: true, x: V.value, y: base + 15, text: `${than} ${less} of ${others.length}`, cls: "lab small", delay: first ? 700 : 0 });
        }
      });
      a.svg.style.setProperty("--tag", `${narrow ? 9 : n <= 8 ? 12 : 10}px`);
      a.stage.arrange((d) => pts.has(d.id) ? { o: 0.4, ...pts.get(d.id) } : { o: 0 }, { dur: move });
      a.stage.guides(g, { dur: move, enter: 0, fade: first ? 480 : 200 });
      // Copy
      $$("[data-chip]", p).forEach((b) => { const on = +b.dataset.chip === id; b.classList.toggle("on", on); b.setAttribute("aria-pressed", +b.dataset.chip === S.active); });
      let text = "";
      if (one) {
        const [d] = saved, m = others.length, below = (f) => others.filter((e) => e[f] < d[f]).length;
        text = !m ? `<p>No other home fits your choices, so there is nothing to set it against yet.</p>` : `<p>${ok(d) ? `Of the ${m} other homes that fit` : `It no longer fits your choices. Next to the ${homes_(m)} that ${m === 1 ? "does" : "do"}`}, it costs more than <strong>${below("price")}</strong>, is larger than <strong>${below("area")}</strong> and newer than <strong>${below("year")}</strong>. It costs more per square foot than <strong>${below("ppsf")}</strong>.</p>`;
      } else if (now && !ok(now)) text = `<p class="caption">It no longer fits your choices.</p>`;
      $("[data-profile]", p).innerHTML = now ? `${story(now)}${text}<div class="acts"><button type="button" class="save" data-save="${now.id}" aria-pressed="true" aria-label="Remove the ${describe(now)} from your saved homes">${bookmark}Remove</button></div>` : `<p class="caption">Is one of them cheaper but smaller? Is another newer but more expensive per square foot? There is no single right answer.</p>`;
    },
    leave() { spots = []; look = null; } };

  // ---------- H12
  // What the reader asked for, in the order the story asked. Anything left open is left out.
  function asks() {
    const c = crit(), list = [{ test: (d) => d.price <= c.budget, text: `${S.budgetSet ? "a budget of " : "the starting budget of "}<strong>${million(c.budget)}</strong>`, drop: { budget: Infinity }, without: "With no limit on price" }];
    if (c.area) list.push({ test: (d) => d.area >= c.area, text: `at least <strong>${num(c.area)} square feet</strong>`, drop: { area: 0 }, without: "With no minimum size" });
    if (c.beds) list.push({ test: (d) => d.beds >= c.beds, text: `at least <strong>${words(c.beds, "bedroom")}</strong>`, drop: { beds: 0 }, without: "With any number of bedrooms" });
    if (c.baths) list.push({ test: (d) => d.baths >= c.baths, text: `at least <strong>${words(c.baths, "bathroom")}</strong>`, drop: { baths: 0 }, without: "With any number of bathrooms" });
    if (c.years) list.push({ test: (d) => d.year >= c.years[0] && d.year <= c.years[1], text: `a building from <strong>${span(c.years)}</strong>`, drop: { years: null }, without: "With buildings of any age" });
    return list;
  }
  // Compromises made in H8, only while they still describe the reader's choices.
  function traded() {
    const t = S.trading; if (!t || !same(t.now, needs()) || same(t.origin, t.now)) return "";
    const o = t.origin, c = t.now, did = [];
    if (c.budget !== o.budget) did.push(`${c.budget > o.budget ? "raised" : "lowered"} your budget by ${usd(Math.abs(c.budget - o.budget))}`);
    if (c.area !== o.area) did.push(c.area < o.area ? `accepted ${num(o.area - c.area)} square feet less` : `asked for ${num(c.area - o.area)} square feet more`);
    for (const [k, one] of [["beds", "bedroom"], ["baths", "bathroom"]]) if (c[k] !== o[k]) did.push(`asked for ${Math.abs(c[k] - o[k]) === 1 ? "one" : Math.abs(c[k] - o[k])} ${c[k] > o[k] ? "more" : "fewer"} ${one}${Math.abs(c[k] - o[k]) === 1 ? "" : "s"}`);
    const gain = tally(ok).n - tally((d) => fits(d, o)).n;
    return `When you weighed your trade-offs, you ${listed(did)}.${gain ? ` That ${gain > 0 ? "added" : "ruled out"} ${homes_(Math.abs(gain))}.` : ""}`;
  }
  function ending(a) {
    const t = tally(ok), n = t.n, saved = S.saved.map((id) => home(a, id)), out = saved.filter((d) => !ok(d)).length, k = saved.length, list = asks();
    const where = !n ? "" : CITIES.every((c) => t[c].n) ? `${t.ny.n} in New York. ${t.sf.n} in San Francisco.` : `${n === 1 ? "It is" : n === 2 ? "Both are" : "All of them are"} in ${CITY[t.ny.n ? "ny" : "sf"]}.`;
    const which = !out ? "" : k === 1 ? " It falls outside what you asked for, so its house is faded." : out === k ? ` ${k === 2 ? "Both" : "All of them"} fall outside what you asked for, so their houses are faded.` : ` ${out === 1 ? "One falls" : `${out} fall`} outside what you asked for, so ${out === 1 ? "its house is" : "their houses are"} faded.`;
    const kept = !k ? "" : `${k === 1 ? `You saved one home worth a closer look, in ${CITY[saved[0].city]} for ${million(saved[0].price)}.` : `You saved ${k} homes worth a closer look.`}${which}`;
    if (n) return { list, n, where, trade: traded(), kept: kept || (n === 1 ? "The bright circle is the one that could work." : "Every bright circle is a home that could work."), close: k ? "Now you know where to start." : "Now you know what is possible." };
    const best = list.map((q) => ({ q, m: tally((d) => matches(d, { ...crit(), ...q.drop })).n })).sort((x, y) => y.m - x.m)[0];
    return { list, n, where: list.length === 1 ? "The sample has nothing at that price." : list.every((q) => a.homes.some(q.test)) ? "Each wish can be met here, but not all of them together." : "No home in the sample meets all of them.", trade: best.m ? `${best.q.without}, ${best.m === 1 ? "1 home" : `${best.m} homes`} would fit.` : "Changing one of them would not be enough.", kept, close: best.m ? "Now you know which wish matters most." : "Now you know how much you are asking for." };
  }

  const houses = new Map(); // One house per saved home. It takes over from that home's circle.
  let skip = null;
  const h12 = { id: "h12", kind: "center", cls: "finish", title: "What Home Looks Like", drift: 0.9, beats: [320, 760], hush: true, // hush: the headline waits for the chart to clear.
    html(a) {
      const e = ending(a), n = e.list.length;
      const clause = (q, i) => `<span class="clause late" data-ask="${i}">${i ? (i === n - 1 ? (n > 2 ? ", and " : " and ") : ", ") : S.budgetSet ? "With " : "At "}${q.text}${i === n - 1 ? "," : ""}</span>`;
      return `<h1>What does home look like for you?</h1><div class="finale"><p>You started with ${FACTS.all} possibilities.</p><p>${e.list.map(clause).join("")}</p><p class="line fits"><span data-n data-v="${FACTS.all}">${FACTS.all}</span> <span data-fit>homes fit your needs.</span></p>${[["where", e.where], ["trade", e.trade], ["kept", e.kept]].filter(([, x]) => x).map(([k, x]) => `<p class="late" data-${k}>${x}</p>`).join("")}<p class="line late" data-close>${e.close}</p><div class="acts late" data-acts><button type="button" class="alt" data-go="h8">${e.n ? "Change my preferences" : "Revisit my trade-offs"}</button>${e.n ? `<button type="button" class="alt" data-go="h10">Explore the homes again</button>` : ""}${S.saved.length ? `<button type="button" class="alt" data-go="h11">See my saved ${S.saved.length === 1 ? "home" : "homes"}</button>` : ""}<a class="alt" href="news.html">Read the other story</a></div></div><button type="button" class="alt skip">Skip to the end</button>`;
    },
    place(a, id) { const f = a.L.field("end"), q = f.pts[id], edge = a.L.narrow ? 22 : 34; return { x: Math.max(edge, Math.min(a.w - edge, q.x)), y: Math.max(edge, Math.min(a.h - edge, q.y)) }; },
    // step: how many wishes have been applied. rings: saved homes stand out.
    paint(a, list, step, rings, o) {
      const f = a.L.field("end"), pass = (d) => list.slice(0, step).every((q) => q.test(d));
      a.stage.arrange((d) => { const kept = isSaved(d.id), q = kept ? this.place(a, d.id) : f.pts[d.id], yes = pass(d); return { x: q.x, y: q.y, r: rings && kept ? f.r * 1.5 : f.r, o: rings && kept && !yes ? 0.4 : yes ? 0.92 : 0.05, ring: rings && kept ? 1 : 0, hold: kept, outside: rings && kept && !yes }; }, o);
    },
    build(a, ms) {
      const f = a.L.field("end"), n = S.saved.length, size = a.L.narrow ? 11 : n <= 3 ? 20 : n <= 10 ? 16 : 12;
      for (const id of S.saved) {
        const d = home(a, id), q = this.place(a, id); if (!houses.has(id)) houses.set(id, houseShape(a.svg));
        houses.get(id).show(d.city, q.x, q.y, f.r * 1.5, size, ms, !ok(d));
        const m = a.stage.marks[id]; Object.assign(m.cur, { ...q, o: 0 }); m.to.o = 0; m.from.o = 0; m.live = false; m.dirty = true;
      }
      a.stage.wake(); if (a.reduced) a.stage.render(performance.now());
    },
    fit(p, n) { $("[data-fit]", p).textContent = n === 1 ? "home fits your needs." : "homes fit your needs."; },
    final(a, dur) {
      const p = a.panel, list = asks(), n = tally(ok).n;
      $$(".late", p).forEach((e) => e.classList.add("in")); $(".skip", p)?.remove(); count($("[data-n]", p), n, Math.min(dur, 400)); this.fit(p, n);
      this.paint(a, list, list.length, true, { dur }); this.unhook();
      a.after(dur * 0.9, () => this.build(a, dur ? 500 : 0));
    },
    unhook() { if (skip) { removeEventListener("keydown", skip); removeEventListener("click", skip); skip = null; } },
    draw(a, { first, dur }) {
      a.stage.guides([]); const p = a.panel, list = asks(), n = tally(ok).n;
      if (!first || a.reduced || a.calm) return this.final(a, first && !a.reduced ? 800 : 0);
      const show = (k) => $(`[data-${k}]`, p)?.classList.add("in");
      // Any click, Enter, Space or Down finishes the sequence. Links and buttons keep their own meaning.
      skip = (e) => { if (e.type === "keydown" ? !/^(Enter| |ArrowDown|End)$/.test(e.key) || e.target.closest("button:not(.skip),a") : e.target.closest("button:not(.skip),a,.rail,dialog")) return; if (e.type === "keydown") e.preventDefault(); a.cancel(); this.final(a, 500); };
      const armed = skip; a.after(60, () => { if (skip === armed) { addEventListener("keydown", skip); addEventListener("click", skip); } });
      this.paint(a, list, 0, false, { dur: 1000, stagger: 200 });
      let t = 1500;
      list.forEach((q, i) => { a.after(t, () => { $(`[data-ask="${i}"]`, p).classList.add("in"); this.paint(a, list, i + 1, false, { dur: 600, stagger: 120 }); const m = a.homes.filter((d) => list.slice(0, i + 1).every((x) => x.test(d))).length; count($("[data-n]", p), m, 600); this.fit(p, m); }); t += 1050; });
      for (const k of ["where", "trade"]) if ($(`[data-${k}]`, p)) { a.after(t, () => show(k)); t += k === "trade" ? 1100 : 750; }
      a.after(t, () => { show("kept"); if (S.saved.length) this.paint(a, list, list.length, true, { dur: 420 }); });
      if (S.saved.length) { t += 620; a.after(t, () => this.build(a, 800)); }
      a.after(t + 900, () => show("close")); a.after(t + 1300, () => { show("acts"); $(".skip", p)?.remove(); this.unhook(); });
    },
    leave(a) {
      this.unhook();
      for (const [id, h] of houses) { h.hide(); const m = a.stage.marks[id]; if (m.cur.o < 0.05) { m.cur.o = m.to.o = 1; m.dirty = true; } }
      houses.clear(); $$(".house", a.svg).slice(1).forEach((g) => g.remove()); // The first belongs to the shell.
    } };

  return [h9, h10, h11, h12];
}
