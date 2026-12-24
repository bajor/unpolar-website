# unpolar website

The project website of unpolar, served by GitHub Pages at
<https://bajor.github.io/unpolar-website/>. This repository holds only the website.
unpolar's architecture is on GitHub:
<https://github.com/bajor/unpolar-architecture>.

## Rules

The pages in `site/` are HTML and CSS. `site/lang.js` picks the
language and `site/sketch-copy.js` holds the sketch's words. The drawing
scripts run on p5.js:
the sketch `site/sandbox.js` at the top of the page, the progress bar
`site/progress.js`, and `site/tokens.js`, which reads the colours and sizes
both draw with. Pages hold no
form or embed and load nothing from another host: no analytics, and no fonts,
scripts or images from elsewhere; the Content Security Policy every page
carries makes the browser refuse anything else. Put images in `site/` and refer to them with relative
paths, because GitHub Pages serves the site under `/unpolar-website/`. The house
style (one font, at most three font sizes, at most four colours) and its
sources are in [STYLE.md](STYLE.md).

## Languages

`site/index.html` is English and `site/pl.html` is Polish; change both together.
The sketch's words for both are in `site/sketch-copy.js`. `site/lang.js` sends a
visitor from `index.html` to `pl.html` when their browser asks for Polish first
or their time zone is `Europe/Warsaw`; GitHub Pages cannot tell where a request
comes from, and nothing is looked up. The `PL / ENG` switcher's choice wins over
that guess and is kept in `localStorage`.

## Brand assets

`brand/` holds the logo kit as the owner delivered it: the logo and the iOS
app icon set. `site/images/` holds copies of the files the page uses, because
only `site/` is published.

## Vendored code

`site/vendor/p5.min.js` is p5.js 1.11.13, unchanged from the npm package
`p5@1.11.13`, under the LGPL-2.1 in [LICENSE-p5.js.txt](LICENSE-p5.js.txt).
`scripts/check_site.py` pins its SHA-256. To update it:

1. Download the package from npm and compare its SHA-512 with the `integrity`
   value the registry lists; stop if they differ.
2. Copy `lib/p5.min.js` and `license.txt`, and set the new SHA-256 in
   `VENDORED` in `scripts/check_site.py`.
3. Open the page over HTTP and read the browser console: a request the
   policy blocks means the release fetches something on its own. p5.js 2.4.0
   fetches translations from jsDelivr at load, which is why the site uses the
   1.x line.

## Check

`make check` creates `.venv` with the pinned CSS parser of
`requirements.txt`, runs the checks' tests, and checks `site/` with
`scripts/check_site.py` and `scripts/check_style.py`. CI runs the same
command on every pull request and before every deploy.

`make browsers` installs the pinned Playwright Chromium and WebKit with
their system dependencies. `make test` runs `make check` and the real-browser
regressions. Both CI and the staged-tree hook run `make test`, so a canvas
regression blocks publication, not just a static HTML or CSS error.
`PLAYGROUND_URL=https://bajor.github.io/unpolar-website/ npm test` runs the same
browser tests against the deployed site. The three profiles cover desktop
Chromium, mobile WebKit at 390px, and dark mobile WebKit at 320px. This is
WebKit mobile emulation, not a physical iPhone test.

On an unprivileged host a `WEBKIT_EXECUTABLE_PATH` wrapper may start the
same pinned WebKit with user-local runtime libraries; CI uses Playwright's
standard browser installation. No browser or rendering test is skipped.

Run `make hooks` once per clone: the pre-commit hook then runs `make test`
on the staged files and stops a commit that breaks a rule. `make hooks` sets
`core.hooksPath`, so Git no longer runs hooks in `.git/hooks`; if Entire
capture is enabled here later, call its hooks from `.githooks/`.

## Playground filtering regression

The demo holds complete, made-up answer distributions (integer percentages
adding to 100). The selected answers are the ones the reader wants to see;
each question starts with the answers most people would keep (no; calm and
pointed; not at all and somewhat). The demo sums the unselected answers for
one question and dims only above the editable threshold, initially 80%, in 5-point steps from 5 to 95%.
The editor shows the question and its answer controls without filter captions.
Each answer row is horizontally centred.
The right-arrow button selects the next example question; [ and ] adjust
the threshold with a keyboard.
The highest-answer label is not the dim total. Every question keeps a
selected and an unselected answer. A real filter edit clears manual reveal; navigation
and viewport changes preserve it. Filter decisions and status do not depend
on carousel position or movement. One whole card sits at the exact centre
of the canvas. Neighbouring posts fade symmetrically towards the upper and
lower edges. The question and answers overlay the upper fade without a
panel background or text halo. The canvas reserves enough space for every
question, so switching presets keeps its centre fixed. Questions start
below the visible headline and wrap downward; their overlay ignores taps
on the posts beneath it. Exposed neighbouring posts remain tappable.

The questions cover anger (yes/no), tone (calm, pointed, hostile), and
opinion strength (not at all, somewhat, strongly). Calm posts can express strong
opinions; pointed criticism need not try to provoke anger.
The regression suite pins the berry, krill and comma cases, all
14 valid category subsets across all three questions and all 18 posts,
and the 6 invalid empty/full subsets. It drives actual controls, observes
native Canvas2D text/alpha and final glyph pixels, and checks status labels
at the centre and during movement in both directions. It also checks the
threshold boundary, stale reveal, automatic/wrapped navigation and reflow.
Layout regressions check one card at the canvas's geometric centre, the
actual pixels of both symmetric fades, a transparent question overlay,
focus without page scrolling, and a visible headline above wrapped questions.

## Deploy

A push to `main` runs `.github/workflows/deploy.yml`: it runs `make test`,
uploads `site/` and publishes it to GitHub Pages.

## License

[Apache-2.0](LICENSE)
