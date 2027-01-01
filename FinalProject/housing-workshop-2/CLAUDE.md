# Build the animated housing stories

Work in this folder on the testing branch. Read [README.md](README.md) for the English scripts, data definitions, and story order. Implement the working interactive experience here. Leave the original Studio, its stories, and the main checkout unchanged.

## Start with the motion reference

Before coding, extract [Route-A.zip](reference/Route-A.zip) into a temporary directory. Keep both HTML files together. Serve that directory locally, open Route-A/index.html and click Compare destinations. Watch the transition into compare.html, then interact with the chart. Inspect both files for layout, animation timing, and responsive behavior. Treat the archive as a visual reference only. Use the housing data and narrative from the README.

**Animated transitions are required for acceptance.** Build the movement into the first working sequence. A collection of static pages, a loading animation, or a crossfade between unrelated charts will fail this requirement.

## Art direction

- Match Route A's spacious white canvas, left narrative column, large aligned chart on the right, understated captions, and fixed bottom progress rail. Use Georgia regular headlines (about 52px desktop), Inter or system body text (17px, 1.65 line height), and 14px captions. Stack the chart and copy on narrow screens. Reserve room for the rail.
- Let openings and text-only pauses fill the stage. Give the data room to move. Keep the chart frame aligned across adjacent chart scenes. Avoid dashboard tiles and decorative panels.
- Use NY #174883 and SF #449C2E. Reserve #C05A37 for highlights, thresholds, and selection rings. Keep the city fill under each ring. Replace the old SF red when adapting existing charts.

## Motion contract

1. Keep one persistent mark per CSV row. Assign a stable ID before sorting or filtering. Animate the same marks from their current positions to the next layout. Interpolate position, radius, opacity, axes, and reference lines as appropriate. Keep filtered homes available for reversal. Never randomly reseed their positions between scenes.
2. Follow the reference's progressive reveal. Bring in the headline, individual paragraphs, controls, and action in reading order. Use a gentle rise and fade over about 580 ms with cubic-bezier(.2,.7,.2,1). For a long introduction, start beats around 0, 480, 980, 1640, and 2050 ms. Adapt to the actual copy. Keep short scenes brisk. On exit, lift the outgoing copy about 14px over 360 ms and fade it over 240 ms.
3. Animate chart changes while the prose changes. Use roughly 300 ms for filter feedback, 350–500 ms for annotation reveals, and 600–900 ms for major rearrangements. Introduce labels once the related marks settle. Animate the bottom rail over about 750 ms according to route position. Optional visits keep their parent's progress.
4. Support Back, rapid navigation, and scroll reversal. Interrupt from the current visual state and cancel obsolete timers. Avoid blank frames, layout jumps, duplicate marks, and delayed text from previous scenes. Never force readers to wait for animation. Reveal focused controls immediately.
5. Honor prefers-reduced-motion. Disable drift, stagger, and travel while preserving all content, focus, selections, and final chart states.

## Build order

- First build H0–H3 as a working sequence. Animate 492 drifting homes into two labeled clusters (224 NY, 268 SF), recede behind the budget question, then settle into price distributions. Fade unaffordable dots and update counts as the slider moves. Compare this sequence with Route A in a browser before continuing.
- Finish H4–H11. Carry the same dots through the size scatterplot, bedroom groups, constraint reveal, and reversible trade-offs. Expand candidates into linked cards. Preserve bookmarks. In the closing scene return to the opening field and transform only the chosen dot into a house.
- Build N0–N12 as a scroll-driven visual essay. Pin the chart during related scenes. Animate outliers leaving and returning, means changing to medians, the size brush expanding into bands, and dots rising to their recorded elevations. Do not invent geographic positions. Keep every published finding accessible without interaction.
- Reuse the components in the README. Add the cross-route visits and O1–O6 through explicit question links and a More questions menu. Restore the exact source view on return. Defer automatic recommendations, provenance tracking, and adaptation logic. Both routes must work independently.
- Use data/housing.csv (rebuild it with data/clean.mjs, see data/README.md) and inspect neighboring pieces for reusable logic. Compute metrics from the data. Keep the reference archive unchanged. Provide local launch instructions and direct entry points for both routes.

## Verify before handing off

Run the experience in a browser. Check the complete routes on desktop and a narrow viewport. Watch real transitions during forward and backward navigation. Static screenshots alone cannot verify motion.

- Check H0 → H1 → H2 → H3, H5 → H6, H10 → H11, N1 → N2, and N7 → N8 for object continuity, text pacing, and progress alignment.
- Check rapid Next/Back, reverse scrolling, keyboard navigation, reduced motion, empty filters, and returning from an optional piece with state intact.
- Verify the sample counts and reported medians against the README. Check for console errors, clipped labels, and controls hidden behind the rail.
- Include a short screen recording of the opening sequence and a chart-to-chart transition if recording is available. Report what was tested and any remaining motion or data issues.

## Version boundary

Never edit ai-made/. It preserves the original runtime from housing-ai-made-v1. Apply revisions to the working files at this folder root. Keep compare.html and stable scene IDs working across revisions.
