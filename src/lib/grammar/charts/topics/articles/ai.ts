import type {
  GrammarChartAIRawPayload,
  GrammarChartTopicAIHandler,
} from "@/lib/grammar/charts/ai-types";
import { ALL_ARTICLE_RULES } from "@/lib/grammar/articles-chart-data";

export const articlesAIHandler: GrammarChartTopicAIHandler = {
  mode: "articles",
  formsFieldRequirement:
    '"articleChoice", "articleRuleIds", "articleExampleTagged", and "articleContrastNoteUk"',
  buildGraphRulesPrompt() {
    const articlesGuide = ALL_ARTICLE_RULES.map(
      (rule) =>
        `- ${rule.id} (${rule.article === "a_an" ? "A/AN" : rule.article === "the" ? "THE" : "ZERO"}): ${rule.categoryUk} / ${rule.categoryEn} (e.g. ${rule.sampleEn})`,
    ).join("\n");

    return `   - "detectedMode": "articles"
     * "articleChoice": "a_an" | "the" | "zero" (the primary article rule demonstrated or corrected)
     * "articleRuleIds": pick 1 to 5 exact IDs from the Articles chart guide below matching EVERY article or zero-article case applied in the corrected sentence:
${articlesGuide}
     * "articleExampleTagged": tag the natural corrected English sentence wrapping EVERY applied article in [[a]], [[an]], [[the]], or [[–]] (for zero article!) and its target noun phrase in {{...}} (e.g., "I watched [[a]] {{short video}} about [[the]] {{Alps}} in [[–]] {{Italy}}." or "She plays [[the]] {{piano}} and eats [[–]] {{breakfast}}.").
     * "articleContrastNoteUk": 1 crisp Ukrainian note explaining why a/an, the, or zero article is chosen here (e.g. first mention vs already known, uncountable general vs specific, single mountain vs mountain range, institution main purpose).
     * Set "detectedTitle" to e.g. "THE · Вже згадане раніше", "A / AN · Перша згадка", or "Ø · Множина та незлічувані".`;
  },
  jsonSchemaFragment: `  "articleChoice": "a_an" | "the" | "zero",
  "articleRuleIds": ["string"],
  "articleExampleTagged": "string" | null,
  "articleContrastNoteUk": "string" | null`,
  normalizeResponse(result: GrammarChartAIRawPayload) {
    const validRuleIdSet = new Set(ALL_ARTICLE_RULES.map((rule) => rule.id));
    const validRuleIds = (result.articleRuleIds ?? []).filter((id) =>
      validRuleIdSet.has(id),
    );

    return {
      articleChoice: result.articleChoice,
      articleRuleIds: validRuleIds,
      articleExampleTagged:
        result.articleExampleTagged ?? result.correctedSentence,
      articleContrastNoteUk:
        result.articleContrastNoteUk ?? result.explanationUk,
    };
  },
};
