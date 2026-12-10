# HW3: Alternative openings for a visual data story

In HW1, you defined an audience and question, created alternative visualizations, and critiqued what they communicated. In HW2, you identified the data pattern needed to answer a question and justified the visual encodings as a designer.

In this assignment, you will apply those methods to your own final-project data. You will create two alternative opening pieces for the same possible data story. Each piece should introduce the story to a different audience through a different opening question.

A story piece includes part of a narrative, a visualization, and the context needed to understand it. An opening piece must give its audience a useful place to begin without relying on an earlier piece.

You may use AI for ideation, data exploration and analysis, writing, visualization code, critique, and revision. You remain responsible for all design decisions, analysis, and submitted work. You will describe how a future story-planning system should use the pieces, but you do not need to test that behavior with AI.

Your work will be evaluated primarily on the quality of the openings and the relationship among audience, question, data pattern, and visual encoding. Programming complexity and visual novelty are secondary.

## Step 0: Choose and understand your final-project data

Choose a dataset that you plan to use for your final project. Do not reuse one of the assigned datasets from HW1 and HW2.

Document:

- the dataset source
- what one row represents
- the fields you expect to use
- any data processing needed
- important missing values, coverage limits, or other limitations
- why the dataset could support a data story

Create a new workspace in the Story Studio and add your dataset according to the instructions provided in class.

## Step 1: Define two alternative openings

Identify two meaningfully different audiences for the same possible data story. Define one opening question for each audience.

The audience difference should affect what the story shows first. Changing only the tone, terminology, or title is not enough. Audiences may differ in their goals, prior knowledge, or the evidence that matters to them.

For example, local residents may ask, "Which communities are most affected by this policy?" Policymakers may instead ask, "Has the policy changed the overall outcome?"

Complete the following Studio fields for each opening:

- **Audience**: Who should this opening serve?
- **Opening question**: What one concrete question should the piece help this audience answer first?
- **Reasoning**: Why is this question a useful place for this audience to begin?
- **Analysis tasks**: What must be calculated, filtered, grouped, or compared to answer the question?
- **Data pattern**: What pattern in the resulting data would provide evidence for an answer?
- **Audience action**: What must the reader do in the visualization to recognize that pattern?

The two openings should not repeat the same evidence with different wording.

## Step 2: Create the two opening pieces

Design and implement both pieces in the Story Studio. Each piece should work as a complete opening page and include:

- a title that communicates the subject or main finding
- enough narrative context to orient its audience
- a visualization made from your data
- the labels, legends, annotations, and source information needed to interpret it

A piece may include a supplementary visualization when both visualizations support the same opening question. Do not combine unrelated questions in one piece.

Keep both pieces static. The reader should not need to click, filter, hover, or manipulate the visualization to answer the opening question.

Inspect each rendered piece at full size. Confirm that:

- it does not rely on an earlier piece
- its content is legible and does not overlap or clip
- every quantitative claim agrees with the displayed data
- the visualization makes the selected data pattern recognizable
- the narrative, annotations, and visualization communicate a consistent message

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

Write this objective once for each piece. Do not create a second version for the report.

## Step 4: Specify, compare, and revise the openings

For each piece, write one **opening guidance** paragraph for a future story-planning system. Include:

- one concrete reader situation, including what brings the reader to the story, what they want to understand, and relevant prior knowledge
- when the other opening would be a better starting point than this piece
- what this piece assumes the reader already knows
- what question or direction could follow this opening

The paragraph should provide conceptual guidance, not programming logic or a formal rule. Do not repeat the audience, opening question, data pattern, or encoding analysis already recorded in earlier steps.

Next, write one **crossover situation** in which the reader shares goals or prior knowledge associated with both audiences. Decide whether the story should begin with Opening A, Opening B, or neither. Explain which opening-guidance statement supports your decision and what remains ambiguous.

Revise at least one piece or opening-guidance paragraph based on this comparison. Record what you changed and why the revision gives the opening a clearer role.

## Step 5: Submit your work to Canvas

Submit the Studio project files needed to run both pieces, including their data files.

Submit one PDF that collects the work already produced in the assignment:

1. The dataset documentation from Step 0
2. An image of each completed opening piece
3. The two opening-guidance paragraphs and crossover decision from Step 4
4. The revision record from Step 4

The content from Steps 1 through 3 is graded from the Studio fields. Do not duplicate it in the PDF.
