# Story Studio reference

Look here when you build a piece or when something does not work. If AI writes your pieces, give it this page together with the homework instructions.

1. [What a piece can be](#1-what-a-piece-can-be)
2. [From one piece to the next](#2-from-one-piece-to-the-next)
3. [Rename, delete and restore](#3-rename-delete-and-restore)
4. [When something does not work](#4-when-something-does-not-work)
5. [Commands and the API key](#5-commands-and-the-api-key)
6. [Sources](#6-sources)

## 1. What a piece can be

A piece is one file directly in your story's `pieces` folder:

```
story-studio/
  studio.mjs           starts the Studio
  studio/              the page that you see in the browser
  lib/                 the code behind the page
  check.mjs            the checks that you can run in the terminal
  stories/             all stories, each in its own folder
    housing/           the example for HW3 and HW4
    housing-final/     the example for the final project
    <your-story>/      your story, made when you start it in the Studio
      skeleton.yaml    everything you write in the Studio
      pieces/          your pieces
        prices.csv     the data that your pieces read
        common/        code and styles that several pieces share
```

There are two kinds of piece:

- **A plain page** (`.html`): HTML, CSS and JavaScript, as for any web page.
- **A React piece** (`.jsx`, or `.tsx` for TypeScript): one component as the default export, without props. The Studio puts it on a page.

Both kinds follow the same rules:

| For | Do this |
|---|---|
| Charts | Draw them with code in the piece. Do not use a picture of a chart or a chart embedded from another site. |
| Libraries | Import `d3`, `vega`, `vega-lite`, `vega-embed` and `react` by name, as in `import * as d3 from "d3"`. In a plain page, write the import inside `<script type="module">`. Load any other library from a CDN by its full address, not with `npm install`. A library made for React, such as Recharts, has to come without its own copy of React: `https://esm.sh/recharts@3?external=react,react-dom`. |
| Data | Keep the data file beside the piece, in a common format such as `.csv` or `.json`. Load it by its name, as in `await d3.csv("prices.csv")`. |
| Size | The page must not need scrolling. Make it fit a window of 1200 by 750 pixels, which is how the Studio shows it, and larger windows too. One way is to give the page the height of the window and let the charts fill the space that the text leaves. |
| Shared code | Put code and styles that several pieces use in a folder inside `pieces`, such as `pieces/common/`. Do not import one piece from another, because the Studio then no longer lists the imported file as a piece. |
| Old versions | Before you revise a piece, keep a copy of its file outside the `pieces` folder, because the Studio lists every `.html`, `.jsx` and `.tsx` file in that folder as a piece. |

## 2. From one piece to the next

Select **Preview** on the HW4 or Final project tab. The pieces of the route open in a new tab, and the arrows at the left and right edges lead to the previous and the next piece. The arrow keys work too, except while a control such as a slider has the focus. Keep text and marks about 32 pixels away from the two edges.

You can also add a button of your own and an animated transition.

**A button.** Link to the file of the next piece, as in `<a href="price-by-home-size.html">Find homes of your size</a>`. The Studio then leaves out its own arrow to that piece.

**An animated transition.** The new piece plays it when the reader comes from the previous piece:

1. Check where the reader comes from, as in `decodeURIComponent(document.referrer).includes("/the-pattern.html")`. If someone opens the new piece directly, show the finished page right away.
2. Draw the marks as they were in the previous piece: the same place in the window, size, color and scale. This is easiest when the chart is at the same spot on both pages and both share the code for it.
3. Wait about half a second, because Preview fades from one page to the next. Then move the marks to their new places. Bring in the new axes and the other charts last.
4. Keep the whole transition under three seconds. Skip it when `matchMedia("(prefers-reduced-motion: reduce)").matches` is true, because these readers have turned on **Reduce motion** on their computer.

To see one, open the example `housing`, choose the HW4 tab and **Route A**, then select **Preview** and the arrow at the right. The dots move from their price in The pattern to their home size in Price by home size. The code is at the end of [price-by-home-size.html](stories/housing/pieces/price-by-home-size.html). On Route B, [HomesByBudget.jsx](stories/housing/pieces/HomesByBudget.jsx) does the same in React.

## 3. Rename, delete and restore

- **Rename a file.** In HW3 and HW4, what you wrote stays with the piece. If the Studio asks about the new file, choose the old name, or the opening or route that the piece belongs to. If another piece names the old file, in a link or in the check for a transition, change the name there too. In the final project, a renamed file counts as a new piece, so leave the file as it is and change **Name** under **Pieces**.
- **Delete a story.** Open **Progress** and choose **Delete this story…**. The Studio moves the story's folder to the Trash, or to the Recycle Bin on Windows. To restore the story, move its folder back into `stories`.
- **Undo.** There is no undo in the Studio. Before it removes something you have written in, it asks you.

## 4. When something does not work

| What you see | What to do |
|---|---|
| You double-click the file of a piece, and the chart is missing or you see code | Open the piece with **Preview**. A page that is opened from the folder cannot load your data or the Studio's libraries. |
| A chart is empty or wrong in the Studio | Open the piece with **Preview** and look for red messages in the browser's console. In Chrome, right-click the page and choose Inspect, then Console. Give the message to your AI. |
| Your file is not listed | Save it directly in `pieces`, not in a folder inside it. Its name has to end in `.html`, `.jsx` or `.tsx` and have at least one letter from a to z or one digit. Check that no other piece imports it. |
| There is no arrow in Preview | The HW3 tab has no arrows. On the other tabs, check that the piece is on a route and that the next piece has its file. If your piece links to the next piece, use that link. |
| The transition does not play | Go back and select the arrow again. It plays only when you come from the previous piece, and not when the page loads again after you save the file. Check the file name in step 1, and that **Reduce motion** is off on your computer. |
| `npm install` ends with a line about vulnerabilities | Go on. Do not run `npm audit fix --force`, because it installs versions that the Studio was not written for. |

## 5. Commands and the API key

Run these in the `story-studio` folder:

| Command | What it does |
|---|---|
| `npm run studio` | Starts the Studio at http://localhost:5180. Press Ctrl+C to stop it. |
| `npm run studio -- --port 5190` | Starts it on another port. |
| `npm run check -- <your-story>` | Prints the checks of the final project. For HW3 and HW4, use **Progress** instead. |

HW3 and HW4 do not need an API key. In the final project, **Test** calls an AI model, and every call is charged to your own key. Make a file named `.env` in the `story-studio` folder with this line:

```
ANTHROPIC_API_KEY=your-key
```

To try **Test** without a key, write `STORY_AGENT=fake` in the file instead. The answers then follow fixed rules and not what you ask, so do not record them as results of your test asks.

## 6. Sources

The data of the examples `housing` and `housing-final` is from R2D3, [A Visual Introduction to Machine Learning](https://r2d3.us/visual-intro-to-machine-learning-part-1/), under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). The two comment lines at the top of the original file were removed.

The kinds of transition that you choose from in the final project, such as Dialogue and Temporal, are from Hullman et al., "A Deeper Understanding of Sequence in Narrative Visualization" (2013).
