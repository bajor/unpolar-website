const { test, expect } = require("@playwright/test");
const { open, key, drawing, post, advance, outcome } = require("./canvas");

const title = (page) => page.getByRole("heading", { level: 1 });
const switcher = (page, name) => page.getByRole("link", { name, exact: true });

test.describe("a browser that asks for Polish", () => {
  test.use({ locale: "pl-PL" });

  test("given the default address, the Polish page opens at the same section", async ({ page }) => {
    await page.goto("#privacy");
    await expect(page).toHaveURL(/pl\.html#privacy$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "pl");
  });

  test("given the reader switched to English, later visits stay in English", async ({ page }) => {
    await page.goto("");
    await switcher(page, "EN").click();
    await expect(title(page)).toHaveText("Your own filter, for yourself.");
    await page.goto("");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  });

  test("given blocked storage, the English choice still holds", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, "localStorage", { get: () => { throw new Error("blocked"); } });
    });
    await page.goto("");
    await switcher(page, "EN").click();
    await expect(title(page)).toHaveText("Your own filter, for yourself.");
  });
});

test.describe("an English browser on Warsaw time", () => {
  test.use({ timezoneId: "Europe/Warsaw" });

  test("given the default address, the Polish page opens", async ({ page }) => {
    await page.goto("");
    await expect(title(page)).toHaveText("Twój własny filtr, dla ciebie.");
  });
});

test("given a visitor from elsewhere, the page stays English until they pick Polish", async ({ page }) => {
  await page.goto("");
  await expect(title(page)).toHaveText("Your own filter, for yourself.");
  await switcher(page, "PL").click();
  await expect(title(page)).toHaveText("Twój własny filtr, dla ciebie.");
  await page.goto("");
  await expect(page).toHaveURL(/pl\.html$/);
});

test("given a shared Polish link, a visitor from elsewhere reads it in Polish", async ({ page }) => {
  await page.goto("pl.html");
  await expect(title(page)).toHaveText("Twój własny filtr, dla ciebie.");
});

test("given the Polish demo, tone filtering dims the hostile post and keeps the calm one in Polish", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => localStorage.setItem("unpolar-website-lang", "pl"));
  await open(page);
  await expect(page).toHaveURL(/pl\.html$/);
  await key(page, "Enter");
  await key(page, "Enter");
  await outcome(page, "@north_wind", "Wynik 93% / 80% · przygaszony");
  expect((await post(page, "@north_wind")).some(({ text }) => text === "wrogi 0,93")).toBe(true);
  await advance(page, 1);
  await outcome(page, "@fjord_morning", "Wynik 1% / 80% · widoczny");
  expect((await drawing(page)).some(({ text }) => text === "ostry")).toBe(true);
  expect(errors).toEqual([]);
});

test("given the Polish yes-no question, the T key selects yes", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("unpolar-website-lang", "pl"));
  await open(page);
  await key(page, "Enter");
  await outcome(page, "@north_wind", "Wynik 93% / 80% · przygaszony");
  await key(page, "t");
  await outcome(page, "@north_wind", "Wynik 7% / 80% · widoczny");
});

// Every card is as tall as the longest post, so one long translation pads them all.
async function cardPitch(page) {
  const rows = (await drawing(page)).filter(({ text }) => text.startsWith("@"));
  const [first, second] = [...new Set(rows.map(({ y }) => y))];
  return second - first;
}

async function cardPitchIn(page, lang) {
  await page.evaluate((value) => localStorage.setItem("unpolar-website-lang", value), lang);
  await open(page);
  return cardPitch(page);
}

// iPhone SE, 16, 17, Air and 17 Pro Max widths in portrait.
const PHONE_WIDTHS = [375, 393, 402, 420, 440];

test("given the same viewport, Polish post cards are as tall as English ones", async ({ page }) => {
  await open(page);
  expect(await cardPitchIn(page, "pl")).toBe(await cardPitchIn(page, "en"));
});

test("given a phone in portrait, Polish post cards are as tall as English ones", async ({ page }) => {
  await open(page);
  for (const width of PHONE_WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    expect(await cardPitchIn(page, "pl"), `${width} px wide`).toBe(await cardPitchIn(page, "en"));
  }
});

test("given both demo translations, the longest posts have the same number of characters", async ({ page }) => {
  await open(page);
  const longest = await page.evaluate(() => ["en", "pl"].map((lang) =>
    Math.max(...SKETCH_COPY[lang].posts.map((text) => [...text].length))));
  expect(longest[1], "longest Polish post").toBe(longest[0]);
});
