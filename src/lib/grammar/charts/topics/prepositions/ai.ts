import type {
  GrammarChartAIRawPayload,
  GrammarChartTopicAIHandler,
} from "@/lib/grammar/charts/ai-types";
import { ALL_PREPOSITION_RULES } from "@/lib/grammar/prepositions-chart-data";

export const prepositionsAIHandler: GrammarChartTopicAIHandler = {
  mode: "prepositions",
  formsFieldRequirement:
    '"prepositionChoice", "prepositionAxis", "prepositionRuleIds", "prepositionExampleTagged", and "prepositionContrastNoteUk"',
  thinkingStepsPrompt: `* For "prepositions":
       - Step 1: stepTitle = "1. Час чи місце?", questionUk = "Ми вказуємо на час події (Time) чи на розташування (Place)?", decisionChip = Time / Place / Time + Place, cueFromSentence = cue phrase, reasonUk = identify the target time/place noun.
       - Step 2: stepTitle = "2. Рівень піраміди (IN → ON → AT)", questionUk = "Це широкий період/простір (IN), день/поверхня (ON) чи точна точка (AT)?", decisionChip = General (IN) / Specific Day or Surface (ON) / Point (AT), cueFromSentence = target cue, reasonUk = apply the inverted pyramid size rule.
       - Step 3: stepTitle = "3. Винятки й збірка", questionUk = "Чи є тут особливе правило (транспорт, ніч, Day + morning, номер будинку)?", decisionChip = exact preposition rule (e.g. "on + day" / "at + exact time" / "in + car"), cueFromSentence = key noun, reasonUk = explain final assembly and trap avoidance.`,
  buildGraphRulesPrompt() {
    const prepositionsGuide = ALL_PREPOSITION_RULES.map(
      (rule) =>
        `- ${rule.id} (${rule.preposition.toUpperCase()} · ${rule.axis}): ${rule.categoryUk} / ${rule.categoryEn} (e.g. ${rule.sampleEn})`,
    ).join("\n");

    return `   - "detectedMode": "prepositions"
     * "prepositionChoice": "in" | "on" | "at" (the primary preposition demonstrated or corrected)
     * "prepositionAxis": "time" | "place" | "both"
     * "prepositionRuleIds": pick 1 to 3 exact IDs from the Prepositions chart guide below that correspond to the general Time/Place group(s) used in the corrected sentence (e.g. ["at-place-locations"] for "I'll meet you at the cinema", ["at-time-hours", "at-place-locations"] for "at 8 a.m. at the station"):
${prepositionsGuide}
     * "prepositionExampleTagged": tag the natural corrected English sentence wrapping ONLY the key preposition(s) in [[...]] and their target noun/time/place phrase(s) in {{...}} (e.g., "Our lesson starts [[at]] {{8 a.m.}} [[at]] {{the station}}." or "Her birthday is [[on]] {{Sunday morning}}, and we'll go [[in]] {{a car}}.").
     * "prepositionContrastNoteUk": 1 crisp Ukrainian contrast note (e.g. why IN a car vs ON a bus, ON Sunday morning vs IN the morning, ON Columbus Street vs AT 456 State Street, ON Easter Day vs AT Easter).
     * Set "detectedTitle" to e.g. "AT · Конкретні локації", "ON · Дні тижня", "IN · Загальне", or concise bilingual label.`;
  },
  jsonSchemaFragment: `  "prepositionChoice": "in" | "on" | "at",
  "prepositionAxis": "time" | "place" | "both",
  "prepositionRuleIds": ["string"],
  "prepositionExampleTagged": "string" | null,
  "prepositionContrastNoteUk": "string" | null`,
  normalizeResponse(result: GrammarChartAIRawPayload) {
    const validRuleIdSet = new Set(
      ALL_PREPOSITION_RULES.map((rule) => rule.id),
    );
    const validRuleIds = (result.prepositionRuleIds ?? []).filter((id) =>
      validRuleIdSet.has(id),
    );

    return {
      prepositionChoice: result.prepositionChoice,
      prepositionAxis: result.prepositionAxis,
      prepositionRuleIds: validRuleIds,
      prepositionExampleTagged:
        result.prepositionExampleTagged ??
        `[[${result.prepositionChoice}]] · ${result.correctedSentence}`,
      prepositionContrastNoteUk:
        result.prepositionContrastNoteUk ?? result.explanationUk,
    };
  },
};
