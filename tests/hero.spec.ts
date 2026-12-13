import { expect as baseExpect, test, type Page } from "@playwright/test";
import { brainFacts, greetings, portraitFacts, stageDots } from "../components/home/content";
import { expectSectionAtTop, openHome, pixelDiff, scrollHero, scrollToY, trackErrors } from "./helpers";

// The hero scrolls 3.75 viewports (as in app/(home)/page.tsx): one from body to portrait, the portrait
// holds 0.75, one from portrait to brain, then the brain holds one. As fractions of the hero's scroll:
// where the portrait hold starts and ends, and where the brain hold starts.
const SCROLL_VH = 100 + 75 + 100 + 100;
const PORTRAIT = 100 / SCROLL_VH;
const PORTRAIT_END = 175 / SCROLL_VH;
const BRAIN = 275 / SCROLL_VH;

// On CI (and with PW_WEBGL=software) WebGL renders on the CPU (SwiftShader) and the scene animates
// every frame, so when two of these run at once they get extra time.
test.describe.configure({ timeout: 180_000 });
const expect = baseExpect.configure({ timeout: 45_000 });

const stage = (page: Page) => page.locator("[data-stage]");
// A stage dot, by stage (its label comes from content.ts).
const dot = (page: Page, stage: keyof typeof stageDots) =>
  page.getByRole("group", { name: "Scene stage" }).getByRole("button", { name: stageDots[stage], exact: true });
const hotspotNav = (page: Page) => page.getByRole("navigation", { name: "Brain regions" });
// The wrapper that fades the hotspots in and makes them inert outside the brain stage.
const hotspotsShown = (page: Page) =>
  hotspotNav(page)
    .locator("..")
    // (a scroll can land a fraction of a pixel short of the end of the scene, so not exactly 1).
    .evaluate((el) => !(el as HTMLElement).inert && Number(getComputedStyle(el).opacity) > 0.95);
const heroCopy = (page: Page) => page.locator("[data-hero-copy]:not([inert])");

const hotspots = ["The problem", "Try a scan", "How it performs", "About us", "Contact"];

// The speech bubble, and its message (the first paragraph; a brain fact has its source below).
const bubble = (page: Page) => page.getByTestId("speech-bubble");
const said = (page: Page) => bubble(page).locator("p").first();
const oneOf = (list: string[]) => new RegExp(`^(${list.map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})$`);
const brainTexts = brainFacts.map((f) => f.text);
// The brain fact shown carries a link to its own source.
async function expectCitedBrainFact(page: Page) {
  await expect(said(page)).toHaveText(oneOf(brainTexts));
  const text = await said(page).textContent();
  const { source, url } = brainFacts.find((f) => f.text === text)!;
  await expect(bubble(page)).toContainText(`Source: ${source}`);
  const link = bubble(page).getByRole("link", { name: source });
  await expect(link).toHaveAttribute("href", url);
  await expect(link).toHaveAttribute("target", "_blank");
  await expect(link).toHaveAttribute("rel", /noopener/);
  return text;
}
// Makes this page's random picks land on entry i of a list of n (Math.random stays random within that band,
// so three.js's ids stay unique).
const pickEntry = (page: Page, i: number, n: number) =>
  page.addInitScript(([i, n]) => {
    const random = Math.random;
    Math.random = () => (i + random()) / n;
  }, [i, n]);
const longest = brainTexts.indexOf(brainTexts.reduce((a, b) => (b.length > a.length ? b : a)));
const shortest = brainTexts.indexOf(brainTexts.reduce((a, b) => (b.length < a.length ? b : a)));
// About three sentences, longer than any message in content.ts; put in the settled bubble in place of
// its message, so these checks do not depend on what the lists hold.
const LONG =
  "I grew up by the sea and still swim most mornings before work. I have read every novel by my favourite author twice. On weekends I play golf with old friends, and we always argue about the scores.";
const sayLong = (page: Page) =>
  expect
    .poll(() =>
      bubble(page)
        .evaluate((el, text) => {
          if (getComputedStyle(el).opacity !== "1") return false;
          (el.querySelector("p button") ?? el.querySelector("p")!).textContent = text;
          return true;
        }, LONG)
        .catch(() => false),
    )
    .toBe(true);

// Polls until the settled bubble is on screen and clear of the title copy, the pill nav, the stage dots
// and (if asked) the brain hotspots; all read in one go, as the scene moves it a little every frame.
async function expectBubbleClear(page: Page, withHotspots: boolean) {
  await expect
    .poll(() =>
      page.evaluate((withHotspots) => {
        const b = document.querySelector('[data-testid="speech-bubble"]');
        if (!b || getComputedStyle(b).opacity !== "1" || getComputedStyle(b).transform !== "none") return "no settled bubble";
        const box = b.getBoundingClientRect();
        if (box.left < 0 || box.top < 0 || box.right > innerWidth || box.bottom > innerHeight) return "off screen";
        const rect = (el: Element | null) => el!.getBoundingClientRect();
        const others: [string, DOMRect][] = [
          ...[...document.querySelectorAll("[data-hero-copy]:not([inert]) > *")].map((el): [string, DOMRect] => ["title", rect(el)]),
          ["pill nav", rect(document.querySelector('nav[aria-label="Sections"]'))],
          ["stage dots", rect(document.querySelector('[aria-label="Scene stage"]'))],
          ...(withHotspots ? [...document.querySelectorAll('nav[aria-label="Brain regions"] a')].map((a): [string, DOMRect] => [a.textContent!, rect(a)]) : []),
        ];
        const hit = others.find(([, o]) => o.height > 0 && box.left < o.right && o.left < box.right && box.top < o.bottom && o.top < box.bottom);
        return hit ? `overlaps ${hit[0]}` : "clear";
      }, withHotspots),
    )
    .toBe("clear");
}

// Waits out the hello wave (it starts 0.5 s after the scene is ready: call this right after openHome).
async function waveDone(page: Page) {
  const anim = page.locator("#top [data-anim]");
  await expect(anim).toHaveAttribute("data-anim", "wave");
  await expect(anim).toHaveAttribute("data-anim", "idle");
}

