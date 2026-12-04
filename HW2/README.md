# HW2: Visual Encodings, Visualization Objectives, and Design Justification

In HW1, you created two visualizations and evaluated them from the audience's perspective. In this assignment, you will revisit those visualizations as a designer. You will examine how their marks and visual channels present the data, determine what data patterns are essential to answering the question, evaluate design suggestions from AI, and create a revised visualization.

Your work will be evaluated primarily on your reasoning and critical judgment—not programming complexity or visual novelty.

## Step 0: Setup

Begin a new conversation with AI.

Reuse the following from HW1:

- your dataset;
- your audience and situation;
- your question from the communication brief; and
- the two candidate visualizations from HW1 Step 3, before either candidate was revised.

Include images of the two candidate visualizations in your report.

## Step 1: Identify the marks and channels

For each candidate, identify the following:

- the marks used, such as points, lines, areas (e.g., bars and pies), or text;
- the associated visual channels, such as horizontal position, vertical position, length, color, size, or shape; and
- the information represented by each encoding. This may be a data attribute or the result of a data operation (e.g., a sum). In either case, describe what it means in the context of your question.

You may organize your result in a table such as the following analysis:

| Mark | Channel   | What information each encoding represents |
| ---- | --------- | ----------------------------------------- |
| Area | Length    | Population count                          |
| Area | Color hue | Categories                                |

## Step 2: Identify the key data pattern and the visualization objective

Consider what information must be determined from the data in order to answer your question.

In this step, distinguish among three related ideas:

- **Analysis tasks:** what must be calculated, filtered, grouped, or compared to answer the question.
- **Data pattern:** the structure in the resulting data that would provide evidence for an answer. Examples include differences between values, change over time, an unusually high or low value, the order of categories, the shape of a distribution, or a relationship between two attributes.
- **Audience action:** what a viewer must do in the visualization to recognize that pattern. Examples include comparing values, identifying a trend, locating an outlier, ranking categories, judging a distribution, or assessing a relationship.

For example, the question "Which region improved the most over the years?" requires the following analysis tasks: (1) calculate the change in the relevant attribute for each region and (2) compare those changes across regions. The data pattern is the difference in improvement among regions. The audience action is comparing the encoded changes to identify the largest one.

Break your question into a series of analysis tasks. There is no required report format. However, make sure your report includes all of the following:

- the analysis tasks needed to answer the question;
- one data pattern that would help answer the question; and
- what the audience must do in the visualization to recognize that pattern.

There may be more than one data pattern that can help answer the question. You only need to report one. Choose a focused pattern rather than combining several patterns that would require different chart types.

Based on your question and selected data pattern, complete the following visualization objective:

> This visualization should help [audience] answer [question] by making it easy to [action with data pattern]

For example, "The visualization should help residents identify which region improved the most by making it easy to compare changes across regions"

## Step 3: Evaluate how each candidate represents the pattern

For each candidate from your HW1, explain:

- Whether the necessary data pattern from step 2 is present
- Which encoding presents such a data pattern
- For any confusing part of the visualization that you have observed, which encoding might be the reason?

## Step 4: Ask AI for design suggestions

Provide AI with:

- your audience, situation, and question
- both candidate visualizations
- your results from Step 2

Ask AI to propose **one design suggestion for each candidate** and specify that the visualization needs to remain static. You will evaluate two suggestions in total: one for Candidate A and one for Candidate B. **Do not use AI to write these evaluations.**

For each suggestion, provide the following:

- state whether you accept, reject, or modify it;
- explain whether the suggestion would make the intended data pattern easier to recognize;
- explain whether it uses an encoding that represents the needed information appropriately; and
- identify any new tradeoff the suggestion introduces, if any.

Base your judgment on the relationship among the question, the data pattern, and the encoding. Do not accept a suggestion only because AI describes it as clearer or more effective.

## Step 5: Create a revised visualization

Create one revised visualization that better helps the audience answer the question. You may:

- revise Candidate A;
- revise Candidate B; or
- create a new visualization based on what you have learned so far.

For this assignment, the revised visualization should use **one chart type to support the visualization objective you wrote in Step 2**. You may use repeated facets to compare groups if every facet uses the same chart type and scale. However, do not add a supplementary panel, inset, or mini-chart with a different chart type. Titles, labels, reference lines, and annotations within the chart are allowed.

Return to the visualization objective you wrote in Step 2. Extend the sentence to explain how the encodings in the revised visualization support that objective:

> This visualization should help [audience] answer [question] by making it easy to [action with data pattern] by using [encodings].

Document the following:

- In your revised visualization, what changed? Such as chart type, encodings, or data patterns.
- Compare the revised visualization with both original candidates. What does the revision make easier to see, and what does it make no longer show?
- For this revised visualization, what else can be further improved? If not, why do you think this design is effective enough?

## Step 6: Submit your work to Canvas

Submit one report in PDF containing:

1. The AI model you used in this assignment
2. Your audience, question, images of Candidate A and Candidate B (before revision) from HW1.
3. Your encoding analysis for both candidates (step 1).
4. Your analysis tasks, selected data pattern, audience action, and visualization objective (step 2).
5. Your evaluation of how both candidates support or impede those tasks (step 3).
6. AI's design suggestions and your evaluation for both candidates (step 4).
7. An image of the revised visualization, the extended visualization objective, and what is asked from step 5.

For **ChatGPT/Codex** users, make the chat public and paste the URL in your report.
[TODO: finish instructions for other AI models.]

We collect your exchanges with AI to understand how you communicated intent, evaluated a suggestion, and directed revision.
