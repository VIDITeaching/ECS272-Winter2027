# The story studio: reference

The story studio is the authoring tool for the course project. It is a page where you
justify the pieces of your data story, one assignment at a time, and then lay them out as
an agentic story for the final project. Everything you write there goes into one file,
`skeleton.yaml`, and a script checks that file. Under Test, the studio plays the story
from that file, with an agent that acts on your adaptation rules and your fallback policy.

[INPUTS.md](INPUTS.md) explains the model: what a piece, a route and a link are, what you
specify, and what each part is graded on. Read it before the final project. This file
covers how to run the tools and where things are kept.

```
stories/
  INPUTS.md            the model, the inputs and a worked example
  studio.mjs           serves the studio page
  studio/              the studio page itself
  check.mjs            checks a skeleton from the command line
  lib/skeleton.mjs     the checks, shared by both
  lib/edit.mjs         saves one box into skeleton.yaml without disturbing the rest
  lib/saved.mjs        writes the file safely
  lib/starter.mjs      starts a new story folder
  lib/openings.mjs     for homeworks 3 and 4, starts the pieces and gives each new file its place
  lib/pieces.mjs       finds the pieces under pieces/, shows each as a page, builds React pieces
  lib/read.mjs         what the agent does for a reader under Test, and the changed copies of pieces
  lib/agent.mjs        the calls to the model, and a stand-in for them
  lib/ready.mjs        says what to do when Node is too old or the libraries are not installed
  lib/report.mjs       lays a skeleton out as a grading sheet
  housing/             the worked example for homework 3 and homework 4
  housing-final/       the worked example for the final project
    skeleton.yaml      everything written about the story
    pieces/            the pieces: one .html, .jsx or .tsx file each, or a folder
      housing.csv      the data every piece reads
      common/          the styles and helpers the pieces share
```

Your own story is a folder beside `housing/`, with the same two things in it: a
`skeleton.yaml` and a `pieces` folder. The studio makes it when you start a new story.

## Running it

The tools need Node 20 or newer. Check with `node --version`. With an older Node they
stop and say so. In the `stories` folder, install once:

```bash
npm install
```

This adds the libraries the studio serves to pieces and the one that calls the model,
about 100 MB. npm may end with a line about vulnerabilities in the charting libraries.
The studio runs on your own computer only, and `npm audit fix --force` would install
versions it was not written for, so leave that line be. Then start the studio:

```bash
npm run studio
```

Open http://localhost:5180. Only this computer can reach the page. To use another port,
run `npm run studio -- --port 5190`. If the port is already in use, the studio says so
and names this option. Stop the studio with Ctrl-C.

The same checks can be run without the page:

```bash
npm run check -- housing-final
```

This prints what the studio checks: how many pieces the story has, its routes, where it
stands on each line of the rubric, the notes, anything to look at again, and the problems
to fix. Its last line is always a summary: how many problems there are, and how many
rubric lines are not written yet. `--report` also writes `<story>/report.html`, the
grading sheet. `--all` prints one line per story, with a heading that says what its
numbers mean. The check ends with a status other than 0 when a story has problems, and
so does `--all` when any story has.

The check and the grading sheet always count every problem and show every line of the
rubric, whichever tab is chosen at the top of the page. Their notes follow that tab, as
the studio's do. So for a story on the HW3 or the HW4 tab, they list problems that
Progress does not count yet.

Some terminals drop the `--` before an option. The options are still read without it, so
`npm run check housing-final --report` and `npm run studio --port 5190` work too.

## Pieces

A piece is one full page of the story, with its charts, its words and its claim. It is
one file of your own, directly under `stories/<story>/pieces/`:

- **A plain page**: a file ending in `.html`, written in HTML, CSS and JavaScript.
- **React**: a file ending in `.jsx`, or `.tsx` for TypeScript, whose default export is
  the component. It needs no code to mount it, and it is given no props.

The chart is drawn with D3 or Vega-Lite. Both forms can write `import * as d3 from "d3"`,
and likewise for `vega`, `vega-lite`, `vega-embed` and `react`, because the studio serves
those libraries itself. In a plain page, the import goes in a `<script type="module">`.
No bundler is set up and nothing is built by hand. Any other library is loaded from a
CDN by its full address.

A piece cannot be an image, a notebook, or a Vue or Svelte component. The agent adapts a
piece by changing its code.

### Making a piece

Add a file to the story's `pieces` folder. That is all. "Show the folder" on the page
opens the folder. The studio lists the piece as soon as its file is saved, named after
the file, so `price-by-city.html` and `PriceByCity.tsx` both appear as "Price by city".
For the final project, the name can be changed in the studio. The studio writes no file
for you.

