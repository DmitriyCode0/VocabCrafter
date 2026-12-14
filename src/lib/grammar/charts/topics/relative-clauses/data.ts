export type RelativeClauseType = "defining" | "non_defining";

export type RelativePronoun =
  | "who"
  | "which"
  | "that"
  | "where"
  | "when"
  | "whose";

export type RelativePronounRole =
  | "subject"
  | "object"
  | "adverbial"
  | "possessive";

export type RelativeComparisonRowId = "commas_meaning" | "that_rule" | "omission";

export interface RelativeTableExample {
  tagged: string;
  note?: string;
  wrongNote?: string;
}

export interface RelativeComparisonRow {
  id: RelativeComparisonRowId;
  definingHeader: string;
  definingDescription?: string;
  definingDescriptionUk?: string;
  definingExamples: readonly RelativeTableExample[];
  definingExtraWarning?: {
    good: string;
    bad: string;
    noteUk: string;
  };
  nonDefiningHeader: string;
  nonDefiningDescription?: string;
  nonDefiningDescriptionUk?: string;
  nonDefiningExamples: readonly RelativeTableExample[];
}

export interface RelativePronounGuideItem {
  pronoun: RelativePronoun;
  meaningEn: string;
  meaningUk: string;
  allowedInNonDefining: boolean;
  definingExampleTagged: string;
  nonDefiningExampleTagged?: string;
}

export interface RelativeConversionPair {
  id: string;
  shortLabel: string;
  titleUk: string;
  pronoun: RelativePronoun;
  pronounRole: RelativePronounRole;
  canOmitInDefining: boolean;
  highlightRowId: RelativeComparisonRowId;
  definingTagged: string;
  definingOmittedTagged?: string | null;
  nonDefiningTagged: string;
  definingMeaningUk: string;
  nonDefiningMeaningUk: string;
  conversionChangesUk: readonly string[];
}

export const RELATIVE_ANCHOR_RULE_UK =
  "Необхідна інформація (який саме?) → Defining (без ком, можна that і пропуск об'єкта). Додаткова інформація → Non-Defining (у комах, без that і без пропуску).";

export const RELATIVE_QUICK_CHECK = {
  necessaryEn: "Is the information necessary?",
  necessaryResult: "Defining (no commas)",
  necessaryUk: "Без цієї частини незрозуміло, про кого / що саме йдеться.",
  extraEn: "Is it extra information?",
  extraResult: "Non-Defining (between commas)",
  extraUk: "Речення залишається зрозумілим, навіть якщо прибрати цю частину.",
} as const;

