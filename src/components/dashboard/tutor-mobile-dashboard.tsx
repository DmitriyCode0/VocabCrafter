"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Clock3,
  Crown,
  ExternalLink,
  FileText,
  GraduationCap,
  MessageSquare,
  PlusCircle,
  Presentation,
  Video,
} from "lucide-react";
import {
  useAutoCompleteFinishedLessons,
  useLiveClock,
} from "@/components/dashboard/tutor-next-up-cards";
import { CreateLessonDialog } from "@/components/lessons/create-lesson-dialog";
import { RescheduleLessonDialog } from "@/components/lessons/reschedule-lesson-dialog";
import { useClientTimeZone } from "@/components/providers/timezone-cookie-sync";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { projectLessonToTimeZone } from "@/lib/lesson-timezone";
import {
  formatLessonCurrency,
  formatLessonDayLabel,
  formatLessonTimeRange,
  getLessonDisplayTitle,
  getLessonStatusBadgeClassName,
  getLessonStatusLabel,
  getLessonTimingInfo,
  isLessonUpcomingOrLive,
  toLocalIsoDate,
  type LessonStatus,
  type LessonStudentOption,
  type MonthlyLessonItem,
} from "@/lib/lessons";
import {
  getPlanBadgeClassName,
  getPlanDisplayName,
  normalizePlanKey,
} from "@/lib/plans";
import { cn } from "@/lib/utils";

export interface TutorMobileScheduleLessonItem extends MonthlyLessonItem {
  miroBoardUrl?: string | null;
  lessonsLeft?: number | null;
  isLowBalance?: boolean;
}

export interface TutorMobileLowBalanceStudent {
  participantId: string;
  participantName: string;
  balanceCents: number;
  lessonsLeft: number | null;
}

interface TutorMobileDashboardProps {
  displayName: string;
  planKey?: string | null;
  todayAndUpcomingLessons: TutorMobileScheduleLessonItem[];
  initialNowMs: number;
  connectedStudents: LessonStudentOption[];
  lowBalanceStudents: TutorMobileLowBalanceStudent[];
  unapprovedTranscriptLessonsCount: number;
  totalHomeworkExercises: number;
  overallHomeworkAvg: number | null;
  studentsWithRecentPractice: number;
  totalStudents: number;
}

function getFirstName(displayName: string): string {
  const trimmed = displayName.trim();
  if (!trimmed) return "Tutor";
  if (trimmed.includes("@")) {
    return trimmed.split("@")[0] || trimmed;
  }
  return trimmed.split(/\s+/)[0] || trimmed;
}

function formatShortLessonDate(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
  }).format(parsed);
}

function getStatusDotClass(status: LessonStatus): string {
  switch (status) {
    case "completed":
      return "bg-emerald-500";
    case "cancelled":
      return "bg-rose-500";
    default:
      return "bg-sky-500";
  }
}

