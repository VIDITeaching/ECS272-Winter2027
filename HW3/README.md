# HW3: Alternative openings for a visual data story

In HW1, you defined an audience and question, created alternative visualizations, and critiqued what they communicated. In HW2, you identified the data pattern needed to answer a question and justified the visual encodings as a designer.

In this assignment, you will apply those methods to another dataset. You will create two alternative opening pieces for the same possible data story. Each piece should introduce the story to a different audience through a different opening question.

A story piece includes part of a narrative, a visualization, and the context needed to understand it. In the Story Studio, each piece is one web page file that holds its title, text, and visualization. An opening piece must give its audience a useful place to begin without relying on an earlier piece.

You may use AI for ideation, data exploration and analysis, writing, visualization code, critique, and revision. You remain responsible for all design decisions, analysis, and submitted work. You will describe how a future story-planning system should use the pieces, but you do not need to test that behavior with AI.

Your work will be evaluated primarily on the quality of the openings and the relationship among audience, question, data pattern, and visual encoding. Programming complexity and visual novelty are secondary.

## Before you start

You will have two things in HW3:

- [**The Story Studio**](../FinalProject/prototype/stories), a tool that runs on your own computer, and you'll do Steps 1 to 3 there. Each **piece** is a file in your story's folder, and the Studio saves what you write automatically. The HW3 tab in [Studio tutorial](STUDIO-TUTORIAL-HW3.md) shows how to install and use it.
- **One PDF.** You'll write Step 0 and Step 4 in it, and add an image of each piece.

See Step 5 for how to submit both.

## Step 0: Choose and understand your data

Choose a dataset from the following list. Do **not** reuse the dataset you used in HW1 and HW2.

