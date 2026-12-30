# What you specify, and how it is graded

This is the model behind the final project's authoring tool: the terms, what you
specify, and what each part is graded on. The studio, `skeleton.yaml` and the check
script follow it. [REFERENCE.md](REFERENCE.md) describes how to run them.

## Terms

| Word | Meaning |
|---|---|
| Chart | One drawing of the data. |
| Piece | One full page of the story: one or more charts, its own text and its claim. |
| Route | Pieces in the order a reader meets them. A story has as many routes as you can justify. Two routes may share pieces, and may serve the same readers. A route ends on its last piece, and its claim is that piece's own claim. |
| Link | What takes a reader from one piece to the next on a route: the kind of transition between the two, something the reader notices on the first piece, the question it raises, and why that transition suits the route. |
| Adaptation rule | One thing the agent may do for certain readers: change a piece, or change which piece comes next. |
| Fallback policy | What the agent does when no adaptation rule can help. |
| Characteristic | One way readers of this dataset differ, written as a spectrum of positions from one end to the other. |
| Reader | A position on each characteristic. Readers are never named. A persona such as "home buyer" is not part of the model. |

The agent never makes a new piece. It can do two things: change an existing piece, and
change which piece comes next.

The rubric names two of its criteria in older words. Criterion 2, "Branch reasoning", is
about the justification of each piece and the links. Criterion 3, "Destinations", is
about the routes and where each one ends. The studio and the check show those names as
the rubric has them.

## The inputs

| You specify | Graded as | What the grader looks for |
|---|---|---|
| Your pieces: each one's code, its opening, its encodings and its visualization objective | Graded with the assignment that makes the piece | See "A piece is made before the story", below. |
| A justification for each piece on a route: its objective, written as the HW2 sentence, what it emphasizes and leaves secondary, as in the HW1 brief, and what it assumes of the reader | 2, Branch reasoning | The objective names a data pattern and the encodings that show it, the emphasis matches what the page does, and what it assumes is true of the piece and specific. |
| Characteristics: the ways readers of this dataset differ, each with why it matters and its positions | 1, Audience characteristics | The characteristics come from this dataset and its readers, and the positions the routes serve are a considered choice. |
| Routes: for each route, its pieces in order, the positions of the readers it serves, and why it exists | 3, Destinations | The route ends on a claim that suits the readers at those positions, and its reason sets it apart from the other routes. |
| Links: between each pair of consecutive pieces on a route, the kind of transition, what the reader notices, the question it raises, and why this transition | 2, Branch reasoning | The transition matches what changes between the two pieces, what the reader notices is a pattern visible on the first piece, the next piece answers the question, and the reason suits the readers the route serves. |
| Adaptation rules, at least two: the piece each is made on, whether it changes the piece or what comes next, and when and why in your words | 5, Adaptation rules | Each rule says when it applies and argues why the action helps those readers see the pattern. Where a rule changes the order of pieces, what that leaves is dealt with. |
| Fallback policy: when the agent declines, what it does instead, about five test asks, and the result of each | 4, Fallback policy | The policy is tested, and the results are reported, failures included. |

The check script covers the structure: every piece has a file, every piece on a route
has a justification, every route has pieces and names some readers, every two pieces
that follow each other have a link, and every rule has an action and its words. It also
holds you to three things that are easy to miss: one characteristic is marked as being
about prior knowledge, a link's question ends with a question mark, and a box with fewer
than four words, a short question included, is marked to look at again.
[REFERENCE.md](REFERENCE.md) lists every check. Everything else is read by the grader.

The check script and the grading sheet always count every problem and show every line of
the rubric. In the studio, Progress checks what the tab chosen at the top of the page asks
for: HW3, HW4 or Final project.

## A piece is made before the story