export function TutorMobileDashboard({
  displayName,
  planKey,
  todayAndUpcomingLessons,
  initialNowMs,
  connectedStudents,
  lowBalanceStudents,
  unapprovedTranscriptLessonsCount,
  totalHomeworkExercises,
  overallHomeworkAvg,
  studentsWithRecentPractice,
  totalStudents,
}: TutorMobileDashboardProps) {
  const now = useLiveClock(initialNowMs);
  const clientTimeZone = useClientTimeZone();

  const [lessonOverrides, setLessonOverrides] = useState<
    Record<string, TutorMobileScheduleLessonItem>
  >({});
  const [createOpen, setCreateOpen] = useState(false);
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);
  const [pendingReschedule, setPendingReschedule] = useState<{
    lesson: TutorMobileScheduleLessonItem;
    targetDate: string;
  } | null>(null);

  const mergedLessons = useMemo(
    () =>
      todayAndUpcomingLessons.map(
        (lesson) => lessonOverrides[lesson.id] ?? lesson,
      ),
    [lessonOverrides, todayAndUpcomingLessons],
  );

  const localizedLessons = useMemo(
    () =>
      mergedLessons.map((lesson) => {
        if (!clientTimeZone || !lesson.startAt) return lesson;
        const projected = projectLessonToTimeZone(lesson, clientTimeZone);
        return {
          ...lesson,
          lessonDate: projected.lessonDate,
          startTime: projected.startTime,
          endTime: projected.endTime,
        };
      }),
    [clientTimeZone, mergedLessons],
  );

  useAutoCompleteFinishedLessons(localizedLessons, now, (completedIds) => {
    const completedSet = new Set(completedIds);
    setLessonOverrides((prev) => {
      const next = { ...prev };
      for (const lesson of mergedLessons) {
        if (completedSet.has(lesson.id)) {
          next[lesson.id] = { ...lesson, status: "completed" };
        }
      }
      return next;
    });
  });

  const todayIso = toLocalIsoDate(now);
  const tomorrowIso = toLocalIsoDate(
    new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1),
  );

  const activeUpcoming = useMemo(
    () =>
      localizedLessons.filter((lesson) =>
        isLessonUpcomingOrLive(lesson, now),
      ),
    [localizedLessons, now],
  );
  const nextLesson = activeUpcoming[0] ?? null;
  const nextTiming = nextLesson ? getLessonTimingInfo(nextLesson, now) : null;
  const isLive = nextTiming?.state === "live";
  const isSoon = nextTiming?.state === "soon";
  const isImminent =
    isLive ||
    (isSoon &&
      nextTiming.minutesUntilStart !== null &&
      nextTiming.minutesUntilStart <= 15);

  const todaysLessons = useMemo(() => {
    return localizedLessons
      .filter((lesson) => lesson.lessonDate === todayIso)
      .sort((left, right) =>
        (left.startTime ?? "").localeCompare(right.startTime ?? ""),
      );
  }, [localizedLessons, todayIso]);

  const todayCompletedCount = useMemo(
    () =>
      todaysLessons.filter((lesson) => lesson.status === "completed").length,
    [todaysLessons],
  );
  const todayPlannedCount = useMemo(
    () => todaysLessons.filter((lesson) => lesson.status === "planned").length,
    [todaysLessons],
  );

  const activeLesson = useMemo(
    () =>
      activeLessonId
        ? (localizedLessons.find((lesson) => lesson.id === activeLessonId) ??
          null)
        : null,
    [activeLessonId, localizedLessons],
  );

  const firstName = getFirstName(displayName);
  const hasAttentionAlerts =
    lowBalanceStudents.length > 0 || unapprovedTranscriptLessonsCount > 0;

  const quickActions = [
    {
      href: "/quizzes/new",
      label: "New Quiz",
      sublabel: "AI generator",
      icon: PlusCircle,
      iconClassName: "bg-primary/15 text-primary",
    },
    {
      href: "/assignments/review",
      label: "Review Work",
      sublabel: "Submissions",
      icon: MessageSquare,
      iconClassName: "bg-sky-500/15 text-sky-500",
    },
    {
      href: "/results?tab=plan",
      label: "Plans & Reports",
      sublabel: "Learning plans",
      icon: ClipboardList,
      iconClassName: "bg-amber-500/15 text-amber-500",
    },
    {
      href: "/grammar-charts",
      label: "Grammar Charts",
      sublabel: "Visual guides",
      icon: BookOpen,
      iconClassName: "bg-emerald-500/15 text-emerald-500",
    },
  ];

  return (
    <div className="space-y-4">
      {/* 1. Compact Header Row */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <h1 className="truncate text-xl font-bold tracking-tight">
            Hi, {firstName}
          </h1>
          <Link href="/billing" prefetch={false} className="shrink-0">
            <Badge
              variant="outline"
              className={cn(
                "gap-1 text-[11px] font-semibold",
                getPlanBadgeClassName(planKey),
              )}
            >
              {normalizePlanKey(planKey) === "premium" ? (
                <Crown className="h-3 w-3 shrink-0" />
              ) : null}
              {getPlanDisplayName(planKey)}
            </Badge>
          </Link>
        </div>

        <Button
          type="button"
          size="sm"
          onClick={() => setCreateOpen(true)}
          className="h-8 shrink-0 gap-1.5 px-3 text-xs"
        >
          <PlusCircle className="h-3.5 w-3.5" />
          Lesson
        </Button>
      </div>

      {/* 2. Hero Card: Next Up + Today's Lessons */}
      <Card
        className={cn(
          "overflow-hidden border-border/70 bg-card/75 shadow-xs transition-colors",
          isLive && "border-emerald-500/45 bg-emerald-500/[0.05]",
          !isLive && isSoon && "border-amber-500/40 bg-amber-500/[0.04]",
        )}
      >
        <CardContent className="space-y-3.5 p-3.5">
          {/* Next Up Highlight */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Next up
                </span>
                {isLive ? (
                  <Badge
                    variant="outline"
                    className="h-5 gap-1 border-emerald-500/40 bg-emerald-500/15 px-1.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300"
                  >
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 rounded-full bg-emerald-500"
                    />
                    Live Now
                  </Badge>
                ) : isSoon && nextTiming.minutesUntilStart !== null ? (
                  <Badge
                    variant="outline"
                    className="h-5 border-amber-500/40 bg-amber-500/15 px-1.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300"
                  >
                    In {nextTiming.minutesUntilStart}m
                  </Badge>
                ) : null}
              </div>

              <div
                className={cn(
                  "flex h-6 w-6 items-center justify-center rounded-md",
                  isLive
                    ? "bg-emerald-500/15 text-emerald-500"
                    : "bg-primary/10 text-primary",
                )}
              >
                <Clock3 className="h-3.5 w-3.5" />
              </div>
            </div>

            {nextLesson ? (
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setActiveLessonId(nextLesson.id)}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="truncate text-base font-semibold text-foreground">
                    {nextLesson.participantName}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                    {nextLesson.lessonDate === todayIso
                      ? "Today"
                      : nextLesson.lessonDate === tomorrowIso
                        ? "Tomorrow"
                        : formatShortLessonDate(nextLesson.lessonDate)}{" "}
                    ·{" "}
                    {formatLessonTimeRange(
                      nextLesson.startTime,
                      nextLesson.endTime,
                    )}
                    {nextLesson.isLowBalance && nextLesson.lessonsLeft !== null
                      ? ` · ${nextLesson.lessonsLeft} left`
                      : ""}
                  </p>
                </button>

                {nextLesson.meetUrl || nextLesson.miroBoardUrl ? (
                  <div className="flex shrink-0 items-center gap-1.5">
                    {nextLesson.meetUrl ? (
                      <Button
                        asChild
                        variant={isImminent ? "default" : "outline"}
                        size="sm"
                        className={cn(
                          "h-8 px-2.5 text-xs",
                          isImminent
                            ? "bg-emerald-600 text-white hover:bg-emerald-500"
                            : "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300",
                        )}
                      >
                        <a
                          href={nextLesson.meetUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Video className="mr-1 h-3.5 w-3.5" />
                          Meet
                        </a>
                      </Button>
                    ) : null}
                    {nextLesson.miroBoardUrl ? (
                      <Button
                        asChild
                        variant="outline"
                        size="sm"
                        className="h-8 border-amber-500/35 bg-amber-500/10 px-2.5 text-xs text-amber-700 hover:bg-amber-500/20 dark:text-amber-300"
                      >
                        <a
                          href={nextLesson.miroBoardUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Presentation className="mr-1 h-3.5 w-3.5" />
                          Miro
                        </a>
                      </Button>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : (
              <div>
                <p className="text-base font-semibold text-foreground">
                  All caught up
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {todayCompletedCount > 0
                    ? `${todayCompletedCount} completed today · No more upcoming lessons in the next 7 days`
                    : "No upcoming lessons scheduled in the next 7 days"}
                </p>
              </div>
            )}
          </div>

          {/* Today's Lessons Strip */}
          <div className="space-y-2 border-t border-border/60 pt-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Today&apos;s schedule
              </span>
              <span className="text-[11px] text-muted-foreground tabular-nums">
                {todaysLessons.length === 0
                  ? "Free day"
                  : `${todayCompletedCount} done · ${todayPlannedCount} left`}
              </span>
            </div>

            {todaysLessons.length === 0 ? (
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="flex w-full items-center justify-between rounded-lg border border-dashed border-border/60 px-3 py-2 text-left text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-foreground"
              >
                <span>No lessons booked for today</span>
                <span className="font-medium text-primary">+ Schedule</span>
              </button>
            ) : (
              <div className="space-y-1.5">
                {todaysLessons.map((lesson) => (
                  <div
                    key={lesson.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setActiveLessonId(lesson.id)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        setActiveLessonId(lesson.id);
                      }
                    }}
                    className={cn(
                      "flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-border/55 bg-background/50 px-2.5 py-2 text-left transition-colors hover:bg-accent/35",
                      lesson.status === "cancelled" && "opacity-65",
                    )}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-2">
                      <span
                        aria-hidden="true"
                        className={cn(
                          "h-2 w-2 shrink-0 rounded-full",
                          getStatusDotClass(lesson.status),
                        )}
                      />
                      <span className="shrink-0 text-xs font-semibold tabular-nums text-foreground">
                        {formatLessonTimeRange(
                          lesson.startTime,
                          lesson.endTime,
                        )}
                      </span>
                      <span
                        className={cn(
                          "truncate text-xs font-medium text-foreground/90",
                          lesson.status === "cancelled" && "line-through",
                        )}
                      >
                        {lesson.participantName}
                      </span>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      {lesson.meetUrl && lesson.status === "planned" ? (
                        <Button
                          asChild
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-[11px] text-emerald-600 hover:bg-emerald-500/15 hover:text-emerald-500 dark:text-emerald-400"
                        >
                          <a
                            href={lesson.meetUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(event) => event.stopPropagation()}
                          >
                            <Video className="mr-1 h-3 w-3" />
                            Meet
                          </a>
                        </Button>
                      ) : null}
                      <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/70" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-border/60 pt-2.5">
            <Link
              href="/lessons"
              prefetch={false}
              className="inline-flex w-full items-center justify-between text-xs font-medium text-primary hover:underline"
            >
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="h-3.5 w-3.5" />
                Open weekly schedule
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </CardContent>
      </Card>

      {/* 3. Attention Alerts Stack */}
      {hasAttentionAlerts ? (
        <div className="space-y-2">
          {lowBalanceStudents.length > 0 ? (
            <Link
              href="/lessons/balance"
              prefetch={false}
              className="block rounded-xl border border-amber-500/40 bg-amber-500/[0.06] px-3.5 py-2.5 transition-colors hover:bg-amber-500/[0.1]"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" />
                  <span className="text-xs font-semibold text-foreground">
                    Low Balance Alerts
                  </span>
                  <Badge variant="destructive" className="h-5 px-1.5 text-[10px]">
                    {lowBalanceStudents.length}
                  </Badge>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-600 dark:text-amber-300">
                  Manage
                  <ChevronRight className="h-3.5 w-3.5" />
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {lowBalanceStudents.slice(0, 2).map((student) => (
                  <Badge
                    key={student.participantId}
                    variant="outline"
                    className="max-w-full border-amber-500/35 bg-background/70 px-2 py-0.5 text-[11px] font-medium"
                  >
                    <span className="truncate">{student.participantName}</span>
                    <span className="mx-1 text-muted-foreground">·</span>
                    <span className="tabular-nums text-amber-500">
                      {formatLessonCurrency(student.balanceCents)} (
                      {student.lessonsLeft ?? 0} left)
                    </span>
                  </Badge>
                ))}
                {lowBalanceStudents.length > 2 ? (
                  <Badge
                    variant="outline"
                    className="border-amber-500/35 bg-background/70 px-2 py-0.5 text-[11px] text-amber-500"
                  >
                    +{lowBalanceStudents.length - 2}
                  </Badge>
                ) : null}
              </div>
            </Link>
          ) : null}

          {unapprovedTranscriptLessonsCount > 0 ? (
            <Link
              href="/lessons/transcripts"
              prefetch={false}
              className="flex items-center justify-between gap-2 rounded-xl border border-amber-500/35 bg-card/75 px-3.5 py-2.5 transition-colors hover:bg-accent/35"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-amber-500/15 text-amber-500">
                  <FileText className="h-3.5 w-3.5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-foreground">
                    Approve Transcripts
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {unapprovedTranscriptLessonsCount} lesson
                    {unapprovedTranscriptLessonsCount === 1 ? "" : "s"} pending
                    approval
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <Badge
                  variant="secondary"
                  className="h-5 px-1.5 text-[11px] font-semibold tabular-nums"
                >
                  {unapprovedTranscriptLessonsCount}
                </Badge>
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </div>
            </Link>
          ) : null}
        </div>
      ) : (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/[0.06] px-3.5 py-2 text-xs text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>All balances &amp; transcripts up to date</span>
        </div>
      )}

      {/* 4. Compact 2-Column Mini KPI Strip */}
      <div className="grid grid-cols-2 gap-2.5">
        <Card className="border-border/70 bg-card/70 shadow-xs">
          <CardContent className="p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Homework
              </span>
              <div className="flex h-6 w-6 items-center justify-center rounded-md bg-emerald-500/10 text-emerald-400">
                <Activity className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="mt-1.5 text-xl font-bold tabular-nums">
              {totalHomeworkExercises}
            </div>
            <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
              {overallHomeworkAvg !== null
                ? `Avg ${overallHomeworkAvg}% · ${studentsWithRecentPractice} active`
                : `${studentsWithRecentPractice} active recently`}
            </p>
          </CardContent>
        </Card>

        <Link href="/students" prefetch={false} className="block">
          <Card className="h-full border-border/70 bg-card/70 shadow-xs transition-colors hover:bg-accent/25">
            <CardContent className="p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  Students
                </span>
                <div className="flex h-6 w-6 items-center justify-center rounded-md bg-sky-500/10 text-sky-400">
                  <GraduationCap className="h-3.5 w-3.5" />
                </div>
              </div>
              <div className="mt-1.5 flex items-baseline justify-between gap-1">
                <span className="text-xl font-bold tabular-nums">
                  {totalStudents}
                </span>
                <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
              </div>
              <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                {studentsWithRecentPractice}/{totalStudents} practiced
              </p>
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* 5. Compact 2x2 Quick Actions Grid */}
      <div className="grid grid-cols-2 gap-2">
        {quickActions.map((action) => {
          const Icon = action.icon;

          return (
            <Link
              key={action.href}
              href={action.href}
              prefetch={false}
              className="flex h-14 items-center gap-2.5 rounded-xl border border-border/70 bg-card/70 px-3 shadow-xs transition-colors hover:bg-accent/35"
            >
              <div
                className={cn(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                  action.iconClassName,
                )}
              >
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-foreground">
                  {action.label}
                </p>
                <p className="truncate text-[10px] text-muted-foreground">
                  {action.sublabel}
                </p>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Quick Action Sheet for Next Up / Today's Lesson */}
      <Sheet
        open={Boolean(activeLesson)}
        onOpenChange={(open) => {
          if (!open) {
            setActiveLessonId(null);
          }
        }}
      >
        <SheetContent
          side="bottom"
          className="max-h-[85dvh] gap-0 overflow-y-auto rounded-t-2xl px-4 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))]"
        >
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-muted-foreground/30" />

          {activeLesson ? (
            <div className="space-y-4">
              <SheetHeader className="p-0 text-left">
                <div className="flex flex-wrap items-center gap-2 pr-8">
                  <SheetTitle className="text-lg font-semibold">
                    {activeLesson.participantName}
                  </SheetTitle>
                  <Badge
                    variant="outline"
                    className={getLessonStatusBadgeClassName(
                      activeLesson.status,
                    )}
                  >
                    {getLessonStatusLabel(activeLesson.status)}
                  </Badge>
                </div>
                <SheetDescription className="text-left">
                  {formatLessonDayLabel(activeLesson.lessonDate)} ·{" "}
                  {formatLessonTimeRange(
                    activeLesson.startTime,
                    activeLesson.endTime,
                  )}{" "}
                  · {formatLessonCurrency(activeLesson.priceCents)}
                  {getLessonDisplayTitle(activeLesson.title) !==
                  "General Lesson"
                    ? ` · ${getLessonDisplayTitle(activeLesson.title)}`
                    : ""}
                </SheetDescription>
              </SheetHeader>

              <div className="space-y-2.5">
                <div
                  className={cn(
                    "grid gap-2",
                    activeLesson.meetUrl ? "grid-cols-2" : "grid-cols-1",
                  )}
                >
                  {activeLesson.meetUrl ? (
                    <Button
                      asChild
                      className="h-11 justify-center gap-2 bg-emerald-600 text-white hover:bg-emerald-500"
                    >
                      <a
                        href={activeLesson.meetUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Video className="h-4 w-4" />
                        <span>Join</span>
                      </a>
                    </Button>
                  ) : null}

                  <Button
                    type="button"
                    variant="outline"
                    className="h-11 justify-center gap-2"
                    onClick={() => {
                      const target = activeLesson;
                      setActiveLessonId(null);
                      setPendingReschedule({
                        lesson: target,
                        targetDate: target.lessonDate,
                      });
                    }}
                  >
                    <CalendarClock className="h-4 w-4 text-primary" />
                    <span>Reschedule</span>
                  </Button>
                </div>

                {activeLesson.miroBoardUrl ? (
                  <Button
                    asChild
                    variant="outline"
                    className="h-11 w-full justify-between border-amber-500/35 bg-amber-500/10 text-amber-800 hover:bg-amber-500/20 dark:text-amber-300"
                  >
                    <a
                      href={activeLesson.miroBoardUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <span className="inline-flex items-center gap-2 font-medium">
                        <Presentation className="h-4 w-4" />
                        Open Miro Board
                      </span>
                      <ExternalLink className="h-4 w-4 opacity-80" />
                    </a>
                  </Button>
                ) : null}

                <Button
                  asChild
                  variant="ghost"
                  className="h-10 w-full justify-between text-primary"
                >
                  <Link href="/lessons" prefetch={false}>
                    <span>Open in Weekly Schedule</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </div>
          ) : null}
        </SheetContent>
      </Sheet>

      <CreateLessonDialog
        students={connectedStudents}
        defaultLessonDate={todayIso}
        open={createOpen}
        onOpenChange={setCreateOpen}
        showTrigger={false}
      />

      <RescheduleLessonDialog
        key={`dashboard-reschedule-${pendingReschedule?.lesson.id ?? "none"}-${pendingReschedule?.targetDate ?? "none"}`}
        lesson={pendingReschedule?.lesson ?? null}
        targetDate={pendingReschedule?.targetDate ?? null}
        open={Boolean(pendingReschedule)}
        onOpenChange={(open) => {
          if (!open) {
            setPendingReschedule(null);
          }
        }}
        onRescheduled={(updatedLesson) => {
          const previous = pendingReschedule?.lesson;
          setLessonOverrides((prev) => ({
            ...prev,
            [updatedLesson.id]: {
              ...(previous ?? {}),
              ...updatedLesson,
            },
          }));
        }}
      />
    </div>
  );
}
