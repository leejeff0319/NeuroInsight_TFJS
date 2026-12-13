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

The tests are split by a `@heavy` tag: the 3D hero (`hero.spec.ts`) and the classifier tests that
download and run the model are heavy; everything else is quick. No test is left out of `test:full`.

```sh
npm test                                  # after any edit: build, start on port 3100, quick set
npm run test:full                         # everything; before committing or opening a PR
npm run test:heavy                        # only the @heavy tests
npx playwright test tests/hero.spec.ts    # one file
npx playwright test -g "theme toggle"     # tests whose name matches
npx playwright test --project=desktop     # only the desktop project (or mobile)
npm run test:ui                           # interactive UI mode
npx playwright show-report                # open the last HTML report
```

`npm test` runs `npm run build` and `next start -p 3100` itself (port 3000 stays free for
`npm run dev`). If something already serves port 3100 it is reused instead, so stop a stale server
there or it will test old code. `TEST_PORT=3200 npm test` uses another port (for a second checkout).
The build is about a minute of every run. Other heavy work on the PC at the same time (a browser tab
with the 3D hero open, for one) slows the hero tests.

`NEXT_PUBLIC_SITE_URL` (set at build time) is the public address link previews point at; the default is https://neuroq.vercel.app.

Every test runs in two projects: `desktop` (1440x900) and `mobile` (390x844, touch, 1x pixels),
except `data.spec.ts` (desktop only, no browser).

WebGL (the 3D hero, TensorFlow.js) runs on the graphics card locally and in software (SwiftShader,
on the CPU) on CI. `PW_WEBGL=software` or `PW_WEBGL=gpu` overrides that; without a usable GPU,
`gpu` falls back to SwiftShader by itself. On the development PC (Radeon RX 6600) the hero spec on
desktop takes about 28 s with the GPU against about 50 s and 13 times the CPU time in software.
The hero tests are therefore much slower on CI: their timeouts are set at the top of
`hero.spec.ts` (`test.describe.configure` and `expect`), the global ones in `playwright.config.ts`.

Reports: `playwright-report/` (HTML) and, for failures, traces and screenshots in `test-results/`.
Both are git-ignored. Open a trace with `npx playwright show-trace <path to trace.zip>`.

## What each spec covers

- `home.spec.ts`: the home page: one h1/main, footer disclaimer, no console errors, no horizontal
  overflow, metadata, link previews (og/twitter tags, the absolute 1200x630 share image from
  `app/opengraph-image.tsx`, icon and apple-touch-icon, all served as PNG), section order, pill nav (scrolls without a hash or history entry, moves
  focus, stays at the top of the viewport while scrolling), scroll-spy, reload returns to the top,
  theme toggle persistence, statistics, each tile's source link on its own line under the label, the
  numbers in a row of tiles top-aligned, the Sources line, the model picker (MRI Scan Classifier selected by default via its name button, no images,
  clicking its card scrolling to Try a scan, its links, the coming-soon cards without a button, the
  "Model: MRI Scan Classifier" line without a link in Try a scan and Performance), the About dedication naming the hero character, the contact form fields (never submitted), no Vercel Web Analytics requests outside Vercel.
- `hero.spec.ts`: the 3D hero: model loads, body -> portrait -> brain by scrolling and the one-screen
  hold, stage dots, brain hotspots (hidden until the brain stage, 40 px tall, not overlapping,
  scroll to their section), hero copy per stage and where it sits on wide screens (About me close left of
  his head, Explore on the page's content edge with the brain just right of it and within the content
  width), the hello wave (on a phone he stands at full size, as unshifted at a tablet size, and once idle is fully
  on screen; the wave may leave the left edge), eyes following the pointer, his
  speech bubble (greeting, portrait fact and a cited brain fact per stage, picked by `Math.random`;
  the brain fact only with the hotspots and never without its source; on screen and clear of the
  title, nav, dots and hotspots with the longest and shortest fact, and with a long message on a
  phone and at tablet sizes (with the brain fact whose source wraps the most); on a phone beside his head when greeting and just above the stage dots,
  under his collar, for the portrait; placed in whole pixels and not restyled every frame while he
  idles; never blocking clicks on the
  hotspots, its source or him; a click or Enter on it shows another message from the same list, none
  repeated until all are seen, a single greeting staying put; a "Tap/Click for another" hint until the
  first such click, left out of the Explore bubble below desktop width), reduced
  motion, the still-image fallback without WebGL, and three.js not loading on other pages.
- `classifier.spec.ts`: the MRI classifier on `/` and `/approach/TensorFlow`: no model download on
  open (the idle header note about the download shown on touch only, hidden on desktop), every sample scan predicted as its known label (desktop: all six; mobile: one), progress
  bar, the top three predictions and the full chart, the cited description of the predicted class
  (none for Normal), the "A high score is not a diagnosis" note with its Google Maps hospitals link
  (only for an uploaded scan scoring at or above the model's threshold for a tumor class, between the
  description and the top three; never for Normal or a built-in sample; no geolocation call), the heatmap over the preview (off by default, shown by its toggle, not blank or uniform,
  cleared when another scan is chosen, the toggle choice kept for the next analysis), the model download note on the Analyze button
  (shown on hover and keyboard focus on desktop, never on touch, the button's (i) icon visible on desktop and hidden on touch, the button still submits), the dataset credit under the
  sample scans (links to the Kaggle dataset and its licence, both opening in a new tab), file upload preview, drag and drop, model download failure and retry, the disclaimer.
- `pages.spec.ts`: `/models`, `/approach/TensorFlow`, `/code/TensorFlow` (200, Navbar, Footer,
  one h1, no errors, no overflow), the retired `/about`, `/contact`, `/approach` and `/code`
  redirecting to the home page, navbar links (Home, Models marked current on `/models`, the logo)
  and the mobile drawer, the TensorFlow results page (facts, charts, confusion matrix,
  report, zoomable image), code highlighting and function-source popups, `/models` cards, and the
  removed `/designs` pages returning 404.
- `pages.spec.ts` also pins the dev-only `/todo` page (`lib/todo.json`): the production build answers 404.
- `data.spec.ts`: data without a browser: training results add up, sample scans exist and carry
  model class names, the training dataset credit (title, author, licence name, https links), every tumor class has a short cited description (Normal none), the live model's advice threshold
  (`adviseAbove`, between 0.5 and 1; none on planned models), the hero GLB
  has its animations, eyes and brain regions, the speech bubble texts (the greeting names Yonghyun
  Lee, every brain fact cites an https source), and the to-do data file `lib/todo.json` is well formed.
- `helpers.ts`: the few functions several specs share.

## Adding a test with a new feature

1. Put it in the spec for that part of the site (or a new `tests/<area>.spec.ts`).
2. Name it after the behaviour: `test("dropping a non-image warns and keeps the selection", ...)`.
3. Prefer roles, labels and visible text for selectors (`page.getByRole("button", { name: "Submit" })`);
   use a `data-*` hook in the app only where nothing stable exists (the hero has `data-stage` and
   `data-scene`).
4. Wait with `expect(...)` / `expect.poll(...)`, not fixed sleeps. Tests must pass on their own and
   in any order.
5. Tag it `{ tag: "@heavy" }` if it renders the 3D hero at length or downloads the model.
6. Run `npm test` (and `npm run test:full` for heavy tests) and make sure it passes on both projects.
