import type {
  MarkerColor,
  ResolvedTimeMarker,
  TimeMarkerSpec,
} from "@/lib/grammar/charts/tagging";

export type ReportedCategory =
  | "statement"
  | "yes_no_question"
  | "wh_question"
  | "imperative";

export type ReportedPerspective = "direct" | "reported";

export type ReportedComponentKey =
  | "tense_shift"
  | "if_whether"
  | "regular_order"
  | "imperative_infinitive"
  | "perspective_shift";

export interface ReportedCategoryMeta {
  key: ReportedCategory;
  title: string;
  explanationUk: string;
  headerTitleUk: string;
  formula: string;
}

export const REPORTED_CATEGORIES: readonly ReportedCategoryMeta[] = [
  {
    key: "statement",
    title: "Твердження",
    explanationUk: "said / told + зсув часу назад",
    headerTitleUk: "Непряма мова · Твердження",
    formula: "S + said / told me (that) + S + V(backshift)",
  },
  {
    key: "yes_no_question",
    title: "Загальні питання",
    explanationUk: "if / whether + прямий порядок S + V",
    headerTitleUk: "Непряма мова · Загальні питання (Yes/No)",
    formula: "S + asked (me) + if / whether + S + V",
  },
  {
    key: "wh_question",
    title: "Спеціальні питання",
    explanationUk: "Wh-слово + прямий порядок S + V",
    headerTitleUk: "Непряма мова · Спеціальні питання (Wh-)",
    formula: "S + asked (me) + Wh-word + S + V",
  },
  {
    key: "imperative",
    title: "Накази й прохання",
    explanationUk: "told / asked + me + (not) to + V0",
    headerTitleUk: "Непряма мова · Накази й прохання",
    formula: "S + told / asked + me + (not) to + V0",
  },
] as const;

export interface ReportedTimeColumn {
  slot: 0 | 1 | 2;
  labelUk: string;
}

export const REPORTED_TIME_COLUMNS: readonly ReportedTimeColumn[] = [
  {
    slot: 0,
    labelUk: "Past Perfect · Давніше в минулому",
  },
  {
    slot: 1,
    labelUk: "Past · Переказ (said / asked)",
  },
  {
    slot: 2,
    labelUk: 'Present · Момент мовлення (Direct)',
  },
] as const;

export const REPORTED_EXPRESSION_SHIFTS: readonly TimeMarkerSpec[] = [
  {
    id: "now",
    label: "now → then",
    pattern: /\b(now|then|at\s+that\s+moment)\b/i,
  },
  {
    id: "today",
    label: "today → that day",
    pattern: /\b(today|that\s+day)\b/i,
  },
  {
    id: "tonight",
    label: "tonight → that night",
    pattern: /\b(tonight|that\s+night)\b/i,
  },
  {
    id: "last-night",
    label: "last night → the night before",
    pattern: /\b(last\s+night|the\s+night\s+before|the\s+previous\s+night)\b/i,
  },
  {
    id: "tomorrow",
    label: "tomorrow → the next day",
    pattern: /\b(tomorrow|the\s+(next|following)\s+day)\b/i,
  },
  {
    id: "yesterday",
    label: "yesterday → the day before",
    pattern: /\b(yesterday|the\s+day\s+before|the\s+previous\s+day)\b/i,
  },
  {
    id: "this-week",
    label: "this week → that week",
    pattern: /\b(this\s+week|that\s+week)\b/i,
  },
  {
    id: "next-week",
    label: "next week → the next week",
    pattern: /\b(next\s+week|the\s+(next|following)\s+week)\b/i,
  },
  {
    id: "here",
    label: "here → there",
    pattern: /\b(here|there)\b/i,
  },
] as const;

export function resolveActiveReportedExpressions(
  directPlain: string,
  reportedPlain: string,
): ResolvedTimeMarker[] {
  const corpus = `${directPlain} | ${reportedPlain}`;
  return REPORTED_EXPRESSION_SHIFTS.map((spec) => ({
    label: spec.label,
    isActive: spec.pattern.test(corpus),
  }));
}

