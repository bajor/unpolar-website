const { test, expect } = require("@playwright/test");
const { open, frame, key, drawing, post, tap, contrast, configure, opacity, advance, shift, outcome } = require("./canvas");
const { ANSWERS, POSTS } = require("./cases");
const MOVEMENT = [0.15, -0.30, 0.15];

async function expectFilteredPixels(page, line, reference, dimmed, message) {
  const ratio = await contrast(page, line) / reference;
  expect(ratio, message).toBeLessThan(dimmed ? 0.2 : 1.1);
  if (!dimmed) expect(ratio, message).toBeGreaterThan(0.9);
}

test.beforeEach(async ({ page }) => {
  page.browserErrors = [];
  page.on("pageerror", (error) => page.browserErrors.push(error.message));
  await open(page);
});

test.afterEach(async ({ page }) => expect(page.browserErrors).toEqual([]));

async function selectedAnswers(page, answers) {
  const paper = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--color-paper").trim());
  return (await drawing(page)).filter(({ text, fill }) => answers.includes(text) && fill === paper)
    .map(({ text }) => text);
}

const PRESETS = [["no"], ["calm", "pointed"], ["not at all", "somewhat"]];

test("given each example question, the answers most people want to see start selected and the rest dim", async ({ page }) => {
  for (const [question, preset] of PRESETS.entries()) {
    await key(page, "Enter");
    expect((await selectedAnswers(page, ANSWERS[question])).sort()).toEqual([...preset].sort());
  }
});

test("given calm and pointed selected for tone, a hostile post dims and a calm one is kept", async ({ page }) => {
  await key(page, "Enter");
  await key(page, "Enter");
  await outcome(page, "@north_wind", "Dim 93% / 80% · dimmed");
  await advance(page, 1);
  await outcome(page, "@fjord_morning", "Dim 1% / 80% · kept");
});

test("given berry revealed under the old filter, changing categories dims it again", async ({ page }) => {
  await configure(page, 2, 5);
  await advance(page, 11);
  await tap(page, "@berry_picker");
  expect((await post(page, "@berry_picker")).some(({ text }) => text.includes("shown"))).toBe(true);
  await key(page, "1");
  await key(page, "1");
  const rows = await post(page, "@berry_picker");
  expect(rows.some(({ text }) => text === "not at all 0.97")).toBe(true);
  expect(opacity(rows[1])).toBeCloseTo(0.25, 2);
  expect(rows.some(({ text }) => text.includes("dimmed"))).toBe(true);
});

test("given only somewhat selected, krill at 0.78 strongly is dimmed by the unselected sum", async ({ page }) => {
  await configure(page, 2, 5);
  await advance(page, 8);
  const rows = await post(page, "@krill_kitchen");
  expect(rows.some(({ text }) => text.includes("strongly 0.78"))).toBe(true);
  expect(opacity(rows[1])).toBeCloseTo(0.25, 2);
  expect(rows.some(({ text }) => text.includes("dimmed"))).toBe(true);
});

test("given somewhat selected, comma keeps its filter decision away from the centre", async ({ page }) => {
  await configure(page, 2, 5);
  await advance(page, 12);
  const centre = await post(page, "@comma_notes");
  expect(opacity(centre[1])).toBe(1);
  await advance(page, 1);
  const offcentre = await post(page, "@comma_notes");
  expect(opacity(offcentre[1])).toBe(1);
  expect(offcentre.some(({ text }) => text === "somewhat 0.95")).toBe(true);
});

for (const [question, answers] of ANSWERS.entries()) {
  test(`given question ${question + 1}, every category subset controls every post's rendered pixels and status`, async ({ page }) => {
    test.setTimeout(300000);
    const unfiltered = new Map();
    for (const [author] of POSTS) {
      const pixels = [await contrast(page, (await post(page, author))[1])];
      for (const fraction of MOVEMENT) {
        await shift(page, fraction);
        pixels.push(await contrast(page, (await post(page, author))[1]));
      }
      unfiltered.set(author, pixels);
      await frame(page, 250);
      await advance(page, 1);
    }
    for (let mask = 1; mask < 2 ** answers.length - 1; mask += 1) {
      await configure(page, question, mask);
      for (const [author, distributions] of POSTS) {
        const total = distributions[question].reduce((sum, score, bit) => sum + (mask & (1 << bit) ? score : 0), 0);
        const dimmed = total > 80;
        const label = `Dim ${total}% / 80% · ${dimmed ? "dimmed" : "kept"}`;
        const rows = await outcome(page, author, label);
        const reference = unfiltered.get(author);
        await expectFilteredPixels(page, rows[1], reference[0], dimmed, `${author}, mask ${mask}: central pixels`);
        let previousY = rows[0].y;
        for (const [index, fraction] of MOVEMENT.entries()) {
          await shift(page, fraction);
          const moved = await outcome(page, author, label);
          expect((moved[0].y - previousY) * Math.sign(fraction), "Post actually moves in the requested direction")
            .toBeLessThan(-1);
          previousY = moved[0].y;
          expect(opacity(moved[1]), `${author}, mask ${mask}: opacity while moving`)
            .toBeCloseTo(dimmed ? 0.25 : 1, 2);
          await expectFilteredPixels(page, moved[1], reference[index + 1], dimmed,
            `${author}, mask ${mask}: pixels away from centre`);
        }
        await frame(page, 250);
        await advance(page, 1);
      }
    }
  });

  test(`given question ${question + 1}, selecting every answer or none cannot replace a valid filter`, async ({ page }) => {
    for (const mask of new Set([1, (1 << (answers.length - 1)) - 1])) {
      // Pressing every dim answer tries to select all; pressing every selected one tries to select none.
      for (const selectAll of [true, false]) {
        await configure(page, question, mask);
        for (let bit = 0; bit < answers.length; bit += 1) {
          if (Boolean(mask & (1 << bit)) === selectAll) await key(page, String(bit + 1));
        }
        const count = (await selectedAnswers(page, answers)).length;
        expect(count).toBeGreaterThan(0);
        expect(count).toBeLessThan(answers.length);
      }
    }
  });
}

