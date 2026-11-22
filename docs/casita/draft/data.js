// Casita design draft: shared sample content. Every amount is invented.
window.CASITA = {
  appName: "Casita",
  today: "2026-11-22",
  todayLabel: "niedziela, 22 listopada",
  people: {
    patryk: { name: "Patryk", initial: "P" },
    marlena: { name: "Marlena", initial: "M" },
    oboje: { name: "Oboje", initial: "P+M" }
  },
  rate: { eurPln: 4.27, source: "NBP, kurs średni z 21.11.2026" },

  tabs: {
    calendarLayout: ["dzis", "pieniadze", "zakupy", "kalendarz", "wiecej"],
    todoLayout: ["dzis", "pieniadze", "zakupy", "zadania", "wiecej"],
    labels: { dzis: "Dziś", pieniadze: "Pieniądze", zakupy: "Zakupy", kalendarz: "Kalendarz", zadania: "Zadania", wiecej: "Więcej" },
    more: [
      { id: "dokumenty", label: "Dokumenty" },
      { id: "zwierzeta", label: "Zwierzęta" },
      { id: "ustawienia", label: "Ustawienia" }
    ],
    addMenu: [
      { id: "wydatek", label: "Wydatek" },
      { id: "produkt", label: "Do listy zakupów" },
      { id: "zadanie", label: "Zadanie" }
    ]
  },

  todayBlocks: {
    defaultOrder: ["tydzien", "budzet", "rozliczenie", "zakupy", "nastepny"],
    labels: {
      tydzien: "Najbliższe 7 dni",
      budzet: "Budżet na listopad",
      rozliczenie: "Rozliczenie",
      zakupy: "Lista zakupów",
      nastepny: "Następny krok: kot i dokumenty"
    }
  },

  budget: {
    month: "Listopad 2026",
    daysInMonth: 30,
    dayOfMonth: 22,
    daysLeftIncludingToday: 9,
    planned: 2400,
    spent: 1724,
    left: 676,
    perDayLeft: 75,
    categories: [
      { name: "Jedzenie", planned: 750, spent: 498, subs: [
        { name: "Zakupy spożywcze", planned: 520, spent: 361 },
        { name: "Restauracje i dostawy", planned: 150, spent: 97 },
        { name: "Piekarnia", planned: 40, spent: 22 },
        { name: "Kawa i herbata", planned: 25, spent: 18 },
        { name: "Napoje i alkohol", planned: 15, spent: 0 }
      ] },
      { name: "Dom", planned: 1150, spent: 1018, subs: [
        { name: "Czynsz", planned: 950, spent: 950 },
        { name: "Prąd", planned: 60, spent: 0, note: "rachunek do wpisania" },
        { name: "Woda i gaz", planned: 35, spent: 0 },
        { name: "Internet i telefony", planned: 45, spent: 45 },
        { name: "Środki czystości", planned: 20, spent: 14 },
        { name: "Artykuły papierowe", planned: 15, spent: 9 },
        { name: "Meble i AGD", planned: 25, spent: 0 }
      ] },
      { name: "Koty", planned: 40, spent: 12, subs: [
        { name: "Akcesoria", planned: 40, spent: 12 }
      ] },
      { name: "Transport", planned: 90, spent: 41, subs: [
        { name: "Transport publiczny", planned: 40, spent: 24 },
        { name: "Taxi / Uber / Cabify", planned: 30, spent: 17 },
        { name: "Parking", planned: 20, spent: 0 }
      ] },
      { name: "Zdrowie i uroda", planned: 60, spent: 38, subs: [
        { name: "Kosmetyki", planned: 30, spent: 23 },
        { name: "Apteka", planned: 30, spent: 15 }
      ] },
      { name: "Subskrypcje", planned: 40, spent: 37, subs: [
        { name: "Netflix", planned: 14, spent: 14 },
        { name: "Spotify", planned: 17, spent: 17 },
        { name: "YouTube", planned: 6, spent: 6 },
        { name: "Inne", planned: 3, spent: 0 }
      ] },
      { name: "Wyjścia", planned: 120, spent: 80, subs: [
        { name: "Koncerty i festiwale", planned: 50, spent: 45 },
        { name: "Kino / teatr / muzeum", planned: 30, spent: 14 },
        { name: "Imprezy", planned: 40, spent: 21 }
      ] },
      { name: "Opłaty i urzędy", planned: 50, spent: 0, subs: [
        { name: "Tasas, gestoría, tłumaczenia", planned: 50, spent: 0 }
      ] },
      { name: "Prezenty i okazje", planned: 30, spent: 0, subs: [] },
      { name: "Inne", planned: 70, spent: 0, subs: [] }
    ],
    recentExpenses: [
      { date: "2026-11-21", amount: 43.6, category: "Jedzenie › Zakupy spożywcze", note: "Mercadona", paidBy: "wspolne" },
      { date: "2026-11-20", amount: 14, category: "Zdrowie i uroda › Apteka", note: "Leki na alergię", paidBy: "marlena", kind: "dla-drugiej" },
      { date: "2026-11-18", amount: 86, category: "Dom › Meble i AGD", note: "IKEA Alfafar: półka i lampka", paidBy: "patryk", kind: "wspolny" },
      { date: "2026-11-15", amount: 120, category: "Jedzenie › Restauracje i dostawy", note: "Kolacja w Ruzafie", paidBy: "marlena", kind: "wspolny" },
      { date: "2026-11-14", amount: 21, category: "Wyjścia › Imprezy", note: "Urodziny Pabla", paidBy: "wspolne" }
    ]
  },

  addExpense: {
    payers: [
      { id: "wspolne", label: "Konto wspólne" },
      { id: "patryk", label: "Patryk" },
      { id: "marlena", label: "Marlena" }
    ],
    personalKinds: [
      { id: "wspolny", label: "Wspólny wydatek", hint: "druga osoba oddaje swoją część (42 % lub 58 %)" },
      { id: "dla-drugiej", label: "Dla drugiej osoby", hint: "druga osoba oddaje całość" }
    ],
    quickCategories: ["Jedzenie › Zakupy spożywcze", "Jedzenie › Restauracje i dostawy", "Jedzenie › Piekarnia", "Transport › Taxi / Uber / Cabify"],
    example: { amount: "", category: "Jedzenie › Zakupy spożywcze", date: "2026-11-22", note: "", paidBy: "wspolne" }
  },

  shopping: {
    shops: ["Mercadona", "Consum", "Lidl", "Mercado Central"],
    toBuy: [
      { name: "Mleko owsiane", amount: "2 szt.", shop: "Mercadona" },
      { name: "Jajka", amount: "12 szt.", shop: "Mercadona" },
      { name: "Oliwa z oliwek", amount: "1 l", shop: "Mercadona" },
      { name: "Pomidory", amount: "1 kg", shop: "Mercado Central" },
      { name: "Ser manchego", amount: "", shop: "Mercado Central" },
      { name: "Banany", amount: "", shop: "" },
      { name: "Kawa ziarnista", amount: "500 g", shop: "Lidl" },
      { name: "Papier toaletowy", amount: "", shop: "Lidl" },
      { name: "Płyn do naczyń", amount: "", shop: "Consum" },
      { name: "Chleb", amount: "", shop: "" }
    ],
    boughtToday: [
      { name: "Makaron", amount: "2 opak.", shop: "Mercadona" },
      { name: "Cebula", amount: "1 kg", shop: "Mercadona" }
    ],
    usualItems: ["Mleko owsiane", "Jajka", "Banany", "Chleb", "Kawa ziarnista", "Pomidory", "Jogurt naturalny"],
    thingsToBuy: [
      { name: "Drapak dla kota", price: 60, priority: "wysoki", link: "https://www.ikea.com/es/es/", note: "przed przyjazdem kota" },
      { name: "Odkurzacz bezprzewodowy", price: 180, priority: "średni", link: "", note: "" },
      { name: "Lampa do salonu", price: 45, priority: "niski", link: "", note: "" }
    ],
    thingsToBuyTotal: 285
  },

  calendar: {
    month: "Listopad 2026",
    firstWeekday: 7, // 1 = Monday ... 7 = Sunday; 1 Nov 2026 is a Sunday
    events: [
      { date: "2026-11-24", time: "19:00", title: "Kolacja u Ani i Pabla", for: "oboje", kind: "wydarzenie" },
      { date: "2026-11-25", time: "", title: "Rachunek za prąd: wpisz kwotę", for: "oboje", kind: "rachunek" },
      { date: "2026-11-26", time: "", title: "Wydrukować umowę najmu ×2", for: "patryk", kind: "zadanie" },
      { date: "2026-11-27", time: "12:30", title: "Padrón: Junta Marítim", for: "patryk", kind: "dokumenty" },
      { date: "2026-11-28", time: "10:00", title: "Rowerem do Albufery", for: "oboje", kind: "wydarzenie" },
      { date: "2026-12-01", time: "", title: "Czynsz 950 €", for: "oboje", kind: "rachunek" },
      { date: "2026-12-03", time: "", title: "Netflix 14 €", for: "oboje", kind: "rachunek" },
      { date: "2026-12-05", time: "", title: "Kot: szczepienie przeciw wściekliźnie (Polska)", for: "marlena", kind: "kot" },
      { date: "2026-12-12", time: "18:00", title: "Koncert w Palau de la Música", for: "oboje", kind: "wydarzenie" },
      { date: "2026-12-30", time: "", title: "Lot z kotem", for: "marlena", kind: "kot" }
    ],
    kinds: {
      wydarzenie: "Wydarzenie",
      rachunek: "Rachunek",
      zadanie: "Zadanie",
      dokumenty: "Dokumenty",
      kot: "Kot"
    }
  },

  todos: [
    { id: "t1", title: "Zapytać, czy Marlena może się zameldować na tym samym padrónie", for: "patryk", date: "2026-11-25", done: false },
    { id: "t2", title: "Wydrukować umowę najmu ×2", for: "patryk", date: "2026-11-26", done: false },
    { id: "t3", title: "Sprzątanie łazienki", for: "oboje", date: "2026-11-23", repeat: "co tydzień", done: false,
      checklist: [ { text: "Wanna i prysznic", done: true }, { text: "Lustro i umywalka", done: false }, { text: "Podłoga", done: false } ] },
    { id: "t4", title: "Kupić drapak przed przyjazdem kota", for: "oboje", date: "", done: false },
    { id: "t5", title: "Zapisać Marlenę do lekarza rodzinnego (SIP)", for: "marlena", date: "", done: false },
    { id: "t6", title: "Odkamienić czajnik", for: "oboje", date: "2026-12-01", repeat: "co miesiąc", done: false },
    { id: "t7", title: "Założyć konto w banku", for: "patryk", date: "", done: true }
  ],

  nextSteps: {
    pet: { title: "Kot: paszport i szczepienie przeciw wściekliźnie", due: "2026-12-05", dueLabel: "do 5 grudnia", for: "marlena", where: "weterynarz w Polsce" },
    papers: { title: "Padrón Patryka", due: "2026-11-27", dueLabel: "pt 27.11, 12:30", for: "patryk", openId: "padron" }
  },

  papers: {
    people: {
      patryk: [
        { title: "NIE (biały certyfikat)", status: "gotowe" },
        { title: "Konto w hiszpańskim banku", status: "gotowe" },
        { title: "Padrón (meldunek)", status: "umówione", openId: "padron" },
        { title: "Karta SIP (służba zdrowia)", status: "do zrobienia" }
      ],
      marlena: [
        { title: "NIE (biały certyfikat)", status: "do zrobienia" },
        { title: "Konto w hiszpańskim banku", status: "do zrobienia" },
        { title: "Padrón (meldunek)", status: "do zrobienia" },
        { title: "Karta SIP (służba zdrowia)", status: "do zrobienia" }
      ]
    },
    appointment: {
      id: "padron",
      title: "Padrón (empadronamiento)",
      for: "patryk",
      date: "2026-11-27",
      time: "12:30",
      dateLabel: "piątek, 27 listopada 2026, 12:30",
      place: "Junta Municipal Marítim",
      address: "C/ Barraca 53, València",
      mapsUrl: "https://www.google.com/maps/search/?api=1&query=Junta%20Municipal%20Mar%C3%ADtim%2C%20Carrer%20de%20la%20Barraca%2053%2C%20Val%C3%A8ncia",
      link: "https://www.valencia.es",
      linkLabel: "Strona urzędu miasta",
      reminder: "Przypomnienie: 7 dni i 1 dzień wcześniej",
      checklist: [
        { text: "Paszport (oryginał + kopia)", done: true },
        { text: "NIE, biały certyfikat (oryginał + kopia)", done: true },
        { text: "Umowa najmu (oryginał + kopia)", done: false },
        { text: "Wypełniony formularz meldunkowy (hoja de inscripción)", done: false },
        { text: "Potwierdzenie wizyty (cita previa)", done: false }
      ],
      tip: "Zapytaj na miejscu, czy Marlena może zameldować się przy tej samej wizycie.",
      printLabel: "Wydruk A4 z listą dokumentów"
    }
  }
};

