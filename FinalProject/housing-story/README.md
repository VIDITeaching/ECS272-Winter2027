# Two Cities, Two Housing Stories

One sample of 492 homes supports two stories. A homebuyer makes a personal choice. A curious news reader follows a journalist’s investigation into the price gap.

A storyboard for a homebuyer deciding between New York and San Francisco. The reader starts with a budget, discovers which needs limit their options, and chooses a home they would like to visit.

This folder is for story design. The [existing housing story](../../story-studio/stories/housing-final/) stays intact. Project requirements, adaptation rules, and interaction provenance are outside this first draft.

## Two audiences, two routes

| Audience | Guiding question | How the reader explores | Ending |
| --- | --- | --- | --- |
| Homebuyer | What can I afford, and which home fits my life? | Set constraints, try compromises, and compare individual homes. | A shortlist and a personal choice |
| Curious news reader | Why do the prices look so different? | Follow a reported visual essay, pausing to explore comparisons. | Understand which explanations hold up and which questions remain. |

The two routes follow different questions. Decide which pieces to share after reviewing both storyboards. For example, a buyer might select homes between 1,000 and 1,500 square feet to find a comfortable home. A news reader might explore the same range to compare prices for similarly sized homes.

## Visual language

Use the same palette across both routes, optional pieces, and transitions.

```css
--ny: #174883;
--sf: #449C2E;
--highlight: #C05A37;
```

Blue always means New York (NY). Green always means San Francisco (SF). The city colors come from the supplied reference swatches. The terracotta red previously used for SF in the existing housing pieces now marks emphasis only. When reusing those pieces, update hardcoded city colors as well as CSS variables.

Keep city fills visible. Use a red outline for a selected home, a red line for the active threshold, or a red annotation for the current finding. Pair color with a label, shape, or stroke so red and green remain distinguishable. Fade unrelated marks instead of recoloring them.

The [housing CSV](data/housing.csv) contains 224 New York homes and 268 San Francisco homes. It is example data adapted from the R2D3 housing set, with repeated entries replaced by made-up homes and some values adjusted. See the [data notes](data/README.md). Each row includes city, bedrooms, bathrooms, price, year built, floor area, price per square foot, and elevation. All comparisons describe this sample. The data does not establish current availability.

**One circle represents one home throughout the story.** Give each row a stable identity before filtering or sorting. Keep the circles equal in size and use consistent city colors with visible labels. When the layout changes, move each circle to its new position. Keep excluded homes faint whenever the reader needs to see what disappeared. Reserve the house icon for the homebuyer’s final choice.

A piece can be a question, a pause, a reveal, or an exploration. Give the reader time to make a prediction before showing the result.

## Homebuyer · A Place to Call Home

## Act I · What can I afford?

### 0. A Place to Call Home

> Two cities. 492 homes.  
> Which one could be yours?
>
> **Begin your search ↓**

Center the title among 492 slowly drifting circles. Leave space around the words. Circles gently move away from the pointer. On Begin, the same circles gather into two groups.

### 1. Two Cities

> Every dot represents a home. Somewhere among them might be yours.

Label the groups **New York · 224 homes** and **San Francisco · 268 homes**. Let readers inspect a home by hovering, focusing, or tapping. No decision is required yet. As the reader continues, the groups drift into the background.

### 2. Let's Talk Money

> How much are you willing to spend?
>
> **$1,500,000**
>
> **Show me what I can afford**

Place a slider and editable dollar amount at the center. The amount above is an example. Let the reader commit to a budget before revealing how many homes qualify.

### 3. What Your Budget Buys

> Of the 492 homes you started with, **{affordableCount}** are within your budget.

Arrange the dots into two price distributions on a common scale. Mark the budget and fade homes above it. Show both the count and percentage within budget for each city, since the samples differ in size. Let the reader adjust the budget and see both distributions respond.

## Act II · What fits my life?

### 4. More Than a Price Tag

> But a home is more than a price tag.
>
> Think about the life you want to live.  
> How much space do you need? Who will be living with you?

Let the affordable dots float behind the text. Pause here without a chart or a new control. The next scene gives those dots a position based on floor area.

### 5. Room to Live

> With your budget, how much space could you get in each city?

