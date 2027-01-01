// The arrows of Preview. A piece that is opened from its route has them in its own page: one to the piece
// before it, one to the piece after it, and a thin line at the top for how far the reader is.
// A piece that links to the one before or after it has a button of its own, and then that arrow is left out. When no
// arrow is left, the line goes too, and the page is the author's alone.
// They stand in a tree of their own, so that the styles of the piece do not reach them, nor theirs the piece.
{
  const { v, pieces, at } = JSON.parse(document.getElementById("story-steps").textContent);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const back = pieces[at - 1], next = pieces[at + 1], arrow = (to, way, d) => (to ? `<a class="${way}" target="_self" href="${esc(to.url)}" title="${esc(to.name)}" aria-label="${way === "next" ? "Next" : "Back"}: ${esc(to.name)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" /></svg></a>` : "");
  const host = document.createElement("story-steps"), tree = host.attachShadow({ mode: "open" });
  tree.innerHTML = `<style>
    :host { all: initial !important; position: fixed !important; inset: 0 !important; z-index: 2147483647 !important; pointer-events: none !important; view-transition-name: story-steps !important; }
    [hidden] { display: none !important; }
    a { position: absolute; top: calc(50% - 32px); display: grid; place-items: center; width: clamp(20px, 2.2vw, 32px); height: 64px; pointer-events: auto; background: rgb(16 24 30 / .42); box-shadow: 0 0 0 1px rgb(255 255 255 / .45); transition: background .15s; }
    a:hover { background: rgb(16 24 30 / .85); }
    a:focus-visible { outline: 3px solid #1A73E8; outline-offset: 2px; }
    .next { right: 0; border-radius: 32px 0 0 32px; } .next svg { margin-left: 5px; }
    .back { left: 0; border-radius: 0 32px 32px 0; } .back svg { margin-right: 5px; }
    svg { width: 20px; height: 20px; fill: none; stroke: #FFF; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
    div { position: absolute; top: 8px; left: 8px; right: 8px; display: flex; gap: 5px; }
    i { flex: 1; height: 3px; border-radius: 2px; background: rgb(16 24 30 / .16); box-shadow: 0 0 0 1px rgb(255 255 255 / .35); } .done { background: rgb(16 24 30 / .55); }
  </style><div aria-hidden="true">${pieces.length > 1 ? pieces.map((p, i) => `<i${i <= at ? ' class="done"' : ""}></i>`).join("") : ""}</div>
  ${arrow(back, "back", "M15 5l-7 7 7 7")}${arrow(next, "next", "M9 5l7 7-7 7")}`;
  document.documentElement.append(host);

  // A link of the piece to the one before or after it is a button of the author's own, and the arrow for that way goes. The
  // studio keeps such a step on the route. A React piece is linked to by its own file, and is shown on the page made for it.
  // Links are looked for again whenever the piece changes its page.
  const leads = (a, to) => a.origin === location.origin && [a.pathname, `${a.pathname}.piece.html`].includes(new URL(to.url, location.href).pathname) && a.checkVisibility();
  const own = () => {
    for (const [way, to] of [["back", back], ["next", next]]) if (to) tree.querySelector(`.${way}`).hidden = [...document.querySelectorAll("a[href]")].some((a) => leads(a, to));
    tree.querySelector("div").hidden = !tree.querySelector("a:not([hidden])");
  };
  let due;
  new MutationObserver(() => { clearTimeout(due); due = setTimeout(own, 60); }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ["href", "class", "hidden", "style"] });
  own();

  // The left and right keys do the same, and so do the keys a presenter's clicker sends, Page Up and Page Down. A control
  // of the piece that uses the left and right keys keeps them, and a place for text keeps all of them. A piece that listens
  // to these keys itself hears them first and keeps them. A page that is taller than the window first moves to its end.
  const TEXT = "textarea, select, [contenteditable], input:not([type=range], [type=radio], [type=checkbox], [type=button])";
  const USES = `${TEXT}, input, audio, video, [role=slider], [role=listbox], [role=radiogroup], [role=tablist], [role=combobox]`;
  addEventListener("keydown", (e) => {
    const way = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[e.key], to = pieces[at + way], page = e.key.startsWith("Page");
    if (!to || e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.target.closest?.(page ? TEXT : USES)) return;
    if (page && (way > 0 ? document.documentElement.scrollHeight - innerHeight - scrollY : scrollY) > 40) return;
    setTimeout(() => { if (!e.defaultPrevented) location.assign(to.url); });
  });

  // The page is read again once the piece or its place on the route has changed. It is looked at first, so that a file that is away for a moment does not
  // leave an empty page. The studio is listened to only while this tab is in front, because a browser keeps six connections at most.
  // A piece may have written into the address since, so it is asked for by the address it has on the route.
  const known = (s) => JSON.stringify([s.v, s.pieces.map((p) => p.url), s.at]);
  const look = async () => {
    const mine = pieces[at]?.url ?? location.href, page = await fetch(mine, { cache: "no-store" }).then((r) => r.text()).catch(() => ""), now = JSON.parse(/id="story-steps">([^<]+)</.exec(page)?.[1] ?? "{}");
    if (now.v && known(now) !== known({ v, pieces, at })) { if (location.search.includes("preview=")) location.reload(); else location.replace(mine); }
  };
  let events;
  const listen = () => {
    events?.close();
    events = document.visibilityState === "visible" ? Object.assign(new EventSource("/api/events"), { onopen: look, onmessage: look }) : null;
  };
  document.addEventListener("visibilitychange", listen);
  listen();
}
