import { Type, type Schema } from "@google/genai";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { GEMINI_MODEL, getGenAI } from "@/lib/gemini/client";
import type { Database } from "@/types/database";
import {
  getAdjacentCefrLevels,
  getCurrentAndUpcomingMonths,
  isSeasonallyEligible,
  normalizeCefrLevel,
  type KeyCorrectionItem,
  type RecommendationOption,
  type RoadmapCefrLevel,
} from "./types";

export interface CatalogCandidateRow {
  id: string;
  title: string;
  cefr_level: string;
  category: "grammar" | "vocab_anytime" | "vocab_seasonal" | "unavailable";
  grammar_focus: string | null;
  season_months: number[] | null;
}

export interface RoadmapProfileSnapshot {
  student_id: string;
  current_cefr_level: RoadmapCefrLevel;
  interests: string[];
  recurring_weak_spots: string[];
  teacher_notes: string;
}

export async function loadOrInitializeRoadmapProfile(
  supabaseAdmin: SupabaseClient<Database>,
  studentId: string,
): Promise<RoadmapProfileSnapshot> {
  const [{ data: roadmapProfile }, { data: baseProfile }] = await Promise.all([
    supabaseAdmin
      .from("student_roadmap_profiles")
      .select(
        "student_id, current_cefr_level, interests, recurring_weak_spots, teacher_notes",
      )
      .eq("student_id", studentId)
      .maybeSingle(),
    supabaseAdmin
      .from("profiles")
      .select("cefr_level")
      .eq("id", studentId)
      .maybeSingle(),
  ]);

  if (roadmapProfile) {
    return {
      student_id: roadmapProfile.student_id,
      current_cefr_level: normalizeCefrLevel(roadmapProfile.current_cefr_level),
      interests: roadmapProfile.interests ?? [],
      recurring_weak_spots: roadmapProfile.recurring_weak_spots ?? [],
      teacher_notes: roadmapProfile.teacher_notes ?? "",
    };
  }

  return {
    student_id: studentId,
    current_cefr_level: normalizeCefrLevel(baseProfile?.cefr_level),
    interests: [],
    recurring_weak_spots: [],
    teacher_notes: "",
  };
}

export async function selectCandidateLessonsForStudent(
  supabaseAdmin: SupabaseClient<Database>,
  studentId: string,
  referenceDate: Date = new Date(),
) {
  const profile = await loadOrInitializeRoadmapProfile(supabaseAdmin, studentId);
  const adjacentLevels = getAdjacentCefrLevels(profile.current_cefr_level);
  const eligibleMonths = getCurrentAndUpcomingMonths(referenceDate);

  const [{ data: logRows }, { data: catalogRows, error: catalogError }] =
    await Promise.all([
      supabaseAdmin
        .from("student_lesson_logs")
        .select("lesson_id, status")
        .eq("student_id", studentId)
        .in("status", ["completed", "skipped"])
        .not("lesson_id", "is", null),
      supabaseAdmin
        .from("lesson_catalog")
        .select("id, title, cefr_level, category, grammar_focus, season_months")
        .in("cefr_level", adjacentLevels)
        .neq("category", "unavailable")
        .order("cefr_level", { ascending: true })
        .order("title", { ascending: true }),
    ]);

  if (catalogError) {
    throw new Error(`Failed to load lesson catalog: ${catalogError.message}`);
  }

  const excludedLessonIds = new Set(
    (logRows ?? [])
      .map((row) => row.lesson_id)
      .filter((id): id is string => Boolean(id)),
  );

  let candidates = (catalogRows ?? []).filter((lesson) => {
    if (excludedLessonIds.has(lesson.id)) return false;
    if (lesson.category === "vocab_seasonal") {
      return isSeasonallyEligible(lesson.season_months, eligibleMonths);
    }
    return true;
  }) as CatalogCandidateRow[];

  let b2GrammarFallbackUsed = false;
  if (
    (profile.current_cefr_level === "B2-C1" ||
      profile.current_cefr_level === "C1") &&
    !candidates.some((item) => item.category === "grammar")
  ) {
    const { data: b2GrammarRows } = await supabaseAdmin
      .from("lesson_catalog")
      .select("id, title, cefr_level, category, grammar_focus, season_months")
      .eq("cefr_level", "B2")
      .eq("category", "grammar")
      .order("title", { ascending: true });

    const b2GrammarCandidates = (b2GrammarRows ?? []).filter(
      (lesson) => !excludedLessonIds.has(lesson.id),
    ) as CatalogCandidateRow[];

    if (b2GrammarCandidates.length > 0) {
      b2GrammarFallbackUsed = true;
      const existingIds = new Set(candidates.map((c) => c.id));
      for (const row of b2GrammarCandidates) {
        if (!existingIds.has(row.id)) {
          candidates = [...candidates, row];
        }
      }
    }
  }

  return {
    profile,
    candidates,
    eligibleMonths,
    completedOrSkippedIds: excludedLessonIds,
    b2GrammarFallbackUsed,
  };
}