export interface ReportedFormEntry {
  directTagged: string;
  reportedTagged: string;
  directBadge: string;
  reportedBadge: string;
  bridgeLabelUk: string;
  directSlot: 0 | 1 | 2;
  reportedSlot: 0 | 1 | 2;
  hasBackshift: boolean;
}

export interface ReportedPreset extends ReportedFormEntry {
  id: string;
  category: ReportedCategory;
  pillLabel: string;
}

export const REPORTED_PRESETS: readonly ReportedPreset[] = [
  // ── 1. ТВЕРДЖЕННЯ (STATEMENTS · VERB & MODAL SHIFTS) ──────────
  {
    id: "stmt_pres_simple",
    category: "statement",
    pillLabel: "Present Simple → Past Simple",
    directBadge: "PRESENT SIMPLE",
    reportedBadge: "PAST SIMPLE",
    bridgeLabelUk: "am / V1 → was / V2",
    directTagged: "'{{I}} [[am]] exhausted {{today}}.'",
    reportedTagged: "He <<said (that)>> {{he}} [[was]] exhausted {{that day}}.",
    directSlot: 2,
    reportedSlot: 1,
    hasBackshift: true,
  },
  {
    id: "stmt_pres_cont",
    category: "statement",
    pillLabel: "Present Cont. → Past Cont.",
    directBadge: "PRESENT CONTINUOUS",
    reportedBadge: "PAST CONTINUOUS",
    bridgeLabelUk: "am/is/are V-ing → was/were V-ing",
    directTagged: "'{{I}} [[am studying]] {{here now}}.'",
    reportedTagged:
      "She <<told me (that)>> {{she}} [[was studying]] {{there then}}.",
    directSlot: 2,
    reportedSlot: 1,
    hasBackshift: true,
  },
  {
    id: "stmt_past_simple",
    category: "statement",
    pillLabel: "Past Simple → Past Perfect",
    directBadge: "PAST SIMPLE",
    reportedBadge: "PAST PERFECT",
    bridgeLabelUk: "V2 → had + V3",
    directTagged: "'{{I}} [[saw]] her {{last night}}.'",
    reportedTagged:
      "She <<said (that)>> {{she}} [[had seen]] her {{the night before}}.",
    directSlot: 1,
    reportedSlot: 0,
    hasBackshift: true,
  },
  {
    id: "stmt_pres_perf",
    category: "statement",
    pillLabel: "Present Perfect → Past Perfect",
    directBadge: "PRESENT PERFECT",
    reportedBadge: "PAST PERFECT",
    bridgeLabelUk: "have / has V3 → had + V3",
    directTagged: "'{{I}} [[have]] never [[been]] to Rome.'",
    reportedTagged: "She <<said (that)>> {{she}} [[had]] never [[been]] to Rome.",
    directSlot: 1,
    reportedSlot: 0,
    hasBackshift: true,
  },
  {
    id: "stmt_will",
    category: "statement",
    pillLabel: "will → would",
    directBadge: "WILL",
    reportedBadge: "WOULD",
    bridgeLabelUk: "will + V0 → would + V0",
    directTagged: "'{{I}} [[will help]] {{you tomorrow}}.'",
    reportedTagged:
      "He <<said (that)>> {{he}} [[would help]] {{me the next day}}.",
    directSlot: 2,
    reportedSlot: 1,
    hasBackshift: true,
  },
  {
    id: "stmt_must",
    category: "statement",
    pillLabel: "must → had to",
    directBadge: "MUST",
    reportedBadge: "HAD TO",
    bridgeLabelUk: "must → had to",
    directTagged: "'{{You}} [[must pay]] attention {{today}}.'",
    reportedTagged:
      "She <<told me (that)>> {{I}} [[had to pay]] attention {{that day}}.",
    directSlot: 2,
    reportedSlot: 1,
    hasBackshift: true,
  },
  {
    id: "stmt_can",
    category: "statement",
    pillLabel: "can → could",
    directBadge: "CAN",
    reportedBadge: "COULD",
    bridgeLabelUk: "can → could",
    directTagged: "'We [[can do]] it {{this week}}.'",
    reportedTagged: "She <<said (that)>> we [[could do]] it {{that week}}.",
    directSlot: 2,
    reportedSlot: 1,
    hasBackshift: true,
  },
  {
    id: "stmt_may",
    category: "statement",
    pillLabel: "may → might",
    directBadge: "MAY",
    reportedBadge: "MIGHT",
    bridgeLabelUk: "may → might",
    directTagged: "'{{I}} [[may arrive]] late {{tonight}}.'",
    reportedTagged:
      "He <<told me (that)>> {{he}} [[might arrive]] late {{that night}}.",
    directSlot: 2,
    reportedSlot: 1,
    hasBackshift: true,
  },
  {
    id: "stmt_modal_same",
    category: "statement",
    pillLabel: "should / could / might (=)",
    directBadge: "COULD / MIGHT / SHOULD",
    reportedBadge: "БЕЗ ЗМІНИ МОДАЛЬНОГО",
    bridgeLabelUk: "should / could / might → без змін",
    directTagged: "'{{You}} [[should call]] {{next week}}.'",
    reportedTagged:
      "He <<told me (that)>> {{I}} [[should call]] {{the next week}}.",
    directSlot: 1,
    reportedSlot: 1,
    hasBackshift: false,
  },

  // ── 2. ЗАГАЛЬНІ ПИТАННЯ (YES / NO QUESTIONS) ────────────────────
  {
    id: "yn_past",
    category: "yes_no_question",
    pillLabel: "Did...? → if/whether + had V3",
    directBadge: "YES / NO QUESTION",
    reportedBadge: "'IF / WHETHER' + S + V",
    bridgeLabelUk: "if / whether + прямий порядок + backshift",
    directTagged: "'<<Did they>> [[call]] {{yesterday}}?'",
    reportedTagged:
      "He asked me <<if/whether they>> [[had called]] {{the day before}}.",
    directSlot: 1,
    reportedSlot: 0,
    hasBackshift: true,
  },
  {
    id: "yn_present",
    category: "yes_no_question",
    pillLabel: "Are you...? → if/whether + was",
    directBadge: "YES / NO · PRESENT CONT.",
    reportedBadge: "'IF / WHETHER' + S + V",
    bridgeLabelUk: "if / whether + S + was/were (без '?')",
    directTagged: "'<<Are>> {{you}} [[working]] {{here today}}?'",
    reportedTagged:
      "She asked me <<if/whether>> {{I}} [[was working]] {{there that day}}.",
    directSlot: 2,
    reportedSlot: 1,
    hasBackshift: true,
  },
  {
    id: "yn_modal",
    category: "yes_no_question",
    pillLabel: "Will you...? → if/whether + would",
    directBadge: "YES / NO · MODAL",
    reportedBadge: "'IF / WHETHER' + S + MODAL",
    bridgeLabelUk: "if / whether + S + would/could",
    directTagged: "'<<Will>> {{you}} [[do]] it {{now}}?'",
    reportedTagged: "He asked me <<if/whether>> {{I}} [[would do]] it {{then}}.",
    directSlot: 2,
    reportedSlot: 1,
    hasBackshift: true,
  },

  // ── 3. СПЕЦІАЛЬНІ ПИТАННЯ (WH- QUESTIONS) ──────────────────────
  {
    id: "wh_past",
    category: "wh_question",
    pillLabel: "When did...? → when + had V3",
    directBadge: "WH-WORD + AUXILIARY VERB",
    reportedBadge: "WH-WORD + SUBJECT + VERB",
    bridgeLabelUk: "Wh- + прямий порядок (без did)",
    directTagged: "'<<When did they>> [[arrive]] {{yesterday}}?'",
    reportedTagged:
      "He asked me <<when they>> [[had arrived]] {{the day before}}.",
    directSlot: 1,
    reportedSlot: 0,
    hasBackshift: true,
  },
  {
    id: "wh_present",
    category: "wh_question",
    pillLabel: "Where is...? → where + was",
    directBadge: "WH-WORD + AM / IS / ARE",
    reportedBadge: "WH-WORD + SUBJECT + VERB",
    bridgeLabelUk: "Wh- + S + V (без інверсії й '?')",
    directTagged: "'<<Where is>> Tom {{now}}?'",
    reportedTagged: "She asked me <<where>> Tom [[was]] {{then}}.",
    directSlot: 2,
    reportedSlot: 1,
    hasBackshift: true,
  },
  {
    id: "wh_modal",
    category: "wh_question",
    pillLabel: "What can...? → what + could",
    directBadge: "WH-WORD + MODAL VERB",
    reportedBadge: "WH-WORD + SUBJECT + MODAL",
    bridgeLabelUk: "Wh- + S + could/would",
    directTagged: "'<<What can>> we [[do]] {{next week}}?'",
    reportedTagged:
      "He asked me <<what>> we [[could do]] {{the next week}}.",
    directSlot: 2,
    reportedSlot: 1,
    hasBackshift: true,
  },

  // ── 4. НАКАЗИ Й ПРОХАННЯ (IMPERATIVES) ──────────────────────────
  {
    id: "imp_pos",
    category: "imperative",
    pillLabel: "Наказ (+): told me + to V0",
    directBadge: "POSITIVE IMPERATIVE",
    reportedBadge: "ASKED / TOLD ME + TO-INFINITIVE",
    bridgeLabelUk: "V0 → told/asked me + to + V0",
    directTagged: "'[[Call]] {{me tomorrow}}.'",
    reportedTagged:
      "He <<told me>> [[to call]] {{him the next day}}.",
    directSlot: 2,
    reportedSlot: 2,
    hasBackshift: false,
  },
  {
    id: "imp_neg",
    category: "imperative",
    pillLabel: "Заборона (−): asked me + not to V0",
    directBadge: "NEGATIVE IMPERATIVE",
    reportedBadge: "ASKED / TOLD ME + NOT TO + V0",
    bridgeLabelUk: "Don't V0 → asked me + not to + V0",
    directTagged: "'[[Don't answer]] the door {{tonight}}.'",
    reportedTagged:
      "He <<asked me>> [[not to answer]] the door {{that night}}.",
    directSlot: 2,
    reportedSlot: 2,
    hasBackshift: false,
  },
] as const;