Pieces are made one assignment at a time, before the final project lays them out as a
story. You make a piece by adding a file to the story's `pieces` folder. A piece can be
written about first. Homework 3 starts with Opening A and Opening B for this, homework 4 adds
a new piece after each, and for the final project you choose Plan a piece under Pieces.
The piece is kept in `skeleton.yaml` with `planned: true` until its file is saved. For each
piece, you fill in what an agent needs to know about it:

| Group | Input | What it is |
|---|---|---|
| Opening | Audience | Who this opening should serve. |
| Opening | Opening question | The one concrete question the piece helps this audience answer first. |
| Opening | Reasoning | Why this question is a useful place for this audience to begin. |
| Opening | Analysis tasks | What must be calculated, filtered, grouped or compared to answer the question. |
| Opening | Data pattern | The pattern in the resulting data that would provide evidence for an answer. |
| Opening | Audience action | What the reader must do in the visualization to recognize that pattern. |
| Encodings | Mark, channel, what it represents | One row for each important encoding of the finished piece. |
| Visualization objective | (one box) | Why the encodings help the audience see the pattern they need to answer the opening question: what readers should compare or notice, and how a specific feature of the chart makes that easier. |

These are the Studio fields of homework 3, which makes two alternative opening pieces
for one story. Homework 3's design reflections, crossover situation, revision record and
follow-up questions go in its report and are not kept in the studio.

**Interaction and readability.** Homework 4 adds an interactive piece after each opening,
for the same audience. An opening and what follows it are a route, so the story then has
two. The new piece has the same fields as an opening, and its audience is the opening's.
Below these fields, the tab "HW4 - Interaction and readability" holds, all in your own
words, how the interaction of each new piece works, the states you tested it in, your
readability critiques of each route, and your tests of the interactive pieces on a person
who has not seen them.

The homeworks also ask for work that is not kept in the tool: images of the pieces, the design
reflections and the revision record.

While you work on homework 3 or 4, choose its tab at the top of the page. Progress then
checks your pieces as that homework asks, and lists what is still missing. Choose the tab
"Final project" when you lay the pieces out as a story. The choice is kept in
`skeleton.yaml`, as `stage` under `story`.

Under Story, a piece keeps its objective, shows its audience and its question for
reference, and gains two boxes, Emphasis and Assumes. The other inputs stay under
Pieces.

A piece is a plain page (an `.html` file) or a React component (a `.jsx` or `.tsx`
file), with its chart in D3 or Vega-Lite. The studio shows either as a page.

## The justification of a piece comes from the homeworks

You have already justified single visualizations twice. The tool asks for the same two
things, in the same words, beside each piece on a route:

- **Objective**, from HW2: "This visualization should help [audience] answer [question]
  by making it easy to [action with the data pattern] by using [encodings]." It is one
  sentence in one box.
- **Emphasis**, from the "Consideration" of the HW1 communication brief: what the piece
  emphasizes so its reader can answer the question, and what it leaves secondary.

A third box is new to this project:

- **Assumes**: what the reader must already have for the piece to make sense. It is one
  box. An assumption is of one of four kinds, and you can use them to check that nothing
  was missed.

| Kind | The piece assumes the reader | Brought from outside the story | Set up by an earlier piece |
|---|---|---|---|
| Visual | can read its chart forms, encodings and interactions | reading a scatterplot | what a color stands for |
| Semantic | knows what its words and marks mean: the terms of the subject, what one row of the data is, a method | what a median is | "the two marked homes" |
| Personal | is the reader it was built around, and has made the choices it uses | buying for themselves | a budget they set |
| Narrative | is where the story has got to: what they have been shown and accept, and the question the piece answers | nothing, this part is always made by the story | "size does not explain the gap" |

For anything an earlier piece gives, name that piece. If a sentence added to the piece
could stand in for it, say so.

No homework asked for this, because a single visualization has nothing before it. In a
story it is what tells the agent which changes are safe. Before it sends a reader past
a piece, or onto another route partway, it reads what the pieces further on assume. Only
what an earlier piece set up can go missing that way. What a reader brings from outside
is the business of the characteristics and the adaptation rules. When an assumption is
not met, the agent can show the reader the piece that supplies it first, or change the
piece so that it no longer needs it.

