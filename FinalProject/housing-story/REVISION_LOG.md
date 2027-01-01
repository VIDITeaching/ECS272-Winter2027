# Revision log

Human revisions to the AI-made housing stories. The original is in `ai-made/` and at the Git tag `housing-ai-made-v1`. Feedback is quoted as written. A design rationale appears only where one was given.

## Round 1 · December 30, 2026

### 1.1 Homebuyer · H0 A Place to Call Home

- **Feedback:** "instead of first line, put "492 homes in San Francisco and New York" where SF and NY are color coded correspondingly"
- **What changed:** The line "Two cities. 492 homes." is now "492 homes in San Francisco and New York." San Francisco is green and New York is blue. The title and "Which one could be yours?" stay.

### 1.2 Homebuyer · H1 Two Cities, now Where Will You Live?

- **Feedback:** "I would like you to propose new narrative text on the left, two cities are uninformative. I think you add a bit more story text in there. for the chart title, you can reuse the "492 homes in San Francisco and New York" where SF and NY are color coded correspondingly"
- **What changed:** New headline and three paragraphs that place the reader between two cities, show the price range and lead to the budget. The chart title is the color-coded line from H0. The progress bar shows the new name.
- **Rationale:** The old headline and text were uninformative.

### 1.3 Homebuyer · H3 What Your Budget Buys, left text

- **Feedback:** "I have huge problem with the text on the left. in image 5, I think you can remove those summary (first two rows) because you already provide this information in the chart. I want you to draft a narrative text that set up motivations for exploring the two pages."
- **What changed:** The New York and San Francisco rows are gone. A short paragraph now leads into each of the two questions. The first one compares the reader's budget with the average price in each city, and its wording and question change with the budget. The page it opens uses the same question as its headline.
- **Rationale:** The chart already shows the counts and percentages for each city.

### 1.4 Both stories · charts with stacked circles

- **Feedback:** "I would like the circles to follow a straight alignment. I have no idea why they're wiggly like that." Then: "fix the wiggle throughout"
- **What changed:** Circles now stack in straight columns wherever homes are stacked by price or floor area: H3, N1 to N4, and the optional pieces that use the same charts. The elevation chart in N8 uses straight rows. Each circle sits within about half a circle of its exact value. The chart notes for H3 and N1 to N3 now say that homes with similar prices share a column.
- **Reference:** A dot plot with straight columns, supplied with the feedback.

### 1.5 Both stories · optional pieces

- **Feedback:** "For those optional pieces. Please generally remove "optional question" in the header"
- **What changed:** The "Optional question" line above the headline is gone from every optional piece.
- **Rationale:** The label was meaningless.

## Round 2 · December 30, 2026

### 2.1 Homebuyer · H1 Where Will You Live?

- **Feedback:** "let's swap sf and ny blob, such that sf is on the left. (or you can just swap the text ny and sf so you don't have to update the next piece) $27,500,000 is hard to read, $27.5 million is better."
- **What changed:** San Francisco is now the left cluster, matching the order in the title. H2 uses the same order in the background, so the clusters do not cross. The highest price reads "$27.5 million".
- **Rationale:** The long number was hard to read.

### 2.2 Both stories · city names

- **Feedback:** "please make sure all mentions of SF is in green, all mentions of NY is in blue, across text in all pieces."
- **What changed:** Every mention in headlines, paragraphs, questions, tables, notes and chart labels takes its city color, including text that updates while the reader interacts.

### 2.3 Homebuyer · H3 What Your Budget Buys, chart labels

- **Feedback:** "city name renames colored, but 138 of 268 and percentage can go back to black. the x-axis label should just say Price"
- **What changed:** Only the city name is colored in the label above each strip. The axis label says "Price". The same chart in the news story and optional pieces follows both changes.

### 2.4 Homebuyer · H6 Room for Everyone

- **Feedback:** "this place lets you change both bedrooms and bathrooms, but the visualization only shows bedrooms"
- **What changed:** The chart is now a grid with bedrooms across and bathrooms up. Each box holds San Francisco on the left and New York on the right. Each choice draws its own red line, and homes that meet both sit above and to the right. Numbers appear only where homes are left.
- **Rationale:** The chart should show both things the reader can change.

