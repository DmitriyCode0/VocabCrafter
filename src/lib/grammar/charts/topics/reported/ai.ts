import type {
  GrammarChartAIRawPayload,
  GrammarChartTopicAIHandler,
} from "@/lib/grammar/charts/ai-types";
import type {
  ReportedCategory,
  ReportedFormEntry,
} from "@/lib/grammar/charts/topics/reported/data";

const REPORTED_CATEGORY_KEYS: readonly ReportedCategory[] = [
  "statement",
  "yes_no_question",
  "wh_question",
  "imperative",
];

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
  rawForms: GrammarChartAIRawPayload["reportedForms"],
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
          : ((Math.max(0, directSlot - 1) as 0 | 1 | 2));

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

export const reportedAIHandler: GrammarChartTopicAIHandler = {
  mode: "reported",
  formsFieldRequirement: '"reportedForms" with all 4 reported categories',
  thinkingStepsPrompt: `* For "reported":
       - Step 1: stepTitle = "1. Тип речення", questionUk = "Це твердження, так/ні питання, спецпитання чи наказ?", decisionChip = Statement / Yes-No / Wh-Question / Imperative, cueFromSentence = cue, reasonUk = why.
       - Step 2: stepTitle = "2. Рамка і порядок слів", questionUk = "Яке ввідне слово та який порядок слів після нього?", decisionChip = e.g. "asked if + S + V", cueFromSentence = cue, reasonUk = direct word order rule.
       - Step 3: stepTitle = "3. Зсув часу і маркерів", questionUk = "Чи треба зсувати час, займенники й «завтра/вчора»?", decisionChip = backshift choice, cueFromSentence = shifted marker, reasonUk = why.`,
  buildGraphRulesPrompt() {
    return `   - "detectedMode": "reported"
     * "reportedCategory": "statement" | "yes_no_question" | "wh_question" | "imperative"
     * STRICT GRAMMAR CHECK FOR REPORTED SPEECH:
       - If the user submitted a broken English Reported Speech sentence (e.g. "He asked me where did she go", "She said me she is tired", "He asked me did they call", unshifted time cues like "tomorrow/yesterday/here" with past reporting verb, or "told me don't go"), set "isCorrect": false and provide the fixed Reported Speech version in "correctedSentence".
       - If the user submitted Direct Speech in English OR a Ukrainian sentence on the "reported" tab, convert/translate into natural Reported Speech in "correctedSentence" and concisely explain the transformations in "explanationUk" (backshift, if/whether, S+V order, time/place perspective change).
     * Set "detectedTitle" to e.g. "Reported Statement", "Reported Yes/No Question", "Reported Wh-Question", "Reported Imperative".
4. Generate adapted Reported Speech forms across all 4 categories!
   - Fill ALL 4 keys of "reportedForms" (${REPORTED_CATEGORY_KEYS.join(", ")}), adapting the core topic/vocabulary of the sentence across statement, yes/no question, wh-question, and imperative:
     * Keep the user's actual situation intact in the matching "reportedCategory".
     * Tag ONLY with:
       - [[...]] (emerald): backshifted verb / original verb / infinitive "(not) to + V0"
       - <<...>> (amber): reporting frame ("said (that)", "told me", "asked me if/whether + S", "asked me + wh-word + S") and direct question inversion ("Did they", "When did they")
       - {{...}} (sky): shifted pronouns and time/place perspective cues (e.g., {{now}}/{{then}}, {{today}}/{{that day}}, {{yesterday}}/{{the day before}}, {{tomorrow}}/{{the next day}}, {{here}}/{{there}}, {{I}}/{{he}}/{{she}})
     * Set directSlot (2=Present/Future in direct quote, 1=Past Simple/Present Perfect in direct quote) and reportedSlot (1=Past backshifted from Present, 0=Past Perfect backshifted from Past/Present Perfect, 2=Imperative / unchanged modal).
     * Example for yes_no_question: { "directTagged": "'<<Did they>> [[arrive]] {{yesterday}}?'", "reportedTagged": "He asked me <<if/whether they>> [[had arrived]] {{the day before}}.", "directBadge": "YES/NO QUESTION", "reportedBadge": "'IF/WHETHER' + S + V", "bridgeLabelUk": "if / whether + прямий порядок", "directSlot": 1, "reportedSlot": 0, "hasBackshift": true }`;
  },
  jsonSchemaFragment: `  "reportedCategory": "statement" | "yes_no_question" | "wh_question" | "imperative",
  "reportedForms": { "statement": { ... }, "yes_no_question": { ... }, "wh_question": { ... }, "imperative": { ... } } | null`,
  normalizeResponse(result: GrammarChartAIRawPayload) {
    return {
      reportedCategory: result.reportedCategory,
      reportedForms: normalizeReportedForms(
        result.reportedForms,
        result.correctedSentence,
      ),
    };
  },
};
