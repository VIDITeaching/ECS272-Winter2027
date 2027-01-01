# Homebuyer adaptation design

**ECS 272 final project example · Design proposal · December 31, 2026**

This plan accompanies the [storyboard](README.md) and reflects the [human revisions through Round 8](REVISION_LOG.md). It describes the Homebuyer route. The News Reader route will have its own design review. Proposed behaviors below have not been implemented as part of this document.

## What every reader should learn

The same budget can open up different possibilities in New York and San Francisco. Floor area, room counts, and construction year change which homes qualify. A useful outcome is understanding those trade-offs, even if the reader saves nothing. The [492-home teaching sample](data/README.md) cannot establish current availability or citywide market conditions.

The two routes serve distinct goals. Homebuyers explore personal choices. News readers follow an investigation into a price difference. Choosing a route is the starting point. The teaching question is **what should a later piece do differently because of something this reader did earlier?**

## Current experience

| Earlier input | Existing response |
| --- | --- |
| H2 budget | H3 highlights affordable homes and reports city counts. |
| Budget, area, bedrooms, and bathrooms | H5–H7 carry the criteria forward and show remaining choices. |
| Requirements at H7 | H8 calculates gains from compromises. Everyone currently passes through H8. |
| Changes at H8 | H9 carries the updated criteria into construction-year exploration. |
| H9 year range | H10 shows eligible homes. The initial comparison axis defaults to Year Built on a fresh visit. |
| H10 bookmarks | H11 is optional. One saved home is compared with eligible alternatives. Multiple saved homes are compared with one another. |
| Final criteria and bookmarks | H12 animates a personal summary without requiring a winner. |

The existing cross-piece behavior already illustrates adaptation beyond route selection. The proposed additions make sequencing and exploration history easier to demonstrate.

## Proposed route

    H0–H2  Opening, cities, budget
       ↓
    H3     Affordability → optional price context → return
       ↓
    H4–H6  Living space and room requirements
       ↓
    H7     How many homes remain?
       ├─ None → H8 first, with a way to continue
       ├─ Few  → offer H8 or continue
       └─ Many → continue, with H8 available on request
       ↓
    H9     Construction year
       ↓
    H10    Explore homes with a relevant starting axis
       ├─ No bookmarks → H12
       ├─ One bookmark → optionally visit H11 for context
       └─ Several bookmarks → optionally visit H11 for comparison
       ↓
    H12    Personal summary

Back should follow the actual reading path. Preserve the source scene, brush, selections, focus, and bookmarks after a side visit. Next must remain usable without answering an optional question.

## Proposal table for students

| Reader information | Proposed adaptation | Design rationale |
| --- | --- | --- |
| Budget entered at H2 | H3 highlights affordable homes and adapts the takeaway to the eligible share. | Explain what the budget means in this sample. |
| Housing requirements | Retain the criteria in later charts and counts. | Keep comparisons relevant to the reader. |
| Few or no matches at H7 | Prioritize H8 and show the effect of relaxing one constraint at a time. | Help identify what limits the options. |
| Many matches at H7 | Continue to H9 with H8 available on request. | Avoid interrupting readers who have enough options. |
| Repeated exploration of an attribute | Open H10 with that attribute on the horizontal axis. | Connect the next view to an earlier question. |
| Interest in unit price | Offer a short explanation of unit price versus total price. | Explain a potentially confusing comparison in context. |
| A saved home no longer qualifies | Explain which changed requirements exclude it. | Make the consequences of revisions visible. |
| One saved home | Offer comparison with other eligible homes. | Give the reader a meaningful reference group. |
| Multiple saved homes | Offer coordinated comparisons among favorites. | Reveal trade-offs without forcing a winner. |
| Earlier choices and revisions | Revisit one consequential change in H12. | Link the final finding to the reader's journey. |

## Six design decisions

### A1. H2 → H3 · Interpret the budget

Keep the existing highlights. Choose a short takeaway from actual eligible counts and shares, with city denominators visible. For few matches, explain scarcity within the sample. For mixed results, compare the cities. For many matches, lead into space and room preferences. A default value is not evidence of a declared budget. Use neutral language until the reader confirms or edits it.

### A2. H7 → H8 or H9 · Decide when a compromise helps

Make H8 conditional as shown above. Define and test the boundary between few and many before deployment. Keep the fallback route through H8 until that boundary is chosen. Recompute suggestions from the reader's current criteria. Add bathrooms to the available suggestions. Preserve the existing manual controls and explicit reset.

**Worked example.** Start with a $1.5 million ceiling, at least 1,000 sq ft, two bedrooms, two bathrooms, and no year restriction. Change one condition at a time from the same starting point.