- [Cost of Living Index](https://www.kaggle.com/datasets/naifnoor/global-cost-of-living-index-by-country-20182026)
- [Top 2000 TV Shows](https://www.kaggle.com/datasets/raveennimbiwal/top-rated-tv-shows-dataset-global-2025)
- [University Rankings](https://www.kaggle.com/datasets/melissamonfared/qs-world-university-rankings-2025)

Document the following in your PDF:

- the dataset you choose
- what one row represents
- the fields you expect to use
- any data processing needed
- important missing values, coverage limits, or other limitations
- why the dataset could support a data story

Step 0 describes the data as you expect to use it. If an opening later uses a different subset or processing, describe that in the opening's **Analysis tasks** in Step 1. You do not need to revise Step 0.

Create a new story in the Story Studio and add your dataset as described in the [Studio tutorial](STUDIO-TUTORIAL-HW3.md).

## Step 1: Define two alternative openings

Identify two meaningfully different audiences for the same possible data story. Define one opening question for each audience.

The audience difference should affect what the story shows first. Changing only the tone, terminology, or title is not enough. Audiences may differ in their goals, prior knowledge, or the evidence that matters to them.

For example, local residents may ask, "Which communities are most affected by this policy?" Policymakers may instead ask, "Has the policy changed the overall outcome?"

Complete the following Studio fields for each opening. Enter them in the Studio under **Piece 1** and **Piece 2** before the pieces exist (see more in the [Studio tutorial](STUDIO-TUTORIAL-HW3.md)).

- **Audience**: Who should this opening serve?
- **Opening question**: What one concrete question should the piece help this audience answer first?
- **Reasoning**: Why is this question a useful place for this audience to begin?
- **Analysis tasks**: What must be calculated, filtered, grouped, or compared to answer the question?
- **Data pattern**: What pattern in the resulting data would provide evidence for an answer?
- **Audience action**: What must the reader do in the visualization to recognize that pattern?

The two openings should not repeat the same evidence with different wording.

## Step 2: Create the two opening pieces

### Make each piece

Make each piece you defined above as one web page file (`.html`, `.jsx`, or `.tsx`) and save them in your story's `pieces` folder, next to your data file. You can write it yourself or with AI. The Studio does not make pieces and it shows each file in the **Pieces** view as soon as you save it in the folder. The [Studio tutorial](STUDIO-TUTORIAL-HW3.md) for more details.

### What a piece includes

Each piece should work as a complete opening page and include:

- a title that communicates the subject or main finding
- enough narrative context to orient its audience
- a visualization made from your data
- the labels, legends, annotations, and source information needed to interpret it

### Rules

Do not combine unrelated questions and information in one piece.

Keep both pieces static. The reader should not need to click, filter, hover, or manipulate the visualization to answer the opening question.

### Before you move on

Inspect each rendered piece at full size and confirm that:

- it does not rely on an earlier piece
- its content is legible and does not overlap or clip
- every quantitative claim agrees with the displayed data
- the visualization makes the selected data pattern recognizable
- the narrative, annotations, and visualization communicate a consistent message

A piece is done when it passes these checks yourself and you can move on to Step 3.

## Step 3: Document the visual design

Complete the following Studio fields for each finished piece.

### Encodings

List each important encoding:


| Mark | Channel | What information the encoding represents |
| ---- | ------- | ---------------------------------------- |
| Area | Length  | Population count                         |
| Area | Color   | Region                                   |

### Visualization objective

Write one visualization objective that connects the planning from Step 1 to the encodings in the finished piece:

> This visualization should help [audience] answer [opening question] by making it easy to [action with data pattern] by using [encodings].

Write one objective for each piece in the Studio only. Do not put it in the PDF.

## Step 4: Specify, compare, and revise the openings

Step 4 has three parts. Write all three in your PDF. The Studio has no fields for them.

1. **Specify**: one opening guidance paragraph for each piece
2. **Compare**: one crossover situation that tests your guidance
3. **Revise**: a revision record

The guidance is for you getting familiar with a future story-planning system. In the final project, you will lay out your pieces as routes for different readers, and an agent will adapt the story to each reader. Your guidance is the plan for when each opening fits and why.

### Specify

For each piece, write one short **opening guidance paragraph**. Include:

- one concrete reader situation, including what brings the reader to the story, what they want to understand, and relevant prior knowledge
- when the other opening would be a better starting point than this piece
- what this piece assumes the reader already knows
- what question or direction could follow this opening

The paragraph should provide conceptual guidance, not programming logic or a formal rule. Do not copy and paste the audience, opening question, data pattern, or encoding analysis already recorded in earlier steps.

The reader situation expands on Step 1 with more detail. For example, here is a complete opening guidance paragraph for the local residents' opening from Step 1, with the four parts in order:

> Before next month's council meeting about the policy, a community leader must decide whether to request extra support for their community. They want to understand whether other communities need that support more than theirs. They know the local communities well but are new to the data. The other opening is a better starting point for a reader deciding whether to continue the policy, because that choice is about the whole area, not one community. This piece assumes the reader already knows how well each community was doing before the policy, because a community's need also depends on where it started. Next, the leader will likely ask whether the effect on their community is growing. This piece cannot answer that question well because it shows one change for each community, not a trend over time.

### Compare

Next, write one **crossover situation** in which the reader shares goals or prior knowledge associated with both audiences. Include:

1. the reader, and what they share with each audience
2. whether the story should begin with Opening A, Opening B, or neither in this situation?
3. explain the opening-guidance statement that supports your decision
4. what remains ambiguous?

### Revise

Revise at least one piece or opening-guidance paragraph based on this comparison to solve the crossover situation. Record what you changed and why the revision gives the opening a clearer role.

## Step 5: Submit your work to Canvas

Compress your whole story folder, `stories/<your-story>/`, into one `.zip` file and submit it. It must include both piece files, their data files, and `skeleton.yaml`, which holds everything you wrote in the Studio.

Submit one PDF that collects the work already produced in the assignment:

1. The dataset documentation in Step 0
2. An image of each completed opening piece
3. The two opening-guidance paragraphs and crossover decision from Step 4
4. The revision record from Step 4

The content from Steps 1 through 3 is graded from `skeleton.yaml`. Do not duplicate it in the PDF.
