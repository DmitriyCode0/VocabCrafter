import { createAdminClient } from "@/lib/supabase/admin";
import { projectLessonToTimeZone } from "@/lib/lesson-timezone";
import {
  MEET_TRANSCRIPTS_FEATURE_LAUNCH_DATE,
  getLessonDisplayTitle,
  type LessonTranscriptSummary,
} from "@/lib/lessons";

export const TRANSCRIPTS_PAGE_SIZE = 20;
const TRANSCRIPTS_PAGE_SIZE_MAX = 50;

export interface UnapprovedTranscriptLessonItem {
  id: string;
  title: string;
  lessonDate: string;
  startTime: string | null;
  endTime: string | null;
  studentId: string | null;
  studentName: string;
  transcriptSummary: LessonTranscriptSummary | null;
}

export interface UnapprovedTranscriptsPageResult {
  items: UnapprovedTranscriptLessonItem[];
  hasMore: boolean;
  totalCount: number;
}

interface TranscriptLessonRow {
  id: string;
  student_id: string | null;
  title: string | null;
  lesson_date: string;
  start_time: string | null;
  end_time: string | null;
  time_zone?: string | null;
  start_at?: string | null;
  end_at?: string | null;
  status: "planned" | "completed" | "cancelled";
  student_profile: {
    full_name: string | null;
    email: string;
  } | null;
}

function countPendingJsonItems(arr: unknown): number {
  if (!Array.isArray(arr)) return 0;
  return arr.filter(
    (item) =>
      typeof item === "object" &&
      item !== null &&
      "status" in item &&
      item.status === "pending",
  ).length;
}