Move the circles into a scatterplot with floor area on the horizontal axis and price on the vertical axis. Keep the budget line visible. Let readers inspect individual homes and set a minimum floor area. Show how many homes remain in each city.

Lead into the next question by pointing out that two homes with similar floor areas can have different room counts.

### 6. Room for Everyone

> How many bedrooms and bathrooms do you need?

Regroup the same dots by bedroom count, keeping the cities easy to compare. Let readers set minimum bedroom and bathroom counts. Retain the budget and floor area choices. Show which homes drop out with each change.

### 7. The Cost of Your Choices

> You started with 492 homes.  
> Now you're down to **{matchCount}**.
>
> What if you changed just one thing?

Bring back the opening field of 492 dots. Only homes meeting every condition stay bright. Pause before revealing the last question. If no homes match, invite the reader to recover options in the next piece.

### 8. What Are You Willing to Trade?

> Which compromise would give you the most new options?

Preview one change at a time against the same starting criteria.

| Try changing | Keep fixed |
| --- | --- |
| Raise the budget by $100,000 | Floor area, bedrooms, bathrooms |
| Reduce minimum floor area by 200 sq ft | Budget, bedrooms, bathrooms |
| Require one fewer bedroom | Budget, floor area, bathrooms |

Relight newly eligible circles and show the additional count by city. Let readers inspect the homes they would gain before applying a change. Offer **Keep my original choices**. If no single change recovers a home, let readers revise multiple criteria.

Accepting an older building is another possible trade-off if a future piece introduces a building age preference.

## Act III · Which one would I choose?

### 9. Meet Your Options

> Which homes would you like to see in person?

Enlarge the remaining dots and connect them to individual home cards. Link the scatterplot and cards so readers can brush a region, inspect a home, sort the results, and bookmark favorites. Carry the city color and home identity into every card.

### 10. Your Shortlist

> What would you gain or give up by choosing one of these homes?

Compare bookmarked homes side by side. Use aligned bars with a common scale for each measure and exact values for price, floor area, bedrooms, bathrooms, year built, and price per square foot. Let readers remove candidates, return to browsing, or choose a favorite. If the shortlist is empty, offer a way back to the cards.

### 11. A Place to Call Home

> Two cities. 492 homes.
>
> **And one you chose.**

Return to the opening composition. All 492 circles drift into place. Only the chosen home stays bright. Let that single circle become a house icon. Keep the choice reversible with **Revisit my shortlist**.

## Continuity checks for the prototype

- Carry the budget, minimum floor area, bedroom and bathroom requirements, bookmarks, and final choice across pieces and back navigation.
- Compute all counts from the CSV. Count homes priced exactly at the budget as affordable and include homes exactly at each minimum.
- Keep previews separate from applied choices. Returning to the original criteria should restore the same homes.
- Give readers a way to continue when no homes qualify, only one qualifies, or they have no favorites yet. Show the closing line only after an explicit choice.
- Provide a reduced-motion version with static layouts and direct transitions. Keep labels and counts readable without relying on motion or color.

---

## Curious News Reader · Smaller Homes, Bigger Price Tags

A journalist has already analyzed the data. The reader follows the findings by scrolling. Each scene has a default state that tells the story without requiring a click. Optional interactions let curious readers check the comparisons. All figures refer to the linked sample.

### 0. Smaller Homes, Bigger Price Tags · Title only

> The New York homes in our sample tend to be smaller. So why do they cost so much more?

Open with the headline over two quiet fields of drifting dots. Keep the city labels visible. No axes, controls, or assignment for the reader.

### 1. Twice the price? · Dot plot

> Average a city's home prices and a striking number emerges. In this sample, New York costs about twice as much.

Arrange 224 New York homes and 268 San Francisco homes in parallel strips on one price axis. Mark the means at $2.79 million and $1.41 million. Keep the full upper tail visible. Let the reader inspect the dots farthest from the pack.

### 2. Five homes leave the room · Animated comparison

> Take away the five most expensive homes in each city. How much of the gap goes with them?

Fade five dots per city. The means move to $2.37 million and $1.29 million. The ratio slips from 1.97 to 1.84. Label this as a sensitivity check. Restore all ten dots, then move the markers to the medians.

