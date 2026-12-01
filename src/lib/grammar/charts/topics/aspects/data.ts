import type {
  ResolvedTimeMarker,
  SentenceSegment,
  TimeMarkerSpec,
} from "@/lib/grammar/charts/tagging";

// ─────────────────────────────────────────────────────────────────
// 1. АСПЕКТИ × ЧАС (МАТРИЦЯ 3 × 4)
// ─────────────────────────────────────────────────────────────────

export type AspectTime = "past" | "present" | "future";
export type AspectType =
  | "simple"
  | "continuous"
  | "perfect"
  | "perfect_continuous";
export type AspectCellKey = `${AspectTime}_${AspectType}`;

export function resolveAspectType(
  isContinuous: boolean,
  isPerfect: boolean,
): AspectType {
  if (isContinuous && isPerfect) return "perfect_continuous";
  if (isContinuous) return "continuous";
  if (isPerfect) return "perfect";
  return "simple";
}

export function getAspectCellKey(
  time: AspectTime,
  aspect: AspectType,
): AspectCellKey {
  return `${time}_${aspect}`;
}

export interface TimeAxisOption {
  key: AspectTime;
  slot: 0 | 1 | 2;
  labelEn: string;
  labelUk: string;
  tickLabelUk: string;
  cutoffLabelUk: string;
}

export const TIME_AXIS_OPTIONS: readonly TimeAxisOption[] = [
  {
    key: "past",
    slot: 0,
    labelEn: "Past",
    labelUk: "Минуле",
    tickLabelUk: "Past · Минуле",
    cutoffLabelUk: "до моменту в минулому (arrived / 5 pm)",
  },
  {
    key: "present",
    slot: 1,
    labelEn: "Present",
    labelUk: "Теперішнє",
    tickLabelUk: "Present · NOW",
    cutoffLabelUk: "до ЗАРАЗ (NOW)",
  },
  {
    key: "future",
    slot: 2,
    labelEn: "Future",
    labelUk: "Майбутнє",
    tickLabelUk: "Future · Майбутнє",
    cutoffLabelUk: "до моменту в майбутньому (by Friday)",
  },
] as const;

export interface AspectDefinition {
  key: AspectType;
  title: string;
  explanationUk: string;
  detailUk: string;
}

export const ASPECT_DEFINITIONS: readonly AspectDefinition[] = [
  {
    key: "simple",
    title: "Simple",
    explanationUk: "регулярна подія",
    detailUk: "Факт, звичка або регулярна повторювана дія у вибраному часі.",
  },
  {
    key: "continuous",
    title: "Continuous",
    explanationUk: "має продовжуваність",
    detailUk: "Дія в процесі, триває у певний момент часу.",
  },
  {
    key: "perfect",
    title: "Perfect",
    explanationUk: 'Подія яка завершена "до" якогось часу',
    detailUk: "Важливий результат або факт завершення ДО певної межі на осі часу.",
  },
  {
    key: "perfect_continuous",
    title: "Perfect-Continuous",
    explanationUk: "комбінація попередніх",
    detailUk:
      "Дія тривала безперервно (мала продовжуваність) ДО певної межі часу.",
  },
] as const;

export type AspectGraphVariant =
  | "single_fact"
  | "general_truth"
  | "habit_regular"
  | "sequence"
  | "timetable_future"
  | "future_time_clause"
  | "point_in_progress"
  | "duration_span"
  | "parallel_long"
  | "interrupted"
  | "future_arrangement"
  | "developing_trend"
  | "before_cutoff"
  | "life_experience"
  | "duration_up_to_cutoff";

export interface AspectUseCaseSpec {
  labelUk: string;
  graphVariant: AspectGraphVariant;
  exampleTagged: string;
  defaultPrimaryLabel?: string;
  defaultSecondaryLabel?: string;
  defaultCutoffLabel?: string;
}

export interface ResolvedUseCase {
  index: number;
  label: string;
  graphVariant: AspectGraphVariant;
  isActive: boolean;
}

export interface AspectTimelineLabels {
  primaryLabel: string | null;
  secondaryLabel: string | null;
  tertiaryLabel: string | null;
  durationOrStartLabel: string | null;
  cutoffLabel: string;
}

export interface AspectMatrixCellMeta {
  tenseName: string;
  shortFormula: string;
  formula: string;
  explanationUk: string;
  useCasesUk: readonly string[];
  useCaseSpecs: readonly AspectUseCaseSpec[];
  timeCueExample: string;
  timeMarkers: readonly TimeMarkerSpec[];
}