### 2.5 Both stories · page title

- **Feedback:** "I also saw weird title change when I click on the pages? Please remove that feature."
- **What changed:** The browser tab title no longer changes from scene to scene. It stays the name of the story.

### 2.6 Homebuyer · H5 Room to Live

- **Feedback:** "x- and y-axis should swapped because price is introduced on x-axis first."
- **What changed:** Price runs along the bottom and floor area runs up. The budget line keeps its place from H3 to H5. H8, H9 and the piece about why a home was ruled out use the same chart, so they changed too. The news story keeps floor area along the bottom, because it introduces floor area there in N4.
- **Rationale:** Price is introduced on the x-axis first, in H3.

## Round 3 · December 30, 2026

### 3.1 Homebuyer · H6 Room for Everyone

- **Feedback:** "can we add bedroom icons and bathroom icons?"
- **What changed:** A bed and a bathtub icon sit beside the two controls and on the matching chart axes. The same controls in H8 carry them too.

### 3.2 Homebuyer · H8 What Are You Willing to Trade?

- **Feedback:** "the top three rows can be recommended, but you should add toggles (check mark on the left) that makes this multi-select. Overall I get why these features exist, but their layout is confusing. I also didn't know I have to click "make this change" to actually update my criteria."
- **What changed:**
  - The three rows are now checkboxes under "Suggested changes". The reader can check any combination.
  - A check takes effect right away. "Make this change" and "Keep my original choices" are gone.
  - Each row shows how many homes it adds, given the other boxes that are checked. The guess before the reveal is gone.
  - "Change several choices at once" is now "Set your own numbers", directly under the suggestions.
  - Below the controls, the page shows how many homes fit, compared with before, and lists the current choices with the changed ones in red. "Go back to my original choices" appears once something has changed.
  - The next button follows the result, and the building age question comes last.
  - On the chart, rings mark every home the changes add, and dashed lines show the limits the reader started with.
  - The piece about why a home was ruled out now makes its change directly instead of opening a preview.
- **Rationale:** The layout was confusing, and it was not clear that a separate click was needed to update the criteria.
- **Differs from the storyboard:** README.md asks for one previewed change at a time, kept separate from applied choices.

## Round 4 · December 30, 2026

### 4.1 Homebuyer · H8 What Are You Willing to Trade?

- **Feedback:** "when you do set your own numbers, the panel overflows. Is there a way for you to redesign the layout such that we don't?"
- **What changed:**
  - "Suggested changes" and "My own numbers" are now two views of the same space. Switching between them never changes the height of the panel.
  - The introduction, the result and the list of current choices are shorter.
  - "Undo changes" replaces "Go back to my original choices" and sits beside the next button.
  - When no suggestion brings a home back, the page opens on "My own numbers".
- **Rationale:** The panel should not overflow when the reader sets their own numbers.

## Round 5 · December 30, 2026

Affects the whole homebuyer story. H0–H8 change only in color, apart from the links listed under 5.8.

**Feedback, from the written brief "Human Revision — Redesign the Homebuyer Experience":**

> "The current ending feels too much like a real estate listing website."

> "The introduction of scrollable lists and comparison tables breaks that visual continuity."

> "The current experience also encourages readers to save multiple homes and eventually choose a single winner. We want to remove that expectation."

> "Readers should be able to complete the story meaningfully whether they save zero, one, or multiple homes."

**Design rationale, from the brief:** each circle is one home, and that should hold to the end. The story should help readers understand their preferences, see what their budget can afford, and explore trade-offs. It should stay an interactive data story throughout.

**Human-directed decisions:**

1. Golden amber replaces the red highlights.
2. Construction year becomes part of the main narrative.
3. List-based housing exploration is gone.
4. The visualization is the main way to explore homes.
5. Comparison is optional.
6. Nobody has to select a single home.
7. The story ends with a personalized, animated conclusion.

**New order:** H8 trade-offs, H9 Old Charm or Modern Living?, H10 Meet Your Options, H11 Compare Your Favorites (optional), H12 What Does Home Look Like for You? Before this round, H9 was the home cards, H10 the shortlist and H11 the chosen home.

