// Lays one story's skeleton out for grading: a read-only page with a section for each
// rubric criterion. Each section says what the grader looks for, what the checks found,
// and everything the student wrote for that criterion.

import { linkId } from "./skeleton.mjs";
import { followers, routesOf } from "./openings.mjs";

// What the grader looks for, and what the same criterion asks for in the written report.
const LOOK = {
  1: ["The characteristics come from this dataset and its readers, and the positions the routes serve are a considered choice. A position no route serves is left out.", "Who the story does not serve, and why."],
  2: ["Each piece's objective follows the homework 2 sentence and names a data pattern and the encodings that show it. Its emphasis says what stands out and what stays secondary, as in the homework 1 brief. What it assumes of the reader is true of the piece and specific enough for an agent to act on. On each link, the kind of transition matches what changes between the two pieces, what the reader notices is visible on the first piece, the next piece answers the question, and the reason suits the readers the route serves.", ""],
  3: ["Each route ends on a claim that suits the readers at the positions it serves, and its reason sets it apart from the other routes.", ""],
  4: ["The policy is tested, and the results are reported, failures included.", "A second policy, compared with the first on the same test asks."],
  5: ["Each rule says when it applies and argues why the action helps those readers see the pattern. Where a rule changes the order of pieces, what that leaves is dealt with: the link between the two pieces a rule brings together is written, and a piece that relies on one the reader has not seen is made good.", "One piece shown adapted for two positions, and what no rule may change."],
};
const SAYS = { checked: "checked by the script", written: "written: your judgement", missing: "not written" };
const DID = { modified: "changed a piece", rerouted: "changed what came next", declined: "declined" };
const OK = { yes: "answered", partly: "partly answered", no: "did not answer" };

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const flat = (s) => String(s ?? "").replace(/\s+/g, " ").trim();
const list = (v) => (Array.isArray(v) ? v : []);
const objs = (v) => list(v).filter((x) => x && typeof x === "object");
const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
const row = (label, value) => `<tr><th>${label}</th><td>${flat(value) ? esc(flat(value)) : `<i>not written</i>`}</td></tr>`;
const raw = (label, html) => `<tr><th>${label}</th><td>${html || `<i>not written</i>`}</td></tr>`;
const table = (rows) => `<table>${rows.join("")}</table>`;
const code = (s) => esc(s).replace(/`([^`]+)`/g, "<code>$1</code>");

// `base` is where the story folder is served from, so the links to its pieces work.
export function report(r, name, base = "") {
  const sk = r.skeleton, story = obj(sk.story);
  // The pieces listed are the ones the studio shows: a piece whose file is gone, and that nothing uses, is left out.
  const pieces = objs(sk.pieces).filter((p) => !r.shown || r.shown.includes(String(p.id))), chars = objs(sk.characteristics), routes = objs(sk.routes), links = objs(sk.links), fb = obj(sk.fallback);
  const pieceName = (id) => pieces.find((p) => p.id === id)?.name ?? id;
  const charName = (id) => chars.find((c) => c.id === id)?.name ?? id;
  // A position is shown by the name typed for it, where there is one.
  const posName = (c, id) => flat(objs(chars.find((x) => x.id === c)?.spectrum).find((p) => p.id === id)?.name) || id;
  const readers = (f) => Object.entries(obj(f)).filter(([, ps]) => list(ps).length).map(([c, ps]) => `${esc(charName(c))}: <b>${list(ps).map((id) => esc(posName(c, id))).join(", ")}</b>`).join("<br>");
  const routeName = (id) => routes.find((x) => x.id === id)?.name ?? id;
  // For homework 4 a piece that follows an opening is for its audience, which is written with the opening alone. In the final project each piece has its own.
  const later = followers(sk), audienceOf = (id) => (r.stage === "hw4" && later.has(String(id)) ? pieces.find((p) => String(p.id) === routesOf(sk).find((x) => x.ids.includes(String(id)))?.ids[0])?.audience : "");
  // A piece's name opens its page when the studio serves this sheet. Opened from disk the
  // sheet has no studio to build the piece, so the name is plain text. It opens as in Preview, and on a route it has the arrows.
  const pieceLink = (id, route = "") => { const at = base ? obj(r.urls)[id] : null; return at ? `<a href="${esc(String(at).split("/").map(encodeURIComponent).join("/"))}?preview=${encodeURIComponent(route)}" target="_blank">${esc(pieceName(id))}</a>` : esc(pieceName(id)); };
  // What a rule's fields say it does, and what the new order of pieces leaves to make good.
  const readAs = (x) => { const v = obj(obj(r.reads)[x.id]), p = (id) => (id ? esc(pieceName(id)) : "<i>not chosen</i>"), c = list(obj(obj(r.effects)[x.id]).cases)[0];
    const does = c ? { skip: `skipping ${c.skipped.map(p).join(" and ")}`, back: "going back to a piece already met", cross: c.onto ? `crossing to ${esc(routeName(c.onto))}` : "leaving the routes", detour: `as a detour${c.next ? `, back to ${p(c.next)}` : ""}` }[c.kind] : "";
    return { modify: v.shows ? `shows ${p(v.shows)} in place of ${p(v.at)}` : `may change ${v.at ? p(v.at) : "every piece"}`,
      reroute: v.to ? `after ${p(v.at)}, the reader goes to ${p(v.to)}${v.shows ? `, shown as ${p(v.shows)}` : ""}${does ? ` (${does})` : ""}` : `after ${p(v.at)}, the agent may take the reader elsewhere` }[v.action] ?? "<i>not chosen</i>"; };
  const left = (x) => list(obj(obj(r.effects)[x.id]).cases).map((c) => {
    const items = [...c.gaps.map((g) => `${g.by.map((id) => esc(pieceName(id))).join(" and ")} ${g.by.length > 1 ? "rely" : "relies"} on ${esc(pieceName(g.missing))}, which the reader has not seen: ${g.filled ? `the agent is told to: ${esc(flat(obj(x.fill)[g.missing]))}` : "<i>nothing is said, so the reader meets the piece without it</i>"}`),
      ...c.pairs.map((q) => `the link from ${esc(pieceName(q.from))} to ${esc(pieceName(q.to))} is ${q.link === "written" ? "written" : q.link === "started" ? "not finished" : "not written"}`)];
    return items.length ? items.join("; ") + "." : "nothing left to make good."; }).join("<br>");
  const seen = new Set();
  const unwritten = list(r.rubric).flatMap((c) => c.lines).filter((l) => l.state === "missing").length, notes = list(r.notes).filter((p) => !p.flag);

  const evidence = {
    1: [
      ...chars.map((c) => `<h4>Characteristic: ${esc(c.name ?? c.id)}${c.kind === "prior-knowledge" ? " (prior knowledge)" : ""}</h4>${table([
        row("Why it matters", c.why),
        ...objs(c.spectrum).map((p) => raw(`Position: ${esc(flat(p.name) || p.id)}`, `${esc(flat(p.is)) || "<i>not described</i>"}<br><span class="${list(obj(r.served)[`${c.id}/${p.id}`]).length ? "auto" : "sub"}">${list(obj(r.served)[`${c.id}/${p.id}`]).map((id) => `served by ${esc(routeName(id))}`).join(", ") || "no route serves it"}</span>`)),
      ])}`),
    ],
    2: [`<h4>Each piece, as written under Pieces</h4>${pieces.length ? `<table><tr><th>Piece</th><th>Audience</th><th>Question</th><th>Reasoning</th><th>Analysis tasks</th><th>Data pattern</th><th>Audience action</th><th>Encodings</th></tr>${pieces.map((p) =>
      `<tr><td>${pieceLink(p.id)}</td>${["audience", "question", "reasoning", "analysis", "pattern", "task"].map((k) => `<td>${esc((k === "audience" && flat(audienceOf(p.id))) || flat(p[k])) || "<i>not written</i>"}</td>`).join("")}<td>${objs(p.encodings).map((e) => `${esc(flat(e.mark))}, ${esc(flat(e.channel))}: ${esc(flat(e.represents))}`).join("<br>") || "<i>none listed</i>"}</td></tr>`).join("")}</table>` : "<p><i>no pieces yet</i></p>"}
      <h4>Justification of each piece</h4>${pieces.filter((p) => r.routes.some((x) => x.pieces.includes(p.id))).length ? `<table><tr><th>Piece</th><th>Objective</th><th>Emphasis</th><th>Assumes</th></tr>${pieces.filter((p) => r.routes.some((x) => x.pieces.includes(p.id))).map((p) =>
      `<tr><td>${pieceLink(p.id)}</td><td>${esc(flat(p.objective)) || "<i>not written</i>"}</td><td>${esc(flat(p.emphasis)) || "<i>not written</i>"}</td><td>${esc(flat(p.assumes)) || "<i>nothing written</i>"}</td></tr>`).join("")}</table>` : "<p><i>no piece is on a route yet</i></p>"}`, ...r.routes.map((x) => `<h4>Links on the route: ${esc(routeName(x.id))}</h4>${x.pairs.length ? `<table><tr><th>From, to</th><th>Transition</th><th>What the reader notices</th><th>The question it raises</th><th>Why this transition</th></tr>${x.pairs.map((p) => {
      const l = obj(links.find((y) => y.from === p.from && y.to === p.to)), again = seen.has(linkId(p.from, p.to));
      seen.add(linkId(p.from, p.to));
      return `<tr><td>${esc(pieceName(p.from))}, ${esc(pieceName(p.to))}</td>${again ? `<td colspan="4"><i>the same link as on an earlier route</i></td>` : `<td>${esc(flat(l.type).replace(/^./, (c) => c.toUpperCase())) || "<i>not chosen</i>"}</td><td>${esc(flat(l.notices)) || "<i>not written</i>"}</td><td>${esc(flat(l.question)) || "<i>not written</i>"}</td><td>${esc(flat(l.why)) || "<i>not written</i>"}</td>`}</tr>`; }).join("")}</table>` : "<p><i>this route has fewer than two pieces</i></p>"}`)],
    3: routes.map((x) => `<h4>Route: ${esc(x.name ?? x.id)}</h4>${table([
      raw("Pieces in order", list(x.pieces).map((id) => pieceLink(id, x.id)).join(" &rarr; ")),
      raw("Ends on", list(x.pieces).length ? pieceLink(list(x.pieces).at(-1), x.id) : ""),
      raw("Readers it serves", readers(x.for)),
      row("Why it exists", x.why),
    ])}`),
    4: [
      table([raw("It declines when", list(fb.decline_when).map((x) => esc(flat(x))).join("<br>")), row("What it does instead", fb.instead)]),
      `<h4>Test asks</h4>${objs(sk.tests).length ? `<table><tr><th>Asked on</th><th>Ask</th><th>What the agent did, and did it answer?</th><th>What happened</th></tr>${objs(sk.tests).map((q) =>
        `<tr><td>${esc(pieceName(q.at))}</td><td>${esc(flat(q.ask))}</td><td>${q.did ? `<b>${esc(DID[q.did] ?? q.did)}</b>, ${OK[q.ok === true ? "yes" : q.ok === false ? "no" : q.ok] ? esc(OK[q.ok === true ? "yes" : q.ok === false ? "no" : q.ok]) : `<i>"did it answer?" not chosen</i>`}` : "<i>no result recorded</i>"}</td><td>${esc(flat(q.note))}</td></tr>`).join("")}</table>` : "<p><i>none written</i></p>"}`,
    ],
    5: objs(obj(sk.adaptation).rules).map((x) => `<h4>Rule: ${esc(x.id)}</h4>${table([
      raw("The agent", readAs(x)), row("When, and why", x.rule),
      ...(left(x) ? [raw("What this leaves", left(x))] : []),
    ])}`),
  };

  // What homework 4 adds, as the student wrote it: how each interactive piece works, the states it was looked at in, the readability critiques of each route, and the tests on a reader.
  // Critiques that stand on a piece are read there.
  const texts = (xs, k) => objs(xs).map((x) => flat(x[k])).filter(Boolean), ol = (ts) => `<ol>${ts.map((t) => `<li>${esc(t)}</li>`).join("")}</ol>`;
  // A critique and a reader test are read as their labeled boxes, in the order the studio shows them.
  const olRaw = (hs) => `<ol>${hs.map((h) => `<li>${h}</li>`).join("")}</ol>`;
  const parts = (x, boxes) => boxes.map(([k, label]) => (flat(x[k]) ? `<b>${esc(label)}</b> ${esc(flat(x[k]))}` : "")).filter(Boolean).join(" ");
  const DECIDED = { fix: "Fix", leave: "Leave", reject: "Reject" };
  const critOf = (x) => [esc(flat(x.critique)), x.ai === true ? "<b>Found by AI.</b>" : "", DECIDED[x.decision] ? `<b>Decision:</b> ${DECIDED[x.decision]}.` : "", flat(x.reason) ? `<b>Why:</b> ${esc(flat(x.reason))}` : ""].filter(Boolean).join(" ");
  const testOf = (x) => parts(x, [["reader", "Reader:"], ["expect", "What they can change, and what they expect:"], ["after", "After changing it:"], ["missed", "What they could not read or had to search for:"], ["revised", "Revised, and why:"], ["test", "Notes:"]]);
  const worked = pieces.filter((p) => flat(p.interaction) || texts(p.states, "state").length || texts(p.critiques, "critique").length), tested = objs(sk.readers).map(testOf).filter(Boolean), judged = routes.filter((x) => texts(x.critiques, "critique").length);
  const crits = (x) => olRaw(objs(x.critiques).filter((c) => flat(c.critique)).map(critOf));
  const aesthetics = worked.length || tested.length || judged.length ? `<h2>Interaction and readability</h2>
    <p class="look"><b>Look for.</b> Each interaction has a purpose, and the views show the same selection. The text stays true in every state that was looked at, and an empty or extreme state is among them. Critiques say where a readability problem is and what a reader could not read or find, and each has a decision and a reason. The reader test reports what the reader said and did, and what was revised.</p>
    ${worked.map((p) => `<h4>${pieceLink(p.id)}</h4>
      ${flat(p.interaction) ? table([row("Interaction", p.interaction)]) : ""}
      ${texts(p.states, "state").length ? `<p class="look"><b>States tested</b></p>${ol(texts(p.states, "state"))}` : ""}
      ${texts(p.critiques, "critique").length ? `<p class="look"><b>Readability critiques</b></p>${crits(p)}` : ""}`).join("")}
    ${judged.map((x) => `<h4>Readability critiques of the route: ${esc(x.name ?? x.id)}</h4>${crits(x)}`).join("")}
    ${tested.length ? `<h4>Reader tests</h4>${olRaw(tested)}` : ""}` : "";

  const section = (c) => `<section>
    <h2>${c.n}. ${esc(c.name)}${c.flags.length ? ` <span class="flagged">${c.flags.length} to look at again</span>` : ""}</h2>
    <p class="look"><b>Look for.</b> ${esc(LOOK[c.n][0])}${LOOK[c.n][1] ? ` <b>In the written report.</b> ${esc(LOOK[c.n][1])}` : ""}</p>
    <ul class="lines">${c.lines.map((l) => `<li class="${l.state}">${esc(l.text)}<span class="state">${esc(l.say ?? SAYS[l.state])}</span></li>`).join("")}</ul>
    ${c.flags.length ? `<h4>To look at again</h4><ul class="flags">${c.flags.map((p) => `<li>${code(p.where)}: ${code(p.msg)}</li>`).join("")}</ul>` : ""}
    ${evidence[c.n].join("") || "<p><i>nothing written</i></p>"}
  </section>`;

  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(story.title ?? name)}: grading sheet</title>${base ? `<base href="${esc(base)}">` : ""}<style>
    body { font: 15px/1.5 system-ui, sans-serif; color: #1c2328; max-width: 980px; margin: 32px auto; padding: 0 24px; }
    h1 { font-size: 26px; margin: 0; } h2 { font-size: 20px; margin: 40px 0 8px; padding-top: 16px; border-top: 2px solid #1c2328; } h4 { margin: 22px 0 6px; font-size: 15px; }
    .sub { color: #5b6770; } code { background: #eef1f3; padding: 0 3px; border-radius: 3px; } a { color: inherit; }
    .look { font-size: 14px; color: #3d474e; } .look b { color: #1c2328; }
    .lines { list-style: none; padding: 0; margin: 14px 0; display: grid; gap: 3px; } .lines li { padding: 2px 0 2px 10px; border-left: 3px solid #b9c5cb; }
    .state { float: right; font-size: 13px; color: #5b6770; }
    .lines .missing { border-color: #b4472e; } .lines .missing .state { color: #b4472e; } .lines .checked { border-color: #1c6a4c; } .lines .written { border-color: #1c2328; }
    table { border-collapse: collapse; width: 100%; } th, td { text-align: left; vertical-align: top; padding: 5px 10px 5px 0; border-top: 1px solid #d8e0e4; } th { width: 190px; font-weight: 600; font-size: 13.5px; color: #3d474e; }
    .flagged { font-size: 13px; font-weight: 600; color: #8a5a00; background: #fbefd2; padding: 2px 8px; border-radius: 999px; vertical-align: middle; } .flags { color: #8a5a00; }
    .auto { color: #1c6a4c; } .bad, li.bad { color: #b4472e; } i { color: #7b858c; }
    @media print { body { margin: 0; } h2 { break-before: page; } }
  </style></head><body>
    <h1>${esc(story.title ?? name)}</h1>
    <p><b>${esc(flat(story.author)) || "No author named"}</b></p>
    <p class="sub">Grading sheet for <code>stories/${esc(name)}/skeleton.yaml</code>. The script checks only that the parts are present and name each other correctly. Everything the student wrote is for you to judge, and so is each piece. ${base ? "A piece opens from its name." : "To open a piece from its name, open this sheet from the studio: choose Progress, then Open the grading sheet."}</p>
    ${r.stage === "final" ? "" : `<p class="sub">This story is set to ${r.stage.toUpperCase()}, and these are the checks of the final project.</p>`}
    ${r.problems.length ? `<h4>${r.problems.length} problem${r.problems.length > 1 ? "s" : ""} the script found</h4><ul>${r.problems.map((p) => `<li class="bad">${code(p.where)}: ${code(p.msg)}</li>`).join("")}</ul>` : `<p class="auto">${unwritten ? `The structure has no problems. ${unwritten} ${unwritten === 1 ? "line of the rubric is" : "lines of the rubric are"} not written yet.` : "The structure has no problems, and every line of the rubric is written."} That says nothing about whether the design is good.</p>`}
    ${notes.length ? `<h4>Notes, which are reminders and not problems</h4><ul class="sub">${notes.map((p) => `<li>${code(p.where)}: ${code(p.msg)}</li>`).join("")}</ul>` : ""}
    <h2>Pieces</h2>
    <p>${pieces.map((p) => `${pieceLink(p.id)}${r.pages[p.id] ? "" : ` <span class="bad">(no file)</span>`}`).join(", ") || "<i>none</i>"}</p>
    ${r.rubric.map(section).join("")}
    ${aesthetics}
  </body></html>`;
}
