import { factions as colors, ui, world } from "./theme";

export const factions = [
  [
    "Matematycy",
    "Zakon Aksjomatu",
    colors[0].ui,
    "Optymalizacja",
    "Pierwsze badanie w turze kosztuje o 1 PW mniej.",
    "Wielki Geometra",
  ],
  [
    "Geografowie",
    "Liga Kartografów",
    colors[1].ui,
    "Kartografia",
    "Jednostki widzą o 1 pole dalej.",
    "Pierwszy Kartograf",
  ],
  [
    "Biolodzy",
    "Symbioza",
    colors[2].ui,
    "Regeneracja",
    "Na własnym terenie odnawiasz 2 PŻ co turę.",
    "Opiekunka Genomu",
  ],
  [
    "Fizycy",
    "Konsorcjum Kwantowe",
    colors[3].ui,
    "Pęd",
    "Pierwszy atak po ruchu w turze zadaje +2 obrażenia.",
    "Architekt Energii",
  ],
  [
    "Chemicy",
    "Cech Alchemików",
    colors[4].ui,
    "Kataliza",
    "Każda wymiana kryształu daje dodatkowy 1 PW.",
    "Mistrzyni Syntezy",
  ],
  [
    "Astronomowie",
    "Bractwo Oriona",
    colors[5].ui,
    "Efemerydy",
    "Stolica dostarcza 1 dodatkowy PW co turę od 4. rundy.",
    "Strażnik Nieba",
  ],
];
export const tech = [
  ["Geodezja", "Wejście na góry"],
  ["Nawigacja", "+1 ruchu zwiadowców"],
  ["Analiza danych", "Wydobycie za 1 PW"],
  ["Automatyzacja", "+1 PW z każdej akademii"],
  ["Inżynieria", "Rekrutacja Strażnika"],
  ["Fortyfikacje", "+1 obrony we własnych akademiach"],
  ["Eksperyment", "Rekrutacja specjalisty"],
  ["Przełom", "+3 PŻ specjalistów"],
  ["Leśnictwo", "Wejście do lasu kosztuje 1 ruchu"],
  ["Optyka", "Zasięg widzenia jednostek +1"],
  ["Synteza", "Każde laboratorium daje dodatkowy 1 PW na turę"],
  ["Handel", "+1 PW przy każdej wymianie surowca"],
  ["Logistyka", "Badacz i Strażnik tańsi o 1 PW"],
  ["Garnizon", "+1 obrony na własnym terytorium"],
  ["Taktyka", "Specjaliści zyskują +1 ataku"],
  ["Mobilność", "Specjaliści zyskują +1 ruchu"],
];
// Keep the original IDs for saves from 0.1 and 0.2.
export const branches = [
  { name: "Eksploracja", ids: [0, 1, 8, 9] },
  { name: "Gospodarka", ids: [2, 3, 11, 10] },
  { name: "Obrona", ids: [4, 5, 12, 13] },
  { name: "Specjalizacja", ids: [6, 7, 14, 15] },
];
export const prerequisites: number[][] = [
  [],
  [0],
  [],
  [2],
  [],
  [4],
  [],
  [6],
  [0],
  [1, 8],
  [3, 11],
  [2],
  [4],
  [5, 12],
  [6],
  [7, 14],
];
export const researchCosts = [4, 6, 4, 6, 4, 6, 4, 6, 4, 6, 6, 4, 5, 6, 5, 6];
export const resources = [
  {
    name: "Kryształ",
    building: "Laboratorium",
    effect: "+1 PW co turę",
    color: ui.honey,
  },
  {
    name: "Próbka",
    building: "Ogród",
    effect: "+2 PŻ na początku tury na terenie akademii",
    color: world.crystal,
  },
];
export const resourceAt = (i: number) =>
  [2, 22, 17, 27, 46, 57, 35].includes(Math.min(i, 120 - i)) ? 1 : 0;
export const coords = (i: number) =>
  String.fromCharCode(65 + (i % 11)) + (Math.floor(i / 11) + 1);
export const types = [
  ["Zwiadowca", 2, 6, 3, 0, 3, 1, "Szybkie odkrywanie mapy"],
  ["Badacz", 3, 10, 5, 1, 2, 1, "Wszechstronna piechota"],
  ["Strażnik", 4, 14, 4, 3, 2, 1, "Wysoka obrona"],
  ["Konstruktor", 5, 10, 4, 2, 2, 1, "+1 obrony sąsiadujących sojuszników"],
  ["Ekspedycja", 5, 9, 5, 1, 3, 1, "Każdy dostępny teren kosztuje 1 ruchu"],
  ["Symbiont", 5, 10, 4, 1, 2, 1, "Leczy sąsiada o 3 PŻ"],
  ["Magnetron", 5, 8, 4, 0, 2, 2, "Odpycha cel o pole"],
  ["Alchemik", 5, 10, 4, 1, 2, 1, "+2 ataku przeciw rannym przeciwnikom"],
  [
    "Astrometr",
    5,
    7,
    3,
    0,
    2,
    3,
    "Atak z odległości do trzech pól w zasięgu wzroku",
  ],
].map(([name, c, h, a, d, m, r, desc]) => ({
  name: String(name),
  c: +c,
  h: +h,
  a: +a,
  d: +d,
  m: +m,
  r: +r,
  desc: String(desc),
}));
export const terrain = [
  "*.*.f*.m...",
  "*.f.*.*..*.",
  "*..m.*...f.",
  "f.*.w..*...",
  "*w*f...fm..",
  "*.*f...f*.*",
  "..mf...f*w*",
  "...*..w.*.f",
  ".f...*.m..*",
  ".*..*.*.f.*",
  "...m.*f.*.*",
].join("");
export const names: Record<string, string> = {
  ".": "Równina",
  f: "Las",
  m: "Góra",
  w: "Jezioro",
  "*": "Złoże",
};
