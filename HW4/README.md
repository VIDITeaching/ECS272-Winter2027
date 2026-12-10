# HW4: Coordinated Views, Interaction, and Readability

In HW3, you created two static story pieces and wrote a design specification for each. In this assignment, you will add two more pieces to the same story. Each new piece is interactive: it has two or more views that respond together when the reader changes something.

Interaction is not a feature to add because it is available. A static piece answers one question in one way. An interactive piece is justified when the reader's question depends on something only the reader knows, such as their own budget or the group they care about, or when the answer only shows by comparing several views of the same selection. You will begin from that reasoning, not from a list of controls.

You will also improve the readability of all four of your pieces. Readability is whether a reader can make out what is on the page: read its text, tell its marks and colors apart, and find what each label, legend, and control refers to. A piece that cannot be read cannot be understood, however good its design reasoning is.

You will keep working in the Story Studio, in the same story as HW3. You will not assemble a complete story yet.

Your work will be evaluated primarily on whether each interaction has a clear purpose, whether the views stay consistent and truthful in every state, and whether your pieces are readable, not on the number of controls or on programming complexity.

## Step 0: Set up

Begin a new conversation with AI and open your HW3 story in the Story Studio. Use the same dataset as in HW3.

Keep a copy and a full-size image of your two HW3 pieces as you submitted them. You will revise them in Step 5, and your report compares before and after.

## Step 1: Plan two interactive pieces

Plan two new pieces that belong in the same story as your HW3 pieces. Each should help the audience answer a question that your static pieces cannot answer well.

For each piece, document the following:

- **Question:** What one concrete question should this piece help the audience answer?
- **Reasoning:** Why is this question useful to that audience, and why does answering it need the reader to change something?

Then complete one visualization objective for each piece:

> This visualization should help [audience] answer [question] by making it easy to [action with data pattern].

Then plan the interaction:

- **What the reader changes:** the one thing the reader selects, filters, or sets, and the values it can take.
- **Which views respond:** at least two views that show the same selection in different ways, and what each one adds.
- **How the piece opens:** the state the reader sees first. The piece should answer its question in that state before the reader touches anything.
- **What stays the same:** the encodings, scales, or reference values that do not change, so that the reader can compare one state with another.

## Step 2: Create the two pieces in the Studio

Design and implement both pieces. As in HW3, each piece is a complete page with a title, the labels, legends, annotations, and source information needed to interpret it, and a short statement of what the reader should notice or conclude. Each piece must use its own visualization code. AI may assist with data processing and implementation. You remain responsible for the design decisions and for checking that the result represents the data truthfully.

Each piece must also meet the following:

- **Coordinated views.** It has at least two views, and one change by the reader updates both. The reader can see that the views show the same selection.
- **Visible state.** The piece shows what is currently selected or set, in words or by a clear mark, wherever that changes what is displayed.
- **Truthful text.** The title, annotations, and concluding statement stay true in every state. Text that states a number or a finding either updates with the state or is worded so that it holds for all of them.
- **A readable first view.** The piece can be read as it opens, without changing anything.

## Step 3: Write a design specification for each new piece

Complete the HW3 fields in the Studio for each new piece: Brief, Encodings, Visualization objective, Parameters, and Appropriate uses and limitations.

For an interactive piece, what the reader changes is a parameter. Define it as you did in HW3, with its name, allowed values, and a description that includes the value the piece opens with.

Then describe the **interaction** in the Studio, in your own words:

- what the reader changes, and with which control or direct manipulation;
- which views respond, and how the reader can tell they are linked;
- what stays the same across states;
- what the piece shows when a selection is empty or at an extreme; and
- how the title, annotations, and concluding statement stay true as the state changes.

## Step 4: Test each new piece across its states

For each new piece, inspect at least three states at full size:

1. the state it opens in;
2. one other state that a reader is likely to choose; and
3. an empty or extreme state, such as a selection with no data or the largest allowed value.

For each state, record in the Studio:

- whether every view shows the same selection;
- whether every number and claim in the text agrees with what is displayed; and
- whether anything is clipped, overlapping, or unreadable.

Fix what you find. Do not hide a state that fails by removing it from the allowed values unless it is not a meaningful state for your audience, and say so if you do.

## Step 5: Improve the readability of all four pieces

Do the first part of this step without AI.

Open each of your four pieces at full size and read it as a first-time reader from your audience. For the two new pieces, do this in more than one state. Look for readability problems:

- text that is too small, too faint, or too dense to read;
- text, legends, or marks that overlap, are clipped, or run off the page;
- colors that cannot be told apart, or more colors than the reader can keep track of;
- a legend or label that is far from what it names, so the reader has to search for it;
- a control that is far from what it changes, or that gives no sign of what it is set to; and
- anything that reads differently from one piece to the next, such as a color that changes its meaning.

In the Studio, write each problem as a critique in its own box, in your own words. Say where it is and what a reader would be unable to read, be slowed down by, or miss. Write at least two for each piece.

Then give AI your four pieces and your audience, and ask it for a readability critique. Add its critiques to the Studio and say in each box that it came from AI. Judge each one yourself. If one of AI's critiques is wrong for your audience or your pieces, reject it and say why.

For every critique, add what you decided: fix, leave, or reject, and your reason. Then revise the pieces. AI may assist with the implementation. Keep each piece's objective and encodings.

Finally, show your two new pieces to one person who has not seen them. A classmate is acceptable. Without explaining the piece, ask them:

- What can you change here? What do you expect to happen when you do?
- Now change it. What is the page showing you now?
- Was there anything you could not read or had to search for?

Record what they said and did in the Studio, under Reader tests. Revise at least one thing that the test revealed, and say what you changed and why.

## Step 6: Submit your work to Canvas

Submit one report in PDF containing:

1. The AI model you used in this assignment.
2. The question, reasoning, visualization objective, and interaction plan for both new pieces (Step 1).
3. An image of each new piece as it opens and in one other state, and a link or path to its Studio workspace (Step 2).
4. The design specification and the interaction description for each new piece (Step 3).
5. The states you tested, what you found in each, and what you fixed (Step 4).
6. Your readability critiques and AI's, with your decision and reason for each, and an image of each of the four pieces before and after revision (Step 5).
7. The reader test and the revision that followed it (Step 5).
8. The exact chat conversation used for this assignment.

Also submit the Studio project files needed to run all four pieces, including the data files used by them. Follow the packaging instructions provided in class.

For **ChatGPT/Codex** users, make the chat public and paste the URL in your report.
[TODO: finish instructions for other AI models.]

We collect your exchanges with AI to understand how you described the interaction you wanted, checked its behavior across states, judged AI's critiques, and directed revision.
