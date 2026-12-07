export type PastVsPerfectChoice = "past_simple" | "present_perfect";

export const PAST_VS_PERFECT_ANCHOR_RULE_UK =
  "Запитай «Коли відбулася дія?»: є yesterday / last / ago / when → Past Simple; усе інше (без точного «коли», досвід, результат зараз) → Present Perfect.";

export interface PastVsPerfectRuleItem {
  id: string;
  choice: PastVsPerfectChoice;
  triggerLabel: string;
  categoryUk: string;
  hintUk: string;
  sampleTagged: string;
  contrastTagged: string;
  contrastNoteUk: string;
}

export const ALL_PAST_VS_PERFECT_RULES: readonly PastVsPerfectRuleItem[] = [
  {
    id: "ps-yesterday",
    choice: "past_simple",
    triggerLabel: "yesterday",
    categoryUk: "Вчора / позавчора",
    hintUk: "Завершений день у минулому — відповідь на «Коли?».",
    sampleTagged: "I [[saw]] this movie {{yesterday}}.",
    contrastTagged: "I [[have seen]] this movie {{already}}.",
    contrastNoteUk:
      "З yesterday час уже закритий у минулому → лише Past Simple (не *have seen yesterday).",
  },
  {
    id: "ps-last",
    choice: "past_simple",
    triggerLabel: "last week / month / year",
    categoryUk: "Минулого тижня / року",
    hintUk: "Слово last чітко фіксує завершений відрізок часу.",
    sampleTagged: "We [[visited]] Rome {{last summer}}.",
    contrastTagged: "We [[have visited]] Rome {{three times}}.",
    contrastNoteUk:
      "last summer називає «коли саме» → Past Simple; кількість разів за життя → Present Perfect.",
  },
  {
    id: "ps-ago",
    choice: "past_simple",
    triggerLabel: "... ago",
    categoryUk: "Скількись тому",
    hintUk: "Маркер ago завжди прив'язує дію до точки в минулому.",
    sampleTagged: "She [[finished]] work {{two hours ago}}.",
    contrastTagged: "She [[has]] {{just}} [[finished]] work.",
    contrastNoteUk:
      "two hours ago відповідає на питання «Коли?»; без ago важливий сам факт зараз (just finished).",
  },
  {
    id: "ps-when",
    choice: "past_simple",
    triggerLabel: "when ... (питання або умова часу)",
    categoryUk: "Коли саме? (When ...?)",
    hintUk: "Питання When...? та підрядні з when у минулому — завжди Past Simple.",
    sampleTagged: "{{When}} [[did]] you [[buy]] this car?",
    contrastTagged: "I [[have bought]] a new car!",
    contrastNoteUk:
      "Щойно питаємо When...? — шукаємо момент у минулому (Past Simple), а новина без часу — Present Perfect.",
  },
  {
    id: "ps-exact-date",
    choice: "past_simple",
    triggerLabel: "in 2020 / at 5 pm / on Monday",
    categoryUk: "Точна дата, година або факт із минулого",
    hintUk: "Будь-який закритий момент у минулому працює як відповідь на «Коли?».",
    sampleTagged: "He [[moved]] to Kyiv {{in 2022}}.",
    contrastTagged: "He [[has]] already [[moved]] to Kyiv.",
    contrastNoteUk:
      "Точний рік (in 2022) прив'язує подію до минулого; без року фокус на результаті зараз.",
  },
  {
    id: "pp-no-time-result",
    choice: "present_perfect",
    triggerLabel: "без маркера «коли» (результат)",
    categoryUk: "Важливий результат зараз",
    hintUk: "Час дії не названо — головне, що маємо наслідок у теперішньому.",
    sampleTagged: "I [[have lost]] my keys — I can't get in!",
    contrastTagged: "I [[lost]] my keys {{yesterday}}, so I called a locksmith.",
    contrastNoteUk:
      "Без «коли» бачимо результат зараз (ключів досі нема) → Present Perfect; з yesterday → Past Simple.",
  },
  {
    id: "pp-experience",
    choice: "present_perfect",
    triggerLabel: "ever / never (досвід)",
    categoryUk: "Життєвий досвід до тепер",
    hintUk: "Питаємо не «коли», а «чи було взагалі у твоєму житті».",
    sampleTagged: "[[Have]] you {{ever}} [[been]] to London?",
    contrastTagged: "{{When}} [[did]] you [[go]] to London?",
    contrastNoteUk:
      "Спочатку питаємо про досвід (Have you ever been...?), а якщо відповідь «так» — уточнюємо «коли» у Past Simple!",
  },
  {
    id: "pp-already-just-yet",
    choice: "present_perfect",
    triggerLabel: "already / just / yet",
    categoryUk: "Вже / щойно / ще ні",
    hintUk: "Маркери новини й готовності на момент зараз, без точної дати.",
    sampleTagged: "They [[have]] {{already}} [[sent]] the email.",
    contrastTagged: "They [[sent]] the email {{at 9 a.m.}}.",
    contrastNoteUk:
      "already / just / yet не називають час у минулому, а лише показують стан справ на цю мить.",
  },
  {
    id: "pp-unfinished-period",
    choice: "present_perfect",
    triggerLabel: "today / this week / this year",
    categoryUk: "Незавершений період часу",
    hintUk: "Період ще триває зараз — це НЕ yesterday чи last week.",
    sampleTagged: "I [[have drunk]] three coffees {{today}}.",
    contrastTagged: "I [[drank]] three coffees {{yesterday}}.",
    contrastNoteUk:
      "Сьогодні (today) ще не закінчилося → Present Perfect; вчора (yesterday) вже завершилося → Past Simple.",
  },
  {
    id: "pp-recently-so-far",
    choice: "present_perfect",
    triggerLabel: "recently / lately / so far",
    categoryUk: "Нещодавно / наразі",
    hintUk: "Підсумок за останній час аж до сьогодні без фіксованої дати.",
    sampleTagged: "She [[has written]] four articles {{recently}}.",
    contrastTagged: "She [[wrote]] four articles {{last month}}.",
    contrastNoteUk:
      "recently / so far тримають зв'язок із теперішнім; last month відрізає подію в минулому.",
  },
];