| Scenario | NY | SF | Total | Additional homes |
| --- | ---: | ---: | ---: | ---: |
| Original | 10 | 91 | 101 | — |
| Raise budget by $100,000 | 12 | 100 | 112 | 11 |
| Accept 200 fewer sq ft | 14 | 99 | 113 | 12 |
| Require one fewer bedroom | 10 | 92 | 102 | 1 |
| Require one fewer bathroom | 16 | 123 | 139 | 38 |

The bathroom change recovers the most homes in this example. Only the reader can decide whether that compromise is acceptable. Never add independent gains together. Recalculate combined changes from the rows.

### A3. H5, H6, H8, H9 → H10 · Choose a starting view

This is the main classroom demonstration of interaction provenance. Record deliberate exploration separately from final selections. Count a completed slider adjustment once. Ignore animation events, incidental hovers, and intermediate values during dragging.

| Earlier activity | Candidate H10 axis |
| --- | --- |
| Repeated floor-area comparisons | Floor Area |
| Repeated bedroom or bathroom comparisons | Beds and Baths |
| Repeated construction-year comparisons | Year Built |
| Explicit exploration of unit price | Price per Square Foot |
| Weak, missing, or tied evidence | Year Built, the original default |

A first rule to test is to promote the single most frequently explored attribute after at least two deliberate comparisons. Treat this as a design hypothesis. Apply it on first entry only. Preserve a manual axis choice on return. Explain the suggestion in a short sentence and leave every axis available. The rule changes presentation without changing eligibility.

**Live demo.** Use two fresh sessions with the worked example above. Both readers finish with 101 matches, no year restriction, and no bookmarks.

| | Reader A | Reader B |
| --- | --- | --- |
| Earlier exploration | Tries several areas and returns to 1,000 sq ft | Tries several year ranges and resets to No preference |
| H10 opens on | Floor Area | Year Built |
| What stays the same | All 101 eligible homes | All 101 eligible homes |

Keep the other interactions identical. Show the class why each view appeared. Switch both readers to the same axis to verify that the underlying homes are identical. A third reader who goes straight through gets the default view.

### A4. Offer supporting evidence in context

Keep the Homebuyer footer free of a global More Questions menu. Reuse authored pieces through a single invitation beside the relevant finding. Existing questions provide the content. The proposed adaptation changes when to surface it.

| Signal | Optional visit |
| --- | --- |
| Comparing unit price with total price | O3 · How can the cheaper home cost more? |
| Exploring several construction periods | O2 · Does building age change the picture? |
| A previously saved home falls outside revised criteria | O4 · Which requirement ruled this out? |
| Repeated interest in the overall city price gap | Borrow the News Reader comparison of averages, medians, and expensive homes. |

Label any switch from the reader's subset to the full sample. Do not repeat a dismissed invitation. Keep evidence accessible through the relevant scene even when the signal is absent.

### A5. H10 → H11 · Adapt the comparison group

Retain the existing optional comparison. Zero bookmarks require no detour. One bookmark calls for a distribution of eligible alternatives. Several call for coordinated, independent dot plots of favorites. Explicitly identify saved homes outside the current criteria. Readers can return to exploration or finish without choosing one property.

### A6. H12 · Recall a meaningful change

Keep the animated summary. Add at most one observation supported by the actual history. If a reader relaxed only the area requirement in the worked example, say “Accepting 200 fewer square feet opened up 12 additional possibilities.” If several conditions changed together, report the combined difference. Distinguish temporary experiments from retained changes.

“All three homes you saved are in San Francisco” describes evidence. Claiming that the reader prefers San Francisco goes beyond it. If nothing qualifies, explain the sample limit and offer a return to trade-offs. If no history is available, summarize current criteria only.

## Teaching and rollout

1. Show how explicit input changes H3. Strengthen the takeaway while preserving the existing chart.
2. Demonstrate conditional sequencing at H7. Test zero, few, and many matches, including Back and revised requirements.
3. Demonstrate provenance at H10 using the two sessions above. Test ties, manual overrides, and insufficient evidence.
4. Use the existing H11 to teach reference groups. Test zero, one, and multiple bookmarks.
5. Extend H12 with one verified comparison. Add two or three contextual invitations after the main route reads smoothly.

For an optional **Show Adaptation Design** teaching view, reveal the earlier action, author-defined rule, default view, adapted view, and rationale. Let students compare both views and inspect the route they actually followed. Keep this separate from the ordinary reader experience and from the AI-made versus human-revision comparison.

These examples can use deterministic rules. The three teaching levels are explicit preferences, conditional storytelling, and interaction history. They are not additional grading requirements.

**Optional agentic extension.** An agent could select from authored pieces, interpret a question, or choose among approved chart parameters. Keep eligibility, counts, and comparisons in deterministic code. Require a valid return path, respect explicit choices, and fall back to the authored route when evidence is insufficient. Do not imply the data can answer questions about commute, neighborhood, or current availability.