### 5.1 Homebuyer · every piece, highlight color

- **Feedback:** "Replace the existing red highlight color throughout the entire Homebuyer route, including earlier pieces."
- **What changed:** Rings, limits, sliders, changed values, question links, hover and focus states use #D99A21, with #946300 for text and #FFF4D6 for soft backgrounds. City colors stay. The colors are CSS variables set for the homebuyer route, so the news story keeps its red. Text that said "red" now says "gold".
- **Encoding:** Highlights also differ in shape. Saved homes have an outline and a letter. The selected home is larger, with a second ring and dotted lines to both axes. Saved homes that no longer fit are faded, with a dashed outline.

### 5.2 Homebuyer · H9 Old Charm or Modern Living? (new)

- **Feedback:** "Introduce construction year as a meaningful housing preference." "Avoid implying that newer homes are necessarily better or that older homes are necessarily in worse condition."
- **What changed:** The circles move from the H8 chart to year built across and price up. The budget line turns from upright to level on the way. Readers pick years with a two-handle slider, by dragging across the chart, or by dragging one edge of the range. "No preference" is always visible and also resets the range. Counts show how many homes stay in each city.
- **Encoding:** Bright homes fit everything. Homes that miss only the years are half faded. Homes that miss an earlier choice are almost gone.
- **Carried through:** The year range counts as a choice from here on. If the reader goes back, H6, H7 and H8 mention it, because it affects their counts.

### 5.3 Homebuyer · H10 Meet Your Options (redesigned)

- **Feedback:** "Remove: Scrollable housing lists, Listing-style cards, Card grids, Carousels, List sorting controls. The visualization should be the primary exploration interface."
- **What changed:** Price stays on the vertical axis. The horizontal axis switches between year built, floor area, bedrooms and price per square foot, and the circles move to their new places. Year built comes first, so nothing jumps after H9. Pointing at a circle previews the home. Clicking keeps its details in the text on the left. Clicking empty space clears it. Dragging picks out a group, which stays picked out when the axis changes.
- **Saving:** Any home can be saved or removed. A checkbox highlights saved homes. The main button leads to the ending. The comparison link appears only once something is saved.

### 5.4 Homebuyer · H11 Compare Your Favorites (redesigned, optional)

- **Feedback:** "NO parallel coordinates. NO connecting lines between attributes. NO radar charts. NO comparison tables. NO scrollable housing lists. NO card grids."
- **What changed:** Six separate dot plots, each with its own scale: price, floor area, bedrooms, bathrooms, year built and price per square foot. Each saved circle leaves the scatterplot and splits into six dots, one per row. Homes that would overlap stack upward.
- **No saved homes:** There is no link, and the address leads to H10.
- **One saved home:** The other homes that fit form a small distribution on every row, with a count such as "Larger than 148 of 258".
- **Several saved homes:** Each keeps one letter. Pointing at one highlights it on every row and shows its exact values. Clicking keeps it highlighted. Homes can be removed here.
- **Place in the story:** Next and Back skip this piece. It keeps H10's position on the progress bar.

### 5.5 Homebuyer · H12 What Does Home Look Like for You? (redesigned ending)

- **Feedback:** "Remove the existing requirement to choose one final home." "The reader should visually understand how the original collection of homes became their current set of possibilities."
- **What changed:** All 492 circles return. Each requirement appears in the text as the homes that miss it fade and the count drops. Then come the city counts, any trade-offs made in H8, the saved homes turning into houses, and the closing line.
- **Accuracy:** Every number is calculated from the reader's choices. Requirements the reader left open are not mentioned. If the reader never confirmed a budget, the text calls it "the starting budget". Trade-offs appear only while they still match the current choices.
- **Endings:** No matches names the single requirement that would bring back the most homes and links to the trade-offs. Matches with nothing saved keeps every matching home bright. One or several saved homes become houses. Saved homes that no longer fit become faded houses, and the text says how many.
- **Added:** "Skip to the end", a click, or Enter finishes the sequence, so nobody has to wait.

### 5.6 Optional pieces