> The middle home in New York costs $1,542,000. In San Francisco, it costs $995,000. That leaves a gap of $547,000.

Carry the median forward as the measure of a typical price.

### 3. What does the extra money buy? · Text only

> For another $547,000, you might expect a bigger home.

Pause on the amount. Let the next scroll reveal a single line.

> In this sample, it's the other way around.

### 4. Four hundred square feet · Dot plot

Rearrange the dots by floor area. Mark 1,060 sq ft in New York and 1,455 sq ft in San Francisco. Keep the previous median prices in a separate caption. Median size and median price can come from different homes.

> The median New York home is about 400 square feet smaller. What happens when we compare homes in the same size range?

### 5. A window on the market · Interactive scatterplot

Map floor area to horizontal position and total price to vertical position. Highlight 1,000 to under 1,500 sq ft across both cities. Show counts alongside the median price for each group.

> Inside this window, the median is $1,750,000 in New York and $897,000 in San Francisco.

Let the reader slide the window. Offer an optional two-bedroom comparison within the original band. The medians are $1,933,000 for 40 New York homes and $861,000 for 50 San Francisco homes. Reset the selection before the next scene.

### 6. Was that window unusual? · Paired dots

Expand the window into six rows. Show median total prices on a common axis with sample counts. Mark the missing San Francisco comparison explicitly.

| Floor area in sq ft | New York median (n) | San Francisco median (n) |
| --- | ---: | ---: |
| Under 500 | $393,000 (12) | No observations (0) |
| 500–999 | $799,000 (85) | $699,500 (60) |
| 1,000–1,499 | $1,750,000 (59) | $897,000 (84) |
| 1,500–1,999 | $2,797,500 (26) | $1,285,000 (64) |
| 2,000–2,999 | $5,372,500 (20) | $1,597,500 (36) |
| 3,000 and above | $11,112,500 (22) | $3,564,000 (24) |

> New York has a higher median in all five ranges we can compare. But the difference is only $99,500 in the 500–999 sq ft range. A single multiplier misses that variation.

### 7. Look up · Text only

> We've measured the space inside these homes. What about the ground beneath them?

Let the chart labels dissolve. Hold the dots still for a beat before they rise.

### 8. Two cities at different heights · Elevation profile

Move each dot vertically to its recorded elevation. Spread dots horizontally within each city to prevent overlap. Label the two groups and make clear that horizontal position has no geographic meaning. Avoid inventing a skyline or a map.

> Above the highest New York home in this sample, every remaining dot belongs to San Francisco.

The New York maximum is 73 meters. San Francisco reaches 238. Elevation is in meters, following R2D3's description of the data. Elevation refers to ground height, not the floor of an apartment.

### 9. Up the hill, what gets cheaper? · Paired chart reveal

> In San Francisco, a square foot gets cheaper as we move up these four elevation bands. Does the whole home get cheaper too?

Reveal the first price column as a dot plot. On the next scroll, reveal total prices alongside it, each measure on its own labeled scale. Use the table below as the accessible alternative.

| SF elevation band (m) | Homes | Median price per sq ft | Median total price | Median floor area |
| --- | ---: | ---: | ---: | ---: |
| 0–19 | 68 | $951 | $1,024,000 | 1,286 sq ft |
| 20–39 | 33 | $842 | $863,000 | 1,317 sq ft |
| 40–79 | 83 | $765 | $900,000 | 1,457 sq ft |
| 80+ | 84 | $673.50 | $1,129,500 | 1,737 sq ft |

> The highest group has the lowest price per square foot and the highest median total price. It also has the largest homes.

These are group medians. The bands describe an association within San Francisco. They cannot establish an effect of elevation on an individual home's price.

### 10. Back on level ground · Filtered comparison

> If the hills explain the gap, what happens when we leave them out?

Bring back the original 1,000–1,499 sq ft window from Piece 5. Keep only homes with recorded elevation below 20 meters in both cities. Show the excluded dots fading and the counts shrinking.

| Low-elevation homes of similar size | Homes | Median total price |
| --- | ---: | ---: |
| New York | 46 | $1,849,500 |
| San Francisco | 27 | $950,000 |

> Even here, the medians are $899,500 apart.

