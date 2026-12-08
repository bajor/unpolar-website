const { test, expect } = require("@playwright/test");
const { open, frame, key, drawing, post, tap, configure, shift } = require("./canvas");

// Page coordinates measured on the shipped 6414397 layout. Enlarging the
// viewing area must not move this axis, including on the smallest WebKit.
const SHIPPED_AXIS = {
  chromium: 348.790625,
  "mobile-webkit": 422.18125,
  "small-webkit-dark": 441.78125,
};
const EXPANDED_HEIGHT = { chromium: 471, "mobile-webkit": 544, "small-webkit-dark": 740 };

async function geometry(page, author = "@north_wind") {
  const box = await page.locator("#sandbox canvas").boundingBox();
  const north = (await post(page, author))[0];
  const authors = await page.locator("#sandbox canvas").evaluate((canvas) =>
    canvas.drawn.filter(({ text }) => text.startsWith("@")));
  const pitch = authors[1].y - authors[0].y;
  const row = pitch - 8;
  return { box, pitch, row, middle: north.y - 12 + row / 2,
    axis: box.y + north.y - 12 + row / 2 };
}

// Sample the browser's real pixels immediately before and after compositing
// an alpha mask. No replacement renderer or private sketch state is involved.
async function installMaskProbe(page) {
  await page.evaluate(() => {
    const fill = CanvasRenderingContext2D.prototype.fillRect;
    CanvasRenderingContext2D.prototype.fillRect = function (...args) {
      if (this.globalCompositeOperation !== "destination-in" || !this.canvas.measureMask) return fill.apply(this, args);
      this.canvas.measureMask = false;
      const { width, height } = this.canvas;
      const before = this.getImageData(0, 0, width, height).data;
      const result = fill.apply(this, args);
      const after = this.getImageData(0, 0, width, height).data;
      const samples = [];
      for (let y = 0; y < height; y += 1) {
        let strongest = (y * width) * 4 + 3;
        for (let x = 1; x < width; x += 1) {
          const at = (y * width + x) * 4 + 3;
          if (before[at] > before[strongest]) strongest = at;
        }
        if (before[strongest] > 0) samples.push({
          source: before[strongest],
          y: (y + 0.5) * this.canvas.clientWidth / width,
          alpha: after[strongest] / before[strongest],
        });
      }
      this.canvas.maskSamples = samples;
      return result;
    };
  });
}

async function observeMask(page) {
  await page.locator("#sandbox canvas").evaluate((canvas) => { canvas.measureMask = true; });
  await frame(page);
  return page.locator("#sandbox canvas").evaluate((canvas) => canvas.maskSamples);
}

test.beforeEach(async ({ page }) => open(page));

test("given half-card trims at both ends, opening every question and resetting keeps the shipped middle axis", async ({ page }, testInfo) => {
  const before = await geometry(page);
  expect(before.axis).toBeCloseTo(SHIPPED_AXIS[testInfo.project.name], 1);
  expect(Math.abs(EXPANDED_HEIGHT[testInfo.project.name] - before.box.height - before.row / 2),
    "The lower edge moves up by half a card, exposing more of the App Store section").toBeLessThan(1);
  for (let question = 0; question < 3; question += 1) {
    await configure(page, question, 1);
    const current = await geometry(page);
    expect(current.axis).toBeCloseTo(before.axis, 1);
    expect(current.pitch).toBeCloseTo(before.pitch, 5);
    expect(current.box).toEqual(before.box);
    expect(await page.evaluate(() => scrollY)).toBe(0);
  }
  await key(page, "Escape");
  expect((await geometry(page)).axis).toBeCloseTo(before.axis, 1);
  await page.locator("#sandbox canvas").evaluate((canvas) => canvas.blur());
  await page.screenshot({ path: testInfo.outputPath("three-posts-soft-edges.png"), fullPage: true });
});

