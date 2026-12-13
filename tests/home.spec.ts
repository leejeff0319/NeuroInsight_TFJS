import { expect, test } from "@playwright/test";
import { dedication, name, problemSources, stats, team } from "../components/home/content";
import { expectNoHorizontalOverflow, expectSectionAtTop, openHome, scrollToY, trackErrors } from "./helpers";

// Section ids, their eyebrow titles and pill-nav labels, in page order.
const sections = [
  { id: "problem", title: "The problem", nav: "The problem" },
  { id: "models", title: "The models", nav: "Models" },
  { id: "try", title: "Try a scan", nav: "Try a scan" },
  { id: "performance", title: "How it performs", nav: "Performance" },
  { id: "about", title: "About us", nav: "About us" },
  { id: "contact", title: "Contact", nav: "Contact" },
];

const pillNav = (page: import("@playwright/test").Page) => page.getByRole("navigation", { name: "Sections" });

test("home page loads with one h1, one main, the footer disclaimer, no errors and no horizontal overflow", async ({ page }) => {
  const errors = trackErrors(page);
  await openHome(page);
  await expect(page.locator("h1")).toHaveCount(1);
  await expect(page.locator("main")).toHaveCount(1);
  await expect(page.locator("footer")).toContainText("For reference only, not a diagnosis.");
  await expectNoHorizontalOverflow(page);
  expect(errors).toEqual([]);
});

test("home page has title, description, og:image and favicon metadata", async ({ page }) => {
  await openHome(page);
  await expect(page).toHaveTitle("NeuroQ");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /fewer brain tumors go undetected/);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /\/opengraph-image/);
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute("href", /\/icon\.png/);
});

test("home page has link preview tags, and its share image and icons are served as PNG", async ({ page, request }) => {
  await openHome(page);
  const meta = (sel: string) => page.locator(`meta[${sel}]`).first().getAttribute("content");
  expect(await meta('property="og:title"')).toBe("NeuroQ");
  expect(await meta('property="og:description"')).toBe(await meta('name="description"'));
  expect(await meta('property="og:image:width"')).toBe("1200");
  expect(await meta('property="og:image:height"')).toBe("630");
  expect(await meta('name="twitter:card"')).toBe("summary_large_image");
  // Absolute on the site's public host (NEXT_PUBLIC_SITE_URL, default the production address), so fetch its path here.
  const ogImage = new URL((await meta('property="og:image"'))!);
  expect(ogImage.protocol).toBe("https:");
  expect(ogImage.pathname).toMatch(/^\/opengraph-image(-\w+)?$/);
  const icon = await page.locator('link[rel="icon"]').first().getAttribute("href");
  const apple = await page.locator('link[rel="apple-touch-icon"]').first().getAttribute("href");
  for (const path of [ogImage.pathname, icon!, apple!]) {
    const res = await request.get(path);
    expect(res.status(), path).toBe(200);
    expect(res.headers()["content-type"], path).toBe("image/png");
  }
});

test("the favicon is a small 96x96 PNG and the apple touch icon stays 180x180", async ({ page, request }) => {
  await openHome(page);
  for (const [rel, size] of [["icon", 96], ["apple-touch-icon", 180]] as const) {
    const href = await page.locator(`link[rel="${rel}"]`).first().getAttribute("href");
    const png = await (await request.get(href!)).body();
    // A PNG's IHDR chunk holds the width and height at bytes 16 and 20.
    expect([png.readUInt32BE(16), png.readUInt32BE(20)], rel).toEqual([size, size]);
  }
});

test("sections appear in order: problem, models, try, performance, about, contact", async ({ page }) => {
  await openHome(page);
  const ids = await page.locator("main > section[id]").evaluateAll((els) => els.map((e) => e.id));
  expect(ids).toEqual(["top", ...sections.map((s) => s.id)]);
  for (const s of sections) {
    await expect(page.locator(`#${s.id} p`).first()).toHaveText(s.title);
  }
});

test("pill nav lists the sections in page order", async ({ page }) => {
  await openHome(page);
  const links = pillNav(page).locator('a[href^="#"]:not([href="#top"])');
  await expect(links).toHaveText(sections.map((s) => s.nav));
  expect(await links.evaluateAll((els) => els.map((e) => e.getAttribute("href")))).toEqual(sections.map((s) => `#${s.id}`));
});

test("pill nav links scroll to their section, focus it, and leave no hash or history entry", async ({ page }) => {
  await openHome(page);
  const historyLength = await page.evaluate(() => history.length);
  for (const s of sections) {
    await pillNav(page).getByRole("link", { name: s.nav, exact: true }).click();
    await expectSectionAtTop(page, s.id);
    await expect.poll(() => page.evaluate(() => document.activeElement?.id)).toBe(s.id);
    expect(await page.evaluate(() => location.hash)).toBe("");
    expect(await page.evaluate(() => history.length)).toBe(historyLength);
  }
});

