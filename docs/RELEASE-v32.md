# v32: visual redesign

Builds on v31.2 (sha256 `852b2349…efb8`). Built by
`python scripts/content/v32_design.py BASE OUT scripts/content/v32/design.css scripts/content/v32/motion.js INTER.woff2 MONO.woff2`
from the v31.2 page (fonts: `@fontsource-variable/inter` 5 and `@fontsource-variable/jetbrains-mono` 5, latin wght files, both SIL OFL 1.1).
Lesson routes, exercise ids, question ids, quiz ids, the progress key (`ai-study-phase0-v1`) and the backup format are unchanged.

## What changed
- **Type:** Inter and JetBrains Mono are now embedded in the page (about 120 KB), so every visitor sees them; before, they
  only showed if installed. Tighter heading tracking, balanced headings, tabular numbers on counts.
- **Colour and surfaces:** refined neutral palette in both themes (text contrast 5.7:1 or better), layered shadows,
  12 to 20 px radii, gradient brand mark, progress bars with an accent gradient.
- **Hero:** deeper gradient with a slow drifting glow, larger headline, and a "Built by Ahmed · Source on GitHub" line.
- **Home:** an "About this project" section at the end (wording from the README) with links to the source and GitHub profile.
- **Motion:** page fade-in on navigation, staggered reveal of home sections, hero entrance and test ticks on first load,
  hover lift on cards, press feedback on buttons, a reading-progress bar on lesson pages (CSS scroll timeline where
  supported). All of it is off under `prefers-reduced-motion`. No animation library was added.

## Checks run for this release
- All 49 inline scripts parse (`node --check`), all JSON blocks parse, no duplicate ids in the static HTML.
- DOM sweep in jsdom of all 628 routes reachable by links, light and dark: no script errors, every page has an h1,
  no duplicate ids. Page text is identical to v31.2 on every route except the home page (only the two additions)
  and the quizzes (option order is shuffled per load; same characters).
- Not run here: the Playwright suite in `tests/` (no Chromium in the build container).
