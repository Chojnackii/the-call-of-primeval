// Zasady gry spisywane na bieżąco. status: 'ok' = ustalone, 'todo' = do ustalenia, 'test' = do przetestowania
export const RULES_VERSION = '2026-12-19 (12)'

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
      { s: 'ok', t: 'Na ostatnim polu gracz najpierw wybiera kartę losu, a potem walczy z oboma bossami, jeden po drugim.' },
      { s: 'ok', t: 'Kolejność bossów: najpierw boss 097, potem boss 096.' },
      { s: 'ok', t: 'Między bossami odnawia się tylko mana. Życie przechodzi do drugiej walki takie, jakie zostało po pierwszej.' },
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
      { s: 'ok', t: 'Remis zwinności: o tym, kto atakuje pierwszy, decyduje rzut kostką.' },
      { s: 'ok', t: 'Jeśli gracz ma co najmniej dwukrotnie większą zwinność od moba, w pierwszej turze walki atakuje dwa razy zwykłym atakiem (bez umiejętności). Zasada działa tylko dla gracza.' },
      { s: 'ok', t: 'Każda postać ma 5 unikalnych umiejętności (opis niżej, w części „Umiejętności postaci”). Umiejętność kosztuje od 1 do 5 many i można jej używać, dopóki starcza many.' },
      { s: 'ok', t: 'Umiejętności odblokowuje się strefami: w Alpha 1. umiejętność, w Thecie 2., w Lambdzie 3., w Sigmie 4., w Omedze 5.' },
      { s: 'ok', t: 'Wszystkie statystyki z itemów (atak, życie, zwinność) dodają się do postaci. Gracz może mieć najwyżej 5 itemów naraz.' },
      { s: 'ok', t: 'Po wygranej walce życie postaci odnawia się do pełna (wyjątki opisane w umiejętnościach, np. Technika Zwinności Azzymutha).' },
      { s: 'ok', t: 'Z walki nie można uciec.' },
      { s: 'ok', t: 'Mana na start walki zależy od strefy: Alpha 1, Theta 3, Lambda 5, Sigma 7, Omega 8.' },
      { s: 'ok', t: 'W trakcie walki odnawia się 1 mana na turę. Po walce mana uzupełnia się do pełna.' },
      { s: 'ok', t: 'Mana może urosnąć ponad wartość startową strefy (np. w Alpha po trzech turach bez umiejętności: 4 many).' },
      { s: 'ok', t: 'Zwykły atak nie wymaga rzutu kostką. Skrót PR w umiejętnościach to zwinność (ikona buta).' },
    ],
  },
  {
    id: 'money', title: '7. Monety i sklep',
    items: [
      { s: 'ok', t: 'Monety liczy się według stref. Karty monet (103–107) tylko je reprezentują.' },
      { s: 'ok', t: 'Monety na start: Ulrych 0, pozostałe postacie po 2.' },
      { s: 'ok', t: 'Limit monet: Ulrych 60, pozostałe postacie 40.' },
      { s: 'ok', t: 'Źródła monet: skrzynia, nagroda za walkę, eventy i sprzedaż itemów.' },
      { s: 'ok', t: 'Monety można stracić tylko przez event.' },
      { s: 'ok', t: 'Wybór „item albo moneta” (skrzynia, nagroda za walkę): GM trzyma 2 odwrócone karty, item i monetę, a gracz wskazuje jedną.' },
      { s: 'ok', t: 'Sklep sprzedaje tylko itemy: 5 kart odkrytych, 3 z obecnej strefy gracza i 2 z poprzedniej.' },
      { s: 'ok', t: 'Cena itemu zależy od strefy.' },
      { s: 'ok', t: 'W sklepie można sprzedawać itemy i wyjść bez kupowania.' },
      { s: 'ok', t: 'Każdy gracz ma własną talię itemów i mobów.' },
      { s: 'ok', t: 'Wartość monet (po walce / ze skrzyni): Alpha 2 / 4, Theta 3 / 6, Lambda 5 / 7, Sigma 8 / 9, Omega 14 / 15.' },
      { s: 'ok', t: 'Cena itemu: Alpha 2, Theta 4, Lambda 7, Sigma 11, Omega 20. Item sprzedaje się za tyle samo, za ile się go kupuje.' },
      { s: 'ok', t: 'Item z poprzedniej strefy kosztuje według swojej strefy (np. w sklepie Theta item z Alpha kosztuje 2).' },
      { s: 'ok', t: 'Sklep w strefie Alpha: 5 itemów z Alpha.' },
      { s: 'ok', t: 'GM prowadzi 4 talie indywidualne, po jednej na gracza. Każda ma wszystkie itemy i moby.' },
      { s: 'ok', t: 'Gracz zdobywa karty z własnej talii w trakcie gry. Pokonany mob odpada z talii gracza. Sprzedany item wraca do talii gracza.' },
    ],
  },
  {
    id: 'items', title: '8. Itemy',
    items: [
      { s: 'ok', t: 'Item dodaje do postaci swoje statystyki. „–” oznacza, że item nie zmienia tej statystyki.' },
      { s: 'ok', t: 'Zwykłe itemy mają tylko statystyki. Własne zdolności mają jedynie karty ultimate.' },
      { s: 'ok', t: 'Statystyki itemów działają tylko w walce.' },
      { s: 'ok', t: 'Nie można mieć dwóch takich samych itemów.' },
      { s: 'ok', t: 'Itemów nie można przekazywać ani wymieniać między graczami. Itemy się nie zużywają.' },
      { s: 'ok', t: 'Szósty item: gracz wybiera, który item ponad limit 5 zostaje automatycznie sprzedany.' },
      { s: 'ok', t: 'Jeśli portfel jest pełny, wybrany item nie jest sprzedawany, tylko odrzucony i wraca do talii gracza.' },
      { s: 'ok', t: 'Mob 070 Odbicie z Lustra kopiuje obecne statystyki postaci razem z itemami: atak = atak postaci, życie = 2 × życie postaci, zwinność = zwinność postaci.' },
    ],
  },
  {
    id: 'chalices', title: '9. Kielichy żywiołów',
    items: [
      { s: 'ok', t: 'Kielichy żywiołów (karty 112–116) zdobywa się wyłącznie z questów.' },
      { s: 'ok', t: 'Kielichy są w talii indywidualnej każdego gracza.' },
      { s: 'ok', t: 'Kielich nie zajmuje miejsca w limicie 5 itemów i nie daje statystyk ani efektów.' },
      { s: 'ok', t: 'Kielicha nie można stracić ani sprzedać.' },
      { s: 'ok', t: 'Zebranie 5 kielichów oznacza natychmiastowe zwycięstwo, niezależnie od pola.' },
      { s: 'ok', t: 'W grze jest pula 20 questów. Na początku rozgrywki każdy gracz losuje 5 questów, które obowiązują go przez całą grę.' },
      { s: 'ok', t: 'Za każdy wykonany quest gracz dostaje jeden kielich. Do wygranej trzeba więc wykonać wszystkie 5 swoich questów.' },
      { s: 'ok', t: 'Niewylosowane questy nie biorą udziału w grze.' },
      { s: 'ok', t: 'Questy można wykonać w dowolnym momencie gry, bez przywiązania do strefy. Liczą się tylko zdarzenia po wylosowaniu questa.' },
      { s: 'ok', t: 'GM śledzi postęp questów. Po spełnieniu warunku gracz od razu dostaje kielich, a quest zostaje zaliczony na stałe.' },
      { s: 'todo', t: 'Czy gracze widzą nawzajem swoje questy, czy są tajne?' },
    ],
  },
  {
    id: 'quests', title: '10. Pula questów (14 z 20)',
    items: [
      { s: 'ok', t: 'Myśliwy stref: pokonaj moba w 4 różnych strefach.' },
      { s: 'ok', t: 'Seria zwycięstw: wygraj 3 walki z rzędu. Przegrana zeruje licznik.' },
      { s: 'ok', t: 'Na włosku: wygraj walkę, mając na koniec najwyżej 5 życia.' },
      { s: 'ok', t: 'Próba siły: wygraj 2 walki bez użycia umiejętności (nie muszą być pod rząd).' },
      { s: 'ok', t: 'Bez potknięcia: przejdź całą jedną strefę, od Thety wzwyż (od pierwszego do ostatniego pola), bez zużycia żetonu życia.' },
      { s: 'ok', t: 'Nietknięty: dotrzyj do strefy Sigma, mając wszystkie 3 żetony życia.' },
      { s: 'ok', t: 'Danina: oddaj GM-owi 20 monet naraz.' },
      { s: 'ok', t: 'Kupiec: kup łącznie 4 itemy w sklepach.' },
      { s: 'ok', t: 'Handlarz: sprzedaj łącznie 3 itemy (automatyczna sprzedaż szóstego itemu też się liczy).' },
      { s: 'ok', t: 'Poszukiwacz skarbów: zdobądź ze skrzyń łącznie 4 itemy.' },
      { s: 'ok', t: 'Zbieracz: zdobądź łącznie 6 itemów z dowolnego źródła (sprzedane też się liczą).' },
      { s: 'ok', t: 'Wszechstronny: miej naraz itemy z 3 różnych stref.' },
      { s: 'test', t: 'Skarbnik: miej naraz 30 monet. Do przetestowania.' },
      { s: 'test', t: 'Inwestor: kup item ze strefy Omega. Do przetestowania.' },
      { s: 'todo', t: 'Pogromca i Wielki pogromca: warunek „jeden mob z dużym życiem” jest za słaby. Do przerobienia albo usunięcia.' },
      { s: 'todo', t: 'Brakuje 6 questów do pełnej puli 20.' },
    ],
  },
  {
    id: 'death', title: '11. Utrata życia',
    items: [
      { s: 'ok', t: 'Gdy postać straci całe życie, gracz zużywa jeden żeton życia i cofa się na pierwsze pole strefy, w której aktualnie stoi.' },
      { s: 'ok', t: 'Po zużyciu żetonu życie postaci wraca do pełna. Gracz nie traci niczego z ekwipunku.' },
      { s: 'ok', t: 'Gdy gracz straci całe życie i nie ma już żetonów, odpada z gry.' },
    ],
  },
  {
    id: 'pvp', title: '12. Pojedynek graczy',
    items: [
      { s: 'ok', t: 'Pojedynek wybucha, gdy dwóch graczy stanie na tym samym polu.' },
      { s: 'todo', t: 'Mechanika pojedynku jest jeszcze niedopracowana.' },
    ],
  },
  {
    id: 'later', title: 'Do opisania później',
    items: [
      { s: 'todo', t: 'Karty ultimate: jak się je zdobywa i jakie mają zdolności.' },
    ],
  },
]

