export type BeVsDoBranch = "to_do" | "to_be";
export type BeVsDoPolarity = "positive" | "negative" | "question";

export const BE_VS_DO_ANCHOR_RULE_UK =
  "Запитай «В реченні є дієслово?»: Так (дія) → працюємо з дієсловом (V0 / V-s, don't / doesn't, Do / Does); Ні (стан, опис, професія) → ставимо відповідну форму 'to be' (am / is / are).";

export interface BeVsDoPolarityOption {
  id: BeVsDoPolarity;
  symbol: "+" | "-" | "?";
  labelUk: string;
  toDoStepTitleUk: string;
  toDoFormula: string;
  toBeStepTitleUk: string;
  toBeFormula: string;
  toBeRuleDescriptionUk: string;
}

export const BE_VS_DO_POLARITY_OPTIONS: readonly BeVsDoPolarityOption[] = [
  {
    id: "positive",
    symbol: "+",
    labelUk: "Ствердження",
    toDoStepTitleUk: "Працюємо з дієсловом, яке є (міняємо форми і т.д.)",
    toDoFormula: "S + V0 / V-s",
    toBeStepTitleUk: "Використовуємо відповідну форму 'to be'",
    toBeFormula: "S + am / is / are",
    toBeRuleDescriptionUk:
      "По правилу S + V (де S = підмет, V = присудок-дієслово) визначену форму 'to be' ставимо після підмета.",
  },
  {
    id: "negative",
    symbol: "-",
    labelUk: "Заперечення",
    toDoStepTitleUk:
      "Ставимо don't / doesn't перед дієсловом (дієслово без -s!)",
    toDoFormula: "S + don't / doesn't + V0",
    toBeStepTitleUk: "Додаємо частку not до форми 'to be' (без do/does!)",
    toBeFormula: "S + am not / isn't / aren't",
    toBeRuleDescriptionUk:
      "У запереченні 'to be' сам бере на себе not (am not / is not / are not) — don't або doesn't не додаємо!",
  },
  {
    id: "question",
    symbol: "?",
    labelUk: "Питання",
    toDoStepTitleUk:
      "Виносимо Do / Does перед підметом, основне дієслово у V0",
    toDoFormula: "Do / Does + S + V0?",
    toBeStepTitleUk:
      "Виносимо am / is / are перед підметом (інверсія, без Do/Does!)",
    toBeFormula: "Am / Is / Are + S ...?",
    toBeRuleDescriptionUk:
      "У питанні форма 'to be' сама виходить на перше місце перед підметом — допоміжне Do / Does не потрібне!",
  },
];

export interface BeVsDoPronounMapping {
  id: string;
  nounUk: string;
  pronounEn: string;
  beForm: "am" | "is" | "are";
}

export const BE_VS_DO_PRONOUN_MAPPINGS: readonly BeVsDoPronounMapping[] = [
  { id: "house", nounUk: "дім (він)", pronounEn: "it", beForm: "is" },
  { id: "cat", nounUk: "кішка (вона)", pronounEn: "it / she", beForm: "is" },
  { id: "friend", nounUk: "мій друг (він)", pronounEn: "he", beForm: "is" },
  {
    id: "names",
    nounUk: "Катя і Марина (вони)",
    pronounEn: "they",
    beForm: "are",
  },
];

export interface BeVsDoFormGroup {
  subject: string;
  form: string;
}

export const BE_VS_DO_TO_BE_FORMS: Record<
  BeVsDoPolarity,
  readonly BeVsDoFormGroup[]
> = {
  positive: [
    { subject: "I", form: "am" },
    { subject: "He / She / It", form: "is" },
    { subject: "We / You / They", form: "are" },
  ],
  negative: [
    { subject: "I", form: "am not ('m not)" },
    { subject: "He / She / It", form: "isn't (is not)" },
    { subject: "We / You / They", form: "aren't (are not)" },
  ],
  question: [
    { subject: "Am", form: "I ...?" },
    { subject: "Is", form: "he / she / it ...?" },
    { subject: "Are", form: "we / you / they ...?" },
  ],
};

export interface BeVsDoExampleItem {
  id: string;
  forms: Record<
    BeVsDoPolarity,
    {
      uk: string;
      enTagged: string;
    }
  >;
}

export const BE_VS_DO_TO_DO_EXAMPLES: readonly BeVsDoExampleItem[] = [
  {
    id: "work-farm",
    forms: {
      positive: {
        uk: "Я працюю на фермі",
        enTagged: "I [[work]] on the farm.",
      },
      negative: {
        uk: "Я не працюю на фермі",
        enTagged: "I [[don't]] {{work}} on the farm.",
      },
      question: {
        uk: "Ти працюєш на фермі?",
        enTagged: "[[Do]] you {{work}} on the farm?",
      },
    },
  },
  {
    id: "goes-school",
    forms: {
      positive: {
        uk: "Він ходить в школу",
        enTagged: "He [[goes]] to school.",
      },
      negative: {
        uk: "Він не ходить в школу",
        enTagged: "He [[doesn't]] {{go}} to school.",
      },
      question: {
        uk: "Він ходить в школу?",
        enTagged: "[[Does]] he {{go}} to school?",
      },
    },
  },
  {
    id: "live-kyiv",
    forms: {
      positive: {
        uk: "Вони живуть у Києві",
        enTagged: "They [[live]] in Kyiv.",
      },
      negative: {
        uk: "Вони не живуть у Києві",
        enTagged: "They [[don't]] {{live}} in Kyiv.",
      },
      question: {
        uk: "Вони живуть у Києві?",
        enTagged: "[[Do]] they {{live}} in Kyiv?",
      },
    },
  },
];

export const BE_VS_DO_TO_BE_EXAMPLES: readonly BeVsDoExampleItem[] = [
  {
    id: "glad",
    forms: {
      positive: {
        uk: "Я радий",
        enTagged: "I [[am]] glad.",
      },
      negative: {
        uk: "Я не радий",
        enTagged: "I [[am not]] glad.",
      },
      question: {
        uk: "Я радий? / Ти радий?",
        enTagged: "[[Am]] I glad? / [[Are]] you glad?",
      },
    },
  },
  {
    id: "friends",
    forms: {
      positive: {
        uk: "Вони друзі",
        enTagged: "They [[are]] friends.",
      },
      negative: {
        uk: "Вони не друзі",
        enTagged: "They [[aren't]] friends.",
      },
      question: {
        uk: "Вони друзі?",
        enTagged: "[[Are]] they friends?",
      },
    },
  },
  {
    id: "friend-singer",
    forms: {
      positive: {
        uk: "Мій друг співак",
        enTagged: "My friend [[is]] a singer.",
      },
      negative: {
        uk: "Мій друг не співак",
        enTagged: "My friend [[isn't]] a singer.",
      },
      question: {
        uk: "Мій друг співак?",
        enTagged: "[[Is]] my friend a singer?",
      },
    },
  },
];
