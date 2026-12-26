/* CappySimCoin – 6 scenariuszy. Teksty: [polski, English].
   Wydarzenie z rundy r działa po jej rozliczeniu, więc ceny reagują w rundzie r + 1.
   Po ostatniej rundzie nic się nie dzieje, bo nikt nie mógłby już na to zareagować. */
(function (G) {
'use strict';
const C = G.CSC = G.CSC || {};
const print = (round, series, pct, to, card) => ({ round, type: 'PRINT_MONEY', series, pct, to, card });
const LETTERS = 'BCDEFGHIJ';

const LIST = [
  {
    id: 'stable', icon: 'scale', title: ['Stabilny rynek', 'Steady market'], sub: ['Bez dodruku. Punkt odniesienia dla innych gier.', 'No new money. The baseline for the other games.'],
    teaches: ['Ceny ustalają się same.', 'Prices settle by themselves.'], events: () => [],
    questions: [
      ['Kto ustalił cenę marchewki: farma, nauczyciel czy wy?', 'Who set the price of a carrot: the farm, the teacher or you?'],
      ['Dlaczego cena po kilku rundach przestała mocno się zmieniać?', 'Why did the price stop moving much after a few rounds?'],
      ['Co by się stało, gdyby każda grupa dostała nagle dwa razy więcej pieniędzy?', 'What would happen if every group suddenly got twice as much money?'],
      ['Co poza ilością pieniędzy może podnieść ceny?', 'What else, apart from the amount of money, can push prices up?']],
    history: null
  },
  {
    id: 'helicopter', icon: 'heli', title: ['Pieniądze z helikoptera', 'Helicopter money'], sub: ['Po rundzie 3 wszyscy dostają po równo nowe banknoty: +50%.', 'After round 3 everyone gets an equal share of new notes: +50%.'],
    teaches: ['Wszyscy mają więcej, a nikt nie jest bogatszy.', 'Everyone has more, yet nobody is richer.'],
    events: n => [print(n < 6 ? 2 : 3, 'B', 50, 'all', { title: ['Helikopter nad osadą', 'Helicopter over the village'], text: ['Z nieba spadają nowe banknoty. Każda grupa dostaje tyle samo. Marchewek na farmie jest tyle, co wcześniej.', 'New notes fall from the sky. Every group gets the same amount. The farm still grows as many carrots as before.'] })],
    questions: [
      ['Każda grupa dostała pieniądze. Czy klasa zjadła przez to więcej marchewek?', 'Every group got money. Did the class eat more carrots because of it?'],
      ['O ile wzrosła ilość pieniądza, a o ile cena? Porównajcie linie na wykresie.', 'How much did the amount of money grow, and how much did the price? Compare the lines on the chart.'],
      ['Kto stracił bardziej: ktoś, kto oszczędzał, czy ktoś, kto kupił marchewki na zapas?', 'Who lost more: someone who saved money or someone who stocked up on carrots?'],
      ['Czy ceny rosną tylko z powodu dodruku? Podajcie inne przyczyny.', 'Do prices rise only because money is printed? Name other causes.']],
    history: { title: ['Skąd ten helikopter?', 'Why a helicopter?'], text: ['Obraz helikoptera zrzucającego pieniądze wymyślił ekonomista Milton Friedman w eseju z 1969 r. To eksperyment myślowy, a nie opis prawdziwego zdarzenia.', 'The image of a helicopter dropping money comes from a 1969 essay by the economist Milton Friedman. It is a thought experiment, not a real event.'] }
  },
  {
    id: 'pride', icon: 'statue', title: ['Duma kapibar', 'Capybara pride'], sub: ['Po rundach 3 i 5 jedna grupa dostaje nowe pieniądze na budowę pomnika: po +40%.', 'After rounds 3 and 5 one group gets new money to build a statue: +40% each time.'],
    teaches: ['Kto pierwszy dostaje nowe pieniądze, ten zyskuje.', 'Whoever gets the new money first comes out ahead.'], pick: true,
    events: n => (n < 6 ? [2, 3] : [3, 5]).map((r, i) => print(r, LETTERS[i], 40, 'one', { title: i ? ['Pomnik potrzebuje cokołu', 'The statue needs a plinth'] : ['Osada stawia pomnik', 'The village builds a statue'], text: ['Bank drukuje pieniądze na wielką kapibarę z kamienia. Całą kwotę dostaje jedna grupa: budowniczowie.', 'The bank prints money for a giant stone capybara. One group, the builders, gets all of it.'] })),
    questions: [
      ['Co kupiła grupa, która pierwsza dostała nowe pieniądze? Po jakiej cenie?', 'What did the group that got the new money first buy? At what price?'],
      ['Kiedy wyższe ceny odczuły pozostałe grupy? Czy ich pensje wzrosły w tym samym momencie?', 'When did the other groups feel the higher prices? Did their wages rise at the same moment?'],
      ['Czy to uczciwe, że nikt nikomu nic nie zabrał, a część grup ma mniej marchewek?', 'Nobody took anything from anyone, yet some groups have fewer carrots. Is that fair?'],
      ['Jak inaczej osada mogłaby zapłacić za pomnik? Kto by wtedy zapłacił?', 'How else could the village pay for the statue? Who would pay then?']],
    history: { title: ['Efekt Cantillona', 'The Cantillon effect'], text: ['Richard Cantillon opisał to w XVIII wieku: nowe pieniądze nie podnoszą wszystkich cen naraz. Zyskują ci, którzy wydają je pierwsi, zanim ceny wzrosną. Jego „Esej o naturze handlu” ukazał się w 1755 r., już po śmierci autora.', 'Richard Cantillon described it in the 18th century: new money does not raise all prices at once. Those who spend it first, before prices go up, gain. His “Essay on the Nature of Trade” was published in 1755, after his death.'] }
  },
  {
    id: 'hyper', icon: 'rocket', big: true, title: ['Hiperinflacja', 'Hyperinflation'], sub: ['Od rundy 3 bank co rundę podwaja ilość pieniądza.', 'From round 3 the bank doubles the money every round.'],
    teaches: ['Pieniądz parzy w łapy: trzeba go wydać od razu.', 'Money burns in your paws: spend it at once.'],
    events: n => { const a = n < 6 ? 2 : 3, out = [], T = [['Drukarnia rusza', 'The press starts up'], ['Drukarnia na dwie zmiany', 'The press runs double shifts'], ['Brakuje farby', 'Running out of ink'], ['Banknoty na taczkach', 'Notes by the wheelbarrow'], ['Drukarnia nie śpi', 'The press never sleeps']];
      for (let r = a; r < n; r++) out.push(print(r, LETTERS[r - a], 100, 'all', { title: T[r - a], text: r === a ? ['Bank podwaja ilość pieniądza. Marchewek jest tyle samo.', 'The bank doubles the money. There are just as many carrots as before.'] : ['Bank znowu podwaja ilość pieniądza. Na banknotach są coraz większe liczby.', 'The bank doubles the money again. The numbers on the notes keep growing.'] })); return out; },
    questions: [
      ['Kiedy zaczęliście wydawać pieniądze od razu? Dlaczego?', 'When did you start spending your money at once? Why?'],
      ['Ile marchewek kupilibyście dziś za kwotę startową?', 'How many carrots would your starting money buy today?'],
      ['Komu hiperinflacja szkodzi najbardziej, a kto może na niej zyskać?', 'Who is hurt most by hyperinflation, and who might gain?'],
      ['Dlaczego rząd miałby drukować tyle pieniędzy, skoro kończy się to tak źle?', 'Why would a government print so much money if it ends so badly?']],
    history: { title: ['Niemcy, 1923', 'Germany, 1923'], text: ['Chleb, który w styczniu 1923 r. kosztował 250 marek, w listopadzie kosztował 201 miliardów. Za jednego dolara płacono 4,2 biliona marek. Państwo finansowało dodrukiem m.in. długi i skutki wojny oraz strajk w Zagłębiu Ruhry, a strajki i przestoje zmniejszały produkcję.', 'A loaf of bread that cost 250 marks in January 1923 cost 201 billion in November. One dollar was worth 4.2 trillion marks. The state printed money to cover, among other things, war debts and the strike in the Ruhr, while output fell.'] }
  },
  {
    id: 'drought', icon: 'sun', title: ['Nieurodzaj', 'Bad harvest'], sub: ['W rundzie 4 i 5 rośnie tylko połowa marchewek. Bez dodruku.', 'In rounds 4 and 5 only half the carrots grow. No new money.'],
    teaches: ['Ceny rosną także bez drukowania pieniędzy.', 'Prices can rise without printing money.'],
    events: n => { const a = n < 6 ? 2 : 3, out = [{ round: a, type: 'SUPPLY_SHOCK', factor: .5, card: { title: ['Susza na polach', 'Drought in the fields'], text: ['Nie padało od tygodni. Farma zbierze tylko połowę marchewek. Pieniędzy jest tyle samo co wcześniej.', 'No rain for weeks. The farm will harvest only half the carrots. The amount of money has not changed.'] } }], back = a + (n < 6 ? 1 : 2);
      if (back < n) out.push({ round: back, type: 'SUPPLY_SHOCK', factor: 1, card: { title: ['Wreszcie deszcz', 'Rain at last'], text: ['Popadało. Farma znowu zbierze tyle marchewek, co na początku.', 'It rained. The farm will harvest as many carrots as at the start again.'] } }); return out; },
    questions: [
      ['Nikt nie dodrukował pieniędzy. Dlaczego ceny wzrosły?', 'Nobody printed any money. Why did prices rise?'],
      ['Co stało się z ceną, gdy wróciły dobre zbiory?', 'What happened to the price when the good harvest returned?'],
      ['Czy dodruk pieniędzy pomógłby głodnym grupom?', 'Would printing money have helped the hungry groups?'],
      ['Jakie prawdziwe towary drożeją, gdy zaczyna ich brakować?', 'Which real goods get more expensive when they run short?']],
    history: { title: ['Ropa, 1973', 'Oil, 1973'], text: ['Pod koniec 1973 r. część krajów arabskich ograniczyła wydobycie i sprzedaż ropy. Jej cena wzrosła prawie czterokrotnie: z 2,90 dolara za baryłkę przed embargiem do 11,65 dolara w styczniu 1974 r.', 'In late 1973 a group of Arab countries cut oil production and sales. The price nearly quadrupled: from $2.90 a barrel before the embargo to $11.65 in January 1974.'] }
  },
  {
    id: 'redenomination', icon: 'scissors', big: true, title: ['Denominacja', 'Redenomination'], sub: ['Szybka hiperinflacja, a potem wymiana: 100 starych KB na 1 nowy.', 'A quick hyperinflation, then a swap: 100 old KB for 1 new one.'],
    teaches: ['Skreślenie zer nie zmienia wartości.', 'Crossing out zeros does not change value.'],
    events: n => { const a = n < 6 ? 1 : 2, T = ['Dziesięć razy więcej pieniędzy', 'Ten times more money'];
      return [print(a, 'B', 900, 'all', { title: ['Bank dopisuje zero', 'The bank adds a zero'], text: ['W osadzie jest teraz dziesięć razy więcej pieniędzy. Marchewek nie przybyło.', 'There is now ten times more money in the village. There are no extra carrots.'] }),
        print(a + 1, 'C', 900, 'all', { title: ['I jeszcze jedno zero', 'And another zero'], text: ['Znowu dziesięć razy więcej pieniędzy. Portfele pękają w szwach.', 'Ten times more money again. Wallets are bursting.'] }),
        { round: a + 2, type: 'REDENOMINATE', ratio: 100, series: 'D', card: { title: ['Nowy kapibucks', 'The new capybuck'], text: ['Oddajcie wszystkie stare banknoty. Za każde 100 starych KB dostajecie 1 nowy. Ceny i pensje też tracą dwa zera.', 'Hand in all your old notes. For every 100 old KB you get 1 new one. Prices and wages lose two zeros as well.'] } }]; },
    questions: [
      ['Czy po wymianie banknotów możecie kupić więcej marchewek niż przed nią?', 'Can you buy more carrots after the swap than before it?'],
      ['Po co więc w ogóle skreślać zera?', 'Then why cross out zeros at all?'],
      ['Co się stanie, jeśli bank po denominacji znowu zacznie drukować?', 'What happens if the bank starts printing again after the redenomination?'],
      ['Zapytajcie w domu: jakie ceny dorośli pamiętają sprzed 1995 roku?', 'Ask at home: which prices do adults remember from before a currency change?']],
    history: { title: ['Polska, 1995', 'Poland, 1995'], text: ['1 stycznia 1995 r. 10 000 starych zł zastąpiono 1 nowym. Przez dwa lata można było płacić jednymi i drugimi, a ceny podawano podwójnie. Pensje i oszczędności przeliczono tak samo, więc nikt od tego nie zbiedniał ani się nie wzbogacił.', 'On 1 January 1995, 10,000 old zlotys were replaced by 1 new one. For two years both could be used and prices were shown twice. Wages and savings were converted at the same rate, so nobody got poorer or richer because of it.'] }
  }
];
const byId = id => LIST.find(s => s.id === id);
const all = config => byId(config.scenarioId).events(config.rounds).map((e, i) => Object.assign(e, { ref: config.scenarioId + ':' + i })).filter(e => e.round < config.rounds);
/** Wydarzenie z karty po odnośniku „scenariusz:numer”. */
const cardOf = (ref, rounds) => { const [id, i] = ref.split(':'); return byId(id).events(rounds)[+i]; };
const at = (config, round) => all(config).filter(e => e.round === round);

/** Zamienia wydarzenie w akcję z kwotą. Dodruk dla wszystkich jest zaokrąglany w górę, żeby dzielił się równo. */
function concrete(e, s, to) {
  if (e.type === 'SUPPLY_SHOCK') return { type: e.type, factor: e.factor, card: e.ref };
  if (e.type === 'REDENOMINATE') return { type: e.type, ratio: e.ratio, newSeries: e.series, card: e.ref };
  const n = s.config.groups.length, raw = C.game.M(s) * e.pct / 100, who = e.to === 'one' ? (s.config.groups.some(g => g.id === to) ? to : suggested(s)) : e.to;
  return { type: e.type, amount: who === 'all' ? Math.ceil(raw / n - 1e-9) * n : Math.round(raw), to: who, series: e.series, card: e.ref };
}
/** Kto domyślnie buduje pomnik: ta sama wylosowana z ziarna grupa przez całą grę. */
const suggested = s => { const last = [...s.events].reverse().find(e => e.type === 'PRINT_MONEY' && !e.manual && typeof e.to === 'number'); return last ? last.to : 1 + Math.floor(C.market.rng(s.seed ^ 0xCA5)() * s.config.groups.length); };
/** Pierwsza litera serii wolna od planów scenariusza – dla ręcznego dodruku. */
function freeSeries(s) { const used = new Set(Object.keys(s.issued).concat(all(s.config).map(e => e.series).filter(Boolean))); return 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').find(x => !used.has(x)) || 'Z'; }

C.scenarios = { LIST, byId, all, cardOf, at, concrete, suggested, freeSeries };
})(typeof window !== 'undefined' ? window : globalThis);
