import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { generateFromGeminiWithUsage, GEMINI_MODEL } from "@/lib/gemini/client";
import { checkAIQuota, incrementAICalls } from "@/lib/ai/quota";
import { recordAIUsageEvent } from "@/lib/ai/usage";
import {
  ASPECT_MATRIX_META,
  getAspectCellKey,
  resolveAspectType,
  sanitizeConditionalSlots,
  type AspectCellKey,
  type ConditionalVariantKey,
  type PassiveCategory,
  type PassiveFormEntry,
  type ReportedCategory,
  type ReportedFormEntry,
} from "@/lib/grammar/tense-detector-data";
import {
  getAllowedTenseDetectorModes,
  isThinkingPanelEnabledForMode,
} from "@/lib/grammar/tense-detector-rollout";
import { ALL_PREPOSITION_RULES } from "@/lib/grammar/prepositions-chart-data";
import { ALL_ARTICLE_RULES } from "@/lib/grammar/articles-chart-data";
import { isProfileApproved } from "@/lib/rbac/require-role";
import type { Role } from "@/types/roles";

const ASPECT_CELL_KEYS: readonly AspectCellKey[] = [
  "past_simple",
  "past_continuous",
  "past_perfect",
  "past_perfect_continuous",
  "present_simple",
  "present_continuous",
  "present_perfect",
  "present_perfect_continuous",
  "future_simple",
  "future_continuous",
  "future_perfect",
  "future_perfect_continuous",
];

const CONDITIONAL_KEYS: readonly ConditionalVariantKey[] = [
  "zero",
  "first",
  "second",
  "third",
  "mixed_past_present",
  "mixed_present_past",
];

const REPORTED_CATEGORY_KEYS: readonly ReportedCategory[] = [
  "statement",
  "yes_no_question",
  "wh_question",
  "imperative",
];

const PASSIVE_CATEGORY_KEYS: readonly PassiveCategory[] = [
  "basic",
  "modal_perfect",
  "infinitive",
  "gerund",
];

const requestSchema = z.object({
  sentence: z.string().trim().min(2).max(400),
  preferredMode: z
    .enum([
      "aspects",
      "conditionals",
      "reported",
      "passive",
      "prepositions",
      "articles",
    ])
    .optional(),
});

const reportedFormEntrySchema = z.object({
  directTagged: z.string().trim().min(1),
  reportedTagged: z.string().trim().min(1),
  directBadge: z.string().trim().nullable().optional().catch(null),
  reportedBadge: z.string().trim().nullable().optional().catch(null),
  bridgeLabelUk: z.string().trim().nullable().optional().catch(null),
  directSlot: z.union([z.literal(0), z.literal(1), z.literal(2)]).catch(2),
  reportedSlot: z.union([z.literal(0), z.literal(1), z.literal(2)]).catch(1),
  hasBackshift: z.boolean().catch(true),
});

const passiveFormEntrySchema = z.object({
  activeTagged: z.string().trim().nullable().optional().catch(null),
  passiveTagged: z.string().trim().nullable().optional().catch(null),
  active: z.string().trim().nullable().optional().catch(null),
  passive: z.string().trim().nullable().optional().catch(null),
  bridgeLabel: z.string().trim().nullable().optional().catch(null),
  badgeText: z.string().trim().nullable().optional().catch(null),
  functionUk: z.string().trim().nullable().optional().catch(null),
  altPassiveTagged: z.string().trim().nullable().optional().catch(null),
  altPassiveNoteUk: z.string().trim().nullable().optional().catch(null),
  verbPatternTitle: z.string().trim().nullable().optional().catch(null),
  verbPatternExplanationUk: z.string().trim().nullable().optional().catch(null),
  ukThoughtCue: z.string().trim().nullable().optional().catch(null),
  bridgeStepTagged: z.string().trim().nullable().optional().catch(null),
  step2NoteUk: z.string().trim().nullable().optional().catch(null),
  step3NoteUk: z.string().trim().nullable().optional().catch(null),
});

const thinkingStepSchema = z.object({
  stepTitle: z.string().trim().min(1).max(60),
  questionUk: z.string().trim().min(1).max(140),
  cueFromSentence: z.string().trim().max(90).nullable().optional().catch(null),
  decisionChip: z.string().trim().min(1).max(70),
  reasonUk: z.string().trim().min(1).max(240),
});

function detectInputLanguage(sentence: string): "uk" | "en" {
  return /[а-яіїєґА-ЯІЇЄҐ]/.test(sentence) ? "uk" : "en";
}

const aiResponseSchema = z.object({
  inputLanguage: z.enum(["uk", "en"]).optional(),
  fitsCurrentTopic: z.boolean().catch(true),
  topicScopeNoteUk: z.string().trim().max(260).nullable().optional().catch(null),
  ukTrapNote: z.string().trim().max(280).nullable().optional().catch(null),
  thinkingSteps: z.array(thinkingStepSchema).max(4).optional().catch([]),
  isCorrect: z.boolean(),
  correctedSentence: z.string().trim().min(1),
  shortLabelUk: z.string().trim().min(1).max(60),
  detectedMode: z.enum([
    "aspects",
    "conditionals",
    "reported",
    "passive",
    "prepositions",
    "articles",
  ]),
  prepositionChoice: z.enum(["in", "on", "at"]).catch("in"),
  prepositionAxis: z.enum(["time", "place", "both"]).catch("both"),
  prepositionRuleIds: z.array(z.string()).max(4).optional().catch([]),
  prepositionExampleTagged: z.string().trim().max(500).nullable().optional().catch(null),
  prepositionContrastNoteUk: z.string().trim().max(320).nullable().optional().catch(null),
  articleChoice: z.enum(["a_an", "the", "zero"]).catch("the"),
  articleRuleIds: z.array(z.string()).max(6).optional().catch([]),
  articleExampleTagged: z.string().trim().max(500).nullable().optional().catch(null),
  articleContrastNoteUk: z.string().trim().max(320).nullable().optional().catch(null),
  detectedTitle: z.string().trim().min(1).max(100),
  explanationUk: z.string().trim().min(1).max(1200),
  time: z.enum(["past", "present", "future"]).catch("present"),
  isContinuous: z.boolean().catch(false),
  isPerfect: z.boolean().catch(false),
  isStateVerb: z.boolean().catch(false),
  ifSlot: z
    .union([z.literal(0), z.literal(1), z.literal(2)])
    .catch(1),
  resultSlot: z
    .union([z.literal(0), z.literal(1), z.literal(2)])
    .catch(1),
  presentMode: z.enum(["unreal", "zero"]).catch("unreal"),
  detectedUseCaseIndex: z
    .number()
    .int()
    .min(0)
    .max(10)
    .nullable()
    .optional()
    .catch(null),
  reportedCategory: z
    .enum(["statement", "yes_no_question", "wh_question", "imperative"])
    .catch("statement"),
  passiveCategory: z
    .enum(["basic", "modal_perfect", "infinitive", "gerund"])
    .catch("basic"),
  aspectForms: z.record(z.string(), z.string()).nullable().optional(),
  conditionalForms: z.record(z.string(), z.string()).nullable().optional(),
  reportedForms: z
    .record(z.string(), reportedFormEntrySchema)
    .nullable()
    .optional(),
  passiveForms: z
    .record(z.string(), passiveFormEntrySchema)
    .nullable()
    .optional()
    .catch(null),
});

