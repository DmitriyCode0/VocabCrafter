import { createClient } from "@/lib/supabase/server";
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
import { Progress } from "@/components/ui/progress";
import Link from "next/link";
import {
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Flame,
  PlusCircle,
  Target,
  Ticket,
  Trophy,
} from "lucide-react";
import { getPlan } from "@/lib/plans-server";
import { calculateDayStreak } from "@/lib/history/calculate-day-streak";
import {
  applyTutorTimeAdjustmentToSnapshot,
  getStudentProgressSnapshot,
  type StudentProgressSnapshot,
} from "@/lib/progress/profile-metrics";
import { getPublishedTutorTimeAdjustment } from "@/lib/progress/published-tutor-time-adjustment";
import {
  StudentNextUpCard,
  type StudentLessonBalanceItem,
  type StudentNextLesson,
} from "@/components/dashboard/student-google-meet-banner";
import type { AppMessages } from "@/lib/i18n/messages";
import { cn } from "@/lib/utils";

function pct(used: number, total: number) {
  if (!isFinite(total) || total === 0) return 0;
  return Math.min(100, Math.round((used / total) * 100));
}

const PERFORMANCE_BAND_STYLES: Record<
  StudentProgressSnapshot["overallPerformance"]["band"],
  { label: string; badgeClassName: string } | null
