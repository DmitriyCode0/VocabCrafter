import type {
  GrammarChartAIRawPayload,
  GrammarChartTopicAIHandler,
} from "@/lib/grammar/charts/ai-types";
import {
  ASPECT_MATRIX_META,
  getAspectCellKey,
  resolveAspectType,
  type AspectCellKey,
} from "@/lib/grammar/charts/topics/aspects/data";

export const ASPECT_CELL_KEYS: readonly AspectCellKey[] = [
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

function normalizeAspectForms(
  rawForms: Record<string, string> | null | undefined,
  fallbackSentence: string,
  isStateVerb: boolean,
): Record<AspectCellKey, string> {
  const entries = ASPECT_CELL_KEYS.map((key) => {
    const candidate = rawForms?.[key]?.trim();
    return [
      key,
      candidate && candidate.length > 0 ? candidate : `[[${fallbackSentence}]]`,
    ] as const;
  });

  const normalized = Object.fromEntries(entries) as Record<
    AspectCellKey,
    string
  >;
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

export const aspectsAIHandler: GrammarChartTopicAIHandler = {
  mode: "aspects",
  formsFieldRequirement: '"aspectForms" with all 12 aspect keys',
  thinkingStepsPrompt: `* For "aspects":
       - Step 1: stepTitle = "1. Час (Коли?)", questionUk = "Подія у минулому, теперішньому чи майбутньому?", decisionChip = chosen time (Past / Present / Future), cueFromSentence = time/context cue from input, reasonUk = why.
       - Step 2: stepTitle = "2. Аспект і стан (Як?)", questionUk = "Факт/звичка, процес у моменті чи результат/зв'язок до межі?", decisionChip = Simple / Continuous / Perfect / Perfect Continuous (note State verb if applicable!), cueFromSentence = aspect clue, reasonUk = why Ukrainian meaning maps to this English aspect.
       - Step 3: stepTitle = "3. Формула та збірка", questionUk = "Яку форму дієслова ставимо за схемою?", decisionChip = exact tense formula (e.g. "have/has + V3" or "had + V3"), cueFromSentence = main verb pair, reasonUk = concise assembly tip.`,
  buildGraphRulesPrompt() {
    const useCasesGuide = ASPECT_CELL_KEYS.map(
      (cellKey) =>
        `- ${cellKey}: ${ASPECT_MATRIX_META[cellKey].useCasesUk
          .map((useCase, idx) => `[${idx}] ${useCase}`)
          .join(" | ")}`,
    ).join("\n");

    return `   - "detectedMode": "aspects"
     * "time": "past" | "present" | "future"
     * "isContinuous": true ONLY if isStateVerb is false AND it is Continuous or Perfect Continuous; if isStateVerb is true, ALWAYS set "isContinuous": false
     * "isPerfect": true if Perfect or Perfect Continuous, else false
     * Set "detectedTitle" to the exact English tense name (e.g. "Past Perfect", "Present Simple", "Future Continuous").
     * Set "detectedUseCaseIndex" (0-based integer) picking which function from the matching cell below best describes this sentence's usage:
${useCasesGuide}
4. Generate morphed timeline forms so the user can drag ✕ on the graph and watch THEIR sentence adapt!
   - Fill ALL 12 keys of "aspectForms" (${ASPECT_CELL_KEYS.join(", ")}).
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
     * For the cell matching the user's detected tense, keep their correctedSentence wording as close as possible with [[...]], {{...}}, and optional <<...>> tags!`;
  },
  jsonSchemaFragment: `  "time": "past" | "present" | "future",
  "isContinuous": boolean,
  "isPerfect": boolean,
  "isStateVerb": boolean,
  "detectedUseCaseIndex": number | null,
  "aspectForms": { "past_simple": "...", ... all 12 keys } | null`,
  normalizeResponse(result: GrammarChartAIRawPayload) {
    const safeIsContinuous = result.isStateVerb ? false : result.isContinuous;
    const detectedCellKey = getAspectCellKey(
      result.time,
      resolveAspectType(safeIsContinuous, result.isPerfect),
    );
    const cellUseCasesCount =
      ASPECT_MATRIX_META[detectedCellKey].useCasesUk.length;
    const validUseCaseIndex =
      typeof result.detectedUseCaseIndex === "number" &&
      result.detectedUseCaseIndex >= 0 &&
      result.detectedUseCaseIndex < cellUseCasesCount
        ? result.detectedUseCaseIndex
        : null;

    return {
      time: result.time,
      isContinuous: safeIsContinuous,
      isPerfect: result.isPerfect,
      isStateVerb: result.isStateVerb,
      detectedUseCaseIndex: validUseCaseIndex,
      aspectForms: normalizeAspectForms(
        result.aspectForms,
        result.correctedSentence,
        result.isStateVerb,
      ),
    };
  },
};
