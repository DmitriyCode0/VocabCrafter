import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/types/database";
import {
  extractLessonWrapUpFromTranscript,
  generateRecommendationsWithAI,
  generateStudentBlurbsOnly,
  loadOrInitializeRoadmapProfile,
  selectCandidateLessonsForStudent,
  type CatalogCandidateRow,
} from "./ai";
import {
  bulkVocabPayloadSchema,
  getAdjacentCefrLevels,
  matchCatalogLessonByTitle,
  wrapUpModeASchema,
  wrapUpModeBSchema,
  type HydratedRecommendationOption,
  type KeyCorrectionItem,
  type RecommendationOption,
  type TargetVocabItem,
} from "./types";
import { z } from "zod";

export async function createRecommendationBatchForStudent(
  supabaseAdmin: SupabaseClient<Database>,
  params: {
    studentId: string;
    sourceLessonLogId?: string | null;
    options: RecommendationOption[];
  },
) {
  const { studentId, sourceLessonLogId = null, options } = params;

  await supabaseAdmin
    .from("lesson_recommendation_batches")
    .update({ status: "dismissed" })
    .eq("student_id", studentId)
    .in("status", ["pending_vote", "student_voted"]);

  const { data: batch, error } = await supabaseAdmin
    .from("lesson_recommendation_batches")
    .insert({
      student_id: studentId,
      source_lesson_log_id: sourceLessonLogId,
      options: options as unknown as Json,
      status: "pending_vote",
    })
    .select("*")
    .single();

  if (error || !batch) {
    throw new Error(
      `Failed to create recommendation batch: ${error?.message ?? "unknown error"}`,
    );
  }

  return batch;
}

function mergeUniqueStrings(existing: string[], incoming: string[]): string[] {
  const seen = new Set(existing.map((s) => s.trim().toLowerCase()));
  const result = [...existing];
  for (const item of incoming) {
    const trimmed = item.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(trimmed);
    }
  }
  return result;
}

export type WrapUpInput =
  | z.infer<typeof wrapUpModeASchema>
  | z.infer<typeof wrapUpModeBSchema>;

export async function resolveStudentIdForWrapUp(
  supabaseAdmin: SupabaseClient<Database>,
  input: {
    student_id?: string;
    student_email?: string;
    student_name?: string;
  },
): Promise<string> {
  if (input.student_id) return input.student_id;

  if (input.student_email) {
    const { data } = await supabaseAdmin
      .from("profiles")
      .select("id")
      .ilike("email", input.student_email.trim())
      .maybeSingle();
    if (data?.id) return data.id;
  }

  if (input.student_name) {
    const { data } = await supabaseAdmin
      .from("profiles")
      .select("id")
      .ilike("full_name", `%${input.student_name.trim()}%`)
      .eq("role", "student")
      .limit(2);
    if (data && data.length === 1) return data[0].id;
    if (data && data.length > 1) {
      throw new Error(
        `Multiple students matched "${input.student_name}". Please provide student_id or student_email.`,
      );
    }
  }

  throw new Error(
    "Could not resolve student. Provide student_id, student_email, or a unique student_name.",
  );
}

