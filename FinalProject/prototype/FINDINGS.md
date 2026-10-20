# Feasibility findings — agentic data storyteller

Run on 2026-10-20 against the ECS272 workshop housing pieces, with
`claude-opus-5-5` as the planning model. 15 live runs: 3 audiences × 3 freedom
levels under the default (martini glass) rules, 3 audiences under the
interactive-presentation rules, and 3 runs with a free-text reader request.
Every plan is saved in `modules/plans/` and loads in the UI.

## Verdict

Feasible, and not hard. The agent part is ~150 lines (`server/agent/`). The
work — and the thing worth grading — is in the three authored modules.

| | |
|---|---|
| Success rate | 15 / 15 plans accepted; 1 validator rejection total (plan sent as a JSON string, now handled) |
| Latency | 22–44 s per story |
| Tokens | ~16–28k in, ~2–5k out per story |
| Cost | ≈ $0.10–0.20 per story at Opus 5.5 rates; a Sonnet/Haiku-class model would be cents |
| Data-tool calls | 6–10 per story; the agent checked numbers before writing them, unprompted beyond the rules text |

## What worked

**Personalization is real, not cosmetic.** Same pieces, same rules, three
audiences gave three different stories: the home buyer gets price/sqft → size
→ bedrooms → age, in second person with round numbers; the journalist gets a
headline number first, exact medians, a "long tail" angle, and a fact-check
step; the ML instructor gets features → visible class separation → tree →
model comparison, with a deliberately weak feature (sqft) as a teaching
contrast. The forbidden-piece rule for non-technical audiences held in every
run.

**Rules switching changes structure, not just wording.** Under
interactive-presentation, every run opened with the SPLOM (as required),
exposed controls on every step, and wrote the narrative as questions to try.
Under the default rules none did.

**Numbers were grounded.** Every figure I spot-checked against the data tools
was correct (NY median $1,416/sqft vs SF $768; post-2000 NY $1,987 vs SF
$928; 82 vs 22 three-bedroom listings). The contrast: a plan I wrote by hand
from memory got the two cities backwards. Tool-grounded numbers are the
single biggest quality lever and should be a hard rule in the template.

**Free-text requests work.** "Older homes before 1950, two kids" produced a
story filtered to pre-1950 homes and centered on 3+ bedroom counts, with
side-by-side SF/NY heatmaps as the closing comparison.

## Failure modes found

1. **Missing initial view state (fixed).** The first request run wrote "each
   square is one home built before 1950" but the plan had no way to open the
   step pre-filtered, so the slide contradicted its text. Added a per-step
   `view` field (prompt + validator + client); the rerun set it on all five
   steps. Lesson for the template: whatever the narrative can describe, the
   plan schema must be able to express, or the agent will describe things the
   renderer can't show.

2. **Image pieces are a blind spot.** The agent cannot see the three PNGs; it
   only has the catalog's one-line `shows`. One ML plan said the performance
   image "shows held-out results", which it may not. Either describe image
   pieces thoroughly in the catalog or let the agent view them (vision input).

3. **`generate` is a trap.** At the `generate` level the agent never generated
   a chart unprompted in 3 runs — the pre-designed pieces were always enough.
   When forced by a request, it emitted a valid Vega-Lite faceted histogram
   that rendered, but a $27.5M outlier squashed it into a sliver and it used
   Vega's default colors instead of the story's NY/SF palette. The agent can't
   see its output, so it can't catch layout problems. Allowing generation
   buys little and costs the consistency the pieces give you.

4. **`select` wastes pieces.** At the `select` level the agent repeatedly
   omitted `city-ticks` because "by default it shows elevation" — a piece it
   used well at `parameterize`. Pure selection is too blunt for a catalog
   whose pieces are templates.

5. **Minor:** statistics vocabulary leaks (median → "typical" was handled
   well; one journalist run said "interquartile ranges"). Dollar figures for
   3+ bed NY homes varied between runs ($5M vs $6.5M), depending on whether
   the agent quoted median or mean — the tool returns both; a rule should say
   which to use.

## Recommendation on freedom level

**`parameterize`** is the sweet spot and should be the project default: pieces
stay consistent and pre-designed, but the agent can repurpose a chart for the
audience (SPLOM trimmed to 3 dimensions for a buyer, to 5 for the ML class).
Offer `generate` as an optional stretch with explicit discussion of why it is
risky; drop `select` or use it only as a baseline.

## What the student template needs

The prototype's layout already is the template. What a student authors:

1. **Pieces catalog** (`modules/pieces/<id>/catalog.json`) — for each piece:
   what it *shows* (in words the agent reasons with), its param schema, and
   whether it is suitable for which audiences. This is where students apply
   what they learned about chart semantics. The renderers themselves can be
   copied from HW output.
2. **Rules** (`modules/rules/<id>.md`) — prose instructions plus a YAML block
   of hard constraints. This is the core deliverable: communicative goal,
   through-line discipline, sequencing (simple → relational → temporal),
   honesty rules (sample caveat, no causation), when to use side-by-side.
3. **Audiences** (`modules/audiences/<id>.json`) — background, wants, avoid,
   tone, tags that the rules key on.
4. **Data tools** — probably provided, not authored; but students should be
   required to use them in the rules ("never state a number you have not
   computed") and the grader can check the trace for it.

Grading hooks the prototype already exposes: the accepted plan JSON, the
`omitted` list with reasons, the `rationale`, and the full tool-call trace.
A rubric can ask: did the rules force grounding? Did the forbidden-piece
constraints match the audience tags? Did the plan's through-line survive
across audiences? Did the student test a free-text request?

## Things not tested

- The OpenAI-compatible provider (no key). The adapter exists; students on
  other models will hit the tool-calling format differences first.
- Smaller/cheaper models. Opus 5.5 never needed a repair loop; a weaker model
  will, which is what the validator is for.
- Scale beyond 10 pieces. The catalog is sent in full in the system prompt
  (~5k tokens); 50 pieces would still fit but a retrieval step would be wiser.
