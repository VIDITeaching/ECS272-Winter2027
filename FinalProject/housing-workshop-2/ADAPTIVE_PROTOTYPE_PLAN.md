# Two Cities, Two Housing Stories · Adaptive prototype v1

**Colleague review and implementation brief · ECS 272 · Planning only**

Use the current human revision through Round 16 as the baseline. Preserve it for [Workshop 2](WORKSHOP_2.md). Build the future prototype separately. The [earlier Homebuyer plan](ADAPTATION_DESIGN.md) contains additional ideas. This brief selects a smaller first release for both stories. The three levels below are a teaching framework, not grading tiers.

## What colleagues should be able to see

A reader's earlier actions can change the comparison, the next scene, or the evidence recalled later. The author can explain each change. The strongest demonstration holds the final criteria constant while varying the exploration history. The story must still work for a reader who simply presses Next.

| Level | Information retained | Homebuyer example | News Reader example |
| --- | --- | --- | --- |
| 1 · Explicit input | A value the reader chose | H2 budget changes H3 eligibility | N5 size selection becomes a labeled reference in N6 |
| 2 · Conditional storytelling | A result computed from the current state | H7 match count changes the default path. H11 changes the comparison group. | N8 includes evidence from the investigations the reader actually saw. |
| 3 · Interaction provenance | A sequence of deliberate actions, including choices later undone | H10 starts on a different axis for two readers with identical criteria. | N7 can suggest Rooms after a reader tried and then cleared the two-bedroom comparison. |

These are different design questions. What did the reader specify? What does that imply for the next step? What did the reader explore along the way?

## Baseline and boundaries

- Homebuyer already carries constraints forward, supports optional H11 comparisons, and personalizes H12. H8 is currently on the main path. H10 starts on Year Built for a fresh session.
- News Reader already has an N7 hub, three optional branches, and an N8 synthesis. Its journey record tracks visits, seen scenes, branch completion, and chosen comparisons. The question order is fixed. N5 currently resets its window on departure.
- Keep the existing working CSV, city colors, golden highlights, editorial layouts, keyboard controls, reduced-motion support, and animated dot continuity. Preserve the Homebuyer footer without a More Questions menu.
- Keep the workshop revision, original AI-made files, comparison toggle, and Studio untouched. Do not add an agent, automatic cross-route switching, analytics backend, or required questionnaire. A reader can switch stories explicitly.
- All thresholds in this proposal are testable author choices. Compute every count and claim from the current sample. Explain the scope of each comparison. Do not infer a reader's financial circumstances, family status, or intent from interaction traces.

## Author rules · Homebuyer

| ID and status | Reader information | Proposed response and default | Why |
| --- | --- | --- | --- |
| H-A · L1 · retain | H2 accepted budget | H3 shows the price threshold and eligible counts for each city. Label an untouched example budget as a default until accepted. | Give money a visible consequence. |
| H-B · L2 · new | Number of eligible homes at H7 | With 0–10 matches, Next opens H8 and offers a visible skip. With 11 or more, Next opens H9 and offers an optional H8 visit. | Spend more time on trade-offs when options are scarce. |
| H-C · L2 · extend | Criteria at H8 entry | Show the gain from each feasible change. Include one fewer bathroom alongside budget, area, and bedrooms. Explain the largest gain without applying it. | Reveal which criterion limits options. |
| H-D · L3 · new | Completed comparisons in H5, H6, and H9 | On first H10 entry, open the axis with the strongest repeated exploration signal. Default to Year Built. | Resume a line of inquiry without changing which homes qualify. |
| H-E · L2 · retain | Number of saved homes at H10 | Next goes to H12. At zero saves hide comparison. At one offer H11 against eligible alternatives. At two or more offer H11 among favorites. | Adjust the reference group without forcing a decision. |
| H-F · L2 · retain | Current criteria and bookmarks | H12 shows the actual eligible counts and saved homes, including any outside current criteria. A meaningful ending remains available with no bookmarks or matches. | Give every reader a complete ending. |

**H-B and H-C.** Capture the H7 decision on entry. Never move a reader out of H8 as they experiment. H8 leads to H9. If H8 was skipped, Back from H9 returns to H7. With zero matches at H9, provide a direct path to revise the active constraints. For combined changes, recompute from rows. Do not sum overlapping gains. Preserve the existing undo behavior.

**H-D.** Count distinct committed floor-area settings at H5, distinct bedroom/bathroom pairs at H6, and distinct year ranges at H9. Group the room pair as one attribute. Ignore initial values, duplicate events, hover, canceled drags, slider ticks during one drag, and automatic changes. Restoring defaults does not erase earlier exploration. A single tap of No preference does not count as a comparison. For v1, price per square foot stays manually selectable.

A unique leader needs at least two distinct non-default settings. A tie or insufficient history uses Year Built. At H10, show a quiet reason such as “You tried three minimum sizes. Start by comparing floor area.” A manual axis choice wins and persists on return. No automatic refocusing after entry.

## Author rules · News Reader

| ID and status | Reader information | Proposed response and default | Why |
| --- | --- | --- | --- |
| N-A · L1 · new | Last explicit N5 size window and two-bedroom setting | N6 acknowledges the exact comparison before revealing the authored size bands. Without a selection, retain the ordinary overview. | Connect a personal comparison to the wider finding. |
| N-B · L3 · new | The reader deliberately enabled the N5 two-bedroom comparison, even if later cleared | At N7, gently recommend Rooms once. Leave all three questions in stable order. No history means no recommendation. | Offer a relevant investigation without guessing why they looked. |
| N-C · L2 · retain | Unvisited, started, or completed branches | At N7 show a question, a resume action, or a short finding respectively. Always allow another question or direct synthesis. | Give readers orientation without assigning homework. |
| N-D · L2/L3 · refine | Evidence seen, order of exploration, and last committed A2 or B2 comparison | N8 begins with the shared size finding, then reviews only evidence seen, in first-visit order. No branches yields a concise size-only synthesis. | Make the conclusion faithful to each reading path. |
| N-E · L1 · refine | Manual room or era parameters | Carry the selected comparison through B3 or A3, the hub takeaway, and N8. Label any return to an authored reference explicitly. | Avoid switching the question underneath the reader. |