test("given three complete central posts, only the outer rows receive a long symmetric soft fade", async ({ page }) => {
  await installMaskProbe(page);
  for (const question of [-1, 0, 1, 2]) {
    if (question >= 0) await configure(page, question, 1);
    const { box, pitch, row, middle } = await geometry(page);
    const top = middle - pitch - row / 2;
    const bottom = middle + pitch + row / 2;
    const trim = row / 2;
    const fadeLength = top - trim;
    const samples = await observeMask(page);
    const clear = samples.filter(({ y }) => y >= top && y <= bottom);
    expect(clear.length).toBeGreaterThan(row * 2);
    expect(Math.min(...clear.map(({ alpha }) => alpha)), "All three complete cards retain their original pixels").toBe(1);
    expect(Math.max(...samples.filter(({ y }) => y < trim - 1).map(({ alpha }) => alpha)),
      "Half a card is cropped from the upper edge before controls are drawn").toBe(0);
    expect(fadeLength, "A soft fade remains beyond the three clear cards").toBeGreaterThanOrEqual(pitch / 2 - 1);
    expect(box.height - bottom).toBeGreaterThanOrEqual(pitch / 2 - 1);
    const solid = samples.filter(({ source }) => source >= 30);
    const nearest = (y) => solid.reduce((best, sample) =>
      Math.abs(sample.y - y) < Math.abs(best.y - y) ? sample : best);
    expect(nearest(trim + fadeLength / 2).alpha, "Posts remain faintly visible midway through the fade").toBeGreaterThan(0.1);
    expect(nearest(trim + fadeLength / 2).alpha).toBeLessThan(0.4);
    expect(nearest(trim + fadeLength / 4).alpha).toBeLessThan(0.1);
    expect(nearest(trim + 3 * fadeLength / 4).alpha).toBeGreaterThan(0.6);
    for (let index = 1; index < solid.length; index += 1) {
      const current = solid[index];
      const previous = solid[index - 1];
      if (current.y - previous.y < 2) expect(Math.abs(current.alpha - previous.alpha)).toBeLessThan(0.06);
      const opposite = nearest(2 * middle - current.y);
      if (Math.abs(opposite.y - (2 * middle - current.y)) < 1) {
        expect(Math.abs(current.alpha - opposite.alpha), "Top and bottom fade equally").toBeLessThan(0.04);
      }
    }
  }
});

test("given touch or pointer input on the enlarged canvas, focus and row selection preserve the middle axis", async ({ page }) => {
  const before = await geometry(page);
  await page.locator("#sandbox canvas").evaluate((canvas) => canvas.blur());
  await tap(page, "+ Add filter");
  // The editor can cover this post's author; its visible status remains tappable.
  await tap(page, (await post(page, "@harbour_seal")).at(-1).text, "@harbour_seal");
  expect((await geometry(page, "@harbour_seal")).axis).toBeCloseTo(before.axis, 1);
  await shift(page, 0.35);
  await frame(page, 250);
  expect((await geometry(page, "@harbour_seal")).axis).toBeCloseTo(before.axis, 1);
  await key(page, "ArrowDown");
  expect((await geometry(page)).axis).toBeCloseTo(before.axis, 1);
  expect(await page.evaluate(() => scrollY)).toBe(0);
  expect(await page.locator("header").evaluate((header) => Number(getComputedStyle(header).opacity))).toBe(1);
});

test("given wrapped filter questions, the headline stays visible and questions grow downward from one anchor", async ({ page }, testInfo) => {
  const title = page.getByRole("heading", { level: 1 });
  const original = await title.boundingBox();
  const questions = ["Is this post trying to make me angry?", "What tone does this post use?",
    "How strongly does this post push an opinion?"];
  const tops = [];
  for (const [question, text] of questions.entries()) {
    await configure(page, question, 1);
    await expect(title).toHaveCSS("opacity", "1");
    expect(await title.boundingBox()).toEqual(original);
    const box = await page.locator("#sandbox canvas").boundingBox();
    const rendered = await drawing(page);
    const choices = rendered.findIndex(({ text }) => text === "Dim if:");
    expect(choices).toBeGreaterThanOrEqual(0);
    const lines = rendered.slice(0, choices).filter(({ text: part }) => part && text.includes(part));
    expect(lines.map(({ text }) => text).join(" ")).toBe(text);
    const ys = lines.map(({ y }) => box.y + y);
    expect(Math.min(...ys)).toBeGreaterThan(original.y + original.height);
    expect(ys.slice(1).every((y, at) => y > ys[at]), "Wrapped lines grow downward").toBe(true);
    tops.push(ys[0]);
  }
  expect(Math.max(...tops) - Math.min(...tops), "Changing the question cannot move its top upwards").toBeLessThan(0.05);
  await page.locator("#sandbox canvas").evaluate((canvas) => canvas.blur());
  await page.screenshot({ path: testInfo.outputPath("headline-and-wrapped-question.png") });
});

test("given editor text over an upper post, tapping the threshold hint cannot select the covered post", async ({ page }) => {
  await configure(page, 2, 1);
  const before = await geometry(page);
  await tap(page, "Dim > 80%");
  expect((await geometry(page)).axis).toBeCloseTo(before.axis, 1);
});