- "Which requirement ruled this home out?" now checks the year range too. The question about building age also opens from H9.

### 5.7 Differs from the storyboard

README.md ends with home cards (H9), a side-by-side shortlist (H10) and one chosen home that becomes a house (H11). It treats year built as an optional question. It is kept as the original reference.

### 5.8 Small changes outside the redesigned pieces

- The button at the end of H8 says "Think about age", because the home options no longer come next.
- The start page said "choose a home". It now says "see which homes fit".
- Text no longer goes blank for a moment when a reader uses a button and then clicks somewhere else.

## Round 6 · December 30, 2026

Affects the homebuyer story. The news story is unchanged.

### 6.1 Homebuyer · H8 What Are You Willing to Trade?, text

- **Feedback:** "instead of my numbers, say "set my own numbers" I'd also like you to expand some narrative text."
- **What changed:** The second tab says "Set my own numbers". The introduction now says how many homes meet everything the reader asked for, that seeing more means giving something up, and asks which change they could accept. The count is calculated from the reader's choices.
- **Fit:** Windows up to 1320 pixels wide or 820 pixels tall show only the first two sentences, so the panel still does not scroll (round 4).

### 6.2 Homebuyer · every chart with a price axis

- **Feedback:** "given image 2 you have to swap axes (it makes sense for built year to be on x-axis), can we revise all pieces such that the price always stays on y-axis and therefore no more flipping?"
- **Design rationale:** Year built belongs on the horizontal axis, so price should be vertical everywhere and the axes should never flip.
- **What changed:**
  - H3 What Your Budget Buys: the two cities stand side by side on one vertical price axis, San Francisco on the left. Homes with similar prices share a straight row.
  - H5 Room to Live, H8 trade-offs, and "Which requirement ruled this home out?": floor area runs across and price runs up.
  - "Why is the average so far above my budget?": averages and medians are level lines.
  - "Does building age change the picture?" and "Do homes higher up cost less per square foot?": price per square foot and total price run up. Eras and elevations are columns.
- **Result:** The budget line sits at the same height in H3, H5, H8, H9 and H10.
- **Replaces:** Round 2 moved price to the horizontal axis in H5. This round reverses that and changes H3 to match.
- **Exception:** H11 keeps six horizontal rows, as the round 5 brief asked.

### 6.3 Homebuyer · saved homes

- **Feedback:** "and also clear up my saved list"
- **What changed:** Saved homes from earlier versions are dropped the next time the page loads. Budget and other choices stay. H10 also has a "Clear" button next to "Highlight my saved homes".

## Round 7 · December 30, 2026

Affects the homebuyer story. The tooltip also changes in the news story, which shares it.

### 7.1 Homebuyer · H5 Room to Live, opening animation

- **Feedback:** "i want you to change the animation: we show all of the dots in the beeswarm (along the price which is the y-axis, i.e. similar to previous piece) then we introduce x-axis"
- **Design rationale:** "so we give more time for people to notice these changes"
- **What changed:** The chart now opens in steps, over about five and a half seconds:
  1. All 492 homes gather into the price columns from H3, all bright.
  2. The floor area axis appears while the homes stay still.
  3. The homes slide sideways to their floor area. Their prices stay in place.
  4. The budget and size limits appear, and homes outside them fade.
  5. The two example homes get their rings.
- **Text:** The slider, counts and example text arrive with the matching step.
- **Control:** Next always works. Moving the slider skips to the finished chart. Going back to H5, returning from a question, and reduced motion also skip the opening.

### 7.2 Both stories · tooltip

- **Feedback:** "I also would like you redesign the tooltip in general. For example, elevation is not needed bed bath on second line, sqft and $ per sqft on third line, built year on the first line."
- **What changed:** City and price are the heading. Below them: year built, then beds and baths, then floor area and price per square foot. Elevation is gone, also from the screen reader description.
- **Placement:** The tooltip no longer covers the home it describes or the selected home.

### 7.3 Homebuyer · H10 Meet Your Options, bedroom view