**For homework 3**, a story has two pieces from the start, Opening A and Opening B, so that
each can be written about before its file exists. Save the file under any name. The
studio gives it to the piece that is written about and waits for its file, and the piece
takes the file's name. If both are written about and wait, the page asks which opening
the new file is for. The "…" menu beside the file's name moves a file to another piece, or swaps
two files.

**For homework 4**, each opening starts a route, and each route has a new piece after its
opening, New piece A and New piece B, which can be written about before their files exist
too. While one of them waits, the page asks which route each new file is for. Choose No
route for a file that is for neither of them. It is then listed under "Not on a route",
and can be put on a route from there, also in place of the file the new piece has.

For the final project, to write about a piece before its file exists,
choose "Plan a piece" under Pieces and name it. It is listed with "No file yet" and the
file name to save, such as `price-by-city.html`, and counts as a problem until that file
is saved. What you write is kept. "Remove this plan" takes it off the list again, once
no route or rule uses it.

A data file goes beside the piece, in the same folder, and is loaded by its name, as in
`d3.csv("prices.csv")`. Code that several pieces share goes in a folder under `pieces`,
so that it is not taken for a piece. A piece with many files of its own can be a folder
too, `pieces/<name>/`, holding `index.html`, or `Piece.jsx` or `Piece.tsx`.

**Which files a piece can load.** The studio serves a piece the files of these kinds,
from the story folder, and nothing else:

| Kind | File endings |
|---|---|
| Code and styles | `.html` `.js` `.mjs` `.css` |
| Data | `.csv` `.tsv` `.txt` `.json` `.geojson` `.topojson` `.ndjson` `.jsonl` `.xml` `.yaml` `.yml` `.md` `.xlsx` `.xls` `.parquet` `.arrow` `.feather` `.sqlite` `.db` `.zip` `.gz` `.bin` `.wasm` `.pdf` |
| Pictures | `.svg` `.png` `.jpg` `.jpeg` `.gif` `.webp` `.avif` `.ico` `.bmp` |
| Fonts | `.woff2` `.woff` `.ttf` `.otf` |
| Sound and video | `.mp4` `.webm` `.mov` `.m4v` `.mp3` `.wav` `.ogg` `.m4a` `.vtt` |

A file of any other kind is answered as not found, and so is a file whose name starts
with a dot and anything under a `node_modules` folder. A React piece can also `import`
some files directly: `.json`, `.geojson` and `.topojson` as data, `.csv`, `.tsv`, `.txt`,
`.md`, `.xml`, `.ndjson` and `.yaml` as text, and pictures and fonts as an address to
use in the page. A plain page loads every file with `fetch` or a loader such as `d3.csv`.

A React piece can be built from other components, to any depth. A component file that a
piece imports is a part of that piece and is not listed as a piece itself, whether it is
beside the piece, in a folder such as `pieces/parts/`, or in the piece's own folder. A
change to a part, or to any other file the piece is built from, redraws the piece. Two
files that import each other are both listed, because neither is clearly the part.

A file in `pieces` that cannot be a piece is named on the page with the reason: a
Python file, a Vue or Svelte component, a page ending in `.htm`, a second file that
would have the same name as a piece that is already there, or a file whose name has no
letter from a to z and no digit, such as one written wholly in another script. The
studio makes the name it uses in `skeleton.yaml` from those letters and digits, so give
such a file a name that has some.

A plain page that uses `import` in a script that is not a module stays empty, because
the browser stops at that line. The studio and the check say so, and what to write:
`<script type="module">`.

### What a piece must hold

A piece holds its own chart. The code that draws the chart, and the code that answers
the reader when they point, click or drag, is in the piece's file or in files under the
story's `pieces` folder. The studio runs the piece exactly as it is written, and the
agent changes a piece by changing that code.

So a piece must not be built in either of these ways:

- **A picture of a chart.** A screenshot, or an SVG or PNG exported from a notebook or
  another tool, placed in a page. It stays still in the studio and gives the agent
  nothing to change.
- **A page that borrows its chart from another app.** A page whose script calls drawing
  code kept outside the story folder, or that only shows a chart made elsewhere. It
  breaks when that other code changes, and it does only what that code allows.

Libraries are fine: D3, Vega, Vega-Lite and React by name, or any other from a CDN.
The studio cannot tell either case from a real piece, so it gives no warning. A grader
can tell, and such a piece does not count.

### Changing, renaming and removing a piece

Edit the file with any editor. The studio shows the change as soon as the file is saved.
A piece runs on the page as itself, under the name of its file: it can be
clicked, typed into and watched move. A React piece that does not compile shows the error
in place of the chart, with the file and line. One that has no default export, or that
stops while it draws, says so in the same place.

For homeworks 3 and 4, what you wrote about a piece stays with it when you rename or
delete its file: the piece takes the new name, or waits for a file again. The rest of this
section is about the final project.

