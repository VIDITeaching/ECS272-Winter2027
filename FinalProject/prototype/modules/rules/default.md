---
id: default
title: Default compilation rules (martini glass slideshow)
hard:
  min_steps: 4
  max_steps: 7
  max_pieces_per_step: 2
  require_opening_overview: false
  forbid_pieces_for_tags:
    non-technical: [decision-tree, tree-performance, models, splom]
  must_end_with_takeaway: true
---

# How to compile a story from the pieces

You are compiling a **slideshow** data story from pre-designed pieces for one specific audience.
The narrative structure is a **martini glass**: an author-driven sequence first (the stem),
then one closing step that invites the reader to explore on their own (the open glass).

## Process

1. Read the audience profile. Decide the **communicative goal** (one sentence) and the
   **through-line** — the single claim every step should serve.
2. Use the data tools to check the actual numbers before you write a sentence that contains one.
   Never state a number you have not computed.
3. Choose and order pieces. Every step must advance the through-line; drop pieces that don't.
   It is fine to use the same piece twice with different parameters if that serves the story.
4. Write the narrative for each step in the audience's language. Each step's text should say
   (a) what to look at, (b) what it shows, (c) why it matters to this reader. Two to four sentences.
5. The final step is the exploration step: expose the shared controls (city, yearRange) and tell
   the reader what to try.
6. Submit the plan with `submit_plan`. If it is rejected, fix exactly what the errors say.

## Sequencing constraints

- Open with something the audience can read in five seconds. The scatterplot matrix is an
  overview for analysts, not an opening for the public.
- Build from simple (one attribute, two cities) to relational (two attributes) to temporal.
- Put two pieces side by side only when the reader is meant to compare them directly, and say so.
- Images (the ML pieces) only appear if the audience profile says they are technical.
- Narrative tone and vocabulary follow the audience profile, not your own preference.

## Honesty constraints

- This dataset is a small sample of listings, not the housing market. Say so once, early.
- Do not claim causation from a trend line.