// Bounds of the pixels in a box of a screenshot that are drawn (differ from bg, by default the screenshot's
// pixel at 1,1, the page background) or, with "skin", that are skin-coloured; null if there are none.
type Box = { x0: number; y0: number; x1: number; y1: number };
const pixels = (page: Page, png: Buffer, box: Box, kind: "drawn" | "skin" = "drawn", bg?: number[]) =>
  page.evaluate(
    async ([b64, box, kind, bg]) => {
      const bmp = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob());
      const g = new OffscreenCanvas(bmp.width, bmp.height).getContext("2d")!;
      g.drawImage(bmp, 0, 0);
      const d = g.getImageData(0, 0, bmp.width, bmp.height).data;
      const ref = bg ?? [...d.slice(4 * (bmp.width + 1), 4 * (bmp.width + 1) + 3)];
      let out: Box | null = null;
      for (let y = Math.max(0, Math.round(box.y0)); y < Math.min(bmp.height, Math.round(box.y1)); y++) {
        for (let x = Math.max(0, Math.round(box.x0)); x < Math.min(bmp.width, Math.round(box.x1)); x++) {
          const [r, gr, b] = d.slice(4 * (y * bmp.width + x), 4 * (y * bmp.width + x) + 3);
          const hit = kind === "skin" ? r > 150 && r > gr && r - b > 40 : Math.abs(r - ref[0]) + Math.abs(gr - ref[1]) + Math.abs(b - ref[2]) > 40;
          if (hit) out = out ? { x0: Math.min(out.x0, x), y0: Math.min(out.y0, y), x1: Math.max(out.x1, x), y1: Math.max(out.y1, y) } : { x0: x, y0: y, x1: x, y1: y };
        }
      }
      return out;
    },
    [png.toString("base64"), box, kind, bg] as const,
  );
// A screenshot of the scene alone: the bubble, title copy and hotspots hidden for it (without changing any
// layout the scene measures; the hotspots by their wrapper's opacity, as the scene sets their visibility).
// By a style rule, not on the elements present: a bubble that mounts in between (the next stage's message,
// once the last one has gone) is hidden too.
async function sceneShot(page: Page) {
  const hide = await page.addStyleTag({
    content: '[data-testid="speech-bubble"], [data-hero-copy] { visibility: hidden !important } nav[aria-label="Brain regions"] { opacity: 0 !important }',
  });
  const png = await page.screenshot({ animations: "allow" });
  await hide.evaluate((el) => (el as Element).remove());
  return png;
}
// The text of the current title block: where its glyphs are (a line rarely fills the block).
const titleText = (page: Page) =>
  page.evaluate(() => {
    const el = document.querySelector("[data-hero-copy]:not([inert])")!;
    const range = document.createRange();
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
    while (walk.nextNode()) {
      if (!walk.currentNode.textContent?.trim()) continue;
      range.selectNodeContents(walk.currentNode);
      for (const r of range.getClientRects()) Object.assign(box, { x0: Math.min(box.x0, r.left), y0: Math.min(box.y0, r.top), x1: Math.max(box.x1, r.right), y1: Math.max(box.y1, r.bottom) });
    }
    return box;
  });

test("3D canvas appears, the model loads and the placeholder goes away", { tag: "@heavy" }, async ({ page }) => {
  const errors = trackErrors(page);
  const glb = page.waitForResponse((r) => r.url().endsWith("/hero/character.glb"));
  await page.goto("/");
  expect((await glb).ok()).toBe(true);
  await expect(page.locator("#top canvas")).toBeVisible();
  await expect(page.locator("[data-scene]")).toHaveAttribute("data-scene", "ready");
  await expect(page.locator("#top .animate-pulse")).toHaveCount(0);
  expect(errors).toEqual([]);
});

// Both projects run at 1x (playwright.config), where any cap passes: this one runs on a 2x screen, so the
// cap shows. Phones (390 wide) render at most 1.5 device pixels per CSS pixel, desktop (1440 wide) at 2.
test.describe("on a 2x screen", { tag: "@heavy" }, () => {
  test.use({ deviceScaleFactor: 2 });

  test("the hero canvas renders at most 1.5x on a phone and 2x on desktop", async ({ page, isMobile }) => {
    await openHome(page);
    const ratio = await page.locator("#top canvas").evaluate((c: HTMLCanvasElement) => c.width / c.clientWidth);
    if (isMobile) expect(ratio).toBeLessThanOrEqual(1.5 + 0.01);
    else {
      expect(ratio).toBeLessThanOrEqual(2 + 0.01);
      expect(ratio).toBeGreaterThan(1.5 + 0.01);
    }
  });
});

test("scrolling moves body -> portrait -> brain, the brain holds one viewport, and back to top restores body", { tag: "@heavy" }, async ({ page }) => {
  await openHome(page);
  await expect(stage(page)).toHaveAttribute("data-stage", "body");
  await expect(heroCopy(page).locator("h1")).toHaveText("NeuroQ");

  await scrollHero(page, PORTRAIT);
  await expect(stage(page)).toHaveAttribute("data-stage", "portrait");
  await expect(heroCopy(page).getByRole("heading")).toHaveText("A closer look");
  expect(await hotspotsShown(page)).toBe(false);

  await scrollHero(page, BRAIN);
  await expect(stage(page)).toHaveAttribute("data-stage", "brain");
  await expect(heroCopy(page).getByRole("heading")).toHaveText("Pick where to go");
  await expect.poll(() => hotspotsShown(page)).toBe(true);

  // From the settled brain stage, the first section is still this far below the viewport.
  const hold = await page.evaluate(() => (document.getElementById("problem")!.getBoundingClientRect().top - innerHeight) / innerHeight);
  expect(hold).toBeGreaterThanOrEqual(0.9);
  expect(hold).toBeLessThanOrEqual(1.1);
  // ...and the brain is still shown just before the section arrives.
  await scrollHero(page, 0.99);
  await expect(stage(page)).toHaveAttribute("data-stage", "brain");
  await expect.poll(() => hotspotsShown(page)).toBe(true);

  await scrollToY(page, 0);
  await expect(stage(page)).toHaveAttribute("data-stage", "body");
  await expect(heroCopy(page).locator("h1")).toHaveText("NeuroQ");
  await expect.poll(() => hotspotsShown(page)).toBe(false);
});