// Settle-up: this month's split 58 % / 42 %. Net: Patryk owes Marlena 38,11 € ≈ 162,73 zł.
window.CASITA.settleUp = {
  split: { patryk: 58, marlena: 42 },
  splitLabel: "Podział w listopadzie: Patryk 58 %, Marlena 42 % (średnia z 12 miesięcy)",
  balance: { from: "patryk", to: "marlena", eur: 38.11, pln: 162.73, label: "Patryk oddaje Marlenie" },
  entries: [
    { date: "2026-11-20", text: "Apteka: leki na alergię", paidBy: "marlena", kind: "dla-drugiej", amount: 14, effect: { owes: "patryk", eur: 14 } },
    { date: "2026-11-18", text: "IKEA Alfafar: półka i lampka", paidBy: "patryk", kind: "wspolny", amount: 86, effect: { owes: "marlena", eur: 36.12 } },
    { date: "2026-11-15", text: "Kolacja w Ruzafie", paidBy: "marlena", kind: "wspolny", amount: 120, effect: { owes: "patryk", eur: 69.6 } },
    { date: "2026-11-12", text: "Zwrot przelewem", paidBy: "patryk", kind: "splata", amount: 40, currency: "PLN", eurEquivalent: 9.37, effect: { paysBack: "patryk", eur: 9.37 } }
  ],
  explain: "Wydatki z konta wspólnego nie tworzą długu. Wspólny wydatek z prywatnej karty: druga osoba oddaje swoją część. Wydatek dla drugiej osoby: oddaje całość."
};

