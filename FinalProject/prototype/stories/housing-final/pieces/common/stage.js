// Small tools the housing charts share for the parts that look the same in every piece:
// measuring printed words, the dark pill the reader drags, the card behind a label, and
// dragging sideways. They work in a plain page and in React. Each piece keeps its own chart code.

const SVG_NS = "http://www.w3.org/2000/svg";

// The typeface arrives after the page, and words are measured to be placed. A piece draws
// once at the start and once more when this is done.
export const fontsReady = document.fonts?.ready ?? Promise.resolve();

// How wide some words print in one of the classes of piece.css, for example "an" or "pl".
// The words may hold <tspan>s.
let ruler = null;
const measured = new Map();
fontsReady.then(() => measured.clear());
export function printedWidth(words, className = "an") {
  const key = `${className} ${words}`;
  if (!measured.has(key)) {
    if (!ruler) {
      const svg = document.createElementNS(SVG_NS, "svg");
      svg.setAttribute("class", "vz");
      svg.setAttribute("aria-hidden", "true");
      svg.style.cssText = "position:absolute;left:-9999px;top:0;width:10px;height:10px;visibility:hidden";
      ruler = svg.appendChild(document.createElementNS(SVG_NS, "text"));
      document.body.append(svg);
    }
    ruler.setAttribute("class", className);
    ruler.innerHTML = words;
    measured.set(key, ruler.getBBox().width);
  }
  return measured.get(key);
}

// The pill of a value the reader drags: where its box, its two arrows and its words go.
// It is centered on x and stays between `left` and `right`.
const HANDLE_ROOM = 56, HANDLE_BARE = 34;
export const handleWidth = (label) => (label ? printedWidth(label, "pl") + HANDLE_ROOM : HANDLE_BARE);
export function handleBox(x, y, label, { left = 0, right = Infinity } = {}) {
  const width = handleWidth(label), start = Math.max(left, Math.min(right - width, x - width / 2)), end = start + width;
  return {
    rect: { x: start, y: y - 14, width, height: 28, rx: 14 },
    arrows: `M${start + 14} ${y - 4.5}l-4.5 4.5l4.5 4.5M${end - 14} ${y - 4.5}l4.5 4.5l-4.5 4.5`,
    text: { x: start + width / 2, y: y + 5 },
  };
}
// The same pill as a string of svg, for a plain page.
export function handle(x, y, label, bounds) {
  const { rect, arrows, text } = handleBox(x, y, label, bounds);
  return `<g class="hdl"><rect x="${rect.x}" y="${rect.y}" width="${rect.width}" height="28" rx="14"></rect><path d="${arrows}"></path>${label ? `<text class="pl" x="${text.x}" y="${text.y}" text-anchor="middle">${label}</text>` : ""}</g>`;
}

// The card behind a label that may land on marks: the label's own box with paper round it.
export const cardBox = (box) => ({ x: box.x - 9, y: box.y - 5, width: box.width + 18, height: box.height + 10, rx: 9 });
// In a plain page, every <g class="chip"> in the chart gets its card, once its words are in the page.
export function cardChips(svg) {
  for (const group of svg.querySelectorAll(".chip")) {
    group.querySelector(":scope > .chipbg")?.remove();
    const card = document.createElementNS(SVG_NS, "rect");
    for (const [k, v] of Object.entries({ ...cardBox(group.getBBox()), class: "chipbg" })) card.setAttribute(k, v);
    group.insertBefore(card, group.firstChild);
  }
}

// Dragging sideways. Any element in the svg with data-drag="name" can be grabbed, and
// handlers[name] is told where the pointer is: to(x) in the svg's own units while it moves,
// step(direction, far) for the arrow keys (left and down are -1, far with Shift), done() at the end.
// A handler with jump: true is also told where a press lands, before any move.
// The svg holds the pointer, so the chart may be drawn again during a drag.
// Returns a function that takes the listeners away.
export function dragX(svg, handlers) {
  const xOf = (e) => { const r = svg.getBoundingClientRect(), view = svg.viewBox.baseVal; return ((e.clientX - r.left) / r.width) * (view?.width || r.width); };
  let held = null;
  const down = (e) => {
    const name = e.target.closest?.("[data-drag]")?.dataset.drag;
    if (!name || !handlers[name]) return;
    e.preventDefault();
    held = name;
    svg.setPointerCapture(e.pointerId);
    if (handlers[name].jump) handlers[name].to?.(xOf(e));
  };
  const move = (e) => { if (held) handlers[held].to?.(xOf(e)); };
  const up = () => { if (held) handlers[held].done?.(); held = null; };
  const key = (e) => {
    const name = e.target.closest?.("[data-drag]")?.dataset.drag;
    if (!name || !handlers[name] || !e.key.startsWith("Arrow")) return;
    e.preventDefault();
    handlers[name].step?.(e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : 1, e.shiftKey);
  };
  svg.addEventListener("pointerdown", down);
  svg.addEventListener("pointermove", move);
  svg.addEventListener("pointerup", up);
  svg.addEventListener("pointercancel", up);
  svg.addEventListener("keydown", key);
  return () => { svg.removeEventListener("pointerdown", down); svg.removeEventListener("pointermove", move); svg.removeEventListener("pointerup", up); svg.removeEventListener("pointercancel", up); svg.removeEventListener("keydown", key); };
}