export const ASPECT_MATRIX_META: Record<AspectCellKey, AspectMatrixCellMeta> = {
  past_simple: {
    tenseName: "Past Simple",
    shortFormula: "V2 / -ed",
    formula: "S + V2 (або did + V0)",
    explanationUk: "Завершена або регулярна подія в минулому.",
    useCasesUk: [
      "Факти в минулому",
      "Регулярні дії раніше (used to)",
      "Послідовні дії одна за одною",
    ],
    useCaseSpecs: [
      {
        labelUk: "Факти в минулому",
        graphVariant: "single_fact",
        exampleTagged: "I [[finished]] the project {{yesterday}}.",
        defaultPrimaryLabel: "finished",
        defaultSecondaryLabel: "yesterday",
      },
      {
        labelUk: "Регулярні дії раніше (used to)",
        graphVariant: "habit_regular",
        exampleTagged: "I [[used to walk]] to school {{every day}}.",
        defaultPrimaryLabel: "used to walk",
        defaultSecondaryLabel: "every day",
      },
      {
        labelUk: "Послідовні дії одна за одною",
        graphVariant: "sequence",
        exampleTagged: "I [[woke up]], {{made}} coffee, and <<left>> home.",
        defaultPrimaryLabel: "woke up",
        defaultSecondaryLabel: "made",
      },
    ],
    timeCueExample: "yesterday / last week",
    timeMarkers: [
      { id: "yesterday", label: "yesterday", pattern: /\byesterday\b/i },
      {
        id: "last",
        label: "last week / year",
        pattern: /\blast\s+(night|week|month|year|summer|winter|monday|tuesday|wednesday|thursday|friday|saturday|sunday|time)\b/i,
      },
      { id: "ago", label: "... ago", pattern: /\bago\b/i },
      { id: "in-year", label: "in 2020", pattern: /\bin\s+(19|20)\d{2}\b/i },
      { id: "when", label: "when ...", pattern: /\bwhen\b/i },
    ],
  },
  past_continuous: {
    tenseName: "Past Continuous",
    shortFormula: "was / were + V-ing",
    formula: "S + was / were + V-ing",
    explanationUk: "Тривалий процес у конкретний момент минулого.",
    useCasesUk: [
      "У конкретний час (at 7 yesterday)",
      "Тривалість (from ... to / all morning)",
      "2 паралельні тривалі дії (while / as)",
      "Тривала дія, перервана коротшою (when + V2)",
    ],
    useCaseSpecs: [
      {
        labelUk: "У конкретний час (at 7 yesterday)",
        graphVariant: "point_in_progress",
        exampleTagged: "I [[was doing]] my classes {{at 7 pm yesterday}}.",
        defaultPrimaryLabel: "was doing",
        defaultSecondaryLabel: "at 7 pm yesterday",
      },
      {
        labelUk: "Тривалість (from ... to / all morning)",
        graphVariant: "duration_span",
        exampleTagged: "I [[was studying]] English {{all morning}}.",
        defaultPrimaryLabel: "was studying",
        defaultSecondaryLabel: "all morning",
      },
      {
        labelUk: "2 паралельні тривалі дії (while / as)",
        graphVariant: "parallel_long",
        exampleTagged:
          "While I [[was cooking]] dinner, she {{was doing}} her homework.",
        defaultPrimaryLabel: "was cooking",
        defaultSecondaryLabel: "was doing",
      },
      {
        labelUk: "Тривала дія, перервана коротшою (when + V2)",
        graphVariant: "interrupted",
        exampleTagged: "I [[was doing]] my classes {{when dinner started}}.",
        defaultPrimaryLabel: "was doing",
        defaultSecondaryLabel: "when dinner started",
      },
    ],
    timeCueExample: "at 5 pm yesterday",
    timeMarkers: [
      {
        id: "at-time",
        label: "at 5 pm (yesterday)",
        pattern: /\bat\s+\d{1,2}(:\d{2})?\s*(am|pm|o'clock)?/i,
      },
      { id: "when", label: "when ...", pattern: /\bwhen\b/i },
      { id: "while", label: "while ...", pattern: /\bwhile\b/i },
      {
        id: "all-period",
        label: "all evening / day",
        pattern: /\ball\s+(morning|afternoon|evening|night|day|week)\b/i,
      },
      {
        id: "that-moment",
        label: "at that moment",
        pattern: /\bat\s+that\s+(moment|time)\b/i,
      },
    ],
  },
  past_perfect: {
    tenseName: "Past Perfect",
    shortFormula: "had + V3",
    formula: "S + had + V3",
    explanationUk: 'Подія, що завершилася "ДО" іншого моменту в минулому.',
    useCasesUk: [
      "Дія відбулася ДО певного моменту чи дії в минулому (before / after)",
    ],
    useCaseSpecs: [
      {
        labelUk:
          "Дія відбулася ДО певного моменту чи дії в минулому (before / after)",
        graphVariant: "before_cutoff",
        exampleTagged: "I [[had done]] my classes {{before dinner}}.",
        defaultPrimaryLabel: "had done",
        defaultCutoffLabel: "before dinner",
      },
    ],
    timeCueExample: "before we arrived",
    timeMarkers: [
      { id: "before", label: "before ...", pattern: /\bbefore\b/i },
      {
        id: "by-the-time",
        label: "by the time ...",
        pattern: /\bby\s+the\s+time\b/i,
      },
      {
        id: "by-point",
        label: "by 5 pm / by then",
        pattern: /\bby\s+/i,
        excludePattern: /\bby\s+the\s+time\b/gi,
      },
      { id: "already", label: "already", pattern: /\balready\b/i },
      { id: "after", label: "after ...", pattern: /\bafter\b/i },
    ],
  },
  past_perfect_continuous: {
    tenseName: "Past Perfect Continuous",
    shortFormula: "had been + V-ing",
    formula: "S + had been + V-ing",
    explanationUk: 'Дія тривала впродовж часу "ДО" моменту в минулому.',
    useCasesUk: [
      "Тривала або повторювана дія ДО іншої дії в минулому",
    ],
    useCaseSpecs: [
      {
        labelUk: "Тривала або повторювана дія ДО іншої дії в минулому",
        graphVariant: "duration_up_to_cutoff",
        exampleTagged:
          "I [[had been studying]] <<for two hours>> {{before dinner}}.",
        defaultPrimaryLabel: "had been studying",
        defaultCutoffLabel: "before dinner",
      },
    ],
    timeCueExample: "for an hour before...",
    timeMarkers: [
      {
        id: "for",
        label: "for ...",
        pattern: /\bfor\s+(an?\s+|one|\d+|two|three|four|five|six|ten|many|several|hours|minutes|days|weeks|months|years)/i,
      },
      { id: "since", label: "since ...", pattern: /\bsince\b/i },
      {
        id: "all-period",
        label: "all day / week",
        pattern: /\ball\s+(day|week|morning|evening|night)\b/i,
      },
      { id: "before", label: "before ...", pattern: /\bbefore\b/i },
    ],
  },
  present_simple: {
    tenseName: "Present Simple",
    shortFormula: "V1 / V-s",
    formula: "S + V1 (he/she/it + -s)",
    explanationUk: "Регулярна дія, звичка або постійний факт зараз.",
    useCasesUk: [
      "Факти та істини",
      "Регулярні дії (every / often / never)",
      "Розклади й графіки (майбутнє)",
      "Майбутнє після if / when",
      "Дія зараз зі state verbs",
      "Живі історії та жарти (storytelling)",
    ],
    useCaseSpecs: [
      {
        labelUk: "Факти та істини",
        graphVariant: "general_truth",
        exampleTagged: "Water [[boils]] at 100°C.",
        defaultPrimaryLabel: "boils",
      },
      {
        labelUk: "Регулярні дії (every / often / never)",
        graphVariant: "habit_regular",
        exampleTagged: "I [[do]] my classes {{every day}}.",
        defaultPrimaryLabel: "do",
        defaultSecondaryLabel: "every day",
      },
      {
        labelUk: "Розклади й графіки (майбутнє)",
        graphVariant: "timetable_future",
        exampleTagged: "The train [[leaves]] {{at 8 pm tomorrow}}.",
        defaultPrimaryLabel: "leaves",
        defaultSecondaryLabel: "at 8 pm tomorrow",
      },
      {
        labelUk: "Майбутнє після if / when",
        graphVariant: "future_time_clause",
        exampleTagged: "I'll call you when I [[arrive]] {{tonight}}.",
        defaultPrimaryLabel: "arrive",
        defaultSecondaryLabel: "tonight",
      },
      {
        labelUk: "Дія зараз зі state verbs",
        graphVariant: "single_fact",
        exampleTagged: "I [[know]] the answer.",
        defaultPrimaryLabel: "know",
      },
      {
        labelUk: "Живі історії та жарти (storytelling)",
        graphVariant: "sequence",
        exampleTagged:
          "He [[opens]] the door, {{looks}} around, and <<smiles>>.",
        defaultPrimaryLabel: "opens",
        defaultSecondaryLabel: "looks",
      },
    ],
    timeCueExample: "every day / usually",
    timeMarkers: [
      {
        id: "every",
        label: "every day / week",
        pattern: /\bevery\s+(day|week|month|year|morning|evening|night|time|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i,
      },
      {
        id: "usually",
        label: "usually / often",
        pattern: /\b(usually|often|normally|generally|frequently)\b/i,
      },
      { id: "always", label: "always", pattern: /\balways\b/i },
      {
        id: "sometimes",
        label: "sometimes / never",
        pattern: /\b(sometimes|rarely|seldom|never)\b/i,
      },
      {
        id: "daily",
        label: "daily / on Mondays",
        pattern: /\b(daily|weekly|monthly|on\s+(mondays|tuesdays|wednesdays|thursdays|fridays|saturdays|sundays|weekends))\b/i,
      },
    ],
  },
  present_continuous: {
    tenseName: "Present Continuous",
    shortFormula: "am / is / are + V-ing",
    formula: "S + am / is / are + V-ing",
    explanationUk: "Процес, що триває прямо зараз або у поточний період.",
    useCasesUk: [
      "Прямо зараз (now)",
      "Тимчасова дія (today / this week)",
      "Запланована домовленість у майбутньому",
      "Розвиток і зміна (more and more)",
    ],
    useCaseSpecs: [
      {
        labelUk: "Прямо зараз (now)",
        graphVariant: "point_in_progress",
        exampleTagged: "I [[am doing]] my classes {{right now}}.",
        defaultPrimaryLabel: "am doing",
        defaultSecondaryLabel: "right now",
      },
      {
        labelUk: "Тимчасова дія (today / this week)",
        graphVariant: "duration_span",
        exampleTagged: "I [[am taking]] an intensive course {{this week}}.",
        defaultPrimaryLabel: "am taking",
        defaultSecondaryLabel: "this week",
      },
      {
        labelUk: "Запланована домовленість у майбутньому",
        graphVariant: "future_arrangement",
        exampleTagged: "I [[am meeting]] my tutor {{tonight at 7}}.",
        defaultPrimaryLabel: "am meeting",
        defaultSecondaryLabel: "tonight at 7",
      },
      {
        labelUk: "Розвиток і зміна (more and more)",
        graphVariant: "developing_trend",
        exampleTagged: "My English [[is getting]] {{better and better}}.",
        defaultPrimaryLabel: "is getting",
        defaultSecondaryLabel: "better and better",
      },
    ],
    timeCueExample: "right now / at the moment",
    timeMarkers: [
      { id: "right-now", label: "right now", pattern: /\bright\s+now\b/i },
      {
        id: "now",
        label: "now",
        pattern: /\bnow\b/i,
        excludePattern: /\bright\s+now\b/gi,
      },
      {
        id: "at-the-moment",
        label: "at the moment",
        pattern: /\bat\s+the\s+moment\b/i,
      },
      {
        id: "currently",
        label: "currently",
        pattern: /\b(currently|presently)\b/i,
      },
      {
        id: "today",
        label: "today / this week",
        pattern: /\b(today|tonight|this\s+(week|month|year|morning|afternoon|evening))\b/i,
      },
    ],
  },
  present_perfect: {
    tenseName: "Present Perfect",
    shortFormula: "have / has + V3",
    formula: "S + have / has + V3",
    explanationUk: 'Подія завершилася "ДО" ЗАРАЗ і дає результат у теперішньому.',
    useCasesUk: [
      "Новини та свіжий результат",
      "Життєвий досвід (ever / never / before)",
      "Незавершений стан досі (для state verbs)",
    ],
    useCaseSpecs: [
      {
        labelUk: "Новини та свіжий результат",
        graphVariant: "before_cutoff",
        exampleTagged: "I [[have done]] my classes {{already}}.",
        defaultPrimaryLabel: "have done",
        defaultCutoffLabel: "already",
      },
      {
        labelUk: "Життєвий досвід (ever / never / before)",
        graphVariant: "life_experience",
        exampleTagged: "I [[have visited]] London {{twice}}.",
        defaultPrimaryLabel: "have visited",
        defaultSecondaryLabel: "twice",
        defaultCutoffLabel: "NOW",
      },
      {
        labelUk: "Незавершений стан досі (для state verbs)",
        graphVariant: "duration_up_to_cutoff",
        exampleTagged: "I [[have known]] her <<since 2021>>.",
        defaultPrimaryLabel: "have known",
        defaultCutoffLabel: "NOW",
      },
    ],
    timeCueExample: "already / just / by now",
    timeMarkers: [
      {
        id: "already-just",
        label: "already / just",
        pattern: /\b(already|just)\b/i,
      },
      { id: "yet", label: "yet", pattern: /\byet\b/i },
      { id: "ever-never", label: "ever / never", pattern: /\b(ever|never)\b/i },
      {
        id: "so-far",
        label: "so far / recently",
        pattern: /\b(so\s+far|recently|lately|by\s+now)\b/i,
      },
      {
        id: "this-week",
        label: "this week / today",
        pattern: /\b(today|this\s+(week|month|year|morning)|all\s+(week|day))\b/i,
      },
      {
        id: "for-since",
        label: "for / since",
        pattern: /\b(for\s+(a\s+|an\s+|\d+|two|three|four|five|many|several|hours|days|weeks|months|years)|since)\b/i,
      },
    ],
  },
  present_perfect_continuous: {
    tenseName: "Present Perfect Continuous",
    shortFormula: "have / has been + V-ing",
    formula: "S + have / has been + V-ing",
    explanationUk: 'Дія почалася раніше, тривала і триває "ДО" моменту NOW.',
    useCasesUk: [
      "Незавершена тривала дія, що триває досі (for / since)",
    ],
    useCaseSpecs: [
      {
        labelUk: "Незавершена тривала дія, що триває досі (for / since)",
        graphVariant: "duration_up_to_cutoff",
        exampleTagged: "I [[have been studying]] <<for two hours>> {{today}}.",
        defaultPrimaryLabel: "have been studying",
        defaultCutoffLabel: "today",
      },
    ],
    timeCueExample: "for 2 hours / since morning",
    timeMarkers: [
      {
        id: "for",
        label: "for ...",
        pattern: /\bfor\s+(an?\s+|one|\d+|two|three|four|five|six|ten|many|several|hours|minutes|days|weeks|months|years|a\s+long\s+time)/i,
      },
      { id: "since", label: "since ...", pattern: /\bsince\b/i },
      {
        id: "all-week",
        label: "all week / day",
        pattern: /\ball\s+(day|week|month|morning|afternoon|evening)\b/i,
      },
      {
        id: "lately",
        label: "lately / recently",
        pattern: /\b(lately|recently)\b/i,
      },
    ],
  },
  future_simple: {
    tenseName: "Future Simple",
    shortFormula: "will + V0",
    formula: "S + will + V0",
    explanationUk: "Майбутній факт, рішення або регулярна дія в майбутньому.",
    useCasesUk: [
      "Факти й прогнози в майбутньому",
      "Спонтанні рішення та обіцянки",
    ],
    useCaseSpecs: [
      {
        labelUk: "Факти й прогнози в майбутньому",
        graphVariant: "single_fact",
        exampleTagged: "I [[will finish]] my classes {{tomorrow}}.",
        defaultPrimaryLabel: "will finish",
        defaultSecondaryLabel: "tomorrow",
      },
      {
        labelUk: "Спонтанні рішення та обіцянки",
        graphVariant: "single_fact",
        exampleTagged: "Don't worry, I [[will help]] you {{right away}}.",
        defaultPrimaryLabel: "will help",
        defaultSecondaryLabel: "right away",
      },
    ],
    timeCueExample: "tomorrow / next week",
    timeMarkers: [
      { id: "tomorrow", label: "tomorrow", pattern: /\btomorrow\b/i },
      {
        id: "next",
        label: "next week / year",
        pattern: /\bnext\s+(week|month|year|summer|winter|monday|tuesday|wednesday|thursday|friday|saturday|sunday|time)\b/i,
      },
      {
        id: "tonight-soon",
        label: "tonight / soon",
        pattern: /\b(tonight|soon|later)\b/i,
      },
      {
        id: "in-future",
        label: "in a few days",
        pattern: /\bin\s+(a\s+|an\s+|\d+|two|three|five|ten|few|some)\s*(minutes?|hours?|days?|weeks?|months?|years?)\b/i,
      },
    ],
  },
  future_continuous: {
    tenseName: "Future Continuous",
    shortFormula: "will be + V-ing",
    formula: "S + will be + V-ing",
    explanationUk: "Тривалий процес у конкретний момент у майбутньому.",
    useCasesUk: [
      "У конкретний час у майбутньому (at 11 tomorrow)",
      "Тривалість процесу (from ... to)",
    ],
    useCaseSpecs: [
      {
        labelUk: "У конкретний час у майбутньому (at 11 tomorrow)",
        graphVariant: "point_in_progress",
        exampleTagged: "I [[will be doing]] my classes {{at 11 tomorrow}}.",
        defaultPrimaryLabel: "will be doing",
        defaultSecondaryLabel: "at 11 tomorrow",
      },
      {
        labelUk: "Тривалість процесу (from ... to)",
        graphVariant: "duration_span",
        exampleTagged:
          "I [[will be working]] on this {{from 2 to 5 tomorrow}}.",
        defaultPrimaryLabel: "will be working",
        defaultSecondaryLabel: "from 2 to 5 tomorrow",
      },
    ],
    timeCueExample: "at this time tomorrow",
    timeMarkers: [
      {
        id: "at-this-time",
        label: "at this time tomorrow",
        pattern: /\bat\s+this\s+time\b/i,
      },
      {
        id: "at-clock",
        label: "at 5 pm tomorrow",
        pattern: /\bat\s+\d{1,2}(:\d{2})?\s*(am|pm|o'clock)?/i,
        excludePattern: /\bat\s+this\s+time\b/gi,
      },
      {
        id: "all-day",
        label: "all day tomorrow",
        pattern: /\ball\s+(day|evening|morning|afternoon|week)\b/i,
      },
      { id: "when", label: "when ...", pattern: /\bwhen\b/i },
    ],
  },
  future_perfect: {
    tenseName: "Future Perfect",
    shortFormula: "will have + V3",
    formula: "S + will have + V3",
    explanationUk: 'Подія буде завершена "ДО" певної межі в майбутньому.',
    useCasesUk: [
      "Дія завершиться ДО моменту в майбутньому (by)",
    ],
    useCaseSpecs: [
      {
        labelUk: "Дія завершиться ДО моменту в майбутньому (by)",
        graphVariant: "before_cutoff",
        exampleTagged: "I [[will have done]] my classes {{by 7 pm tomorrow}}.",
        defaultPrimaryLabel: "will have done",
        defaultCutoffLabel: "by 7 pm tomorrow",
      },
    ],
    timeCueExample: "by 7 pm tomorrow",
    timeMarkers: [
      {
        id: "by-the-time",
        label: "by the time ...",
        pattern: /\bby\s+the\s+time\b/i,
      },
      {
        id: "by-point",
        label: "by Friday / by 7 pm",
        pattern: /\bby\s+/i,
        excludePattern: /\bby\s+the\s+time\b/gi,
      },
      { id: "before", label: "before ...", pattern: /\bbefore\b/i },
    ],
  },
  future_perfect_continuous: {
    tenseName: "Future Perfect Continuous",
    shortFormula: "will have been + V-ing",
    formula: "S + will have been + V-ing",
    explanationUk: 'Дія триватиме певний час "ДО" моменту в майбутньому.',
    useCasesUk: [
      "Тривала дія ДО певного моменту в майбутньому",
    ],
    useCaseSpecs: [
      {
        labelUk: "Тривала дія ДО певного моменту в майбутньому",
        graphVariant: "duration_up_to_cutoff",
        exampleTagged:
          "I [[will have been working]] <<for 5 years>> {{by next month}}.",
        defaultPrimaryLabel: "will have been working",
        defaultCutoffLabel: "by next month",
      },
    ],
    timeCueExample: "for 5 years by next month",
    timeMarkers: [
      {
        id: "for",
        label: "for ...",
        pattern: /\bfor\s+(an?\s+|one|\d+|two|three|four|five|six|ten|many|several|hours|minutes|days|weeks|months|years)/i,
      },
      {
        id: "by-the-time",
        label: "by the time ...",
        pattern: /\bby\s+the\s+time\b/i,
      },
      {
        id: "by-point",
        label: "by ...",
        pattern: /\bby\s+/i,
        excludePattern: /\bby\s+the\s+time\b/gi,
      },
    ],
  },
};

function cleanTimelineCueLabel(text: string): string {
  return text.replace(/\s+/g, " ").replace(/[,.!?;:]+$/g, "").trim();
}

/**
 * Extracts crisp primary/secondary labels and an aligned Perfect boundary cue for the timeline.
 */
export function extractAspectTimelineLabels(
  cellKey: AspectCellKey,
  aspectTime: AspectTime,
  parsedSentence: { plainText: string; segments: SentenceSegment[] } | null,
  activeUseCaseSpec: AspectUseCaseSpec,
): AspectTimelineLabels {
  const emeraldSegments = (parsedSentence?.segments ?? [])
    .filter((segment) => segment.color === "emerald")
    .map((segment) => cleanTimelineCueLabel(segment.text))
    .filter(Boolean);
  const skySegments = (parsedSentence?.segments ?? [])
    .filter((segment) => segment.color === "sky")
    .map((segment) => cleanTimelineCueLabel(segment.text))
    .filter(Boolean);
  const amberSegments = (parsedSentence?.segments ?? [])
    .filter((segment) => segment.color === "amber")
    .map((segment) => cleanTimelineCueLabel(segment.text))
    .filter(Boolean);

  const primaryLabel =
    emeraldSegments[0] ?? activeUseCaseSpec.defaultPrimaryLabel ?? null;
  const secondaryLabel =
    skySegments[0] ?? activeUseCaseSpec.defaultSecondaryLabel ?? null;
  const tertiaryLabel = amberSegments[0] ?? null;

  const isDurationOrStart = (cue: string) => /^(for|since)\s+/i.test(cue);
  const isExperienceCount = (cue: string) =>
    /^(ever|never|once|twice|\d+\s+times)$/i.test(cue);

  const durationOrStartLabel =
    tertiaryLabel ??
    skySegments.find((cue) => isDurationOrStart(cue)) ??
    null;

  const boundaryCueFromSky =
    skySegments.find(
      (cue) =>
        !isDurationOrStart(cue) &&
        !isExperienceCount(cue) &&
        /\b(before|by|when|until|till|already|just|yet|now|today|this|so\s+far)\b/i.test(
          cue,
        ),
    ) ??
    skySegments.find(
      (cue) => !isDurationOrStart(cue) && !isExperienceCount(cue),
    ) ??
    null;

  let cutoffLabel =
    boundaryCueFromSky ??
    activeUseCaseSpec.defaultCutoffLabel ??
    ASPECT_MATRIX_META[cellKey].timeCueExample;

  if (aspectTime === "present") {
    const cleaned = cleanTimelineCueLabel(cutoffLabel);
    if (!cleaned || /^now$/i.test(cleaned) || /^right\s+now$/i.test(cleaned)) {
      cutoffLabel = "NOW";
    } else if (/^now\b/i.test(cleaned)) {
      cutoffLabel = cleaned;
    } else {
      cutoffLabel = `NOW · ${cleaned}`;
    }
  }

  return {
    primaryLabel,
    secondaryLabel,
    tertiaryLabel,
    durationOrStartLabel,
    cutoffLabel,
  };
}

/**
 * Matches typical tense markers against the sentence displayed on the timeline.
 */
export function resolveActiveTimeMarkers(
  cellKey: AspectCellKey,
  parsedSentence: { plainText: string; segments: SentenceSegment[] } | null,
  options?: {
    graphVariant?: AspectGraphVariant;
  },
): ResolvedTimeMarker[] {
  const specs = ASPECT_MATRIX_META[cellKey].timeMarkers;

  if (!parsedSentence) {
    return specs.map((spec) => ({ label: spec.label, isActive: false }));
  }

  const skyCues = parsedSentence.segments
    .filter((segment) => segment.color === "sky")
    .map((segment) => segment.text.trim())
    .filter(Boolean);

  const searchCorpus =
    skyCues.length > 0
      ? `${skyCues.join(" ")} | ${parsedSentence.plainText}`
      : parsedSentence.plainText;

  const resolved: ResolvedTimeMarker[] = specs.map((spec) => {
    const targetText = spec.excludePattern
      ? searchCorpus.replace(spec.excludePattern, " ")
      : searchCorpus;
    return {
      label: spec.label,
      isActive: spec.pattern.test(targetText),
    };
  });

  const skipFallbackSyntheticChip =
    options?.graphVariant === "general_truth" ||
    options?.graphVariant === "parallel_long" ||
    options?.graphVariant === "sequence";

  if (
    !skipFallbackSyntheticChip &&
    skyCues.length > 0 &&
    !resolved.some((marker) => marker.isActive)
  ) {
    const fallbackLabel = skyCues
      .join(" · ")
      .replace(/[,.!?;:]+$/g, "")
      .trim();
    if (fallbackLabel) {
      return [...resolved, { label: fallbackLabel, isActive: true }];
    }
  }

  return resolved;
}

/**
 * Resolves which tense function (use case) applies to the sentence displayed on the timeline.
 */
export function resolveActiveUseCases(
  cellKey: AspectCellKey,
  parsedSentence: { plainText: string; segments: SentenceSegment[] } | null,
  options?: {
    isStateVerb?: boolean;
    detectedCellKey?: AspectCellKey;
    detectedUseCaseIndex?: number | null;
    selectedUseCaseIndex?: number | null;
  },
): ResolvedUseCase[] {
  const specs = ASPECT_MATRIX_META[cellKey].useCaseSpecs;

  if (specs.length === 1) {
    return [
      {
        index: 0,
        label: specs[0].labelUk,
        graphVariant: specs[0].graphVariant,
        isActive: true,
      },
    ];
  }

  if (
    typeof options?.selectedUseCaseIndex === "number" &&
    options.selectedUseCaseIndex >= 0 &&
    options.selectedUseCaseIndex < specs.length
  ) {
    return specs.map((spec, idx) => ({
      index: idx,
      label: spec.labelUk,
      graphVariant: spec.graphVariant,
      isActive: idx === options.selectedUseCaseIndex,
    }));
  }

  if (!parsedSentence) {
    return specs.map((spec, idx) => ({
      index: idx,
      label: spec.labelUk,
      graphVariant: spec.graphVariant,
      isActive: idx === 0,
    }));
  }

  if (
    options?.detectedCellKey === cellKey &&
    typeof options.detectedUseCaseIndex === "number" &&
    options.detectedUseCaseIndex >= 0 &&
    options.detectedUseCaseIndex < specs.length
  ) {
    return specs.map((spec, idx) => ({
      index: idx,
      label: spec.labelUk,
      graphVariant: spec.graphVariant,
      isActive: idx === options.detectedUseCaseIndex,
    }));
  }

  const text = parsedSentence.plainText;
  const isStateVerb = Boolean(options?.isStateVerb);
  let matchedIndex = 0;

  switch (cellKey) {
    case "past_simple":
      if (
        /\b(used\s+to|every\s+|usually|often|always|sometimes|never|daily|weekly|on\s+(mondays|tuesdays|wednesdays|thursdays|fridays|saturdays|sundays|weekends))\b/i.test(
          text,
        )
      ) {
        matchedIndex = 1;
      } else if (
        /\b(then|after\s+that|and\s+then|first\b.*\bthen)\b/i.test(text)
      ) {
        matchedIndex = 2;
      } else {
        matchedIndex = 0;
      }
      break;

    case "past_continuous":
      if (
        /\b(while|as)\b/i.test(text) ||
        (text.match(/\b(was|were)\s+\w+ing\b/gi)?.length ?? 0) >= 2
      ) {
        matchedIndex = 2;
      } else if (/\bwhen\b/i.test(text)) {
        matchedIndex = 3;
      } else if (
        /\b(from\s+.+\s+to|all\s+(morning|afternoon|evening|night|day|week)|whole\s+(day|morning|evening))\b/i.test(
          text,
        )
      ) {
        matchedIndex = 1;
      } else {
        matchedIndex = 0;
      }
      break;

    case "present_simple": {
      const isHabit =
        /\b(every\s+|usually|often|always|sometimes|rarely|seldom|never|daily|weekly|monthly|on\s+(mondays|tuesdays|wednesdays|thursdays|fridays|saturdays|sundays|weekends))\b/i.test(
          text,
        );
      if (
        /\b(if|unless|as\s+soon\s+as|until)\b/i.test(text) ||
        (/\bwhen\b/i.test(text) &&
          /\b(will|tomorrow|soon|later|tonight)\b/i.test(text))
      ) {
        matchedIndex = 3;
      } else if (
        /\b(train|bus|flight|plane|lesson|class|movie|concert|film|show|match)\b.*\b(leaves?|departs?|arrives?|starts?|begins?|ends?|opens?|closes?)\b|\b(leaves?|departs?|arrives?|starts?|begins?|opens?|closes?)\s+at\s+\d/i.test(
          text,
        )
      ) {
        matchedIndex = 2;
      } else if (isHabit) {
        matchedIndex = 1;
      } else if (isStateVerb) {
        matchedIndex = 4;
      } else {
        matchedIndex = 0;
      }
      break;
    }

    case "present_continuous":
      if (
        /\b(more\s+and\s+more|getting\s+|becoming\s+|growing\s+|changing|better\s+and\s+better|faster\s+and\s+faster)\b/i.test(
          text,
        )
      ) {
        matchedIndex = 3;
      } else if (
        /\b(tomorrow|tonight|next\s+(week|month|monday|tuesday|wednesday|thursday|friday|saturday|sunday)|this\s+(weekend|evening))\b/i.test(
          text,
        )
      ) {
        matchedIndex = 2;
      } else if (
        /\b(today|this\s+(week|month|semester|year|summer)|these\s+days|temporarily)\b/i.test(
          text,
        ) &&
        !/\b(right\s+now|at\s+the\s+moment)\b/i.test(text)
      ) {
        matchedIndex = 1;
      } else {
        matchedIndex = 0;
      }
      break;

    case "present_perfect":
      if (
        /\b(ever|never|before|once|twice|\d+\s+times|have\s+been\s+to|has\s+been\s+to)\b/i.test(
          text,
        )
      ) {
        matchedIndex = 1;
      } else if (
        isStateVerb &&
        /\b(for|since|all\s+(day|week|month|year|my\s+life)|always)\b/i.test(
          text,
        )
      ) {
        matchedIndex = 2;
      } else if (isStateVerb) {
        matchedIndex = 2;
      } else {
        matchedIndex = 0;
      }
      break;

    case "future_simple":
      if (
        /\b(promise|swear|don't\s+worry|i'll\s+(help|get|answer|do|take)|i\s+will\s+help|wait,?\s+i'll|okay,?\s+i'll)\b/i.test(
          text,
        )
      ) {
        matchedIndex = 1;
      } else {
        matchedIndex = 0;
      }
      break;

    case "future_continuous":
      if (
        /\b(from\s+.+\s+to|all\s+(day|morning|evening|week|afternoon)|for\s+\d|whole\s+day)\b/i.test(
          text,
        )
      ) {
        matchedIndex = 1;
      } else {
        matchedIndex = 0;
      }
      break;

    default:
      matchedIndex = 0;
      break;
  }

  return specs.map((spec, idx) => ({
    index: idx,
    label: spec.labelUk,
    graphVariant: spec.graphVariant,
    isActive: idx === matchedIndex,
  }));
}

export interface AspectSentenceTemplate {
  id: string;
  labelUk: string;
  isCustom?: boolean;
  isStateVerb?: boolean;
  detectedCellKey?: AspectCellKey;
  detectedUseCaseIndex?: number | null;
  forms: Record<AspectCellKey, string>;
}

// ─────────────────────────────────────────────────────────────────
// 2. УМОВНІ РЕЧЕННЯ (CONDITIONALS 3 · 2 · 1 & MIXED)
// ─────────────────────────────────────────────────────────────────