test("the portrait holds for about 0.75 viewports of scrolling, still and with its bubble fully shown", { tag: "@heavy" }, async ({ page }, testInfo) => {
  await openHome(page);
  const hold = await page.evaluate(
    ([from, to]) => ((to - from) * (document.getElementById("top")!.offsetHeight - innerHeight)) / innerHeight,
    [PORTRAIT, PORTRAIT_END],
  );
  expect(hold).toBeGreaterThanOrEqual(0.65);
  expect(hold).toBeLessThanOrEqual(0.85);
  // The bubble is fully shown and keeps its place through the hold (bar his idle sway, under 30 px). The
  // picture holds too: just before the hold, with the camera still moving, it differs from the hold's start far
  // more than anything during the hold does (on a phone the bubble is pinned above the dots, so it cannot
  // show the camera moving).
  const bubbleAt = async () => {
    await expect(stage(page)).toHaveAttribute("data-stage", "portrait");
    await expect(said(page)).toHaveText(oneOf(portraitFacts));
    await expect.poll(() => bubble(page).evaluate((el) => Number(getComputedStyle(el).opacity))).toBeGreaterThan(0.95);
    return (await bubble(page).boundingBox())!.y;
  };
  const shot = () => page.screenshot({ animations: "allow" });
  await waveDone(page);
  await scrollHero(page, PORTRAIT);
  const y = await bubbleAt();
  const start = await shot();
  let held = 0;
  for (let i = 1; i <= 4; i++) {
    await scrollHero(page, PORTRAIT + ((PORTRAIT_END - PORTRAIT) * i) / 4);
    expect(Math.abs((await bubbleAt()) - y), `step ${i}`).toBeLessThan(30);
    held = Math.max(held, await pixelDiff(page, start, await shot()));
  }
  await scrollHero(page, PORTRAIT - 30 / SCROLL_VH);
  await bubbleAt();
  const moving = await pixelDiff(page, start, await shot());
  testInfo.annotations.push({ type: "pixel diff", description: `hold at most ${held.toFixed(4)}, before it ${moving.toFixed(4)}` });
  expect(moving).toBeGreaterThan(0.1);
  expect(held).toBeLessThan(moving / 3);
});

test(`stage dots scroll to portrait and brain and mark the selected dot; ${stageDots.body} returns to the top`, { tag: "@heavy" }, async ({ page }) => {
  await openHome(page);
  await expect(dot(page, "body")).toHaveAttribute("aria-pressed", "true");

  await dot(page, "portrait").click();
  await expect(stage(page)).toHaveAttribute("data-stage", "portrait");
  await expect(dot(page, "portrait")).toHaveAttribute("aria-pressed", "true");
  await expect(dot(page, "body")).toHaveAttribute("aria-pressed", "false");

  await dot(page, "brain").click();
  await expect(stage(page)).toHaveAttribute("data-stage", "brain");
  await expect(dot(page, "brain")).toHaveAttribute("aria-pressed", "true");
  await expect.poll(() => hotspotsShown(page)).toBe(true);

  await dot(page, "body").click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await expect(stage(page)).toHaveAttribute("data-stage", "body");
  await expect(dot(page, "body")).toHaveAttribute("aria-pressed", "true");
});

test("brain hotspots are hidden in body and portrait, then all five show, are 40px tall and do not overlap", { tag: "@heavy" }, async ({ page }) => {
  await openHome(page);
  expect(await hotspotsShown(page)).toBe(false);
  await scrollHero(page, PORTRAIT);
  await expect(stage(page)).toHaveAttribute("data-stage", "portrait");
  expect(await hotspotsShown(page)).toBe(false);

  await scrollHero(page, BRAIN);
  await expect.poll(() => hotspotsShown(page)).toBe(true);
  const links = hotspotNav(page).getByRole("link");
  await expect(links).toHaveText(hotspots, { useInnerText: true, ignoreCase: false });
  const viewport = page.viewportSize()!;
  // The scene moves them a little every frame (idle animation): read all five in one go.
  const b = await links.evaluateAll((els) =>
    els.map((el) => {
      const r = el.getBoundingClientRect();
      return { x: r.x, y: r.y, width: r.width, height: r.height };
    }),
  );
  for (const [i, box] of b.entries()) {
    expect(box.height, hotspots[i]).toBeGreaterThanOrEqual(40);
    expect(box.x, hotspots[i]).toBeGreaterThanOrEqual(0);
    expect(box.y, hotspots[i]).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width, hotspots[i]).toBeLessThanOrEqual(viewport.width);
    expect(box.y + box.height, hotspots[i]).toBeLessThanOrEqual(viewport.height);
    for (const [j, other] of b.entries()) {
      if (j <= i) continue;
      const overlap = box.x < other.x + other.width && other.x < box.x + box.width && box.y < other.y + other.height && other.y < box.y + box.height;
      expect(overlap, `${hotspots[i]} overlaps ${hotspots[j]}`).toBe(false);
    }
  }
});

test("after an instant jump to the brain, no hotspot is ever shown before the scene has placed it", { tag: "@heavy" }, async ({ page }) => {
  await openHome(page);
  // Jumps to the brain and, after every painted frame for 1.5 s, records any hotspot that shows
  // (visible, its wrapper not transparent) while off screen, as an unplaced one sits at the top-left.
  const { shown, bad } = await page.evaluate(
    (f) =>
      new Promise<{ shown: number; bad: string[] }>((resolve) => {
        const nav = document.querySelector('nav[aria-label="Brain regions"]')!;
        const bad: string[] = [];
        let shown = 0;
        const end = performance.now() + 1500;
        const check = () => {
          if (Number(getComputedStyle(nav.parentElement!).opacity) > 0) {
            shown++;
            for (const a of nav.querySelectorAll("a")) {
              const r = a.getBoundingClientRect();
              const off = r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight;
              if (off && getComputedStyle(a).visibility === "visible") bad.push(`${a.textContent} at ${r.x},${r.y}`);
            }
          }
          if (performance.now() < end) requestAnimationFrame(() => setTimeout(check));
          else resolve({ shown, bad });
        };
        const hero = document.getElementById("top")!;
        window.scrollTo({ top: f * (hero.offsetHeight - innerHeight), behavior: "instant" });
        requestAnimationFrame(() => setTimeout(check));
      }),
    BRAIN,
  );
  expect(shown, "the hotspots never faded in").toBeGreaterThan(0);
  expect(bad).toEqual([]);
  await expect(hotspotNav(page).getByRole("link")).toHaveText(hotspots, { useInnerText: true });
});