To remove a piece, delete its file. A planned piece has no file yet, and "Remove this
plan" takes it off. The piece is then no longer shown or counted. What you wrote about it
stays in `skeleton.yaml`, and comes back if a file of that name does, or when you plan a
piece of that name. A deleted piece that a route or a rule still uses stays on the map,
marked as a problem, until it is taken off or its file is put back.

Renaming a file makes a new piece, for the same reason: the studio knows a piece by its
`id`, which is the file's name in small letters with dashes, so `PriceByCity.tsx` has the
id `price-by-city`. To keep what you wrote when you rename a file, open `skeleton.yaml`
and change the old id to the new one wherever it stands for the piece: on the piece's own
`id:` line, in the `pieces` list of each route, in the `id`, `from` and `to` of each link,
in the `at`, `to` and `shows` of each rule and the names under its `fill`, and in the
`at` of each test ask. If the studio has already listed the new file as an empty piece,
delete that new entry first. The piece keeps the `name:` it had, which is what the studio
shows. Change it in the Name box under Pieces if the new file name should show instead.

### The housing examples

`housing` is the worked example for homework 3 and homework 4: two routes of one story, each
for its own audience. Each route has a static opening and an interactive piece after it, with
the boxes of both homeworks filled in.
`the-pattern.html` and `price-by-home-size.html` are plain pages, and `Bedrooms.jsx` and
`HomesByBudget.jsx` are React. Each is one file beside the data file, `housing.csv`. The
story opens on the HW3 tab, so choose the HW4 tab to see the new pieces.

`housing-final` is the worked example for the final project, with the same data. It has
eleven pieces. Eight are in the story, on its two routes, and show each form. Four are
plain pages (`the-pattern.html`, `the-very-top.html`, `your-budget.html`,
`home-by-home.html`), two are React in JavaScript (`IsItSize.jsx`, `Bedrooms.jsx`) and
two are React in TypeScript (`BuildingAge.tsx`, `YourShortlist.tsx`). Each holds its own
chart code, drawn with D3, and answers the reader: a value is dragged by its dark pill,
a home or a tile is pointed at or picked. A React piece keeps the rules only it needs in
a css file beside it, such as `Bedrooms.css`. All share one data file, `housing.csv`,
and a folder, `common/`, with their look and a few helpers.

The other three are examples of how a piece can be written, and are on no route:
`TestBedrooms.tsx` draws its charts with Vega-Lite, `TestElevation.jsx` is a React piece
with another layout, and `test-size.html` is a plain page with buttons, a hover read-out
and an animated change. The studio and the check list them as pieces on no route, which
is a reminder and not a problem.

The folders `client/`, `server/` and `modules/` above this one hold an earlier pilot app
that tells the same story. The housing pieces here use none of its code.