// Umiejętności postaci (z pliku skille.txt). Skróty: DPS = atak, HP = życie, PR = zwinność,
// sufiks „p” = statystyka przeciwnika (DPSp, PRp, DMGp), K6 = rzut kostką.
export const SKILL_LEGEND = [
  ['DPS', 'atak postaci (z itemami)'],
  ['HP', 'życie postaci (z itemami)'],
  ['PR', 'zwinność postaci (z itemami)'],
  ['DMG', 'zadane obrażenia'],
  ['…p', 'statystyka przeciwnika, np. DPSp, PRp, DMGp'],
  ['K6', 'rzut kostką; K6₁, K6₂ to osobne rzuty'],
  ['C', 'monety Ulrycha użyte we wzorze (najwyżej 30)'],
]

export const SKILLS = [
  {
    card: 1, name: 'Legathus',
    skills: [
      { n: 'Rozcięcie', mana: 1, f: ['DMG = DPS + (2 × K6)'], d: ['Atak wzmocniony dwukrotnością wyrzuconych oczek.'] },
      { n: 'Rozczłonkowanie', mana: 2, f: ['Nieparzysty: DMG = DPS × 2', 'Parzysty: DMG = DPS + 25'], d: ['Rzut K6 decyduje o rodzaju wzmocnienia.'] },
      { n: 'Szarża', mana: 3, f: ['DMG = 2 × (DPS + HP + PR) + K6'], d: ['Wszystkie statystyki z itemami.', 'PR uwzględnia aktywny bonus Byczej Furii.'] },
      { n: 'Wielka Uczta', mana: 4, f: ['Leczenie = (K6₁ + K6₂) × K6₃'], d: ['Trzy niezależne rzuty.', 'Leczy najwyżej do początkowego HP z itemami. Jeśli HP już przekracza ten limit, nie zostaje obniżone.', 'W turze użycia zadaje 0 DMG.'] },
      { n: 'Bycza Furia', mana: 5, f: ['Rzut K6 = X', 'Nieparzysty: bonus PR = X + 5', 'Parzysty: bonus PR = X × 2', 'Nowe HP = min(aktualne HP × 2, początkowe HP × 2)', 'DMG = DPS'], d: ['W turze użycia dodatkowo jeden zwykły atak.', 'Bonus PR liczy się w pozostałych umiejętnościach.', 'Leczenie nie obniża HP, które już jest ponad limitem.', 'HP pozostałe po obrażeniach zostaje do końca walki.', 'Aktualne HP przechodzi między bossami.'] },
    ],
  },
  {
    card: 2, name: 'Epitafia',
    skills: [
      { n: 'Celny Strzał', mana: 1, f: ['DMG = DPS + K6 + PR'], d: [] },
      { n: 'Grom z Nieba', mana: 2, f: ['DMG = DPS + HP + (PR × K6)'], d: [] },
      { n: 'Napięcie Cięciwy', mana: 3, f: ['DMG = 2 × (DPS + HP + PR) + 9'], d: ['Suma statystyk z itemami.', 'Dodatkowe 9 to wyłącznie bazowy DPS Epitafii.', 'Bez rzutu kostką, obrażenia natychmiast.', 'Nie daje bonusu w następnej turze.'] },
      { n: 'Nawałnica Strzał', mana: 4, f: ['DMG = 3 × (DPS + HP + PR)'], d: ['Bez rzutu kostką, obrażenia gwarantowane.'] },
      { n: 'Przebudzenie Instynktu', mana: 5, f: ['DMG = (DPS + HP + PR) × K6'], d: ['Cała suma statystyk mnożona przez wyrzucone oczka.'] },
    ],
  },
  {
    card: 3, name: 'Ulrych',
    intro: ['Monety na start: 0. Portfel mieści najwyżej 60 monet.', 'C = min(posiadane monety, 30). Przy 47 monetach do wzorów bierze się 30.', 'Używanie umiejętności nie zużywa monet.'],
    skills: [
      { n: 'Żebrzące Uderzenie', mana: 1, f: ['DMG = DPS + (2 × K6) + C'], d: [] },
      { n: 'Medytacja Włóczęgi', mana: 2, f: ['Leczenie = C + K6'], d: ['Leczy najwyżej do początkowego HP z itemami.', 'Nie zużywa monet.', 'W turze użycia zadaje 0 DMG.'] },
      { n: 'Fortuna Włóczykija', mana: 3, f: ['Nieparzysty: nagroda pieniężna × 0', 'Parzysty: nagroda pieniężna × 2'], d: ['Rzut K6 wpływa na nagrodę pieniężną za wygraną w tej walce.', 'W turze użycia zadaje 0 DMG.', 'Efekt się nie kumuluje i nie wpływa na wcześniej posiadane monety.', 'Nadwyżka ponad 60 monet przepada.'] },
      { n: 'Oddanie', mana: 4, f: ['Jedno uderzenie = DPS + HP + C', 'Nieparzysty: 3 uderzenia, razem (DPS + HP + C) × 3', 'Parzysty: 2 uderzenia, razem (DPS + HP + C) × 2'], d: ['Rzut K6 określa liczbę uderzeń. Każde zadaje pełne obrażenia.'] },
      { n: 'Potęga z Zakonu', mana: 5, f: ['Rzut K6₁ nieparzysty: X = C × 3', 'Rzut K6₁ parzysty: X = C × 4', 'DMG = (X + HP) × K6₂'], d: ['Dwa niezależne rzuty.', 'Limit 30 monet obowiązuje przed mnożnikami.'] },
    ],
  },
  {
    card: 4, name: 'Azzymuth',
    skills: [
      { n: 'Determinacja Skupienia', mana: 1, f: ['Nieparzysty: DMG = DPS + (3 × K6)', 'Parzysty: DMG = DPS + (3 × PRp)'], d: ['Jeden rzut. Przy nieparzystym wyniku do wzoru bierze się ten sam rzut.'] },
      { n: 'Bezwzględna Szybkość', mana: 2, f: ['DMG = DPS + (PRp + 1) × K6'], d: [] },
      { n: 'Ostrze Pędu', mana: 3, f: ['DMG = (K6₁ × K6₂) + PRp + DPSp + DPS'], d: ['Dwa niezależne rzuty.'] },
      { n: 'Technika Zwinności', mana: 4, f: ['Parzysty: nowe HP = 2 × początkowe HP z itemami', 'Nieparzysty: unik przed 2 kolejnymi atakami przeciwnika'], d: ['W turze użycia zadaje 0 DMG.', 'Wzrost HP się nie kumuluje; ponowne parzyste użycie przywraca tę samą podwojoną wartość.', 'Niezbite dodatkowe HP może przejść na jeden kolejny pojedynek.', 'Podczas uniku tylko zwykłe ataki (DMG = DPS), bez innych umiejętności.'] },
      { n: 'Gonitwa Kling', mana: 5, f: ['DMG = (DPSp + PRp + DPS + HP + PR) × K6'], d: ['Własne PR = 1 + suma PR z itemów.'] },
    ],
  },
  {
    card: 5, name: 'Nox II',
    skills: [
      { n: 'Lwie Serce', mana: 1, f: ['Nieparzysty: DMG = DPS, otrzymane obrażenia = ⌊DMGp ÷ 2⌋', 'Parzysty: DMG = DPS × 2'], d: ['Nieparzysty: jeden zwykły atak i połowa obrażeń od przeciwnika (w dół).', 'Parzysty: dwa zwykłe uderzenia bez redukcji obrażeń.'] },
      { n: 'Hartowana Zbroja', mana: 2, f: ['X = DPSp − (K6₁ × K6₂)', 'X > 0: Nox otrzymuje DMGp − X', 'X = 0: obie strony otrzymują 0', 'X < 0: przeciwnik zadaje sam sobie |X|, Nox nie otrzymuje nic'], d: ['Nox nie zadaje bezpośrednich obrażeń w turze użycia.'] },
      { n: 'Wola Walki', mana: 3, f: ['DMG = HP × K6'], d: ['Początkowe HP z itemami.', 'Nie powoduje utraty własnego zdrowia.'] },
      { n: 'Poświęcenie', mana: 4, f: ['DMG = (DPS × K6) + HP'], d: ['Początkowe HP z itemami.', 'Nie powoduje utraty własnego zdrowia.'] },
      { n: 'Rycerskie Morale', mana: 5, f: ['DMG = ((DPS × K6₁) + K6₂ + HP) × 2'], d: ['Dwa niezależne rzuty.'] },
    ],
  },
]
