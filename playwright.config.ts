import { defineConfig, devices } from "@playwright/test";

// End-to-end tests against the production build on port 3100 (port 3000 is left to `next dev`).
// TEST_PORT overrides it (e.g. a second checkout running its own tests). See tests/README.md.
const PORT = Number(process.env.TEST_PORT ?? 3100);

const webgl = process.env.PW_WEBGL ?? (process.env.CI ? "software" : "gpu");
const launchOptions = {
  args:
    webgl === "software"
      ? ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
      : ["--enable-gpu", "--ignore-gpu-blocklist", "--enable-unsafe-swiftshader"],
};

export default defineConfig({
  testDir: "tests",
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: true,
  // Kept low: in software WebGL (CI) every page with the 3D hero renders on the CPU, and more workers
  // starve each other. On the GPU two workers are still light (about 20% CPU on the development PC).
  workers: 2,
  forbidOnly: true,
  retries: 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    colorScheme: "light",
    launchOptions,
  },
  projects: [
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 }, launchOptions },
    },
    {
      name: "mobile",
      testIgnore: "data.spec.ts",
      use: {
        ...devices["Pixel 7"],
        viewport: { width: 390, height: 844 },
        // 1x, not the phone's real 2x: no test depends on it, and it quarters the pixels WebGL renders.
        deviceScaleFactor: 1,
        isMobile: true,
        hasTouch: true,
        launchOptions,
      },
    },
  ],
  webServer: {
    command: `npm run build && npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 300_000,
  },
});
