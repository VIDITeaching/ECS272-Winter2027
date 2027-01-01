# Claude implementation prompt · Adaptive housing stories

Please implement all three parts of the ECS 272 adaptive visual storytelling prototype. Deliver a working experience for a colleague demonstration, an interactive route diagram, and an instructor-facing Author Mode. This is an implementation request. Do not stop at a proposal or a static mockup.

## Start here

Work on the testing checkout at /Users/yhkuo/projects/ECS272-housing-provenance. Read FinalProject/housing-story/ADAPTIVE_PROTOTYPE_PLAN.md, especially the three-part delivery contract, followed by ADAPTATION_DESIGN.md, WORKSHOP_2.md, REVISION_LOG.md and RUNNING.md. Inspect the actual Round 16 implementation. Follow this brief and the updated plan over older storyboard or implementation notes.

Create FinalProject/housing-adaptive/ as a sibling working folder. Start from the Round 16 runtime in FinalProject/housing-workshop-2/ and copy the required HTML, CSS, JS, local data, attribution, and server into the new folder. If a prototype already exists, inspect and extend it without overwriting other work. Write only inside housing-adaptive/. Give it its own URL base, session storage namespace and local port, preferably 5275. Verify redirects, deep links, asset paths, and the server MIME types for diagrams and any new assets.

Preserve housing-workshop-2/, housing-story/, ai-made/, the version toggle, Studio, and main. The workshop copy must remain independently runnable for a blind critique and the AI-made vs. human revision reveal. Do not change the dataset, add external services, or require API keys. Keep the existing English editorial voice, stable home identities, animated transitions, accessible controls, and reduced-motion behavior.

## Part 1 — Two adaptive stories

Retain the Homebuyer and News Reader journeys. Preserve their different purposes. Every buyer can finish without saving or choosing a home. Every news reader can reach the conclusion without entering a branch.

Use a shared rule registry as the source of truth for story behavior, diagram labels and inspector explanations. Give each decision a stable rule ID, level, inputs, default outcome, condition, effective outcome, rationale and any override. Keep explicit selections, derived state, and committed exploration history distinct. Retain only relevant information locally for the current session. No AI agent is needed.

Implement these six rules and the supporting H-A, H-C, H-F and N-E behaviors in the plan.

1. R1 · Conditional sequencing. At H7, count matching homes. With 0–10, prioritize H8. With 11 or more, prioritize H9. Give both groups a visible alternative. Make the prominent action, keyboard navigation and Next agree. Track the path actually taken for Back. Recompute when revisiting H7, never interrupt H8 mid-experiment. Include one fewer bathroom as a feasible trade-off and calculate changes directly from current rows.
2. R2 · Provenance-driven encoding. At H10 first entry, compare distinct committed non-default area settings from H5, room pairs from H6 and year ranges from H9. A unique winner with at least two settings determines the initial axis. Use Year Built for ties or weak evidence. Record completed gestures, not slider ticks or duplicate events. Retain evidence even after a reset of a filter. Never change the eligible homes. Explain the initial view briefly and honor manual axis choices on return. Price per Square Foot stays available manually.
3. R3 · Optional comparison. Preserve H11 as an explicit choice. Zero saved homes hides it, one compares with eligible alternatives, and multiple saves compare favorites. Next from H10 always allows H12. Preserve all valid endings, including an empty result. Do not reintroduce a list, a table of listings, parallel coordinates, or a required final winner.
4. R4 · Contextual transition. Capture the last explicit N5 comparison before departure. At N6 acknowledge it, then expand into the authored comparison. Highlight an exact size band only if its population matches. For a crossing window or a two-bedroom subset, show its exact bounds, restriction and support separately. Handle missing or insufficient observations honestly. Keep the original overview for readers who made no selection.
5. R5 · Optional recommendation. If a reader deliberately enabled the N5 two-bedroom comparison, even briefly before disabling it, offer Rooms once at N7. State the observable reason. Keep all three choices in stable order. Do not change filters, navigate automatically or repeat a dismissed recommendation. Suppress it if Rooms was already entered. With no relevant history, present the neutral hub.
6. R6 · Evidence-aware synthesis. At N8 start with the common finding, then use evidence actually seen in first-visit order. Respect partial visits, custom room and era comparisons, and unsupported groups. Never silently substitute a more convenient result. A2/A3, B2/B3, N7 and N8 must agree about the reader's comparison. Preserve the shared N9 close and explain limits without causal overstatement.

