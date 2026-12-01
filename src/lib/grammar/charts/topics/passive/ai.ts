import type {
  GrammarChartAIRawPayload,
  GrammarChartTopicAIHandler,
} from "@/lib/grammar/charts/ai-types";
import type {
  PassiveCategory,
  PassiveFormEntry,
} from "@/lib/grammar/charts/topics/passive/data";

const PASSIVE_CATEGORY_KEYS: readonly PassiveCategory[] = [
  "basic",
  "modal_perfect",
  "infinitive",
  "gerund",
];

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
  rawForms: GrammarChartAIRawPayload["passiveForms"],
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

export const passiveAIHandler: GrammarChartTopicAIHandler = {
  mode: "passive",
  formsFieldRequirement: '"passiveForms" with all 4 passive categories',
  thinkingStepsPrompt: `* For "passive":
       - Step 1: stepTitle = "1. Фокус на об'єкті", questionUk = "Хто виконує дію і над ким/чим вона відбувається?", decisionChip = Passive Subject Focus, cueFromSentence = promoted subject, reasonUk = why.
       - Step 2: stepTitle = "2. Модель і Verb Pattern", questionUk = "Це базовий пасив, modal+have чи пасивний інфінітив/герундій?", decisionChip = Basic / Modal+Have / Passive Infinitive / Passive Gerund, cueFromSentence = trigger verb or preposition, reasonUk = catching calques like "хочу, щоб..." → to be V3.
       - Step 3: stepTitle = "3. Збірка (be + V3)", questionUk = "Яка форма be + V3 та чи лишається прийменник?", decisionChip = exact passive structure, cueFromSentence = preposition or V3, reasonUk = concise assembly tip.`,
  buildGraphRulesPrompt() {
    return `   - "detectedMode": "passive"
     * "passiveCategory":
       - "modal_perfect" if modal + have (been) + V3 (e.g. could/must/should/might have been done)
       - "infinitive" if trigger verb/noun takes infinitive with to + passive (to be + V3 / not to be + V3 / to have been + V3, e.g. want to be told, work to be done, seems to have been sent, or broken calque like "I want that others tell me" / "I want being told" / Ukrainian "хочу, щоб мені сказали")
       - "gerund" if trigger verb/preposition takes -ing + passive (being + V3 / not being + V3, e.g. hate being spoken to, remember being taken, avoid being seen, afraid of being criticized, or calque "hate when people speak to me" / "avoid to be seen" / Ukrainian "ненавиджу, коли зі мною розмовляють")
       - "basic" for standard passive tenses (am/is/are/was/were/will be/is being/has been + V3), 2 objects, prepositions after verbs, vague subject ("People say / believe..."), or Active sentences converted to simple Passive on the passive tab.
     * STRICT GRAMMAR & VERB PATTERN CHECK FOR PASSIVE:
       - Valid Passive input (or valid Ukrainian input translated into natural Passive): set "isCorrect": true, keep "correctedSentence" as clean natural Passive English, and classify into the exact "passiveCategory".
       - Valid Active English input on "passive" tab (e.g. "The cat knocked over the vase", "He gave this task to them", "People say the earth is round"): set "isCorrect": true, put the natural Passive conversion in "correctedSentence", and explain the Active → Passive shift in "explanationUk".
       - Broken Passive / Verb-Pattern / Calque input (e.g. "I want being told", "I want that others tell me", "She avoided to be seen", dropped preposition like "I hate being spoken as if I'm a child", missing "been" in "It could have done yesterday"): set "isCorrect": false, put the corrected natural Passive sentence in "correctedSentence", and explain the fix + verb pattern in "explanationUk".
     * Set "detectedTitle" to e.g. "Passive Simple", "Passive Modals + Have", "Passive Infinitive", "Passive Gerund".
4. Generate adapted Passive Voice forms across all 4 categories!
   - Fill ALL 4 keys of "passiveForms" (${PASSIVE_CATEGORY_KEYS.join(", ")}), adapting the user's core topic/verbs across basic passive, modals + have, passive infinitive, and passive gerund.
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
     * Example for "infinitive": { "ukThoughtCue": "Я хочу, щоб мені сказали", "activeTagged": "I <<want>> that {{others}} [[tell]] me.", "bridgeStepTagged": "I <<want>> ~~that I am~~ [[told]] ~~by others~~.", "passiveTagged": "I <<want>> [[to be told]].", "bridgeLabel": "Скорочуємо that I am + by others → to be told", "badgeText": "want + to be + V3", "functionUk": "Керування дієслова want моделлю з to-інфінітивом.", "verbPatternTitle": "want + to + V0", "verbPatternExplanationUk": "Дієслово want вимагає після себе інфінітива з to, тому пасивна форма — to be told.", "step2NoteUk": "Прибираємо that I am та неозначеного агента by others.", "step3NoteUk": "Після want ставимо пасивний інфінітив to be + V3." }`;
  },
  jsonSchemaFragment: `  "passiveCategory": "basic" | "modal_perfect" | "infinitive" | "gerund",
  "passiveForms": {
    "basic": { "activeTagged": "...", "passiveTagged": "...", "bridgeLabel": "...", "badgeText": "...", "functionUk": "...", "altPassiveTagged": null, "altPassiveNoteUk": null, "verbPatternTitle": null, "verbPatternExplanationUk": null },
    "modal_perfect": { "activeTagged": "...", "passiveTagged": "...", "bridgeLabel": "...", "badgeText": "...", "functionUk": "...", "verbPatternTitle": null, "verbPatternExplanationUk": null },
    "infinitive": { "activeTagged": "...", "passiveTagged": "...", "bridgeLabel": "...", "badgeText": "...", "functionUk": "...", "ukThoughtCue": "...", "bridgeStepTagged": "...", "verbPatternTitle": "...", "verbPatternExplanationUk": "...", "step2NoteUk": "...", "step3NoteUk": "..." },
    "gerund": { "activeTagged": "...", "passiveTagged": "...", "bridgeLabel": "...", "badgeText": "...", "functionUk": "...", "ukThoughtCue": "...", "bridgeStepTagged": "...", "verbPatternTitle": "...", "verbPatternExplanationUk": "...", "step2NoteUk": "...", "step3NoteUk": "..." }
  } | null`,
  normalizeResponse(result: GrammarChartAIRawPayload, originalSentence: string) {
    return {
      passiveCategory: result.passiveCategory,
      passiveForms: normalizePassiveForms(
        result.passiveForms,
        result.correctedSentence,
        originalSentence,
      ),
    };
  },
};