export async function ingestLessonWrapUp(
  supabaseAdmin: SupabaseClient<Database>,
  rawInput: WrapUpInput,
) {
  const studentId = await resolveStudentIdForWrapUp(supabaseAdmin, rawInput);
  const { data: catalogRows, error: catalogError } = await supabaseAdmin
    .from("lesson_catalog")
    .select("id, title, cefr_level, category, grammar_focus, season_months, legacy_keys");

  if (catalogError || !catalogRows) {
    throw new Error(`Failed to load lesson catalog: ${catalogError?.message}`);
  }

  let matchedLessonId: string | null = null;
  let customTitle: string | null = rawInput.custom_title ?? null;

  if (rawInput.lesson_id) {
    const found = catalogRows.find((r) => r.id === rawInput.lesson_id);
    if (found) matchedLessonId = found.id;
  } else if (rawInput.lesson_title) {
    const found = matchCatalogLessonByTitle(catalogRows, rawInput.lesson_title);
    if (found) {
      matchedLessonId = found.id;
    } else if (!customTitle) {
      customTitle = rawInput.lesson_title;
    }
  }

  if (!matchedLessonId && !customTitle) {
    customTitle = "Tutoring Session";
  }

  const profile = await loadOrInitializeRoadmapProfile(supabaseAdmin, studentId);

  let summaryBullets: string[] = [];
  let keyCorrections: KeyCorrectionItem[] = [];
  let weakSpots: string[] = [];
  let looseEnds: string[] = [];
  let themes: string[] = [];

  if (rawInput.mode === "transcript") {
    const extracted = await extractLessonWrapUpFromTranscript({
      transcript: rawInput.transcript,
      studentLevel: profile.current_cefr_level,
      existingWeakSpots: profile.recurring_weak_spots,
    });
    summaryBullets = extracted.summary_bullets;
    keyCorrections = extracted.key_corrections;
    weakSpots = extracted.weak_spots;
    looseEnds = extracted.loose_ends;
    themes = extracted.themes;
  } else {
    summaryBullets = rawInput.summary_bullets;
    keyCorrections = rawInput.key_corrections;
    weakSpots = rawInput.weak_spots;
    looseEnds = rawInput.loose_ends;
  }

  const completedAt = rawInput.completed_at ?? new Date().toISOString();

  // Reuse existing completed or planned log for (student_id, lesson_id) to avoid duplicates
  let existingLogId: string | null = null;
  if (matchedLessonId) {
    const { data: existingCompleted } = await supabaseAdmin
      .from("student_lesson_logs")
      .select("id")
      .eq("student_id", studentId)
      .eq("lesson_id", matchedLessonId)
      .eq("status", "completed")
      .maybeSingle();

    if (existingCompleted) {
      existingLogId = existingCompleted.id;
    } else {
      const { data: existingPlanned } = await supabaseAdmin
        .from("student_lesson_logs")
        .select("id")
        .eq("student_id", studentId)
        .eq("lesson_id", matchedLessonId)
        .eq("status", "planned")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (existingPlanned) {
        existingLogId = existingPlanned.id;
      }
    }
  }

  const logPayload = {
    student_id: studentId,
    lesson_id: matchedLessonId,
    custom_title: matchedLessonId ? null : customTitle,
    status: "completed" as const,
    completed_at: completedAt,
    summary_bullets: summaryBullets as unknown as Json,
    key_corrections: keyCorrections as unknown as Json,
    loose_ends: looseEnds,
  };

  const { data: lessonLog, error: logError } = existingLogId
    ? await supabaseAdmin
        .from("student_lesson_logs")
        .update(logPayload)
        .eq("id", existingLogId)
        .select("*")
        .single()
    : await supabaseAdmin
        .from("student_lesson_logs")
        .insert(logPayload)
        .select("*")
        .single();

  if (logError || !lessonLog) {
    throw new Error(
      `Failed to save student lesson log: ${logError?.message ?? "unknown error"}`,
    );
  }

  const mergedWeakSpots = mergeUniqueStrings(
    profile.recurring_weak_spots,
    weakSpots,
  );
  const mergedInterests = mergeUniqueStrings(profile.interests, themes);

  const { data: updatedProfile, error: profileSaveError } = await supabaseAdmin
    .from("student_roadmap_profiles")
    .upsert(
      {
        student_id: studentId,
        current_cefr_level: profile.current_cefr_level,
        interests: mergedInterests,
        recurring_weak_spots: mergedWeakSpots,
        teacher_notes: profile.teacher_notes,
      },
      { onConflict: "student_id" },
    )
    .select("*")
    .single();

  if (profileSaveError) {
    throw new Error(
      `Failed to update student roadmap profile: ${profileSaveError.message}`,
    );
  }

  let recommendationBatch = null;
  const matchedRecommendedTitles: string[] = [];
  const unmatchedRecommendedTitles: string[] = [];

  if (rawInput.create_recommendations !== false) {
    const selection = await selectCandidateLessonsForStudent(
      supabaseAdmin,
      studentId,
    );

    const pinnedLessons: CatalogCandidateRow[] = [];
    if (rawInput.mode === "json") {
      const requestedRefs = [
        ...(rawInput.recommended_lesson_ids ?? []),
        ...(rawInput.recommended_titles ?? []),
      ];
      const seenPinnedIds = new Set<string>();
      for (const ref of requestedRefs) {
        const matched = matchCatalogLessonByTitle(catalogRows, ref);
        if (
          matched &&
          matched.category !== "unavailable" &&
          !selection.completedOrSkippedIds.has(matched.id) &&
          !seenPinnedIds.has(matched.id)
        ) {
          seenPinnedIds.add(matched.id);
          pinnedLessons.push({
            id: matched.id,
            title: matched.title,
            cefr_level: matched.cefr_level,
            category: matched.category,
            grammar_focus: matched.grammar_focus,
            season_months: matched.season_months,
          });
          matchedRecommendedTitles.push(matched.title);
        } else {
          unmatchedRecommendedTitles.push(ref);
        }
      }
    }

    const options =
      pinnedLessons.length >= 3
        ? await generateStudentBlurbsOnly({
            lessons: pinnedLessons.slice(0, 3),
            studentLevel: selection.profile.current_cefr_level,
            interests: mergedInterests,
            weakSpots: mergedWeakSpots,
          })
        : await generateRecommendationsWithAI({
            profile: {
              ...selection.profile,
              interests: mergedInterests,
              recurring_weak_spots: mergedWeakSpots,
            },
            candidates: selection.candidates,
            recentSummaryBullets: summaryBullets,
            recentCorrections: keyCorrections,
            recentThemes: themes,
            pinnedLessons,
            b2GrammarFallbackUsed: selection.b2GrammarFallbackUsed,
          });

    recommendationBatch = await createRecommendationBatchForStudent(
      supabaseAdmin,
      {
        studentId,
        sourceLessonLogId: lessonLog.id,
        options,
      },
    );
  }

  return {
    lesson_log: lessonLog,
    profile: updatedProfile,
    recommendation_batch: recommendationBatch,
    matched_recommended_titles: matchedRecommendedTitles,
    unmatched_recommended_titles: unmatchedRecommendedTitles,
  };
}