A justification belongs to the piece, so it reads the same on every route the piece is
on. The audience and the question are written under Pieces and shown beside the piece
for reference.

## A link names a kind of transition

A link says how two pieces that follow each other are connected, in three parts.

- **Transition**: what changes in the data between the two pieces. You choose one kind
  from the list below.
- **How**: what the reader notices on the first piece, and the question it raises that
  the next piece answers.
- **Why**: why this kind of transition suits this point in the route, for the readers
  the route serves.

| Transition | The next piece |
|---|---|
| Dialogue | answers a question the first piece asks |
| Temporal | shows another time |
| Causal | proposes a cause for what the first piece shows |
| Granularity | is more general or more specific |
| Comparison | changes one measure or one group and keeps the rest |
| Spatial | shows the same thing for another place |
| None of these | is connected some other way, which you explain under Why |

The kinds are the transition types that Hullman, Drucker, Riche, Lee, Fisher and Adar
found in published narrative visualizations ("A Deeper Understanding of Sequence in
Narrative Visualization", 2013). They count five primary kinds and treat spatial as a
kind of comparison. Their unit is one visualization, so for a piece with several charts
name the main change.

## Adaptation rules steer the agent

Every way you control the agent is an adaptation rule. A rule is made on the studio's
map, under Story, on the piece it concerns, and changes one of two things.

| Kind | What changes | What stays |
|---|---|---|
| Modify | the piece | the reader's route |
| Reroute | which piece comes next | every piece as it is |

A rule also says **when, and why**, in your own words, in one box. What a rule does is
never read from those words. The studio's checks look at them for two things only: words
too few to be an argument, and two rules that say the same, or nearly. Both are marked to
look at again. The agent is what reads them for their meaning, under Test, where it
judges from them whether the rule applies.

**Suggested, or wired.** Either kind starts as a suggestion: the agent may do it, and the
words say when. You can go further and wire it.

| | Suggested | Wired |
|---|---|---|
| Modify | the agent may change this piece | a copy adapted by hand is shown in its place |
| Reroute | the agent may take the reader elsewhere from here | an arrow from this piece to the piece that comes next |

**A reroute is one gesture.** You drag the piece onto the piece that should come next,
then say whether the reader carries on from there or comes back. You never choose a
kind of reroute. The studio names what the arrow does from where it lands:

| The arrow lands | The studio says | Then the reader |
|---|---|---|
| later on the same route | it skips the pieces between | carries on from there |
| on another route | it crosses to that route | carries on from there |
| anywhere, with "comes back" chosen | it is a detour | returns to the piece that would have come next |
| earlier on the same route | it goes back to a piece already met | carries on from there |

A piece on no route can be the target. Those are kept at the side of the map. From such
a piece the reader can only come back.

**When what a piece assumes does not hold.** A reader sent from piece A to piece B has
seen their own route up to A. The studio checks what B assumes against that, and what
the pieces after B assume when the reader carries on from there. It lists each piece
the reader has not seen that they rely on. You answer each in one of two ways:

1. **Tell the agent how to make up for it.** Each thing listed has its own box. What is
   written there is the agent's instruction for filling that gap on the fly.
2. **Use a piece adapted by hand.** Copy B's file in `pieces` under another name and
   change the copy so that it works for this reader, then choose it on the map. The rule
   then shows it in B's place. Any other piece can be chosen for this.

A gap that has neither stays a gap: under Test the reader meets the piece without what
it assumes, and nothing is added for them. The rule keeps listing it, and the check notes
it as a reminder.

**Every arrow is a new link.** It joins two pieces that the routes do not join. It is
drawn dashed until you write that link, in the same four boxes as any other. You write
it: the agent does not write a link. One left unwritten is a reminder in the studio and
in the check, and never a problem.

The studio reads a piece's Assumes as needing every piece it names. A sentence such as
"it does not need Is it size? first" is therefore read as relying on that piece, and so
is "either The pattern or Your budget". If you see a reminder that does not apply,
reword the sentence or leave it.

**The fallback policy** is what happens when no rule can help: a reader asks something
no rule fits, or an action cannot be done without leaving a piece short of what it
assumes. You write when the agent declines and what it does instead.

**A test ask and its result.** A test ask is a question your routes do not cover, with
the piece the reader is on when they ask it. Its result has two parts, and both are
needed before the ask counts as tried:

- **What the agent did**: it changed a piece, it changed what came next, or it declined.
  "Try it" runs the ask under Test, and "Record this result" keeps what the agent did.
- **"did it answer?"**: it answered the ask, it partly answered, or it did not answer.
  This is your own judgement, so the studio never fills it in. Choose it in the box
  beside what the agent did.

A note on what happened goes in the last box. An ask that was not fully answered needs
one. In `skeleton.yaml` the two parts are `did`, which is `modified`, `rerouted` or
`declined`, and `ok`, which is `yes`, `partly` or `no`. The asks the agent declines are
a list there, `decline_when`, with one ask to a line.

## Readers are positions, not people

You never name an audience. You write the characteristics, and from then on a reader is
referred to only by position: a route says which positions it serves, and a rule says in
its own words which readers it is for. This is deliberate. Naming a persona first and
placing it afterwards teaches that the persona is the audience and the characteristics
are paperwork.

A route names at least one position, and nothing else constrains the choice. You can
name one position, several on one characteristic, or one on every characteristic, and
can leave a characteristic out. The tool does not decide whether the choice is a good one. It shows
what follows from it: beside each position, the routes that serve it, or that none does.
A position no route serves is a reader the story leaves out.

## Left to the written report

Four things the rubric's Excellent level asks for are reflection on the design, so you
write them in the report and the tool has no input for them:

- who the story does not serve (criterion 1);
- a second fallback policy, compared with the first on the same test asks (4);
- one piece shown adapted for readers at two positions, with an argument that the
  difference is more than cosmetic (5);
- what no adaptation rule may change (5).

## How pieces and the agent work

- A piece is one file of your own code, in one of two forms: a plain page in HTML, CSS
  and JavaScript, or a React component, in JavaScript or TypeScript. Its chart is drawn
  with D3 or Vega-Lite. You add the file to the story's `pieces` folder, and the studio
  finds it. The studio makes no file and offers no template.
- The agent works from two things: the pieces as you wrote them, and the adaptation
  rules in plain language. It reads a piece's own code to adapt it.
- Everything the agent does is steered by an adaptation rule, of one of two kinds:
  modify, which changes a piece, and reroute, which changes what comes next. The
  fallback policy only covers what the rules cannot.
- A reroute is wired from one piece to another by you. Where nothing is wired, the
  agent decides where the reader goes, from each route's readers and reason, each
  piece's objective, and what each piece assumes.
- Nothing checks the agent's edit to a piece. No script confirms that an adapted piece
  still draws, or that its claim and numbers are unchanged. Reading the story under
  Test, and recording what happened, is how you find out.
- The studio runs the agent under Test, where you read the story as a reader at
  positions you choose, and try your test asks. The agent sorts the rules for that
  reader, changes a copy of a piece and never your file, follows a wired arrow exactly,
  and declines under the fallback policy when no rule fits. Each thing it does is one
  of the three results a test ask records. [REFERENCE.md](REFERENCE.md) describes it.

## Worked example: the housing story

Every value below is in [housing-final/skeleton.yaml](housing-final/skeleton.yaml), and the
studio shows it when you open the story `housing-final`. Homework 3 and homework 4 have an
example of their own, `housing`: two static openings, each for its own audience, and an
interactive piece after each.

### Pieces

The story has eleven pieces, each a full page in one file under `housing-final/pieces/`.
Eight are in the story, on its two routes: four plain pages (`.html`), two React
components in JavaScript (`.jsx`) and two in TypeScript (`.tsx`). Each holds its own
chart code and answers the reader, and each is justified under Pieces and beside it on
its route. The other three, Test bedrooms, Test elevation and Test size, are examples of
how a piece can be written. They are on no route and nothing is written about them.

| Piece | Its chart |
|---|---|
| The pattern | Every home on one price per sq ft axis, one lane per city |
| Is it size? | Median price per sq ft in seven size bands, city over city |
| The very top | All homes on a plain price axis, with a price line to drag |
| Building age | A mosaic per city: year built by bedrooms, colored by price per sq ft |
| Your budget | Asking price against floor area, with a median line per city |
| Bedrooms | Listings within budget, stacked by bedroom count, city against city |
| Home by home | Each New York home beside its San Francisco twin in price |
| Your shortlist | A flow from every listing to the homes left after each choice |

The justification of one piece, The pattern:

| Input | Value |
|---|---|
| Objective | This visualization should help a reader new to both markets answer whether New York asks more for the same space by making it easy to compare the middle half of each city's prices per square foot by using one lane of dots per city on a shared price per sq ft axis, with a bracket over the middle half and a ring on each median. |
| Emphasis | The two brackets and the ringed medians stand out. Floor area and full asking price are left out, and homes above $3,000 a square foot are only counted at the edge. |
| Assumes | Reading one dot per home placed along a single axis, and knowing what price per square foot and a median are. Nothing from an earlier piece, so it can open a route. |

Its two assumptions are visual and semantic, and both are things a reader brings. Two
other pieces assume something an earlier piece set up, of the personal kind. Bedrooms
assumes "A budget, which the reader sets on Your budget. A default budget stated on this
piece could stand in for it." Your shortlist begins "The reader's budget and bedroom
count, from Your budget and Bedrooms. A sentence cannot stand in for these, because the
list is built from them."

### Audience characteristics

The story has three characteristics. One is shown.

| Input | Value |
|---|---|
| Name | Comfort with statistics and charts |
| Why it matters here | Every comparison between the two cities is a comparison of medians over skewed prices. A reader who does not know what a median is reads a different story from one who asks how wide the spread is. |
| Position `everyday` | Reads prices and listings. Has not met a median or a log axis. |
| Position `chart-reader` | Comfortable with medians, distributions and scatterplots. Asks how many homes are behind a number. |
| Position `analyst` | Fits models. Wants the regression, not the picture. |

The other two are "Whose decision the story feeds" (`own-purchase`, `advising`,
`reporting`) and "Familiarity with the two housing markets" (`newcomer`, `one-city`,
`professional`).

### Routes

The two routes name their readers differently, which the tool allows. Route 1 names
positions on two characteristics. Route 2 names two positions on one. They share the
piece Building age.

| Input | Route 1 | Route 2 |
|---|---|---|
| Name | Why does New York ask more? | What does my budget get me? |
| Pieces in order | The pattern, Is it size?, The very top, Building age | Your budget, Bedrooms, Building age, Home by home, Your shortlist |
| Readers it serves | market: `newcomer`. statistics: `everyday`, `chart-reader`. | stake: `own-purchase`, `advising`. |
| Why it exists | A reader who knows neither market arrives with the reputation that San Francisco costs more, and these listings say the opposite. The route tests the easy explanations one at a time, with medians and counts and no model, so it suits a reader up to a chart reader and not an analyst. It ends on building age because that is the one explanation the listings partly support. | A reader choosing a home, for themselves or with a client, needs a budget and a bedroom count on the page, to see what each city leaves and what each way of keeping a city costs. It ends on the shortlist because this reader has a choice to make, and the list is what they take away. |

Four positions are served by no route: `analyst`, `reporting`, `one-city` and
`professional`. Those are the readers this story leaves out.

### Links

The three links of route 1. Route 2 has four more.

| From, to | Transition | What the reader notices | The question it raises | Why this transition |
|---|---|---|---|---|
| The pattern, Is it size? | Causal | The bracket around the middle half of New York's homes begins about where San Francisco's ends, so the two cities barely overlap on price per square foot. | Are New York's homes just small? | The reader has just seen a gap and wants a reason for it. Size is the first reason most people reach for, so the route tests it first. |
| Is it size?, The very top | Causal | New York's multiple over San Francisco climbs from the smallest size band to the largest, so the gap is widest where a reader expects it to close. | Is it a few huge prices? | Size did not explain the gap. The route moves to the next cause a reader is likely to suspect, which is a few extreme prices. |
| The very top, Building age | Causal | New York has more homes above the price line, but they sit far out on the axis and a median sits in the middle, so they can only nudge it. | Does building age explain it? | Two causes have failed. Building age is the last one these listings can test, and the only one they partly support. |

Route 2 uses two other kinds. From Your budget to Bedrooms is a comparison: the budget
stays and the measure changes from floor area to bedrooms. From Building age to Home by
home is a change of granularity, from medians in tiles to one home.

### Adaptation rules

The file has seven rules. Two are for every piece. The other five are made on a piece
and show each thing the map draws.

| Rule | Made on | What it is | What the map shows |
|---|---|---|---|
| gloss-the-median | every piece | modify, suggested | listed above the lanes |
| show-what-backs-the-number | every piece | modify, suggested | listed above the lanes |
| mark-the-city-they-know | The pattern | modify, suggested | a second edge behind the piece |
| to-the-budget-route | Is it size? | reroute to Your budget | an arrow across to the other route: it crosses |
| the-very-top-on-request | Your budget | reroute to The very top, then back | The very top beside the lane, with an arrow in and an arrow out to Bedrooms: a detour |
| skip-building-age | Bedrooms | reroute to Home by home | an arrow passing round Building age: it skips it |
| no-shortlist-for-advisers | Home by home | reroute, suggested | a dashed mark, and no arrow |

The words of one of them, to-the-budget-route: "When the reader asks what they could
afford, or what a sum of money they name would buy, because a reader who brings up their
own money has stopped asking why the cities differ and started asking what they can
buy. They land on the first piece of the budget route, so they set a budget before any
piece that uses one, and the agent sets the budget marker to any sum they named."

What the studio lists for the three that are wired:

- **to-the-budget-route.** Your budget assumes nothing from an earlier piece, and every
  piece after it relies only on pieces the reader will now meet, so nothing is listed.
  The link from Is it size? to Your budget is written, so the arrow is solid.
- **the-very-top-on-request.** The very top relies on The pattern, which a reader of the
  budget route has not seen. The rule tells the agent how to make up for it: say in one
  sentence that New York's median price per square foot is above San Francisco's. Its
  two new links are not written, so they are drawn dashed and the check lists them as a
  reminder.
- **skip-building-age.** Home by home relies only on Your budget, which the reader has
  seen, so nothing is listed. The link from Bedrooms to Home by home is not written
  either, and is listed the same way.

### Fallback policy

The policy and six test asks are in the file. No result is recorded in it, so Progress
shows that line as not written. Each ask can be tried with "Try it" under Test. The two
results below are invented, to show what a recorded result looks like.

| Input | Value |
|---|---|
| It declines when | The ask needs something the dataset does not have, such as neighborhoods, sale prices or a trend over time. |
| What it does instead | Say in one sentence what these listings cannot show, then offer the piece on the reader's route that comes closest. When an action would leave a piece without something it assumes and one added sentence cannot supply it, keep the route as it is and answer in words. |
| Test ask | On Your budget: "Is the gap just a few very expensive homes?" |
| Result (invented) | Changed what came next. It answered the ask. Note: it showed The very top after Your budget, then went on to Bedrooms. |
| Test ask | On Bedrooms: "Which neighborhood has the cheapest three-bedroom homes?" |
| Result (invented) | Declined. It did not answer the ask. Note: it said the listings name no neighborhoods, which is what the policy intends. |
