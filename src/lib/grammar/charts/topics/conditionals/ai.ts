import type {
  GrammarChartAIRawPayload,
  GrammarChartTopicAIHandler,
} from "@/lib/grammar/charts/ai-types";
import {
  sanitizeConditionalSlots,
  type ConditionalVariantKey,
} from "@/lib/grammar/charts/topics/conditionals/data";

const CONDITIONAL_KEYS: readonly ConditionalVariantKey[] = [
  "zero",
  "first",
  "second",
  "third",
  "mixed_past_present",
  "mixed_present_past",
];

function normalizeConditionalForms(
  rawForms: Record<string, string> | null | undefined,
  fallbackSentence: string,
): Record<ConditionalVariantKey, string> {
  const entries = CONDITIONAL_KEYS.map((key) => {
    const candidate = rawForms?.[key]?.trim();
    return [
      key,
      candidate && candidate.length > 0 ? candidate : `[[${fallbackSentence}]]`,
    ] as const;
  });

  return Object.fromEntries(entries) as Record<ConditionalVariantKey, string>;
}

export const conditionalsAIHandler: GrammarChartTopicAIHandler = {
  mode: "conditionals",
  formsFieldRequirement: '"conditionalForms" with all 6 conditional keys',
  thinkingStepsPrompt: `* For "conditionals":
       - Step 1: stepTitle = "1. Реальність чи уява?", questionUk = "Умова реальна (факт/план) чи уявна (якби)?", decisionChip = Real (0 / 1st) or Unreal (2nd / 3rd / Mixed), cueFromSentence = trigger clue, reasonUk = why.
       - Step 2: stepTitle = "2. Час IF і результату", questionUk = "Якого часу стосуються умова (IF) і результат зараз?", decisionChip = slot pairing (e.g. "IF: Past · Result: Present"), cueFromSentence = temporal clue, reasonUk = disambiguating past vs present hypothetical meaning.
       - Step 3: stepTitle = "3. Зсув часу (Backshift)", questionUk = "Як зсунути часи назад у формулі?", decisionChip = e.g. "2nd Conditional (V2 / would V0)", cueFromSentence = null, reasonUk = formula assembly.`,
  buildGraphRulesPrompt() {
    return `   - "detectedMode": "conditionals"
     * "ifSlot": 0 for Past (3rd / Mixed from Past), 1 for Present or General (2nd / Zero / Mixed from General trait), 2 for Future (1st)
     * "resultSlot": 0 for Past result (would have V3), 1 for Present/General result (would V0 / Present), 2 for Future result (will V0)
     * STRICT RULE: Future (slot 2) can ONLY pair with slot 2 (1st Conditional: ifSlot=2, resultSlot=2). Mixed Conditionals ONLY combine slot 0 and slot 1!
     * "presentMode": "zero" if Zero Conditional, otherwise "unreal"
     * Set "detectedTitle" to e.g. "2nd Conditional", "3rd Conditional", "Mixed (Past → Present)".
4. Generate morphed conditional forms so the user can drag ✕ on the graph and watch THEIR sentence adapt!
   - Fill ALL 6 keys of "conditionalForms" (${CONDITIONAL_KEYS.join(", ")}).
     * EVERY form MUST be written cleanly as two comma-separated parts ("If ..., ..."), with the IF-clause verb in [[...]] and the RESULT-clause verb in {{...}}.
     * Example: "second": "If I [[won]] the lottery now, I {{would buy}} a house."`;
  },
  jsonSchemaFragment: `  "ifSlot": 0 | 1 | 2,
  "resultSlot": 0 | 1 | 2,
  "presentMode": "unreal" | "zero",
  "conditionalForms": { "zero": "...", ... all 6 keys } | null`,
  normalizeResponse(result: GrammarChartAIRawPayload) {
    const normalizedCondSlots = sanitizeConditionalSlots(
      result.ifSlot,
      result.resultSlot,
    );
    return {
      ifSlot: normalizedCondSlots.ifSlot,
      resultSlot: normalizedCondSlots.resultSlot,
      presentMode: result.presentMode,
      conditionalForms: normalizeConditionalForms(
        result.conditionalForms,
        result.correctedSentence,
      ),
    };
  },
};
