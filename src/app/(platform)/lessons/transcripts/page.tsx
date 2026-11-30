import { cookies } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";
import { LessonsPageHeader } from "@/components/lessons/lessons-page-header";
import {
  UnapprovedTranscriptsList,
  type UnapprovedTranscriptLessonItem,
} from "@/components/lessons/unapproved-transcripts-list";
import { Badge } from "@/components/ui/badge";
import { getGoogleCalendarConnectionSummary } from "@/lib/google-calendar";
import { getAppMessages } from "@/lib/i18n/messages";
import {
  isValidIanaTimeZone,
  projectLessonToTimeZone,
  USER_TIMEZONE_COOKIE_NAME,
} from "@/lib/lesson-timezone";
import {
  formatLessonMonthParam,
  getLessonDisplayTitle,
  type LessonTranscriptSummary,
} from "@/lib/lessons";
import { getLessonsViewerAccess } from "@/lib/lessons-access";
import { autoCompleteOverduePlannedLessons } from "@/lib/lessons-server";

export const dynamic = "force-dynamic";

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

export default async function LessonsTranscriptsPage() {
  const { userId, role, appLanguage } = await getLessonsViewerAccess({
    requireTutor: true,
  });
  const messages = getAppMessages(appLanguage);
  const supabaseAdmin = createAdminClient();
  const cookieStore = await cookies();
  const rawCookieTz = cookieStore.get(USER_TIMEZONE_COOKIE_NAME)?.value;
  const decodedCookieTz = rawCookieTz ? decodeURIComponent(rawCookieTz) : null;
  const viewerTimeZone = isValidIanaTimeZone(decodedCookieTz)
    ? (decodedCookieTz as string)
    : undefined;

  await autoCompleteOverduePlannedLessons({
    tutorId: userId,
    timeZone: viewerTimeZone,
    supabaseAdmin,
  });

  const [
    { data: lessonsResult },
    { data: transcriptSummariesResult, error: transcriptSummariesError },
    googleCalendarConnection,
  ] = await Promise.all([
    supabaseAdmin
      .from("tutor_student_lessons")
      .select(
        "id, student_id, title, lesson_date, start_time, end_time, time_zone, start_at, end_at, status, student_profile:profiles!tutor_student_lessons_student_id_fkey(full_name, email)",
      )
      .eq("tutor_id", userId)
      .neq("status", "cancelled")
      .not("student_id", "is", null)
      .order("lesson_date", { ascending: false })
      .order("start_time", { ascending: false }),
    supabaseAdmin
      .from("lesson_meet_transcripts")
      .select(
        "lesson_id, analysis_status, active_applied_count, passive_applied_count, learning_approved_count, auto_applied_active, auto_applied_passive, learning_candidates, analyzed_at",
      )
      .eq("tutor_id", userId),
    getGoogleCalendarConnectionSummary(userId, supabaseAdmin),
  ]);

  const transcriptSummaryMap = new Map<string, LessonTranscriptSummary>();
  if (!transcriptSummariesError && Array.isArray(transcriptSummariesResult)) {
    for (const row of transcriptSummariesResult) {
      const pendingLearningCount = countPendingJsonItems(row.learning_candidates);
      const pendingReviewCount =
        pendingLearningCount +
        countPendingJsonItems(row.auto_applied_active) +
        countPendingJsonItems(row.auto_applied_passive);
      transcriptSummaryMap.set(row.lesson_id, {
        analysisStatus: row.analysis_status,
        activeAppliedCount: row.active_applied_count,
        passiveAppliedCount: row.passive_applied_count,
        learningApprovedCount: row.learning_approved_count,
        pendingLearningCount,
        pendingReviewCount,
        analyzedAt: row.analyzed_at,
      });
    }
  }

  const unapprovedItems: UnapprovedTranscriptLessonItem[] = [];
  for (const row of (lessonsResult ?? []) as TranscriptLessonRow[]) {
    const summary = transcriptSummaryMap.get(row.id) ?? null;
    const isApproved =
      summary !== null &&
      summary.analysisStatus === "learning_approved" &&
      (summary.pendingReviewCount ?? summary.pendingLearningCount ?? 0) === 0;

    if (isApproved) continue;
    if (row.status !== "completed" && summary === null) continue;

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

    unapprovedItems.push({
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

  unapprovedItems.sort((left, right) => {
    const leftReady =
      left.transcriptSummary?.analysisStatus === "analyzed" ||
      (left.transcriptSummary?.pendingReviewCount ?? 0) > 0;
    const rightReady =
      right.transcriptSummary?.analysisStatus === "analyzed" ||
      (right.transcriptSummary?.pendingReviewCount ?? 0) > 0;
    if (leftReady !== rightReady) return leftReady ? -1 : 1;
    return right.lessonDate.localeCompare(left.lessonDate);
  });

  const currentMonth = new Date();

  return (
    <div className="space-y-6">
      <LessonsPageHeader
        role={role}
        currentSection="transcripts"
        title={messages.lessons.title}
        description={messages.lessons.transcriptsDescription}
        scheduleHref={`/lessons?month=${formatLessonMonthParam(currentMonth)}`}
        actions={
          <Badge variant="secondary">{messages.lessons.tutorOnlyBadge}</Badge>
        }
      />

      <UnapprovedTranscriptsList
        items={unapprovedItems}
        hasTranscriptScope={Boolean(
          googleCalendarConnection?.hasTranscriptScope,
        )}
        connectHref="/api/google-calendar/connect?next=%2Flessons%2Ftranscripts"
      />
    </div>
  );
}
