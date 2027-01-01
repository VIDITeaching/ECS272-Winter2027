// What this reader has done in the investigation, kept for the reading session. The hub, the branch
// scenes and the summary read from it. Nothing here guesses at interests or reorders anything.
const KEY = "housing-story.news.v1";
export const BRANCHES = ["age", "rooms", "ground"];

const blank = () => ({ open: null, seen: {}, visits: [], comparisons: [] });
let state = blank();
try { state = { ...blank(), ...JSON.parse(sessionStorage.getItem(KEY) ?? "{}") }; } catch { /* Start fresh. */ }
const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(state)); } catch { /* Private windows may refuse. */ } };

export const journey = {
  get state() { return state; },
  // The order the hub lists its questions. One place to change if ordering ever adapts.
  sequence: () => BRANCHES,
  // Only one branch sits in the page at a time, between the hub and the summary.
  open(branch) { state.open = branch; save(); },
  enter(branch, from) { state.open = branch; state.visits.push({ branch, from, at: Date.now(), done: false }); save(); },
  saw(id, branch, last) {
    state.seen[id] = true;
    if (last) { const v = state.visits.findLast((x) => x.branch === branch); if (v) v.done = true; }
    save();
  },
  has: (...ids) => ids.some((id) => state.seen[id]),
  started: (branch) => state.visits.some((v) => v.branch === branch),
  done: (branch) => state.visits.some((v) => v.branch === branch && v.done),
  // Branches in the order they were first opened.
  order: () => [...new Set(state.visits.map((v) => v.branch))],
  // A comparison the reader set up on purpose. The newest one per branch is last.
  compare(branch, values) { state.comparisons = state.comparisons.filter((c) => JSON.stringify([c.branch, c.values]) !== JSON.stringify([branch, values])); state.comparisons.push({ branch, values, at: Date.now() }); save(); },
  chosen: (branch) => state.comparisons.findLast((c) => c.branch === branch)?.values ?? null,
};
