# Running the housing stories

No install and no build. You need Node 18 or later. From the repository root:

```bash
node FinalProject/housing-story/serve.mjs
```

| Page | Address |
| --- | --- |
| Choose a story | http://127.0.0.1:5272/ |
| Homebuyer, H0–H12 | http://127.0.0.1:5272/buyer.html |
| News reader, N0–N9 | http://127.0.0.1:5272/news.html |

Add `#h5` or `#n8` to start at a scene. The optional news branches start at `#a1` (building age), `#b1` (rooms) and `#c1` (geography). Pass another port as an argument if 5272 is taken. Any static server that serves this folder also works.

## Files

- `js/stage.js` keeps one circle per home and the axes. Every move starts from what is on screen.
- `js/layouts.js` decides where each home sits in each arrangement.
- `js/parts.js` draws the chart furniture both routes share.
- `js/core.js` holds the copy panels, progress rail, tooltip, keyboard access and optional visits.
- `js/buyer.js` and `js/news.js` are the two routes. `js/explore.js` holds the last four homebuyer scenes, H9–H12. H11 is optional and opens from H10 once a home is saved. `js/investigation.js` holds the news story from N7 on: the three questions, their branches, the summary and the ending. `js/journey.js` remembers what a reader explored, for that browser session. `js/visits.js` holds the borrowed visits and O1–O5.
- `js/data.js` loads the CSV and defines the counting rules and bands.
- `data/` has the cleaned data, the script that makes it, and notes on its source.
- `recordings/` has three short clips of the motion: the opening, chart changes, and the redesigned homebuyer ending. They do not show the redesigned news investigation.

## Keyboard

Left and Right change scenes. Tab to the chart, then use the arrow keys to move between homes. Escape clears a selection or leaves an optional question.

## Comparing versions

Open [compare.html](compare.html) through the local server. The switch reloads the current route and main scene. Temporary interactions may reset. The ai-made/ runtime is a byte-for-byte copy of the files at tag housing-ai-made-v1. Edit only the working files outside that directory.