export interface ResolvedReportedComponent {
  key: ReportedComponentKey;
  label: string;
  color: MarkerColor;
  isActive: boolean;
}

export function resolveActiveReportedComponents({
  category,
  hasBackshift,
  hasPerspectiveShift,
}: {
  category: ReportedCategory;
  hasBackshift: boolean;
  hasPerspectiveShift: boolean;
}): ResolvedReportedComponent[] {
  return [
    {
      key: "tense_shift",
      label: "Зсув часу назад (Backshift)",
      color: "emerald",
      isActive: category !== "imperative" && hasBackshift,
    },
    {
      key: "if_whether",
      label: "Сполучник if / whether",
      color: "amber",
      isActive: category === "yes_no_question",
    },
    {
      key: "regular_order",
      label: 'Прямий порядок слів (S + V, без "?")',
      color: "amber",
      isActive:
        category === "yes_no_question" || category === "wh_question",
    },
    {
      key: "imperative_infinitive",
      label: "Інфінітив (not) to + V0",
      color: "emerald",
      isActive: category === "imperative",
    },
    {
      key: "perspective_shift",
      label: "Дистанція: час / місце / особи",
      color: "sky",
      isActive: hasPerspectiveShift,
    },
  ];
}

export interface ReportedSentenceTemplate {
  id: string;
  labelUk: string;
  forms: Record<ReportedCategory, ReportedFormEntry>;
}

// ============================================================================
// SECTION 4: PASSIVE VOICE (SIMPLE CONVERSION + MODALS + INFINITIVES + GERUNDS)
// ============================================================================