test("clicking a brain hotspot scrolls to its section without a hash", { tag: "@heavy" }, async ({ page }) => {
  await openHome(page);
  for (const [label, id] of [
    ["How it performs", "performance"],
    ["Contact", "contact"],
  ]) {
    await scrollHero(page, BRAIN);
    await expect.poll(() => hotspotsShown(page)).toBe(true);
    // The hotspot follows the brain's idle sway every frame, so a pointer click at its last measured
    // centre can miss on a slow machine; the click event goes to the link itself instead.
    // (That the hotspots are on screen, unobstructed by each other, is the test above.)
    await hotspotNav(page).getByRole("link", { name: label }).dispatchEvent("click");
    await expectSectionAtTop(page, id);
    expect(await page.evaluate(() => location.hash)).toBe("");
  }
});

test("he waves once on load, then settles into idle", { tag: "@heavy" }, async ({ page }) => {
  await page.goto("/");
  const scene = page.locator("#top [data-anim]");
  // Wave starts 0.5 s after the model is ready and lasts about 2.6 s.
  await expect(scene).toHaveAttribute("data-anim", "wave");
  await expect(scene).toHaveAttribute("data-anim", "idle");
});

test("the speech bubble greets in the body stage, tells a portrait fact, then a cited brain fact that stays, and greets again at the top", { tag: "@heavy" }, async ({ page }) => {
  await openHome(page);
  await expect(said(page)).toHaveText(oneOf(greetings));
  await expect(bubble(page).getByRole("link")).toHaveCount(0);

  await scrollHero(page, PORTRAIT);
  await expect(said(page)).toHaveText(oneOf(portraitFacts));
  await expect(bubble(page).getByRole("link")).toHaveCount(0);

  await scrollHero(page, BRAIN);
  await expect.poll(() => hotspotsShown(page)).toBe(true);
  const fact = await expectCitedBrainFact(page);
  // Through the hold, and out of the brain stage and back, the same fact.
  await scrollHero(page, 0.99);
  await expect(said(page)).toHaveText(fact!);
  await scrollHero(page, PORTRAIT);
  await expect(said(page)).toHaveText(oneOf(portraitFacts));
  await scrollHero(page, BRAIN);
  await expect(said(page)).toHaveText(fact!);

  await scrollToY(page, 0);
  await expect(said(page)).toHaveText(oneOf(greetings));
});

test("the brain fact comes only with the hotspots and never without its source, scrolling in and back out", { tag: "@heavy" }, async ({ page }) => {
  await openHome(page);
  await scrollHero(page, PORTRAIT);
  await expect(said(page)).toHaveText(oneOf(portraitFacts));
  const steps = Array.from({ length: 13 }, (_, i) => PORTRAIT + ((BRAIN - PORTRAIT) * i) / 12);
  for (const f of [...steps, ...steps.reverse()]) {
    await scrollHero(page, f);
    // A brain fact on screen always has its source link (they render as one).
    const shown = await bubble(page).evaluateAll((els) =>
      els.map((el) => ({ text: el.querySelector("p")!.textContent, links: el.querySelectorAll("a").length })),
    );
    for (const b of shown) if (brainTexts.includes(b.text!)) expect(b.links, `at ${f.toFixed(3)}`).toBe(1);
    // Once settled, no brain fact without the hotspots shown.
    await expect
      .poll(async () => (await hotspotsShown(page)) || !brainTexts.includes((await bubble(page).locator("p").first().textContent({ timeout: 500 }).catch(() => "")) ?? ""))
      .toBe(true);
  }
});

test("the bubble stays on screen and clear of the title, pill nav and stage dots in the body and portrait stages", { tag: "@heavy" }, async ({ page }) => {
  await openHome(page);
  await expect(said(page)).toHaveText(oneOf(greetings));
  await expectBubbleClear(page, false);
  await scrollHero(page, PORTRAIT);
  await expect(said(page)).toHaveText(oneOf(portraitFacts));
  await expectBubbleClear(page, false);
});

for (const [label, i] of [
  ["longest", longest],
  ["shortest", shortest],
] as const) {
  test(`with the ${label} brain fact the bubble clears the hotspots, title, nav and dots (left of the brain on desktop, also at 1280 wide)`, { tag: "@heavy" }, async ({ page, isMobile }) => {
    await pickEntry(page, i, brainFacts.length);
    await openHome(page);
    const sizes = isMobile ? [page.viewportSize()!] : [page.viewportSize()!, { width: 1280, height: 800 }];
    for (const size of sizes) {
      await page.setViewportSize(size);
      await scrollHero(page, BRAIN);
      await expect.poll(() => hotspotsShown(page)).toBe(true);
      await expect(said(page)).toHaveText(brainFacts[i].text);
      await expectBubbleClear(page, true);
      if (isMobile) continue;
      // Beside the brain: right of nothing but the title column, left of every hotspot, level with them.
      const { b, spots } = await page.evaluate(() => ({
        b: document.querySelector('[data-testid="speech-bubble"]')!.getBoundingClientRect().toJSON(),
        spots: [...document.querySelectorAll('nav[aria-label="Brain regions"] a')].map((a) => a.getBoundingClientRect().toJSON()),
      }));
      expect(b.right).toBeLessThan(Math.min(...spots.map((s) => s.left)));
      expect(b.top).toBeLessThan(Math.max(...spots.map((s) => s.bottom)));
      expect(b.bottom).toBeGreaterThan(Math.min(...spots.map((s) => s.top)));
    }
  });
}

test("on a phone a long greeting and a long portrait fact keep the bubble on screen and clear of the title, nav and dots", { tag: "@heavy" }, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openHome(page);
  await sayLong(page);
  await expectBubbleClear(page, false);
  await scrollHero(page, PORTRAIT);
  await expect(said(page)).toHaveText(oneOf(portraitFacts));
  await sayLong(page);
  await expectBubbleClear(page, false);
});