Use the plan's O1–O6 and S1–S2 inventory. Consolidate shared questions into context-aware definitions wherever the learning objective matches. Carry origin, active filters, expected population, focus and return position into a side visit. Restore them on return unless the reader explicitly applied an edit. Preserve separate authored pieces for shared renderers with different questions. Do not restore the global More Questions menu.

## Part 2 — Interactive route diagram

This is a central teaching deliverable. A colleague should be able to explain both routes and their rules by looking at the diagram without reading source code.

Build an interactive overview with two clearly labeled narrative lanes and a shared library in the middle. Provide a standalone diagram URL, an editable graph definition, and a legible SVG export with a legend. Include a focused route or branch view when the full graph is too dense.

Encode two independent dimensions. Ownership is Homebuyer, News Reader, or shared. Availability is core, conditional, or optional for each entry. Use text and shapes as well as color. A shared piece can be core on one route and optional on the other. S1 should demonstrate this. O1 and O3 should demonstrate optional access from both routes. O4 and O5 are exclusive to their respective routes.

Show each shared definition once. Label origin-specific connectors, parameters and return behavior. For instance, O1 can open from H3, H5, N1 or N5 and returns to its caller. It must not appear to transport the reader to the other route. Mark renderer-only reuse separately from shared narrative content.

Show every core piece, H8, H11, both H11 comparison modes, the N7 bypass to N8, and all three expandable investigation branches A1–A3, B1–B3, C1–C4 including C2b. Each investigation can return to N7 or proceed to N8. Make optional visits visually distinct from forward detours.

Use solid arrows for movement, labeled diamonds for system decisions, dashed arrows for prior information, and an in-place badge for adapted text, encoding, or recommendations. Label R1–R6 and L1–L3. Show both R1 thresholds, the optional override, and R3 counts. Show R2 and R4 as modifications of existing nodes. R5 changes an invitation, not the route automatically. R6 combines seen evidence in the synthesis. Do not use the same edge style for all of these.

Allow readers to select a node or rule to isolate relevant connections. Show the source information, exact decision, fallback, and affected outcome. Distinguish the authored graph from the actual session trace. Make visited, current, skipped by rule, optional and available, and recommended states distinguishable. Do not count previews, diagram inspection, or unvisited recommendations as visits. Keep stage progress consistent with the route and avoid layout shifts when the current node changes.

Include two worked examples in the diagram detail view. H10 can show different axes for identical criteria. N7 can show different invitations for an identical unchecked box. Verify that all nodes and rules correspond to working behavior. Explicitly label any remaining planned feature.

## Part 3 — Author Mode

Reader Mode is the default. Provide a discreet, accessible way to open Author Mode without losing the current scene. Show the current piece, relevant reader state, committed actions, derived result, rule ID and level, author rationale, default behavior, adapted behavior and manual overrides. Plain English should lead. Keep technical details optional.

Link the inspector to the diagram in both directions. Selecting “View on diagram” should focus the relevant node and rule. A temporary default/adapted comparison must preserve the real reader state and route history. This control is independent of the AI-made versus human-revision toggle. Do not add or change that toggle.

Provide clearly labeled demonstration presets for the five-minute walkthrough in the plan. Run the same rules against replayed actions as for real readers. Never hard-code the final result of a preset. Isolate demonstration data from real reading sessions. Allow reset and return to the original session.

## Verification and handoff

Test the two ordinary routes and the Author Mode interactions in a browser. Verify the 0, 10 and 11 match boundaries with deterministic tests, plus manual overrides, reverse navigation, interruption and resumption, and zero, one and multiple favorites. Verify that five distinct area settings versus five year ranges can produce different H10 axes with the same 101 eligible homes. Verify that toggling two bedrooms on then off changes only the N7 recommendation compared with leaving it untouched. Test no branch, partial branch, all branches in different orders, and an unsupported custom comparison.

Check the diagram against the rule registry, including every shared return destination. Verify desktop and narrow screens, keyboard use, reduced motion, and a readable exported diagram. Ensure the source and workshop folders remain unchanged.

In housing-adaptive/, provide RUNNING.md, a five-minute demo guide, the editable diagram definition and SVG, rule tests, and a concise revision log. Start the preview and report direct local links to both stories, the diagram, and Author Mode. Explain what you tested and disclose any incomplete behavior. Do not publish externally.
