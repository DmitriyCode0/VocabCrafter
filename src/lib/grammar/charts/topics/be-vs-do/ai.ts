import type {
  GrammarChartAIRawPayload,
  GrammarChartTopicAIHandler,
} from "@/lib/grammar/charts/ai-types";

export const beVsDoAIHandler: GrammarChartTopicAIHandler = {
  mode: "be_vs_do",
  formsFieldRequirement:
    '"beVsDoBranch", "beVsDoPolarity", "beVsDoSubjectCue", "beVsDoForms" (positiveTagged, negativeTagged, questionTagged), and "beVsDoContrastNoteUk"',
  buildGraphRulesPrompt() {
    return `   - "detectedMode": "be_vs_do"
     * Apply the Ukrainian Present Simple flowchart strictly: ask "В реченні є дієслово?" (Is there an action/main verb in the Present Simple meaning?)
       - "to_do": YES — there IS a verb (work, go, live, like, want, play, know, speak, etc.). Use V0/V-s in +, don't/doesn't + V0 in -, Do/Does + S + V0? in ?.
       - "to_be": NO — there is NO action verb (adjective/state like glad, tired, busy, hungry, ready; noun/profession like singer, friends, teacher; age; location like at home, in Kyiv). Determine the English pronoun for the subject (e.g. мій друг → he → is, Катя і Марина → they → are, дім → it → is) and place "to be" (am / is / are) via S + V (+), + not (-), or inversion (?).
     * "beVsDoPolarity": "positive" | "negative" | "question" matching the sentence polarity.
     * STRICT GRAMMAR CHECK FOR TO BE VS TO DO:
       - Catch classic learner traps in English input and set "isCorrect": false with the corrected Present Simple sentence:
         * *"Are you work here?"* / *"Is she likes music?"* / *"He is go to school"* (mixing to be with an action verb) → fix to *"Do you work here?"* / *"Does she like music?"* / *"He goes to school"*, branch = "to_do".
         * *"Do you are ready?"* / *"I don't am tired"* / *"He doesn't singer"* / *"I glad"* (missing to be or using do/don't with non-verb predicate) → fix to *"Are you ready?"* / *"I am not tired"* / *"He isn't a singer"* / *"I am glad"*, branch = "to_be".
         * *"Does she works?"* / *"He don't work"* → fix agreement/V0, branch = "to_do".
     * "beVsDoSubjectCue": crisp 1-line cue showing subject→pronoun→form (e.g. "Мій друг → he → is" or "Він → he → does / V-s" or "I → am").
     * "beVsDoForms": ALWAYS populate all 3 polarity forms for the SAME core sentence:
       - "positiveTagged": declarative (+) sentence
       - "negativeTagged": negative (-) sentence
       - "questionTagged": interrogative (?) sentence
       - Tagging rule inside all 3 strings: wrap the "to be" form or "do/does" auxiliary (or main verb in positive "to_do") in [[...]], and when "to_do" has both auxiliary and main verb (negative/question), wrap the main V0 verb in {{...}}.
         Examples for "to_be": { "positiveTagged": "My friend [[is]] a singer.", "negativeTagged": "My friend [[isn't]] a singer.", "questionTagged": "[[Is]] my friend a singer?" }
         Examples for "to_do": { "positiveTagged": "He [[goes]] to school.", "negativeTagged": "He [[doesn't]] {{go}} to school.", "questionTagged": "[[Does]] he {{go}} to school?" }
     * "beVsDoContrastNoteUk": 1 crisp Ukrainian sentence explaining WHY we chose to be or to do here (whether an action verb exists, how the subject maps to a pronoun, and why not to mix am/is/are with do/does).
     * Set "detectedTitle" to e.g. "TO BE · Немає дієслова (is)" or "TO DO · Є дієслово (does)".`;
  },
  jsonSchemaFragment: `  "beVsDoBranch": "to_do" | "to_be",
  "beVsDoPolarity": "positive" | "negative" | "question",
  "beVsDoSubjectCue": "string" | null,
  "beVsDoForms": {
    "positiveTagged": "string",
    "negativeTagged": "string",
    "questionTagged": "string"
  } | null,
  "beVsDoContrastNoteUk": "string" | null`,
  normalizeResponse(result: GrammarChartAIRawPayload) {
    const fallback = `[[${result.correctedSentence}]]`;
    return {
      beVsDoBranch: result.beVsDoBranch,
      beVsDoPolarity: result.beVsDoPolarity,
      beVsDoSubjectCue: result.beVsDoSubjectCue?.trim() || null,
      beVsDoForms: {
        positiveTagged:
          result.beVsDoForms?.positiveTagged?.trim() || fallback,
        negativeTagged:
          result.beVsDoForms?.negativeTagged?.trim() || fallback,
        questionTagged:
          result.beVsDoForms?.questionTagged?.trim() || fallback,
      },
      beVsDoContrastNoteUk:
        result.beVsDoContrastNoteUk?.trim() || result.explanationUk,
    };
  },
};