export async function bulkUpsertCatalogVocab(
  supabaseAdmin: SupabaseClient<Database>,
  rawPayload: z.infer<typeof bulkVocabPayloadSchema>,
) {
  const { data: catalogRows, error: fetchError } = await supabaseAdmin
    .from("lesson_catalog")
    .select("id, title, legacy_keys");

  if (fetchError || !catalogRows) {
    throw new Error(`Failed to fetch lesson catalog: ${fetchError?.message}`);
  }

  const normalizedEntries: Array<{
    query: string;
    target_vocab: TargetVocabItem[];
  }> =
    "entries" in rawPayload
      ? Object.entries(rawPayload.entries).map(([title, target_vocab]) => ({
          query: title,
          target_vocab,
        }))
      : rawPayload.items.map((item) => ({
          query: item.id ?? item.title ?? "",
          target_vocab: item.target_vocab,
        }));

  const matched: Array<{
    query: string;
    lesson_id: string;
    matched_title: string;
    word_count: number;
  }> = [];
  const unmatched: string[] = [];

  for (const entry of normalizedEntries) {
    const found = matchCatalogLessonByTitle(catalogRows, entry.query);
    if (!found) {
      unmatched.push(entry.query);
      continue;
    }
    matched.push({
      query: entry.query,
      lesson_id: found.id,
      matched_title: found.title,
      word_count: entry.target_vocab.length,
    });

    if (!rawPayload.dry_run) {
      const { error: updateError } = await supabaseAdmin
        .from("lesson_catalog")
        .update({ target_vocab: entry.target_vocab as unknown as Json })
        .eq("id", found.id);

      if (updateError) {
        throw new Error(
          `Failed to update target_vocab for "${found.title}": ${updateError.message}`,
        );
      }
    }
  }

  return {
    dry_run: rawPayload.dry_run,
    matched,
    unmatched,
    updated_count: rawPayload.dry_run ? 0 : matched.length,
  };
}