export const RELATIVE_COMPARISON_ROWS: readonly RelativeComparisonRow[] = [
  {
    id: "commas_meaning",
    definingHeader: "NO COMMAS",
    definingDescription:
      "INFORMATION that is NECESSARY to distinguish which thing/person we talk about.",
    definingDescriptionUk:
      "Обов'язкова інформація — уточнює, про кого чи про що саме йдеться.",
    definingExamples: [
      {
        tagged: "I called my brother [[who lives in Ontario]].",
        note: "(= I have more than one brother, and I called the one that lives in Ontario)",
      },
      {
        tagged: "A scientist [[who discovered radioactivity]] changed science.",
        note: "(essential → defining)",
      },
    ],
    nonDefiningHeader: "BETWEEN COMMAS",
    nonDefiningDescription:
      "EXTRA INFORMATION that is NOT NECESSARY to distinguish which thing/person we talk about.",
    nonDefiningDescriptionUk:
      "Додаткова інформація — її можна прибрати, і зміст залишиться зрозумілим.",
    nonDefiningExamples: [
      {
        tagged: "My brother, [[who lives in Ontario]], is older.",
        note: "(= I have only one brother and I'm just mentioning that he lives in Ontario)",
      },
      {
        tagged: "Marie Curie, [[who discovered radioactivity]], changed science.",
        note: "(extra → non-defining)",
      },
    ],
  },
  {
    id: "that_rule",
    definingHeader: "THAT can replace WHO / WHICH",
    definingDescriptionUk:
      "У Defining можна вільно замінювати who або which на that.",
    definingExamples: [
      {
        tagged: "That's the mug [[which/that she likes best]].",
      },
      {
        tagged: "I didn't know the man [[who/that was there]].",
      },
      {
        tagged: "He created products [[that people use every day]].",
      },
    ],
    nonDefiningHeader: "We cannot use THAT",
    nonDefiningDescriptionUk:
      "Після коми у Non-Defining слово that категорично заборонене.",
    nonDefiningExamples: [
      {
        tagged: "These bikes, [[which cost a fortune]], are made in Japan.",
        wrongNote: "NOT that cost a fortune",
      },
      {
        tagged: "Steve Jobs, [[who created Apple]], changed technology.",
        wrongNote: "NOT Steve Jobs, that created Apple...",
      },
    ],
  },
  {
    id: "omission",
    definingHeader: "We can omit WHO / WHICH / THAT when followed by Subject + Verb",
    definingDescriptionUk:
      "Якщо після who/which/that стоїть підмет + дієслово (займенник = додаток), його можна прибрати.",
    definingExamples: [
      {
        tagged: "Do you like the song [[(which/that)]] {{I wrote}}?",
      },
      {
        tagged: "That's the man [[(who/that)]] {{I like}}.",
      },
      {
        tagged: "He created products [[(that)]] {{people use}} every day.",
      },
    ],
    definingExtraWarning: {
      good: "This is a scientist who discovered radioactivity.",
      bad: "This is a scientist discovered radioactivity.",
      noteUk: "Коли who/which/that — підмет (далі одразу дієслово), опускати НЕ можна.",
    },
    nonDefiningHeader: "WHO / WHICH cannot be omitted",
    nonDefiningDescriptionUk:
      "У Non-Defining відносний займенник завжди залишається, навіть коли він додаток.",
    nonDefiningExamples: [
      {
        tagged: "They introduced me to John, [[who]] {{I liked immediately}}.",
        wrongNote: "NOT to John, I liked...",
      },
    ],
  },
];

export const RELATIVE_PRONOUN_GUIDE: readonly RelativePronounGuideItem[] = [
  {
    pronoun: "who",
    meaningEn: "people",
    meaningUk: "люди",
    allowedInNonDefining: true,
    definingExampleTagged: "This is a scientist [[who]] discovered radioactivity.",
    nonDefiningExampleTagged:
      "Steve Jobs, [[who]] created Apple, changed technology.",
  },
  {
    pronoun: "which",
    meaningEn: "things",
    meaningUk: "речі / ідеї",
    allowedInNonDefining: true,
    definingExampleTagged:
      "He is known for ideas [[which]] many people consider ambitious.",
    nonDefiningExampleTagged:
      "These bikes, [[which]] cost a fortune, are made in Japan.",
  },
  {
    pronoun: "that",
    meaningEn: "people or things",
    meaningUk: "люди або речі (ТІЛЬКИ Defining)",
    allowedInNonDefining: false,
    definingExampleTagged:
      "She conducted research [[that]] helped develop new medical treatments.",
  },
  {
    pronoun: "where",
    meaningEn: "places",
    meaningUk: "місця",
    allowedInNonDefining: true,
    definingExampleTagged:
      "He works in industries [[where]] new technology develops very quickly.",
    nonDefiningExampleTagged:
      "Silicon Valley, [[where]] many tech companies are based, is very famous.",
  },
  {
    pronoun: "when",
    meaningEn: "time",
    meaningUk: "час",
    allowedInNonDefining: true,
    definingExampleTagged:
      "She began her activism at a time [[when]] many people ignored climate change.",
    nonDefiningExampleTagged:
      "1903, [[when]] she won her first Nobel Prize, changed science forever.",
  },
  {
    pronoun: "whose",
    meaningEn: "possession",
    meaningUk: "приналежність (чий / чия)",
    allowedInNonDefining: true,
    definingExampleTagged:
      "She was the first person [[whose]] work won two Nobel Prizes.",
    nonDefiningExampleTagged:
      "Steve Jobs, [[whose]] ideas changed technology, influenced modern life.",
  },
];

