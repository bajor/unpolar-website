"use strict";

// Every word the sketch draws, by the page's language; sandbox.js holds the
// made-up answers, in the same post order.
const SKETCH_COPY = {
  en: {
    questions: [
      { text: "Is this post trying to make me angry?", answers: ["yes", "no"], keep: ["no"] },
      { text: "What tone does this post use?", answers: ["calm", "pointed", "hostile"],
        keep: ["calm", "pointed"] },
      { text: "How strongly does this post push an opinion?", answers: ["not at all", "somewhat", "strongly"],
        keep: ["not at all", "somewhat"] },
    ],
    keys: { y: "yes", n: "no" },
    addFilter: "+ Add filter",
    hint: "Try it out.",
    number: (value) => value.toFixed(2),
    verdict: (total, threshold, status) => `Dim ${total}% / ${threshold}% · ${status}`,
    label: "A sketch of unpolar with made-up posts that move on by themselves. Press Enter to "
      + "add a filter or change its question. Press 1, 2 or 3 to toggle answers in order, or Y or N for "
      + "yes or no. Use the up and down arrows to move through posts, and Escape to remove the filter. "
      + "Click a dimmed post to show it. Use [ and ] to adjust the dim-total threshold. "
      + "Selected answers are the ones you see; the others dim a post. "
      + "Keep at least one answer selected and one not.",
    posts: [
      "Only idiots put pineapple on pizza. If you do, unfollow me. Now.",
      "Sunrise over the ice today. Quiet, cold and very blue.",
      "If you disagree with this policy, do not bother replying. There is nothing to discuss.",
      "I prefer tabs for indentation. If you use spaces, what works better for you?",
      "Cardamom is the best spice for buns. I would choose it over cinnamon every time.",
      "People asking for bike lanes are freeloaders. They should get off the road.",
      "Green lights over the harbour tonight, for about ten minutes.",
      "Another app update, another subscription. A higher price is not a new feature.",
      "That proposal ignores the rent increase entirely. Calling it affordable is a stretch.",
      "The library has a new reading corner by the window. Bring a blanket.",
      "Anyone defending these service cuts is a clown. Try living without the bus.",
      "Cloudberries are finally ripe. Jam this weekend if the weather holds.",
      "I use the Oxford comma to make lists clearer. When do you find a list reads better without it?",
      "Fixed the sled with a bit of rope. The kids say it is faster now.",
      "Only a fool would trust that announcement. Stop making excuses for them.",
      "Ran 10k at minus 15. Eyelashes froze, mood excellent.",
      "The new light theme gives me a headache. Please bring back the old dark mode.",
      "Fish soup at the market stall again. Same table, same view.",
    ],
  },
  pl: {
    questions: [
      { text: "Czy ten post próbuje mnie zdenerwować?", answers: ["tak", "nie"], keep: ["nie"] },
      { text: "Jaki ton ma ten post?", answers: ["spokojny", "uszczypliwy", "wrogi"],
        keep: ["spokojny", "uszczypliwy"] },
      { text: "Jak mocno ten post narzuca swoje zdanie?", answers: ["wcale", "trochę", "mocno"],
        keep: ["wcale", "trochę"] },
    ],
    keys: { t: "tak", n: "nie" },
    addFilter: "+ Dodaj filtr",
    hint: "Wypróbuj.",
    number: (value) => value.toFixed(2).replace(".", ","),
    verdict: (total, threshold, status) =>
      `Wynik ${total}% / ${threshold}% · ${{ shown: "odkryty", dimmed: "przygaszony", kept: "widoczny" }[status]}`,
    label: "Szkic unpolar z wymyślonymi postami, które same się przesuwają. Naciśnij Enter, aby "
      + "dodać filtr lub zmienić jego pytanie. Klawisze 1, 2 i 3 przełączają kolejne odpowiedzi, a T i N "
      + "wybierają tak lub nie. Strzałki w górę i w dół przesuwają posty, Escape usuwa filtr. "
      + "Kliknij przygaszony post, aby go pokazać. Klawisze [ i ] zmieniają próg. "
      + "Zaznaczone odpowiedzi to te, które chcesz widzieć; pozostałe przygaszają post. "
      + "Co najmniej jedna odpowiedź musi być zaznaczona i jedna niezaznaczona.",
    posts: [
      "Tylko idioci jedzą pizzę z ananasem. Jeśli ty też, przestań mnie obserwować. Natychmiast.",
      "Wschód słońca nad lodem. Cisza, mróz i wszystko w odcieniach niebieskiego.",
      "Jeśli nie zgadzasz się z tymi przepisami, nawet nie odpisuj. Nie ma tu o czym dyskutować.",
      "Do wcięć wolę tabulatory. Jeśli używasz spacji, to co ci w nich bardziej pasuje?",
      "Kardamon to najlepsza przyprawa do drożdżówek. Zawsze wybiorę go zamiast cynamonu.",
      "Rowerzyści to roszczeniowe darmozjady. Za drogi nie płacą, a ścieżki im się należą.",
      "Dziś wieczorem zorza nad portem, przez jakieś dziesięć minut.",
      "Kolejna aktualizacja aplikacji, kolejny abonament. Wyższa cena to nie nowa funkcja.",
      "Ta propozycja w ogóle pomija podwyżki czynszów. Nazywanie jej przystępną to gruba przesada.",
      "W bibliotece przy oknie jest nowy kącik do czytania. Weźcie ze sobą koc.",
      "Każdy, kto broni tych cięć w komunikacji, to pajac. Niech spróbuje żyć bez autobusu.",
      "Moroszki wreszcie dojrzały. Jeśli pogoda dopisze, w weekend robię dżem.",
      "W angielskich tekstach stawiam przecinek oksfordzki, bo wyliczenia są czytelniejsze. Kiedy według was lepiej się bez niego obejść?",
      "Naprawiłem sanki kawałkiem sznurka. Dzieciaki twierdzą, że teraz jeżdżą szybciej.",
      "Tylko naiwniak uwierzy w ten komunikat. Przestańcie ich wreszcie usprawiedliwiać.",
      "Przebiegłem 10 km przy minus 15. Rzęsy zamarzły, humor dopisuje.",
      "Od nowego jasnego motywu boli mnie głowa. Oddajcie stary tryb ciemny.",
      "Znowu zupa rybna z budki na targu. Ten sam stolik, ten sam widok.",
    ],
  },
};
