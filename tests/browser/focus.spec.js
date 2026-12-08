const { test, expect } = require("@playwright/test");
const { open, frame, key, tap, outcome } = require("./canvas");

test("given keyboard focus, clicking or tapping hides the outline and keyboard navigation restores it", async ({ page }, testInfo) => {
  await open(page);
  const canvas = page.locator("#sandbox canvas");
  await expect(canvas).toHaveCSS("outline-style", "solid");

  await tap(page, "+ Add filter");
  await expect(canvas).toBeFocused();
  await expect(canvas).toHaveCSS("outline-style", "none");
  await tap(page, "@north_wind");
  await outcome(page, "@north_wind", "Dim 93% / 80% · shown");

  await key(page, "ArrowDown");
  await expect(canvas).toHaveCSS("outline-style", "solid");
  await tap(page, "@fjord_morning");
  await expect(canvas).toHaveCSS("outline-style", "none");
  await page.screenshot({ path: testInfo.outputPath("pointer-no-outline.png") });

  await key(page, "Tab");
  await key(page, "Shift+Tab");
  await frame(page);
  await expect(canvas).toBeFocused();
  await expect(canvas).toHaveCSS("outline-style", "solid");
  expect(await page.evaluate(() => scrollY)).toBe(0);
});