const aiRecommendationsOutputSchema = z.object({
  recommendations: z
    .array(
      z.object({
        lesson_id: z.string().min(1),
        teacher_reason: z.string().trim().min(1),
        student_blurb: z.string().trim().min(1),
      }),
    )
    .min(1)
    .max(5),
});

const RECOMMENDATIONS_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    recommendations: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          lesson_id: { type: Type.STRING },
          teacher_reason: { type: Type.STRING },
          student_blurb: { type: Type.STRING },
        },
        required: ["lesson_id", "teacher_reason", "student_blurb"],
      },
    },
  },
  required: ["recommendations"],
};

const aiBlurbsOutputSchema = z.object({
  blurbs: z
    .array(
      z.object({
        lesson_id: z.string().min(1),
        teacher_reason: z.string().trim().min(1),
        student_blurb: z.string().trim().min(1),
      }),
    )
    .min(1),
});

const BLURBS_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    blurbs: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          lesson_id: { type: Type.STRING },
          teacher_reason: { type: Type.STRING },
          student_blurb: { type: Type.STRING },
        },
        required: ["lesson_id", "teacher_reason", "student_blurb"],
      },
    },
  },
  required: ["blurbs"],
};

const aiTranscriptExtractSchema = z.object({
  summary_bullets: z.array(z.string().trim().min(1)).default([]),
  key_corrections: z
    .array(
      z.object({
        said: z.string().trim().min(1),
        better: z.string().trim().min(1),
        pattern: z.string().trim().optional(),
      }),
    )
    .default([]),
  weak_spots: z.array(z.string().trim().min(1)).default([]),
  loose_ends: z.array(z.string().trim().min(1)).default([]),
  themes: z.array(z.string().trim().min(1)).default([]),
});

const TRANSCRIPT_EXTRACT_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    summary_bullets: { type: Type.ARRAY, items: { type: Type.STRING } },
    key_corrections: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          said: { type: Type.STRING },
          better: { type: Type.STRING },
          pattern: { type: Type.STRING },
        },
        required: ["said", "better"],
      },
    },
    weak_spots: { type: Type.ARRAY, items: { type: Type.STRING } },
    loose_ends: { type: Type.ARRAY, items: { type: Type.STRING } },
    themes: { type: Type.ARRAY, items: { type: Type.STRING } },
  },
  required: [
    "summary_bullets",
    "key_corrections",
    "weak_spots",
    "loose_ends",
    "themes",
  ],
};

function extractJsonText(rawText: string | undefined): unknown {
  if (!rawText) {
    throw new Error("Gemini returned an empty response");
  }
  const cleaned = rawText
    .replace(/```(?:json)?\s*\n?/g, "")
    .replace(/\n?```\s*$/g, "")
    .trim();
  return JSON.parse(cleaned);
}