test("given a revealed post, editing the threshold clears the old reveal override", async ({ page }) => {
  await configure(page, 2, 5);
  await advance(page, 8);
  await outcome(page, "@krill_kitchen", "Dim 88% / 80% · dimmed");
  await tap(page, "@krill_kitchen");
  await outcome(page, "@krill_kitchen", "Dim 88% / 80% · shown");
  await key(page, "]");
  await outcome(page, "@krill_kitchen", "Dim 88% / 85% · dimmed");
  await key(page, "]");
  await outcome(page, "@krill_kitchen", "Dim 88% / 90% · kept");
});

test("given a dim sum equal to the threshold, the post stays visibly kept", async ({ page }) => {
  await configure(page, 0, 1);
  await advance(page, 14);
  await key(page, "]");
  await key(page, "]");
  await key(page, "]");
  const rows = await outcome(page, "@rage_bait_daily", "Dim 95% / 95% · kept");
  expect(opacity(rows[1])).toBe(1);
});

test("given automatic animation and carousel wrap, decisions never interpolate or move between posts", async ({ page }) => {
  await configure(page, 2, 5);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await advance(page, -1);
  await frame(page, 2000);
  await outcome(page, "@harbour_seal", "Dim 98% / 80% · dimmed");
  await advance(page, 1);
  await frame(page, 2000);
  const rows = await outcome(page, "@north_wind", "Dim 99% / 80% · dimmed");
  expect(opacity(rows[1])).toBeCloseTo(0.25, 2);
  await frame(page, 5500);
  const next = await outcome(page, "@fjord_morning", "Dim 98% / 80% · dimmed");
  expect(opacity(next[1])).toBeCloseTo(0.25, 2);
  expect(Math.abs(next[0].y - rows[0].y)).toBeLessThan(1);
});

test("given each question, the editor has a next arrow and no filter captions", async ({ page }, testInfo) => {
  for (let question = 0; question < ANSWERS.length; question += 1) {
    await configure(page, question, 1);
    const labels = (await drawing(page)).map(({ text }) => text);
    expect(labels).not.toContain("Dim if:");
    expect(labels.some((label) => label.startsWith("Dim >"))).toBe(false);
    expect(labels).toContain("→");
    expect(labels).not.toContain("↻");
    for (const button of ["+", "−", "(i)"]) expect(labels).not.toContain(button);
  }
  await page.screenshot({ path: testInfo.outputPath("question-and-answers.png"), fullPage: true });
});

test("given a question change before repaint, stale answer clicks cannot corrupt the new filter", async ({ page }) => {
  await key(page, "Enter");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await tap(page, "yes");
  await tap(page, "not at all");
  const [author, distributions] = POSTS[0];
  const total = distributions[2][0] + distributions[2][2];
  await outcome(page, author, `Dim ${total}% / 80% · dimmed`);
});

test("given a revealed post, mobile reflow preserves its filtering decision", async ({ page }, testInfo) => {
  await configure(page, 2, 5);
  await advance(page, 11);
  await tap(page, "@berry_picker");
  for (const width of [320, 768, 390]) {
    await page.setViewportSize({ width, height: 900 });
    // Viewport resize is delivered by the real browser outside the fake timer
    // queue. Wait for a newly painted layout, not an arbitrary virtual delay.
    await expect.poll(async () => {
      await frame(page);
      return page.locator("#sandbox canvas").evaluate((canvas, expectedWidth) => {
        const label = canvas.drawn.find(({ text }) => text === "Dim 98% / 80% · shown");
        return innerWidth === expectedWidth && canvas.clientWidth === canvas.parentElement.clientWidth
          && label && Math.abs(label.x + label.width - (canvas.clientWidth - 24)) < 1;
      }, width);
    }).toBe(true);
    const rows = await outcome(page, "@berry_picker", "Dim 98% / 80% · shown");
    expect(opacity(rows[1])).toBe(1);
  }
  await page.screenshot({ path: testInfo.outputPath("revealed-mobile.png"), fullPage: true });
});
