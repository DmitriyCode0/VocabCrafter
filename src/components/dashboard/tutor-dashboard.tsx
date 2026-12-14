import { createAdminClient } from "@/lib/supabase/admin";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  FileText,
  GraduationCap,
  MessageSquare,
  PlusCircle,
  Wallet,
} from "lucide-react";
import {
  MEET_TRANSCRIPTS_FEATURE_LAUNCH_DATE,
  formatLessonCurrency,
  getLessonDisplayTitle,
  toLocalIsoDate,
} from "@/lib/lessons";
import {
  autoCompleteOverduePlannedLessons,
  getTutorLessonBalanceSummaries,
} from "@/lib/lessons-server";
import {
  TutorMobileDashboard,
  type TutorMobileScheduleLessonItem,
} from "@/components/dashboard/tutor-mobile-dashboard";
import {
  TutorNextUpCard,
  type TutorDashboardLessonItem,
} from "@/components/dashboard/tutor-next-up-cards";
import { cn } from "@/lib/utils";
import type { LessonStudentOption } from "@/lib/lessons";
import type { AppMessages } from "@/lib/i18n/messages";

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

interface UpcomingLessonRow {
  id: string;
  student_id: string | null;
  title: string | null;
  lesson_date: string;
  start_time: string | null;
  end_time: string | null;
  time_zone?: string | null;
  start_at?: string | null;
  end_at?: string | null;
  notes?: string | null;
  status: "planned" | "completed" | "cancelled";
  price_cents: number;
  meet_url?: string | null;
  student_profile: {
    full_name: string | null;
    email: string;
  } | null;
}

interface TutorStudentConnectionRow {
  student_id: string;
  lesson_price_cents: number;
  miro_board_url: string | null;
  student_profile: {
    full_name: string | null;
    email: string;
  } | null;
}

interface PastCompletedLessonRow {
  id: string;
  student_id: string | null;
  lesson_date: string;
  end_time: string | null;
  updated_at: string;
}

interface TranscriptStatusRow {
  lesson_id: string;
  analysis_status: string;
  auto_applied_active: unknown;
  auto_applied_passive: unknown;
  learning_candidates: unknown;
}

interface StudentQuizAttemptRow {
  student_id: string;
  score: number | null;
  max_score: number | null;
  completed_at: string;
}

