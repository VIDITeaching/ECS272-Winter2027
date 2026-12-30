# HW3: Alternative openings for a visual data story

In HW1, you defined an audience and question, created alternative visualizations, and critiqued what they communicated. In HW2, you identified the data pattern needed to answer a question and justified the visual encodings as a designer.

In this assignment, you will apply those methods to another dataset. You will create two alternative opening pieces for the same possible data story. Each piece should introduce the story to a different audience through a different opening question.

A story piece includes part of a narrative, a visualization, and the context needed to understand it. In the Story Studio, each piece is one web page file that holds its title, text, and visualization. An opening piece must give its audience a useful place to begin without relying on an earlier piece.

You may use AI for ideation, data exploration and analysis, writing, visualization code, critique, and revision. You remain responsible for all design decisions, analysis, and submitted work.

Your work will be evaluated primarily on the quality of the openings and the relationship among audience, question, data pattern, and visual encoding. Programming complexity and visual novelty are secondary.

## Before you start

You will have two things in HW3:

- [**The Story Studio**](../story-studio), a tool that runs on your own computer, and you'll do Steps 1 to 3 there. Each **piece** is a file in your story's folder, and the Studio saves what you write automatically. The HW3 tab in [Studio tutorial](STUDIO-TUTORIAL-HW3.md) shows how to install and use it.
- **One PDF.** Include your dataset notes, screenshots of both openings, the Step 3 design reflections for each opening, and your Step 4 responses.

See Step 5 for how to submit both.

## Step 0: Choose and understand your data

Choose a dataset from the following list. Do **not** reuse the dataset you used in HW1 and HW2.