test("on a phone he stands at full size, fully on screen once idle, and the greeting bubble sits beside his head", { tag: "@heavy" }, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openHome(page);
  await waveDone(page);
  // What the scene draws between the title and the dots (him, standing), and his height as a share of that room.
  const figure = async () => {
    const { title, dots } = await page.evaluate(() => ({
      title: Math.max(...[...document.querySelectorAll("[data-hero-copy]:not([inert]) > *")].map((e) => e.getBoundingClientRect().bottom)),
      dots: document.querySelector('[aria-label="Scene stage"]')!.getBoundingClientRect().top,
    }));
    const scene = await sceneShot(page);
    const him = (await pixels(page, scene, { x0: 0, y0: title + 1, x1: page.viewportSize()!.width, y1: dots - 1 }))!;
    return { scene, him, share: (him.y1 - him.y0) / (dots - title) };
  };

  // Beside his head: the bubble's left edge right of his head, and level with it. His head is the top of
  // what is drawn below the title (he stands with his hands down now).
  await expect(said(page)).toHaveText(oneOf(greetings));
  await expect.poll(() => bubble(page).evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
  const b = (await bubble(page).boundingBox())!;
  const { scene, him, share } = await figure();
  const head = (await pixels(page, scene, { x0: 0, y0: him.y0, x1: 390, y1: him.y0 + 30 }))!;
  expect(b.x).toBeGreaterThan(head.x1);
  expect(b.y).toBeLessThan(head.y1);
  expect(b.y + b.height).toBeGreaterThan(head.y0);
  // Once idle all of him is on screen (only the wave reaches past the left edge): his figure down to his
  // shins (below that his shadow on the floor spreads wider).
  const body = (await pixels(page, scene, { x0: 0, y0: him.y0, x1: 390, y1: him.y0 + 0.9 * (him.y1 - him.y0) }))!;
  expect(body.x0).toBeGreaterThan(0);
  expect(body.x1).toBeLessThan(389);
  // Full size: he fills the room as much as at a tablet size, where he stands unshifted in the middle.
  await page.setViewportSize({ width: 768, height: 1024 });
  await expect.poll(async () => Math.abs((await figure()).share - share), { message: `phone share ${share.toFixed(3)}` }).toBeLessThan(0.03);
});

test("on a phone the portrait bubble sits just above the stage dots, below his chin, his collar left in view", { tag: "@heavy" }, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openHome(page);
  await waveDone(page);
  await scrollHero(page, PORTRAIT);
  await expect(said(page)).toHaveText(oneOf(portraitFacts));
  await expect.poll(() => bubble(page).evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
  const { b, dots, tail } = await page.evaluate(() => {
    const el = document.querySelector('[data-testid="speech-bubble"]')!;
    return {
      b: el.getBoundingClientRect().toJSON() as DOMRect,
      dots: document.querySelector('[aria-label="Scene stage"]')!.getBoundingClientRect().top,
      tail: parseFloat(getComputedStyle(el.parentElement!).getPropertyValue("--tail")),
    };
  });
  expect(await bubble(page).locator("..").getAttribute("data-side")).toBe("below");
  expect(dots - b.bottom).toBeGreaterThanOrEqual(0);
  expect(dots - b.bottom).toBeLessThanOrEqual(32);
  // Pixel proxy for his chin line: the lowest skin-coloured row (chin, neck) around the tail, under his head.
  // The bubble's top is well below it, leaving his collar in view.
  const x = b.x + tail;
  const skin = (await pixels(page, await sceneShot(page), { x0: x - 40, y0: b.y - 250, x1: x + 40, y1: b.y }, "skin"))!;
  expect(b.y - skin.y1).toBeGreaterThanOrEqual(24);
});