export async function generateRecommendationsWithAI(params: {
  profile: RoadmapProfileSnapshot;
  candidates: CatalogCandidateRow[];
  recentSummaryBullets?: string[];
  recentCorrections?: KeyCorrectionItem[];
  recentThemes?: string[];
  pinnedLessons?: CatalogCandidateRow[];
  b2GrammarFallbackUsed?: boolean;
}): Promise<RecommendationOption[]> {
  const {
    profile,
    candidates,
    recentSummaryBullets = [],
    recentCorrections = [],
    recentThemes = [],
    pinnedLessons = [],
    b2GrammarFallbackUsed = false,
  } = params;

  const pinnedIds = new Set(pinnedLessons.map((l) => l.id));
  const pool = [
    ...pinnedLessons,
    ...candidates.filter((c) => !pinnedIds.has(c.id)),
  ];

  if (pool.length === 0) {
    throw new Error(
      "No uncompleted eligible lessons available for this student level",
    );
  }

  const candidateMap = new Map(pool.map((c) => [c.id, c]));
  const hasSeasonal = pool.some((c) => c.category === "vocab_seasonal");
  const hasGrammar = pool.some((c) => c.category === "grammar");

  const compactCandidates = pool.map((c) => ({
    id: c.id,
    title: c.title,
    cefr_level: c.cefr_level,
    category: c.category,
    ...(c.grammar_focus ? { grammar_focus: c.grammar_focus } : {}),
  }));

  const prompt = [
    `Select EXACTLY 3 distinct lessons for an ESL student from the provided candidate catalog.`,
    `CRITICAL: Use ONLY exact lesson_id values from the candidate list. NEVER invent lesson IDs or titles.`,
    `Target mix:`,
    hasGrammar
      ? `- 1 lesson with category="grammar"${b2GrammarFallbackUsed ? " (B2 accuracy-focused grammar fallback is included)" : ""}`
      : `- (No grammar lessons remain at this level; substitute an idioms, stylistic, or functional writing vocab_anytime lesson)`,
    `- 1 lesson with category="vocab_anytime"`,
    hasSeasonal
      ? `- 1 lesson with category="vocab_seasonal"`
      : `- 1 additional lesson with category="vocab_anytime" (no seasonal lessons match right now)`,
    pinnedLessons.length > 0
      ? `MUST INCLUDE these pre-selected lesson_ids: ${pinnedLessons.map((p) => p.id).join(", ")}`
      : "",
    `Student Profile:`,
    `- Current CEFR Level: ${profile.current_cefr_level}`,
    `- Interests: ${profile.interests.length > 0 ? profile.interests.join(", ") : "general conversation"}`,
    `- Recurring Weak Spots: ${profile.recurring_weak_spots.length > 0 ? profile.recurring_weak_spots.join(", ") : "none recorded yet"}`,
    recentThemes.length > 0
      ? `- Recent Lesson Themes: ${recentThemes.join(", ")}`
      : "",
    recentSummaryBullets.length > 0
      ? `- Recent Lesson Summary: ${recentSummaryBullets.slice(0, 4).join(" | ")}`
      : "",
    recentCorrections.length > 0
      ? `- Recent Corrections: ${recentCorrections
          .slice(0, 4)
          .map((c) => `"${c.said}" -> "${c.better}"`)
          .join("; ")}`
      : "",
    `For each of the 3 chosen lesson_ids, write:`,
    `- teacher_reason: 1 concise sentence for the tutor explaining why this fits the student's weak spots or interests.`,
    `- student_blurb: 1-2 engaging newspaper-style teaser sentences for the student (no mention of errors or grammar jargon).`,
    `Candidate Catalog JSON:`,
    JSON.stringify(compactCandidates),
  ]
    .filter(Boolean)
    .join("\n");

  const response = await getGenAI().models.generateContent({
    model: GEMINI_MODEL,
    contents: prompt,
    config: {
      temperature: 0.4,
      responseMimeType: "application/json",
      responseSchema: RECOMMENDATIONS_RESPONSE_SCHEMA,
    },
  });

  const parsed = aiRecommendationsOutputSchema.parse(
    extractJsonText(response.text),
  );

  const selected: RecommendationOption[] = [];
  const usedIds = new Set<string>();

  for (const item of parsed.recommendations) {
    const matched = candidateMap.get(item.lesson_id);
    if (!matched || usedIds.has(matched.id)) continue;
    usedIds.add(matched.id);
    selected.push({
      lesson_id: matched.id,
      title: matched.title,
      cefr_level: matched.cefr_level,
      category: matched.category,
      teacher_reason: item.teacher_reason,
      student_blurb: item.student_blurb,
    });
    if (selected.length === 3) break;
  }

  // Ensure any pinned lessons are included
  for (const pinned of pinnedLessons) {
    if (usedIds.has(pinned.id)) continue;
    usedIds.add(pinned.id);
    const fallbackOption: RecommendationOption = {
      lesson_id: pinned.id,
      title: pinned.title,
      cefr_level: pinned.cefr_level,
      category: pinned.category,
      teacher_reason: "Selected by tutor from lesson wrap-up.",
      student_blurb: `Extra! Extra! Ready to dive into "${pinned.title}" in your next session?`,
    };
    if (selected.length < 3) {
      selected.push(fallbackOption);
    } else {
      selected[selected.length - 1] = fallbackOption;
    }
  }

  // Deterministic backfill if AI returned fewer than 3 valid IDs
  const preferredCategories: Array<CatalogCandidateRow["category"]> = [
    "grammar",
    "vocab_anytime",
    "vocab_seasonal",
  ];
  for (const cat of preferredCategories) {
    if (selected.length >= 3) break;
    if (selected.some((s) => s.category === cat)) continue;
    const fallback = pool.find((c) => !usedIds.has(c.id) && c.category === cat);
    if (fallback) {
      usedIds.add(fallback.id);
      selected.push({
        lesson_id: fallback.id,
        title: fallback.title,
        cefr_level: fallback.cefr_level,
        category: fallback.category,
        teacher_reason: `Matches ${profile.current_cefr_level} roadmap balance.`,
        student_blurb: `Fresh off the press: explore "${fallback.title}" in your upcoming lesson!`,
      });
    }
  }

  while (selected.length < 3 && selected.length < pool.length) {
    const fallback = pool.find((c) => !usedIds.has(c.id));
    if (!fallback) break;
    usedIds.add(fallback.id);
    selected.push({
      lesson_id: fallback.id,
      title: fallback.title,
      cefr_level: fallback.cefr_level,
      category: fallback.category,
      teacher_reason: `Fits ${profile.current_cefr_level} level progression.`,
      student_blurb: `Hot topic ahead: "${fallback.title}" is waiting for your vote!`,
    });
  }

  return selected;
}