// Round 2 (designer pass): final navigation and the "Co robimy?" section.
window.CASITA.nav = {
  tabs: ["dzis", "pieniadze", "zakupy", "kalendarz", "corobimy"],
  labels: { dzis: "Dziś", pieniadze: "Pieniądze", zakupy: "Zakupy", kalendarz: "Kalendarz", corobimy: "Co robimy?" },
  calendarViews: [{ id: "kalendarz", label: "Kalendarz" }, { id: "zadania", label: "Zadania" }],
  corobimyViews: [{ id: "pomysly", label: "Pomysły" }, { id: "filmy", label: "Filmy" }],
  topMenu: [
    { id: "dokumenty", label: "Dokumenty" },
    { id: "zwierzeta", label: "Zwierzęta" },
    { id: "ustawienia", label: "Ustawienia" }
  ],
  addMenu: [
    { id: "wydatek", label: "Wydatek" },
    { id: "produkt", label: "Do listy zakupów" },
    { id: "zadanie", label: "Zadanie" },
    { id: "pomysl", label: "Pomysł lub film" }
  ]
};

window.CASITA.coRobimy = {
  title: "Co robimy?",
  ideaTypes: { jedzenie: "Jedzenie", targ: "Targ", wycieczka: "Wycieczka", kultura: "Kultura", ruch: "Ruch" },
  ideas: [
    { id: "i1", title: "Pchli targ w Ruzafie", type: "targ", when: "co niedzielę rano", place: "Ruzafa, València",
      mapsUrl: "https://www.google.com/maps/search/?api=1&query=Ruzafa%20Val%C3%A8ncia", note: "Rzeczy z drugiej ręki, stare płyty, ceramika.", addedBy: "marlena", done: false },
    { id: "i2", title: "Horchata w Alboraya", type: "jedzenie", when: "kiedykolwiek, najlepiej po południu", place: "Alboraya",
      mapsUrl: "https://www.google.com/maps/search/?api=1&query=horchater%C3%ADa%20Alboraya", note: "Z fartons. Rowerem przez Patacona.", addedBy: "patryk", done: false },
    { id: "i3", title: "Zachód słońca nad Albuferą, łódką", type: "wycieczka", when: "w pogodny weekend", place: "El Palmar",
      mapsUrl: "https://www.google.com/maps/search/?api=1&query=El%20Palmar%20Albufera", note: "Potem paella w El Palmar.", addedBy: "marlena", done: false },
    { id: "i4", title: "Rowerem przez park Turia do Oceanogràfic", type: "ruch", when: "kiedykolwiek", place: "Jardí del Túria",
      mapsUrl: "https://www.google.com/maps/search/?api=1&query=Jard%C3%AD%20del%20T%C3%BAria", note: "", addedBy: "patryk", plannedFor: "2026-11-29", done: false },
    { id: "i5", title: "Wystawa w IVAM", type: "kultura", when: "do 15 stycznia", place: "IVAM, C/ Guillem de Castro 118",
      mapsUrl: "https://www.google.com/maps/search/?api=1&query=IVAM%20Val%C3%A8ncia", link: "https://www.ivam.es", note: "", addedBy: "marlena", done: false },
    { id: "i6", title: "Mercado Central w sobotę rano", type: "targ", when: "w soboty", place: "Mercado Central",
      mapsUrl: "https://www.google.com/maps/search/?api=1&query=Mercado%20Central%20Val%C3%A8ncia", note: "", addedBy: "oboje", done: true, doneOn: "2026-11-07" }
  ],
  films: [
    { id: "f1", title: "Ból i blask", where: "VOD · Filmin", wants: "marlena", note: "Almodóvar", watched: false },
    { id: "f2", title: "Seans w wersji oryginalnej", where: "Kino · Cines Lys", wants: "oboje", note: "sprawdzić repertuar VOSE", watched: false },
    { id: "f3", title: "Paterson", where: "VOD · MUBI", wants: "patryk", note: "", watched: false },
    { id: "f4", title: "Wszystko o mojej matce", where: "VOD · Netflix", wants: "oboje", note: "", watched: false },
    { id: "f5", title: "Volver", where: "VOD · Filmin", wants: "oboje", note: "", watched: true, watchedOn: "2026-11-07" }
  ]
};