export const RELATIVE_CONVERSION_PAIRS: readonly RelativeConversionPair[] = [
  {
    id: "brother-ontario",
    shortLabel: "Brother · Ontario",
    titleUk: "Коми змінюють значення речення",
    pronoun: "who",
    pronounRole: "subject",
    canOmitInDefining: false,
    highlightRowId: "commas_meaning",
    definingTagged: "I called my brother [[who lives in Ontario]].",
    definingOmittedTagged: null,
    nonDefiningTagged: "My brother, [[who lives in Ontario]], is older.",
    definingMeaningUk:
      "У мене кілька братів, і я подзвонив саме тому, який живе в Онтаріо (необхідне уточнення).",
    nonDefiningMeaningUk:
      "У мене лише один брат, і я просто додаю побіжний факт, що він живе в Онтаріо.",
    conversionChangesUk: [
      "Додаються / прибираються коми навколо «who lives in Ontario»",
      "Змінюється логіка: один із кількох братів (Defining) ↔ єдиний брат + додатковий факт (Non-Defining)",
      "У Defining «who» можна замінити на «that», а в Non-Defining — лише «who»",
    ],
  },
  {
    id: "marie-curie",
    shortLabel: "Marie Curie",
    titleUk: "Загальний іменник ↔ Власна назва",
    pronoun: "who",
    pronounRole: "subject",
    canOmitInDefining: false,
    highlightRowId: "commas_meaning",
    definingTagged:
      "A scientist [[who discovered radioactivity]] changed science.",
    definingOmittedTagged: null,
    nonDefiningTagged:
      "Marie Curie, [[who discovered radioactivity]], changed science.",
    definingMeaningUk:
      "Уточнюємо, який саме вчений змінив науку — без підрядного речення незрозуміло, про кого йдеться.",
    nonDefiningMeaningUk:
      "Marie Curie вже конкретно визначена особа; підрядне речення в комах дає додатковий біографічний факт.",
    conversionChangesUk: [
      "Неозначений іменник «A scientist» ↔ конкретна власна назва «Marie Curie»",
      "Навколо додаткової інформації ставляться коми: «, who discovered radioactivity, »",
      "«who» є підметом (далі дієслово «discovered»), тому його не можна опустити в обох варіантах",
    ],
  },
  {
    id: "bikes-that-which",
    shortLabel: "Bikes · that → which",
    titleUk: "Заборона «that» у Non-Defining",
    pronoun: "which",
    pronounRole: "subject",
    canOmitInDefining: false,
    highlightRowId: "that_rule",
    definingTagged: "The bikes [[that cost a fortune]] are made in Japan.",
    definingOmittedTagged: null,
    nonDefiningTagged:
      "These bikes, [[which cost a fortune]], are made in Japan.",
    definingMeaningUk:
      "Тільки ті велосипеди, які коштують цілий статок, зроблені в Японії (виокремлюємо групу).",
    nonDefiningMeaningUk:
      "Усі ці конкретні велосипеди зроблені в Японії (і між іншим, вони коштують цілий статок).",
    conversionChangesUk: [
      "«that» у Defining обов'язково замінюється на «which» у Non-Defining (після коми «that» заборонено)",
      "«The bikes» стає «These bikes», бо іменник уже визначений контекстом",
      "Додаються коми навколо «, which cost a fortune, »",
    ],
  },
  {
    id: "products-omit",
    shortLabel: "Products · (omit)",
    titleUk: "Пропуск займенника-додатка (Subject + Verb)",
    pronoun: "which",
    pronounRole: "object",
    canOmitInDefining: true,
    highlightRowId: "omission",
    definingTagged: "He created products [[that]] {{people use}} every day.",
    definingOmittedTagged: "He created products {{people use}} every day.",
    nonDefiningTagged:
      "He created the iPhone, [[which]] {{people use}} every day.",
    definingMeaningUk:
      "Йдеться саме про ті продукти, якими люди користуються щодня (можна прибрати «that/which»).",
    nonDefiningMeaningUk:
      "«the iPhone» уже конкретна річ; «, which people use every day» — додатковий коментар, який не можна скоротити.",
    conversionChangesUk: [
      "У Defining після «that» іде підмет + дієслово («people use»), тому займенник можна опустити",
      "У Non-Defining обов'язково ставимо кому, змінюємо «that» → «which» і НЕ можемо опустити займенник",
      "Загальне «products» уточнюється до конкретного «the iPhone»",
    ],
  },
  {
    id: "john-object",
    shortLabel: "John · object who",
    titleUk: "Додаток «who»: пропуск у Defining vs обов'язковий у Non-Defining",
    pronoun: "who",
    pronounRole: "object",
    canOmitInDefining: true,
    highlightRowId: "omission",
    definingTagged: "That's the man [[who/that]] {{I liked immediately}}.",
    definingOmittedTagged: "That's the man {{I liked immediately}}.",
    nonDefiningTagged:
      "They introduced me to John, [[who]] {{I liked immediately}}.",
    definingMeaningUk:
      "Вказуємо, який саме це чоловік; оскільки далі «I liked» (Subject + Verb), «who/that» можна прибрати.",
    nonDefiningMeaningUk:
      "John уже названий по імені, тому «, who I liked immediately» — додаткова інформація (не можна писати «to John, I liked...»).",
    conversionChangesUk: [
      "У Defining можна прибрати «who/that» перед «I liked»",
      "У Non-Defining перед «who» ставиться кома, «that» заборонене, і «who» не можна опускати",
    ],
  },
  {
    id: "steve-jobs-whose",
    shortLabel: "Steve Jobs · whose",
    titleUk: "Приналежність «whose» у двох типах речень",
    pronoun: "whose",
    pronounRole: "possessive",
    canOmitInDefining: false,
    highlightRowId: "that_rule",
    definingTagged:
      "A businessman [[whose ideas combined technology and design]] influenced modern life.",
    definingOmittedTagged: null,
    nonDefiningTagged:
      "Steve Jobs, [[whose ideas changed technology]], influenced modern life.",
    definingMeaningUk:
      "Визначаємо, про якого бізнесмена йдеться — через його ідеї.",
    nonDefiningMeaningUk:
      "Steve Jobs вже відомий; частина з «whose» у комах додає характеристику.",
    conversionChangesUk: [
      "«whose» використовується для приналежності в обох типах речень і ніколи не опускається",
      "У Non-Defining додаються коми навколо «, whose ideas changed technology, »",
    ],
  },
  {
    id: "silicon-valley-where",
    shortLabel: "Silicon Valley · where",
    titleUk: "Місце з «where»: Defining ↔ Non-Defining",
    pronoun: "where",
    pronounRole: "adverbial",
    canOmitInDefining: false,
    highlightRowId: "commas_meaning",
    definingTagged:
      "He works in an area [[where many tech companies are based]].",
    definingOmittedTagged: null,
    nonDefiningTagged:
      "Silicon Valley, [[where many tech companies are based]], is very famous.",
    definingMeaningUk:
      "Уточнюємо, в якій саме місцевості він працює — без «where...» іменник «an area» занадто загальний.",
    nonDefiningMeaningUk:
      "«Silicon Valley» — унікальна власна назва, тому «, where many tech companies are based, » є додатковим описом.",
    conversionChangesUk: [
      "«an area» (загальне) ↔ «Silicon Valley» (конкретна назва)",
      "У Non-Defining підрядна частина з «where» відокремлюється комами з обох боків",
    ],
  },
];
