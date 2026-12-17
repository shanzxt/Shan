# Design: the pond

Home page idea, from issue 1 of the newsletter: a lotus doubles every day and
covers the pond on Day 30. Most people quit before. On the home page **scroll is
time**. The page starts at night on Day 1 with one leaf and ends at sunrise on
Day 30 with the pond covered.

- The numbers are real. `covered(day) = 2^(day - 30)`. Day 30 has 2816 leaves, so
  Day 24 has exactly 44. The gold line at the bottom shows the cover, the white
  mark shows the day.
- Day 14 and Day 29 use the same camera, straight down: one dot, then half the pond.
- Day 24 is the dive: 44 leaves above, 2 roots below (issue 2, "44 funds, 2 bets").
- When a visitor hides the tab before Day 30, its title says "You quit on Day N".

Every other page is the morning after: mist paper, deep green ink, one sun colour.

## Files

| File | What it does |
| --- | --- |
| `src/pond/Home.jsx` | The words of every scene. `from`, `to` and `at` are screens of scroll |
| `src/pond/days.js` | Scroll to day, cover in percent, menu stops |
| `src/pond/engine.js` | The 3D scene: water, leaves, flowers, stems, reeds, camera |
| `src/pond/glsl.js` | Sky, mist and under-water light. The water reflects the same sky function |
| `src/pond/pond.css` | Home page layout, phone layout, version without 3D |
| `src/index.css` | Colours and fonts for all other pages |

## Rules

- Type: Newsreader (titles and reading), Schibsted Grotesk (interface). Sentence case.
- Colours come from the `@theme` tokens. `sun` fills one thing in a view.
- Few words. Quotes from the issues stay word for word. Every number is real.
- No badges and no titles for people. Fund names are examples of data, not advice.
- Motion only when something arrives or the visitor acts. `prefers-reduced-motion`
  gets a still pond; a browser without WebGL gets the same words on a gradient.

## Test hook

`/?step` stops the clock and gives `window.__pond.set(screens)` to draw one moment.