test("on wide screens the About me title ends close left of his head and Explore starts on the page's content edge, the brain just right of it", { tag: "@heavy" }, async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openHome(page);
  await waveDone(page);
  for (const [width, height] of [
    [1280, 800],
    [1440, 900],
    [1920, 1080],
  ]) {
    const at = `at ${width}x${height}`;
    await page.setViewportSize({ width, height });
    await scrollToY(page, 0);
    await expect(stage(page)).toHaveAttribute("data-stage", "body");
    // Welcome: where its own layout puts it (right edge 0.37 body-frame heights plus 0.5rem left of the middle).
    const welcome = (await heroCopy(page).boundingBox())!;
    expect(Math.abs(welcome.x + welcome.width - (width / 2 - (height - 168) * 0.37 - 8)), at).toBeLessThanOrEqual(1);
    expect(Math.abs(welcome.y - (80 + (height - 168) * 0.058)), at).toBeLessThanOrEqual(1);

    // About me: between its text and his head (the canvas pixels at the rows the text takes), 24 to 96 px.
    await scrollHero(page, PORTRAIT);
    await expect(heroCopy(page).getByRole("heading")).toHaveText("A closer look");
    await expect.poll(() => heroCopy(page).evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
    let text = await titleText(page);
    const head = (await pixels(page, await sceneShot(page), { x0: text.x1 + 1, y0: text.y0, x1: width, y1: text.y1 }))!;
    expect(head.x0 - text.x1, at).toBeGreaterThanOrEqual(24);
    expect(head.x0 - text.x1, at).toBeLessThanOrEqual(96);

    // Explore: its heading on the first section heading's left edge; the brain and its hotspots 24 to 140 px
    // right of its text, and the brain within the page's content width.
    await scrollHero(page, BRAIN);
    await expect.poll(() => hotspotsShown(page)).toBe(true);
    await expect(heroCopy(page).getByRole("heading")).toHaveText("Pick where to go");
    await expect.poll(() => heroCopy(page).evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
    const [h, section] = await Promise.all([heroCopy(page).getByRole("heading").boundingBox(), page.locator("#problem h2").boundingBox()]);
    expect(Math.abs(h!.x - section!.x), at).toBeLessThanOrEqual(2);
    text = await titleText(page);
    const spots = await hotspotNav(page).getByRole("link").evaluateAll((els) => els.map((a) => a.getBoundingClientRect().left));
    const brain = (await pixels(page, await sceneShot(page), { x0: text.x1 + 1, y0: 90, x1: width, y1: height - 90 }))!;
    const gap = Math.min(brain.x0, ...spots) - text.x1;
    expect(gap, at).toBeGreaterThanOrEqual(24);
    expect(gap, at).toBeLessThanOrEqual(140);
    expect(brain.x1, at).toBeLessThanOrEqual(width - section!.x + 4);
  }
});

test("the scene writes whole-pixel positions, and only when they change: the idle bubble is not restyled every frame", { tag: "@heavy" }, async ({ page }) => {
  await openHome(page);
  await waveDone(page);
  await expect(said(page)).toHaveText(oneOf(greetings));
  // Style (and other attribute) writes on the bubble's wrapper over one second while he idles.
  const writes = await bubble(page)
    .locator("..")
    .evaluate(
      (el) =>
        new Promise<number>((resolve) => {
          let n = 0;
          const mo = new MutationObserver((records) => (n += records.length));
          mo.observe(el, { attributes: true });
          setTimeout(() => {
            mo.disconnect();
            resolve(n);
          }, 1000);
        }),
    );
  expect(writes).toBeLessThan(20);
  const whole = (s: string) => [...s.matchAll(/-?[\d.]+px/g)].every((m) => Number.isInteger(parseFloat(m[0])));
  const wrapper = await bubble(page).locator("..").evaluate((el) => [el.style.transform, el.style.getPropertyValue("--tail")]);
  expect(wrapper[0]).toMatch(/^translate\(/);
  expect(wrapper.every(whole), wrapper.join(" ")).toBe(true);

  await scrollHero(page, BRAIN);
  await expect.poll(() => hotspotsShown(page)).toBe(true);
  const spots = await hotspotNav(page).getByRole("link").evaluateAll((els) => els.map((a) => (a as HTMLElement).style.transform));
  for (const s of spots) {
    expect(s).toMatch(/^translate\(/);
    expect(whole(s), s).toBe(true);
  }
});

// Regression: at tablet widths the brain bubble was held to 384 px, found no room above the brain and
// covered hotspots.
test("at tablet sizes a long message keeps the bubble clear of the title, nav, dots and hotspots in every stage", { tag: "@heavy" }, async ({ page }) => {
  // The brain fact whose source line wraps the most (the tallest bubble), so the worst case is checked every run.
  await pickEntry(page, 2, brainFacts.length);
  await openHome(page);
  for (const size of [
    { width: 768, height: 1024 },
    { width: 820, height: 1180 },
    { width: 1024, height: 768 },
  ]) {
    await page.setViewportSize(size);
    await scrollToY(page, 0);
    await expect(said(page)).toHaveText(oneOf(greetings));
    await sayLong(page);
    await expectBubbleClear(page, false);
    await scrollHero(page, PORTRAIT);
    await expect(said(page)).toHaveText(oneOf(portraitFacts));
    await sayLong(page);
    await expectBubbleClear(page, false);
    await scrollHero(page, BRAIN);
    await expect.poll(() => hotspotsShown(page)).toBe(true);
    await expect(said(page)).toHaveText(oneOf(brainTexts));
    await sayLong(page);
    await expectBubbleClear(page, true);
  }
});

test("the bubble never takes the pointer: the hotspots and its source link are hit where they are, and clicking him still works", { tag: "@heavy" }, async ({ page, isMobile }) => {
  await pickEntry(page, longest, brainFacts.length);
  await openHome(page);
  await expect(said(page)).toHaveText(oneOf(greetings));
  // What is under the middle of the bubble is not the bubble (pointer-events: none).
  expect(
    await bubble(page).evaluate((el) => {
      const r = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
    }),
  ).toBe(false);
  if (!isMobile) {
    // Clicking his body (the middle of the screen at this stage) goes on to the portrait.
    const { width, height } = page.viewportSize()!;
    await page.mouse.click(width / 2, height / 2);
    await expect(stage(page)).toHaveAttribute("data-stage", "portrait");
  }

  await scrollHero(page, BRAIN);
  await expect.poll(() => hotspotsShown(page)).toBe(true);
  await expectCitedBrainFact(page);
  // Every hotspot and the source link are the topmost element at their own centre.
  const hits = await page.evaluate(() =>
    [...document.querySelectorAll('nav[aria-label="Brain regions"] a, [data-testid="speech-bubble"] a')].map((a) => {
      const r = a.getClientRects()[0]; // (the source link can wrap: its first line)
      return [a.textContent, document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest("a") === a];
    }),
  );
  for (const [name, hit] of hits) expect(hit, String(name)).toBe(true);
  if (!isMobile) {
    // Hovering a hotspot still highlights it.
    const link = hotspotNav(page).getByRole("link", { name: "Try a scan" });
    const box = (await link.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await expect(link).toHaveAttribute("data-hot", "true");
  }
});

// Clicks the settled bubble (it sways with him every frame, so not waiting for it to be still).
async function clickBubble(page: Page) {
  await expect.poll(() => bubble(page).evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
  await bubble(page).click({ force: true });
}
// True if the bubble on screen now is still there, fully shown with the same text, 0.6 s later (a swap
// would have faded it out and replaced it by then).
const bubbleKept = (page: Page, text: string) =>
  bubble(page).evaluate(
    (el, text) =>
      new Promise<boolean>((resolve) => {
        const t0 = performance.now();
        const tick = () =>
          performance.now() - t0 < 600
            ? requestAnimationFrame(tick)
            : resolve(el.isConnected && getComputedStyle(el).opacity === "1" && el.querySelector("p")!.textContent === text);
        tick();
      }),
    text,
  );

test("clicking the portrait bubble shows every portrait fact once before any repeats, then another one (Enter on it too)", { tag: "@heavy" }, async ({ page }) => {
  await openHome(page);
  await scrollHero(page, PORTRAIT);
  await expect(said(page)).toHaveText(oneOf(portraitFacts));
  if (portraitFacts.length < 2) {
    await expect(bubble(page).getByRole("button")).toHaveCount(0);
    return;
  }
  const seen = [(await said(page).textContent())!];
  for (let n = 1; n <= portraitFacts.length; n++) {
    if (n === 1) await bubble(page).getByRole("button").press("Enter");
    else await clickBubble(page);
    await expect(said(page)).not.toHaveText(seen.at(-1)!);
    await expect(said(page)).toHaveText(oneOf(portraitFacts));
    seen.push((await said(page).textContent())!);
  }
  expect(new Set(seen.slice(0, portraitFacts.length)).size).toBe(portraitFacts.length);
  expect(seen.at(-1)).not.toBe(seen.at(-2));
});

test("cycling the bubble from the keyboard keeps focus on it and announces only the asked-for message, not scroll changes", { tag: "@heavy" }, async ({ page }) => {
  await openHome(page);
  // The wrapper is no live region; one status element, empty until the visitor cycles.
  await expect(bubble(page).locator("..")).not.toHaveAttribute("aria-live");
  const status = bubble(page).locator("..").getByRole("status");
  await expect(status).toHaveText("");
  await scrollHero(page, PORTRAIT);
  await expect(said(page)).toHaveText(oneOf(portraitFacts));
  await expect(status).toHaveText("");
  if (portraitFacts.length < 2) return;
  const button = bubble(page).getByRole("button");
  await expect(button).toHaveAccessibleDescription("Activate to show another message");
  const before = (await said(page).textContent())!;
  await button.focus();
  await page.keyboard.press("Enter");
  await expect(said(page)).not.toHaveText(before);
  await expect(said(page)).toHaveText(oneOf(portraitFacts));
  await expect(bubble(page).getByRole("button")).toBeFocused();
  await expect(status).toHaveText((await said(page).textContent())!);
  // A second Enter works from the kept focus.
  const second = (await said(page).textContent())!;
  await page.keyboard.press("Enter");
  await expect(said(page)).not.toHaveText(second);
  await expect(bubble(page).getByRole("button")).toBeFocused();
  // Scrolling to another stage changes the bubble without announcing it.
  await scrollHero(page, BRAIN);
  await expect.poll(() => hotspotsShown(page)).toBe(true);
  await expectCitedBrainFact(page);
  await expect(status).toHaveText("");
});

test("clicking the brain bubble shows another fact with its own source; clicking the source does not", { tag: "@heavy" }, async ({ page, context }) => {
  // The source opens in a new tab: keep it off the network.
  await context.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  await openHome(page);
  await scrollHero(page, BRAIN);
  await expect.poll(() => hotspotsShown(page)).toBe(true);
  let fact = await expectCitedBrainFact(page);
  for (let n = 0; n < 3; n++) {
    await clickBubble(page);
    await expect(said(page)).not.toHaveText(fact!);
    fact = await expectCitedBrainFact(page);
  }
  await expect.poll(() => bubble(page).evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
  const popup = context.waitForEvent("page");
  const kept = bubbleKept(page, fact!);
  await bubble(page).getByRole("link").click({ force: true });
  await (await popup).close();
  expect(await kept).toBe(true);
});

test("the body bubble cycles only with more than one greeting", { tag: "@heavy" }, async ({ page }) => {
  await openHome(page);
  await expect(said(page)).toHaveText(oneOf(greetings));
  const text = (await said(page).textContent())!;
  if (greetings.length > 1) {
    await clickBubble(page);
    await expect(said(page)).not.toHaveText(text);
    return;
  }
  await expect(bubble(page).getByRole("button")).toHaveCount(0);
  await expect.poll(() => bubble(page).evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
  // (A pointer click would pass through to him and move on to the portrait, the test above.)
  const kept = bubbleKept(page, text);
  await bubble(page).dispatchEvent("click");
  expect(await kept).toBe(true);
});

// The "tap / click for another" hint, in either wording (only one shows, by the kind of pointer).
const hint = (page: Page) => bubble(page).getByText(/^(Tap|Click) for another$/);

test("a list with more than one message hints that the bubble shows another, until any bubble has been cycled once", { tag: "@heavy" }, async ({ page, isMobile }) => {
  const [word, other] = isMobile ? ["Tap", "Click"] : ["Click", "Tap"];
  const expectHint = async (shown: boolean) => {
    if (!shown) return expect(hint(page)).toHaveCount(0);
    await expect(bubble(page).getByText(`${word} for another`, { exact: true })).toBeVisible();
    await expect(bubble(page).getByText(`${other} for another`, { exact: true })).toBeHidden();
  };
  await openHome(page);
  await expect(said(page)).toHaveText(oneOf(greetings));
  await expectHint(greetings.length > 1);

  await scrollHero(page, PORTRAIT);
  await expect(said(page)).toHaveText(oneOf(portraitFacts));
  await expectHint(portraitFacts.length > 1);
  if (portraitFacts.length > 1) await expect(bubble(page).getByRole("button")).toHaveAccessibleName((await said(page).textContent())!);

  await scrollHero(page, BRAIN);
  await expect.poll(() => hotspotsShown(page)).toBe(true);
  const fact = await expectCitedBrainFact(page);
  if (brainFacts.length < 2) return expectHint(false);
  if (isMobile) {
    // Below desktop width the Explore bubble leaves the hint out (it would reach the dots and hotspots).
    await expect(bubble(page).getByText(`${word} for another`, { exact: true })).toBeHidden();
  } else {
    await expectHint(true);
    // Under the source line.
    const [source, line] = await Promise.all([bubble(page).getByRole("link").boundingBox(), bubble(page).getByText(`${word} for another`).boundingBox()]);
    expect(line!.y).toBeGreaterThanOrEqual(source!.y + source!.height);
  }

  // One click teaches it: gone in this bubble and in the other stage's.
  await clickBubble(page);
  await expect(said(page)).not.toHaveText(fact!);
  await expectHint(false);
  await scrollHero(page, PORTRAIT);
  await expect(said(page)).toHaveText(oneOf(portraitFacts));
  await expectHint(false);
});

test("below desktop width the Explore bubble leaves out the hint, while Welcome keeps it", { tag: "@heavy" }, async ({ page, isMobile }) => {
  const line = () => bubble(page).getByText(`${isMobile ? "Tap" : "Click"} for another`, { exact: true });
  await page.setViewportSize({ width: 1024, height: 768 });
  await openHome(page);
  await expect(said(page)).toHaveText(oneOf(greetings));
  if (greetings.length > 1) await expect(line()).toBeVisible();
  await scrollHero(page, BRAIN);
  await expect.poll(() => hotspotsShown(page)).toBe(true);
  await expectCitedBrainFact(page);
  if (brainFacts.length > 1) await expect(line()).toHaveCount(1);
  await expect(line()).toBeHidden();
});

test.describe("reduced motion", { tag: "@heavy" }, () => {
  test.use({ reducedMotion: "reduce" });

  test("the stage dots switch the bubble between the greeting, a portrait fact and a cited brain fact", async ({ page }) => {
    await openHome(page);
    await expect(said(page)).toHaveText(oneOf(greetings));
    await dot(page, "portrait").click();
    await expect(said(page)).toHaveText(oneOf(portraitFacts));
    await dot(page, "brain").click();
    await expect.poll(() => hotspotsShown(page)).toBe(true);
    await expectCitedBrainFact(page);
    await dot(page, "body").click();
    await expect(said(page)).toHaveText(oneOf(greetings));
  });

  test(`one-screen hero without errors; the ${stageDots.brain} dot switches stage without scrolling and shows hotspots`, async ({ page }) => {
    const errors = trackErrors(page);
    await openHome(page);
    const { hero, vh } = await page.evaluate(() => ({ hero: document.getElementById("top")!.offsetHeight, vh: innerHeight }));
    expect(Math.abs(hero - vh)).toBeLessThanOrEqual(1);
    await dot(page, "brain").click();
    await expect(stage(page)).toHaveAttribute("data-stage", "brain");
    await expect.poll(() => hotspotsShown(page)).toBe(true);
    await expect(hotspotNav(page).getByRole("link")).toHaveCount(5);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    expect(errors).toEqual([]);
  });

  // Reduced motion freezes the idle animation, so only the look changes the picture.
  test("eyes and head follow the pointer (mouse, or a tap on touch screens) at the portrait stage", async ({ page, isMobile }, testInfo) => {
    await openHome(page);
    await dot(page, "portrait").click();
    await expect(stage(page)).toHaveAttribute("data-stage", "portrait");
    const { width, height } = page.viewportSize()!;
    // The middle of the stage, where his head is at this stage on both projects.
    const clip = { x: width * 0.2, y: height * 0.15, width: width * 0.6, height: height * 0.6 };
    const shot = () => page.screenshot({ clip, animations: "allow" });
    // A tap aims his look for 2 s, the mouse for as long as it stays, so each read points again first
    // (taps at least 0.5 s apart, or the phone takes two of them as a double-tap zoom).
    let lastTap = 0;
    const lookAt = async (x: number) => {
      if (!isMobile) await page.mouse.move(x, height / 2);
      else if (Date.now() - lastTap > 500) {
        await page.touchscreen.tap(x, height / 2);
        lastTap = Date.now();
      }
      return shot();
    };
    // First a still reference: the dot click left the (mouse) pointer on the dot, and the look
    // settles there (it is damped).
    let ref = await shot();
    await expect
      .poll(async () => {
        const next = await shot();
        const change = await pixelDiff(page, ref, next);
        ref = next;
        return change;
      })
      .toBeLessThan(0.001);
    // Pointing far left turns his eyes and head away from that...
    let left = ref;
    await expect.poll(async () => pixelDiff(page, ref, (left = await lookAt(5)))).toBeGreaterThan(0.005);
    // ...and pointing far right turns them again.
    let turned = 0;
    lastTap = 0;
    await expect
      .poll(async () => (turned = await pixelDiff(page, left, await lookAt(width - 5))))
      .toBeGreaterThan(0.005);
    testInfo.annotations.push({ type: "pixel diff", description: `left vs right ${turned.toFixed(4)}` });
  });
});

test.describe("without WebGL", { tag: "@heavy" }, () => {
  const noWebGL = (page: Page) =>
    page.addInitScript(() => {
      // Like a browser without WebGL: asking for a WebGL context returns null.
      const getContext = HTMLCanvasElement.prototype.getContext as (this: HTMLCanvasElement, ...args: unknown[]) => unknown;
      Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
        value(this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
          return /webgl/i.test(type) ? null : getContext.call(this, type, ...rest);
        },
      });
    });
  test.beforeEach(({ page }) => noWebGL(page));

  test("the stills show the greeting, a portrait fact and a cited brain fact per stage", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("[data-scene]")).toHaveAttribute("data-scene", "stills");
    await expect(said(page)).toHaveText(oneOf(greetings));
    await dot(page, "portrait").click();
    await expect(said(page)).toHaveText(oneOf(portraitFacts));
    await dot(page, "brain").click();
    await expect.poll(() => hotspotsShown(page)).toBe(true);
    await expectCitedBrainFact(page);
  });

  // (On the stills, as the pick is the same and they load fast.)
  test("the brain fact is picked by Math.random: two values show two facts, the same value the same fact", async ({ context }) => {
    const factFor = async (i: number) => {
      const page = await context.newPage();
      await noWebGL(page);
      await pickEntry(page, i, brainFacts.length);
      await page.goto("/");
      await expect(page.locator("[data-scene]")).toHaveAttribute("data-scene", "stills");
      await dot(page, "brain").click();
      await expect(said(page)).toHaveText(oneOf(brainTexts));
      const text = await said(page).textContent();
      await page.close();
      return text;
    };
    const last = brainFacts.length - 1;
    const first = await factFor(0);
    const other = await factFor(last);
    expect(first).toBe(brainFacts[0].text);
    expect(other).toBe(brainFacts[last].text);
    if (last > 0) expect(other).not.toBe(first);
    expect(await factFor(0)).toBe(first);
  });

  test("still images replace the 3D scene and the stage dots still work", async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto("/");
    await expect(page.locator("[data-scene]")).toHaveAttribute("data-scene", "stills");
    await expect(page.locator("#top canvas")).toHaveCount(0);
    const body = page.locator('#top img[src*="stage-body"]');
    await expect(body).toBeVisible();
    await expect.poll(() => body.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);

    await dot(page, "brain").click();
    await expect(stage(page)).toHaveAttribute("data-stage", "brain");
    await expect.poll(() => hotspotsShown(page)).toBe(true);
    await dot(page, "body").click();
    await expect(stage(page)).toHaveAttribute("data-stage", "body");
    expect(errors).toEqual([]);
  });
});

test("three.js and the character model are not loaded on other pages", { tag: "@heavy" }, async ({ page }) => {
  // Script bodies that contain three.js's renderer, and requests for the GLB.
  const watch = () => {
    const three: string[] = [];
    const glb: string[] = [];
    page.on("request", (r) => {
      if (r.url().includes("/hero/")) glb.push(r.url());
    });
    page.on("response", async (r) => {
      if (r.request().resourceType() === "script" && (await r.text().catch(() => "")).includes("WebGLRenderer")) three.push(r.url());
    });
    return { three, glb };
  };
  const seen = watch();
  // Sanity check for the detector: the home page does load them.
  await openHome(page);
  await expect.poll(() => seen.three.length).toBeGreaterThan(0);
  expect(seen.glb.length).toBeGreaterThan(0);

  seen.three.length = 0;
  seen.glb.length = 0;
  await page.goto("/models");
  await page.waitForLoadState("networkidle");
  expect(seen.three).toEqual([]);
  expect(seen.glb).toEqual([]);
});