export interface PastVsPerfectComparisonPair {
  id: string;
  labelUk: string;
  ukIdea: string;
  recommendedChoice: PastVsPerfectChoice;
  cueLabel: string;
  ruleId: string;
  pastSimpleTagged: string;
  presentPerfectTagged: string;
  pastSimpleReasonUk: string;
  presentPerfectReasonUk: string;
}

export const PAST_VS_PERFECT_COMPARISON_PAIRS: readonly PastVsPerfectComparisonPair[] =
  [
    {
      id: "pair-movie-last-week",
      labelUk: "Фільм минулого тижня vs уже",
      ukIdea: "Я бачив цей фільм минулого тижня.",
      recommendedChoice: "past_simple",
      cueLabel: "last week → коли?",
      ruleId: "ps-last",
      pastSimpleTagged: "I [[saw]] this movie {{last week}}.",
      presentPerfectTagged: "I [[have]] {{already}} [[seen]] this movie.",
      pastSimpleReasonUk:
        "Є чітке «коли?» (last week — минулий тиждень уже завершився).",
      presentPerfectReasonUk:
        "Без «last week»: кажемо взагалі про факт/досвід (я вже його бачив).",
    },
    {
      id: "pair-keys-result",
      labelUk: "Загублені ключі (результат)",
      ukIdea: "Я загубив свої ключі (і не можу зайти).",
      recommendedChoice: "present_perfect",
      cueLabel: "без «коли» · результат зараз",
      ruleId: "pp-no-time-result",
      pastSimpleTagged: "I [[lost]] my keys {{yesterday}}.",
      presentPerfectTagged: "I [[have lost]] my keys.",
      pastSimpleReasonUk:
        "Підходить, коли додаємо «коли саме» (yesterday / 10 minutes ago) або розповідаємо історію.",
      presentPerfectReasonUk:
        "Часу «коли» немає — важливий результат прямо зараз: ключів немає, двері зачинені.",
    },
    {
      id: "pair-london-experience",
      labelUk: "Досвід: чи був у Лондоні?",
      ukIdea: "Ти коли-небудь був у Лондоні?",
      recommendedChoice: "present_perfect",
      cueLabel: "ever · життєвий досвід",
      ruleId: "pp-experience",
      pastSimpleTagged: "{{When}} [[did]] you [[visit]] London?",
      presentPerfectTagged: "[[Have]] you {{ever}} [[been]] to London?",
      pastSimpleReasonUk:
        "Слово When...? запитує конкретну дату чи поїздку в минулому.",
      presentPerfectReasonUk:
        "Ever питає про життєвий досвід до тепер, не про конкретний рік.",
    },
    {
      id: "pair-email-ago",
      labelUk: "Лист 2 години тому vs щойно",
      ukIdea: "Вона надіслала звіт дві години тому.",
      recommendedChoice: "past_simple",
      cueLabel: "two hours ago → коли?",
      ruleId: "ps-ago",
      pastSimpleTagged: "She [[sent]] the report {{two hours ago}}.",
      presentPerfectTagged: "She [[has]] {{just}} [[sent]] the report.",
      pastSimpleReasonUk:
        "Слово ago завжди фіксує точку у минулому → обов'язково Past Simple.",
      presentPerfectReasonUk:
        "Без ago: «щойно надіслала» (just) — новина важлива прямо зараз.",
    },
    {
      id: "pair-car-today",
      labelUk: "Купівля авто: сьогодні vs вчора",
      ukIdea: "Ми сьогодні вже бачили три квартири.",
      recommendedChoice: "present_perfect",
      cueLabel: "today · період ще триває",
      ruleId: "pp-unfinished-period",
      pastSimpleTagged: "We [[saw]] three apartments {{yesterday}}.",
      presentPerfectTagged: "We [[have seen]] three apartments {{today}}.",
      pastSimpleReasonUk:
        "Вчора (yesterday) вже закінчилося → фіксуємо завершений факт.",
      presentPerfectReasonUk:
        "Сьогодні (today) ще триває → не входить до списку yesterday/last/ago/when.",
    },
    {
      id: "pair-already-yesterday-trap",
      labelUk: "Пастка: чи закінчив роботу?",
      ukIdea: "Коли ти закінчив цей проєкт?",
      recommendedChoice: "past_simple",
      cueLabel: "when → питання «Коли?»",
      ruleId: "ps-when",
      pastSimpleTagged: "{{When}} [[did]] you [[finish]] the project?",
      presentPerfectTagged: "[[Have]] you [[finished]] the project {{yet}}?",
      pastSimpleReasonUk:
        "When прямо питає час завершення у минулому → лише Past Simple.",
      presentPerfectReasonUk:
        "Yet запитує про результат на цю мить («ти вже закінчив чи ще ні?»).",
    },
  ];