export async function fetchUnapprovedTranscriptsPage({
  tutorId,
  viewerTimeZone,
  limit = TRANSCRIPTS_PAGE_SIZE,
  offset = 0,
  supabaseAdmin: providedAdmin,
}: {
  tutorId: string;
  viewerTimeZone?: string;
  limit?: number;
  offset?: number;
  supabaseAdmin?: ReturnType<typeof createAdminClient>;
}): Promise<UnapprovedTranscriptsPageResult> {
  const supabaseAdmin = providedAdmin ?? createAdminClient();
  const safeLimit = Math.min(
    Math.max(Number.isFinite(limit) ? Math.trunc(limit) : TRANSCRIPTS_PAGE_SIZE, 1),
    TRANSCRIPTS_PAGE_SIZE_MAX,
  );
  const safeOffset = Math.max(
    Number.isFinite(offset) ? Math.trunc(offset) : 0,
    0,
  );

  const lessonSelect =
    "id, student_id, title, lesson_date, start_time, end_time, time_zone, start_at, end_at, status, student_profile:profiles!tutor_student_lessons_student_id_fkey(full_name, email)";

  const [
    { data: recentCompletedLessons },
    { data: transcriptSummariesResult, error: transcriptSummariesError },
  ] = await Promise.all([
    supabaseAdmin
      .from("tutor_student_lessons")
      .select(lessonSelect)
      .eq("tutor_id", tutorId)
      .eq("status", "completed")
      .neq("status", "cancelled")
      .not("student_id", "is", null)
      .gte("lesson_date", MEET_TRANSCRIPTS_FEATURE_LAUNCH_DATE)
      .order("lesson_date", { ascending: false })
      .order("start_time", { ascending: false }),
    supabaseAdmin
      .from("lesson_meet_transcripts")
      .select(
        "lesson_id, analysis_status, active_applied_count, passive_applied_count, learning_approved_count, auto_applied_active, auto_applied_passive, learning_candidates, analyzed_at",
      )
      .eq("tutor_id", tutorId),
  ]);

  const transcriptSummaryMap = new Map<string, LessonTranscriptSummary>();
  const unapprovedTranscriptLessonIds = new Set<string>();

  if (!transcriptSummariesError && Array.isArray(transcriptSummariesResult)) {
    for (const row of transcriptSummariesResult) {
      const pendingLearningCount = countPendingJsonItems(row.learning_candidates);
      const pendingReviewCount =
        pendingLearningCount +
        countPendingJsonItems(row.auto_applied_active) +
        countPendingJsonItems(row.auto_applied_passive);

      const summary: LessonTranscriptSummary = {
        analysisStatus: row.analysis_status,
        activeAppliedCount: row.active_applied_count,
        passiveAppliedCount: row.passive_applied_count,
        learningApprovedCount: row.learning_approved_count,
        pendingLearningCount,
        pendingReviewCount,
        analyzedAt: row.analyzed_at,
      };
      transcriptSummaryMap.set(row.lesson_id, summary);

      const isApproved =
        summary.analysisStatus === "learning_approved" &&
        pendingReviewCount === 0;
      if (!isApproved) {
        unapprovedTranscriptLessonIds.add(row.lesson_id);
      }
    }
  }

  const lessonById = new Map<string, TranscriptLessonRow>();
  for (const row of (recentCompletedLessons ?? []) as TranscriptLessonRow[]) {
    lessonById.set(row.id, row);
  }

  const missingIds = Array.from(unapprovedTranscriptLessonIds).filter(
    (id) => !lessonById.has(id),
  );
  if (missingIds.length > 0) {
    const { data: extraLessons } = await supabaseAdmin
      .from("tutor_student_lessons")
      .select(lessonSelect)
      .eq("tutor_id", tutorId)
      .neq("status", "cancelled")
      .not("student_id", "is", null)
      .in("id", missingIds);

    for (const row of (extraLessons ?? []) as TranscriptLessonRow[]) {
      lessonById.set(row.id, row);
    }
  }

  const allItems: UnapprovedTranscriptLessonItem[] = [];
  for (const row of lessonById.values()) {
    const summary = transcriptSummaryMap.get(row.id) ?? null;
    const isApproved =
      summary !== null &&
      summary.analysisStatus === "learning_approved" &&
      (summary.pendingReviewCount ?? summary.pendingLearningCount ?? 0) === 0;

    if (isApproved) continue;
    if (
      summary === null &&
      (row.status !== "completed" ||
        row.lesson_date < MEET_TRANSCRIPTS_FEATURE_LAUNCH_DATE)
    ) {
      continue;
    }

    const projected = viewerTimeZone
      ? projectLessonToTimeZone(
          {
            lessonDate: row.lesson_date,
            startTime: row.start_time,
            endTime: row.end_time,
            startAt: row.start_at ?? null,
            endAt: row.end_at ?? null,
            timeZone: row.time_zone ?? null,
          },
          viewerTimeZone,
        )
      : null;

    allItems.push({
      id: row.id,
      title: getLessonDisplayTitle(row.title),
      lessonDate: projected?.lessonDate ?? row.lesson_date,
      startTime: projected?.startTime ?? row.start_time,
      endTime: projected?.endTime ?? row.end_time,
      studentId: row.student_id,
      studentName:
        row.student_profile?.full_name ||
        row.student_profile?.email ||
        "Student",
      transcriptSummary: summary,
    });
  }

  allItems.sort((left, right) => {
    const leftReady =
      left.transcriptSummary?.analysisStatus === "analyzed" ||
      (left.transcriptSummary?.pendingReviewCount ?? 0) > 0;
    const rightReady =
      right.transcriptSummary?.analysisStatus === "analyzed" ||
      (right.transcriptSummary?.pendingReviewCount ?? 0) > 0;
    if (leftReady !== rightReady) return leftReady ? -1 : 1;
    const dateDiff = right.lessonDate.localeCompare(left.lessonDate);
    if (dateDiff !== 0) return dateDiff;
    return (right.startTime ?? "").localeCompare(left.startTime ?? "");
  });

  const items = allItems.slice(safeOffset, safeOffset + safeLimit);
  return {
    items,
    hasMore: safeOffset + items.length < allItems.length,
    totalCount: allItems.length,
  };
}