function normalizeAspectForms(
  rawForms: Record<string, string> | null | undefined,
  fallbackSentence: string,
  isStateVerb: boolean,
): Record<AspectCellKey, string> {
  const entries = ASPECT_CELL_KEYS.map((key) => {
    const candidate = rawForms?.[key]?.trim();
    return [key, candidate && candidate.length > 0 ? candidate : `[[${fallbackSentence}]]`] as const;
  });

  const normalized = Object.fromEntries(entries) as Record<AspectCellKey, string>;
  if (isStateVerb) {
    normalized.past_continuous = normalized.past_simple;
    normalized.present_continuous = normalized.present_simple;
    normalized.future_continuous = normalized.future_simple;
    normalized.past_perfect_continuous = normalized.past_perfect;
    normalized.present_perfect_continuous = normalized.present_perfect;
    normalized.future_perfect_continuous = normalized.future_perfect;
  }

  return normalized;
}

function normalizeConditionalForms(
  rawForms: Record<string, string> | null | undefined,
  fallbackSentence: string,
): Record<ConditionalVariantKey, string> {
  const entries = CONDITIONAL_KEYS.map((key) => {
    const candidate = rawForms?.[key]?.trim();
    return [key, candidate && candidate.length > 0 ? candidate : `[[${fallbackSentence}]]`] as const;
  });

  return Object.fromEntries(entries) as Record<ConditionalVariantKey, string>;
}

const REPORTED_DEFAULT_BADGES: Record<
  ReportedCategory,
  { direct: string; reported: string; bridge: string }
> = {
  statement: {
    direct: "DIRECT STATEMENT",
    reported: "REPORTED STATEMENT",
    bridge: "Зсув часу назад (Backshift)",
  },
  yes_no_question: {
    direct: "YES / NO QUESTION",
    reported: "'IF / WHETHER' + S + V",
    bridge: "if / whether + прямий порядок",
  },
  wh_question: {
    direct: "WH- + AUXILIARY VERB",
    reported: "WH- + SUBJECT + VERB",
    bridge: "Wh- + прямий порядок (без '?')",
  },
  imperative: {
    direct: "IMPERATIVE",
    reported: "TOLD / ASKED + (NOT) TO + V0",
    bridge: "V0 → (not) to + V0",
  },
};

function normalizeReportedForms(
  rawForms:
    | Record<
        string,
        { [K in keyof ReportedFormEntry]?: ReportedFormEntry[K] | null }
      >
    | null
    | undefined,
  fallbackSentence: string,
): Record<ReportedCategory, ReportedFormEntry> {
  const entries = REPORTED_CATEGORY_KEYS.map((key) => {
    const candidate = rawForms?.[key];
    const defaults = REPORTED_DEFAULT_BADGES[key];
    const directSlot =
      candidate?.directSlot === 0 ||
      candidate?.directSlot === 1 ||
      candidate?.directSlot === 2
        ? candidate.directSlot
        : 2;
    const reportedSlot =
      candidate?.reportedSlot === 0 ||
      candidate?.reportedSlot === 1 ||
      candidate?.reportedSlot === 2
        ? candidate.reportedSlot
        : key === "imperative"
          ? directSlot
          : Math.max(0, directSlot - 1) as 0 | 1 | 2;

    return [
      key,
      {
        directTagged:
          candidate?.directTagged?.trim() || `[[${fallbackSentence}]]`,
        reportedTagged:
          candidate?.reportedTagged?.trim() || `[[${fallbackSentence}]]`,
        directBadge: candidate?.directBadge?.trim() || defaults.direct,
        reportedBadge: candidate?.reportedBadge?.trim() || defaults.reported,
        bridgeLabelUk: candidate?.bridgeLabelUk?.trim() || defaults.bridge,
        directSlot,
        reportedSlot,
        hasBackshift:
          key === "imperative"
            ? false
            : candidate?.hasBackshift ?? reportedSlot < directSlot,
      },
    ] as const;
  });

  return Object.fromEntries(entries) as Record<
    ReportedCategory,
    ReportedFormEntry
  >;
}

const PASSIVE_DEFAULT_BADGES: Record<
  PassiveCategory,
  { badge: string; bridge: string; fnUk: string }
> = {
  basic: {
    badge: "be + V3",
    bridge: "Object → Subject · be + V3",
    fnUk: "Фокус на дії та об'єкті у пасивному стані.",
  },
  modal_perfect: {
    badge: "modal + have been + V3",
    bridge: "modal + have been + V3",
    fnUk: "Припущення або можливість у минулому.",
  },
  infinitive: {
    badge: "to be + V3",
    bridge: "Скорочення підрядного речення → to be + V3",
    fnUk: "Керування дієслова моделлю V + to + V0.",
  },
  gerund: {
    badge: "being + V3",
    bridge: "Скорочення підрядного речення → being + V3",
    fnUk: "Керування дієслова або прийменника моделлю V-ing.",
  },
};

