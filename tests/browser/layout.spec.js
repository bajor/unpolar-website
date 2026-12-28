const { test, expect } = require("@playwright/test");
const { open, frame, key, drawing, post, tap, configure, shift } = require("./canvas");
const { ANSWERS } = require("./cases");

async function geometry(page, author = "@north_wind") {
  const box = await page.locator("#sandbox canvas").boundingBox();
  const north = (await post(page, author))[0];
  const authors = await page.locator("#sandbox canvas").evaluate((canvas) =>
    canvas.drawn.filter(({ text }) => text.startsWith("@")));
  const pitch = authors[1].y - authors[0].y;
  const row = pitch - 8;
  const centred = authors.filter(({ y }) => Math.abs(y - 12 + row / 2 - box.height / 2) < 0.5).length;
  return { box, pitch, row, centred, middle: north.y - 12 + row / 2,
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
      // Above the editor text, where an opaque panel would hide the feed.
      const scale = width / this.canvas.clientWidth;
      const probe = { x: Math.floor(2 * scale), y: Math.floor(6 * scale) };
      const at = (probe.y * width + probe.x) * 4;
      this.canvas.overlayProbe = { ...probe, pixel: Array.from(after.slice(at, at + 4)) };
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

test("given every question and reset, exactly one post stays at the canvas centre", async ({ page }, testInfo) => {
  const before = await geometry(page);
  expect(before.axis).toBeCloseTo(before.box.y + before.box.height / 2, 5);
  expect(before.centred).toBe(1);
  for (let question = 0; question < 3; question += 1) {
    await configure(page, question, 1);
    const current = await geometry(page);
    expect(current.axis).toBeCloseTo(before.axis, 1);
    expect(current.centred).toBe(1);
    expect(current.pitch).toBeCloseTo(before.pitch, 5);
    expect(current.box).toEqual(before.box);
    expect(await page.evaluate(() => scrollY)).toBe(0);
  }
  await key(page, "Escape");
  expect((await geometry(page)).axis).toBeCloseTo(before.axis, 1);
  await page.locator("#sandbox canvas").evaluate((canvas) => canvas.blur());
  await page.screenshot({ path: testInfo.outputPath("one-centred-post.png"), fullPage: true });
});

test("given viewport reflow, one post remains at the geometric centre", async ({ page }) => {
  await configure(page, 2, 1);
  for (const width of [320, 768, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(async () => {
      await frame(page);
      const current = await geometry(page);
      const fits = await page.locator("#sandbox canvas").evaluate((canvas) =>
        canvas.clientWidth === canvas.parentElement.clientWidth);
      return fits && current.centred === 1 && Math.abs(current.middle - current.box.height / 2) < 0.01;
    }).toBe(true);
  }
});

test("given every answer set, each rendered row is horizontally centred", async ({ page }) => {
  for (const [question, answers] of ANSWERS.entries()) {
    await configure(page, question, 1);
    const box = await page.locator("#sandbox canvas").boundingBox();
    const choices = (await drawing(page)).filter(({ text }) => answers.includes(text));
    expect(choices).toHaveLength(answers.length);
    for (const y of new Set(choices.map((choice) => choice.y))) {
      const row = choices.filter((choice) => choice.y === y);
      const left = Math.min(...row.map((choice) => choice.x));
      const right = Math.max(...row.map((choice) => choice.x + choice.width));
      expect((left + right) / 2, `Question ${question + 1}, row ${y}`).toBeCloseTo(box.width / 2, 2);
    }
  }
});

test("given one clear central card, its neighbours fade equally above and below", async ({ page }) => {
  await installMaskProbe(page);
  for (const question of [-1, 0, 1, 2]) {
    if (question >= 0) await configure(page, question, 1);
    const { box, pitch, row, middle } = await geometry(page);
    const top = middle - row / 2;
    const bottom = middle + row / 2;
    const fadeLength = top;
    const samples = await observeMask(page);
    const clear = samples.filter(({ y }) => y >= top && y <= bottom);
    expect(clear.length).toBeGreaterThan(row - 4);
    expect(Math.min(...clear.map(({ alpha }) => alpha)), "The central card retains its original pixels").toBe(1);
    expect(fadeLength).toBeGreaterThan(pitch / 2);
    expect(box.height - bottom).toBeCloseTo(fadeLength, 5);
    const solid = samples.filter(({ source }) => source >= 30);
    const nearest = (y) => solid.reduce((best, sample) =>
      Math.abs(sample.y - y) < Math.abs(best.y - y) ? sample : best);
    expect(nearest(middle - pitch).alpha, "The upper neighbour is faded").toBeLessThan(0.9);
    expect(nearest(middle + pitch).alpha, "The lower neighbour is faded").toBeLessThan(0.9);
    expect(nearest(fadeLength / 2).alpha, "Posts remain faintly visible midway through the fade").toBeGreaterThan(0.1);
    expect(nearest(fadeLength / 2).alpha).toBeLessThan(0.4);
    expect(nearest(fadeLength / 4).alpha).toBeLessThan(0.1);
    expect(nearest(3 * fadeLength / 4).alpha).toBeGreaterThan(0.6);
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

test("given question controls, the overlay adds no panel behind the text", async ({ page }, testInfo) => {
  await installMaskProbe(page);
  for (let question = 0; question < 3; question += 1) {
    await configure(page, question, 1);
    await observeMask(page);
    const pixels = await page.locator("#sandbox canvas").evaluate((canvas) => {
      const { x, y, pixel } = canvas.overlayProbe;
      return { masked: pixel, final: Array.from(canvas.getContext("2d").getImageData(x, y, 1, 1).data) };
    });
    expect(pixels.final).toEqual(pixels.masked);
    expect(pixels.final[3]).toBeLessThan(255);
  }
  await page.screenshot({ path: testInfo.outputPath("transparent-question-overlay.png") });
});

test("given touch or pointer input, selecting a neighbour places it at the centre", async ({ page }) => {
  const before = await geometry(page);
  await page.locator("#sandbox canvas").evaluate((canvas) => canvas.blur());
  await tap(page, "+ Add filter");
  await tap(page, "@fjord_morning");
  expect((await geometry(page, "@fjord_morning")).axis).toBeCloseTo(before.axis, 1);
  await shift(page, 0.35);
  await frame(page, 250);
  expect((await geometry(page, "@fjord_morning")).axis).toBeCloseTo(before.axis, 1);
  await key(page, "ArrowUp");
  expect((await geometry(page)).axis).toBeCloseTo(before.axis, 1);
  expect(await page.evaluate(() => scrollY)).toBe(0);
  expect(await page.locator("header").evaluate((header) => Number(getComputedStyle(header).opacity))).toBe(1);
});

test("given next-arrow navigation, questions wrap below the visible headline", async ({ page }, testInfo) => {
  const title = page.getByRole("heading", { level: 1 });
  const original = await title.boundingBox();
  const questions = ["Is this post trying to make me angry?", "What tone does this post use?",
    "How strongly does this post push an opinion?"];
  const tops = [];
  await key(page, "Enter");
  for (const text of questions) {
    await expect(title).toHaveCSS("opacity", "1");
    expect(await title.boundingBox()).toEqual(original);
    const box = await page.locator("#sandbox canvas").boundingBox();
    const rendered = await drawing(page);
    const controls = rendered.findIndex(({ text }) => text === "×");
    expect(controls).toBeGreaterThanOrEqual(0);
    const lines = rendered.slice(0, controls).filter(({ text: part }) => part && text.includes(part));
    expect(lines.map(({ text }) => text).join(" ")).toBe(text);
    const ys = lines.map(({ y }) => box.y + y);
    expect(Math.min(...ys)).toBeGreaterThan(original.y + original.height);
    expect(ys.slice(1).every((y, at) => y > ys[at]), "Wrapped lines grow downward").toBe(true);
    tops.push(ys[0]);
    await tap(page, "→");
  }
  expect((await drawing(page)).some(({ text }) => text.startsWith("Is this post"))).toBe(true);
  expect(Math.max(...tops) - Math.min(...tops), "Changing the question cannot move its top upwards").toBeLessThan(0.05);
  await page.locator("#sandbox canvas").evaluate((canvas) => canvas.blur());
  await page.screenshot({ path: testInfo.outputPath("headline-and-wrapped-question.png") });
});

test("given question text over an upper post, tapping it cannot select that post", async ({ page }) => {
  await configure(page, 2, 1);
  const before = await geometry(page);
  const question = (await drawing(page)).find(({ text }) => text.startsWith("How strongly"));
  expect(question).toBeTruthy();
  await tap(page, question.text);
  expect((await geometry(page)).axis).toBeCloseTo(before.axis, 1);
});

test("given the top progress band, it is symmetric around the bar with a theme-aware fade and transparent language switcher below it", async ({ page }) => {
  const band = await page.locator(".progress").boundingBox();
  const bar = await page.locator("#progress").boundingBox();
  const fade = await page.locator(".progress-fade").boundingBox();
  const lang = await page.locator(".lang").boundingBox();
  const topGap = bar.y - band.y;
  const bottomGap = (band.y + band.height) - (bar.y + bar.height);
  expect(topGap).toBeGreaterThan(0);
  expect(bottomGap).toBeCloseTo(topGap, 2);
  expect(fade.y).toBeCloseTo(band.y + band.height, 2);
  expect(fade.width).toBeCloseTo(band.width, 2);
  expect(fade.height).toBeGreaterThan(0);
  expect(lang.y).toBeGreaterThanOrEqual(band.y + band.height);
  expect(lang.x + lang.width).toBeCloseTo(bar.x + bar.width, 2);

  const styles = await page.evaluate(() => {
    const fadeStyle = getComputedStyle(document.querySelector(".progress-fade"));
    const langStyle = getComputedStyle(document.querySelector(".lang"));
    return {
      dark: matchMedia("(prefers-color-scheme: dark)").matches,
      fadePointerEvents: fadeStyle.pointerEvents,
      fadeBackgroundImage: fadeStyle.backgroundImage,
      fadeFilter: fadeStyle.filter,
      langBackgroundColor: langStyle.backgroundColor,
      langBackgroundImage: langStyle.backgroundImage,
    };
  });
  expect(styles.fadePointerEvents).toBe("none");
  expect(styles.fadeBackgroundImage).toContain("linear-gradient");
  if (styles.dark) {
    expect(styles.fadeFilter).toContain("brightness(0)");
  } else {
    expect(styles.fadeFilter).toBe("none");
  }
  expect(styles.langBackgroundColor).toBe("rgba(0, 0, 0, 0)");
  expect(styles.langBackgroundImage).toBe("none");

  await page.evaluate(() => window.scrollTo(0, 200));
  const scrolledLang = await page.locator(".lang").boundingBox();
  expect(scrolledLang.y + scrolledLang.height).toBeLessThanOrEqual(band.y + band.height);
});

test("given desktop and phone viewports, the reading column widens and keeps its phone gutters", async ({ page }) => {
  const paragraph = page.locator(".intro .lead");

  await page.setViewportSize({ width: 1280, height: 900 });
  const desktop = await paragraph.boundingBox();
  expect(desktop.width).toBeGreaterThanOrEqual(900);
  expect(desktop.x).toBeCloseTo(172.5, 0);
  const title = page.getByRole("heading", { level: 1 });
  const desktopTitle = await title.boundingBox();
  await frame(page);
  const desktopPost = (await post(page, "@north_wind"))[0];
  expect(desktop.x + desktop.width / 2).toBeCloseTo(640, 0);

  await page.setViewportSize({ width: 390, height: 844 });
  const phone = await paragraph.boundingBox();
  const phoneTitle = await title.boundingBox();
  expect(desktopTitle.height).toBeGreaterThan(50);
  expect(phoneTitle.width).toBeLessThan(desktopTitle.width);
  await expect.poll(async () => {
    await frame(page);
    return (await post(page, "@north_wind"))[0].width;
  }).toBeLessThan(desktopPost.width / 1.25);
  expect(phone.x).toBeCloseTo(44, 0);
  expect(phone.x + phone.width).toBeCloseTo(346, 0);
});
