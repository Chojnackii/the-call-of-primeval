// Zasady gry spisywane na bieżąco. status: 'ok' = ustalone, 'todo' = do ustalenia, 'test' = do przetestowania
export const RULES_VERSION = '2026-12-19'

export const RULES = [
  {
    id: 'overview', title: '1. Obraz całości',
    items: [
      { s: 'ok', t: 'Gracze: od 1 do 4 graczy oraz Game Master (GM), który prowadzi rozgrywkę.' },
      { s: 'ok', t: 'Zwycięstwo, sposób 1: dojść do ostatniego pola planszy i pokonać bossa.' },
      { s: 'ok', t: 'Zwycięstwo, sposób 2: zebrać wszystkie 5 kielichów żywiołów.' },
      { s: 'todo', t: 'Przegrana: co się dzieje, gdy postać straci całe życie?' },
    ],
  },
  {
    id: 'setup', title: '2. Przygotowanie',
    items: [
      { s: 'ok', t: 'Wybór postaci: każdy gracz rzuca kostką. Kto wyrzuci najwięcej oczek, wybiera postać pierwszy.' },
      { s: 'ok', t: 'Wszyscy gracze zaczynają na pierwszym polu planszy, czyli polu startowym.' },
      { s: 'ok', t: 'Grę zaczyna gracz, który wyrzuci najwięcej oczek na kostce.' },
      { s: 'todo', t: 'Czy rzut o pierwszy ruch to osobny rzut, czy ten sam co przy wyborze postaci?' },
      { s: 'todo', t: 'Kolejność pozostałych graczy (malejąco po oczkach, zgodnie z ruchem wskazówek zegara?) i co przy remisie.' },
    ],
  },
  {
    id: 'turn', title: '3. Przebieg tury',
    items: [
      { s: 'ok', t: 'Gracz rzuca kostką i przesuwa się o wyrzuconą liczbę pól.' },
      { s: 'ok', t: 'Na nowym polu gracz wybiera jedną kartę losu. Karty leżą rewersem do gracza, więc wybór jest na ślepo.' },
      { s: 'ok', t: 'Gracz wykonuje akcję z wybranej karty losu.' },
      { s: 'todo', t: 'Rodzaj kostki (k6?) i liczba kostek.' },
      { s: 'todo', t: 'Czy do ostatniego pola trzeba trafić dokładnym rzutem?' },
    ],
  },
  {
    id: 'fate', title: '4. Karty losu',
    items: [
      { s: 'ok', t: 'Przejście: może odpalić się losowy event albo nic się nie wydarzy. Decyduje GM.' },
      { s: 'ok', t: 'Sklepikarz: gracz wchodzi do sklepu.' },
      { s: 'ok', t: 'Skrzynia: gracz otwiera skrzynię i wybiera na ślepo item albo monetę.' },
      { s: 'ok', t: 'Walka: dochodzi do walki, GM losuje moba.' },
      { s: 'todo', t: 'Ile kart losu leży do wyboru i czy po użyciu wracają do puli (tasowanie)?' },
      { s: 'todo', t: 'Skąd biorą się eventy przy „Przejściu” (osobne karty czy wymyśla GM)?' },
      { s: 'todo', t: 'Sklep: co można kupić, za co i po ile?' },
      { s: 'todo', t: 'Skrzynia i walka: z której strefy pochodzą item, moneta i mob (od pola, na którym stoi gracz?).' },
    ],
  },
  {
    id: 'pvp', title: '5. Pojedynek graczy',
    items: [
      { s: 'ok', t: 'Pojedynek wybucha, gdy dwóch graczy stanie na tym samym polu.' },
      { s: 'todo', t: 'Mechanika pojedynku jest jeszcze niedopracowana.' },
    ],
  },
  {
    id: 'board', title: '6. Plansza',
    items: [
      { s: 'todo', t: 'Liczba pól, ich układ i przypisanie stref (Alpha → Omega).' },
      { s: 'todo', t: 'Czy pole startowe i ostatnie też dają kartę losu?' },
    ],
  },
  {
    id: 'later', title: 'Do opisania później',
    items: [
      { s: 'todo', t: 'Walka: kolejność ataków, obrażenia, rola zwinności, znaczenie „–”.' },
      { s: 'todo', t: 'Itemy: zdobywanie, limit noszenia, sumowanie statystyk, „+1” i X.' },
      { s: 'todo', t: 'Monety: do czego służą i dlaczego każda strefa ma swoją.' },
      { s: 'todo', t: 'Kielichy żywiołów: jak się je zdobywa.' },
      { s: 'todo', t: 'Bossowie i karty ultimate.' },
    ],
  },
]
