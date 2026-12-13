import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { samples } from "../lib/samples";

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
  test(`${url}: opening the page does not download the model, and the reference-only disclaimer shows`, async ({ page }) => {
    const modelRequests = await open(page, url);
    await expect(page.getByText("The model (about 54 MB) downloads only when you choose an image.", { exact: false })).toBeVisible();
    await expect(page.getByRole("alert").filter({ hasText: "For reference only" })).toBeVisible();
    await page.waitForLoadState("networkidle");
    expect(modelRequests).toEqual([]);
  });
}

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
  await expect(page.getByText("Downloading model...")).toBeVisible();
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