Label this as one comparison of 73 homes. The groups still differ within the bands. The remaining gap cannot be assigned to a single cause.

### 11. What else comes with the address? · Editorial text

> Two homes can have the same floor area and sit at the same elevation. One might be a renovated apartment beside a train station. The other might need repairs and a long commute.

Present this as an imagined pair. Reveal three short paragraphs, one per scroll.

- **Neighborhood and access.** A shorter commute or nearby services could attract more buyers. Addresses and travel times would let us compare homes with similar access to jobs.
- **The building itself.** Condos, co-ops, and detached homes can differ in ownership costs and amenities. Property type, monthly fees, and renovation records could show whether the two samples contain different kinds of homes.
- **Which homes made the list.** A sample concentrated in expensive neighborhoods or collected during a different market cycle could widen the apparent gap. Listing dates, geographic coverage, and selection criteria would help us check.

### 12. What a price tag leaves out · Closing text

Return to the opening headline. Under it, reveal the finding in three beats. No new chart.

> New York's median price was higher in every size range the two samples shared. Even among similarly sized homes at low elevation, the gap was $899,500.
>
> San Francisco's hills gave us a different clue. Higher up, the homes in our sample tended to offer more space for each dollar. Buying the whole home could still cost more.
>
> The next question is what comes with the address. To tell whether buyers are paying for a shorter commute, a different kind of building, or simply looking at a different slice of the market, we'd need to know where, when, and how these homes were selected.

End with a small methods link. Explain the sample, mean versus median, band boundaries, and missing information. Keep the citywide and causal limits visible in the story itself.

## What the two routes can share

H refers to a Homebuyer piece and N to a News Reader piece. The numbers match the storyboards above. Both routes must make sense when readers skip every optional piece.

### Reuse within the main sequences

| Homebuyer | News reader | What to reuse | What stays specific to the route |
| --- | --- | --- | --- |
| H0–1 · Opening and Two Cities | N0–1 · Opening and Twice the Price? | The same 492 dots and city labels. H1's two clusters can be the opening frame of N1. | The buyer meets the homes. The news reader moves straight into the price claim. |
| H3 · What Your Budget Buys | N1–2 · Twice the Price? and Five Homes Leave the Room | One price distribution with a common axis, city counts, and movable markers. | H3 marks a personal limit. N1–2 animate means, outliers, and medians. |
| H5 · Room to Live | N5 · A Window on the Market | One price × floor area scatterplot with the same home details. | H5 selects a minimum area and maximum price. N5 selects a bounded area range across both cities. |
| H6 · Room for Everyone | N5 · Two-bedroom comparison | Bedroom counts and selection logic. | “At least two” and “exactly two” need separate labels and predicates. The news route has no bathroom filter. |
| H7 · The Cost of Your Choices | N10 · Back on Level Ground | The transition that fades excluded dots and displays remaining counts. | H7 summarizes personal choices. N10 restores a published comparison of 73 homes. |

The main routes share visual components. Their narration and decisions differ. A full piece can travel unchanged when both readers ask the same question. The optional pieces below are designed for that purpose.

### Borrow a piece from the other route

| Optional visit | Invitation | How to return |
| --- | --- | --- |
| H3 → N2 | “Why is the average so far above my budget?” Show the full sample and the effect of expensive homes. | Restore the buyer's budget line and counts at H3. |
| N5 → H3 | “What could I afford in this range?” Open a temporary budget control for the selected size band. | Return to N5 with its original brush. Label the temporary subset separately from the published figures. |
| H9 → N9 | “Do homes higher up cost less per square foot?” Show the full San Francisco comparison, clearly labeled. | Return to the same home card and bookmarks at H9. |

## Optional pieces outside both sequences

Each piece answers one question and has a visible **Back to story** action. Readers can open it from a nearby question link or a **More questions** menu. Interaction history can bring a relevant link forward. It never unlocks content or replaces Next.

### O1 · What does the same money buy? · Shared

**Entry** — H3 or H5, N1 or N5. Suggest after the reader revisits a price range or compares homes near the same price in both cities.

> We held size steady and compared prices. What happens if we hold price steady instead?

