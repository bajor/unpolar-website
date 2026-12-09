const { expect } = require("@playwright/test");
const { ANSWERS } = require("./cases");

// Observe real Canvas2D rendering, including final pixels. Never replace the
// renderer, expose the sketch's state, or call its private policy functions.
async function open(page) {
  await page.clock.install();
  await page.addInitScript(() => {
    const clear = CanvasRenderingContext2D.prototype.clearRect;
    CanvasRenderingContext2D.prototype.clearRect = function (...args) {
      this.canvas.drawn = [];
      return clear.apply(this, args);
    };
    const fillText = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (text, x, y, ...rest) {
      const width = this.measureText(text).width;
      const left = this.textAlign === "right" ? x - width : this.textAlign === "center" ? x - width / 2 : x;
      (this.canvas.drawn ??= []).push({ text: String(text), x: left, y, width,
        fill: this.fillStyle, alpha: this.globalAlpha });
      return fillText.call(this, text, x, y, ...rest);
    };
  });
  await page.goto("");
  await page.locator("#sandbox canvas").waitFor();
  await page.clock.pauseAt(new Date(Date.now() + 1000));
  await page.locator("#sandbox canvas").focus();
  await frame(page);
}

async function frame(page, milliseconds = 50) {
  await page.clock.runFor(milliseconds);
}

async function key(page, value, milliseconds) {
  await page.keyboard.press(value);
  await frame(page, milliseconds);
}

async function drawing(page) {
  return page.locator("#sandbox canvas").evaluate((canvas) => canvas.drawn);
}

async function post(page, author) {
  const rows = await drawing(page);
  const first = rows.findIndex(({ text }) => text === author);
  expect(first, `Rendered post ${author}`).toBeGreaterThanOrEqual(0);
  const last = rows.findIndex(({ text }, index) => index > first && text.startsWith("@"));
  return rows.slice(first, last < 0 ? undefined : last);
}

async function tap(page, label, author) {
  const rows = author ? await post(page, author) : await drawing(page);
  const item = rows.find(({ text }) => text === label);
  expect(item, `Rendered control ${label}`).toBeTruthy();
  const box = await page.locator("#sandbox canvas").boundingBox();
  const x = box.x + item.x + item.width / 2;
  const y = box.y + item.y + 2;
  if (await page.evaluate(() => matchMedia("(pointer: coarse)").matches)) {
    await page.touchscreen.tap(x, y);
  } else {
    await page.mouse.click(x, y);
  }
  await frame(page);
}

// Composite actual glyph pixels onto the site's paper, then measure contrast
// against the adjacent card. A CSS opacity check alone cannot see canvas fades.
async function contrast(page, line) {
  return page.locator("#sandbox canvas").evaluate((canvas, { x, y, width }) => {
    const context = canvas.getContext("2d");
    const scale = canvas.width / canvas.clientWidth;
    const image = context.getImageData(Math.floor((x - 3) * scale), Math.floor(y * scale),
      Math.ceil((width + 3) * scale), Math.ceil(18 * scale));
    const paper = getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g).slice(0, 3).map(Number);
    const composite = (at, channel) => image.data[at + channel] * image.data[at + 3] / 255
      + paper[channel] * (1 - image.data[at + 3] / 255);
    let total = 0;
    for (let at = 0; at < image.data.length; at += 4) {
      for (let channel = 0; channel < 3; channel += 1) {
        total += Math.abs(composite(at, channel) - composite(0, channel));
      }
    }
    return total;
  }, line);
}

// dimMask holds the answers that dim; the sketch selects the others, the answers to see.
async function configure(page, question, dimMask) {
  await key(page, "Escape");
  for (let at = 0; at <= question; at += 1) await key(page, "Enter");
  const answers = ANSWERS[question];
  const mask = (2 ** answers.length - 1) ^ dimMask;
  const paper = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--color-paper").trim());
  const selected = new Set((await drawing(page)).filter(({ text, fill }) => answers.includes(text) && fill === paper)
    .map(({ text }) => answers.indexOf(text)));
  for (let bit = 0; bit < answers.length; bit += 1) {
    if (!(mask & (1 << bit)) || selected.has(bit)) continue;
    if (selected.size === answers.length - 1) {
      const drop = [...selected].find((each) => !(mask & (1 << each)));
      await key(page, String(drop + 1));
      selected.delete(drop);
    }
    await key(page, String(bit + 1));
    if (answers.length === 2) selected.clear();
    selected.add(bit);
  }
  for (const bit of selected) {
    if (!(mask & (1 << bit))) await key(page, String(bit + 1));
  }
}

function opacity(line) {
  return line.alpha * (line.fill.startsWith("rgba") ? Number(line.fill.match(/[\d.]+/g)[3]) : 1);
}

async function advance(page, rows) {
  for (let at = 0; at < Math.abs(rows); at += 1) await key(page, rows > 0 ? "ArrowDown" : "ArrowUp");
}

async function shift(page, fraction) {
  const authors = (await drawing(page)).filter(({ text }) => text.startsWith("@"));
  const pitch = authors[1].y - authors[0].y;
  await page.locator("#sandbox canvas").dispatchEvent("wheel", { deltaY: fraction * pitch, deltaMode: 0 });
  await frame(page, 50);
}

async function outcome(page, author, label) {
  const rows = await post(page, author);
  const verdict = rows.find(({ text }) => text === label);
  expect(verdict, `${author}: ${label}`).toBeTruthy();
  const { width, opacity } = await page.locator("#sandbox canvas").evaluate((canvas) => {
    let opacity = 1;
    for (let node = canvas; node; node = node.parentElement) {
      opacity *= Number(getComputedStyle(node).opacity);
    }
    return { width: canvas.clientWidth, opacity };
  });
  expect(opacity, "CSS ancestors must not mask canvas filtering").toBe(1);
  expect(verdict.x).toBeGreaterThanOrEqual(12);
  expect(verdict.x + verdict.width).toBeLessThanOrEqual(width - 12 + 0.1);
  return rows;
}

module.exports = { open, frame, key, drawing, post, tap, contrast, configure, opacity, advance, shift, outcome };