export async function TutorDashboard({
  userId,
  messages,
  displayName = "Tutor",
  planKey = null,
}: {
  userId: string;
  messages: AppMessages;
  displayName?: string;
  planKey?: string | null;
}) {
  const supabaseAdmin = createAdminClient();

  const now = new Date();
  const yesterdayDate = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() - 1,
  );
  const yesterdayIso = toLocalIsoDate(yesterdayDate);
  const nextWeekDate = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 8,
  );
  const nextWeekIso = toLocalIsoDate(nextWeekDate);

  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const [
    ,
    { data: connections },
    allBalanceSummaries,
    { data: upcomingLessonsData },
    { data: completedLessonsData },
    { data: transcriptRowsData },
  ] = await Promise.all([
    autoCompleteOverduePlannedLessons({
      tutorId: userId,
      supabaseAdmin,
    }).catch((error) => {
      console.error("Failed to auto-complete overdue planned lessons:", error);
    }),
    supabaseAdmin
      .from("tutor_students")
      .select(
        "student_id, lesson_price_cents, miro_board_url, student_profile:profiles!tutor_students_student_id_fkey(full_name, email)",
      )
      .eq("tutor_id", userId)
      .eq("status", "active")
      .is("archived_at", null),
    getTutorLessonBalanceSummaries(userId, supabaseAdmin),
    supabaseAdmin
      .from("tutor_student_lessons")
      .select(
        "id, student_id, title, lesson_date, start_time, end_time, time_zone, start_at, end_at, notes, status, price_cents, meet_url, student_profile:profiles!tutor_student_lessons_student_id_fkey(full_name, email)",
      )
      .eq("tutor_id", userId)
      .in("status", ["planned", "completed", "cancelled"])
      .gte("lesson_date", yesterdayIso)
      .lte("lesson_date", nextWeekIso)
      .order("lesson_date", { ascending: true })
      .order("start_time", { ascending: true })
      .limit(60),
    supabaseAdmin
      .from("tutor_student_lessons")
      .select("id, student_id, lesson_date, end_time, updated_at")
      .eq("tutor_id", userId)
      .eq("status", "completed")
      .not("student_id", "is", null)
      .order("lesson_date", { ascending: false })
      .order("end_time", { ascending: false }),
    supabaseAdmin
      .from("lesson_meet_transcripts")
      .select(
        "lesson_id, analysis_status, auto_applied_active, auto_applied_passive, learning_candidates",
      )
      .eq("tutor_id", userId),
  ]);

  const activeConnections = (
    (connections ?? []) as TutorStudentConnectionRow[]
  ).filter((connection) => connection.student_id !== userId);
  const connectedStudentIds = Array.from(
    new Set(activeConnections.map((connection) => connection.student_id)),
  );
  const totalStudents = connectedStudentIds.length;
  const connectedStudents: LessonStudentOption[] = activeConnections
    .map((connection) => ({
      id: connection.student_id,
      name:
        connection.student_profile?.full_name ||
        connection.student_profile?.email ||
        "Student",
      lessonPriceCents: connection.lesson_price_cents,
    }))
    .sort((left, right) =>
      left.name.localeCompare(right.name, undefined, { sensitivity: "base" }),
    );

  const { data: recentAttemptsData } =
    connectedStudentIds.length > 0
      ? await supabaseAdmin
          .from("quiz_attempts")
          .select("student_id, score, max_score, completed_at")
          .in("student_id", connectedStudentIds)
          .gte("completed_at", thirtyDaysAgo.toISOString())
          .order("completed_at", { ascending: false })
      : { data: [] as StudentQuizAttemptRow[] };

  const activeBalanceSummaries = allBalanceSummaries.filter(
    (summary) => !summary.archivedAt && summary.participantId !== userId,
  );
  const balanceByStudentId = new Map(
    activeBalanceSummaries.map((summary) => [summary.participantId, summary]),
  );
  const miroBoardByStudentId = new Map<string, string>();
  for (const connection of activeConnections) {
    if (connection.miro_board_url) {
      miroBoardByStudentId.set(connection.student_id, connection.miro_board_url);
    }
  }

  const lowBalanceStudents = activeBalanceSummaries.filter(
    (summary) =>
      summary.balanceCents < 0 ||
      (summary.lessonPriceCents > 0 && (summary.lessonsLeft ?? 0) <= 0),
  );

  const windowLessonRows = (upcomingLessonsData ?? []) as UpcomingLessonRow[];

  const upcomingStudentIds = Array.from(
    new Set(
      windowLessonRows
        .map((lesson) => lesson.student_id)
        .filter((id): id is string => Boolean(id)),
    ),
  );

  const plannedRoadmapByStudent = new Map<
    string,
    { lessonId: string; title: string }
  >();
  const activeBatchByStudent = new Map<
    string,
    {
      id: string;
      status: "pending_vote" | "student_voted";
      studentSelectedLessonId: string | null;
      studentSelectedLessonTitle: string | null;
      options: Array<{
        lesson_id: string;
        title: string;
        cefr_level: string;
        category: string;
        teacher_reason: string;
      }>;
    }
  >();

  if (upcomingStudentIds.length > 0) {
    const [{ data: plannedRoadmapRows }, { data: activeBatchRows }] =
      await Promise.all([
        supabaseAdmin
          .from("student_lesson_logs")
          .select("student_id, lesson_id, lesson_catalog(id, title)")
          .in("student_id", upcomingStudentIds)
          .eq("status", "planned")
          .not("lesson_id", "is", null)
          .order("created_at", { ascending: false }),
        supabaseAdmin
          .from("lesson_recommendation_batches")
          .select("id, student_id, status, student_selected_lesson_id, options")
          .in("student_id", upcomingStudentIds)
          .in("status", ["pending_vote", "student_voted"])
          .order("created_at", { ascending: false }),
      ]);

    for (const row of plannedRoadmapRows ?? []) {
      if (plannedRoadmapByStudent.has(row.student_id) || !row.lesson_id) {
        continue;
      }
      const catalog = Array.isArray(row.lesson_catalog)
        ? row.lesson_catalog[0]
        : row.lesson_catalog;
      if (catalog?.title) {
        plannedRoadmapByStudent.set(row.student_id, {
          lessonId: row.lesson_id,
          title: catalog.title,
        });
      }
    }

    for (const row of activeBatchRows ?? []) {
      if (activeBatchByStudent.has(row.student_id)) continue;
      const options = Array.isArray(row.options)
        ? (row.options as Array<{
            lesson_id: string;
            title: string;
            cefr_level: string;
            category: string;
            teacher_reason: string;
          }>)
        : [];
      const votedOption = row.student_selected_lesson_id
        ? options.find((o) => o.lesson_id === row.student_selected_lesson_id)
        : null;
      activeBatchByStudent.set(row.student_id, {
        id: row.id,
        status: row.status as "pending_vote" | "student_voted",
        studentSelectedLessonId: row.student_selected_lesson_id,
        studentSelectedLessonTitle: votedOption?.title ?? null,
        options,
      });
    }
  }

  const serializedUpcomingLessons: TutorDashboardLessonItem[] = windowLessonRows
    .filter((lesson) => lesson.status === "planned")
    .map((lesson) => {
      const studentName =
        lesson.student_profile?.full_name ||
        lesson.student_profile?.email ||
        getLessonDisplayTitle(lesson.title);
      const balanceSummary = lesson.student_id
        ? balanceByStudentId.get(lesson.student_id)
        : undefined;
      const lessonsLeft = balanceSummary?.lessonsLeft ?? null;
      const isLowBalance = Boolean(
        balanceSummary &&
          (balanceSummary.balanceCents < 0 ||
            (balanceSummary.lessonPriceCents > 0 && (lessonsLeft ?? 0) <= 0)),
      );
      const plannedRoadmap = lesson.student_id
        ? plannedRoadmapByStudent.get(lesson.student_id)
        : undefined;
      const activeBatch = lesson.student_id
        ? activeBatchByStudent.get(lesson.student_id)
        : undefined;

      return {
        id: lesson.id,
        studentId: lesson.student_id,
        studentName,
        lessonDate: lesson.lesson_date,
        startTime: lesson.start_time,
        endTime: lesson.end_time,
        timeZone: lesson.time_zone ?? null,
        startAt: lesson.start_at ?? null,
        endAt: lesson.end_at ?? null,
        status: lesson.status,
        meetUrl: lesson.meet_url ?? null,
        miroBoardUrl: lesson.student_id
          ? (miroBoardByStudentId.get(lesson.student_id) ?? null)
          : null,
        lessonsLeft,
        isLowBalance,
        plannedLessonId: plannedRoadmap?.lessonId ?? null,
        plannedLessonTitle: plannedRoadmap?.title ?? null,
        activeBatchId: activeBatch?.id ?? null,
        activeBatchStatus: activeBatch?.status ?? null,
        studentVotedLessonId: activeBatch?.studentSelectedLessonId ?? null,
        studentVotedLessonTitle:
          activeBatch?.studentSelectedLessonTitle ?? null,
        activeBatchOptions: activeBatch?.options ?? [],
      };
    });

  const mobileScheduleLessons: TutorMobileScheduleLessonItem[] =
    windowLessonRows.map((lesson) => {
      const participantName =
        lesson.student_profile?.full_name ||
        lesson.student_profile?.email ||
        "One-time";
      const balanceSummary = lesson.student_id
        ? balanceByStudentId.get(lesson.student_id)
        : undefined;
      const lessonsLeft = balanceSummary?.lessonsLeft ?? null;
      const isLowBalance = Boolean(
        balanceSummary &&
          (balanceSummary.balanceCents < 0 ||
            (balanceSummary.lessonPriceCents > 0 && (lessonsLeft ?? 0) <= 0)),
      );

      return {
        id: lesson.id,
        title: lesson.title,
        lessonDate: lesson.lesson_date,
        startTime: lesson.start_time,
        endTime: lesson.end_time,
        timeZone: lesson.time_zone ?? null,
        startAt: lesson.start_at ?? null,
        endAt: lesson.end_at ?? null,
        notes: lesson.notes ?? null,
        status: lesson.status,
        priceCents: lesson.price_cents,
        studentId: lesson.student_id,
        participantName,
        participantLabel: lesson.student_id ? "Student" : "Type",
        meetUrl: lesson.meet_url ?? null,
        miroBoardUrl: lesson.student_id
          ? (miroBoardByStudentId.get(lesson.student_id) ?? null)
          : null,
        lessonsLeft,
        isLowBalance,
      };
    });

  const lastLessonByStudentId = new Map<
    string,
    { lessonDate: string; cutoffMs: number }
  >();
  for (const row of (completedLessonsData ?? []) as PastCompletedLessonRow[]) {
    if (!row.student_id || lastLessonByStudentId.has(row.student_id)) {
      continue;
    }
    const endTimeStr = row.end_time ? `${row.end_time}:00` : "23:59:59";
    const parsedCutoff = new Date(`${row.lesson_date}T${endTimeStr}`).getTime();
    const cutoffMs = Number.isFinite(parsedCutoff)
      ? parsedCutoff
      : new Date(`${row.lesson_date}T23:59:59`).getTime();

    lastLessonByStudentId.set(row.student_id, {
      lessonDate: row.lesson_date,
      cutoffMs,
    });
  }

  const attemptsByStudentId = new Map<string, StudentQuizAttemptRow[]>();
  for (const attempt of (recentAttemptsData ?? []) as StudentQuizAttemptRow[]) {
    const existing = attemptsByStudentId.get(attempt.student_id) ?? [];
    existing.push(attempt);
    attemptsByStudentId.set(attempt.student_id, existing);
  }

  const cc = messages.dashboard.tutor.commandCenter;

  const approvedTranscriptLessonIds = new Set<string>();
  const unapprovedTranscriptLessonIds = new Set<string>();
  for (const row of (transcriptRowsData ?? []) as TranscriptStatusRow[]) {
    const pendingReviewCount =
      countPendingJsonItems(row.learning_candidates) +
      countPendingJsonItems(row.auto_applied_active) +
      countPendingJsonItems(row.auto_applied_passive);
    if (
      row.analysis_status === "learning_approved" &&
      pendingReviewCount === 0
    ) {
      approvedTranscriptLessonIds.add(row.lesson_id);
    } else {
      unapprovedTranscriptLessonIds.add(row.lesson_id);
    }
  }

  const unapprovedLessonIdSet = new Set<string>(unapprovedTranscriptLessonIds);
  for (const lesson of (completedLessonsData ?? []) as PastCompletedLessonRow[]) {
    if (
      lesson.lesson_date >= MEET_TRANSCRIPTS_FEATURE_LAUNCH_DATE &&
      !approvedTranscriptLessonIds.has(lesson.id)
    ) {
      unapprovedLessonIdSet.add(lesson.id);
    }
  }
  const unapprovedTranscriptLessonsCount = unapprovedLessonIdSet.size;

  const studentHomeworkMetrics = activeConnections.map((connection) => {
    const lastLesson = lastLessonByStudentId.get(connection.student_id);
    const cutoffMs = lastLesson
      ? lastLesson.cutoffMs
      : sevenDaysAgo.getTime();
    const studentAttempts = (
      attemptsByStudentId.get(connection.student_id) ?? []
    ).filter(
      (attempt) => new Date(attempt.completed_at).getTime() > cutoffMs,
    );

    const scoredAttempts = studentAttempts.filter(
      (attempt) =>
        attempt.score !== null &&
        attempt.max_score !== null &&
        attempt.max_score > 0,
    );
    const weightedScoreSum = scoredAttempts.reduce(
      (acc, item) => acc + ((item.score ?? 0) / (item.max_score ?? 1)) * 100,
      0,
    );

    return {
      exercisesCount: studentAttempts.length,
      weightedScoreSum,
      scoredAttemptsCount: scoredAttempts.length,
    };
  });

  const studentsWithRecentPractice = studentHomeworkMetrics.filter(
    (item) => item.exercisesCount > 0,
  ).length;
  const totalHomeworkExercises = studentHomeworkMetrics.reduce(
    (sum, item) => sum + item.exercisesCount,
    0,
  );
  const totalWeightedScore = studentHomeworkMetrics.reduce(
    (sum, entry) => sum + entry.weightedScoreSum,
    0,
  );
  const totalScoredAttempts = studentHomeworkMetrics.reduce(
    (sum, entry) => sum + entry.scoredAttemptsCount,
    0,
  );

  const overallHomeworkAvg =
    totalScoredAttempts > 0
      ? Math.round(totalWeightedScore / totalScoredAttempts)
      : null;

  const tutorI18n = messages.dashboard.tutor;
  const kpi = tutorI18n.kpi;
  const initialNowMs = now.getTime();

  return (
    <>
      <div className="md:hidden">
        <TutorMobileDashboard
          displayName={displayName}
          planKey={planKey}
          todayAndUpcomingLessons={mobileScheduleLessons}
          initialNowMs={initialNowMs}
          connectedStudents={connectedStudents}
          lowBalanceStudents={lowBalanceStudents.map((student) => ({
            participantId: student.participantId,
            participantName: student.participantName,
            balanceCents: student.balanceCents,
            lessonsLeft: student.lessonsLeft,
          }))}
          unapprovedTranscriptLessonsCount={unapprovedTranscriptLessonsCount}
          totalHomeworkExercises={totalHomeworkExercises}
          overallHomeworkAvg={overallHomeworkAvg}
          studentsWithRecentPractice={studentsWithRecentPractice}
          totalStudents={totalStudents}
        />
      </div>

      <div className="hidden space-y-5 md:block">
      {/* Unified 8-Card Bento Dashboard Grid */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {/* 1. Today & Next Up */}
        <TutorNextUpCard
          lessons={serializedUpcomingLessons}
          initialNowMs={initialNowMs}
        />

        {/* 2. Low Balance Alerts */}
        <Card
          className={cn(
            "shadow-xs",
            lowBalanceStudents.length > 0
              ? "border-amber-500/40 bg-amber-500/[0.06]"
              : "border-border/70 bg-card/70",
          )}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {cc.balanceAlertsTitle}
            </CardTitle>
            <div
              className={cn(
                "flex h-7 w-7 shrink-0 items-center justify-center rounded-md",
                lowBalanceStudents.length > 0
                  ? "bg-amber-500/15 text-amber-500"
                  : "bg-emerald-500/10 text-emerald-500",
              )}
            >
              {lowBalanceStudents.length > 0 ? (
                <AlertTriangle className="h-3.5 w-3.5" />
              ) : (
                <Wallet className="h-3.5 w-3.5" />
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-2">
              {lowBalanceStudents.length > 0 ? (
                <div className="flex items-center gap-2">
                  <span className="text-2xl font-bold tabular-nums text-amber-500">
                    {lowBalanceStudents.length}
                  </span>
                  <Badge variant="destructive" className="text-[11px]">
                    {tutorI18n.balanceBanner.alertBadge(
                      lowBalanceStudents.length,
                    )}
                  </Badge>
                </div>
              ) : (
                <Badge
                  variant="outline"
                  className="gap-1.5 border-emerald-500/30 bg-emerald-500/10 text-xs text-emerald-500"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {tutorI18n.balanceBanner.healthyBadge}
                </Badge>
              )}
              <Button
                asChild
                variant="outline"
                size="sm"
                className="h-7 shrink-0 px-2.5 text-xs"
              >
                <Link href="/lessons/balance" prefetch={false}>
                  {cc.manageBalancesButton}
                </Link>
              </Button>
            </div>
            {lowBalanceStudents.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                {cc.allBalancesHealthy}
              </p>
            ) : (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                {lowBalanceStudents.slice(0, 2).map((student) => (
                  <Badge
                    key={student.participantId}
                    variant="outline"
                    className="max-w-full border-amber-500/35 bg-background/70 px-2.5 py-1 text-xs font-medium"
                  >
                    <span className="truncate">{student.participantName}</span>
                    <span className="mx-1 text-muted-foreground">·</span>
                    <span className="text-amber-500 tabular-nums">
                      {formatLessonCurrency(student.balanceCents)} (
                      {cc.lessonsLeftBadge(student.lessonsLeft ?? 0)})
                    </span>
                  </Badge>
                ))}
                {lowBalanceStudents.length > 2 ? (
                  <Badge
                    variant="outline"
                    className="border-amber-500/35 bg-background/70 px-2 py-1 text-xs font-medium text-amber-500"
                  >
                    +{lowBalanceStudents.length - 2}
                  </Badge>
                ) : null}
              </div>
            )}
          </CardContent>
        </Card>

        {/* 3. Approve Transcripts */}
        <Card
          data-tour-id="tutor-approve-transcripts"
          className="flex flex-col justify-between border-border/70 bg-card/70 shadow-xs"
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {tutorI18n.approveTranscriptsTitle}
            </CardTitle>
            <div
              className={cn(
                "flex h-7 w-7 shrink-0 items-center justify-center rounded-md",
                unapprovedTranscriptLessonsCount > 0
                  ? "bg-amber-500/15 text-amber-500"
                  : "bg-emerald-500/10 text-emerald-400",
              )}
            >
              <FileText className="h-3.5 w-3.5" />
            </div>
          </CardHeader>
          <CardContent className="space-y-1">
            {unapprovedTranscriptLessonsCount > 0 ? (
              <div className="text-2xl font-bold tabular-nums">
                {unapprovedTranscriptLessonsCount}
              </div>
            ) : (
              <Badge
                variant="outline"
                className="gap-1.5 border-emerald-500/30 bg-emerald-500/10 text-xs text-emerald-500"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {tutorI18n.approveTranscriptsTitle}
              </Badge>
            )}
            <p className="text-xs text-muted-foreground">
              {unapprovedTranscriptLessonsCount > 0
                ? tutorI18n.approveTranscriptsDescription(
                    unapprovedTranscriptLessonsCount,
                  )
                : tutorI18n.approveTranscriptsDescriptionEmpty}
            </p>
          </CardContent>
          <CardFooter className="pt-2">
            <Button asChild variant="outline" size="sm" className="w-full">
              <Link href="/lessons/transcripts" prefetch={false}>
                {tutorI18n.approveTranscriptsButton}
              </Link>
            </Button>
          </CardFooter>
        </Card>

        {/* 4. New Quiz */}
        <Card
          data-tour-id="tutor-new-quiz"
          className="flex flex-col justify-between border-border/70 bg-card/70 shadow-xs"
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {tutorI18n.newQuizTitle}
            </CardTitle>
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
              <PlusCircle className="h-3.5 w-3.5" />
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              {tutorI18n.newQuizDescription}
            </p>
          </CardContent>
          <CardFooter className="pt-2">
            <Button asChild size="sm" className="w-full">
              <Link href="/quizzes/new" prefetch={false}>
                {tutorI18n.createQuizButton}
              </Link>
            </Button>
          </CardFooter>
        </Card>

        {/* 5. Homework Done */}
        <Card className="border-border/70 bg-card/70 shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {kpi.homeworkActivityTitle}
            </CardTitle>
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-emerald-500/10 text-emerald-400">
              <Activity className="h-3.5 w-3.5" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold tabular-nums">
              {totalHomeworkExercises}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {kpi.homeworkAvgSummary(
                overallHomeworkAvg,
                studentsWithRecentPractice,
              )}
            </p>
          </CardContent>
        </Card>

        {/* 6. Review */}
        <Card
          data-tour-id="tutor-review"
          className="flex flex-col justify-between border-border/70 bg-card/70 shadow-xs"
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {tutorI18n.reviewTitle}
            </CardTitle>
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-sky-500/10 text-sky-400">
              <MessageSquare className="h-3.5 w-3.5" />
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              {tutorI18n.reviewDescription}
            </p>
          </CardContent>
          <CardFooter className="pt-2">
            <Button asChild variant="outline" size="sm" className="w-full">
              <Link href="/assignments/review" prefetch={false}>
                {tutorI18n.reviewButton}
              </Link>
            </Button>
          </CardFooter>
        </Card>

        {/* 7. Plans & Reports */}
        <Card className="flex flex-col justify-between border-border/70 bg-card/70 shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {tutorI18n.plansReportsTitle}
            </CardTitle>
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-amber-500/10 text-amber-400">
              <ClipboardList className="h-3.5 w-3.5" />
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              {tutorI18n.plansReportsDescription}
            </p>
          </CardContent>
          <CardFooter className="pt-2">
            <Button asChild variant="outline" size="sm" className="w-full">
              <Link href="/results?tab=plan" prefetch={false}>
                {tutorI18n.plansReportsButton}
              </Link>
            </Button>
          </CardFooter>
        </Card>

        {/* 8. Active Students */}
        <Card
          data-tour-id="tutor-students"
          className="border-border/70 bg-card/70 shadow-xs"
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {kpi.activeStudentsTitle}
            </CardTitle>
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-sky-500/10 text-sky-400">
              <GraduationCap className="h-3.5 w-3.5" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline justify-between gap-2">
              <div className="text-2xl font-bold tabular-nums">
                {totalStudents}
              </div>
              <Link
                href="/students"
                prefetch={false}
                className="text-xs font-medium text-primary hover:underline"
              >
                {tutorI18n.viewStudentsButton}
              </Link>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {kpi.practicedCount(studentsWithRecentPractice, totalStudents)}
            </p>
          </CardContent>
        </Card>
      </div>
      </div>
    </>
  );
}