> = {
  strong: {
    label: "Strong",
    badgeClassName:
      "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  },
  on_track: {
    label: "On Track",
    badgeClassName:
      "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  },
  building: {
    label: "Building",
    badgeClassName:
      "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  },
  needs_focus: null,
};

interface StudentWordMasterySummaryRow {
  id: string;
  term: string;
  mastery_level: number | null;
  next_review: string;
  source_lesson_id: string | null;
  created_at: string;
}

interface StudentPendingAssignmentRow {
  id: string;
  quiz_id: string;
  due_date: string | null;
  classes: { name: string } | null;
  quizzes: { id: string; title: string; type: string } | null;
}

function formatDueDateShort(isoDate: string | null) {
  if (!isoDate) return null;
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
  }).format(parsed);
}

function formatLessonsLeftLabel(lessonsLeft: number): string {
  if (lessonsLeft < 0) {
    const overdue = Math.abs(lessonsLeft);
    return `${overdue} ${overdue === 1 ? "lesson" : "lessons"} overdue`;
  }
  return `${lessonsLeft} ${lessonsLeft === 1 ? "lesson" : "lessons"} left`;
}

export async function StudentDashboard({
  userId,
  planKey,
  cefrLevel,
  messages,
  nextLesson,
  upcomingLessons,
  todayIso,
  lessonBalances,
}: {
  userId: string;
  planKey?: string | null;
  cefrLevel?: string | null;
  messages: AppMessages;
  nextLesson: StudentNextLesson | null;
  upcomingLessons: StudentNextLesson[];
  todayIso: string;
  lessonBalances: StudentLessonBalanceItem[];
}) {
  const supabase = await createClient();
  const supabaseAdmin = createAdminClient();
  const plan = await getPlan(planKey);

  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const nowIso = new Date().toISOString();

  const [
    { count: monthlyQuizCount },
    { data: attemptRows },
    { data: wordMasteryRowsData, count: wordMasteryCount },
    { data: membershipRows },
    progressSnapshot,
    publishedTutorTimeAdjustment,
  ] = await Promise.all([
    supabase
      .from("quizzes")
      .select("*", { count: "exact", head: true })
      .eq("creator_id", userId)
      .is("deleted_at", null)
      .gte("created_at", monthStart.toISOString()),
    supabase
      .from("quiz_attempts")
      .select("quiz_id, completed_at")
      .eq("student_id", userId)
      .order("completed_at", { ascending: false }),
    supabaseAdmin
      .from("word_mastery")
      .select("id, term, mastery_level, next_review, source_lesson_id, created_at", {
        count: "exact",
      })
      .eq("student_id", userId)
      .order("created_at", { ascending: false })
      .limit(2000),
    supabaseAdmin
      .from("class_members")
      .select("class_id")
      .eq("student_id", userId),
    getStudentProgressSnapshot(userId),
    getPublishedTutorTimeAdjustment(userId),
  ]);

  const completedQuizIds = new Set(
    ((attemptRows ?? []) as Array<{ quiz_id: string; completed_at: string }>)
      .map((row) => row.quiz_id)
      .filter(Boolean),
  );

  const classIds = (
    (membershipRows ?? []) as Array<{ class_id: string }>
  ).map((row) => row.class_id);

  let pendingAssignments: StudentPendingAssignmentRow[] = [];
  if (classIds.length > 0) {
    const { data: assignmentRows } = await supabaseAdmin
      .from("assignments")
      .select("id, quiz_id, due_date, classes(name), quizzes(id, title, type)")
      .in("class_id", classIds)
      .order("created_at", { ascending: false })
      .limit(20);

    pendingAssignments = (
      (assignmentRows ?? []) as StudentPendingAssignmentRow[]
    ).filter(
      (assignment) =>
        assignment.quizzes?.id && !completedQuizIds.has(assignment.quiz_id),
    );
  }

  const wordMasteryRows = (wordMasteryRowsData ??
    []) as StudentWordMasterySummaryRow[];
  const totalWordsTracked = wordMasteryCount ?? wordMasteryRows.length;

  let dueWordsCount = 0;
  let masteredWordsCount = 0;
  for (const row of wordMasteryRows) {
    if (row.next_review && row.next_review <= nowIso) {
      dueWordsCount += 1;
    }
    if ((row.mastery_level ?? 0) >= 5) {
      masteredWordsCount += 1;
    }
  }

  const latestLessonRow = wordMasteryRows.find((row) =>
    Boolean(row.source_lesson_id),
  );
  const latestLessonId = latestLessonRow?.source_lesson_id ?? null;
  const latestLessonWordsAll = latestLessonId
    ? wordMasteryRows.filter((row) => row.source_lesson_id === latestLessonId)
    : [];
  const latestLessonPreviewTerms = Array.from(
    new Set(latestLessonWordsAll.map((row) => row.term.trim()).filter(Boolean)),
  ).slice(0, 3);

  const effectiveProgressSnapshot =
    publishedTutorTimeAdjustment != null
      ? applyTutorTimeAdjustmentToSnapshot(
          progressSnapshot,
          publishedTutorTimeAdjustment,
        )
      : progressSnapshot;

  const quizLimit = plan.quizzesPerMonth;
  const usedQuizzes = monthlyQuizCount ?? 0;
  const quizPercentage = pct(usedQuizzes, quizLimit);
  const showQuotaWarning = isFinite(quizLimit) && quizPercentage >= 85;
  const remainingQuizzes = Math.max(0, quizLimit - usedQuizzes);

  const dayStreak = calculateDayStreak(
    (attemptRows ?? []).map((attempt) => attempt.completed_at),
  );

  const overallScore = effectiveProgressSnapshot.overallPerformance.score;
  const performanceBand =
    PERFORMANCE_BAND_STYLES[effectiveProgressSnapshot.overallPerformance.band];

  const configuredBalances = lessonBalances.filter(
    (entry): entry is StudentLessonBalanceItem & { lessonsLeft: number } =>
      entry.lessonsLeft !== null,
  );
  const primaryBalance =
    (nextLesson?.tutorId
      ? configuredBalances.find((entry) => entry.tutorId === nextLesson.tutorId)
      : undefined) ??
    (configuredBalances.length === 1 ? configuredBalances[0] : null);
  const totalLessonsLeft = primaryBalance
    ? primaryBalance.lessonsLeft
    : configuredBalances.length > 0
      ? configuredBalances.reduce((sum, entry) => sum + entry.lessonsLeft, 0)
      : null;
  const balanceState =
    totalLessonsLeft === null
      ? "none"
      : totalLessonsLeft <= 0
        ? "critical"
        : totalLessonsLeft === 1
          ? "warning"
          : "healthy";

  const firstPendingAssignment = pendingAssignments[0] ?? null;
  const firstPendingDue = formatDueDateShort(
    firstPendingAssignment?.due_date ?? null,
  );

  return (
    <div className="space-y-5">
      {/* Unified 8-Card Bento Dashboard Grid */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {/* 1. Next Lesson */}
        <StudentNextUpCard
          nextLesson={nextLesson}
          upcomingLessons={upcomingLessons}
          todayIso={todayIso}
          lessonBalances={lessonBalances}
        />

        {/* 2. Lesson Balance */}
        <Card
          className={cn(
            "shadow-xs",
            balanceState === "critical"
              ? "border-rose-500/40 bg-rose-500/[0.06]"
              : balanceState === "warning"
                ? "border-amber-500/40 bg-amber-500/[0.06]"
                : "border-border/70 bg-card/70",
          )}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Lesson Balance
            </CardTitle>
            <div
              className={cn(
                "flex h-7 w-7 shrink-0 items-center justify-center rounded-md",
                balanceState === "critical"
                  ? "bg-rose-500/15 text-rose-500"
                  : balanceState === "warning"
                    ? "bg-amber-500/15 text-amber-500"
                    : "bg-emerald-500/10 text-emerald-500",
              )}
            >
              <Ticket className="h-3.5 w-3.5" />
            </div>
          </CardHeader>
          <CardContent className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-2">
              {totalLessonsLeft !== null ? (
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "text-2xl font-bold tabular-nums",
                      balanceState === "critical"
                        ? "text-rose-500"
                        : balanceState === "warning"
                          ? "text-amber-500"
                          : "text-foreground",
                    )}
                  >
                    {totalLessonsLeft}
                  </span>
                  <Badge
                    variant={
                      balanceState === "critical" ? "destructive" : "outline"
                    }
                    className={cn(
                      "text-[11px]",
                      balanceState === "warning" &&
                        "border-amber-500/35 bg-amber-500/10 text-amber-600 dark:text-amber-300",
                      balanceState === "healthy" &&
                        "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300",
                    )}
                  >
                    {formatLessonsLeftLabel(totalLessonsLeft)}
                  </Badge>
                </div>
              ) : (
                <span className="text-sm font-semibold text-muted-foreground">
                  No active balance
                </span>
              )}
              <Button
                asChild
                variant="outline"
                size="sm"
                className="h-7 shrink-0 px-2.5 text-xs"
              >
                <Link href="/lessons" prefetch={false}>
                  Schedule
                </Link>
              </Button>
            </div>
            <p className="truncate text-xs text-muted-foreground">
              {primaryBalance
                ? `With ${primaryBalance.tutorName}`
                : configuredBalances.length > 1
                  ? `Across ${configuredBalances.length} tutors`
                  : "Balance updates as lessons complete."}
            </p>
          </CardContent>
        </Card>

        {/* 3. Review Activity */}
        <Card
          data-tour-id="student-review-activity"
          className="flex flex-col justify-between border-border/70 bg-card/70 shadow-xs"
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {messages.dashboard.student.reviewTitle}
            </CardTitle>
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
              <Target className="h-3.5 w-3.5" />
            </div>
          </CardHeader>
          <CardContent className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="text-2xl font-bold tabular-nums">
                {dueWordsCount}
              </span>
              <Badge
                variant="outline"
                className={cn(
                  "text-[11px] tabular-nums",
                  dueWordsCount > 0
                    ? "border-primary/35 bg-primary/10 text-primary"
                    : "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300",
                )}
              >
                {dueWordsCount > 0
                  ? `${dueWordsCount === 1 ? "word" : "words"} due`
                  : totalWordsTracked > 0
                    ? "All caught up"
                    : "Ready"}
              </Badge>
            </div>
            {latestLessonPreviewTerms.length > 0 ? (
              <div className="flex flex-wrap items-center gap-1 pt-0.5">
                {latestLessonPreviewTerms.map((term) => (
                  <span
                    key={term}
                    className="rounded border border-border/60 bg-background/70 px-1.5 py-0.5 text-[11px] font-medium text-foreground"
                  >
                    {term}
                  </span>
                ))}
                {latestLessonWordsAll.length >
                latestLessonPreviewTerms.length ? (
                  <span className="text-[11px] text-muted-foreground">
                    +
                    {latestLessonWordsAll.length -
                      latestLessonPreviewTerms.length}
                  </span>
                ) : null}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                {messages.dashboard.student.reviewDescription}
              </p>
            )}
          </CardContent>
          <CardFooter className="pt-2">
            <Button asChild size="sm" className="w-full">
              <Link href="/quizzes/review" prefetch={false}>
                {messages.dashboard.student.startReviewButton}
              </Link>
            </Button>
          </CardFooter>
        </Card>

        {/* 4. New Quiz */}
        <Card
          data-tour-id="student-new-quiz"
          className="flex flex-col justify-between border-border/70 bg-card/70 shadow-xs"
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {messages.dashboard.student.newQuizTitle}
            </CardTitle>
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
              <PlusCircle className="h-3.5 w-3.5" />
            </div>
          </CardHeader>
          <CardContent className="space-y-1">
            <p className="text-xs text-muted-foreground">
              {messages.dashboard.student.newQuizDescription}
            </p>
            {showQuotaWarning ? (
              <p className="text-xs text-amber-600 dark:text-amber-300">
                <Link
                  href="/billing"
                  prefetch={false}
                  className="font-medium underline-offset-2 hover:underline"
                >
                  {messages.dashboard.student.remainingThisMonth(
                    remainingQuizzes,
                  )}
                </Link>
              </p>
            ) : null}
          </CardContent>
          <CardFooter className="pt-2">
            <Button asChild variant="outline" size="sm" className="w-full">
              <Link href="/quizzes/new" prefetch={false}>
                {messages.dashboard.student.createQuizButton}
              </Link>
            </Button>
          </CardFooter>
        </Card>

        {/* 5. Homework */}
        <Card
          className={cn(
            "flex flex-col justify-between shadow-xs",
            pendingAssignments.length > 0
              ? "border-primary/35 bg-primary/[0.05]"
              : "border-border/70 bg-card/70",
          )}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {messages.nav.assignments}
            </CardTitle>
            <div
              className={cn(
                "flex h-7 w-7 shrink-0 items-center justify-center rounded-md",
                pendingAssignments.length > 0
                  ? "bg-primary/15 text-primary"
                  : "bg-emerald-500/10 text-emerald-500",
              )}
            >
              <ClipboardList className="h-3.5 w-3.5" />
            </div>
          </CardHeader>
          <CardContent className="space-y-1">
            {pendingAssignments.length > 0 ? (
              <>
                <div className="flex items-center gap-2">
                  <span className="text-2xl font-bold tabular-nums">
                    {pendingAssignments.length}
                  </span>
                  <Badge variant="secondary" className="text-[11px]">
                    pending
                  </Badge>
                </div>
                <p className="truncate text-xs text-muted-foreground">
                  {firstPendingAssignment?.quizzes?.title ?? "Quiz"}
                  {firstPendingDue ? ` · due ${firstPendingDue}` : ""}
                </p>
              </>
            ) : (
              <>
                <Badge
                  variant="outline"
                  className="gap-1.5 border-emerald-500/30 bg-emerald-500/10 text-xs text-emerald-500"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  All caught up
                </Badge>
                <p className="text-xs text-muted-foreground">
                  No pending homework from your tutor.
                </p>
              </>
            )}
          </CardContent>
          <CardFooter className="pt-2">
            <Button asChild variant="outline" size="sm" className="w-full">
              <Link
                href={
                  pendingAssignments.length === 1 && firstPendingAssignment
                    ? `/quizzes/${firstPendingAssignment.quiz_id}`
                    : "/assignments"
                }
                prefetch={false}
              >
                {pendingAssignments.length === 1
                  ? "Start Homework"
                  : "View Homework"}
              </Link>
            </Button>
          </CardFooter>
        </Card>

        {/* 6. Day Streak */}
        <Card
          data-tour-id="student-day-streak"
          className="border-border/70 bg-card/70 shadow-xs"
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {messages.dashboard.student.dayStreakTitle}
            </CardTitle>
            <div
              className={cn(
                "flex h-7 w-7 shrink-0 items-center justify-center rounded-md",
                dayStreak > 0
                  ? "bg-amber-500/15 text-amber-500"
                  : "bg-muted text-muted-foreground",
              )}
            >
              <Flame className="h-3.5 w-3.5" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold tabular-nums">{dayStreak}</div>
            <p className="mt-1 text-xs text-muted-foreground">
              {dayStreak > 0
                ? messages.dashboard.student.consecutiveDays(dayStreak)
                : "Complete a quick practice to start"}
            </p>
          </CardContent>
        </Card>

        {/* 7. Total Words Tracked */}
        <Card
          data-tour-id="student-total-words"
          className="border-border/70 bg-card/70 shadow-xs"
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {messages.dashboard.student.totalWordsTitle}
            </CardTitle>
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-sky-500/10 text-sky-400">
              <BookOpen className="h-3.5 w-3.5" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold tabular-nums">
              {totalWordsTracked}
            </div>
            <p className="mt-1 text-xs text-muted-foreground tabular-nums">
              {masteredWordsCount} mastered · {dueWordsCount} due
            </p>
          </CardContent>
        </Card>

        {/* 8. Progress */}
        <Card className="border-border/70 bg-card/70 shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {messages.nav.progress}
            </CardTitle>
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-emerald-500/10 text-emerald-400">
              <Trophy className="h-3.5 w-3.5" />
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {cefrLevel ? (
                  <Badge variant="secondary" className="text-xs font-semibold">
                    {cefrLevel}
                  </Badge>
                ) : null}
                <span className="text-2xl font-bold tabular-nums">
                  {overallScore}
                  <span className="text-sm font-normal text-muted-foreground">
                    /100
                  </span>
                </span>
              </div>
              <Link
                href="/progress#overall-performance"
                prefetch={false}
                className="text-xs font-medium text-primary hover:underline"
              >
                Details
              </Link>
            </div>
            <Progress value={overallScore} className="h-1.5" />
            {performanceBand ? (
              <Badge
                variant="outline"
                className={cn("text-[11px]", performanceBand.badgeClassName)}
              >
                {performanceBand.label}
              </Badge>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
