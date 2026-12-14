import { NextResponse } from "next/server";
import { z } from "zod";
import { checkAIQuota, incrementAICalls } from "@/lib/ai/quota";
import { recordAIUsageEvent } from "@/lib/ai/usage";
import { GEMINI_MODEL, generateFromGeminiWithUsage } from "@/lib/gemini/client";
import { getGrammarChartAIHandler } from "@/lib/grammar/charts/ai-registry";
import { grammarChartAIResponseSchema } from "@/lib/grammar/charts/ai-types";
import {
  getAllowedTenseDetectorModes,
  isThinkingPanelEnabledForMode,
} from "@/lib/grammar/tense-detector-rollout";
import { isProfileApproved } from "@/lib/rbac/require-role";
import { createClient } from "@/lib/supabase/server";
import type { Role } from "@/types/roles";

const requestSchema = z.object({
  sentence: z.string().trim().min(2).max(400),
  preferredMode: z
    .enum([
      "aspects",
      "be_vs_do",
      "past_vs_perfect",
      "conditionals",
      "reported",
      "relative_clauses",
      "passive",
      "prepositions",
      "articles",
    ])
    .optional(),
});

function detectInputLanguage(sentence: string): "uk" | "en" {
  return /[а-яіїєґА-ЯІЇЄҐ]/.test(sentence) ? "uk" : "en";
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

    const body = await request.json().catch(() => null);
    const parsed = requestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Будь ласка, введіть коректне речення (від 2 до 400 символів)." },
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
    const topicAIHandler = getGrammarChartAIHandler(scopedMode);

    const thinkingInstructions =
      includeThinkingSteps && topicAIHandler.thinkingStepsPrompt
        ? `Populate "thinkingSteps" with 3 crisp decision steps following the exact schema of LOCKED TOPIC SCOPE ("${scopedMode}"):
     ${topicAIHandler.thinkingStepsPrompt}
   - Populate "ukTrapNote" whenever Ukrainian phrasing often tricks learners; otherwise null.`
        : `For LOCKED TOPIC SCOPE "${scopedMode}", set "thinkingSteps": [] and "ukTrapNote": null.`;

    const prompt = `Analyze the following sentence submitted by an English tutor or Ukrainian learner on the "Grammar Charts" interactive board:

INPUT SENTENCE: "${sentence}"
INPUT LANGUAGE: "${detectedInputLang}" ("uk" = Ukrainian sentence asking how to think and express it in English; "en" = English sentence to check)
LOCKED TOPIC SCOPE: "${scopedMode}"
CURRENT ALLOWED MODES FOR THIS USER: ${allowedModes.join(", ")}

CRITICAL TOPIC SCOPE RULE:
- You MUST operate STRICTLY inside LOCKED TOPIC SCOPE ("${scopedMode}")!
- ALWAYS return "detectedMode": "${scopedMode}" and ALWAYS populate its matching fields (${topicAIHandler.formsFieldRequirement}). NEVER switch "detectedMode" to another tab!
- If the input sentence does NOT naturally require "${scopedMode}" (for instance, a different grammar topic while locked on "${scopedMode}"), set "fitsCurrentTopic": false and write a brief 1-sentence "topicScopeNoteUk" explaining how it maps onto "${scopedMode}" (do NOT instruct the user to visit topics outside [${allowedModes.join(", ")}]). Otherwise set "fitsCurrentTopic": true and "topicScopeNoteUk": null.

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
   - ${thinkingInstructions}
3. Topic Graph Rules & Coordinates (STRICTLY scoped to "${scopedMode}"):
${topicAIHandler.buildGraphRulesPrompt()}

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
${topicAIHandler.jsonSchemaFragment}
}`;

    const { data: result, usageSnapshot } = await generateFromGeminiWithUsage(
      {
        prompt,
        systemInstruction:
          "You are an expert English grammar teacher creating visual explanations in Ukrainian for VocabCrafter. Always return valid JSON only.",
        temperature: 0.25,
      },
      grammarChartAIResponseSchema,
    );

    await recordAIUsageEvent({
      userId: user.id,
      feature: "tense_detector",
      requestType: "text",
      model: GEMINI_MODEL,
      snapshot: usageSnapshot,
    });

    await incrementAICalls(user.id);

    const topicPayload = topicAIHandler.normalizeResponse(result, sentence);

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
      detectedMode: scopedMode,
      detectedTitle: result.detectedTitle,
      explanationUk: result.explanationUk,
      ...topicPayload,
    });
  } catch (error) {
    console.error("Tense detector AI error:", error);
    return NextResponse.json(
      {
        error:
          "Не вдалося перевірити речення за допомогою AI. Спробуйте ще раз.",
      },
      { status: 500 },
    );
  }
}