function ensureHighlighted(text: string): string {
  if (
    text.includes("[[") ||
    text.includes("<<") ||
    text.includes("{{") ||
    text.includes("~~")
  ) {
    return text;
  }
  return `[[${text}]]`;
}

function normalizePassiveForms(
  rawForms:
    | Record<
        string,
        Partial<{
          activeTagged: string | null;
          passiveTagged: string | null;
          active: string | null;
          passive: string | null;
          bridgeLabel: string | null;
          badgeText: string | null;
          functionUk: string | null;
          altPassiveTagged: string | null;
          altPassiveNoteUk: string | null;
          verbPatternTitle: string | null;
          verbPatternExplanationUk: string | null;
          ukThoughtCue: string | null;
          bridgeStepTagged: string | null;
          step2NoteUk: string | null;
          step3NoteUk: string | null;
        }>
      >
    | null
    | undefined,
  fallbackPassiveSentence: string,
  originalSentence: string,
): Record<PassiveCategory, PassiveFormEntry> {
  const entries = PASSIVE_CATEGORY_KEYS.map((key) => {
    const candidate = rawForms?.[key];
    const defaults = PASSIVE_DEFAULT_BADGES[key];
    const rawActive =
      candidate?.activeTagged?.trim() ||
      candidate?.active?.trim() ||
      originalSentence.trim() ||
      fallbackPassiveSentence;
    const rawPassive =
      candidate?.passiveTagged?.trim() ||
      candidate?.passive?.trim() ||
      fallbackPassiveSentence;
    return [
      key,
      {
        activeTagged: ensureHighlighted(rawActive),
        passiveTagged: ensureHighlighted(rawPassive),
        bridgeLabel: candidate?.bridgeLabel?.trim() || defaults.bridge,
        badgeText: candidate?.badgeText?.trim() || defaults.badge,
        functionUk: candidate?.functionUk?.trim() || defaults.fnUk,
        altPassiveTagged: candidate?.altPassiveTagged?.trim() || undefined,
        altPassiveNoteUk: candidate?.altPassiveNoteUk?.trim() || undefined,
        verbPatternTitle: candidate?.verbPatternTitle?.trim() || undefined,
        verbPatternExplanationUk:
          candidate?.verbPatternExplanationUk?.trim() || undefined,
        ukThoughtCue: candidate?.ukThoughtCue?.trim() || undefined,
        bridgeStepTagged: candidate?.bridgeStepTagged?.trim() || undefined,
        step2NoteUk: candidate?.step2NoteUk?.trim() || undefined,
        step3NoteUk: candidate?.step3NoteUk?.trim() || undefined,
      } satisfies PassiveFormEntry,
    ] as const;
  });

  return Object.fromEntries(entries) as Record<
    PassiveCategory,
    PassiveFormEntry
  >;
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role, approval_status")
      .eq("id", user.id)
      .single();

    if (
      !profile ||
      !isProfileApproved(profile) ||
      (profile.role !== "student" &&
        profile.role !== "tutor" &&
        profile.role !== "superadmin")
    ) {
      return NextResponse.json(
        { error: "Доступ заборонено" },
        { status: 403 },
      );
    }

    const body = await request.json();
    const parsed = requestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Будь ласка, введіть коректне речення (від 2 до 400 символів).",
        },
        { status: 400 },
      );
    }

    const quota = await checkAIQuota(user.id);
    if (!quota.allowed) {
      return NextResponse.json(
        {
          error: `Вичерпано місячний ліміт AI (${quota.limit}). Оновіть тариф або спробуйте пізніше.`,
          code: "QUOTA_EXCEEDED",
        },
        { status: 429 },
      );
    }

    const { sentence, preferredMode } = parsed.data;
    const allowedModes = getAllowedTenseDetectorModes(profile.role as Role);
    const scopedMode =
      preferredMode && allowedModes.includes(preferredMode)
        ? preferredMode
        : allowedModes[0];
    const detectedInputLang = detectInputLanguage(sentence);
    const includeThinkingSteps = isThinkingPanelEnabledForMode(scopedMode);

    const useCasesGuide = ASPECT_CELL_KEYS.map(
      (cellKey) =>
        `- ${cellKey}: ${ASPECT_MATRIX_META[cellKey].useCasesUk
          .map((useCase, idx) => `[${idx}] ${useCase}`)
          .join(" | ")}`,
    ).join("\n");

    const prepositionsGuide = ALL_PREPOSITION_RULES.map(
      (rule) =>
        `- ${rule.id} (${rule.preposition.toUpperCase()} · ${rule.axis}): ${rule.categoryUk} / ${rule.categoryEn} (e.g. ${rule.sampleEn})`,
    ).join("\n");

    const articlesGuide = ALL_ARTICLE_RULES.map(
      (rule) =>
        `- ${rule.id} (${rule.article === "a_an" ? "A/AN" : rule.article === "the" ? "THE" : "ZERO"}): ${rule.categoryUk} / ${rule.categoryEn} (e.g. ${rule.sampleEn})`,
    ).join("\n");

    const prompt = `Analyze the following sentence submitted by an English tutor or Ukrainian learner on the "Grammar Charts" interactive board:

INPUT SENTENCE: "${sentence}"
INPUT LANGUAGE: "${detectedInputLang}" ("uk" = Ukrainian sentence asking how to think and express it in English; "en" = English sentence to check)
LOCKED TOPIC SCOPE: "${scopedMode}"
CURRENT ALLOWED MODES FOR THIS USER: ${allowedModes.join(", ")}

CRITICAL TOPIC SCOPE RULE:
- You MUST operate STRICTLY inside LOCKED TOPIC SCOPE ("${scopedMode}")!
- ALWAYS return "detectedMode": "${scopedMode}" and ALWAYS populate its matching forms field (${
      scopedMode === "aspects"
        ? '"aspectForms" with all 12 aspect keys'
        : scopedMode === "conditionals"
          ? '"conditionalForms" with all 6 conditional keys'
          : scopedMode === "reported"
            ? '"reportedForms" with all 4 reported categories'
            : scopedMode === "passive"
              ? '"passiveForms" with all 4 passive categories'
              : scopedMode === "prepositions"
                ? '"prepositionChoice", "prepositionAxis", "prepositionExampleTagged", and "prepositionContrastNoteUk"'
                : '"articleChoice", "articleRuleIds", "articleExampleTagged", and "articleContrastNoteUk"'
    }). NEVER switch "detectedMode" to another tab!
- If the input sentence does NOT naturally require "${scopedMode}" (for instance, a Passive or Conditional idea while locked on "${scopedMode}", or vice versa), set "fitsCurrentTopic": false and write a brief 1-sentence "topicScopeNoteUk" explaining how it maps onto "${scopedMode}" (do NOT instruct the user to visit topics outside [${allowedModes.join(", ")}]). Otherwise set "fitsCurrentTopic": true and "topicScopeNoteUk": null.

YOUR TASKS:
1. Input Language Handling & Grammar Check:
   - ALWAYS set "inputLanguage": "${detectedInputLang}".
   - IF INPUT LANGUAGE === "uk" (Ukrainian → English Visual Decision Coach):
     * The user wants to know how a native/proficient speaker chooses the right English grammar for this Ukrainian meaning!
     * Set "isCorrect": true.
     * Set "correctedSentence" to the most natural, accurate English translation matching LOCKED TOPIC SCOPE ("${scopedMode}").
     * Set "isStateVerb": true ONLY if the core English verb expressing that meaning is a state verb (know, want, love, hate, belong, be busy/tired, etc.).
   - IF INPUT LANGUAGE === "en" (English Check strictly inside "${scopedMode}"):
     * Determine "isStateVerb": boolean (state vs dynamic action in context).
     * Set "isCorrect": true ONLY if the sentence is grammatically accurate and natural (spelling, verb form, tense, auxiliaries, word order; state verbs MUST NOT use Continuous).
     * Set "correctedSentence" to the natural, grammatically correct English version of the sentence inside "${scopedMode}".
2. Ukrainian Explanation ("explanationUk"), Short Label ("shortLabelUk"), Visual Thinking Steps ("thinkingSteps"), & Ukrainian Trap ("ukTrapNote"):
   - Write "shortLabelUk" as a crisp 2-4 word Ukrainian topic name (e.g., "Сигналізація вдома", "Зайнятість на тижні", "Купівля будинку").
   - Write "explanationUk" VERY BRIEFLY in accessible Ukrainian (1-2 short sentences MAX, under 45 words).
   - ${
     includeThinkingSteps
       ? `Populate "thinkingSteps" with 3 crisp decision steps following the exact schema of LOCKED TOPIC SCOPE ("${scopedMode}"):
     * For "aspects":
       - Step 1: stepTitle = "1. Час (Коли?)", questionUk = "Подія у минулому, теперішньому чи майбутньому?", decisionChip = chosen time (Past / Present / Future), cueFromSentence = time/context cue from input, reasonUk = why.
       - Step 2: stepTitle = "2. Аспект і стан (Як?)", questionUk = "Факт/звичка, процес у моменті чи результат/зв'язок до межі?", decisionChip = Simple / Continuous / Perfect / Perfect Continuous (note State verb if applicable!), cueFromSentence = aspect clue, reasonUk = why Ukrainian meaning maps to this English aspect.
       - Step 3: stepTitle = "3. Формула та збірка", questionUk = "Яку форму дієслова ставимо за схемою?", decisionChip = exact tense formula (e.g. "have/has + V3" or "had + V3"), cueFromSentence = main verb pair, reasonUk = concise assembly tip.
     * For "conditionals":
       - Step 1: stepTitle = "1. Реальність чи уява?", questionUk = "Умова реальна (факт/план) чи уявна (якби)?", decisionChip = Real (0 / 1st) or Unreal (2nd / 3rd / Mixed), cueFromSentence = trigger clue, reasonUk = why.
       - Step 2: stepTitle = "2. Час IF і результату", questionUk = "Якого часу стосуються умова (IF) і результат зараз?", decisionChip = slot pairing (e.g. "IF: Past · Result: Present"), cueFromSentence = temporal clue, reasonUk = disambiguating past vs present hypothetical meaning.
       - Step 3: stepTitle = "3. Зсув часу (Backshift)", questionUk = "Як зсунути часи назад у формулі?", decisionChip = e.g. "2nd Conditional (V2 / would V0)", cueFromSentence = null, reasonUk = formula assembly.
     * For "reported":
       - Step 1: stepTitle = "1. Тип речення", questionUk = "Це твердження, так/ні питання, спецпитання чи наказ?", decisionChip = Statement / Yes-No / Wh-Question / Imperative, cueFromSentence = cue, reasonUk = why.
       - Step 2: stepTitle = "2. Рамка і порядок слів", questionUk = "Яке ввідне слово та який порядок слів після нього?", decisionChip = e.g. "asked if + S + V", cueFromSentence = cue, reasonUk = direct word order rule.
       - Step 3: stepTitle = "3. Зсув часу і маркерів", questionUk = "Чи треба зсувати час, займенники й «завтра/вчора»?", decisionChip = backshift choice, cueFromSentence = shifted marker, reasonUk = why.
     * For "passive":
       - Step 1: stepTitle = "1. Фокус на об'єкті", questionUk = "Хто виконує дію і над ким/чим вона відбувається?", decisionChip = Passive Subject Focus, cueFromSentence = promoted subject, reasonUk = why.
       - Step 2: stepTitle = "2. Модель і Verb Pattern", questionUk = "Це базовий пасив, modal+have чи пасивний інфінітив/герундій?", decisionChip = Basic / Modal+Have / Passive Infinitive / Passive Gerund, cueFromSentence = trigger verb or preposition, reasonUk = catching calques like "хочу, щоб..." → to be V3.
       - Step 3: stepTitle = "3. Збірка (be + V3)", questionUk = "Яка форма be + V3 та чи лишається прийменник?", decisionChip = exact passive structure, cueFromSentence = preposition or V3, reasonUk = concise assembly tip.
     * For "prepositions":
       - Step 1: stepTitle = "1. Час чи місце?", questionUk = "Ми вказуємо на час події (Time) чи на розташування (Place)?", decisionChip = Time / Place / Time + Place, cueFromSentence = cue phrase, reasonUk = identify the target time/place noun.
       - Step 2: stepTitle = "2. Рівень піраміди (IN → ON → AT)", questionUk = "Це широкий період/простір (IN), день/поверхня (ON) чи точна точка (AT)?", decisionChip = General (IN) / Specific Day or Surface (ON) / Point (AT), cueFromSentence = target cue, reasonUk = apply the inverted pyramid size rule.
       - Step 3: stepTitle = "3. Винятки й збірка", questionUk = "Чи є тут особливе правило (транспорт, ніч, Day + morning, номер будинку)?", decisionChip = exact preposition rule (e.g. "on + day" / "at + exact time" / "in + car"), cueFromSentence = key noun, reasonUk = explain final assembly and trap avoidance.
   - Populate "ukTrapNote" whenever Ukrainian phrasing often tricks learners (e.g. Ukrainian present «працюю вже 3 роки» = English Present Perfect, identical «якби» for 2nd & 3rd conditional, «хочу, щоб мені сказали» = Passive Infinitive rather than "want that...", «у понеділок / на вихідних / на станції / в автобусі» vs English in/on/at, etc.); otherwise null.`
       : `For LOCKED TOPIC SCOPE "${scopedMode}", set "thinkingSteps": [] and "ukTrapNote": null.`
   }
3. Graph Mode & Coordinates (STRICTLY scoped to "${scopedMode}"):
   - If LOCKED TOPIC SCOPE is "articles":
     * "detectedMode": "articles"
     * "articleChoice": "a_an" | "the" | "zero" (the primary article rule demonstrated or corrected)
     * "articleRuleIds": pick 1 to 5 exact IDs from the Articles chart guide below matching EVERY article or zero-article case applied in the corrected sentence:
${articlesGuide}
     * "articleExampleTagged": tag the natural corrected English sentence wrapping EVERY applied article in [[a]], [[an]], [[the]], or [[–]] (for zero article!) and its target noun phrase in {{...}} (e.g., "I watched [[a]] {{short video}} about [[the]] {{Alps}} in [[–]] {{Italy}}." or "She plays [[the]] {{piano}} and eats [[–]] {{breakfast}}.").
     * "articleContrastNoteUk": 1 crisp Ukrainian note explaining why a/an, the, or zero article is chosen here (e.g. first mention vs already known, uncountable general vs specific, single mountain vs mountain range, institution main purpose).
     * Set "detectedTitle" to e.g. "THE · Вже згадане раніше", "A / AN · Перша згадка", or "Ø · Множина та незлічувані".
   - Else if LOCKED TOPIC SCOPE is "prepositions":
     * "detectedMode": "prepositions"
     * "prepositionChoice": "in" | "on" | "at" (the primary preposition demonstrated or corrected)
     * "prepositionAxis": "time" | "place" | "both"
     * "prepositionRuleIds": pick 1 to 3 exact IDs from the Prepositions chart guide below that correspond to the general Time/Place group(s) used in the corrected sentence (e.g. ["at-place-locations"] for "I'll meet you at the cinema", ["at-time-hours", "at-place-locations"] for "at 8 a.m. at the station"):
${prepositionsGuide}
     * "prepositionExampleTagged": tag the natural corrected English sentence wrapping ONLY the key preposition(s) in [[...]] and their target noun/time/place phrase(s) in {{...}} (e.g., "Our lesson starts [[at]] {{8 a.m.}} [[at]] {{the station}}." or "Her birthday is [[on]] {{Sunday morning}}, and we'll go [[in]] {{a car}}.").
     * "prepositionContrastNoteUk": 1 crisp Ukrainian contrast note (e.g. why IN a car vs ON a bus, ON Sunday morning vs IN the morning, ON Columbus Street vs AT 456 State Street, ON Easter Day vs AT Easter).
     * Set "detectedTitle" to e.g. "AT · Конкретні локації", "ON · Дні тижня", "IN · Загальне", or concise bilingual label.
   - Else if LOCKED TOPIC SCOPE is "passive":
     * "detectedMode": "passive"
     * "passiveCategory":
       - "modal_perfect" if modal + have (been) + V3 (e.g. could/must/should/might have been done)
       - "infinitive" if trigger verb/noun takes infinitive with to + passive (to be + V3 / not to be + V3 / to have been + V3, e.g. want to be told, work to be done, seems to have been sent, or broken calque like "I want that others tell me" / "I want being told" / Ukrainian "хочу, щоб мені сказали")
       - "gerund" if trigger verb/preposition takes -ing + passive (being + V3 / not being + V3, e.g. hate being spoken to, remember being taken, avoid being seen, afraid of being criticized, or calque "hate when people speak to me" / "avoid to be seen" / Ukrainian "ненавиджу, коли зі мною розмовляють")
       - "basic" for standard passive tenses (am/is/are/was/were/will be/is being/has been + V3), 2 objects, prepositions after verbs, vague subject ("People say / believe..."), or Active sentences converted to simple Passive on the passive tab.
     * STRICT GRAMMAR & VERB PATTERN CHECK FOR PASSIVE:
       - Valid Passive input (or valid Ukrainian input translated into natural Passive): set "isCorrect": true, keep "correctedSentence" as clean natural Passive English, and classify into the exact "passiveCategory".
       - Valid Active English input on "passive" tab (e.g. "The cat knocked over the vase", "He gave this task to them", "People say the earth is round"): set "isCorrect": true, put the natural Passive conversion in "correctedSentence", and explain the Active → Passive shift in "explanationUk".
       - Broken Passive / Verb-Pattern / Calque input (e.g. "I want being told", "I want that others tell me", "She avoided to be seen", dropped preposition like "I hate being spoken as if I'm a child", missing "been" in "It could have done yesterday"): set "isCorrect": false, put the corrected natural Passive sentence in "correctedSentence", and explain the fix + verb pattern in "explanationUk".
   - Else if LOCKED TOPIC SCOPE is "reported":
     * "detectedMode": "reported"
     * "reportedCategory": "statement" | "yes_no_question" | "wh_question" | "imperative"
     * STRICT GRAMMAR CHECK FOR REPORTED SPEECH:
       - If the user submitted a broken English Reported Speech sentence (e.g. "He asked me where did she go", "She said me she is tired", "He asked me did they call", unshifted time cues like "tomorrow/yesterday/here" with past reporting verb, or "told me don't go"), set "isCorrect": false and provide the fixed Reported Speech version in "correctedSentence".
       - If the user submitted Direct Speech in English OR a Ukrainian sentence on the "reported" tab, convert/translate into natural Reported Speech in "correctedSentence" and concisely explain the transformations in "explanationUk" (backshift, if/whether, S+V order, time/place perspective change).
   - Else if LOCKED TOPIC SCOPE is "conditionals":
     * "detectedMode": "conditionals"
     * "ifSlot": 0 for Past (3rd / Mixed from Past), 1 for Present or General (2nd / Zero / Mixed from General trait), 2 for Future (1st)
     * "resultSlot": 0 for Past result (would have V3), 1 for Present/General result (would V0 / Present), 2 for Future result (will V0)
     * STRICT RULE: Future (slot 2) can ONLY pair with slot 2 (1st Conditional: ifSlot=2, resultSlot=2). Mixed Conditionals ONLY combine slot 0 and slot 1!
     * "presentMode": "zero" if Zero Conditional, otherwise "unreal"
   - Else (LOCKED TOPIC SCOPE is "aspects"):
     * "detectedMode": "aspects"
     * "time": "past" | "present" | "future"
     * "isContinuous": true ONLY if isStateVerb is false AND it is Continuous or Perfect Continuous; if isStateVerb is true, ALWAYS set "isContinuous": false
     * "isPerfect": true if Perfect or Perfect Continuous, else false
   - Set "detectedTitle" to the English grammar name (e.g. "Past Perfect", "2nd Conditional", "Reported Statement", "Passive Simple", "Passive Modals + Have", "Passive Infinitive", "Passive Gerund").
   - If detectedMode === "aspects", set "detectedUseCaseIndex" (0-based integer) picking which function from the matching cell below best describes this sentence's usage; otherwise set null:
${useCasesGuide}
4. Generate morphed timeline forms so the user can drag ✕ on the graph and watch THEIR sentence adapt!
   - If detectedMode === "aspects": fill ALL 12 keys of "aspectForms" (${ASPECT_CELL_KEYS.join(", ")}).
     * Adapt the verb and add natural short time cues matching each cell.
     * IMPORTANT: If "isStateVerb" is true, NEVER use unnatural "-ing" state forms like "was being busy" or "have been being busy"; keep Simple forms in *_continuous keys and Perfect forms in *_perfect_continuous keys.
     * Tag semantically so the timeline graph color-codes each part clearly:
       - [[...]] (emerald / green): main or primary long verb phrase (e.g. "[[was doing]]", "[[had done]]", "[[was cooking]]").
       - {{...}} (sky / blue):
         * In Perfect / Perfect Continuous: the aligned cutoff action or boundary cue (e.g. "{{before dinner}}", "{{when we arrived}}", "{{by 7 pm tomorrow}}", "{{already}}"). Put any "for ..." duration inside <<...>> (amber) instead so {{...}} stays the boundary!
         * In Continuous with a shorter interrupting action: the shorter interrupting clause/time (e.g. "{{when dinner started}}", "{{at 7 pm yesterday}}").
         * In Continuous with 2 parallel long actions: the SECOND long continuous verb phrase (e.g. "While I [[was cooking]] dinner, she {{was doing}} her homework.").
         * In Simple sequence of actions: the 2nd verb in {{...}} and optional 3rd verb in <<...>>.
     * Example: "past_perfect": "I [[had done]] my classes {{before dinner}}."
     * Example: "past_continuous": "I [[was doing]] my classes {{when dinner started}}."
     * For the cell matching the user's detected tense, keep their correctedSentence wording as close as possible with [[...]], {{...}}, and optional <<...>> tags!
   - If detectedMode === "conditionals": fill ALL 6 keys of "conditionalForms" (${CONDITIONAL_KEYS.join(", ")}).
     * EVERY form MUST be written cleanly as two comma-separated parts ("If ..., ..."), with the IF-clause verb in [[...]] and the RESULT-clause verb in {{...}}.
     * Example: "second": "If I [[won]] the lottery now, I {{would buy}} a house."
   - If detectedMode === "reported": fill ALL 4 keys of "reportedForms" (${REPORTED_CATEGORY_KEYS.join(", ")}), adapting the core topic/vocabulary of the sentence across statement, yes/no question, wh-question, and imperative:
     * Keep the user's actual situation intact in the matching "reportedCategory".
     * Tag ONLY with:
       - [[...]] (emerald): backshifted verb / original verb / infinitive "(not) to + V0"
       - <<...>> (amber): reporting frame ("said (that)", "told me", "asked me if/whether + S", "asked me + wh-word + S") and direct question inversion ("Did they", "When did they")
       - {{...}} (sky): shifted pronouns and time/place perspective cues (e.g., {{now}}/{{then}}, {{today}}/{{that day}}, {{yesterday}}/{{the day before}}, {{tomorrow}}/{{the next day}}, {{here}}/{{there}}, {{I}}/{{he}}/{{she}})
     * Set directSlot (2=Present/Future in direct quote, 1=Past Simple/Present Perfect in direct quote) and reportedSlot (1=Past backshifted from Present, 0=Past Perfect backshifted from Past/Present Perfect, 2=Imperative / unchanged modal).
     * Example for yes_no_question: { "directTagged": "'<<Did they>> [[arrive]] {{yesterday}}?'", "reportedTagged": "He asked me <<if/whether they>> [[had arrived]] {{the day before}}.", "directBadge": "YES/NO QUESTION", "reportedBadge": "'IF/WHETHER' + S + V", "bridgeLabelUk": "if / whether + прямий порядок", "directSlot": 1, "reportedSlot": 0, "hasBackshift": true }
   - If detectedMode === "passive": fill ALL 4 keys of "passiveForms" (${PASSIVE_CATEGORY_KEYS.join(", ")}), adapting the user's core topic/verbs across basic passive, modals + have, passive infinitive, and passive gerund.
     * EVERY category object ("basic", "modal_perfect", "infinitive", "gerund") MUST use exact property names "activeTagged", "passiveTagged", "bridgeLabel", "badgeText", "functionUk", plus "verbPatternTitle" and "verbPatternExplanationUk" explaining the verb pattern of the verbs used.
     * Keep the user's actual sentence and core verbs intact in the matching "passiveCategory".
     * Tag ONLY with:
       - [[...]] (emerald): passive or active core verb phrase (e.g., [[is visited]], [[to be told]], [[being spoken]], [[could have been done]])
       - <<...>> (amber): trigger verb (e.g., <<want>>, <<hate>>, <<remember>>, <<avoid>>) or promoted subject / object
       - {{...}} (sky): preposition kept with verb (e.g., {{to}}, {{over}}), time cue, or negation {{not}}
       - ~~...~~ (ONLY in "bridgeStepTagged"): struck-through redundant clause/agent dropped in Step 2 (e.g., "I <<hate>> ~~when I am~~ [[spoken]] {{to}} ~~by people~~ as if I'm a child.")
     * For "infinitive" and "gerund": ALWAYS provide non-null "ukThoughtCue" (Ukrainian thought starter), "bridgeStepTagged" (Step 2 intermediate passive with ~~...~~), "verbPatternTitle" (exact pattern of the trigger verb/head from the user's sentence, e.g. "hate + V-ing", "want + to + V0", "afraid of + V-ing"), "verbPatternExplanationUk" (1-2 clear Ukrainian sentences explaining WHY that specific verb/preposition requires infinitive or gerund and how passive fits it), "step2NoteUk", and "step3NoteUk".
     * If the "basic" form has 2 objects or a vague subject ("People say / believe..."), also populate "altPassiveTagged" and "altPassiveNoteUk".
     * Example for "basic": { "activeTagged": "Someone [[tells]] <<me>> the news.", "passiveTagged": "<<I>> [[am told]] the news.", "bridgeLabel": "Object → Subject · am / is / are + V3", "badgeText": "am + V3", "functionUk": "Фокус на тому, хто отримує інформацію.", "verbPatternTitle": null, "verbPatternExplanationUk": null, "altPassiveTagged": null, "altPassiveNoteUk": null }
     * Example for "infinitive": { "ukThoughtCue": "Я хочу, щоб мені сказали", "activeTagged": "I <<want>> that {{others}} [[tell]] me.", "bridgeStepTagged": "I <<want>> ~~that I am~~ [[told]] ~~by others~~.", "passiveTagged": "I <<want>> [[to be told]].", "bridgeLabel": "Скорочуємо that I am + by others → to be told", "badgeText": "want + to be + V3", "functionUk": "Керування дієслова want моделлю з to-інфінітивом.", "verbPatternTitle": "want + to + V0", "verbPatternExplanationUk": "Дієслово want вимагає після себе інфінітива з to, тому пасивна форма — to be told.", "step2NoteUk": "Прибираємо that I am та неозначеного агента by others.", "step3NoteUk": "Після want ставимо пасивний інфінітив to be + V3." }

Respond ONLY with valid JSON matching this exact structure:
{
  "inputLanguage": "${detectedInputLang}",
  "fitsCurrentTopic": boolean,
  "topicScopeNoteUk": "string" | null,
  "ukTrapNote": "string" | null,
  "thinkingSteps": [
    {
      "stepTitle": "string",
      "questionUk": "string",
      "cueFromSentence": "string" | null,
      "decisionChip": "string",
      "reasonUk": "string"
    }
  ],
  "isCorrect": boolean,
  "correctedSentence": "string",
  "shortLabelUk": "string",
  "detectedMode": "${scopedMode}",
  "detectedTitle": "string",
  "explanationUk": "string",
  "time": "past" | "present" | "future",
  "isContinuous": boolean,
  "isPerfect": boolean,
  "isStateVerb": boolean,
  "ifSlot": 0 | 1 | 2,
  "resultSlot": 0 | 1 | 2,
  "presentMode": "unreal" | "zero",
  "detectedUseCaseIndex": number | null,
  "reportedCategory": "statement" | "yes_no_question" | "wh_question" | "imperative",
  "passiveCategory": "basic" | "modal_perfect" | "infinitive" | "gerund",
  "prepositionChoice": "in" | "on" | "at",
  "prepositionAxis": "time" | "place" | "both",
  "prepositionRuleIds": ["string"],
  "prepositionExampleTagged": "string" | null,
  "prepositionContrastNoteUk": "string" | null,
  "aspectForms": { "past_simple": "...", ... all 12 keys } | null,
  "conditionalForms": { "zero": "...", ... all 6 keys } | null,
  "reportedForms": { "statement": { ... }, "yes_no_question": { ... }, "wh_question": { ... }, "imperative": { ... } } | null,
  "passiveForms": {
    "basic": { "activeTagged": "...", "passiveTagged": "...", "bridgeLabel": "...", "badgeText": "...", "functionUk": "...", "altPassiveTagged": null, "altPassiveNoteUk": null, "verbPatternTitle": null, "verbPatternExplanationUk": null },
    "modal_perfect": { "activeTagged": "...", "passiveTagged": "...", "bridgeLabel": "...", "badgeText": "...", "functionUk": "...", "verbPatternTitle": null, "verbPatternExplanationUk": null },
    "infinitive": { "activeTagged": "...", "passiveTagged": "...", "bridgeLabel": "...", "badgeText": "...", "functionUk": "...", "ukThoughtCue": "...", "bridgeStepTagged": "...", "verbPatternTitle": "...", "verbPatternExplanationUk": "...", "step2NoteUk": "...", "step3NoteUk": "..." },
    "gerund": { "activeTagged": "...", "passiveTagged": "...", "bridgeLabel": "...", "badgeText": "...", "functionUk": "...", "ukThoughtCue": "...", "bridgeStepTagged": "...", "verbPatternTitle": "...", "verbPatternExplanationUk": "...", "step2NoteUk": "...", "step3NoteUk": "..." }
  } | null
}`;

    const { data: result, usageSnapshot } = await generateFromGeminiWithUsage(
      {
        prompt,
        systemInstruction:
          "You are an expert English grammar teacher creating visual explanations in Ukrainian for VocabCrafter. Always return valid JSON only.",
        temperature: 0.25,
      },
      aiResponseSchema,
    );

    await recordAIUsageEvent({
      userId: user.id,
      feature: "tense_detector",
      requestType: "text",
      model: GEMINI_MODEL,
      snapshot: usageSnapshot,
    });

    await incrementAICalls(user.id);

    const safeDetectedMode = scopedMode;
    const normalizedCondSlots = sanitizeConditionalSlots(
      result.ifSlot,
      result.resultSlot,
    );
    const safeIsContinuous = result.isStateVerb ? false : result.isContinuous;
    const detectedCellKey = getAspectCellKey(
      result.time,
      resolveAspectType(safeIsContinuous, result.isPerfect),
    );
    const cellUseCasesCount =
      ASPECT_MATRIX_META[detectedCellKey].useCasesUk.length;
    const validUseCaseIndex =
      safeDetectedMode === "aspects" &&
      typeof result.detectedUseCaseIndex === "number" &&
      result.detectedUseCaseIndex >= 0 &&
      result.detectedUseCaseIndex < cellUseCasesCount
        ? result.detectedUseCaseIndex
        : null;

    const validPrepositionRuleIdSet = new Set(
      ALL_PREPOSITION_RULES.map((rule) => rule.id),
    );
    const validPrepositionRuleIds =
      safeDetectedMode === "prepositions"
        ? (result.prepositionRuleIds ?? []).filter((id) =>
            validPrepositionRuleIdSet.has(id),
          )
        : [];

    const validArticleRuleIdSet = new Set(
      ALL_ARTICLE_RULES.map((rule) => rule.id),
    );
    const validArticleRuleIds =
      safeDetectedMode === "articles"
        ? (result.articleRuleIds ?? []).filter((id) =>
            validArticleRuleIdSet.has(id),
          )
        : [];

    return NextResponse.json({
      inputLanguage: detectedInputLang,
      fitsCurrentTopic: result.fitsCurrentTopic ?? true,
      topicScopeNoteUk: result.topicScopeNoteUk ?? null,
      ukTrapNote: includeThinkingSteps ? (result.ukTrapNote ?? null) : null,
      thinkingSteps: includeThinkingSteps ? (result.thinkingSteps ?? []) : [],
      isCorrect: detectedInputLang === "uk" ? true : result.isCorrect,
      originalSentence: sentence,
      correctedSentence: result.correctedSentence,
      shortLabelUk: result.shortLabelUk,
      detectedMode: safeDetectedMode,
      detectedTitle: result.detectedTitle,
      explanationUk: result.explanationUk,
      time: result.time,
      isContinuous: safeIsContinuous,
      isPerfect: result.isPerfect,
      isStateVerb: result.isStateVerb,
      ifSlot: normalizedCondSlots.ifSlot,
      resultSlot: normalizedCondSlots.resultSlot,
      presentMode: result.presentMode,
      detectedUseCaseIndex: validUseCaseIndex,
      reportedCategory: result.reportedCategory,
      passiveCategory: result.passiveCategory,
      aspectForms:
        safeDetectedMode === "aspects"
          ? normalizeAspectForms(
              result.aspectForms,
              result.correctedSentence,
              result.isStateVerb,
            )
          : undefined,
      conditionalForms:
        safeDetectedMode === "conditionals"
          ? normalizeConditionalForms(
              result.conditionalForms,
              result.correctedSentence,
            )
          : undefined,
      reportedForms:
        safeDetectedMode === "reported"
          ? normalizeReportedForms(
              result.reportedForms,
              result.correctedSentence,
            )
          : undefined,
      passiveForms:
        safeDetectedMode === "passive"
          ? normalizePassiveForms(
              result.passiveForms,
              result.correctedSentence,
              sentence,
            )
          : undefined,
      prepositionChoice:
        safeDetectedMode === "prepositions"
          ? result.prepositionChoice
          : undefined,
      prepositionAxis:
        safeDetectedMode === "prepositions"
          ? result.prepositionAxis
          : undefined,
      prepositionRuleIds:
        safeDetectedMode === "prepositions"
          ? validPrepositionRuleIds
          : undefined,
      prepositionExampleTagged:
        safeDetectedMode === "prepositions"
          ? result.prepositionExampleTagged ?? `[[${result.prepositionChoice}]] · ${result.correctedSentence}`
          : undefined,
      prepositionContrastNoteUk:
        safeDetectedMode === "prepositions"
          ? result.prepositionContrastNoteUk ?? result.explanationUk
          : undefined,
      articleChoice:
        safeDetectedMode === "articles" ? result.articleChoice : undefined,
      articleRuleIds:
        safeDetectedMode === "articles" ? validArticleRuleIds : undefined,
      articleExampleTagged:
        safeDetectedMode === "articles"
          ? result.articleExampleTagged ?? result.correctedSentence
          : undefined,
      articleContrastNoteUk:
        safeDetectedMode === "articles"
          ? result.articleContrastNoteUk ?? result.explanationUk
          : undefined,
    });
  } catch (error) {
    console.error("Tense detector AI error:", error);
    return NextResponse.json(
      { error: "Не вдалося перевірити речення за допомогою AI. Спробуйте ще раз." },
      { status: 500 },
    );
  }
}
