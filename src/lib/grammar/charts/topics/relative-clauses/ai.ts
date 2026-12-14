import type {
  GrammarChartAIRawPayload,
  GrammarChartTopicAIHandler,
} from "@/lib/grammar/charts/ai-types";

export const relativeClausesAIHandler: GrammarChartTopicAIHandler = {
  mode: "relative_clauses",
  formsFieldRequirement:
    '"relativeClauseType", "relativePronoun", "relativePronounRole", "relativeCanOmitInDefining", "relativeClauseForms" (definingTagged, definingOmittedTagged, nonDefiningTagged, definingMeaningUk, nonDefiningMeaningUk, conversionChangesUk), and "relativeContrastNoteUk"',
  buildGraphRulesPrompt() {
    return `   - "detectedMode": "relative_clauses"
     * Apply the Defining vs Non-Defining Relative Clauses rules strictly:
       - "defining": NO COMMAS. Gives ESSENTIAL information to distinguish which person/thing we mean. Can use who / which / that / where / when / whose. Can replace who/which with "that". Can OMIT who/which/that ONLY when followed by Subject + Verb (pronoun = object). Cannot omit when pronoun = subject (followed directly by a verb).
       - "non_defining": BETWEEN COMMAS (or comma before clause at end of sentence). Gives EXTRA information that is NOT necessary to identify the person/thing (e.g., proper nouns like Marie Curie, Steve Jobs, Silicon Valley, John, or already uniquely identified nouns like "My brother" when there is only one, or "These bikes"). CANNOT use "that" (must use who / which / where / when / whose). CANNOT omit the relative pronoun even when it is the object!
     * STRICT GRAMMAR CHECK FOR RELATIVE CLAUSES (when inputLanguage === "en"):
       - Catch classic errors and set "isCorrect": false with the corrected sentence:
         * Using "that" after a comma in Non-Defining: e.g. "Steve Jobs, that created Apple, changed technology." / "These bikes, that cost a fortune, are made in Japan." → fix "that" to "who" / "which", relativeClauseType = "non_defining".
         * Missing commas around a Non-Defining clause modifying a proper noun (e.g. "Marie Curie who discovered radioactivity changed science." or "Silicon Valley where many tech companies are based is famous.") → add commas, relativeClauseType = "non_defining".
         * Missing the closing comma on a mid-sentence Non-Defining clause (e.g. "My brother, who lives in Ontario is older.") → add both commas.
         * Omitting a SUBJECT relative pronoun in Defining (e.g. "This is a scientist discovered radioactivity.") → restore "who/that", relativeClauseType = "defining", relativePronounRole = "subject", relativeCanOmitInDefining = false.
         * Omitting the relative pronoun in Non-Defining (e.g. "They introduced me to John, I liked immediately.") → restore "who", relativeClauseType = "non_defining".
     * ALWAYS CONVERT THE USER'S SENTENCE TO BOTH DEFINING AND NON-DEFINING inside "relativeClauseForms":
       - "definingTagged": Natural grammatical DEFINING version of the user's idea (NO commas). Wrap the relative clause in [[...]], OR when relativeCanOmitInDefining is true, wrap the relative pronoun in [[...]] and the following Subject+Verb in {{...}} (e.g., "That's the mug [[which/that]] {{she likes}} best." or "I called my brother [[who lives in Ontario]].").
       - "definingOmittedTagged": ONLY when relativeCanOmitInDefining === true (who/which/that followed by Subject + Verb), provide the natural defining version with the pronoun omitted and Subject+Verb wrapped in {{...}} (e.g., "That's the mug {{she likes}} best."). Otherwise set to null!
       - "nonDefiningTagged": Natural grammatical NON-DEFINING version of the SAME core idea WITH commas and WITHOUT "that" (convert "that" → "who" for people or "which" for things; if the original head noun is too generic/indefinite like "a scientist" or "a book" to take a non-defining clause naturally, make the head noun specific like "This scientist" / "Marie Curie" / "My book" / "These bikes" and note that adjustment in conversionChangesUk!). Wrap the relative clause inside the commas in [[...]] (keep commas outside [[...]] so they stand out cleanly, e.g. "My brother, [[who lives in Ontario]], is older." or "These bikes, [[which cost a fortune]], are made in Japan.").
       - "definingMeaningUk": 1 concise Ukrainian sentence starting with "= " explaining the meaning in Defining (essential identification).
       - "nonDefiningMeaningUk": 1 concise Ukrainian sentence starting with "= " explaining the meaning in Non-Defining (extra info, already clear who/what).
       - "conversionChangesUk": Array of 2–4 short, concrete Ukrainian bullet points explaining EVERY exact change when converting between Defining and Non-Defining (commas added/removed, "that" ↔ "who/which", omission allowed vs forbidden, head noun specificity adjustment if any).
     * "relativePronoun": the main relative pronoun ("who" | "which" | "that" | "where" | "when" | "whose").
     * "relativePronounRole": "subject" | "object" | "adverbial" | "possessive".
     * "relativeCanOmitInDefining": boolean — true ONLY when pronoun is "who" | "which" | "that" AND relativePronounRole === "object".
     * "relativeContrastNoteUk": 1 crisp Ukrainian takeaway contrasting why the input fits Defining vs Non-Defining.
     * Set "detectedTitle" to e.g. "Defining · Без ком (who)" or "Non-Defining · У комах (which)".`;
  },
  jsonSchemaFragment: `  "relativeClauseType": "defining" | "non_defining",
  "relativePronoun": "who" | "which" | "that" | "where" | "when" | "whose",
  "relativePronounRole": "subject" | "object" | "adverbial" | "possessive",
  "relativeCanOmitInDefining": boolean,
  "relativeClauseForms": {
    "definingTagged": "string",
    "definingOmittedTagged": "string" | null,
    "nonDefiningTagged": "string",
    "definingMeaningUk": "string",
    "nonDefiningMeaningUk": "string",
    "conversionChangesUk": ["string"]
  } | null,
  "relativeContrastNoteUk": "string" | null`,
  normalizeResponse(result: GrammarChartAIRawPayload) {
    const fallback = `[[${result.correctedSentence}]]`;
    const forms = result.relativeClauseForms;
    const canOmit =
      Boolean(result.relativeCanOmitInDefining) &&
      result.relativePronounRole === "object" &&
      (result.relativePronoun === "who" ||
        result.relativePronoun === "which" ||
        result.relativePronoun === "that");

    return {
      relativeClauseType: result.relativeClauseType,
      relativePronoun: result.relativePronoun,
      relativePronounRole: result.relativePronounRole,
      relativeCanOmitInDefining: canOmit,
      relativeClauseForms: {
        definingTagged: forms?.definingTagged?.trim() || fallback,
        definingOmittedTagged: canOmit
          ? (forms?.definingOmittedTagged?.trim() || null)
          : null,
        nonDefiningTagged: forms?.nonDefiningTagged?.trim() || fallback,
        definingMeaningUk:
          forms?.definingMeaningUk?.trim() ||
          "= Необхідна інформація, яка уточнює, про кого чи що саме йдеться.",
        nonDefiningMeaningUk:
          forms?.nonDefiningMeaningUk?.trim() ||
          "= Додаткова інформація в комах; речення зрозуміле і без неї.",
        conversionChangesUk:
          forms?.conversionChangesUk && forms.conversionChangesUk.length > 0
            ? forms.conversionChangesUk.filter((item) => item.trim().length > 0)
            : [
                "Додаються або прибираються коми навколо підрядного речення",
                "У Non-Defining слово «that» замінюється на «who» або «which»",
              ],
      },
      relativeContrastNoteUk:
        result.relativeContrastNoteUk?.trim() || result.explanationUk,
    };
  },
};