- [Cost of Living Index](../data/cost_of_living.csv) ([dataset description and source](https://www.kaggle.com/datasets/naifnoor/global-cost-of-living-index-by-country-20182026))
- [Top 2000 TV Shows](../data/top_rated_2000webseries.csv) ([dataset description and source](https://www.kaggle.com/datasets/raveennimbiwal/top-rated-tv-shows-dataset-global-2025))
- [University Rankings](../data/qs_world_university_rankings_2025.csv) ([dataset description and source](https://www.kaggle.com/datasets/melissamonfared/qs-world-university-rankings-2025))

In your PDF:

- Name your dataset.
- List the fields you expect to use.
- Describe any processing needed.
- Discuss how additional data could give readers more context and enrich their experience of the story. You do not need to find such data in this assignment.

For example, suppose regional planners want to know which cities in their region gained the most residents over the past ten years. Your dataset includes annual population counts for each city, so you can compare how many residents each city gained. Records of births, deaths, and moves into and out of each city could help planners understand what drove those gains.

Step 0 describes the data as you expect to use it. If an opening later uses a different subset or processing, describe that in the opening's **Analysis tasks** in Step 1. You do not need to revise Step 0.

Create a new story in the Story Studio and add your dataset as described in the [Studio tutorial](STUDIO-TUTORIAL-HW3.md).

## Step 1: Define two alternative openings

Identify two meaningfully different audiences for the same possible data story. Define one opening question for each audience.

The audience difference should affect what the story shows first. Changing only the tone, terminology, or title is not enough. Audiences may differ in their goals, prior knowledge, or the evidence that matters to them.

For example, local residents may ask, "Which communities are most affected by this policy?" Policymakers may instead ask, "Has the policy changed the overall outcome?"

Complete the following Studio fields for each opening. Enter them under **Opening A** and **Opening B** before the pieces exist (see more in the [Studio tutorial](STUDIO-TUTORIAL-HW3.md)). These are alternative starting points, not consecutive pieces. In HW4, Opening A will start Route A and Opening B will start Route B.

- **Audience**: Who should this opening serve?
- **Opening question**: What one concrete question should the piece help this audience answer first?
- **Reasoning**: Why is this question a useful place for this audience to begin?
- **Analysis tasks**: What must be calculated, filtered, grouped, or compared to answer the question?
- **Data pattern**: What pattern in the resulting data would provide evidence for an answer?
- **Audience action**: What must the reader do in the visualization to recognize that pattern?

The two openings should not repeat the same evidence with different wording.

## Step 2: Create the two opening pieces


Create one **static web page** per opening (`.html`, `.jsx`, or `.tsx`). Save both files beside your data in the story's `pieces` folder. See the [Studio tutorial](STUDIO-TUTORIAL-HW3.md) to preview them. **Each opening must fit on one screen.**

### What a piece includes

Each piece should work as a complete opening page and include:

- a title that communicates the subject or main finding
- enough narrative context to orient its audience
- a visualization made from your data
- the labels, legends, annotations, and source information needed to interpret it

### Rules

Use these checks as you review each opening. No written answers are required.

- Can readers understand the title and story context without seeing the other opening? The opening piece should be self-contained.
- Do the text, annotations, and chart point to the same pattern? The narrative, annotations, and visualization communicate a consistent message.
- Are the source and necessary labels, legends, and annotations visible and legible, with no overlap or clipping?
- Do the two openings use typography, labels, and color consistently where they serve the same purpose?
- Keep both pieces static in HW3.

Use the housing example to see how an opening works. Choose a style that fits your own data and readers.

## Step 3: Document the visual design

Complete **Encodings** and **Visualization objective** in the Studio for each finished opening. In your PDF, write **1–2 design reflections per opening**.

### Encodings
For each important encoding, record the mark, the visual channel, and what it represents.

| Mark | Channel | What it represents |
| ---- | ------- | ------------------ |
| Bar  | Length  | Population count   |
| Bar  | Color   | Region             |

### Visualization objective

**Explain why your encodings help your audience see the pattern they need to answer the opening question.** In a short paragraph, describe what readers should compare or notice and how a specific feature of the chart makes that task easier.

Here is one example using the encodings above. Use your own wording.

> Regional planners want to know which cities in their region have the largest populations. Color helps them pick out cities in their region. Because all bars start at zero on the same scale, planners can compare their endpoints to spot the largest cities and see how far ahead they are.

### Design reflections (PDF)

Write **1–2 short reflections for Opening A and 1–2 for Opening B**. In each reflection, describe one design decision and explain how it helps that opening’s audience read the story. For example, did you remove a distracting annotation, rewrite a heading, or change colors? Focus on something you haven’t already explained in your visualization objectives.

## Step 4: Compare, revise, and extend the openings

Write your responses in the PDF.

### Compare

Describe one **crossover situation** in which a reader shares goals or prior knowledge with both audiences. What do they share with each? Would you start them with Opening A, Opening B, or neither? Explain your choice using what the reader needs and what each opening shows. Mention any uncertainty that remains.

### Revise

Use the comparison to decide whether either opening needs a change. In a short **revision record**, describe what you changed and how it helps the reader. If you kept both openings as they were, explain why they already meet the needs you identified.

### What comes next?

For **each opening**, write one question its reader might ask next that the opening cannot answer well. These questions perhaps can be addressed by subsequent story pieces.

## Step 5: Submit your work to Canvas

Submit two files to Canvas, one ZIP and one PDF.

### ZIP — Story Studio
Compress your entire story folder (`stories/<your-story>/`) into one ZIP file. Check that it includes both of the following items.

- Both finished opening files, their data, and any other files the pages need, such as a shared stylesheet (Step 2)
- `skeleton.yaml` with the Step 1 planning fields and Step 3 encodings and visualization objective for each opening

### PDF
Submit one PDF that collects the following:

- **Step 0** — Name your dataset, list the fields you expect to use, and describe any processing needed. Discuss how additional data could give readers more context to enrich the experience.
- **Step 2** — Include one screenshot of each finished opening showing the entire page on one screen.
- **Step 3** — 1–2 design reflections per opening (2–4 total)
- **Step 4** — Describe the crossover situation, explain which opening you would choose and why, and note any remaining uncertainty. Include your revision record and one follow-up question per opening.
