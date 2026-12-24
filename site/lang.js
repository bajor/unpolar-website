"use strict";

// Picks the page's language. index.html (English) is the address people get, so
// a visitor who seems to be in Poland is sent from it to pl.html: their browser
// asks for Polish first, or their clock is Warsaw's. Both are read on the device;
// nothing is looked up or sent. The switcher's ?lang= is the reader's own choice,
// kept for later visits and always ahead of the guess.
(() => {
  const PARAMETER = "lang";
  // localStorage is shared by every page of the host, so the name says whose it is.
  const KEY = "unpolar-website-lang";
  const POLISH_PAGE = "pl.html";
  const POLISH_TIME_ZONE = "Europe/Warsaw";

  const known = (language) => (language === "en" || language === "pl" ? language : null);

  // Storage can be blocked; the choice then lasts only as long as the address.
  function stored(value) {
    try {
      if (value) localStorage.setItem(KEY, value);
      return known(localStorage.getItem(KEY));
    } catch {
      return null;
    }
  }

  function seemsPolish() {
    return /^pl\b/i.test(navigator.language)
      || Intl.DateTimeFormat().resolvedOptions().timeZone === POLISH_TIME_ZONE;
  }

  const asked = known(new URLSearchParams(location.search).get(PARAMETER));
  const choice = asked ? stored(asked) ?? asked : stored();
  const wanted = choice ?? (seemsPolish() ? "pl" : "en");
  if (document.documentElement.lang === "en" && wanted === "pl") {
    location.replace(POLISH_PAGE + location.hash);
  }
})();