export async function generateStudentBlurbsOnly(params: {
  lessons: CatalogCandidateRow[];
  studentLevel: RoadmapCefrLevel;
  interests: string[];
  weakSpots: string[];
}): Promise<RecommendationOption[]> {
  const { lessons, studentLevel, interests, weakSpots } = params;
  if (lessons.length === 0) return [];

  const prompt = [
    `Write a 1-line teacher_reason and an engaging 1-2 sentence newspaper-style student_blurb for each of these ${lessons.length} pre-selected ESL lessons.`,
    `Student level: ${studentLevel}. Interests: ${interests.join(", ") || "general"}. Weak spots: ${weakSpots.join(", ") || "none"}.`,
    `Lessons JSON:`,
    JSON.stringify(
      lessons.map((l) => ({
        lesson_id: l.id,
        title: l.title,
        cefr_level: l.cefr_level,
        category: l.category,
        ...(l.grammar_focus ? { grammar_focus: l.grammar_focus } : {}),
      })),
    ),
  ].join("\n");

  const response = await getGenAI().models.generateContent({
    model: GEMINI_MODEL,
    contents: prompt,
    config: {
      temperature: 0.5,
      responseMimeType: "application/json",
      responseSchema: BLURBS_RESPONSE_SCHEMA,
    },
  });

  const parsed = aiBlurbsOutputSchema.parse(extractJsonText(response.text));
  const blurbMap = new Map(parsed.blurbs.map((b) => [b.lesson_id, b]));

  return lessons.map((lesson) => {
    const item = blurbMap.get(lesson.id);
    return {
      lesson_id: lesson.id,
      title: lesson.title,
      cefr_level: lesson.cefr_level,
      category: lesson.category,
      teacher_reason:
        item?.teacher_reason ?? "Selected from post-lesson wrap-up.",
      student_blurb:
        item?.student_blurb ??
        `Extra! Extra! Vote to explore "${lesson.title}" next.`,
    };
  });
}

export async function extractLessonWrapUpFromTranscript(params: {
  transcript: string;
  studentLevel: RoadmapCefrLevel;
  existingWeakSpots: string[];
}) {
  const prompt = [
    `Analyze this 1-on-1 ESL lesson transcript for a ${params.studentLevel} student.`,
    `Existing recurring weak spots: ${params.existingWeakSpots.join(", ") || "none"}.`,
    `Extract:`,
    `- summary_bullets: 3-5 concise bullets summarizing what was covered.`,
    `- key_corrections: up to 6 concrete student mistakes with { said, better, pattern }.`,
    `- weak_spots: 1-4 concise grammar/usage patterns the student struggled with.`,
    `- loose_ends: 0-3 follow-up items/unfinished tasks for the tutor.`,
    `- themes: 1-3 conversation themes/topics the student showed interest in.`,
    `Transcript:`,
    params.transcript.slice(0, 24000),
  ].join("\n");

  const response = await getGenAI().models.generateContent({
    model: GEMINI_MODEL,
    contents: prompt,
    config: {
      temperature: 0.2,
      responseMimeType: "application/json",
      responseSchema: TRANSCRIPT_EXTRACT_SCHEMA,
    },
  });

  return aiTranscriptExtractSchema.parse(extractJsonText(response.text));
}
