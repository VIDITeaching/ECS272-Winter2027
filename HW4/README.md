# HW4: Aesthetics of Visual Data Story Pieces

In HW3, you created two reusable story pieces and wrote a design specification for each. Those pieces work: each has a clear purpose and appropriate encodings. In this assignment, you will make the same two pieces read well.

Aesthetics here is more than making a piece look nice. It covers whether a reader finds the piece pleasant to look at, whether they can read it, and whether they understand it. You will critique your pieces the way your audience would meet them, weigh each problem you find against what is known about visualization design, decide how your story should look and why, revise both pieces, and then test the result on a real reader.

You will keep working in the Story Studio, in the same story as HW3. You will not add pieces or assemble a complete story yet.

Your work will be evaluated primarily on the quality of your critique and on the reasons behind your design decisions, not on how polished the final pieces look or how much you changed.

## Step 0: Set up

Begin a new conversation with AI and open your HW3 story in the Story Studio.

Before you change anything, keep a copy of both pieces as you submitted them for HW3, and save an image of each at full size. These are the "before" for every comparison in your report.

## Step 1: Critique both pieces as the audience

Do not use AI in this step.

Open each piece at full size and read it as a first-time reader from the audience you named in HW3. Ask the four questions from the lecture:

- **What is this?** Do the title, headers, and labels say what each part is?
- **How do I read it?** Can you tell what each mark, color, and axis stands for?
- **What matters here?** What do you look at first, and is that the thing that matters?
- **What can I change?** If the piece has a control, is it clear what it does and where to start?

Then read the two pieces one after the other and look for problems that only appear across them, such as a color that changes its meaning or one concept that goes by two names.

In the Studio, open the tab **HW4 - Aesthetics** and write your critiques for each piece. Write each critique in its own box, in your own words. Write at least three for each piece, and at least two in total about problems across the pieces.

A critique describes a problem for the reader. Say where it is and what a reader would misread, be slowed down by, or miss. "The legend is far from the lines, so the reader has to look back and forth to tell the cities apart" is a critique. "The legend is ugly" is not.

## Step 2: Get AI's critique and weigh every critique

Give AI both pieces, your audience, and the guideline handout (`GUIDELINES.md` in the Studio folder). Ask it to critique the pieces under the same four questions. Add each of its critiques to the Studio in its own box, and say in the box that it came from AI.

Then, without AI, weigh every critique, yours and AI's, and add your judgment to its box. A complete critique covers:

- the guideline it goes against, or that no guideline applies;
- how well founded that guideline is: established, depends on form, case study only, or your own reasoning when no guideline applies;
- your decision: fix, leave, or reject; and
- your reason, for this audience. Where the guideline depends on form, say whether you read this part of the piece as communicative or as a dashboard, and why.

A critique you leave is a real problem you chose not to fix, for example because the fix would change an encoding. A critique you reject is not a problem for your audience.

Do not accept AI's critique because it sounds confident, and do not dismiss it because it is AI's. If any of AI's critiques is wrong for your audience or your data, reject or correct it and say why.

## Step 3: Write your style decisions

Before you change any code, decide how your story should look. In the Studio, under **HW4 - Aesthetics**, add each decision to **Style decisions**, in its own box and in your own words. The decisions apply to both pieces. Use the four questions to think of them:

- **What is this?** How you write a title, what headers and labels are for, and the one term you use for each concept.
- **How do I read it?** What each color means on every piece and what it is never used for, how many colors you use, where each encoding is explained, and what stays the same between the two pieces, such as an axis range or the position of a legend.
- **What matters here?** For each piece, the first three things a reader should look at, in order, and what on the page puts them in that order: position, size, weight, a header, or a highlight. Also how the source and any caveat appear.
- **What can I change?** If a piece has a control: where it sits, what the piece shows before anything is changed, and what you decided on the reader's behalf.

Write at least one decision for each question that applies to your pieces. In the same box, give the decision's **reason**: the critique it answers, a trait of your audience, or a guideline and its basis.

A decision is a prediction about your reader, such as "The reader looks at the headline number first, because it is the largest text and sits at the top left." You are writing these decisions to think as a designer and to have something to check in Step 5. They do not need to read like rules for a machine.

You may edit your decisions at any later step. Your report should show what changed and why.

## Step 4: Revise both pieces

Revise both pieces so that they follow your decisions and fix the problems you chose to fix. AI may assist with the implementation. You remain responsible for every change.

- Every change should answer a critique or apply a decision.
- Keep each piece's objective and encodings from HW3. If a problem could only be fixed by changing an encoding, report it and leave it.
- Make at least one deliberate choice about ink that is not data: remove something that does not help your reader, or add something that directs attention, such as a headline, one highlight color, or an annotation. Say why it suits your audience.

Inspect each revised piece at full size. If a piece has a parameter, inspect it at the value it opens with and at one other allowed value. A title or label that is true at one value can be false at another.

## Step 5: Test on a reader, revise, and retest

Find one person who has not seen your pieces. A classmate is acceptable. Show them each revised piece for about five minutes without explaining it, and ask questions that come from your own decisions, for example:

- What did you look at first? And then?
- What is this page telling you?
- What does this color mean?
- What can you change here, and what would happen?

Ask at least four questions in total, including "What did you look at first?" for each piece.

For each question, add a reader test in the Studio, under **Reader tests**, in your own words. Say:

- who the reader is, which piece you showed, and what you asked;
- what you predicted, from your decisions;
- what the reader said or did; and
- whether it went as predicted.

Where it did not, diagnose the cause. Is the decision itself wrong for this reader, or is the decision sound and the piece does not carry it out?

Then revise at least one piece or decision, and repeat at least one question that revealed a weakness with a second person, because your first reader is no longer seeing the piece for the first time.

Document the following:

- Who were your two readers, and how close is each to your intended audience?
- What did not go as predicted in the first test?
- What did you revise, and why?
- Did the repeated test improve? What evidence supports your judgment?
- What would you still change with more time?

## Step 6: Submit your work to Canvas

Submit one report in PDF containing:

1. The AI model you used in this assignment.
2. An image of each piece as submitted for HW3 and as revised (Steps 0 and 4).
3. Your critiques of each piece and across the pieces (Step 1).
4. AI's critiques, and the guideline, basis, decision, and reason for every critique (Step 2).
5. Your style decisions with their reasons, including any you changed later (Step 3).
6. The changes you made to each piece, and your deliberate choice about ink that is not data (Step 4).
7. The reader test, the revision, the repeated test, and the reflection requested in Step 5.
8. The exact chat conversation used for this assignment.

Also submit the Studio project files needed to run both pieces, including the data files used by them. Follow the packaging instructions provided in class.

For **ChatGPT/Codex** users, make the chat public and paste the URL in your report.
[TODO: finish instructions for other AI models.]

We collect your exchanges with AI to understand how you asked for critique, judged AI's critiques, and directed revision.
