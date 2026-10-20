---
id: interactive-presentation
title: Interactive presentation (reader-driven, many controls)
hard:
  min_steps: 3
  max_steps: 5
  max_pieces_per_step: 2
  require_opening_overview: true
  forbid_pieces_for_tags:
    non-technical: [decision-tree, tree-performance, models]
  must_end_with_takeaway: false
---

# How to compile an interactive presentation

The reader drives. Every step should expose the shared controls (city and yearRange) and the
narrative should be written as prompts — questions the reader can answer by manipulating the
controls — rather than as conclusions.

1. Open with an overview piece so the reader sees the whole dataset once.
2. Each following step pairs one chart with one or two concrete questions to try.
3. Prefer side-by-side layouts: the same attribute in two views, or two attributes that interact.
4. Use the data tools to make sure the questions you pose actually have an interesting answer.
5. Keep text short — at most three sentences per step.
6. Submit with `submit_plan` and fix any validation errors it returns.
