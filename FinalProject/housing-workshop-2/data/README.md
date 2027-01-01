# Housing data

`housing.csv` has 492 homes, 224 in New York and 268 in San Francisco. Both stories read it.

## Source

This is example data adapted from the dataset published with R2D3's *A Visual Introduction to Machine Learning*, by Stephanie Yee and Tony Chu ([data repository](https://github.com/jadeyee/r2d3-part-1-data)). It is available under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/), so keep the credit, use it only for noncommercial work, and share this adapted copy under the same license. R2D3 collected the data for learning and asks people not to draw conclusions about either housing market from it.

Elevation is in meters. The file does not say so, but [R2D3's tutorial](https://r2d3.us/visual-intro-to-machine-learning-part-1/) describes its first split on this column as both 73 m and 240 ft, and 73 is the highest New York value here. We confirmed this from search excerpts because the site was down on December 30, 2026.

## What changed

The original has 492 rows. `clean.mjs` makes every change below, in this order.

**Removed 69 repeated rows**

- 33 match another row in every column.
- 36 match another row on city, price and floor area, and differ in only one other column. In 34 of these 36 groups, all in New York, that column is elevation and one copy says 10. We kept the other copy.

**Adjusted values**

These values are made up for the example. Do not cite them as real homes.

- **32 New York elevations.** The rows still at the filler value of 10 meters now have elevations spread evenly over the range of the other New York homes.
- **Three room counts.** 0.5 bedrooms became 0, 1.3 bathrooms became 1.5, and 2.3 became 2.5.
- **29 San Francisco prices.** Homes at 20 to 39 meters cost 8 percent more, and their price per square foot was recalculated. Before this change, the two middle elevation bands in N9 had almost the same median ($760 and $759.50). In the finished file the four bands step down: $951, $842, $765, $673.50. Part of that pattern is therefore made up.

**Added 69 made-up homes**

There are 46 in New York and 23 in San Francisco, which restores the original counts of 224 and 268. They are the last 69 rows of the file. Each starts from an existing home, evenly spaced through its city's price range. Floor area and price per square foot each vary by up to 6 percent, year built by up to 3 years and elevation by up to 2 meters. Bedrooms and bathrooms stay the same. The script uses a fixed seed, so it always makes the same file.

To rebuild the file, run `node FinalProject/housing-story/data/clean.mjs` from the repository root. It reads the Studio's copy, which stays unchanged.