test("the pill nav stays at the top of the viewport while scrolling through the page", async ({ page }) => {
  await openHome(page);
  const max = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
  for (const f of [0, 0.25, 0.5, 0.75, 1]) {
    await scrollToY(page, f * max);
    const r = await pillNav(page).boundingBox();
    expect(r!.y).toBeGreaterThanOrEqual(0);
    expect(r!.y + r!.height).toBeLessThanOrEqual(80);
  }
});

test("scroll-spy marks the section in view as current in the pill nav", async ({ page }) => {
  await openHome(page);
  for (const s of sections) {
    await page.evaluate((id) => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const el = document.getElementById(id)!;
      window.scrollTo({ top: Math.min(el.offsetTop, max), behavior: "instant" });
    }, s.id);
    await expect(pillNav(page).getByRole("link", { name: s.nav, exact: true })).toHaveAttribute("aria-current", "true");
    await expect(pillNav(page).locator("[aria-current]")).toHaveCount(1);
  }
});

test("reloading from a scrolled position or a #hash URL returns to the top with an empty hash", async ({ page }) => {
  await openHome(page);
  await scrollToY(page, await page.evaluate(() => document.getElementById("about")!.offsetTop));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(1000);
  await page.reload();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  expect(await page.evaluate(() => location.hash)).toBe("");

  // A fresh load (not an in-page jump from "/") with a hash.
  await page.goto("about:blank");
  await page.goto("/#about");
  await expect.poll(() => page.evaluate(() => location.hash)).toBe("");
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
});

test("theme toggle switches between light and dark and the choice survives a reload", async ({ page }) => {
  await openHome(page);
  const html = page.locator("html");
  await expect(html).toHaveClass(/\blight\b/);
  await pillNav(page).getByRole("button", { name: "Toggle dark mode" }).click();
  await expect(html).toHaveClass(/\bdark\b/);
  await page.reload();
  await expect(html).toHaveClass(/\bdark\b/);
  await pillNav(page).getByRole("button", { name: "Toggle dark mode" }).click();
  await expect(html).toHaveClass(/\blight\b/);
  await page.reload();
  await expect(html).toHaveClass(/\blight\b/);
});

test("theme toggle reports dark mode with aria-pressed once mounted", async ({ page }) => {
  await openHome(page);
  const toggle = pillNav(page).getByRole("button", { name: "Toggle dark mode" });
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
});