The data in `housing.csv` is from R2D3, "A Visual Introduction to Machine Learning"
(https://r2d3.us/visual-intro-to-machine-learning-part-1/), under the license
[CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). The two comment
lines at the top of the original file were removed. The data has 492 listings from around
2015, and at least 33 of them repeat another one. It is a small sample and does not
describe either market as a whole.

## Starting a story

1. Choose "Start a new story…" from the Story menu and name it. This makes
   `stories/<name>/` with an empty skeleton and a `pieces` folder. It starts on the first
   tab at the top of the page, "HW3 - Piece specification".
2. Fill in the boxes of Opening A and of Opening B. Then save an `.html`, `.jsx` or `.tsx`
   file for each in the story's `pieces` folder, and fill in its encodings and its
   visualization objective. "Show the folder", at the top of the page, opens the folder.
3. For homework 4, choose the tab "HW4 - Interaction and readability". Each opening now has
   a new piece after it. Fill in the new pieces, save a file for each in the same folder,
   write how the interaction of each works, test each in three states, and write the
   readability critiques of each route and a reader test.
4. For the final project, choose the tab "Final project". For each piece you add, save its
   file, or first choose "Plan a piece" to write about it before the file exists.
   Under Story, add the characteristics of your readers in the side panel, with the
   positions on each.
5. The map has the routes of homework 4. Add pieces to them at the foot of their lanes, in
   order. "Start a route" makes another. Choose a route's name to say which readers it
   serves and why it exists.
6. Choose each piece on the map to say what it assumes, and the label between two pieces
   to write their link.
7. Make the adaptation rules, which steer everything the agent does. Start each with
   "+ Rule" under the piece it concerns.
8. In the side panel, write the fallback policy for what the rules cannot handle, and
   about five test asks.
9. Under Test, read the story as a reader would, and choose "Try it" under each test ask.

"Progress", at the top right, opens a list of what is still missing, for the homework or
the final project whose tab is chosen. Nothing there stops you: a note or a problem never
blocks a save, and for the final project a story with a route can be read under Test
whatever is missing.

To delete a story, open "Progress" and choose "Delete this story…" under Story, then type
the story's folder name, as the page shows it, to confirm. A story whose `skeleton.yaml`
the studio cannot read has the same button on the page that says so. "Move to Trash"
("Move to Recycle Bin" on Windows) then moves its folder, `stories/<name>/`, with its
pieces, data and `skeleton.yaml`, to your computer's Trash or Recycle Bin, and the studio
opens another story. The studio never deletes a story for good. To bring one back, move
its folder back into the `stories` folder. If the folder cannot be moved, the studio says so
and why, leaves the story as it is, and shows its folder in a window. On Windows, a story on
a network drive or a USB stick is not moved, since Windows would delete it for good there.
The studio does not offer this for `housing` and `housing-final`, the course's worked
examples.

## The page

The page has three tabs at the top, one for each homework and one for the final project.
The one chosen decides what the page shows and what Progress checks, and the tabs stay
in view when the page is scrolled. The choice is saved in `skeleton.yaml`. On the worked
examples it is only kept while the studio runs, so that their files stay as the course
repo has them, and `npm run check` goes by the tab in the file. Choosing another tab
keeps what you wrote. A new story starts on HW3. A story whose `skeleton.yaml` has no
`stage`, or one other than `hw3`, `hw4` and `final`, is read as Final project once it
has a route or an audience characteristic, and as HW3 before that.

- **HW3 - Piece specification** shows the openings.
- **HW4 - Interaction and readability** shows the routes. Each starts with an opening and
  the new piece that follows it.
- **Final project** shows the whole story. The left side then has three tabs, Pieces,
  Story and Test, and there is a panel on the right. "Side panel", at the top, closes and
  opens it: the button is filled while the panel is open. The panel's left edge
  can be dragged to change its width, and a double click on the edge gives it back its own
  width. The map keeps its size when the panel is widened: it scrolls sideways in its own
  space beside the panel, and fades at an edge that has more past it. The open piece under
  Pieces, and its boxes, shrink to the space they have.

"See at full size", at the right end of the tabs, opens the pieces in a large window. On
the HW3 tab it starts with the opening chosen, on the HW4 tab with the new piece of the
route chosen, and on the Final project tab with the piece chosen. The names at the top
of the window switch between the pieces, and "Close" goes back to the page.

**Pieces** is where each piece is justified. For homeworks 3 and 4 it is the whole page,
and "Show the folder", beside "See at full size", opens the folder for the pieces and
their data. The path of the folder is shown there when the window has room for it. For
the final project it is the first tab at the left.

For homework 3 it has a row for each opening, with its audience and a thumbnail. The
boxes of the opening chosen are under the rows, and the piece itself runs beside them,
under the name of its file. Encodings and Visualization objective show once the piece
has its file. For all three, a piece runs there as itself, so it takes clicks, drags and
keys.

For homework 4 it has a row for each route, with the audience and the two pieces. The
two pieces of the route chosen are under the rows, side by side: the opening at the left
and the new piece at the right, each with its page. What you wrote about the opening is
there to read, beside the boxes of the new piece. Both pieces stay in view as you scroll
down, as far as the reader tests. The line under them can be dragged to change their
size, or all the way up to hide them, and a double click on the line gives them back
their own size. In a small window they scroll with the rest of the page. The audience of
the new piece cannot be edited, because pieces on the same route need to follow the same
audience. Below the boxes is what homework 4 adds: the interaction and the states tested
of the new piece, the readability critiques of the route, and at the end of the page the
reader tests, in which the reader can comment on either route. These show once the new
piece has its file. When the rows are scrolled out of view, the routes are at the right
of the tabs, and choosing one there opens it at the same part of the page. A piece on
neither route is in the last row, "Not on a route".

For the final project the rows are the same, with every piece of a route in order, and the
piece chosen opens by itself. A piece planned before its file is among them.

The boxes of a piece have two parts. Homework 4 shows both on one page, and the final
project has a tab for each.

- **Piece specification** holds what homework 3 asks for. Opening is the audience, the
  opening question, the reasoning, the analysis tasks, the data pattern and the audience
  action. Encodings is each important mark, its channel, and what that represents.
  Visualization objective is the objective sentence. Homework 3's opening guidance,
  crossover situation and revision record go in its report and are not kept in the studio.
- **Interaction and readability** holds how a piece's interaction works, the states you
  tested it in, the readability critiques of its route, and the reader tests for the
  story. The section "Interaction and readability", below, covers them.

**Story** is the map. It shows every route as a lane of small pieces, side by side,
each lane on its own shaded column. Everything about the routes is made here, and what
is chosen opens beside it, in place.

- The name of a route opens its name, the positions of the readers it serves, and why it
  exists. Any positions can be named, on one characteristic or several, and at least one
  is needed. The route can be deleted there. "Start a route" is at the right of the
  lanes, and "+ Add a piece" is at the foot of each lane.
- A piece opens with its audience and question shown, and three boxes: its objective,
  carried over from Pieces, and what it emphasizes and what it assumes of the reader,
  which are new here. It can be moved earlier or later on its route there, or taken off it.
- The label between two pieces opens their link: the kind of transition, what the reader
  notices on the piece above, the question that takes them to the piece below, and why
  that transition suits the route.
- Pieces on no route are kept in a lane at the right. A piece appears there when its
  file is added to the `pieces` folder, or when it is planned under Pieces.

Adaptation rules are made on the map too.

- "+ Rule" under a piece opens a rule beside it. You choose which of two things it
  changes, the piece or what comes next, and write when and why in one box. Left like
  that it is a suggestion, marked with a dashed outline. "+ Rule" above the lanes makes
  a rule for every piece.
- A reroute is wired by dragging the piece onto the piece that should come next, or by
  choosing that piece on the map. You then say whether the reader carries on from there
  or comes back. The studio names what the arrow does: it skips pieces, it crosses to
  another route, or it is a detour. A detour's piece sits beside the lane, with an arrow
  in and an arrow out.
- A modify is wired by choosing a piece adapted by hand. You make it by copying the
  piece's file in `pieces` under another name and changing the copy. It sits beside the
  piece and is shown in its place. A piece with a modify rule has a second edge behind it.
- An arrow is a new link, dashed until it is written, and choosing it opens that link.
- A wired rule lists what does not hold for the reader: each piece they have not seen
  that the piece they land on, or the pieces after it, rely on. Each has a box for
  telling the agent how to make up for it, and a piece adapted by hand can be chosen
  instead.

**Test** plays the story as a reader would meet it. The section "Test", below, covers
it.

The side panel holds what belongs to the whole story, in three tabs: audience
characteristics, adaptation rules and the fallback policy. Audience characteristics
shows each as a button, with another one to add to them, and opens the chosen one.
Beside each position are the routes that serve it, and a position's name can be
corrected in its own box. Adaptation rules lists the rules, and choosing one opens it on
the map. Readers are not named: a reader is a position on each characteristic. Under
Fallback policy, each test ask has "Try it", which runs the ask under Test, and then
"Record this result", which keeps what the agent did. Whether that answered the ask is
yours to judge, in the box beside it that reads "did it answer?". An ask counts as tried
once it has both.

A button that adds something with a name of its own, a piece (Plan a piece), a
characteristic, a position or a route, shows a box for the name once it is chosen. A name
that cannot be used, such as one that is already taken, says why under the box and stays
there to be changed. A name in any script works: the studio makes the name it keeps in
the file from the letters a to z and the digits, and files a name that has none under a
number, such as `route-3`. A planned piece is filed under the name its file will need, as
a file's own name gives it, so "Price by city" and `PriceByCity.tsx` both give
`price-by-city`. The others, such as "Add an encoding", "Add a critique" and "+ Rule",
add an empty one at once.

"Progress" opens as a pop-up from its button and takes no room on the page. It starts
with the story's title and, for the final project, your name. The rest follows the tab
chosen at the top of the page.

- **HW3**: Progress lists the problems with your pieces and the title, and what each
  piece still lacks: its file, and the boxes that are empty. When nothing is left it says
  "Nothing missing".
- **HW4**: Progress lists the same problems, and what each route still lacks: the file and
  the empty boxes of its two pieces, how the new piece's interaction works, its state
  tests, and the readability critiques. The reader tests are last. What waits for the file
  of a new piece is listed once that file is saved. When nothing is left it says "Nothing
  missing".
- **Final project**: Progress shows the order of work, every problem the checks found,
  and one line for each thing the tool holds for a rubric criterion. "Open the grading
  sheet" there shows what you wrote for each criterion, laid out against the rubric.

Selecting a line opens the place where it is written. With HW3 or HW4, Progress shows no
rubric and no link to the grading sheet. `npm run check` and the grading sheet count every
problem and show the whole rubric, whichever tab is chosen.

Controls carry names only. What a box is for is behind the info mark beside its heading:
rest the mouse on the mark, or click it. A "Graded" mark names the rubric criterion a
group of boxes counts toward.

### Saving

A box saves into `skeleton.yaml` when you leave it, and when the page is closed or
hidden. Only the lines of that box change, so the file's comments and layout stay as
they were and a `git diff` shows the one edit. A box holds one paragraph: a line break
typed in it is saved as a space. The header says "Saved" only when everything typed is
in the file. If the studio is not running, the page keeps the change, says so, and
saves it once the studio answers again.

The file can also be edited by hand, and the page redraws when it is saved. If a box
was changed somewhere else while you were typing in it, in another tab or in the file,
the studio does not write over either version. It shows both and lets you choose.

What is removed cannot be put back in the studio. Before it removes a critique, a test, an
encoding or another part that has words in it, the studio asks, in the place of the button.
An empty one is removed at once. It always asks about a route and an audience
characteristic, because other parts of the story use them. For an older version of the
file, use git.

## Test

Test is where you read your own story as a reader, and try the test asks you wrote. It
asks for nothing that is graded and saves nothing, apart from a result you choose to
record under a test ask.

**What it does.** You choose a position on each characteristic, or leave one not set,
and a route. Routes that serve the chosen positions are marked, and any route can be
chosen. "Start" shows the route's first piece, running as itself. "Next" and "Back" move
along the route. "Ask" sends something the reader says on the piece. "What the agent
did" lists each thing the agent has done, the newest first: whether it changed the
piece, changed what comes next or declined, the adaptation rule it applied, and what it
said to the reader. "Rules in play" shows how the agent sorted the rules for this reader
at the start, with its reason for each.

The agent does only what the rules allow. It never makes a piece.

- At the start it sorts every rule: the rule applies from the reader's positions alone,
  it waits for the reader to ask, or it does not apply.
- On arriving at a piece, a modify rule that applies from the start acts. A wired one
  shows the piece adapted by hand. A suggested one has the agent change a copy of the
  piece, which is shown once it is ready.
- On Next, a reroute that applies from the start acts. A wired one follows its arrow,
  and comes back afterwards when the rule says so. For a suggested one the agent chooses
  the piece. Otherwise Next follows the route.
- On an ask, the agent says which rule fits and the rule's action is taken. A wired
  target is always the one in the file. When no rule fits, the agent declines and does
  what the fallback policy says.
- A reader who arrives by a rule that says how to make up for a piece they have not seen
  gets the arrival piece changed in that way.

To change a piece, the agent is given the text of the piece's main file and returns
exact replacements. The studio applies them to a copy that it keeps in memory and serves
at the piece's own address. Your files are read and never written. If a replacement does
not fit the text, the agent is asked once more, and after that the piece is shown as it
was and the outcome is that the agent declined.

**The key.** The agent is a model, called with your own key. Put this line in a file
named `.env` in the `stories` folder, or in the folder above it:

```
ANTHROPIC_API_KEY=your-key
```

This works the same on Windows, macOS and Linux, in any terminal, because the studio
reads the file itself. Each setting is one line, written `NAME=value`. Whatever follows
a `#` after a space is a comment. Make the file in an editor such as VS Code and save it
as UTF-8, under the name `.env` and nothing more. Two slips are common on Windows, and
the studio names either one when it starts and under Test:

- Notepad saves the file as `.env.txt` unless "All files" is chosen as its type.
- Windows PowerShell writes UTF-16 when `echo` is sent to a file with `>`, which the
  studio cannot read. Do not make the file that way.

A variable that is already set in the terminal is used first. `.env` is ignored by git.
A key that belongs to an organization and not to a workspace also needs
`ANTHROPIC_WORKSPACE_ID`. The model is `claude-opus-5-5`, and `STORY_MODEL` names
another. If the model's own safety checks refuse a request, the service tries it on
the model it recommends instead. Without a key, Test still shows each route in order,
and says that rules and asks need one.

**What it costs.** Every call is charged to the key: one at each Start, one for each
ask, one for each piece the agent changes, and one when the agent chooses the next
piece. A changed copy is kept while the studio runs, so going Back and coming again does
not pay twice. The story's text is sent with each call, and a change also sends the
piece's code.

**Its limits.**

- Nothing checks an edit. A changed piece can show a wrong number or stop working, and
  only the reader will notice. A React copy that does not compile shows the error.
- An edit takes tens of seconds. The piece is shown as it is until the copy is ready.
- Only the piece's main file is edited. Styles, data and helpers in other files stay as
  they are.
- The agent does not write the link for two pieces that a rule brings together. You
  write it, and one left unwritten is a reminder.
- When the agent cannot finish, because the key is refused or the model cannot be
  reached, the reason is shown beside the control you used and listed under "What the
  agent did". An ask that failed stays in its box.
- Whether an ask was answered is for you to judge and record.
- A reading is kept in the page. Reloading the page ends it.

**The stand-in.** To try the studio without a key or a cost, put this line in the same
`.env` file, in place of the key or beside it:

```
STORY_AGENT=fake
```

A stand-in then answers in place of the model, and Test says so. No request leaves the
computer and nothing is charged. It does not read your words. It answers by fixed rules,
so it shows how Test works and not how good your rules are:

- At Start, a rule for every piece applies from the start, and a rule made on a piece
  waits for the reader to ask.
- On an ask, the first rule made on the reader's piece is taken to fit, whatever is
  asked. With no rule on the piece, it declines.
- For a reroute with nowhere wired, it leaves out the piece that would have come next.
  It does not leave out the last piece of the route.
- A change to a piece adds one sentence at the top of the piece.
- An ask that has the words "model error" in it fails, to show what a failure looks like.

Take the line out, or put a `#` before it, to go back to the model. On macOS and Linux
the same setting can be given for one run as `STORY_AGENT=fake npm run studio`. That
form does not work in the Windows command prompt or in PowerShell, so use the file there.

## Interaction and readability

Homework 4 adds an interactive piece after each opening, so that the story has two routes,
and improves the readability of both. The tab "HW4 - Interaction and readability" has four
groups for this, below the boxes of the two pieces. Everything in them is written in your
own words, and nothing here calls a model, so it needs no key.

- **Interaction** is one box that says how a piece the reader can change works: what one
  thing the reader changes, the values it can take and with which control, why that control
  and not another, which views respond, what each one adds, why showing them together helps
  and how the reader can tell they are linked, what stays the same across states, such as
  encodings, scales or reference values, how any changes affect comparison, what the piece
  shows when a selection is empty or at an extreme, and how the title and the text stay true.
  The new piece of each route has the box. An opening is static, so it has none. For
  the final project, choose Add the interaction to write it for a piece that has none yet.
- **States tested** is a list, one box for each state you looked at the piece in. The new
  piece of each route has it. For the final project, so does any piece with an
  Interaction box. Homework 4 asks for three for an interactive piece: the state it opens
  in, one a reader is likely to choose, and an empty or extreme one. Say whether every
  view shows the same selection, whether the text agrees with what is displayed, and
  whether anything is clipped, overlapping or unreadable.
- **Readability critiques** is one list for each route. It has a card for each problem a
  first-time reader would have in making out what is on the pages of the route. Under
  Problem, say which piece and where on it, and what the reader could not read or find.
  Tick Found by AI on one an AI found. Choose Fix, Leave or Reject. Under Why, say why that
  is right for your audience. Homework 4 asks for two of your own and two found by AI for
  each route. A critique written on a piece, before a route had its list, is shown in the
  list with the name of its piece.
- **Reader tests** is a list for the story as a whole and so the same whichever route is
  open. Each test is a card: who the reader is, what they said and did for each of the
  three questions homework 4 asks, and what you revised because of it, and why. A test
  written as one text before these boxes keeps it, under Notes.

While an item of a list has nothing written in it, the button that adds to the list goes to
that item. A list of more than three items can be closed with "Collapse", beside its
heading, and opened again with "Show all".

The studio does not change a piece. You revise a piece in its own file, and the studio
shows it again as soon as the file is saved. Keep a copy of each piece as it was before
you revise it, outside the `pieces` folder, because the studio keeps none.

On the HW4 tab, Progress lists what each route still lacks, under "Still missing".

## The file

| Section | What it holds | Criterion |
|---|---|---|
| `story` | The title, the author, and the `stage`: `hw3`, `hw4` or `final`, the tab chosen at the top of the page. | none |
| `pieces` | Each piece's `id` and `name`, and `planned: true` on a piece that waits for its file, until that file is saved. From Pieces: `audience`, `question`, `reasoning`, `analysis`, `pattern`, `task`, `encodings` (each a `mark`, a `channel` and what it `represents`) and `objective`, and, for homework 4, `interaction` (one text) and `states` (each one `state`), all in your words. A piece that follows an opening for homework 4 has no `audience` of its own while it is the opening's. An older story may have `critiques` here. From Story: `emphasis` and `assumes`. | 2 |
| `characteristics` | Ways readers of this dataset differ, each with `why` and a `spectrum` of positions. One has `kind: prior-knowledge`. | 1 |
| `routes` | Each route's `pieces` in order, the positions it is `for` (listed by characteristic), and `why` it exists. For homework 4, its `critiques`, each a `critique`, `ai: true` when an AI found it, a `decision` of `fix`, `leave` or `reject`, and its `reason`, in your words. | 3 |
| `links` | For two pieces that follow each other on a route, `from` and `to`, the kind of transition, written as `type` (dialogue, temporal, causal, granularity, comparison, spatial or other), what the reader `notices`, the `question` it raises, and `why` this transition. | 2 |
| `adaptation.rules` | At least two rules. Each has the piece it is made `at` (none means every piece), its `action` (`modify`, which changes the piece, or `reroute`, which changes what comes next), and its `rule`: when it applies and why, in your words. A wired modify `shows` a piece adapted by hand. A wired reroute names the piece it goes `to`, on which `route`, whether the reader comes `back` (`back: true`), and a piece it `shows` in place of that one. `fill` says, for each piece the reader has not seen, how the agent makes up for it. | 5 |
| `fallback` | What happens when no rule can help: `decline_when`, a list with one ask to a line, each line starting with a dash, and what the agent does `instead`, as one paragraph. | 4 |
| `tests` | About five such asks. Each has the piece the reader is `at` and the `ask`. Its result is what the agent `did`, which is `modified`, `rerouted` or `declined`, and whether that answered the ask, `ok`, which is `yes`, `partly` or `no`. Any other word under either is a problem. A `note` says what happened. | 4 |
| `readers` | Homework 4's reader tests, each with `reader`, `expect`, `after`, `missed` and `revised` in your words. A test written before these boxes keeps one `test`. | none |


`housing-final/skeleton.yaml` carries a comment above each section.

## What the checks cover

The studio and `npm run check` run the same checks and say the same things, in three
groups. None of them stops you from saving or reading the story. In the studio, Progress
counts only the problems of the tab chosen at the top of the page.

**Problems** are parts that are missing or that name something that is not there. They
are to fix.

- No title, no pieces, a planned piece with no file yet, or a piece that a route or a
  rule uses and whose file is gone. For homeworks 3 and 4, a piece that waits for its file
  is a note and not a problem.
- No characteristic, or none marked as being about prior knowledge. A characteristic
  with no name, no reason, fewer than two positions, or a position with no description.
- No route. A route with no name, no reason, fewer than two pieces, a piece twice, a
  piece that is not in the story, or no readers named.
- A piece on a route with no objective or no emphasis.
- Two pieces that follow each other on a route with a link missing its kind of
  transition, what the reader notices, the question or the reason. The question has to
  end with a question mark.
- Fewer than two adaptation rules. A rule that does not say which of the two things it
  changes, has no words, is a reroute made on no piece, or names a piece that is not in
  the story.
- A fallback policy that does not say when the agent declines or what it does instead,
  or whose `decline_when` is written as one line of text and not as a list.
- A test ask with no piece or no ask, or with a word under `did` or `ok` that is not one
  of those the table above gives.

**To look at again** marks work that is there and that a grader may question.

- A box with fewer than four words, which reads as a topic and not an argument. This
  includes a link's question, so "Is it size?" is marked. Leave it if the short question
  is the right one.
- Two boxes with the same text, or nearly.
- Two routes with the same pieces in the same order.
- An adaptation rule that goes to a route that has been deleted, or that is made on a
  piece that is on no route. Each says what to do about it.
- A test ask that repeats the question of a link, a failed ask with no note on what
  happened, and a set of results with no failure in it.

**Notes** are reminders.

- A piece on no route, on the Final project tab.
- A file in `pieces` that cannot be a piece, and a piece that was written about and whose
  file is gone.
- On the HW3 and the HW4 tab, a piece with no file yet, one with boxes still empty,
  which the note names, and a new file that the studio cannot place by itself. For HW3
  these are the openings, and for HW4 the opening and the new piece of each route.
- A piece whose Assumes names a piece that is not before it on the route. A name counts
  when it is written as the piece is named, or as its id.
- What a wired rule leaves: pieces the reader will not have seen that the pieces ahead
  rely on, and two pieces the rule brings together that have no link. The agent does
  not write that link, and adds nothing for a gap it was not told how to fill, so both
  are yours to write.
- A plain page that uses `import` in a script that is not a module.
- A link that no route and no rule uses, a `stage` that is not `hw3`, `hw4` or `final`,
  after homework 3, fewer than five test asks, and for the final project a story with no
  author.
- Test asks with no full result yet. The note names each one and what it still lacks:
  it is not tried yet, or it still needs "did it answer?" chosen.
- On the HW4 tab, what each of the two routes still lacks: something under
  Interaction for its new piece, three state tests of that piece, two critiques of your own
  and two found by AI, and a decision with its reason for each critique. Also a story with
  no reader test yet, or with none that has every box written.
- On the Final project tab, what was started of homework 4 and is not finished: a
  critique, a state test or a reader test with nothing written, a critique without a
  decision and its reason, state tests with nothing under Interaction, an interactive piece
  with fewer than three state tests, no reader test, and none that says what you revised. A
  piece is interactive once its Interaction box or a state test is written.

Under these, each rubric criterion has one line for each thing the tool holds for it,
marked as checked by the script, written and for a person to judge, or not written yet.
A characteristic that no route names shows there as not written.

The checks do not judge which positions a route names, beyond needing one. You may name
one position or several, on one characteristic or more, and a poor choice is yours to
make. What a rule does is never read from its own words. The checks look at those words
only for how many there are, and for two rules that say the same, as they do for every
other box.

The script does not open a piece and cannot tell a good design from a poor one. Nothing
checks what the agent does to a piece either. Both are for a person to judge.
