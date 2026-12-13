import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { classInfo, dataset, samples } from "../lib/samples";

// The classifier widget on "/" (Try a scan) and on /approach/TensorFlow.
// Analysing downloads the ~54 MB model from the local server, so those tests get a long timeout.

const MODEL_FILES = /\/TensorFlowModel\/.*\.(json|bin)$/;

const widget = (page: Page) => page.locator("form").filter({ has: page.getByRole("button", { name: "Analyze Image" }) });

async function open(page: Page, url: string) {
  const modelRequests: string[] = [];
  page.on("request", (r) => {
    if (MODEL_FILES.test(new URL(r.url()).pathname)) modelRequests.push(r.url());
  });
  await page.goto(url);
  await widget(page).scrollIntoViewIfNeeded();
  return modelRequests;
}

async function analyse(page: Page, index: number) {
  await page.getByRole("button", { name: `Sample scan ${index + 1}`, exact: true }).click();
  await expect(page.getByRole("button", { name: `Sample scan ${index + 1}`, exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Analyze Image" }).click();
  const label = samples[index].label;
  await expect(page.getByText(`Predicted class: ${label}`, { exact: true })).toBeVisible({ timeout: 120_000 });
  await expect(page.getByText(`Known label: ${label}`, { exact: true })).toBeVisible();
}

for (const url of ["/", "/approach/TensorFlow"]) {
  test(`${url}: opening the page does not download the model, and the reference-only disclaimer shows`, async ({ page, isMobile }) => {
    const modelRequests = await open(page, url);
    // The idle header note shows only on touch screens (desktop has the Analyze button's hover note instead).
    const idleNote = page.getByText("The model (about 54 MB) downloads only when you choose an image.", { exact: false });
    if (isMobile) await expect(idleNote).toBeVisible();
    else await expect(idleNote).toBeHidden();
    await expect(page.getByRole("alert").filter({ hasText: "For reference only" })).toBeVisible();
    await page.waitForLoadState("networkidle");
    expect(modelRequests).toEqual([]);
  });
}

test("the Analyze button shows the model download note on hover and keyboard focus, and still submits", async ({ page, isMobile }) => {
  await open(page, "/");
  const note = page.getByText("The model is about 54 MB. It downloads the first time you analyze a scan and is kept on your device afterwards.", { exact: true });
  const analyze = page.getByRole("button", { name: "Analyze Image" });
  await expect(note).toBeHidden();
  // The (i) icon in the button shows only where the note can open (devices that hover).
  const icon = analyze.locator("svg");
  if (isMobile) await expect(icon).toBeHidden();
  else await expect(icon).toBeVisible();
  if (isMobile) {
    // Touch screens get no note (the card header says the same); a tap just submits and leaves no popup.
    await analyze.tap();
  } else {
    await analyze.focus();
    await expect(note).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(note).toBeHidden();
    await analyze.hover();
    await expect(note).toBeVisible();
    await page.mouse.move(0, 0);
    await expect(note).toBeHidden();
    await analyze.click();
  }
  // No image chosen, so submitting asks for one.
  await expect(page.getByText("Please select an image file and ensure the model is loaded", { exact: true })).toBeVisible();
  if (isMobile) await expect(note).toBeHidden();
});

test("pressing Analyze keeps keyboard focus on the button while it works, and announces the headline prediction", { tag: "@heavy" }, async ({ page }) => {
  test.setTimeout(180_000);
  await open(page, "/");
  // Hold the model download so the analysing state can be seen.
  let release!: () => void;
  const held = new Promise<void>((r) => (release = r));
  await page.route("**/TensorFlowModel/**/model.json", async (route) => {
    await held;
    await route.continue();
  });
  await page.getByRole("button", { name: "Sample scan 1", exact: true }).click();
  await expect(page.getByRole("button", { name: "Sample scan 1", exact: true })).toHaveAttribute("aria-pressed", "true");
  const analyze = page.getByRole("button", { name: "Analyze Image" });
  // The live region is in the page, empty, before any analysis, so the first result is announced.
  const status = page.locator('[data-slot="card"]', { hasText: "Upload Image for Analysis" }).getByRole("status");
  await expect(status).toBeAttached();
  await expect(status).toHaveText("");
  await analyze.focus();
  await page.keyboard.press("Enter");
  await expect(analyze).toHaveAttribute("aria-disabled", "true");
  await expect(analyze).toBeFocused();
  // A second press while analysing does nothing (no second run, no error).
  await page.keyboard.press("Enter");
  release();
  await expect(status).toHaveText(new RegExp(`^Predicted class: ${samples[0].label}, \\d+(\\.\\d)?%$`), { timeout: 120_000 });
  // Only the headline is in the live region, not the known label, the top three or the chart.
  await expect(status).not.toContainText("Known label");
  await expect(status.getByRole("list")).toHaveCount(0);
  await expect(analyze).toHaveAttribute("aria-disabled", "false");
  await expect(analyze).toBeFocused();
});

test("every sample scan is predicted as its known label (model pipeline regression)", { tag: "@heavy" }, async ({ page, isMobile }) => {
  test.setTimeout(300_000);
  await open(page, "/");
  // Hold the model download until the progress bar has been seen.
  let release!: () => void;
  const held = new Promise<void>((r) => (release = r));
  await page.route("**/TensorFlowModel/**/model.json", async (route) => {
    await held;
    await route.continue();
  });
  await page.getByRole("button", { name: "Sample scan 1", exact: true }).click();
  await expect(page.getByRole("progressbar")).toBeVisible();
  await expect(page.getByText("Loading model...")).toBeVisible();
  release();
  await expect(page.getByText("Model ready.")).toBeVisible({ timeout: 120_000 });

  // The phone project checks one sample to keep the run short; desktop checks all six.
  const count = isMobile ? 1 : samples.length;
  for (let i = 0; i < count; i++) {
    await test.step(`sample ${i + 1}: ${samples[i].label}`, () => analyse(page, i));
  }
});

test("/approach/TensorFlow: the same widget analyses a sample", { tag: "@heavy" }, async ({ page }) => {
  test.setTimeout(180_000);
  await open(page, "/approach/TensorFlow");
  await analyse(page, 0);
});

test("the model is kept on the device: after a reload it loads with no network request", { tag: "@heavy" }, async ({ page }) => {
  test.setTimeout(240_000);
  const modelRequests = await open(page, "/");
  await analyse(page, 0);
  expect(modelRequests.length).toBeGreaterThan(0);

  // From now on any model request that reaches the network is recorded and fails.
  const firstLoad = modelRequests.length;
  const blocked: string[] = [];
  await page.route("**/TensorFlowModel/**", (route) => {
    blocked.push(route.request().url());
    return route.abort();
  });
  await page.reload();
  await widget(page).scrollIntoViewIfNeeded();
  await analyse(page, 0);
  await expect(page.getByText("Model ready.")).toBeVisible();
  expect(blocked).toEqual([]);
  expect(modelRequests.slice(firstLoad)).toEqual([]);
});

test("the result lists the top three predictions, and the full chart opens on demand", { tag: "@heavy" }, async ({ page }) => {
  test.setTimeout(180_000);
  await open(page, "/");
  await analyse(page, 0);

  const rows = page.getByRole("list", { name: "Top three predictions" }).getByRole("listitem");
  await expect(rows).toHaveCount(3);
  const parsed = await rows.evaluateAll((els) =>
    els.map((el) => ({ name: el.children[0].textContent, percent: parseFloat(el.children[2].textContent ?? "") })),
  );
  expect(parsed[0].name).toBe(samples[0].label);
  for (let i = 1; i < 3; i++) expect(parsed[i].percent).toBeLessThanOrEqual(parsed[i - 1].percent);
  // The headline percent is drawn by NumberFlow in a shadow root, so innerText misses it; the accessibility
  // tree reads e.g. "paragraph: Meningioma 9 9 . 8 %". Keep only digits and the point.
  const headline = page.getByText(`Predicted class: ${samples[0].label}`, { exact: true }).locator("..").locator("p").nth(1);
  const headlinePercent = async () => parseFloat((await headline.ariaSnapshot()).replace(/[^\d.]/g, ""));
  await expect.poll(headlinePercent).toBeCloseTo(parsed[0].percent, 1);

  const allClasses = page.locator("details").filter({ hasText: "All 15 classes" });
  await expect(allClasses).not.toHaveAttribute("open");
  const chart = allClasses.locator(".recharts-wrapper");
  await expect(chart).toBeHidden();
  await page.getByText("All 15 classes", { exact: true }).click();
  await expect(chart).toBeVisible();
  await expect(allClasses.getByRole("application", { name: "Confidence for each of the 15 classes", exact: true })).toBeVisible();
  // One row per class; recharts draws no rectangle for a 0% bar, so count the class labels and check the top bar has width.
  const labels = chart.locator(".recharts-yAxis-tick-labels .recharts-cartesian-axis-tick-value");
  await expect(labels).toHaveCount(15);
  await expect(labels.first()).toHaveText(samples[0].label);
  expect((await chart.locator(".recharts-bar-rectangle path").first().boundingBox())?.width).toBeGreaterThan(100);
});

test("the result describes the predicted class with a cited source, and shows nothing for Normal", { tag: "@heavy" }, async ({ page }) => {
  test.setTimeout(180_000);
  await open(page, "/");
  await analyse(page, 0);

  const info = classInfo[samples[0].label];
  const result = page.getByRole("list", { name: "Top three predictions" }).locator("..");
  const about = result.getByText(info.text, { exact: false });
  await expect(about).toBeVisible();
  await expect(about).toContainText(`About ${samples[0].label.toLowerCase()}:`);
  // Placed directly under the highlighted prediction block, above the top-three list.
  const block = about.locator("..");
  expect(
    await block.evaluate((el) => [el.previousElementSibling?.textContent?.startsWith("Predicted class:"), el.nextElementSibling?.getAttribute("aria-label")]),
  ).toEqual([true, "Top three predictions"]);
  const link = block.getByRole("link", { name: info.source });
  await expect(link).toHaveAttribute("href", info.url);
  await expect(link).toHaveAttribute("target", "_blank");

  expect(samples[2].label).toBe("Normal");
  await analyse(page, 2);
  await expect(result.getByText(/^About /)).toHaveCount(0);
  await expect(result.getByText(/^Source:/)).toHaveCount(0);
  await expect(result.getByRole("link")).toHaveCount(0);
});

test("a high tumor score on an uploaded scan advises a doctor and links to hospitals on Google Maps; Normal and built-in samples get no such note", { tag: "@heavy" }, async ({ page }) => {
  test.setTimeout(240_000);
  // The site must never ask for the visitor's location: record any geolocation call.
  await page.addInitScript(() => {
    const w = window as unknown as { __geoCalls: number };
    w.__geoCalls = 0;
    const geo = navigator.geolocation;
    if (!geo) return;
    for (const name of ["getCurrentPosition", "watchPosition"] as const) {
      const original = geo[name].bind(geo) as (...args: unknown[]) => unknown;
      Object.defineProperty(geo, name, { value: (...args: unknown[]) => { w.__geoCalls++; return original(...args); } });
    }
  });
  await open(page, "/");
  const advice = page.getByRole("alert").filter({ hasText: "A high score is not a diagnosis" });
  const upload = async (index: number) => {
    await page.getByLabel("MRI image").setInputFiles(path.join(__dirname, "..", "public", samples[index].src));
    await page.getByRole("button", { name: "Analyze Image" }).click();
    await expect(page.getByText(`Predicted class: ${samples[index].label}`, { exact: true })).toBeVisible({ timeout: 120_000 });
  };

  // An uploaded tumor scan (sample 1's file, but not picked as a sample).
  const label = samples[0].label;
  expect(label).not.toBe("Normal");
  await upload(0);
  await expect(page.getByText(/^Known label:/)).toHaveCount(0);
  await expect(advice).toBeVisible();
  await expect(advice).toContainText(`for ${label.toLowerCase()}.`);
  await expect(advice).toContainText("A score like this cannot confirm or rule out a tumor.");
  const maps = advice.getByRole("link", { name: "Find hospitals near you on Google Maps" });
  await expect(maps).toHaveAttribute("href", "https://www.google.com/maps/search/?api=1&query=hospital+neurology+near+me");
  await expect(maps).toHaveAttribute("target", "_blank");
  // Between the class description and the top-three list.
  expect(
    await advice.evaluate((el, label) => [el.previousElementSibling?.textContent?.includes(`About ${label.toLowerCase()}:`), el.nextElementSibling?.getAttribute("aria-label")], label),
  ).toEqual([true, "Top three predictions"]);

  // An uploaded Normal scan.
  expect(samples[2].label).toBe("Normal");
  await upload(2);
  await expect(advice).toHaveCount(0);

  // A built-in sample of the same tumor scan.
  await analyse(page, 0);
  await expect(advice).toHaveCount(0);

  expect(await page.evaluate(() => (window as unknown as { __geoCalls: number }).__geoCalls)).toBe(0);
});

test("a heatmap over the preview is off by default, shows what drove the prediction when turned on, and clears for a new scan", { tag: "@heavy" }, async ({ page }) => {
  test.setTimeout(180_000);
  await open(page, "/");
  await analyse(page, 0);

  const toggle = page.getByRole("checkbox", { name: "Show heatmap" });
  await expect(toggle).toBeVisible();
  await expect(toggle).not.toBeChecked();
  await expect(page.getByText("Highlighted areas influenced this prediction the most. This shows what the model looked at, not where a tumor is.", { exact: true })).toBeVisible();

  const canvas = page.getByRole("img", { name: "Preview" }).locator("..").locator("canvas");
  await expect(canvas).toBeHidden();
  await toggle.check();
  await expect(canvas).toBeVisible();
  // Not blank and not uniform: the strongest pixels are well tinted and the weakest under half as strong.
  // (The map is scaled by its max only, and this model's map is positive everywhere, so no pixel is fully clear.)
  const alpha = await canvas.evaluate((c: HTMLCanvasElement) => {
    const data = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
    let min = 255, max = 0;
    for (let i = 3; i < data.length; i += 4) {
      min = Math.min(min, data[i]);
      max = Math.max(max, data[i]);
    }
    return { min, max };
  });
  expect(alpha.max).toBeGreaterThan(100);
  expect(alpha.min).toBeLessThan(alpha.max / 2);

  await toggle.uncheck();
  await expect(canvas).toBeHidden();
  await toggle.check();
  await expect(canvas).toBeVisible();

  await page.getByRole("button", { name: "Sample scan 2", exact: true }).click();
  await expect(page.getByRole("button", { name: "Sample scan 2", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(canvas).toHaveCount(0);
  await expect(toggle).toHaveCount(0);
  await page.getByRole("button", { name: "Analyze Image" }).click();
  await expect(page.getByText(`Predicted class: ${samples[1].label}`, { exact: true })).toBeVisible({ timeout: 120_000 });
  // The visitor's choice to show the map carries over to the next analysis.
  await expect(toggle).toBeChecked();
  await expect(canvas).toBeVisible();
});

test("the credit under the sample scans links to the dataset on Kaggle and to its licence, in new tabs", async ({ page }) => {
  await open(page, "/");
  const credit = widget(page).getByText("Sample scans come from the", { exact: false });
  for (const [name, href] of [[dataset.title, dataset.url], [dataset.license, dataset.licenseUrl]]) {
    const link = credit.getByRole("link", { name, exact: true });
    await expect(link).toHaveAttribute("href", href);
    await expect(link).toHaveAttribute("target", "_blank");
  }
});

test("uploading a file through the file input shows its preview", async ({ page }) => {
  await open(page, "/");
  // Not analysed here: keep the model off the wire.
  await page.route("**/TensorFlowModel/**", (route) => route.abort());
  await page.getByLabel("MRI image").setInputFiles(path.join(__dirname, "..", "public/samples/scan-01.jpg"));
  const preview = page.getByRole("img", { name: "Preview" });
  await expect(preview).toBeVisible();
  await expect.poll(() => preview.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
});

test("dropping an image selects it; dropping a non-image warns and keeps the current selection", async ({ page }) => {
  await open(page, "/");
  await page.route("**/TensorFlowModel/**", (route) => route.abort());
  const zone = page.getByText("Drag and drop a scan here, or choose a file").locator("..");
  const drop = async (type: string, name: string) => {
    const data = await page.evaluateHandle(
      async ([type, name]) => {
        const dt = new DataTransfer();
        const body = type.startsWith("image/") ? await (await fetch("/samples/scan-02.jpg")).blob() : "plain text";
        dt.items.add(new File([body], name, { type }));
        return dt;
      },
      [type, name],
    );
    await zone.dispatchEvent("drop", { dataTransfer: data });
  };

  await drop("image/jpeg", "scan.jpg");
  const preview = page.getByRole("img", { name: "Preview" });
  await expect(preview).toBeVisible();
  const src = await preview.getAttribute("src");

  await drop("text/plain", "notes.txt");
  await expect(page.getByText("Please drop an image file.")).toBeVisible();
  await expect(preview).toHaveAttribute("src", src!);
});

test("a failed model download shows an error, and a retry succeeds without reloading", { tag: "@heavy" }, async ({ page }) => {
  test.setTimeout(180_000);
  await open(page, "/");
  await page.route("**/TensorFlowModel/**", (route) => route.abort());
  await page.getByRole("button", { name: "Sample scan 1", exact: true }).click();
  await expect(page.getByText("Failed to load the model. Check your connection and try again.")).toBeVisible();
  await expect(page.getByText("The model failed to load.", { exact: false })).toBeVisible();

  await page.unroute("**/TensorFlowModel/**");
  await page.getByRole("button", { name: "Analyze Image" }).click();
  await expect(page.getByText(`Predicted class: ${samples[0].label}`, { exact: true })).toBeVisible({ timeout: 120_000 });
});

test("the file input's Choose File button is visually distinct from the file-name text", async ({ page }) => {
  await page.goto("/approach/TensorFlow");
  const style = await page.getByLabel("MRI image").evaluate((el) => {
    const input = getComputedStyle(el);
    const button = getComputedStyle(el, "::file-selector-button");
    return {
      inputBg: input.backgroundColor,
      inputColor: input.color,
      inputWeight: input.fontWeight,
      buttonBg: button.backgroundColor,
      buttonColor: button.color,
      buttonWeight: button.fontWeight,
      buttonBorder: button.borderTopWidth,
    };
  });
  const transparent = (c: string) => c === "transparent" || /^rgba\(.*,\s*0\)$/.test(c) || /\/\s*0\)$/.test(c);
  expect(transparent(style.buttonBg), `button background ${style.buttonBg}`).toBe(false);
  expect(style.buttonBg).not.toBe(style.inputBg);
  expect(style.buttonWeight !== style.inputWeight || style.buttonColor !== style.inputColor).toBe(true);
  expect(style.buttonBorder).not.toBe("0px");
});