test("statistics count up to 324,095 / 248,964 / 11th / 31%, each links its source, and the Sources line lists all four", async ({ page, isMobile }) => {
  await openHome(page);
  const dl = page.locator("#problem dl");
  await dl.scrollIntoViewIfNeeded();
  // NumberFlow renders in a shadow root; the shown digit of each spinning column is the one not marked inert.
  const values = () =>
    dl.locator("dd > *").evaluateAll((els) =>
      els.map((el) => {
        const walk = document.createTreeWalker(el.shadowRoot!, NodeFilter.SHOW_TEXT);
        let s = "";
        for (let n = walk.nextNode(); n; n = walk.nextNode()) if (!n.parentElement!.closest("[inert], style")) s += n.textContent;
        return s;
      }),
    );
  await expect.poll(values).toEqual(stats.map((s) => s.value.toLocaleString("en-US") + s.suffix));
  expect(stats.map((s) => s.value.toLocaleString("en-US") + s.suffix)).toEqual(["324,095", "248,964", "11th", "31%"]);
  const external = async (link: import("@playwright/test").Locator, href: string) => {
    expect(href).toMatch(/^https:\/\//);
    await expect(link).toHaveAttribute("href", href);
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", /\bnoopener\b/);
  };
  // Each tile links its own source.
  const tiles = dl.locator("dt");
  await expect(tiles).toHaveCount(stats.length);
  for (const [i, s] of stats.entries()) await external(tiles.nth(i).getByRole("link", { name: `Source: ${s.source.label}` }), s.source.href);
  // Layout: the numbers of the tiles in one row share a top edge, and each Source link sits on its own line under its label.
  const boxes = await dl.locator(":scope > div").evaluateAll((els) =>
    els.map((el) => ({
      tile: el.getBoundingClientRect().top,
      value: el.querySelector("dd")!.getBoundingClientRect().top,
      labelBottom: el.querySelector("dt > span")!.getBoundingClientRect().bottom,
      linkTop: el.querySelector("dt a")!.getBoundingClientRect().top,
    })),
  );
  expect(boxes).toHaveLength(stats.length);
  const rows = new Map<number, number[]>();
  for (const b of boxes) rows.set(Math.round(b.tile), [...(rows.get(Math.round(b.tile)) ?? []), b.value]);
  expect(rows.size).toBe(isMobile ? 2 : 1);
  for (const tops of rows.values()) expect(Math.max(...tops) - Math.min(...tops)).toBeLessThanOrEqual(1);
  for (const b of boxes) expect(b.linkTop).toBeGreaterThanOrEqual(b.labelBottom - 1);
  // The Sources line lists every source once, the tiles' and the symptom sentence's.
  const line = page.locator("#problem p", { hasText: /^Sources:/ }).getByRole("link");
  await expect(line).toHaveText(problemSources.map((s) => s.label));
  expect(problemSources).toHaveLength(4);
  for (const [i, s] of problemSources.entries()) await external(line.nth(i), s.href);
  for (const s of stats) expect(problemSources).toContainEqual(s.source);
});

test("models section: the MRI Scan Classifier is selected by default and links to its approach and code pages, Symptom Checker and CT Scan Classifier are coming soon", async ({ page }) => {
  await openHome(page);
  const cards = page.locator("#models article");
  await expect(cards).toHaveCount(3);
  await expect(page.locator("#models img")).toHaveCount(0);
  const mri = cards.filter({ hasText: "MRI Scan Classifier" });
  await expect(mri.getByRole("link", { name: "How we built it" })).toHaveAttribute("href", "/approach/TensorFlow");
  await expect(mri.getByRole("link", { name: "Model code" })).toHaveAttribute("href", "/code/TensorFlow");
  await expect(mri.getByRole("button", { name: "MRI Scan Classifier" })).toHaveAttribute("aria-pressed", "true");
  for (const name of ["Symptom Checker", "CT Scan Classifier"]) {
    const card = cards.filter({ hasText: name });
    await expect(card.getByText("Coming soon")).toBeVisible();
    await expect(card.getByRole("link")).toHaveCount(0);
    await expect(card.getByRole("button")).toHaveCount(0);
  }
  // Try a scan and Performance name the model in use; the picker sits right above, so no Change link.
  for (const id of ["try", "performance"]) {
    const line = page.locator(`#${id} p`, { hasText: /^Model: / });
    await expect(line).toHaveText("Model: MRI Scan Classifier");
    await expect(line.getByRole("link")).toHaveCount(0);
  }
  // Clicking anywhere on the live card takes the visitor to Try a scan.
  await mri.click();
  await expectSectionAtTop(page, "try");
});

test("about section shows the dedication naming the hero character", async ({ page }) => {
  await openHome(page);
  const p = page.locator("#about p", { hasText: dedication });
  await expect(p).toHaveText(dedication);
  await expect(p).toBeVisible();
  await expect(p).toContainText(name);
});

test("about section names whose LinkedIn and GitHub each link is, keeping the visible text", async ({ page }) => {
  await openHome(page);
  for (const t of team) {
    for (const l of t.links) {
      const link = page.locator("#about").getByRole("link", { name: `${t.name} on ${l.label}`, exact: true });
      await expect(link).toHaveAttribute("href", l.href);
      await expect(link).toHaveText(l.label);
    }
  }
});

test("training curves load after the page (not in the server HTML) and each chart has a clear accessible name", async ({ page, request }) => {
  expect(await (await request.get("/")).text()).not.toContain("recharts-wrapper");
  await openHome(page);
  const performance = page.locator("#performance");
  await performance.scrollIntoViewIfNeeded();
  for (const name of ["Training and validation loss by epoch", "Training and validation accuracy by epoch"]) {
    await expect(performance.getByRole("application", { name, exact: true })).toBeVisible();
  }});

test("contact form has name, email and message fields and a submit button", async ({ page }) => {
  const formspree: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("formspree")) formspree.push(r.url());
  });
  await openHome(page);
  const form = page.locator("#contact form");
  await expect(form.getByLabel("Name")).toHaveAttribute("required", "");
  await expect(form.getByLabel("Email")).toHaveAttribute("type", "email");
  await expect(form.getByLabel("Message")).toBeVisible();
  await expect(form.getByRole("button", { name: "Submit" })).toBeEnabled();
  expect(formspree).toEqual([]);
});

test("outside Vercel the home page does not load Vercel Web Analytics", async ({ page }) => {
  const insights: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/_vercel/insights")) insights.push(r.url());
  });
  await openHome(page);
  await page.waitForLoadState("load");
  expect(insights).toEqual([]);
});
