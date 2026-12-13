# Tests

**The rule: these tests are never deleted, skipped or weakened unless the feature they cover is
removed or the owner says so. When a change breaks a test, fix the code. Update the expectation only
if the behaviour change is intended, and say so in the change.**

End-to-end tests with [Playwright](https://playwright.dev) against the real production build.

## Running

One-time setup (downloads the Chromium the tests use):

```sh
npx playwright install chromium
```

Then, after any edit:

```sh
npm test                                  # build, start on port 3100, run everything
npx playwright test tests/hero.spec.ts    # one file
npx playwright test -g "theme toggle"     # tests whose name matches
npx playwright test --project=desktop     # only the desktop project (or mobile)
npm run test:ui                           # interactive UI mode
npx playwright show-report                # open the last HTML report
```

`npm test` runs `npm run build` and `next start -p 3100` itself (port 3000 stays free for
`npm run dev`). If something already serves port 3100 it is reused instead, so stop a stale server
there or it will test old code. A full run takes about 10 to 12 minutes on the development PC
(two workers); the build is about a minute of that, and the 3D hero tests are most of the rest.
Other heavy work on the PC at the same time (a browser tab with the 3D hero open, for one) slows
the hero tests further.

Every test runs in two projects: `desktop` (1440x900) and `mobile` (390x844, touch, 2x pixels),
except `data.spec.ts` (desktop only, no browser). WebGL runs on the CPU through SwiftShader,
so the run is CPU heavy; `workers` in `playwright.config.ts` is kept low on purpose.

Reports: `playwright-report/` (HTML) and, for failures, traces and screenshots in `test-results/`.
Both are git-ignored. Open a trace with `npx playwright show-trace <path to trace.zip>`.

## What each spec covers

- `home.spec.ts`: the home page: one h1/main, footer disclaimer, no console errors, no horizontal
  overflow, metadata, section order, pill nav (scrolls without a hash or history entry, moves
  focus), scroll-spy, reload returns to the top, theme toggle persistence, statistics and their
  source, the models section links, the contact form fields (never submitted).
- `hero.spec.ts`: the 3D hero: model loads, body -> portrait -> brain by scrolling and the one-screen
  hold, stage dots, brain hotspots (hidden until the brain stage, 40 px tall, not overlapping,
  scroll to their section), hero copy per stage, the hello wave, eyes following the pointer, his
  speech bubble (greeting, portrait fact and a cited brain fact per stage, picked by `Math.random`;
  the brain fact only with the hotspots and never without its source; on screen and clear of the
  title, nav, dots and hotspots with the longest and shortest fact; never blocking clicks on the
  hotspots, its source or him; a click or Enter on it shows another message from the same list, none
  repeated until all are seen, a single greeting staying put), reduced
  motion, the still-image fallback without WebGL, and three.js not loading on other pages.
- `classifier.spec.ts`: the MRI classifier on `/` and `/approach/TensorFlow`: no model download on
  open, every sample scan predicted as its known label (desktop: all six; mobile: one), progress
  bar, file upload preview, drag and drop, model download failure and retry, the disclaimer.
- `pages.spec.ts`: `/about`, `/models`, `/approach`, `/approach/TensorFlow`, `/code`,
  `/code/TensorFlow`, `/contact` (200, Navbar, Footer, one h1, no errors, no overflow), navbar
  links and the mobile drawer, the TensorFlow results page (facts, charts, confusion matrix,
  report, zoomable image), code highlighting and function-source popups, `/models` cards, and the
  removed `/designs` pages returning 404.
- `data.spec.ts`: data without a browser: training results add up, sample scans exist and carry
  model class names, the hero GLB has its animations, eyes and brain regions, the speech bubble
  texts (the greeting names Yonghyun Lee, every brain fact cites an https source).
- `helpers.ts`: the few functions several specs share.

## Adding a test with a new feature

1. Put it in the spec for that part of the site (or a new `tests/<area>.spec.ts`).
2. Name it after the behaviour: `test("dropping a non-image warns and keeps the selection", ...)`.
3. Prefer roles, labels and visible text for selectors (`page.getByRole("button", { name: "Submit" })`);
   use a `data-*` hook in the app only where nothing stable exists (the hero has `data-stage` and
   `data-scene`).
4. Wait with `expect(...)` / `expect.poll(...)`, not fixed sleeps. Tests must pass on their own and
   in any order.
5. Run `npm test` and make sure it passes on both projects.