**N-A.** Capture state before N5 clears its controls. If the range matches a displayed band and filters match, briefly outline that band. If the range overlaps bands or uses a room restriction, show the exact interval, filter, counts, and result in a separate annotation. Then explicitly broaden to all homes in the fixed bands. Do not snap the reader's result to a nearby band. Suppress unsupported comparisons and retain the original overview. Reserve yellow for the gap.

**N-B.** Example invitation — “You tried comparing two-bedroom homes. Want to see what changes when bathrooms match too?” Dismissal, prior branch entry, or completion suppresses the invitation. Leaving the filter off must leave it off. Do not promote Age or Geography without corresponding evidence. All three remain accessible. No branch opens automatically.

**N-D and N-E.** Separate visiting a scene from completing a branch. A preview at the hub does not count. If a reader leaves halfway through, summarize only findings actually reached. Recalculate for the chosen groups even if the gap shrinks, disappears, or reverses. For comparisons requiring at least ten homes per city, explain when a group is too small and offer a clearly labeled reference example. Never silently replace a result because it differs from the author's expectation. In N9 everyone returns to the limits of the evidence.

## Route diagram brief for Claude

Create a colleague-facing route diagram with two aligned lanes and a small legend. Deliver an editable source and an SVG that can be read independently of the prototype. A one-page overview plus two detail panels is fine. Use English titles and the rule IDs above. Show the logic that ships, and clearly label any planned-only rule.

**Nodes and connections**

- Start with the reader's question. The two entry choices are “What could I afford?” and “What might explain the price gap?” Keep route selection separate from adaptation.
- Homebuyer spine — H0–H2 welcome and budget, H3 affordability, H4–H6 preferences, H7 match count, H9 year built, H10 exploration, H12 personal close. Place H8 between H7 and H9 on the conditional path. Label both count conditions and optional overrides. Show H11 as an optional visit from H10, with one versus multiple favorites, return to H10 or continue to H12.
- News spine — N0–N4 price and size, N5 comparison window, N6 size bands, N7 investigation hub, N8 synthesis, N9 closing. Draw N7’s three branches as Age A1–A3, Rooms B1–B3, and Geography C1–C4 including C2b. Show return to N7, continuation to N8, and N7 directly to N8.
- Include a small H10 inset with identical final criteria and two different starting axes. Include an N7 inset with the same unchecked box and two different invitation states. These are changes within a piece, not additional destinations.

**Legend and reading order**

- Solid arrows represent navigation. Diamonds show system decisions with explicit conditions. Dashed arrows carry earlier information to a later piece. Label reader-controlled visits and return paths. Use a badge for an in-place change or recommendation.
- Use L1/L2/L3 text labels and the rule IDs. Distinguish existing and proposed behavior with words or border styles. Keep NY blue and SF green reserved for cities in chart examples. Use a neutral diagram palette and amber emphasis. Ensure the diagram works in grayscale.
- Never draw a recommendation as a forced transition. Show default behavior, manual overrides, and the shared ending for both stories. Keep the overview readable without the code or this document.

## Five-minute colleague walkthrough

1. **0:00–0:45 · Explicit input.** Enter a budget at H2. Show the affordable subset in H3. Ask which information moved from one scene to another.
2. **0:45–1:45 · Conditional path.** Use at least 1,000 sq ft, two bedrooms, two bathrooms, and no year restriction. At $500,000 the current file yields 2 matches. At $1,500,000 it yields 101. H7 should prioritize H8 for the first reader and H9 for the second. Show that each can override the default.
3. **1:45–3:00 · Same result, different history.** Use two fresh sessions at $1,500,000. Reader A tries 800, 900, 1,100, 1,200, then 1,000 sq ft. Reader B goes straight to 1,000, tries five different year ranges, then clears them. Give both the same room choices using the same sequence, with no extra room experiments. Both end with 101 homes. A should open H10 on Floor Area and B on Year Built. Show the explanations and manually choose the same axis to verify identical eligibility.
4. **3:00–4:15 · Same filter, different invitation.** In N5, one reader turns Only two-bedroom homes on and back off. Another never enables it. Both leave the original window unchanged. N6 should agree. Only the first reader sees the Rooms invitation at N7. Skip all branches in one run and explore Rooms in the other.
5. **4:15–5:00 · Synthesis.** Compare both N8 summaries, then show the shared N9 ending. Ask colleagues which adaptations helped, which felt intrusive, and what they would want to override.

## Prototype handoff and checks

Give colleagues a separate preview URL, an easy way to start a fresh session, and optional links to replay the paired demonstrations. Clearly label simulated histories. Keep the ordinary reader experience free of instructor controls. An optional “Why this view?” note may show the prior action, applied rule, default, and actual result.

Use isolated session state for the prototype. Preserve choices on Back and when returning from a side visit. Reset clears only the prototype history. Store only what the rules need. Test the 0, 10, and 11 match boundaries, ties, manual overrides, narrow screens, keyboard navigation, reduced motion, interrupted branches, and repeated visits. Confirm that the diagram agrees with the observed paths.

**Future work.** Recommending additional branches, cross-route suggestions, and agentic adaptation can wait. The first review should establish whether these three levels help readers follow the story and whether another instructor can explain the rules.