Show two floor-area distributions in one editable price band. Label the interval, counts, and median sizes. Start around the buyer's budget or a news reader's selected price. Show the exact bounds before drawing a conclusion. A band around a budget can include unaffordable homes, so mark the budget line and offer a below-budget view. If a city has no matches, offer a wider band.

**Return** — Restore the original comparison. Only an explicit buyer action can change the saved budget.

### O2 · Does building age change the picture? · Shared

**Entry** — H8 or H9, N5 or N11. Suggest when readers repeatedly inspect construction years. Offer the question directly beside the discussion of building condition.

> Would the price difference shrink if we compared buildings from the same era?

Show paired median prices per square foot for each construction era. Start with the full sample and label it. The existing Building Age piece is a candidate for reuse.

| Year built | New York median (n) | San Francisco median (n) |
| --- | ---: | ---: |
| Before 1940 | $1,085 (77) | $760 (108) |
| 1940–1979 | $1,150 (48) | $647 (67) |
| 1980 onward | $1,813 (99) | $901 (93) |

The New York median stays higher in all three groups. Year built cannot tell us whether a home has been renovated. Let buyers switch to their eligible homes with recalculated counts and captions.

**Return** — Restore the original filters or article position. Exploring an era never adds an age requirement.

### O3 · How can the cheaper home cost more? · Shared, no chart

**Entry** — H9 or H10, N9. Suggest after a reader alternates between total price and price per square foot.

> Imagine a 1,000 sq ft home at $900 per square foot and a 1,500 sq ft home at $700 per square foot. Which one costs less to buy?

Reveal $900,000 and $1,050,000 on two cards. Label the example as hypothetical. The larger home costs $200 less per square foot and $150,000 more overall. Use individual homes for the arithmetic because group medians need not describe the same home.

**Return** — Reopen the same card or chart with the previous measure selected.

### O4 · Which requirement ruled this home out? · Homebuyer

**Entry** — H7–9. Offer on a faded home or when a bookmarked home drops out after a filter change.

> This home was on your list. What changed?

Compare that home's values with the reader's current requirements. Highlight every failed condition and the smallest change needed for each. H8 compares how many homes a compromise recovers. This piece explains one specific loss. If history is unavailable, describe current mismatches without claiming which change caused them.

**Return** — Keep the home bookmarked. Let the reader go back unchanged or explicitly preview revised criteria in H8.

### O5 · How much does the cutoff matter? · News reader

**Entry** — N5, N6, or N10. Suggest after a reader repeatedly moves the size window or checks group counts.

> Would a slightly different boundary change the headline?

Start with the published comparison. Let the reader vary one boundary at a time, with the original medians and counts pinned beside the new results. For N10, keep the size band fixed while changing the elevation cutoff. Display missing comparisons as unavailable. Flag small groups and avoid causal claims.

**Return** — Reset the article to its published comparison. Keep the experiment available in the optional view.

### O6 · Which homes are missing? · Shared, text only

**Entry** — H3 or H7, N1 or N12. Always provide a sample note beside counts, including when no homes match.

> If this sample has no matches, does that mean the city has none?

Explain that the file contains 224 New York and 268 San Francisco homes. It does not establish current availability, representative coverage, or a collection period. A count of zero describes the rows that passed the filters. A city median describes the homes included here.

**Return** — Close the note without moving the page.

## How provenance changes the invitation

Consider two readers at N5. Both have selected 1,000–1,499 sq ft, both have the bedroom toggle off, and neither has opened an optional piece.

| Earlier actions | Suggested invitation | Why this one? |
| --- | --- | --- |
| Compared homes near the same price across cities | O1 · What does the same money buy? | The reader has been comparing prices across individual homes. |
| Moved the size boundaries several times and checked the counts | O5 · How much does the cutoff matter? | The reader has been testing how groups change. |
| Scrolled directly to the default view | No promoted question | The ordinary Next action continues to N6. |

For the N5 version of O5, vary a size boundary using the current brush as the baseline. All readers can still open either piece manually. Treat these signals as design hypotheses. Let the reader see why a question appeared, dismiss it, and continue without losing their place.

Record the source piece, comparison state, deliberate actions, invitation shown, open method, and return point. Distinguish a reader choosing a question independently from accepting a suggestion. Restore the source scroll position, selections, focus, and bookmarks on return. Keep temporary experiments separate from the main route.
