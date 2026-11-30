export type PrepositionKey = "in" | "on" | "at";
export type PrepositionAxis = "time" | "place";
export type PrepositionAxisFilter = "all" | "time" | "place";

export interface PrepositionRuleItem {
  id: string;
  preposition: PrepositionKey;
  axis: PrepositionAxis;
  categoryEn: string;
  categoryUk: string;
  sampleEn: string;
  exampleTagged: string;
  noteUk: string;
  isAnchor?: boolean;
  isException?: boolean;
}

export const PREPOSITIONS_ANCHOR_RULE_UK =
  "Опора ON: для часу — дні й дати, для місця — вулиці. Усе що більше — IN, усе що менше — AT.";

export interface PrepositionTierMeta {
  key: PrepositionKey;
  label: string;
  scopeEn: string;
  sizeEn: string;
  tierScopeUk: string;
  sizeUk: string;
  scopeUk: string;
  formulaSummary: string;
  summaryUk: string;
  accent: "emerald" | "rose" | "violet";
  timeRules: PrepositionRuleItem[];
  placeRules: PrepositionRuleItem[];
}

export const PREPOSITION_TIERS: readonly PrepositionTierMeta[] = [
  {
    key: "in",
    label: "IN",
    scopeEn: "General",
    sizeEn: "(Bigger)",
    tierScopeUk: "Загальне",
    sizeUk: "(Більше)",
    scopeUk: "Загальне · Більший простір або період",
    formulaSummary: "IN + широкі періоди / країни, міста, всередині (машина)",
    summaryUk:
      "Великі часові відрізки (століття, роки, місяці, пори року) та місця з межами або всередині замкненого простору.",
    accent: "emerald",
    timeRules: [
      {
        id: "in-time-centuries",
        preposition: "in",
        axis: "time",
        categoryEn: "Centuries",
        categoryUk: "Століття",
        sampleEn: "The 1900's",
        exampleTagged: "People wrote letters [[in]] {{the 1900's}}.",
        noteUk: "Століття — дуже широкий відрізок часу, тому завжди IN.",
      },
      {
        id: "in-time-decades",
        preposition: "in",
        axis: "time",
        categoryEn: "Decades",
        categoryUk: "Десятиліття",
        sampleEn: "The 90's",
        exampleTagged: "Pop music changed fast [[in]] {{the 90's}}.",
        noteUk: "Десятиліття (the 80s / the 90s) вживаємо з IN.",
      },
      {
        id: "in-time-years",
        preposition: "in",
        axis: "time",
        categoryEn: "Years",
        categoryUk: "Роки",
        sampleEn: "1990, 2000",
        exampleTagged: "She graduated [[in]] {{2000}}.",
        noteUk: "Для років (in 1990, in 2026) завжди беремо IN.",
      },
      {
        id: "in-time-months",
        preposition: "in",
        axis: "time",
        categoryEn: "Months",
        categoryUk: "Місяці",
        sampleEn: "March, June",
        exampleTagged: "Our trip starts [[in]] {{June}}.",
        noteUk:
          "Місяці без конкретного числа: in March, in June. Якщо додаємо дату — переходимо на ON (on June 5th).",
      },
      {
        id: "in-time-weeks",
        preposition: "in",
        axis: "time",
        categoryEn: 'Future ("in" = after)',
        categoryUk: "Через … (майбутнє)",
        sampleEn: "5 min, 2 days, 5 weeks",
        exampleTagged:
          "The course starts [[in]] {{2 weeks}} (or [[in]] {{10 minutes}}).",
        noteUk:
          "Значення «через» для майбутнього: in 5 minutes, in 2 days, in 5 weeks — завжди IN (не after).",
      },
      {
        id: "in-time-seasons",
        preposition: "in",
        axis: "time",
        categoryEn: "Seasons",
        categoryUk: "Пори року",
        sampleEn: "Spring",
        exampleTagged: "The garden looks great [[in]] {{spring}}.",
        noteUk: "Усі пори року (spring, summer, autumn, winter) — з IN.",
      },
      {
        id: "in-time-periods",
        preposition: "in",
        axis: "time",
        categoryEn: "Periods of Time",
        categoryUk: "Періоди часу",
        sampleEn: "The Future",
        exampleTagged: "We will see flying cars [[in]] {{the future}}.",
        noteUk:
          "Широкі часові епохи: in the past, in the present, in the future.",
      },
      {
        id: "in-time-holidays-period",
        preposition: "in",
        axis: "time",
        categoryEn: "Holidays (period)",
        categoryUk: "Святковий період",
        sampleEn: "The Easter Holiday",
        exampleTagged: "They went skiing [[in]] {{the Easter holiday}}.",
        noteUk:
          "Коли йдеться про цілі канікули/період (holiday / holidays) — IN. Саме свято без Day — AT (at Easter).",
      },
      {
        id: "in-time-parts-of-day",
        preposition: "in",
        axis: "time",
        categoryEn: "Parts of the Day",
        categoryUk: "Частини доби",
        sampleEn: "in the morning / afternoon / evening",
        exampleTagged:
          "I drink coffee [[in]] {{the morning}}, study [[in]] {{the afternoon}}, and read [[in]] {{the evening}}.",
        noteUk:
          "in the morning / afternoon / evening. Виняток: at night / at midnight, а якщо є день тижня — ON Sunday morning!",
        isException: true,
      },
    ],
    placeRules: [
      {
        id: "in-place-countries",
        preposition: "in",
        axis: "place",
        categoryEn: "Countries",
        categoryUk: "Країни",
        sampleEn: "France",
        exampleTagged: "They live [[in]] {{France}}.",
        noteUk: "Найбільші географічні межі (країни, континенти) — IN.",
      },
      {
        id: "in-place-cities",
        preposition: "in",
        axis: "place",
        categoryEn: "Cities",
        categoryUk: "Міста",
        sampleEn: "Paris",
        exampleTagged: "We met for the first time [[in]] {{Paris}}.",
        noteUk: "Міста й містечка сприймаються як простір із межами — IN.",
      },
      {
        id: "in-place-neighborhood",
        preposition: "in",
        axis: "place",
        categoryEn: "Neighborhood",
        categoryUk: "Райони",
        sampleEn: "Manhattan",
        exampleTagged: "She works [[in]] {{Manhattan}}.",
        noteUk: "Райони міста чи області всередині міста — IN.",
      },
      {
        id: "in-place-enclosed",
        preposition: "in",
        axis: "place",
        categoryEn: "Enclosed Space",
        categoryUk: "Закритий простір",
        sampleEn: "A Room / A Box",
        exampleTagged:
          "The keys are [[in]] {{the box}} (or [[in]] {{the room}}).",
        noteUk:
          "Фізично всередині обмеженого простору (in a room, in a box, in a building).",
      },
      {
        id: "in-place-car-van",
        preposition: "in",
        axis: "place",
        categoryEn: "Car / Van (Exception)",
        categoryUk: "Авто / фургон",
        sampleEn: "A Car / A Van",
        exampleTagged: "He is waiting [[in]] {{a car}} (or [[in]] {{a van}}).",
        noteUk:
          "Виключення для транспорту: у машині, фургоні чи таксі (де не можна ходити) — IN, на відміну від ON a bus / train.",
        isException: true,
      },
      {
        id: "in-place-picture",
        preposition: "in",
        axis: "place",
        categoryEn: "In the Picture (Drawn / Shown)",
        categoryUk: "Намальовано / зображено",
        sampleEn: "in the picture",
        exampleTagged: "There is a tree [[in]] {{the picture}}.",
        noteUk:
          "Те, що намальовано або зображено на картині чи фото — IN (in the picture, in the photo). Якщо щось фізично лежить на самій поверхні картини — ON.",
      },
    ],
  },
  {
    key: "on",
    label: "ON",
    scopeEn: "More specific",
    sizeEn: "(Smaller)",
    tierScopeUk: "Доба / вулиця",
    sizeUk: "(Менше)",
    scopeUk: "Конкретніше · Дні, поверхні, вулиці",
    formulaSummary: "ON + дні / дати · поверхні, вулиці, автобус/поїзд",
    summaryUk:
      "Конкретний день або дата в часі, а в просторі — поверхня, вулиця/проспект, великий транспорт чи медіа-платформа.",
    accent: "rose",
    timeRules: [
      {
        id: "on-time-holidays-day",
        preposition: "on",
        axis: "time",
        categoryEn: 'Holidays with "Day"',
        categoryUk: "Свята зі словом «Day»",
        sampleEn: "Easter Day",
        exampleTagged: "The whole family meets [[on]] {{Easter Day}}.",
        noteUk:
          "Щойно у назві свята з’являється слово Day (Easter Day, Christmas Day, New Year's Day), це конкретний день → ON.",
      },
      {
        id: "on-time-days",
        preposition: "on",
        axis: "time",
        categoryEn: "Days",
        categoryUk: "Дні тижня",
        sampleEn: "Monday",
        exampleTagged: "Our English lesson is [[on]] {{Monday}}.",
        noteUk:
          "Увага, пастка: українською кажемо «у понеділок», але англійською всі дні тижня тільки ON.",
        isAnchor: true,
      },
      {
        id: "on-time-dates",
        preposition: "on",
        axis: "time",
        categoryEn: "Dates",
        categoryUk: "Дати",
        sampleEn: "April 3rd",
        exampleTagged: "The exam takes place [[on]] {{April 3rd}}.",
        noteUk:
          "Сам місяць — in April, але щойно додається число (April 3rd) — стає конкретним днем → ON.",
        isAnchor: true,
      },
      {
        id: "on-time-specific-days",
        preposition: "on",
        axis: "time",
        categoryEn: "Specific Days",
        categoryUk: "Особливі дні",
        sampleEn: "My Birthday",
        exampleTagged: "We had a great party [[on]] {{my birthday}}.",
        noteUk:
          "Будь-який названий день (on my birthday, on that day, on Friday night) — ON.",
      },
      {
        id: "on-time-weekend",
        preposition: "on",
        axis: "time",
        categoryEn: "Weekend (US)",
        categoryUk: "Вихідні (US)",
        sampleEn: "on the weekend",
        exampleTagged: "I usually relax [[on]] {{the weekend}}.",
        noteUk:
          "В американській англійській — on the weekend, у британській — at the weekend.",
      },
      {
        id: "on-time-day-part",
        preposition: "on",
        axis: "time",
        categoryEn: "Day + Part of Day",
        categoryUk: "День + частина доби",
        sampleEn: "Sunday Morning",
        exampleTagged: "Let's meet for coffee [[on]] {{Sunday morning}}.",
        noteUk:
          "Саме по собі in the morning бере IN, але день попереду перемагає: ON Sunday morning / ON Friday evening.",
      },
    ],
    placeRules: [
      {
        id: "on-place-streets",
        preposition: "on",
        axis: "place",
        categoryEn: "Streets",
        categoryUk: "Вулиці",
        sampleEn: "Columbus Street",
        exampleTagged: "The bookshop is [[on]] {{Columbus Street}}.",
        noteUk:
          "Назва вулиці без номера будинку сприймається як лінія/смуга — ON (у Бр. англ. також трапляється in, але стандарт пираміди: on Street, at 456 Street).",
        isAnchor: true,
      },
      {
        id: "on-place-avenues",
        preposition: "on",
        axis: "place",
        categoryEn: "Avenues",
        categoryUk: "Проспекти",
        sampleEn: "Seventh Avenue",
        exampleTagged: "Their main office is [[on]] {{Seventh Avenue}}.",
        noteUk: "Проспекти, бульвари, шосе без номера будинку — ON.",
      },
      {
        id: "on-place-surfaces",
        preposition: "on",
        axis: "place",
        categoryEn: "Surfaces",
        categoryUk: "Поверхні",
        sampleEn: "The Floor",
        exampleTagged: "Your backpack is [[on]] {{the floor}}.",
        noteUk:
          "Контакт із поверхнею (on the table, on the wall, on the floor, on page 5) — ON.",
      },
      {
        id: "on-place-picture",
        preposition: "on",
        axis: "place",
        categoryEn: "On the Picture (Physical Surface)",
        categoryUk: "Поверхня картини",
        sampleEn: "on the picture",
        exampleTagged: "There is a sticker [[on]] {{the picture}}.",
        noteUk:
          "Фізичний предмет на самій поверхні картини чи скла (пил, пляма, наліпка) — ON (on the picture). Те, що намальовано всередині зображення — IN.",
      },
      {
        id: "on-place-transport",
        preposition: "on",
        axis: "place",
        categoryEn: "Means of Transport",
        categoryUk: "Транспорт",
        sampleEn: "A Bus",
        exampleTagged: "I like reading [[on]] {{a bus}}.",
        noteUk:
          "Транспорт, у якому є прохід і поверхня, де можна стояти/ходити: on a bus, on a train, on a plane, on a ship (і велосипед/мотоцикл — on a bike).",
      },
      {
        id: "on-place-communications",
        preposition: "on",
        axis: "place",
        categoryEn: "Communications",
        categoryUk: "Медіа та зв'язок",
        sampleEn: "The Radio",
        exampleTagged: "I heard that song [[on]] {{the radio}}.",
        noteUk:
          "Ефіри, платформи й екрани: on the radio, on TV, on the phone, on the internet.",
      },
    ],
  },
  {
    key: "at",
    label: "AT",
    scopeEn: "Very specific",
    sizeEn: "(Smallest)",
    tierScopeUk: "Точно",
    sizeUk: "(Найменше)",
    scopeUk: "Найконкретніше · Точна година або точка",
    formulaSummary: "AT + точна година / момент · точна адреса / локація",
    summaryUk:
      "Максимальна точність: точна хвилина на годиннику або конкретна точка на карті (номер будинку, станція, вхід).",
    accent: "violet",
    timeRules: [
      {
        id: "at-time-hours",
        preposition: "at",
        axis: "time",
        categoryEn: "Hours",
        categoryUk: "Години",
        sampleEn: "8 a.m / p.m",
        exampleTagged: "Our class starts [[at]] {{8 a.m.}}.",
        noteUk: "Точний час на годиннику (at 8 a.m., at 5:30) — завжди AT.",
      },
      {
        id: "at-time-parts-point",
        preposition: "at",
        axis: "time",
        categoryEn: "Parts of the Day",
        categoryUk: "Точка доби",
        sampleEn: "Midnight",
        exampleTagged: "The last train leaves [[at]] {{midnight}}.",
        noteUk: "Точкові межі доби: at midnight, at noon, at night, at dawn.",
      },
      {
        id: "at-time-moment",
        preposition: "at",
        axis: "time",
        categoryEn: "Exact Moment",
        categoryUk: "Точний момент",
        sampleEn: "The Moment",
        exampleTagged: "She is in a meeting [[at]] {{the moment}}.",
        noteUk: "Стійкі фрази моменту: at the moment, at present, at the same time.",
      },
      {
        id: "at-time-holidays",
        preposition: "at",
        axis: "time",
        categoryEn: 'Holidays without "Day"',
        categoryUk: "Свята без «Day»",
        sampleEn: "Easter",
        exampleTagged: "We always visit our grandparents [[at]] {{Easter}}.",
        noteUk:
          "Свято як подія без слова Day (at Easter, at Christmas) — AT. Порівняйте: ON Easter Day.",
      },
      {
        id: "at-time-weekend",
        preposition: "at",
        axis: "time",
        categoryEn: "Weekend (UK)",
        categoryUk: "Вихідні (UK)",
        sampleEn: "at the weekend",
        exampleTagged: "We visit our friends [[at]] {{the weekend}}.",
        noteUk:
          "У британській англійській стандартно кажуть at the weekend, в американській — on the weekend.",
      },
    ],
    placeRules: [
      {
        id: "at-place-addresses",
        preposition: "at",
        axis: "place",
        categoryEn: "Addresses",
        categoryUk: "Адреси (з номером)",
        sampleEn: "456 State Street",
        exampleTagged: "They live [[at]] {{456 State Street}}.",
        noteUk:
          "Щойно біля вулиці з’являється номер будинку, це точна точка на карті → AT 456 State Street (без номера було б ON State Street).",
      },
      {
        id: "at-place-locations",
        preposition: "at",
        axis: "place",
        categoryEn: "Specific Locations",
        categoryUk: "Конкретні локації",
        sampleEn: "The Station",
        exampleTagged: "Meet me [[at]] {{the station}}.",
        noteUk:
          "Точка зустрічі або функціональна локація: at the station, at home, at work, at the airport, at the door.",
      },
    ],
  },
];

export const ALL_PREPOSITION_RULES: readonly PrepositionRuleItem[] =
  PREPOSITION_TIERS.flatMap((tier) => [...tier.timeRules, ...tier.placeRules]);

export function getPrepositionTierMeta(
  key: PrepositionKey,
): PrepositionTierMeta {
  return (
    PREPOSITION_TIERS.find((tier) => tier.key === key) ?? PREPOSITION_TIERS[0]
  );
}
