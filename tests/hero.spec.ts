import { expect as baseExpect, test, type Page } from "@playwright/test";
import { expectSectionAtTop, openHome, pixelDiff, scrollHero, scrollToY, trackErrors } from "./helpers";

// The hero scrolls 3 viewports: the scene plays over the first two (body at 0, portrait at 1/3,
// brain at 2/3 of the hero's scroll), then the brain holds for one viewport.
const PORTRAIT = 1 / 3;
const BRAIN = 2 / 3;

// WebGL renders on the CPU in the test browsers (SwiftShader) and the scene animates every frame,
// so when two of these run at once (worse at the phone's 2x pixels) they get extra time.
test.describe.configure({ timeout: 180_000 });
const expect = baseExpect.configure({ timeout: 45_000 });

const stage = (page: Page) => page.locator("[data-stage]");
const dot = (page: Page, name: string) => page.getByRole("group", { name: "Scene stage" }).getByRole("button", { name, exact: true });
const hotspotNav = (page: Page) => page.getByRole("navigation", { name: "Brain regions" });
// The wrapper that fades the hotspots in and makes them inert outside the brain stage.
const hotspotsShown = (page: Page) =>
  hotspotNav(page)
    .locator("..")
    // (a scroll can land a fraction of a pixel short of the end of the scene, so not exactly 1).
    .evaluate((el) => !(el as HTMLElement).inert && Number(getComputedStyle(el).opacity) > 0.95);
const heroCopy = (page: Page) => page.locator("[data-hero-copy]:not([inert])");

const hotspots = ["The problem", "Try a scan", "How it performs", "About us", "Contact"];

test("3D canvas appears, the model loads and the placeholder goes away", async ({ page }) => {
  const errors = trackErrors(page);
  const glb = page.waitForResponse((r) => r.url().endsWith("/hero/character.glb"));
  await page.goto("/");
  expect((await glb).ok()).toBe(true);
  await expect(page.locator("#top canvas")).toBeVisible();
  await expect(page.locator("[data-scene]")).toHaveAttribute("data-scene", "ready");
  await expect(page.locator("#top .animate-pulse")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("scrolling moves body -> portrait -> brain, the brain holds one viewport, and back to top restores body", async ({ page }) => {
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

test("stage dots scroll to portrait and brain and mark the selected dot; Body returns to the top", async ({ page }) => {
  await openHome(page);
  await expect(dot(page, "Body")).toHaveAttribute("aria-pressed", "true");

  await dot(page, "Portrait").click();
  await expect(stage(page)).toHaveAttribute("data-stage", "portrait");
  await expect(dot(page, "Portrait")).toHaveAttribute("aria-pressed", "true");
  await expect(dot(page, "Body")).toHaveAttribute("aria-pressed", "false");

  await dot(page, "Brain").click();
  await expect(stage(page)).toHaveAttribute("data-stage", "brain");
  await expect(dot(page, "Brain")).toHaveAttribute("aria-pressed", "true");
  await expect.poll(() => hotspotsShown(page)).toBe(true);

  await dot(page, "Body").click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await expect(stage(page)).toHaveAttribute("data-stage", "body");
  await expect(dot(page, "Body")).toHaveAttribute("aria-pressed", "true");
});

test("brain hotspots are hidden in body and portrait, then all five show, are 40px tall and do not overlap", async ({ page }) => {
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

test("clicking a brain hotspot scrolls to its section without a hash", async ({ page }) => {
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

test("he waves once on load, then settles into idle", async ({ page }) => {
  await page.goto("/");
  const scene = page.locator("#top [data-anim]");
  // Wave starts 0.5 s after the model is ready and lasts about 2.6 s.
  await expect(scene).toHaveAttribute("data-anim", "wave");
  await expect(scene).toHaveAttribute("data-anim", "idle");
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("one-screen hero without errors; the Brain dot switches stage without scrolling and shows hotspots", async ({ page }) => {
    const errors = trackErrors(page);
    await openHome(page);
    const { hero, vh } = await page.evaluate(() => ({ hero: document.getElementById("top")!.offsetHeight, vh: innerHeight }));
    expect(Math.abs(hero - vh)).toBeLessThanOrEqual(1);
    await dot(page, "Brain").click();
    await expect(stage(page)).toHaveAttribute("data-stage", "brain");
    await expect.poll(() => hotspotsShown(page)).toBe(true);
    await expect(hotspotNav(page).getByRole("link")).toHaveCount(5);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    expect(errors).toEqual([]);
  });

  // Reduced motion freezes the idle animation, so only the look changes the picture.
  test("eyes and head follow the pointer (mouse, or a tap on touch screens) at the portrait stage", async ({ page, isMobile }, testInfo) => {
    await openHome(page);
    await dot(page, "Portrait").click();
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

test.describe("without WebGL", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      // Like a browser without WebGL: asking for a WebGL context returns null.
      const getContext = HTMLCanvasElement.prototype.getContext as (this: HTMLCanvasElement, ...args: unknown[]) => unknown;
      Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
        value(this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
          return /webgl/i.test(type) ? null : getContext.call(this, type, ...rest);
        },
      });
    });
  });

  test("still images replace the 3D scene and the stage dots still work", async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto("/");
    await expect(page.locator("[data-scene]")).toHaveAttribute("data-scene", "stills");
    await expect(page.locator("#top canvas")).toHaveCount(0);
    const body = page.locator('#top img[src*="stage-body"]');
    await expect(body).toBeVisible();
    await expect.poll(() => body.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);

    await dot(page, "Brain").click();
    await expect(stage(page)).toHaveAttribute("data-stage", "brain");
    await expect.poll(() => hotspotsShown(page)).toBe(true);
    await dot(page, "Body").click();
    await expect(stage(page)).toHaveAttribute("data-stage", "body");
    expect(errors).toEqual([]);
  });
});

test("three.js and the character model are not loaded on other pages", async ({ page }) => {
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
  await page.goto("/about");
  await page.waitForLoadState("networkidle");
  expect(seen.three).toEqual([]);
  expect(seen.glb).toEqual([]);
});