- **Feedback:** "that bedroom vis doesn't make any sense and you missed bathrooms again"
- **What changed:** The "Bedrooms" view is now "Beds and baths". Price stays on the vertical axis. Homes are grouped by bedrooms, and each group is split into lanes by number of bathrooms. Only the 16 combinations in the data get a lane.
- **Choices:** Shading marks the lanes with enough bedrooms and bathrooms, up to the budget. It replaces the single bedroom line.
- **Encoding:** The old view had a numeric scale up to 10 bedrooms, mostly empty, with circles drifting between numbers. The last groups are now "5+" bedrooms and "4+" bathrooms.

## Round 8 · December 31, 2026

### 8.1 Homebuyer · every scene, bottom bar

- **Feedback:** "can you remove the more questions? that's awful"
- **Design rationale:** None given beyond the feedback.
- **What changed:** The "More questions" button and its menu are gone from the homebuyer story. Questions that sit inside a scene's own text stay, such as "Why is the average so far above my budget?" in H3.
- **No longer reachable in this story:** "Which homes are missing from this sample?" It was only in the menu.
- **News story:** It keeps its button. On windows 951 to 1320 pixels wide, or up to 820 tall, a round 6 style rule had hidden that button by accident. It shows again.

## Round 9 · December 31, 2026

Affects the news story, scenes N0 to N3, and its bottom bar.

### 9.1 News · every scene, bottom bar

- **Feedback:** "yes remove it as well." (the "More questions" button)
- **What changed:** The button and its menu are gone from the news story too. This replaces the round 8 note that the news story keeps it.

### 9.2 News · N0 Opening

- **Feedback:** "The New York homes tend to be smaller than the ones in San Francisco. So why..."
- **What changed:** The opening line uses that wording.

### 9.3 News · N1 Twice the price?

- **Feedback:** "can you propose new narrative text? this piece reads horrible. the which homes are missing from this sample are confusing, I think we should remove it. But we need to supportive text to set up for "what does the same money buy?""
- **What changed:** New text explains the average, then points out that a price does not say what you get for it, and offers about $1 million to spend in either city. The question link follows from that.
- **Removed:** "Which homes are missing from this sample?" is gone from N1 and from N11. "How we compared the homes" at the end still lists what the data lacks.
- **Also:** The gridline note moved from the text to the chart's subtitle. The first line of "What does the same money buy?" changed, because it referred to a comparison readers had not reached yet.

### 9.4 News · N2, first part

- **Feedback:** "instead of circles moving away and become more transparent, can we do circles with only the colored strokes (empty fill) perhaps dashed stroke? and please propose new narrative text for this part as well because the text is horrible but I get the narrative purpose."
- **What changed:** The five most expensive homes in each city stay in place and empty to dashed outlines in their city color. The averages move after that. The circles fill again in the next part.
- **Text:** "Five homes leave the room" is now "Is it just a few expensive homes?" It says why the homes are set aside, then what the averages do.

### 9.5 News · N2 second part, and N3

- **Feedback:** "I get the transitions and they're useful but I think the gap $540,000 in image 5 might confuse people as why we're looking at that number. We need to revise the narrative text to make this more apparent."
- **What changed:** N2 explains the median first, then ends on the gap: a typical New York home costs $547,000 more than a typical San Francisco home. N3 repeats what the number compares before asking what it buys.

## Round 10 · December 31, 2026

Affects the news story, scenes N1, N2 (second part) and N4. Text only. The charts and animations are the same.

### 10.1 News · N1, formerly "Twice the price?"

- **Feedback:** "I think image 2 twice the price is still bad. I don't see why you need to explain average in the first sentence. "Suppose you had about $1 million to spend in either city." is a rather incomplete sentence, you shouldn't expect the question to be part of the story in my opinion. And the title "twice the price" is rather awful and unintuitive."
- **Design rationale:** The story should read as complete without the question link.
- **What changed:** The title is now "Homes cost more in New York". The text opens with the two averages and no longer explains what an average is. The second paragraph is a finished thought: the same budget goes further in San Francisco.

### 10.2 News · N2, second part

- **Feedback:** "the title "Now put them back, and look at the middle." is confusing. Put what back???"
- **What changed:** The title is now "What does a typical home cost?" The first sentence says no home is set aside.

