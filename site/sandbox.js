"use strict";

// An impression of unpolar, not the app. You add a filter, a question in your
// words, pick the answers whose summed probability dims a post, and set a
// threshold. Matching posts frost over; tap one to show it again. The feed is a
// flat picker, as the time picker on iOS without the drum: rows of one height
// that move a tick at a time, by themselves or by a drag, the wheel or the
// arrows, and always stop with one post in the middle; after the last
// post comes the first again. The colours, the
// font and the sizes are the tokens of style.css, so the sketch keeps the house
// style (STYLE.md).
(() => {
  const DEFAULT_THRESHOLD = 80; // integer percentages, as are the demo answers
  const THRESHOLD_STEP = 5;
  const MAX_THRESHOLD = 95;
  const TYPING_MS = 38; // per typed character of the question
  const EASE = 0.14; // share of the remaining way an animation moves each frame
  const FRAME_RATE = 30;
  const PAD = 12;
  const INSET = 12;
  const GAP = 8;
  const RADIUS = 12;
  const LINE = 1.4; // line height, as a multiple of the text size
  const PILL = 2.2; // button height, as a multiple of the note size
  const VISIBLE_POSTS = 3;
  const OVERSCAN_ROWS = 1;
  const EDGE_TRIM_ROWS = 0.5; // crop half a card at each end without moving the axis
  const FADE_STOPS = 32;
  const CONTROL_HALO = 4; // paper behind control glyphs over the fading feed
  const FADED_TEXT = 0.75; // share of a dimmed post's text that fades
  const RIPPLE_MS = 1600;
  const RIPPLE_SPREAD = 10;
  const STEP_MS = 3200; // the feed moves on one row by itself this often
  const SNAP_MS = 200; // once the wheel has stopped this long, the nearest row moves to the middle
  const FLING_MS = 250; // a released drag goes on as far as its speed takes it in this time
  const MAX_FLING = 4; // rows, at most
  const HOLD_MS = 5000; // after the reader's own input it waits this long
  const DRAG_SLOP = 6; // a press that moves less than this, in px, is a tap
  const TRANSPARENT = "rgba(0, 0, 0, 0)"; // the colour browsers give background: none
  // The sketch takes input only while the header is at least this opaque; a
  // fainter sketch still draws, but a finger on it scrolls the page.
  const ACTIVE_OPACITY = 0.5;
  const YES_NO = ["yes", "no"];
  const KEYS = { y: "yes", n: "no" };
  const CHOICE_KEYS = ["1", "2", "3"];
  const DIM_IF = "Dim if:";
  const HOSTILE = "hostile";
  const STRONGLY = "strongly";
  const QUESTIONS = [
    { text: "Is this post trying to make me angry?", answers: YES_NO, dim: "yes" },
    { text: "What tone does this post use?", answers: ["calm", "pointed", HOSTILE], dim: HOSTILE },
    { text: "How strongly does this post push an opinion?", answers: ["not at all", "somewhat", STRONGLY],
      dim: STRONGLY },
  ];
  // Full made-up distributions in each question's answer order. Integer
  // percentages sum to 100, so equality at the threshold is exact.
  // A calm post comes second, so even a narrow canvas shows one that stays.
  // About a minute of steps goes by before the first post comes round again.
  const POSTS = [
    { author: "@north_wind", text: "Only idiots put pineapple on pizza. If you do, unfollow me. Now.",
      answers: [[93, 7], [2, 5, 93], [2, 1, 97]] },
    { author: "@fjord_morning", text: "Sunrise over the ice today. Quiet, cold and very blue.",
      answers: [[3, 97], [97, 2, 1], [96, 2, 2]] },
    { author: "@loud_takes", text: "If you disagree with this policy, do not bother replying. There is nothing to discuss.",
      answers: [[88, 12], [2, 28, 70], [0, 1, 99]] },
    { author: "@indent_notes", text: "I prefer tabs for indentation. If you use spaces, what works better for you?",
      answers: [[4, 96], [96, 3, 1], [3, 96, 1]] },
    { author: "@snow_owl", text: "Cardamom is the best spice for buns. I would choose it over cinnamon every time.",
      answers: [[4, 96], [94, 4, 2], [1, 3, 96]] },
    { author: "@cold_facts", text: "People asking for bike lanes are freeloaders. They should get off the road.",
      answers: [[91, 9], [3, 6, 91], [5, 4, 91]] },
    { author: "@aurora_notes", text: "Green lights over the harbour tonight, for about ten minutes.",
      answers: [[2, 98], [98, 1, 1], [97, 2, 1]] },
    { author: "@hot_take_harald", text: "Another app update, another subscription. A higher price is not a new feature.",
      answers: [[24, 76], [10, 82, 8], [2, 10, 88]] },
    { author: "@krill_kitchen", text: "That proposal ignores the rent increase entirely. Calling it affordable is a stretch.",
      answers: [[18, 82], [12, 84, 4], [10, 12, 78]] },
    { author: "@ice_shelf", text: "The library has a new reading corner by the window. Bring a blanket.",
      answers: [[3, 97], [97, 2, 1], [98, 1, 1]] },
    { author: "@winter_only", text: "Anyone defending these service cuts is a clown. Try living without the bus.",
      answers: [[89, 11], [3, 8, 89], [4, 3, 93]] },
    { author: "@berry_picker", text: "Cloudberries are finally ripe. Jam this weekend if the weather holds.",
      answers: [[3, 97], [97, 2, 1], [97, 2, 1]] },
    { author: "@comma_notes", text: "I use the Oxford comma to make lists clearer. When do you find a list reads better without it?",
      answers: [[4, 96], [96, 3, 1], [3, 95, 2]] },
    { author: "@polar_dad", text: "Fixed the sled with a bit of rope. The kids say it is faster now.",
      answers: [[2, 98], [98, 1, 1], [96, 3, 1]] },
    { author: "@rage_bait_daily", text: "Only a fool would trust that announcement. Stop making excuses for them.",
      answers: [[95, 5], [1, 4, 95], [2, 1, 97]] },
    { author: "@tundra_runner", text: "Ran 10k at minus 15. Eyelashes froze, mood excellent.",
      answers: [[4, 96], [96, 3, 1], [98, 1, 1]] },
    { author: "@dark_mode_or_die", text: "The new light theme gives me a headache. Please bring back the old dark mode.",
      answers: [[12, 88], [20, 77, 3], [7, 4, 89]] },
    { author: "@harbour_seal", text: "Fish soup at the market stall again. Same table, same view.",
      answers: [[3, 97], [97, 2, 1], [96, 2, 2]] },
  ];
  const LABEL = "A sketch of unpolar with made-up posts that move on by themselves. Press Enter to "
    + "add a filter or change its question. Press 1, 2 or 3 to toggle answers in order, or Y or N for "
    + "yes or no. Use the up and down arrows to move through posts, and Escape to remove the filter. "
    + "Click a dimmed post to show it. Use [ and ] to adjust the dim-total threshold. "
    + "Keep at least one dim answer and one non-dim answer.";

  const container = document.getElementById("sandbox");
  const header = document.querySelector("header");
  const sheet = document.querySelector(".sheet");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const darkMode = matchMedia("(prefers-color-scheme: dark)");
  const state = {
    open: false,
    question: 0,
    typingStart: 0,
    selected: new Set(),
    threshold: DEFAULT_THRESHOLD,
    posts: POSTS.map((post) => ({ ...post, revealed: false })),
    hits: [],
    // The row in the middle, in rows: row k shows post k modulo the posts, so
    // the feed has no end. A whole number when the feed stands still.
    scroll: 0,
    target: 0, // the row the feed is moving to
    nextStep: STEP_MS,
    snapAt: null, // when the nearest row moves to the middle after the wheel
    active: true, // whether the sketch takes input (pauseWhenHidden)
    drag: null,
    dragged: false,
    layout: null,
    layoutKey: "",
    minimumHeight: 0,
  };
  const { readTheme, tint } = tokens;
  let theme;

  // p5 1.x quotes a font value that holds a space, which turns a list into one
  // unknown name; so the canvas gets the token's list without the names that
  // hold one. -apple-system comes first, so Apple devices see the same font.
  function canvasFont(list) {
    return list.split(",").map((name) => name.trim()).filter((name) => !/\s/.test(name)).join(",");
  }

  function ease() {
    return reduceMotion.matches ? 1 : EASE;
  }

  function pillHeight(size = theme.note) {
    return size * PILL;
  }

  // Actions.

  function typed(p) {
    return reduceMotion.matches ? Infinity : Math.floor((p.millis() - state.typingStart) / TYPING_MS);
  }

  function questionShown(p) {
    return typed(p) >= QUESTIONS[state.question].text.length;
  }

  function ask(p, question) {
    state.open = true;
    state.question = question;
    state.typingStart = p.millis();
    state.selected = new Set([QUESTIONS[question].dim]);
    state.threshold = DEFAULT_THRESHOLD;
    resetReveals();
    fitCanvas(p);
  }

  function nextQuestion(p) {
    ask(p, state.open ? (state.question + 1) % QUESTIONS.length : 0);
  }

  function removeFilter(p) {
    state.open = false;
    state.selected.clear();
    resetReveals();
    fitCanvas(p);
  }

  function resetReveals() {
    state.posts.forEach((post) => { post.revealed = false; });
  }

  function toggle(p, answer) {
    const answers = QUESTIONS[state.question].answers;
    if (!state.open || !questionShown(p) || !answers.includes(answer)) {
      return;
    }
    if (answers.length === 2) {
      if (state.selected.has(answer)) return;
      state.selected = new Set([answer]);
    } else if (state.selected.has(answer) && state.selected.size > 1) {
      state.selected.delete(answer);
    } else if (!state.selected.has(answer) && state.selected.size < answers.length - 1) {
      state.selected.add(answer);
    } else {
      return;
    }
    resetReveals();
  }

  function adjustThreshold(p, by) {
    if (!state.open || !questionShown(p)) return;
    const next = Math.max(THRESHOLD_STEP, Math.min(MAX_THRESHOLD, state.threshold + by));
    if (next === state.threshold) return;
    state.threshold = next;
    resetReveals();
  }

  function dimTotal(post) {
    const answers = QUESTIONS[state.question].answers;
    return post.answers[state.question].reduce((sum, chance, index) =>
      sum + (state.selected.has(answers[index]) ? chance : 0), 0);
  }

  function matches(post) {
    return state.open && dimTotal(post) > state.threshold;
  }

  // The reader's own input stops the steps for a while.
  function hold(p) {
    state.nextStep = p.millis() + HOLD_MS;
  }

  // The wheel moves the feed freely; once it stops, the nearest row snaps in.
  function wheelFeed(p, px) {
    state.target += px / feedLayout(p).pitch;
    state.snapAt = p.millis() + SNAP_MS;
    hold(p);
  }

  // A tick on (by 1) or back (by -1) from the row the feed is moving to.
  function tick(p, by) {
    state.target = Math.round(state.target) + by;
    hold(p);
  }

  // The feed ticks on by itself, unless motion is reduced, and eases to its row.
  function moveFeed(p) {
    const now = p.millis();
    if (!reduceMotion.matches && now >= state.nextStep) {
      state.target = Math.round(state.target) + 1;
      state.nextStep = now + STEP_MS;
    }
    if (state.snapAt !== null && now >= state.snapAt) {
      state.target = Math.round(state.target);
      state.snapAt = null;
    }
    state.scroll += (state.target - state.scroll) * ease();
  }

  // Drawing.

  function wrap(p, text, width) {
    const lines = [];
    let line = "";
    for (const word of text.split(" ")) {
      const longer = line ? `${line} ${word}` : word;
      if (line && p.textWidth(longer) > width) {
        lines.push(line);
        line = word;
      } else {
        line = longer;
      }
    }
    return [...lines, line];
  }

  function pillWidth(p, label, size = theme.note) {
    p.textSize(size);
    p.textStyle(p.BOLD);
    return p.textWidth(label) + pillHeight(size);
  }

  function pill(p, label, x, y, filled, action, size = theme.note) {
    const width = pillWidth(p, label, size);
    const height = pillHeight(size);
    p.strokeWeight(1.5);
    p.stroke(theme.accent);
    p.fill(filled ? theme.accent : theme.paper);
    p.rect(x, y, width, height, height / 2);
    p.noStroke();
    p.fill(filled ? theme.paper : theme.accent);
    p.textAlign(p.CENTER, p.CENTER);
    p.text(label, x + width / 2, y + height / 2);
    p.textAlign(p.LEFT, p.TOP);
    p.textStyle(p.NORMAL);
    state.hits.push({ x, y, width, height, action });
  }

  function drawAddButton(p, top) {
    const height = pillHeight(theme.text);
    const phase = reduceMotion.matches ? 1 : (p.millis() % RIPPLE_MS) / RIPPLE_MS;
    const grow = phase * RIPPLE_SPREAD;
    const width = pillWidth(p, "+ Add filter", theme.text);
    p.noFill();
    p.strokeWeight(2);
    p.stroke(tint(p, theme.accent, 160 * (1 - phase)));
    p.rect(PAD - grow, top - grow, width + 2 * grow, height + 2 * grow, height / 2 + grow);
    pill(p, "+ Add filter", PAD, top, true, () => nextQuestion(p), theme.text);
    const hint = "Try it out.";
    p.textSize(theme.note);
    p.textStyle(p.NORMAL);
    p.stroke(theme.paper);
    p.strokeWeight(CONTROL_HALO);
    p.fill(theme.muted);
    p.textAlign(p.LEFT, p.CENTER);
    if (PAD + width + 2 * GAP + p.textWidth(hint) < p.width - PAD) {
      p.text(hint, PAD + width + 2 * GAP, top + height / 2);
    } else {
      p.text(hint, PAD, top + height + PAD + theme.note * LINE / 2);
    }
    p.textAlign(p.LEFT, p.TOP);
    p.noStroke();
  }

  // The question wraps clear of the ↻ and × buttons drawQuestion puts beside it.
  function questionLines(p, question) {
    const buttons = pillWidth(p, "↻") + pillWidth(p, "×") + 2 * GAP;
    p.textSize(theme.text);
    p.textStyle(p.BOLD);
    const lines = wrap(p, question, p.width - 2 * PAD - buttons);
    p.textStyle(p.NORMAL);
    return lines;
  }

  function choiceLayout(p, answers, rowGap = GAP) {
    p.textSize(theme.note);
    p.textStyle(p.NORMAL);
    let x = PAD + p.textWidth(DIM_IF) + GAP;
    let y = 0;
    return answers.map((answer) => {
      const width = pillWidth(p, answer);
      if (x + width > p.width - PAD && x > PAD) {
        x = PAD;
        y += pillHeight() + rowGap;
      }
      const position = { answer, x, y };
      x += width + GAP;
      return position;
    });
  }

  // Keep the shipped axis reference; the visible controls are measured separately.
  function barHeight(p) {
    const questions = Math.max(...QUESTIONS.map(({ text, answers }) => {
      const lines = questionLines(p, text).length;
      return lines * theme.text * LINE + PAD / 2 + choiceLayout(p, answers).at(-1).y + pillHeight();
    }));
    return questions + GAP + pillHeight();
  }

  function controlHeight(p) {
    const { text, answers } = QUESTIONS[state.question];
    const lines = questionLines(p, text).length;
    const choices = choiceLayout(p, answers, GAP / 2);
    return lines * theme.text * LINE + PAD / 2 + choices.at(-1).y
      + pillHeight() + GAP / 2 + theme.note * LINE;
  }

  function drawQuestionBackdrop(p, top) {
    const bottom = top + controlHeight(p);
    const edge = bottom + PAD;
    const context = p.drawingContext;
    const fade = context.createLinearGradient(0, bottom, 0, edge);
    fade.addColorStop(0, theme.paper);
    fade.addColorStop(1, tint(p, theme.paper, 0).toString());
    context.save();
    context.fillStyle = fade;
    context.fillRect(0, 0, p.width, edge);
    context.restore();
    // Only exposed parts of posts remain tappable below the editor.
    state.hits = state.hits.flatMap((hit) => {
      const y = Math.max(hit.y, edge);
      const height = hit.y + hit.height - y;
      return height > 0 ? [{ ...hit, y, height }] : [];
    });
  }

  function drawQuestion(p, top) {
    const { text, answers } = QUESTIONS[state.question];
    const lines = questionLines(p, text);
    const lineHeight = theme.text * LINE;
    let left = typed(p);
    let caret = null;
    p.textSize(theme.text);
    p.textStyle(p.BOLD);
    p.stroke(theme.paper);
    p.strokeWeight(CONTROL_HALO);
    p.fill(theme.ink);
    lines.forEach((line, index) => {
      const shown = line.slice(0, Math.max(0, left));
      p.text(shown, PAD, top + index * lineHeight);
      if (left >= 0 && left <= line.length) {
        caret = { x: PAD + p.textWidth(shown), y: top + index * lineHeight };
      }
      left -= line.length + 1;
    });
    p.textStyle(p.NORMAL);
    p.noStroke();
    if (caret && !questionShown(p)) {
      p.fill(theme.accent);
      p.rect(caret.x + 2, caret.y + 2, 2, theme.text);
    }
    const remove = p.width - PAD - pillWidth(p, "×");
    pill(p, "×", remove, top, false, () => removeFilter(p));
    pill(p, "↻", remove - GAP - pillWidth(p, "↻"), top, false, () => nextQuestion(p));
    if (questionShown(p)) {
      drawChoices(p, answers, top + lines.length * lineHeight + PAD / 2);
    }
  }

  function drawChoices(p, answers, top) {
    const choices = choiceLayout(p, answers, GAP / 2);
    p.textStyle(p.NORMAL);
    p.stroke(theme.paper);
    p.strokeWeight(CONTROL_HALO);
    p.fill(theme.muted);
    p.textAlign(p.LEFT, p.CENTER);
    p.text(DIM_IF, PAD, top + pillHeight() / 2);
    p.textAlign(p.LEFT, p.TOP);
    p.noStroke();
    for (const { answer, x, y } of choices) {
      pill(p, answer, x, top + y, state.selected.has(answer), () => toggle(p, answer));
    }
    drawThreshold(p, top + choices.at(-1).y + pillHeight() + GAP / 2);
  }

  function drawThreshold(p, top) {
    p.stroke(theme.paper);
    p.strokeWeight(CONTROL_HALO);
    p.fill(theme.muted);
    p.textStyle(p.NORMAL);
    p.textAlign(p.LEFT, p.TOP);
    p.text(`Dim > ${state.threshold}%`, PAD, top);
    p.noStroke();
  }

  function frost(p, dim, box) {
    if (!dim) {
      return;
    }
    p.noStroke();
    p.fill(tint(p, theme.paper, 170 * dim));
    p.rect(box.x, box.y, box.width, box.height, RADIUS);
  }

  function verdictScore(post, question) {
    const scores = post.answers[question];
    const chance = Math.max(...scores);
    return `${QUESTIONS[question].answers[scores.indexOf(chance)]} ${(chance / 100).toFixed(2)}`;
  }

  function verdictLayout(p, width) {
    p.textStyle(p.BOLD);
    const authorWidth = Math.max(...state.posts.map((post) => p.textWidth(post.author)));
    p.textStyle(p.NORMAL);
    const scoreWidth = Math.max(...state.posts.flatMap((post) =>
      post.answers.map((_, question) => p.textWidth(verdictScore(post, question)))));
    const besideAuthor = width - authorWidth - GAP;
    return { below: besideAuthor < scoreWidth };
  }

  function verdict(p, post, box, layout) {
    if (!state.open || !questionShown(p)) {
      return;
    }
    p.textSize(theme.note);
    const score = verdictScore(post, state.question);
    const status = matches(post) ? (post.revealed ? "shown" : "dimmed") : "kept";
    const bottom = box.y + box.height - INSET - theme.note * LINE;
    const y = layout.below ? bottom - theme.note * LINE : box.y + INSET;
    p.noStroke();
    p.fill(theme.muted);
    p.textAlign(p.RIGHT, p.TOP);
    p.text(score, box.x + box.width - INSET, y);
    p.text(`Dim ${dimTotal(post)}% / ${state.threshold}% · ${status}`, box.x + box.width - INSET, bottom);
    p.textAlign(p.LEFT, p.TOP);
  }

  // The picker at the canvas's size: each post's lines, one row height for all,
  // as tall as the longest post, the bar's lower edge and the window's middle.
  // Measured again when the canvas or the text size changes.
  function feedLayout(p) {
    const key = `${p.width} ${state.minimumHeight} ${theme.note}`;
    if (state.layoutKey !== key) {
      const edge = PAD + barHeight(p) + PAD / 2;
      p.textSize(theme.note);
      const width = p.width - 2 * PAD - 2 * INSET;
      const result = verdictLayout(p, width);
      const lines = state.posts.map((post) => wrap(p, post.text, width));
      const bodyLines = Math.max(...lines.map((each) => each.length));
      const row = 2 * INSET + theme.note * LINE * (2 + bodyLines + Number(result.below));
      const pitch = row + GAP;
      const axis = (edge + Math.ceil(Math.max(state.minimumHeight, edge + row + 2 * GAP))) / 2;
      const half = (VISIBLE_POSTS * row + (VISIBLE_POSTS - 1) * GAP) / 2;
      const bleed = Math.max(0, half + OVERSCAN_ROWS * pitch - axis);
      const middle = axis + bleed;
      const clearTop = middle - half;
      const clearBottom = middle + half;
      const fadeTop = EDGE_TRIM_ROWS * row;
      const controlsTop = PAD + bleed;
      state.layout = { lines, row, pitch, middle, result, bleed, clearTop, clearBottom,
        controlsTop, fadeTop, height: 2 * middle - fadeTop };
      state.layoutKey = key;
    }
    return state.layout;
  }

  // A tap on the row in the middle shows or dims its post; on another row it
  // moves that row to the middle.
  function rowAction(p, row, post) {
    if (Math.abs(row - state.scroll) >= 0.5) {
      return () => tick(p, row - Math.round(state.target));
    }
    return matches(post) ? () => { post.revealed = !post.revealed; } : null;
  }

  function drawPost(p, row, y) {
    const { lines, row: height, clearTop, clearBottom, result } = feedLayout(p);
    const index = ((row % state.posts.length) + state.posts.length) % state.posts.length;
    const post = state.posts[index];
    const dim = matches(post) && !post.revealed ? 1 : 0;
    const box = { x: PAD, y, width: p.width - 2 * PAD, height };
    const lineHeight = theme.note * LINE;
    p.textSize(theme.note);
    p.stroke(tint(p, theme.accent, 70));
    p.strokeWeight(1);
    p.fill(tint(p, theme.accent, 14));
    p.rect(box.x, box.y, box.width, box.height, RADIUS);
    const alpha = 255 * (1 - FADED_TEXT * dim);
    p.noStroke();
    p.textStyle(p.BOLD);
    p.fill(tint(p, theme.muted, alpha));
    p.text(post.author, box.x + INSET, y + INSET);
    p.textStyle(p.NORMAL);
    p.fill(tint(p, theme.ink, alpha));
    lines[index].forEach((line, at) => p.text(line, box.x + INSET, y + INSET + lineHeight * (at + 1)));
    frost(p, dim, box);
    verdict(p, post, box, result);
    const top = Math.max(y, clearTop);
    const bottom = Math.min(y + height, clearBottom);
    const action = rowAction(p, row, post);
    if (action && top < bottom) {
      state.hits.push({ ...box, y: top, height: bottom - top, action });
    }
  }

  // The rows the window shows, around the row in the middle.
  function drawFeed(p) {
    const { row, pitch, middle } = feedLayout(p);
    const first = Math.floor(state.scroll - middle / pitch) - 1;
    const last = Math.ceil(state.scroll + (p.height - middle) / pitch) + 1;
    for (let at = first; at <= last; at += 1) {
      drawPost(p, at, middle - row / 2 + (at - state.scroll) * pitch);
    }
  }

  // This window mask leaves all three central cards untouched by edge decoration.
  function fadeEdges(p) {
    const { clearTop, clearBottom, fadeTop, height } = feedLayout(p);
    const context = p.drawingContext;
    const mask = context.createLinearGradient(0, fadeTop, 0, height);
    const span = height - fadeTop;
    for (let step = 0; step <= FADE_STOPS; step += 1) {
      const t = step / FADE_STOPS;
      const alpha = (t * t * (3 - 2 * t)) ** 2;
      const color = tint(p, theme.paper, 255 * alpha).toString();
      mask.addColorStop(t * (clearTop - fadeTop) / span, color);
      mask.addColorStop(1 - t * (height - clearBottom) / span, color);
    }
    context.save();
    context.globalCompositeOperation = "destination-in";
    context.fillStyle = mask;
    context.fillRect(0, 0, p.width, p.height);
    context.restore();
  }

  function draw(p) {
    p.clear();
    state.hits = [];
    moveFeed(p);
    drawFeed(p);
    fadeEdges(p);
    const top = feedLayout(p).controlsTop;
    if (state.open) {
      drawQuestionBackdrop(p, top);
      drawQuestion(p, top);
    } else {
      drawAddButton(p, top);
    }
  }

  // Input and lifecycle.

  function fitCanvas(p) {
    state.hits = [];
    const width = container.clientWidth;
    state.minimumHeight = parseFloat(getComputedStyle(container).minHeight);
    p.resizeCanvas(width, state.minimumHeight, true);
    const layout = feedLayout(p);
    p.resizeCanvas(width, Math.ceil(layout.height), true);
    p.canvas.style.top = `${-layout.bleed}px`;
    container.style.marginBottom = `${-layout.bleed}px`;
  }

  function hitAt(event, canvas) {
    const box = canvas.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    return state.hits.findLast((hit) => x >= hit.x && x <= hit.x + hit.width && y >= hit.y && y <= hit.y + hit.height);
  }

  // A hidden or faint sketch takes no input (pauseWhenHidden).
  function onKey(p, event) {
    if (event.ctrlKey || event.metaKey || event.altKey || !state.active) {
      return;
    }
    const answers = QUESTIONS[state.question].answers;
    const key = event.key.toLowerCase();
    const answer = KEYS[key] ?? answers[CHOICE_KEYS.indexOf(key)];
    if (event.key === "Enter" || event.key === " ") {
      nextQuestion(p);
    } else if (event.key === "Escape") {
      removeFilter(p);
    } else if (event.key === "[" || event.key === "]") {
      adjustThreshold(p, event.key === "[" ? -THRESHOLD_STEP : THRESHOLD_STEP);
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      tick(p, event.key === "ArrowDown" ? 1 : -1);
    } else if (answers.includes(answer)) {
      toggle(p, answer);
    } else {
      return;
    }
    hold(p);
    event.preventDefault();
  }

  // Drawing stops while the sketch cannot be seen: the header has faded out
  // (style.css), the sheet covers it with its background or it is scrolled away.
  // Where the header fades, the sheet has no background and covers nothing.
  function pauseWhenHidden(p) {
    const box = p.canvas.getBoundingClientRect();
    const covered = sheet.getBoundingClientRect().top <= box.top
      && getComputedStyle(sheet).backgroundColor !== TRANSPARENT;
    const opacity = Number(getComputedStyle(header).opacity);
    const hidden = box.bottom <= 0 || covered || opacity === 0;
    if (hidden && p.isLooping()) {
      p.noLoop();
    } else if (!hidden && !p.isLooping()) {
      p.loop();
    }
    state.active = !hidden && opacity >= ACTIVE_OPACITY;
    // A finger on the active sketch drags the feed; on a faint or hidden one, the page.
    p.canvas.style.touchAction = state.active ? "pinch-zoom" : "auto";
  }

  // A press that moves drags the feed, and one that does not is a tap.
  function startDrag(event) {
    const drag = { y: event.clientY, scroll: state.scroll, moved: false, at: event.timeStamp, speed: 0 };
    state.drag = state.active ? drag : null;
    state.dragged = false;
  }

  // The rows follow the finger; speed is in rows per ms.
  function dragTo(p, event) {
    const drag = state.drag;
    if (!drag || (!drag.moved && Math.abs(event.clientY - drag.y) <= DRAG_SLOP)) {
      return;
    }
    const scroll = drag.scroll + (drag.y - event.clientY) / feedLayout(p).pitch;
    drag.speed = (scroll - state.scroll) / Math.max(1, event.timeStamp - drag.at);
    drag.at = event.timeStamp;
    drag.moved = true;
    state.scroll = state.target = scroll;
    hold(p);
  }

  // Let go, the feed flings on as far as its speed takes it in FLING_MS, unless
  // the finger stood still first, and stops on the nearest row.
  function endDrag(event) {
    state.dragged = Boolean(state.drag?.moved);
    if (state.dragged) {
      const speed = event.timeStamp - state.drag.at > FLING_MS / 2 ? 0 : state.drag.speed;
      state.target = Math.round(state.scroll + Math.max(-MAX_FLING, Math.min(MAX_FLING, speed * FLING_MS)));
    }
    state.drag = null;
  }

  function listenPointer(p, canvas) {
    canvas.addEventListener("pointerdown", (event) => {
      // Browsers can retain :focus-visible when an already-focused canvas is tapped.
      canvas.classList.add("pointer-focus");
      if (state.active) canvas.focus({ preventScroll: true });
      startDrag(event);
      canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener("pointermove", (event) => {
      canvas.style.cursor = state.active && hitAt(event, canvas) ? "pointer" : "default";
      dragTo(p, event);
    });
    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);
    canvas.addEventListener("click", (event) => {
      if (state.active && !state.dragged) {
        hitAt(event, canvas)?.action();
        hold(p);
      }
    });
  }

  // The wheel moves the feed only once the sketch has focus, so that the page
  // still scrolls under a pointer that merely rests on the sketch.
  function listenWheel(p, canvas) {
    canvas.addEventListener("wheel", (event) => {
      if (state.active && document.activeElement === canvas) {
        event.preventDefault();
        wheelFeed(p, event.deltaY * [1, theme.note * LINE, p.height][event.deltaMode]);
      }
    }, { passive: false });
  }

  function listen(p) {
    const canvas = p.canvas;
    canvas.tabIndex = 0;
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", LABEL);
    listenPointer(p, canvas);
    listenWheel(p, canvas);
    // The sticky header never leaves the window, so the browser does not scroll
    // to a faded or covered sketch that takes focus; the sketch does.
    canvas.addEventListener("focus", () => {
      if (canvas.classList.contains("pointer-focus") || !canvas.matches(":focus-visible")) return;
      requestAnimationFrame(() => {
        scrollTo({ top: 0 });
        pauseWhenHidden(p);
      });
    });
    canvas.addEventListener("blur", () => canvas.classList.remove("pointer-focus"));
    canvas.addEventListener("keydown", (event) => {
      canvas.classList.remove("pointer-focus");
      onKey(p, event);
    });
    darkMode.addEventListener("change", () => { theme = readTheme(); });
    // The fade follows the scroll only once the browser updates its animations,
    // after the scroll event and before the next animation frame.
    addEventListener("scroll", () => requestAnimationFrame(() => pauseWhenHidden(p)), { passive: true });
    pauseWhenHidden(p);
  }

  new p5((p) => {
    p.setup = () => {
      container.replaceChildren();
      theme = readTheme();
      p.createCanvas(container.clientWidth, container.clientHeight);
      p.frameRate(FRAME_RATE);
      p.textFont(canvasFont(theme.font));
      p.textAlign(p.LEFT, p.TOP);
      fitCanvas(p);
      listen(p);
    };
    p.draw = () => draw(p);
    // Showing or hiding a phone's address bar resizes the window, not the sketch.
    p.windowResized = () => {
      pauseWhenHidden(p);
      if (container.clientWidth === p.width) {
        return;
      }
      fitCanvas(p);
    };
  }, container);
})();