// Round 2 addition: restaurants we want to try.
window.CASITA.nav.corobimyViews = [{ id: "pomysly", label: "Pomysły" }, { id: "restauracje", label: "Restauracje" }, { id: "filmy", label: "Filmy" }];
window.CASITA.nav.addMenu = [
  { id: "wydatek", label: "Wydatek" },
  { id: "produkt", label: "Do listy zakupów" },
  { id: "zadanie", label: "Zadanie" },
  { id: "pomysl", label: "Pomysł, restauracja lub film" }
];
window.CASITA.coRobimy.restaurants = [
  { id: "r1", name: "Casa Carmela", cuisine: "Paella z drewnianego ognia", area: "Malvarrosa", price: "€€€",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Casa%20Carmela%20Val%C3%A8ncia", wants: "oboje", note: "Rezerwacja z wyprzedzeniem, tylko w porze obiadu.", visited: false },
  { id: "r2", name: "Central Bar", cuisine: "Tapas i kanapki", area: "Mercado Central", price: "€€",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Central%20Bar%20Mercado%20Central%20Val%C3%A8ncia", wants: "patryk", note: "Najlepiej przed 12:00.", visited: false },
  { id: "r3", name: "La Pilareta", cuisine: "Clóchinas i małże", area: "El Carmen", price: "€",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=La%20Pilareta%20Val%C3%A8ncia", wants: "marlena", note: "Sezon na clóchinas: wiosna i lato.", visited: false },
  { id: "r4", name: "Wegańskie bistro w Ruzafie", cuisine: "Kuchnia roślinna", area: "Ruzafa", price: "€€",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=vegan%20Ruzafa%20Val%C3%A8ncia", wants: "marlena", note: "Polecone przez Anię, nazwa do sprawdzenia.", visited: false },
  { id: "r5", name: "Bodega Casa Montaña", cuisine: "Tapas i wino", area: "Cabanyal", price: "€€",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Bodega%20Casa%20Monta%C3%B1a%20Val%C3%A8ncia", wants: "oboje", note: "", visited: true, visitedOn: "2026-11-14" }
];