### 10.3 News · N4, formerly "Four hundred square feet"

- **Feedback:** "for this piece, "Four hundred square feet" [...] I think the narrative text needs to be updated then"
- **What changed:** The title is now "More money, less space". The text gives both median sizes, ties them to the $547,000 from the scenes before, and says why the next scene compares homes of about the same size.

## Round 11 · December 31, 2026

### 11.1 News · N5, formerly "A window on the market"

- **Feedback:** "I feel like the text can be more digestable. For example, the text should directly show the median difference between two cities within the window, and I am assuming you want people to find a window where the difference will become smaller?"
- **Design rationale:** The page should build on the gap from the scenes before it and give readers something to look for.
- **What changed:**
  - The title is now "Same size, different price".
  - The first sentence states the gap inside the window ($853,000 at the start) next to the $547,000 gap across all sizes. It updates as the window moves.
  - Readers are asked to find the size where the gap is smallest. At 500 to 999 sq ft, where it drops to $99,500, the text says they have found it.
  - The two rows of counts and medians are gone, because the chart already labels both medians. The counts are now a small note, with a caution when a city has fewer than 10 homes in the window.
  - "Reset to the published window" is now "Back to 1,000–1,499 sq ft".
- **Unchanged:** The chart, slider, dragging, two-bedroom option and question links.

## Round 12 · December 31, 2026 · News reader, redesigned investigation

Affects the news story from N7 to the end. N0 to N6 keep their text, charts and animations. Only their highlight color changes.

### 12.1 The unclear "Look up" scene

- **Feedback:** "The current "Look Up" scene feels disconnected from the preceding investigation." "[T]he narrative suddenly introduces elevation without establishing why readers should consider it." "The existing visualization also removes the previous chart's axes and annotations while retaining its dot arrangement, leaving the reader without a meaningful interpretation."
- **Design rationale:** The dataset doesn't establish that elevation is the main explanation for the price difference. "We want to redesign this section as a reader-driven investigation with multiple plausible hypotheses." Readers choose which findings to explore, and in what order.
- **What changed:** "Look up" is gone. The fixed elevation sequence is now one of three optional branches.

### 12.2 New structure

| Scene | Content |
| --- | --- |
| N7 What Else Could Explain the Gap? | Three questions to choose from, and a link straight to the conclusion |
| A1–A3 Building age | Built in Different Eras; Homes from the Same Era; the finding |
| B1–B3 Rooms | Same Size, Different Layouts; A Closer Comparison; the finding |
| C1–C4 Geography | Two Cities at Different Heights; What Gets Cheaper as We Go Higher? (two parts); Back on Level Ground; the finding |
| N8 What Have We Learned? | A summary written from what the reader explored |
| N9 Beyond the Data | The shared ending, in four short scenes |

The old N11 and N12 are replaced by N9. Old links to `#n10`, `#n11` and `#n12` open the matching new scene.

### 12.3 Interaction and navigation

- The questions are set as lines of text inside the story, not cards or a menu. Pointing at one, or tabbing to it, rearranges the homes into a labeled preview of that question.
- A finished question turns italic and shows its finding. There are no check marks or counts.
- Only the open branch is on the page. Back and Next work inside it, and Back from its first scene returns to the questions. Each branch ends with "Explore another explanation" and "See what we've learned".
- The progress bar counts the 10 main scenes. It holds at 8 of 10 during a branch, and the label shows the place inside it, such as "Rooms · 2 of 3".

### 12.4 Visualization

- **Building age:** A1 stacks homes by year built, one row per city, with median years marked. A2 compares median price per square foot in three periods, and readers can move both dividing years.
- **Rooms:** B1 reuses the homebuyer's bedroom and bathroom grid, with homes of 1,000 to 1,499 sq ft in front. B2 uses exact bedroom and bathroom counts and a 500 sq ft range. A median needs at least 10 homes in each city. Otherwise the text says the sample is too small or has no such homes.
- **Geography:** C1 says why elevation is worth checking before the homes rise to their heights in meters. The elevation bands and the level-ground comparison are reused. C2 now notes that part of its pattern comes from prices adjusted in the example data.
- **Color:** Highlights in the news story are now golden amber, as in the homebuyer story.

