// Zasady gry spisywane na bieżąco. status: 'ok' = ustalone, 'todo' = do ustalenia, 'test' = do przetestowania
export const RULES_VERSION = '2026-12-19 (3)'

export const RULES = [
  {
    id: 'overview', title: '1. Obraz całości',
    items: [
      { s: 'ok', t: 'Gracze: od 1 do 4 graczy oraz Game Master (GM), który prowadzi rozgrywkę.' },
      { s: 'ok', t: 'Zwycięstwo, sposób 1: dojść do ostatniego pola planszy i pokonać bossa.' },
      { s: 'ok', t: 'Zwycięstwo, sposób 2: zebrać wszystkie 5 kielichów żywiołów.' },
    ],
  },
  {
    id: 'setup', title: '2. Przygotowanie',
    items: [
      { s: 'ok', t: 'Kostka: jedna zwykła k6.' },
      { s: 'ok', t: 'Wybór postaci: każdy gracz rzuca kostką. Kto wyrzuci najwięcej oczek, wybiera postać pierwszy.' },
      { s: 'ok', t: 'Wszyscy gracze zaczynają na polu startowym (pierwsze pole planszy).' },
      { s: 'ok', t: 'Kolejność gry: osobny rzut kostką. Zaczyna gracz z najwyższym wynikiem, dalej gra się zgodnie z ruchem wskazówek zegara.' },
      { s: 'ok', t: 'Remis przy każdym rzucie o kolejność lub wybór postaci: remisujący rzucają ponownie, aż do rozstrzygnięcia.' },
      { s: 'ok', t: 'Każdy gracz ma 3 żetony życia.' },
    ],
  },
  {
    id: 'board', title: '3. Plansza',
    items: [
      { s: 'ok', t: 'Plansza ma 5 stref, tak jak karty: Alpha, Theta, Lambda, Sigma i Omega.' },
      { s: 'ok', t: 'Liczba pól: Alpha 30 (szare), Theta 25 (zielone), Lambda 20 (niebieskie), Sigma 15 (fioletowe), Omega 10 (żółte). Razem 100 pól.' },
      { s: 'ok', t: 'Kolejność przejścia: Alpha (lewa część) → Theta (dolny pas) → Lambda (prawa część) → Sigma (środek, przy lawie) → Omega (góra środka, przy czaszce). Pole 1 to start, pole 100 to pole bossa.' },
      { s: 'ok', t: 'Pole startowe nie daje karty losu.' },
      { s: 'ok', t: 'Ostatnie pole daje kartę losu, ale bez karty Walka, bo na tym polu jest boss.' },
      { s: 'ok', t: 'Na ostatnim polu gracz najpierw wybiera kartę losu, a potem walczy z bossem.' },
      { s: 'ok', t: 'Przegrana z bossem to utrata życia: gracz zużywa żeton i cofa się na pierwsze pole strefy Omega (albo odpada, jeśli nie ma żetonów).' },
    ],
  },
  {
    id: 'turn', title: '4. Przebieg tury',
    items: [
      { s: 'ok', t: 'Gracz rzuca kostką i przesuwa się o wyrzuconą liczbę pól.' },
      { s: 'ok', t: 'Do ostatniego pola trzeba trafić dokładnie. Nadwyżkę oczek gracz cofa się od ostatniego pola (np. 2 pola przed metą, wyrzucone 5: 2 do przodu, 3 do tyłu).' },
      { s: 'ok', t: 'Po wejściu na nowe pole GM wyciąga karty losu, a gracz wybiera jedną na ślepo (rewersem do gracza).' },
      { s: 'ok', t: 'Gracz wykonuje akcję z wybranej karty losu.' },
    ],
  },
  {
    id: 'fate', title: '5. Karty losu',
    items: [
      { s: 'ok', t: 'Karty losu są narzędziem GM. Są dokładnie 4 (karty 108–111) i nie leżą na planszy: GM wyciąga je przy każdym wejściu na pole.' },
      { s: 'ok', t: 'Przejście: może odpalić się losowy event albo nic się nie wydarzy. Decyduje GM.' },
      { s: 'ok', t: 'Sklepikarz: gracz wchodzi do sklepu.' },
      { s: 'ok', t: 'Skrzynia: gracz otwiera skrzynię i wybiera na ślepo item albo monetę.' },
      { s: 'ok', t: 'Walka: dochodzi do walki, GM losuje moba.' },
      { s: 'ok', t: 'Item i moneta ze skrzyni oraz mob w walce pochodzą ze strefy, w której stoi gracz.' },
      { s: 'todo', t: 'Skąd biorą się eventy przy „Przejściu” (osobne karty czy wymyśla GM)?' },
      { s: 'todo', t: 'Sklep: co można kupić, za co i po ile?' },
    ],
  },
  {
    id: 'combat', title: '6. Walka',
    items: [
      { s: 'ok', t: 'Walka jest turowa: strony wymieniają się atakami, aż ktoś straci całe życie.' },
      { s: 'ok', t: 'Pierwszy atakuje ten, kto ma większą zwinność.' },
      { s: 'ok', t: 'Wyjątek: Azzymuth (karta 004, zwinność „+1”) zawsze ma o 1 zwinności więcej od przeciwnika, więc zawsze atakuje pierwszy.' },
      { s: 'ok', t: 'W swojej turze gracz wybiera zwykły atak albo atak umiejętnością.' },
      { s: 'ok', t: 'Zwykły atak: atak postaci powiększony o ataki z itemów, odejmowany od życia przeciwnika.' },
      { s: 'ok', t: 'Każdy mob ma atak (nie ma mobów bez ataku).' },
      { s: 'ok', t: 'Nagroda za wygraną: gracz wybiera na ślepo item albo monetę.' },
      { s: 'todo', t: 'Remis zwinności: kto atakuje pierwszy?' },
      { s: 'todo', t: 'Atak umiejętnością: skąd się bierze (z karty postaci?), co robi i jak często można go użyć?' },
      { s: 'todo', t: 'Itemy w walce: czy życie i zwinność z itemów też się dodają do postaci? Czy obowiązuje limit itemów?' },
      { s: 'todo', t: 'Czy życie postaci odnawia się po wygranej walce, czy zostaje uszkodzone na kolejne pola?' },
      { s: 'todo', t: 'Czy z walki można uciec?' },
    ],
  },
  {
    id: 'death', title: '7. Utrata życia',
    items: [
      { s: 'ok', t: 'Gdy postać straci całe życie, gracz zużywa jeden żeton życia i cofa się na pierwsze pole strefy, w której aktualnie stoi.' },
      { s: 'ok', t: 'Po zużyciu żetonu życie postaci wraca do pełna. Gracz nie traci niczego z ekwipunku.' },
      { s: 'ok', t: 'Gdy gracz straci całe życie i nie ma już żetonów, odpada z gry.' },
    ],
  },
  {
    id: 'pvp', title: '8. Pojedynek graczy',
    items: [
      { s: 'ok', t: 'Pojedynek wybucha, gdy dwóch graczy stanie na tym samym polu.' },
      { s: 'todo', t: 'Mechanika pojedynku jest jeszcze niedopracowana.' },
    ],
  },
  {
    id: 'later', title: 'Do opisania później',
    items: [
      { s: 'todo', t: 'Itemy: limit noszenia, znaczenie „–” na itemach, karty z X (np. 070 Odbicie z Lustra).' },
      { s: 'todo', t: 'Monety: do czego służą i dlaczego każda strefa ma swoją.' },
      { s: 'todo', t: 'Kielichy żywiołów: jak się je zdobywa.' },
      { s: 'todo', t: 'Walka z bossem: czy przebiega jak zwykła walka i którego z 2 bossów się spotyka.' },
      { s: 'todo', t: 'Karty ultimate.' },
    ],
  },
]
