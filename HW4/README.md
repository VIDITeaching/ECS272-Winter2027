# HW4: Interactive coordinated views and Readability

In HW3, you created two static opening pieces, each for a different audience. In this assignment, you will add one interactive piece after each of them, for the same audience. The pieces that one audience reads, in order, are a **route**. By the end of HW4, you will have two routes, with two pieces each.

Each new piece has two or more coordinated **views** (charts on the same page) where a user interaction with one view changes something in another.

Interaction is useful when it helps the reader answer a question that a single static view cannot answer as well. For example, the answer may depend on the reader's budget or the group they care about. You will explain why the reader needs to change something, why the chosen control suits the task, and how each coordinated view helps answer the question.

One important factor in designing coordinated views is readability. A readable piece is clear to read and easy to understand: readers can make out the text and marks, tell colors apart, and see what labels, legends, and controls refer to. Good readability means the piece offers information readers need without overwhelming them with details that make the main message harder to find.

Your work will be evaluated primarily on whether each interaction has a clear purpose, whether the views stay consistent and truthful whatever the reader selects, and whether your pieces are readable, not on the number of controls or on programming complexity.

## Before you start

You will have two things in HW4:

- **The Story Studio.** For Steps 1 to 5. The HW4 tab in [Studio tutorial](STUDIO-TUTORIAL-HW4.md) shows how to use it for HW4.
- **One report in PDF.** You'll add images of your pieces to it.

See Step 6 for how to submit both.

## Step 0: Set up

Begin a new conversation with AI, open your HW3 story in the Story Studio, and choose the tab **HW4 - Interaction and readability**. Use the same dataset as in HW3.

Keep a copy of your two HW3 pieces as submitted outside your story's `pieces` folder. Save a screenshot showing each entire opening so you can compare versions if you revise them in Step 5.

## Step 1: Plan two interactive pieces

For each HW3 piece, plan one new piece to follow it. The new piece answers a question that the same audience would ask next, and that the HW3 piece cannot answer well. You can start from what you wrote in HW3 Step 4 about what could follow each piece.

For example, if an HW3 piece shows local residents which communities are most affected by a policy, they may next ask, "Is the effect on my community growing?" The new piece could have a map and a line chart. When the reader clicks a community on the map, it stays highlighted and the line chart shows how its effect changed over time. Clicking keeps the selection in place while the reader examines the chart; hovering might instead support quick exploration but would require the reader to keep the pointer on the community.

The HW3 piece and the new piece are two separate pieces, each with its own charts. The new piece should pick up where the HW3 piece ends, so that the two read as one story. Your HW3 piece stays static.

