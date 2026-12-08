# HW3: Reusable Visual Data Story Pieces

In HW1, you defined an audience and question, created alternative visualizations, and critiqued what they communicated as audience. In HW2, you identified the data pattern needed to answer that question and justified the visual encodings as a designer.

In this assignment, you will apply those methods to your own final-project data and create two reusable **visual data story pieces**.

In data storytelling, a story piece is more than a chart. It includes a part of your narrative, a visualization, possibly with a supplementary visualization, and a design specifications that tells AI what the piece can show, when it is useful, and how it may be configured.

You will create and document your pieces in the Story Studio. You will not assemble a complete story yet. Coordinated interaction will be addressed in later assignments.

Your work will be evaluated primarily on whether each piece has a clear purpose, uses appropriate encodings, and can be selected and configured reliably—not programming complexity or visual novelty.

## Step 0: Choose and understand your final-project data

Begin a new conversation with AI and open the Story Studio provided for this assignment.

Choose a dataset that you plan to use for your final project.
AI may assist you in exploring and cleaning the data.

HW1 and HW2 are preparation for this work, but you should not carry forward their datasets or visualizations. Apply what you learned about audience, questions, data patterns, and visual encodings to this new project context.

## Step 1: Plan two related story pieces

Create two new pieces using the dataset from Step 0. The pieces should belong in the same possible final-project story, but each should help the audience answer a different question. These two questions should be different but relevant.

For example, one piece might examine an overall difference between two groups, while another provides context of the differences. The second piece should add useful evidence or perspective rather than repeat the first chart with a different title.

For each piece, document the following:

- **Question:** What one concrete question should this piece help the audience answer?
- **Reasoning:** Why is this question useful to that audience?

Then complete one visualization objective for each piece:

> This visualization should help [audience] answer [question] by making it easy to [action with data pattern].

## Step 2: Create the two pieces in the Studio

Design and implement both pieces.
Each piece should be a complete page that can be understood on its own. It should include:

- a title that communicates the subject or main finding;
- a visualization made from your data;
- the labels, legends, annotations, and source information needed to interpret it; and
- a short statement of what the reader should notice or conclude.

Each piece must use its own visualization code. AI may assist with data processing and implementation. You remain responsible for the design decisions and for checking that the result represents the data truthfully.

Keep the pieces static for this assignment. A piece may be rendered with different parameter values, but the reader should not need to click, filter, hover, or manipulate the visualization to answer its question.

For each piece, inspect the rendered page at full size and verify that:

- the visualization displays without clipping, overlap, or unreadable text;
- every quantitative claim agrees with the displayed data;
- the encodings match the visualization objective; and
- complete the visualization objective for each piece

> This visualization should help [audience] answer [question] by making it easy to [action with data pattern] by using [encodings].

## Step 3: Write a design specification for each piece

Follow the Studio instructions to load your two pieces into the Studio.
Complete the following fields in the Studio for each piece. This specification is information that AI may use later when deciding whether and how to include the piece in a story.

### Brief

Enter the audience, question, and reasoning from Step 1.

### Encodings

List each important encoding:

| Mark | Channel | What information the encoding represents |
| ---- | ------- | ---------------------------------------- |
| Area | Length  | Population count                         |
| Area | Color   | Region                                   |

### Visualization objective

Enter the complete visualization objective.

### Parameters (to be improved; depend on testing)

Define at least one meaningful parameter for each piece. A parameter is a choice that changes what data the piece shows while preserving its purpose and basic visual design. Examples include:

- the measure being compared;
- the groups or categories shown;
- the time period;
- a threshold; or
- the number of ranked items.

For each parameter, provide:

- its name and meaning;
- its data type or list of allowed values;
- its default value; and
- any combinations or values that should not be used.

Changing a color palette, title wording, or font size does not count as a meaningful parameter.

### Appropriate uses and limitations

Describe:

- the kinds of reader questions for which the piece is appropriate;
- the kinds of questions for which it should not be used;
- what the piece intentionally leaves out;
- any assumptions or data limitations that affect its interpretation; and
- a poor or misleading configuration that AI should avoid, with an explanation of why it is poor or misleading.

Your contract should be specific enough that someone who did not create the visualization could make a reasonable decision about when to use it.

## Step 4: Test whether AI uses the pieces appropriately

Provide AI with both design contracts and access to the two pieces. Ask it to select a piece and choose parameter values for each of the following four requests:

1. a request that should clearly use Piece A;
2. a request that should clearly use Piece B;
3. a request that could reasonably use either piece, depending on the explanation; and
4. a request that neither piece can answer responsibly.

Ask AI to explain its selection and parameter choices. It should not invent a new piece or change the piece's encodings.

For each request, independently evaluate:

- whether AI selected an appropriate piece;
- whether the parameter values are valid and support the request;
- whether the piece's data pattern and objective match the request;
- whether AI made any claim that the piece or data cannot support; and
- whether your design contract gave AI enough information to decide correctly.

Do not revise the output simply because you prefer another chart. Diagnose whether the failure came from the piece, its implementation, its contract, or AI's use of the contract.

## Step 5: Revise and retest

Based on your tests, revise at least one piece or design contract. You may revise:

- the visualization or its encodings;
- a parameter definition or valid range;
- the objective or description of the supported question;
- an appropriate-use or limitation statement; or
- the description of a poor or misleading configuration.

Repeat at least one test that revealed a weakness.

Document the following:

- What failed or was uncertain in the first test?
- What did you revise, and why?
- Did the repeated test improve? What evidence supports your judgment?
- What can neither piece express, even after the revision?

## Step 6: Submit your work to Canvas

Submit one report in PDF containing:

1. The AI model you used in this assignment.
2. The dataset source, what one row represents, important fields and transformations, known limitations, and why the dataset is appropriate for the intended final project (Step 0).
3. The brief, analysis tasks, data pattern, reader action, and visualization objective for both new pieces (Step 1).
4. An image of each completed piece and a link or path to its Studio workspace (Step 2).
5. The design contract for each piece, including its encodings, parameters, appropriate uses, limitations, and poor or misleading configuration (Step 3).
6. The four test requests, AI's selections and parameter choices, and your evaluation of each result (Step 4).
7. The revision, repeated test, and reflection requested in Step 5.
8. The exact chat conversation used for this assignment.

Also submit the Studio project files needed to run both pieces, including the data files used by them. Follow the packaging instructions provided in class.

For **ChatGPT/Codex** users, make the chat public and paste the URL in your report.
[TODO: finish instructions for other AI models.]

We collect your exchanges with AI to understand how you communicated design intent, described the limits of your pieces, evaluated AI's choices, and directed revision.