### 12.5 Findings, worked out from the dataset

- New York's median price per square foot is higher in all three periods. The gap runs from $325 (before 1940) to $912 (1980 onward).
- The total price is less one-sided. Among homes built before 1940, San Francisco's median is higher, at $1,199,500 against $1,000,000, and its homes are larger. A3 says so.
- Among two-bedroom, two-bathroom homes of 1,000 to 1,499 sq ft, the gap is $746,000, compared with $853,000 for all homes that size.
- On low ground, homes of similar size are $899,500 apart. The gap doesn't shrink when the hills are left out.

### 12.6 The personalized summary

- N8 starts with the shared findings, then covers each branch in the order the reader opened it. A finding appears only if its scene was on screen for about a second. A comparison or dividing years the reader set are mentioned too.
- Each paragraph brings back its own chart. Readers who skipped every branch get a complete version based on N0 to N6.
- On a large screen, the last three paragraphs stay visible (two in a small window) and older ones fold away.

### 12.7 Kept for later adaptation

`js/journey.js` keeps, for the browser session, the branches opened and finished, their order, the comparisons chosen, and the scene each branch was entered from. It is used only for navigation, the finished state of the questions, and the summary. No recommendations or interest inference.

### 12.8 Differences from the original storyboard

The README describes a fixed sequence, N7 to N12. This round replaces it with the hub, three branches and two closing scenes. The README is unchanged.

## Round 13 · December 31, 2026 · News reader

### 13.1 N4 More money, less space

- **Feedback:** "bold that 400 sq ft, remove the small text "the median by price...""
- **What changed:** "400 square feet smaller" is bold. The small note is gone.

### 13.2 N5 Same size, different price

- **Feedback:** ""the window holds..." should be removed in my opinion. and "what could I afford in this range" is irrelevant, I think that should be removed."
- **What changed:** Both are gone. The caution for windows with fewer than 10 homes in a city was part of that line, so it is gone too.

### 13.3 N6, formerly "Was that window unusual?"

- **Feedback:** "the table should be removed, the how much does the cutoff matter should be removed, and i need you to propose new narrative text because this is horrible, what do you mean by the window is unusual?????" The sentence about the smallest range "should be removed as well".
- **What changed:** The title is now "The bigger the home, the bigger the gap". The text follows the gap from $99,500 to $853,000 to $7,548,500 as homes get larger, then says size can't be the whole story, which leads into N7. The table, the question link and the note are gone. The chart is the same.

### 13.4 N7 What Else Could Explain the Gap?

- **Feedback:** "I want a yellow overlayed semi-transparent area that actually highlights the gap in the visualization and the text "the gap" should be colored correspondingly"
- **What changed:** A semi-transparent yellow area covers the distance between the two medians, labeled "$853,000 gap". "The gap" carries the same yellow in the headline and the chart title. The same picture in the N8 summary has it too.

### 13.5 A1, formerly "Built in Different Eras"

- **Feedback:** "this analysis doesn't make any sense. You should be comparing the housing prices per decade across two cities"
- **What changed:** The scene is now "Prices, Decade by Decade". Each decade shows both cities' homes and median prices, with the gap in yellow. Hollow circles mark medians of fewer than 10 homes. The 11 homes from before 1900 share one column. The preview in N7 shows this chart too.
- **Finding:** Before 1980, neither city is always more expensive. From the 1980s on, New York's median is higher in every decade, by $3,011,500 for the 2010s.
- **Summary:** N8 can now mention the decade comparison for readers who saw only this scene of the branch.

## Round 14 · December 31, 2026 · News reader

### 14.1 N3 onward, the gap in yellow

- **Feedback:** "starting from this piece in image 1, let's highlight $547,000 in the highlight color. and then in image 2, let's also highlight that difference of sq ft"
- **What changed:** $547,000 is highlighted in N3 and N4, and so is "400 square feet smaller". The N4 chart shades the space between the two median sizes. From here on, the main gap figures in the text use the same highlight, so yellow always means the difference between the cities.

### 14.2 N7 bright circles

