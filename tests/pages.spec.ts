import { expect, test, type Page } from "@playwright/test";
import { expectNoHorizontalOverflow, trackErrors } from "./helpers";

// The other pages, under app/(site): Navbar, content, Footer.

const routes = ["/models", "/approach/TensorFlow", "/code/TensorFlow"];

const siteNav = (page: Page) => page.locator("body > header nav, header nav").first();

for (const path of routes) {
  test(`${path} returns 200 with Navbar, Footer, one h1, no errors and no horizontal overflow`, async ({ page }) => {
    const errors = trackErrors(page);
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(siteNav(page).getByRole("link", { name: "NeuroQ" })).toHaveAttribute("href", "/");
    await expect(page.locator("footer")).toContainText("For reference only, not a diagnosis.");
    await expect(page.locator("h1")).toHaveCount(1);
    await page.waitForLoadState("networkidle");
    await expectNoHorizontalOverflow(page);
    expect(errors).toEqual([]);
  });
}

for (const path of ["/designs", "/designs/scroll-story"]) {
  test(`${path} returns 404`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
  });
}

test("/todo is a developer-only page: the production build answers 404", async ({ page }) => {
  const response = await page.goto("/todo");
  expect(response?.status()).toBe(404);
});

for (const path of ["/about", "/contact", "/approach", "/code"]) {
  test(`${path} was retired and redirects to the home page`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveURL("/");
    await expect(page.getByRole("heading", { level: 1, name: "NeuroQ" })).toBeVisible();
  });
}

test("navbar links go to their pages and mark the current one; the logo goes home", async ({ page, isMobile }) => {
  // Opens the phone drawer (checking its theme toggle) or returns the inline nav.
  const links = async () => {
    if (!isMobile) return siteNav(page);
    await page.getByRole("button", { name: "Open menu" }).click();
    const drawer = page.getByRole("dialog");
    await expect(drawer).toBeVisible();
    await expect(drawer.getByRole("button", { name: "Toggle dark mode" })).toBeVisible();
    return drawer;
  };

  await page.goto("/models");
  // The inline links are hidden on phones but still mark the current page.
  const current = siteNav(page).locator('[aria-current="page"]');
  await expect(current).toHaveCount(1);
  await expect(current).toHaveText("Models");
  await (await links()).getByRole("link", { name: "Models", exact: true }).click();
  await expect(page).toHaveURL("/models");
  if (isMobile) await expect(page.getByRole("dialog")).toHaveCount(0);

  await (await links()).getByRole("link", { name: "Home", exact: true }).click();
  await expect(page).toHaveURL("/");

  await page.goto("/models");
  await siteNav(page).getByRole("link", { name: "NeuroQ" }).click();
  await expect(page).toHaveURL("/");
});

test("navbar theme toggle is reachable and switches the theme", async ({ page, isMobile }) => {
  await page.goto("/models");
  if (isMobile) await page.getByRole("button", { name: "Open menu" }).click();
  const scope = isMobile ? page.getByRole("dialog") : siteNav(page);
  await scope.getByRole("button", { name: "Toggle dark mode" }).click();
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
});

test("/approach/TensorFlow shows the facts, training charts, confusion matrix, report and a zoomable image", async ({ page }) => {
  await page.goto("/approach/TensorFlow");
  const facts = page.locator("dl").filter({ hasText: "Architecture" });
  await expect(facts.locator("dt")).toHaveText([
    "Architecture",
    "Classes",
    "Input",
    "Test accuracy",
    "Test images",
    "Best epoch",
    "Training time",
    "Model size",
  ]);

  const charts = page.locator(".recharts-wrapper");
  await charts.first().scrollIntoViewIfNeeded();
  await expect(charts).toHaveCount(2);
  for (const chart of await charts.all()) {
    await expect(chart.locator(".recharts-line")).toHaveCount(2);
  }
  const legends = page.locator(".recharts-legend-wrapper");
  await expect(legends).toHaveCount(2);
  for (const legend of await legends.all()) await expect(legend).toHaveText(/^\s*Training\s*Validation\s*$/);

  const matrix = page.getByRole("table", { name: /Confusion matrix/ });
  await matrix.scrollIntoViewIfNeeded();
  await expect(matrix.locator("tbody tr")).toHaveCount(15);
  await expect(page.getByText("Only 4 of 448 test images were misclassified", { exact: false })).toBeVisible();

  const report = page.getByRole("table", { name: /Precision, recall/ });
  await report.scrollIntoViewIfNeeded();
  await expect(report.locator("tbody tr")).toHaveCount(15);
  await expect(report.locator("tfoot th")).toHaveText(["Accuracy", "Macro avg", "Weighted avg"]);

  await page.getByRole("button", { name: /^Enlarge image: Keras code/ }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("img")).toBeVisible();
  await dialog.getByRole("button", { name: "Close" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("/code/TensorFlow highlights code and opens a function's source from its call", async ({ page }) => {
  await page.goto("/code/TensorFlow");
  const blocks = page.locator("pre.shiki");
  expect(await blocks.count()).toBeGreaterThan(5);
  // Highlighted: tokens are coloured spans.
  expect(await blocks.first().locator("span[style*='color']").count()).toBeGreaterThan(5);

  const call = page.getByRole("button", { name: "Show function source" }).first();
  await call.scrollIntoViewIfNeeded();
  await call.click();
  await expect(page.getByText("def split_data(tr_dir, val_dir=None, ts_dir=None):")).toBeVisible();
});

test("/models shows three cards; the MRI Scan Classifier links to the model and its code", async ({ page }) => {
  await page.goto("/models");
  const cards = page.locator('main [data-slot="card"]');
  await expect(cards).toHaveCount(3);
  for (const [i, name] of ["MRI Scan Classifier", "Symptom Checker", "CT Scan Classifier"].entries()) {
    await expect(cards.nth(i)).toContainText(name);
  }
  await expect(cards.nth(1)).toContainText("Coming soon");
  await expect(cards.nth(2)).toContainText("Coming soon");
  await expect(page.getByRole("link", { name: "Try the model" })).toHaveAttribute("href", "/approach/TensorFlow");
  await expect(page.getByRole("link", { name: "View the code" })).toHaveAttribute("href", "/code/TensorFlow");
});