For each new piece, fill in the same Studio fields as in [HW3 Step 1](../HW3/README.md#step-1-define-two-alternative-openings). **Audience** is the only one that should stay the same because the pieces on one route share one audience. In **Reasoning**, explain **(1) why the question is useful to this audience** and **(2) why the reader needs interaction to answer it**.

## Step 2: Create the two new pieces

Each piece is a complete page (the same requirement stated in HW3 Step 2), and ends with a short statement of what the reader should notice or conclude. Each piece must include a working visualization; you may reuse code. AI may assist with data processing and implementation. You remain responsible for the design decisions and for checking that the result represents the data truthfully.

Each piece must contain the following:

- **Coordinated views.** A view is one chart on the page, such as the map or the line chart. Each piece should have at least two views. When the reader changes one thing, such as the selected community, other relevant views update for reader to inspect the details of the selected community.
- **Visible state.** A state is what the piece shows at one moment, such as when it opens or when one community is selected. The piece shows what is currently selected or set, in words or by a clear mark, wherever that changes what is displayed.
- **Truthful text.** The title, annotations, and concluding statement stay true in every state. Text that gives a number or a finding either updates with the state or is worded so that it holds in every state.
- **Readable as it opens.** The piece can be read, and answers its question, before the reader changes anything. For example, it can open with one community already selected.

## Step 3: Write a design specification for each new piece

Complete the other HW3 fields for each new piece, as in [HW3 Step 3](../HW3/README.md#step-3-document-the-visual-design).

Then describe the **interaction** in your own words, in the **Interaction** box of the Studio's **HW4 - Interaction and readability** tab:

- what one thing the reader changes, with which control or direct manipulation, and which values it can take;
- why that control or direct manipulation is appropriate for the audience and task, including why you chose it over a plausible alternative;
- which views respond, what each one adds to the answer, why showing them together helps, and how the reader can tell they are linked;
- what stays the same across states, such as encodings, scales, or reference values, so the reader can compare states, and how any changes affect comparison;
- what the piece shows when a selection is empty or at an extreme; and
- how the title, annotations, and concluding statement stay true as the state changes.

## Step 4: Test each new piece across its states

Open each new piece in **Preview** and put your browser in full-screen mode. Check that the entire piece fits on one screen without horizontal or vertical scrolling in each of the following states:

1. the state it opens in;
2. one other state that a reader is likely to choose; and
3. an empty or extreme state, such as a selection with no data or the largest allowed value.

For each state, add a state test in the Studio, under **States tested** in the same tab, and record:

- whether every view shows the same selection;
- whether every number and claim in the text agrees with what is displayed; and
- whether anything is clipped, overlapping, or unreadable.

Fix what you find, and record what you fixed in the same state test. Do not hide a failing state by removing it from the allowed values, unless it is not a meaningful state for your audience. If you remove one, note that down in that state test.

## Step 5: Improve the readability of both routes

Step 5 has four parts. Write all four in the Studio's **HW4 - Interaction and readability** tab. Before you revise, take an image of each new piece as it opens and in one other state, for the report (Step 6).

### Your critiques

Do this part without AI. For each route, open both pieces in **Preview** and read them as a first-time reader from its audience. For the new piece, do this in more than one state. Look for readability problems:

- text that is too small, too faint, or too dense to read;
- text, legends, or marks that overlap, are clipped, or run off the page;
- colors that cannot be told apart, or more colors than the reader can keep track of;
- a legend or label that is far from what it names, so the reader has to search for it;
- a control that is far from what it changes, or that gives no sign of what it is set to;
- anything that reads differently from one piece to the next, such as a color that changes its meaning; and
- information that is unnecessary for the audience's question or makes the main message harder to find.

Under **Readability critiques**, write the two most important problems for each route, one critique for each problem, in your own words. For each one, say where it is and what a reader would be unable to read, be slowed down by, or miss.

### AI's critiques

For each route, give AI the route's two pieces and audience, and ask it for the two most important readability problems. Add its critiques to the Studio and tick **Found by AI** on each. Judge each one yourself, and reject any that is wrong for your audience or your pieces.

### Revise

For every critique, choose **Fix**, **Leave** (a real problem you will not fix), or **Reject**, and give your reason under **Why**. Then revise the pieces. AI may assist with the implementation. Keep each piece's objective; if you change an encoding or scale, update its Studio documentation and explain how the change affects the reader's ability to compare states.

### Reader test

Show your two new pieces to someone who has not seen them, such as a final project teammate. Without explaining the piece, ask them:

- What can you change here? What do you expect to happen when you do?
- Now change it. What is the page showing you now?
- Was there anything you could not read or had to search for?

Record who they are and what they said and did under **Reader tests**. Revise at least one thing that the test revealed, and say what you changed and why in the same reader test.

## Step 6: Submit your work to Canvas

Submit one report in PDF containing:

1. The AI model you used in this assignment.
2. An image of each finished new piece as it opens and in one other state.
3. Images of each piece you revised, before and after (Step 5).

What you wrote in the Studio in Steps 1 to 5 is graded from the Studio fields. Do not duplicate it in your report.

Also compress your whole story folder, `stories/<your-story>/`, into one `.zip` file and submit it. It must include all four piece files, their data files, and `skeleton.yaml`, which holds everything you wrote in the Studio.