export async function getStudentRoadmapSummary(
  supabaseAdmin: SupabaseClient<Database>,
  studentId: string,
  options: { includeTutorPrivate: boolean },
) {
  const profile = await loadOrInitializeRoadmapProfile(supabaseAdmin, studentId);
  const adjacentLevels = getAdjacentCefrLevels(profile.current_cefr_level);

  const [
    { data: catalogRows, error: catalogError },
    { data: logRows, error: logsError },
    { data: batchRows, error: batchError },
    { data: practiceRows, error: practiceError },
  ] = await Promise.all([
    supabaseAdmin
      .from("lesson_catalog")
      .select(
        "id, title, cefr_level, category, grammar_focus, season_months, target_vocab",
      )
      .neq("category", "unavailable"),
    supabaseAdmin
      .from("student_lesson_logs")
      .select("*")
      .eq("student_id", studentId)
      .order("completed_at", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false }),
    supabaseAdmin
      .from("lesson_recommendation_batches")
      .select("*")
      .eq("student_id", studentId)
      .in("status", ["pending_vote", "student_voted", "confirmed"])
      .order("created_at", { ascending: false })
      .limit(5),
    supabaseAdmin
      .from("student_vocab_practice_progress")
      .select("*")
      .eq("student_id", studentId),
  ]);

  if (catalogError) throw new Error(catalogError.message);
  if (logsError) throw new Error(logsError.message);
  if (batchError) throw new Error(batchError.message);
  if (practiceError) throw new Error(practiceError.message);

  const catalogById = new Map((catalogRows ?? []).map((row) => [row.id, row]));
  const completedIds = new Set(
    (logRows ?? [])
      .filter((l) => l.status === "completed" && l.lesson_id)
      .map((l) => l.lesson_id as string),
  );

  // Build CEFR coverage breakdown for current + adjacent bridge tiers
  const coverage = adjacentLevels.map((level) => {
    const levelLessons = (catalogRows ?? []).filter(
      (c) => c.cefr_level === level,
    );
    const countByCategory = (cat: "grammar" | "vocab_anytime" | "vocab_seasonal") => {
      const items = levelLessons.filter((c) => c.category === cat);
      const completed = items.filter((c) => completedIds.has(c.id)).length;
      return { completed, total: items.length };
    };
    const grammar = countByCategory("grammar");
    const vocab_anytime = countByCategory("vocab_anytime");
    const vocab_seasonal = countByCategory("vocab_seasonal");
    const total = grammar.total + vocab_anytime.total + vocab_seasonal.total;
    const completed =
      grammar.completed + vocab_anytime.completed + vocab_seasonal.completed;

    return {
      cefr_level: level,
      is_current: level === profile.current_cefr_level,
      completed,
      total,
      grammar,
      vocab_anytime,
      vocab_seasonal,
    };
  });

  // Active vote batch (pending_vote or student_voted)
  const rawActiveBatch =
    (batchRows ?? []).find(
      (b) => b.status === "pending_vote" || b.status === "student_voted",
    ) ?? null;

  const hydrateBatch = (
    batch: Database["public"]["Tables"]["lesson_recommendation_batches"]["Row"] | null,
  ) => {
    if (!batch) return null;
    const rawOptions = Array.isArray(batch.options)
      ? (batch.options as unknown as RecommendationOption[])
      : [];
    const hydratedOptions: HydratedRecommendationOption[] = rawOptions.map(
      (opt) => {
        const lesson = catalogById.get(opt.lesson_id);
        const targetVocab = Array.isArray(lesson?.target_vocab)
          ? (lesson.target_vocab as unknown as TargetVocabItem[])
          : [];
        return {
          ...opt,
          teacher_reason: options.includeTutorPrivate ? opt.teacher_reason : "",
          target_vocab: targetVocab,
        };
      },
    );
    return {
      ...batch,
      options: hydratedOptions,
    };
  };

  const hydrateLog = (
    log: Database["public"]["Tables"]["student_lesson_logs"]["Row"],
  ) => {
    const lesson = log.lesson_id ? catalogById.get(log.lesson_id) : null;
    const targetVocab = Array.isArray(lesson?.target_vocab)
      ? (lesson.target_vocab as unknown as TargetVocabItem[])
      : [];
    return {
      ...log,
      summary_bullets: Array.isArray(log.summary_bullets)
        ? (log.summary_bullets as unknown as string[])
        : [],
      key_corrections: Array.isArray(log.key_corrections)
        ? (log.key_corrections as unknown as KeyCorrectionItem[])
        : [],
      loose_ends: options.includeTutorPrivate ? log.loose_ends : [],
      lesson: lesson
        ? {
            id: lesson.id,
            title: lesson.title,
            cefr_level: lesson.cefr_level,
            category: lesson.category,
            grammar_focus: lesson.grammar_focus,
            target_vocab: targetVocab,
          }
        : null,
    };
  };

  const plannedLessons = (logRows ?? [])
    .filter((l) => l.status === "planned")
    .map(hydrateLog);
  const completedLessons = (logRows ?? [])
    .filter((l) => l.status === "completed")
    .map(hydrateLog);

  return {
    profile: options.includeTutorPrivate
      ? profile
      : {
          student_id: profile.student_id,
          current_cefr_level: profile.current_cefr_level,
          interests: profile.interests,
          recurring_weak_spots: [],
          teacher_notes: "",
        },
    coverage,
    active_batch: hydrateBatch(rawActiveBatch),
    planned_lessons: plannedLessons,
    completed_lessons: completedLessons,
    vocab_practice_progress: practiceRows ?? [],
  };
}