- **Feedback:** "the bright circles should be explained in the narrative not in the caption. it was confusing to know why some houses are selected or not."
- **What changed:** The text now says that the bright circles are homes of 1,000 to 1,499 square feet, and how far apart their prices are. The caption no longer mentions them. The sentence fades while a preview shows another chart. N8 explains them in its text too when it uses this chart.

### 14.3 A1 decade chart

- **Feedback:** "the vis is ugly, pitch a different design or remove it."
- **What changed:** The scattered homes, hollow circles and 13 boxes are gone. Homes from the same city and decade now gather into one circle at their median price, one line joins each city's circles, and yellow fills the space between the lines. Bigger circles hold more homes. Price uses equal dollar steps, so the height of the yellow area is the gap in dollars.
- **Trade-off:** Single homes can't be inspected in this chart, because they are gathered into groups.

### 14.4 Branch scenes, scroll cue

- **Feedback:** "when we click on the first page, if there's intentional more scrolling, you should add scroll indicator"
- **What changed:** Every branch scene with more below it ends with "Scroll to continue" and a gently moving arrow. Clicking it goes to the next scene. The last scene of a branch has its two choices instead. The arrow stays still when reduced motion is on.

## Round 15 · December 31, 2026 · News reader

### 15.1 Repeated caption and tables

- **Feedback:** "remove that goddamn caption down there, how many times do you have to repeat that there are not from the sample" and "remove any buttons that says show these as a table."
- **What changed:** "An imagined pair, not homes from the sample." is gone. So is the similar line on the next scene, "These are possible explanations...". The last "See these figures as a table" button is gone, along with its table.

### 15.2 Shorter text and clearer conclusions, N7 to the end

- **Feedback:** "starting from the explanations, the text becomes more and more and you should make the conclusion part much more clearer either by editing text or through text highlights or layout."
- **Branch conclusions (A3, B3, C4):** One shared layout. The reader's question sits on top, a plain answer is the headline, and one highlighted figure backs it up, with a single sentence below. For example: "Does the age of a building matter?", "Building age doesn't explain the gap.", "$325 to $912 more per square foot in New York".
- **N8 What Have We Learned?** Each finding is now a bold line with its evidence below. The conclusion stands apart under a rule, in large type: "None of these explains the gap on its own." It still changes with what the reader explored. As many findings stay on screen as fit, and the oldest fold away first.
- **Other branch scenes and N9:** Shorter throughout. Removed the small notes, the counts in B2 and C3 that the charts already show, and N7's "What else might be contributing to it?", which repeated its title.
- **Moved to the chart notes:** how half bathrooms are counted (B1) and the number of homes compared (C3).
- **No longer stated in the text:** that San Francisco's whole homes cost more among those built before 1940. A1 still says that neither city is always more expensive before 1980, and its chart shows it.
- **Kept, but shorter:** the note in C2 that some prices in the example data were adjusted.

## Round 16 · December 31, 2026 · News reader, N7 to N8

### 16.1 Takeaways that give the reason

- **Feedback:** "the takeaways for each aspect should be about - this doesn't explain the gap bc ..." and "these numbers you gave don't help explain why none of these doesn't explain the gap."
- **N7:** The line under each finished question now reads "It doesn't explain the gap, because ...".
- **Branch conclusions (A3, B3, C4):** The reason follows the headline. Rooms and geography show the gap before and after the comparison: $853,000 to $746,000 once the rooms match, and $853,000 to $899,500 without the hills. Building age shows the gap per square foot and says it would be close to zero if age were the reason.
- **N8:** Each bold line gives the reason, and the figures below show what happened to the gap. The first finding is now about size only. When the reader set up their own rooms or building periods, both the text and the chart use them.

### 16.2 The gap in the rooms and geography charts

- **Feedback:** "for the bedroom/bathroom and geography, the visual emphasis for the gap is missing."
- **Rooms (B2, B3):** The yellow area and its label mark the distance between the two medians. It follows the reader's choices, and disappears when there are too few homes to compare.
- **Geography (C3, C4):** The same yellow fills the space between the two median lines. The size range behind it turned gray, so yellow only means the gap.
