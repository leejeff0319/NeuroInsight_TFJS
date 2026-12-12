import { expect, type Page } from "@playwright/test";

// Collects console errors and uncaught page errors; assert the array is empty at the end of a test.
export function trackErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(String(e)));
  return errors;
}

// Opens "/" and waits until the page has hydrated and the 3D hero is ready (the page scrolls
// itself to the top on mount, so scrolling before that would be undone).
export async function openHome(page: Page) {
  await page.goto("/");
  // Generous: WebGL runs on the CPU in the test browsers, and the workers share it.
  await expect(page.locator("[data-scene]")).toHaveAttribute("data-scene", "ready", { timeout: 90_000 });
}

export async function expectNoHorizontalOverflow(page: Page) {
  const { scroll, client } = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    client: document.documentElement.clientWidth,
  }));
  expect(scroll, "page is wider than the viewport").toBeLessThanOrEqual(client);
}

// Instant scroll to an absolute y.
export async function scrollToY(page: Page, y: number) {
  await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
}

// Scroll to a fraction of the hero's scroll range (0 top, 1 the end of the hero).
export async function scrollHero(page: Page, fraction: number) {
  await page.evaluate((f) => {
    const hero = document.getElementById("top")!;
    window.scrollTo({ top: f * (hero.offsetHeight - window.innerHeight), behavior: "instant" });
  }, fraction);
}

// Polls until the section's top sits in the top area of the viewport (or the page can scroll no further).
export async function expectSectionAtTop(page: Page, id: string) {
  await expect
    .poll(() =>
      page.evaluate((id) => {
        const top = document.getElementById(id)!.getBoundingClientRect().top;
        const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
        return (top >= 0 && top <= 40) || (atBottom && top >= 0 && top < window.innerHeight / 2);
      }, id),
    )
    .toBe(true);
}

// Share of pixels (0..1) that differ noticeably between two PNG screenshots of the same size.
export async function pixelDiff(page: Page, a: Buffer, b: Buffer) {
  return page.evaluate(
    async ([a, b]) => {
      const read = async (b64: string) => {
        const bmp = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob());
        const c = new OffscreenCanvas(bmp.width, bmp.height);
        const g = c.getContext("2d")!;
        g.drawImage(bmp, 0, 0);
        return g.getImageData(0, 0, bmp.width, bmp.height).data;
      };
      const [x, y] = await Promise.all([read(a), read(b)]);
      let n = 0;
      for (let i = 0; i < x.length; i += 4) {
        if (Math.abs(x[i] - y[i]) + Math.abs(x[i + 1] - y[i + 1]) + Math.abs(x[i + 2] - y[i + 2]) > 48) n++;
      }
      return n / (x.length / 4);
    },
    [a.toString("base64"), b.toString("base64")],
  );
}
