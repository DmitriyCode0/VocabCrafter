import type {
  GrammarChartAIRawPayload,
  GrammarChartTopicAIHandler,
} from "@/lib/grammar/charts/ai-types";
import { ALL_PAST_VS_PERFECT_RULES } from "@/lib/grammar/charts/topics/past-vs-perfect/data";

export const pastVsPerfectAIHandler: GrammarChartTopicAIHandler = {
  mode: "past_vs_perfect",
  formsFieldRequirement:
    '"pastVsPerfectChoice", "pastVsPerfectRuleId", "pastVsPerfectCue", "pastSimpleSentenceTagged", "presentPerfectSentenceTagged", and "pastVsPerfectContrastNoteUk"',
  buildGraphRulesPrompt() {
    const rulesGuide = ALL_PAST_VS_PERFECT_RULES.map(
      (rule) =>
        `- ${rule.id} (${rule.choice === "past_simple" ? "Past Simple" : "Present Perfect"}): ${rule.triggerLabel} — ${rule.categoryUk}`,
    ).join("\n");

    return `   - "detectedMode": "past_vs_perfect"
     * Use the binary decision diagram: ask "Коли відбулася дія?" (When did the action happen?)
       - If there IS a finished past time marker ("yesterday", "last week/month/year", "... ago", "when ...", exact past date/year/clock time like "in 2020" / "at 5 pm", or closed past event): set "pastVsPerfectChoice": "past_simple".
       - Everything ELSE (no finished past time marker — current result, life experience with ever/never, already/just/yet, recently/so far, or unfinished period like today/this week): set "pastVsPerfectChoice": "present_perfect".
     * STRICT GRAMMAR CHECK FOR PAST SIMPLE VS PRESENT PERFECT:
       - If English input mixes Present Perfect with yesterday/last/ago/when (e.g. *"I have seen him yesterday"*, *"When have you finished?"*, *"She has arrived two hours ago"*), set "isCorrect": false, fix to Past Simple in "correctedSentence", and set "pastVsPerfectChoice": "past_simple".
       - If English input uses Past Simple with clear Present Perfect markers in standard British/learner context (e.g. *"Did you ever be to London?"*, *"I just lost my keys now"* or *"Already I saw it"*), check accuracy carefully and classify cleanly.
       - If Ukrainian input ("uk") expresses a past action: translate naturally into the right English branch ("past_simple" or "present_perfect") depending on whether a "yesterday / last / ago / when" cue is present.
     * "pastVsPerfectRuleId": pick the single best matching ID from:
${rulesGuide}
     * "pastVsPerfectCue": crisp 1–4 word label of the trigger or absence of time cue (e.g. "yesterday", "last week", "2 hours ago", "when ...", or "без маркера «коли»" / "ever · досвід" / "already · результат").
     * "pastSimpleSentenceTagged": build the Past Simple version of the SAME core idea (keeping/adding a natural yesterday/last/ago/when cue if needed), wrapping verb(s) in [[...]] and the "коли?" cue in {{...}} (e.g. "I [[saw]] this movie {{last week}}." or "{{When}} [[did]] you [[visit]] London?").
     * "presentPerfectSentenceTagged": build the contrasting Present Perfect version of the SAME core idea (removing yesterday/last/ago/when and adding a natural result/experience cue like already/ever/just/yet if helpful), wrapping have/has + V3 in [[...]] and optional perfect cue in {{...}} (e.g. "I [[have]] {{already}} [[seen]] this movie." or "[[Have]] you {{ever}} [[been]] to London?").
     * Ensure the chosen branch ("pastVsPerfectChoice") matches "correctedSentence" cleanly!
     * "pastVsPerfectContrastNoteUk": 1 crisp Ukrainian sentence contrasting the two sentences above (why one has yesterday/last/ago/when → Past Simple and the other does not → Present Perfect).
     * Set "detectedTitle" to e.g. "Past Simple · Маркер «коли»" or "Present Perfect · Без «коли»".`;
  },
  jsonSchemaFragment: `  "pastVsPerfectChoice": "past_simple" | "present_perfect",
  "pastVsPerfectRuleId": "string" | null,
  "pastVsPerfectCue": "string" | null,
  "pastSimpleSentenceTagged": "string" | null,
  "presentPerfectSentenceTagged": "string" | null,
  "pastVsPerfectContrastNoteUk": "string" | null`,
  normalizeResponse(result: GrammarChartAIRawPayload) {
    const validRuleIds = new Set(
      ALL_PAST_VS_PERFECT_RULES.map((rule) => rule.id),
    );
    const ruleId =
      result.pastVsPerfectRuleId && validRuleIds.has(result.pastVsPerfectRuleId)
        ? result.pastVsPerfectRuleId
        : result.pastVsPerfectChoice === "past_simple"
          ? "ps-yesterday"
          : "pp-no-time-result";

    const fallbackPastSimple =
      result.pastVsPerfectChoice === "past_simple"
        ? `[[${result.correctedSentence}]]`
        : "I [[did]] it {{yesterday}}.";
    const fallbackPresentPerfect =
      result.pastVsPerfectChoice === "present_perfect"
        ? `[[${result.correctedSentence}]]`
        : "I [[have]] {{already}} [[done]] it.";

    return {
      pastVsPerfectChoice: result.pastVsPerfectChoice,
      pastVsPerfectRuleId: ruleId,
      pastVsPerfectCue:
        result.pastVsPerfectCue?.trim() ||
        (result.pastVsPerfectChoice === "past_simple"
          ? "yesterday / last / ago / when"
          : "без маркера «коли»"),
      pastSimpleSentenceTagged:
        result.pastSimpleSentenceTagged?.trim() || fallbackPastSimple,
      presentPerfectSentenceTagged:
        result.presentPerfectSentenceTagged?.trim() || fallbackPresentPerfect,
      pastVsPerfectContrastNoteUk:
        result.pastVsPerfectContrastNoteUk?.trim() || result.explanationUk,
    };
  },
};
