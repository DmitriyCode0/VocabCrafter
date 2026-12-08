"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  Clock3,
  ExternalLink,
  Globe,
  Presentation,
  Ticket,
  TrendingUp,
  UserCheck,
  Users,
  Video,
} from "lucide-react";
import { CreateLessonDialog } from "@/components/lessons/create-lesson-dialog";
import { GoogleCalendarSyncCard } from "@/components/lessons/google-calendar-sync-card";
import { LessonsPageHeader } from "@/components/lessons/lessons-page-header";
import { LessonsSectionTabs } from "@/components/lessons/lessons-section-tabs";
import { MobileWeeklyLessonsView } from "@/components/lessons/mobile-weekly-lessons-view";
import { MonthlyLessonsCalendar } from "@/components/lessons/monthly-lessons-calendar";
import { useClientTimeZone } from "@/components/providers/timezone-cookie-sync";
import {
  getShortTimeZoneLabel,
  projectLessonToTimeZone,
} from "@/lib/lesson-timezone";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  formatLessonCurrency,
  formatLessonMonthParam,
  formatLessonTimeRange,
  getLessonMonthRange,
  getLessonTimingInfo,
  isLessonUpcomingOrLive,
  normalizeLessonMonthParam,
  toLocalIsoDate,
  type LessonBalanceSummaryItem,
  type LessonStudentOption,
  type MonthlyLessonItem,
} from "@/lib/lessons";
import {
  useAutoCompleteFinishedLessons,
  useClientNow,
} from "@/components/dashboard/tutor-next-up-cards";
import type { Role } from "@/types/roles";

function formatShortDate(isoDate: string) {
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
  }).format(parsed);
}

function formatPaymentDate(isoString: string): string | null {
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return null;
  const includeYear = parsed.getFullYear() !== new Date().getFullYear();
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    ...(includeYear ? { year: "numeric" } : {}),
  }).format(parsed);
}

interface GoogleCalendarConnectionStatus {
  googleEmail: string | null;
  calendarId: string;
  connectedAt: string;
  lastSyncedAt: string | null;
  lastSyncError: string | null;
  hasTranscriptScope?: boolean;
}

interface LessonsScheduleClientProps {
  role: Role;
  initialMonthParam: string;
  title: string;
  description: string;
  previousLabel: string;
  nextLabel: string;
  allLessons: MonthlyLessonItem[];
  connectedStudents?: LessonStudentOption[];
  googleCalendarAvailable?: boolean;
  googleCalendarConnection?: GoogleCalendarConnectionStatus | null;
  studentTutorCount?: number;
  studentBalanceSummaries?: LessonBalanceSummaryItem[];
}

export function LessonsScheduleClient({
  role,
  initialMonthParam,
  title,
  description,
  previousLabel,
  nextLabel,
  allLessons,
  connectedStudents = [],
  googleCalendarAvailable = false,
  googleCalendarConnection = null,
  studentTutorCount = 0,
  studentBalanceSummaries = [],
}: LessonsScheduleClientProps) {
  const [monthParam, setMonthParam] = useState(initialMonthParam);
  const [lessonsState, setLessonsState] =
    useState<MonthlyLessonItem[]>(allLessons);
  const clientNow = useClientNow();
  const clientTimeZone = useClientTimeZone();

  const localizedLessons = useMemo(() => {
    if (!clientTimeZone) {
      return lessonsState;
    }

    return lessonsState.map((lesson) => {
      if (!lesson.startAt) return lesson;
      const projected = projectLessonToTimeZone(lesson, clientTimeZone);
      return {
        ...lesson,
        lessonDate: projected.lessonDate,
        startTime: projected.startTime,
        endTime: projected.endTime,
      };
    });
  }, [lessonsState, clientTimeZone]);

  useAutoCompleteFinishedLessons(
    role === "student" ? [] : localizedLessons,
    role === "student" ? null : clientNow,
    (completedIds) => {
      const completedSet = new Set(completedIds);
      setLessonsState((prev) =>
        prev.map((item) =>
          completedSet.has(item.id)
            ? { ...item, status: "completed" as const }
            : item,
        ),
      );
    },
  );

  useEffect(() => {
    setMonthParam(initialMonthParam);
  }, [initialMonthParam]);

  useEffect(() => {
    setLessonsState(allLessons);
  }, [allLessons]);

  const monthDate = useMemo(
    () => normalizeLessonMonthParam(monthParam),
    [monthParam],
  );

  const monthLessons = useMemo(() => {
    const { startIsoDate, endIsoDate } = getLessonMonthRange(monthDate);
    return localizedLessons.filter(
      (lesson) =>
        lesson.lessonDate >= startIsoDate && lesson.lessonDate <= endIsoDate,
    );
  }, [localizedLessons, monthDate]);

  const tutorMetrics = useMemo(() => {
    const refNow = clientNow;
    const refDate = refNow ?? new Date();
    const todayIso = toLocalIsoDate(refDate);
    const tomorrowIso = toLocalIsoDate(
      new Date(
        refDate.getFullYear(),
        refDate.getMonth(),
        refDate.getDate() + 1,
      ),
    );
    const completed = monthLessons.filter((l) => l.status === "completed");
    const planned = monthLessons.filter((l) => l.status === "planned");
    const cancelled = monthLessons.filter((l) => l.status === "cancelled");

    const earnedCents = completed.reduce((sum, l) => sum + l.priceCents, 0);
    const plannedCents = planned.reduce((sum, l) => sum + l.priceCents, 0);

    const todayCompletedCount = localizedLessons.filter(
      (l) => l.lessonDate === todayIso && l.status === "completed",
    ).length;

    const nextUpcoming = localizedLessons.find((l) =>
      refNow
        ? isLessonUpcomingOrLive(l, refNow)
        : l.lessonDate >= todayIso && l.status === "planned",
    );
    const nextUpcomingTiming =
      nextUpcoming && refNow
        ? getLessonTimingInfo(nextUpcoming, refNow)
        : null;

    const scheduledStudentIds = new Set(
      monthLessons
        .filter((l) => l.status !== "cancelled" && l.studentId)
        .map((l) => l.studentId as string),
    );

    return {
      todayIso,
      tomorrowIso,
      activeCount: completed.length + planned.length,
      completedCount: completed.length,
      plannedCount: planned.length,
      cancelledCount: cancelled.length,
      earnedCents,
      plannedCents,
      todayCompletedCount,
      nextUpcoming,
      nextUpcomingTiming,
      scheduledStudentsCount: scheduledStudentIds.size,
    };
  }, [localizedLessons, monthLessons, clientNow]);

  const timeZoneShortLabel = clientTimeZone
    ? getShortTimeZoneLabel(clientNow ?? new Date(), clientTimeZone)
    : null;

  const studentMetrics = useMemo(() => {
    const activeBalances = studentBalanceSummaries.filter((s) => !s.archivedAt);
    const configuredBalances = activeBalances.filter(
      (s): s is LessonBalanceSummaryItem & { lessonsLeft: number } =>
        s.lessonsLeft !== null,
    );
    const totalBalanceCents = activeBalances.reduce(
      (sum, s) => sum + s.balanceCents,
      0,
    );
    const totalLessonsLeft =
      configuredBalances.length > 0
        ? configuredBalances.reduce((sum, s) => sum + s.lessonsLeft, 0)
        : null;

    const hasNegativeBalance =
      totalLessonsLeft !== null && totalLessonsLeft < 0;
    const isZeroOrOverdue = totalLessonsLeft !== null && totalLessonsLeft <= 0;
    const isLowBalance = totalLessonsLeft !== null && totalLessonsLeft === 1;
    const isCovered = totalLessonsLeft !== null && totalLessonsLeft >= 2;

    const balancesWithMiro = studentBalanceSummaries.filter(
      (s): s is LessonBalanceSummaryItem & { miroBoardUrl: string } =>
        typeof s.miroBoardUrl === "string" && s.miroBoardUrl.trim().length > 0,
    );
    const nextTutorId = tutorMetrics.nextUpcoming?.tutorId;
    const matchedMiro = nextTutorId
      ? balancesWithMiro.find((s) => s.participantId === nextTutorId)
      : undefined;
    const nextMiroBoardUrl =
      matchedMiro?.miroBoardUrl ??
      balancesWithMiro.find((s) => !s.archivedAt)?.miroBoardUrl ??
      balancesWithMiro[0]?.miroBoardUrl ??
      null;

    const primaryTutorName =
      activeBalances.length === 1 ? activeBalances[0].participantName : null;

    let lastPaymentAt: string | null = null;
    let lastPaymentTimestamp = -Infinity;
    for (const balance of activeBalances) {
      for (const entry of balance.historyEntries) {
        if (entry.type !== "payment") continue;
        const ts = Date.parse(entry.occurredAt);
        if (!Number.isNaN(ts) && ts > lastPaymentTimestamp) {
          lastPaymentTimestamp = ts;
          lastPaymentAt = entry.occurredAt;
        }
      }
    }
    const lastPaymentLabel = lastPaymentAt
      ? formatPaymentDate(lastPaymentAt)
      : null;

    return {
      activeBalances,
      totalBalanceCents,
      totalLessonsLeft,
      hasNegativeBalance,
      isZeroOrOverdue,
      isLowBalance,
      isCovered,
      nextMiroBoardUrl,
      primaryTutorName,
      lastPaymentLabel,
    };
  }, [studentBalanceSummaries, tutorMetrics.nextUpcoming]);

  function handleLessonUpdated(updatedLesson: MonthlyLessonItem) {
    setLessonsState((prev) =>
      prev.map((item) => (item.id === updatedLesson.id ? updatedLesson : item)),
    );
  }

  function handleLessonDeleted(lessonId: string) {
    setLessonsState((prev) => prev.filter((item) => item.id !== lessonId));
  }

  function handleVisibleMonthChange(nextParam: string) {
    if (nextParam === monthParam) {
      return;
    }

    setMonthParam(nextParam);

    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", `/lessons?month=${nextParam}`);
    }
  }

  function handleStepMonth(offset: number) {
    const nextDate = new Date(
      monthDate.getFullYear(),
      monthDate.getMonth() + offset,
      1,
    );
    const nextParam = formatLessonMonthParam(nextDate);
    setMonthParam(nextParam);

    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", `/lessons?month=${nextParam}`);
    }
  }

  function handleJumpToToday() {
    const nextParam = formatLessonMonthParam(new Date());
    setMonthParam(nextParam);

    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", `/lessons?month=${nextParam}`);
    }
  }

  const scheduleHref = `/lessons?month=${monthParam}`;
  const connectHref = `/api/google-calendar/connect?next=${encodeURIComponent(scheduleHref)}`;

  const isNextLive = tutorMetrics.nextUpcomingTiming?.state === "live";
  const isNextImminent =
    isNextLive ||
    (tutorMetrics.nextUpcomingTiming?.state === "soon" &&
      tutorMetrics.nextUpcomingTiming.minutesUntilStart !== null &&
      tutorMetrics.nextUpcomingTiming.minutesUntilStart <= 15);

  return (
    <div className={role === "student" ? "space-y-5" : "md:space-y-5"}>
      <div className={cn(role !== "student" && "hidden md:block")}>
        <LessonsPageHeader
          role={role}
          currentSection="schedule"
          title={title}
          description={description}
          scheduleHref={scheduleHref}
          actions={
            role !== "student" ? (
              <CreateLessonDialog students={connectedStudents} />
            ) : clientTimeZone ? (
              <div className="inline-flex items-center gap-1.5 rounded-lg border border-border/70 bg-card/70 px-2.5 py-1.5 text-xs text-muted-foreground shadow-xs">
                <Globe className="h-3.5 w-3.5 shrink-0 text-primary/80" />
                <span className="font-medium text-foreground/90">
                  {clientTimeZone}
                </span>
                {timeZoneShortLabel ? (
                  <span className="tabular-nums text-muted-foreground">
                    ({timeZoneShortLabel})
                  </span>
                ) : null}
              </div>
            ) : undefined
          }
        />
      </div>

      {role !== "student" && clientTimeZone ? (
        <div className="hidden items-center gap-1.5 text-xs text-muted-foreground md:flex">
          <Globe className="h-3.5 w-3.5 shrink-0" />
          <span>
            Times shown in your local timezone: {clientTimeZone}
            {timeZoneShortLabel ? ` (${timeZoneShortLabel})` : ""}
          </span>
        </div>
      ) : null}

      {role === "student" ? (
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Card
              className={cn(
                "border-border/70 bg-card/70 shadow-xs transition-colors",
                isNextLive && "border-emerald-500/45 bg-emerald-500/[0.05]",
              )}
            >
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <div className="flex min-w-0 items-center gap-2">
                  <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Next Lesson
                  </CardTitle>
                  {isNextLive ? (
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
                  ) : tutorMetrics.nextUpcomingTiming?.state === "soon" &&
                    tutorMetrics.nextUpcomingTiming.minutesUntilStart !==
                      null ? (
                    <Badge
                      variant="outline"
                      className="h-5 border-amber-500/40 bg-amber-500/15 px-1.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300"
                    >
                      In {tutorMetrics.nextUpcomingTiming.minutesUntilStart}m
                    </Badge>
                  ) : null}
                </div>
                <div
                  className={cn(
                    "flex h-7 w-7 shrink-0 items-center justify-center rounded-md",
                    isNextLive
                      ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                      : "bg-primary/10 text-primary",
                  )}
                >
                  <Clock3 className="h-3.5 w-3.5" />
                </div>
              </CardHeader>
              <CardContent>
                {tutorMetrics.nextUpcoming ? (
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate text-base font-semibold">
                        {tutorMetrics.nextUpcoming.participantName}
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                        {tutorMetrics.nextUpcoming.lessonDate ===
                        tutorMetrics.todayIso
                          ? "Today"
                          : tutorMetrics.nextUpcoming.lessonDate ===
                              tutorMetrics.tomorrowIso
                            ? "Tomorrow"
                            : formatShortDate(
                                tutorMetrics.nextUpcoming.lessonDate,
                              )}{" "}
                        ·{" "}
                        {formatLessonTimeRange(
                          tutorMetrics.nextUpcoming.startTime,
                          tutorMetrics.nextUpcoming.endTime,
                        )}
                      </p>
                    </div>
                    {tutorMetrics.nextUpcoming.meetUrl ||
                    studentMetrics.nextMiroBoardUrl ? (
                      <div className="flex w-[98px] shrink-0 flex-col gap-1.5">
                        {tutorMetrics.nextUpcoming.meetUrl ? (
                          <Button
                            asChild
                            variant={isNextImminent ? "default" : "outline"}
                            size="sm"
                            className={cn(
                              "h-7 w-full px-2.5 text-xs",
                              isNextImminent
                                ? "bg-emerald-600 text-white hover:bg-emerald-500"
                                : "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300",
                            )}
                          >
                            <a
                              href={tutorMetrics.nextUpcoming.meetUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex w-full items-center justify-between gap-1.5"
                            >
                              <span className="inline-flex items-center gap-1.5">
                                <Video className="h-3.5 w-3.5 shrink-0" />
                                Meet
                              </span>
                              <ExternalLink className="h-2.5 w-2.5 shrink-0 opacity-70" />
                            </a>
                          </Button>
                        ) : null}
                        {studentMetrics.nextMiroBoardUrl ? (
                          <Button
                            asChild
                            variant="outline"
                            size="sm"
                            className="h-7 w-full border-amber-500/35 bg-amber-500/10 px-2.5 text-xs text-amber-800 hover:bg-amber-500/20 dark:text-amber-300"
                          >
                            <a
                              href={studentMetrics.nextMiroBoardUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex w-full items-center justify-between gap-1.5"
                            >
                              <span className="inline-flex items-center gap-1.5">
                                <Presentation className="h-3.5 w-3.5 shrink-0" />
                                Miro
                              </span>
                              <ExternalLink className="h-2.5 w-2.5 shrink-0 opacity-70" />
                            </a>
                          </Button>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-base font-semibold">
                        No upcoming lessons
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Your tutor will schedule your next session soon.
                      </p>
                    </div>
                    {studentMetrics.nextMiroBoardUrl ? (
                      <div className="flex w-[98px] shrink-0 flex-col gap-1.5">
                        <Button
                          asChild
                          variant="outline"
                          size="sm"
                          className="h-7 w-full border-amber-500/35 bg-amber-500/10 px-2.5 text-xs text-amber-800 hover:bg-amber-500/20 dark:text-amber-300"
                        >
                          <a
                            href={studentMetrics.nextMiroBoardUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex w-full items-center justify-between gap-1.5"
                          >
                            <span className="inline-flex items-center gap-1.5">
                              <Presentation className="h-3.5 w-3.5 shrink-0" />
                              Miro
                            </span>
                            <ExternalLink className="h-2.5 w-2.5 shrink-0 opacity-70" />
                          </a>
                        </Button>
                      </div>
                    ) : null}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="border-border/70 bg-card/70 shadow-xs">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Month Sessions
                </CardTitle>
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                  <CalendarDays className="h-3.5 w-3.5" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold tabular-nums">
                  {tutorMetrics.activeCount}
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {tutorMetrics.completedCount} completed ·{" "}
                  {tutorMetrics.plannedCount} planned
                  {tutorMetrics.cancelledCount > 0
                    ? ` · ${tutorMetrics.cancelledCount} cancelled`
                    : ""}
                </p>
              </CardContent>
            </Card>

            <Card
              className={cn(
                "border-border/70 bg-card/70 shadow-xs",
                studentMetrics.isZeroOrOverdue &&
                  "border-rose-500/40 bg-rose-500/[0.06]",
                studentMetrics.isLowBalance &&
                  "border-amber-500/40 bg-amber-500/[0.06]",
              )}
            >
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <div className="flex min-w-0 items-center gap-2">
                  <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Lesson Balance
                  </CardTitle>
                  {studentMetrics.hasNegativeBalance ? (
                    <Badge
                      variant="outline"
                      className="h-5 border-rose-500/30 bg-rose-500/10 px-1.5 text-[10px] font-semibold text-rose-600 dark:text-rose-300"
                    >
                      Payment due
                    </Badge>
                  ) : studentMetrics.totalLessonsLeft === 0 ? (
                    <Badge
                      variant="outline"
                      className="h-5 border-rose-500/30 bg-rose-500/10 px-1.5 text-[10px] font-semibold text-rose-600 dark:text-rose-300"
                    >
                      Empty
                    </Badge>
                  ) : studentMetrics.isLowBalance ? (
                    <Badge
                      variant="outline"
                      className="h-5 border-amber-500/30 bg-amber-500/10 px-1.5 text-[10px] font-semibold text-amber-600 dark:text-amber-300"
                    >
                      Low balance
                    </Badge>
                  ) : studentMetrics.isCovered ? (
                    <Badge
                      variant="outline"
                      className="h-5 border-emerald-500/30 bg-emerald-500/10 px-1.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-300"
                    >
                      Covered
                    </Badge>
                  ) : null}
                </div>
                <div
                  className={cn(
                    "flex h-7 w-7 shrink-0 items-center justify-center rounded-md",
                    studentMetrics.isZeroOrOverdue
                      ? "bg-rose-500/15 text-rose-500"
                      : studentMetrics.isLowBalance
                        ? "bg-amber-500/15 text-amber-500"
                        : studentMetrics.isCovered
                          ? "bg-emerald-500/15 text-emerald-500"
                          : "bg-primary/10 text-primary",
                  )}
                >
                  <Ticket className="h-3.5 w-3.5" />
                </div>
              </CardHeader>
              <CardContent>
                {studentMetrics.totalLessonsLeft !== null ? (
                  <div className="flex items-baseline gap-1.5">
                    <span
                      className={cn(
                        "text-2xl font-bold tabular-nums",
                        studentMetrics.isZeroOrOverdue && "text-rose-400",
                        studentMetrics.isLowBalance && "text-amber-400",
                      )}
                    >
                      {studentMetrics.totalLessonsLeft}
                    </span>
                    <span className="text-xs font-medium text-muted-foreground">
                      {studentMetrics.totalLessonsLeft < 0
                        ? "overdue"
                        : Math.abs(studentMetrics.totalLessonsLeft) === 1
                          ? "lesson left"
                          : "lessons left"}
                    </span>
                  </div>
                ) : (
                  <div className="text-2xl font-bold tabular-nums">
                    {formatLessonCurrency(studentMetrics.totalBalanceCents)}
                  </div>
                )}
                <div className="mt-1 flex items-center justify-between gap-2 text-xs text-muted-foreground tabular-nums">
                  <span className="truncate">
                    {studentMetrics.totalLessonsLeft !== null
                      ? `Balance: ${formatLessonCurrency(studentMetrics.totalBalanceCents)}`
                      : "No lesson price configured yet"}
                  </span>
                  {studentMetrics.lastPaymentLabel ? (
                    <span className="shrink-0">
                      Last paid {studentMetrics.lastPaymentLabel}
                    </span>
                  ) : null}
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/70 bg-card/70 shadow-xs">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Connected Tutors
                </CardTitle>
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-sky-500/10 text-sky-400">
                  <UserCheck className="h-3.5 w-3.5" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold tabular-nums">
                  {studentTutorCount}
                </div>
                <p className="mt-1 truncate text-xs text-muted-foreground">
                  {studentMetrics.primaryTutorName ??
                    (studentTutorCount > 0
                      ? "Active tutors scheduling your lessons"
                      : "No tutors connected yet")}
                </p>
              </CardContent>
            </Card>
          </div>

          <MonthlyLessonsCalendar
            month={monthDate}
            lessons={monthLessons}
            emptyMessage="No lessons are scheduled in this month yet. Your tutor will add them here."
            onStepMonth={handleStepMonth}
            onJumpToToday={handleJumpToToday}
            previousLabel={previousLabel}
            nextLabel={nextLabel}
          />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="hidden gap-3 md:grid md:grid-cols-2 xl:grid-cols-4">
            <Card className="border-border/70 bg-card/70 shadow-xs">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Month Sessions
                </CardTitle>
                <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10 text-primary">
                  <CalendarDays className="h-3.5 w-3.5" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold tabular-nums">
                  {tutorMetrics.activeCount}
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {tutorMetrics.completedCount} completed ·{" "}
                  {tutorMetrics.plannedCount} planned
                  {tutorMetrics.cancelledCount > 0
                    ? ` · ${tutorMetrics.cancelledCount} cancelled`
                    : ""}
                </p>
              </CardContent>
            </Card>

            <Card className="border-border/70 bg-card/70 shadow-xs">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <div className="flex items-center gap-2">
                  <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Today &amp; Next Up
                  </CardTitle>
                  {tutorMetrics.nextUpcomingTiming?.state === "live" ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 rounded-full bg-emerald-500"
                      />
                      Now
                    </span>
                  ) : tutorMetrics.nextUpcomingTiming?.state === "soon" &&
                    tutorMetrics.nextUpcomingTiming.minutesUntilStart !== null ? (
                    <span className="inline-flex items-center rounded-full border border-amber-500/40 bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                      In {tutorMetrics.nextUpcomingTiming.minutesUntilStart}m
                    </span>
                  ) : null}
                </div>
                <div className="flex h-7 w-7 items-center justify-center rounded-md bg-sky-500/10 text-sky-400">
                  <Clock3 className="h-3.5 w-3.5" />
                </div>
              </CardHeader>
              <CardContent>
                {tutorMetrics.nextUpcoming ? (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-base font-semibold">
                        {tutorMetrics.nextUpcoming.participantName}
                      </span>
                      {tutorMetrics.nextUpcoming.meetUrl ? (
                        <Button
                          asChild
                          variant="outline"
                          size="sm"
                          className="h-6 shrink-0 border-emerald-500/30 bg-emerald-500/10 px-2 text-[11px] text-emerald-400 hover:bg-emerald-500/20 hover:text-emerald-300"
                        >
                          <a
                            href={tutorMetrics.nextUpcoming.meetUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <Video className="mr-1 h-3 w-3" />
                            Meet
                          </a>
                        </Button>
                      ) : null}
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                      {tutorMetrics.nextUpcoming.lessonDate ===
                      tutorMetrics.todayIso
                        ? "Today"
                        : tutorMetrics.nextUpcoming.lessonDate ===
                            tutorMetrics.tomorrowIso
                          ? "Tomorrow"
                          : formatShortDate(
                              tutorMetrics.nextUpcoming.lessonDate,
                            )}{" "}
                      ·{" "}
                      {formatLessonTimeRange(
                        tutorMetrics.nextUpcoming.startTime,
                        tutorMetrics.nextUpcoming.endTime,
                      )}
                    </p>
                  </>
                ) : (
                  <>
                    <div className="text-base font-semibold">All caught up</div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {tutorMetrics.todayCompletedCount} completed today · No
                      upcoming sessions
                    </p>
                  </>
                )}
              </CardContent>
            </Card>

            <Card className="border-border/70 bg-card/70 shadow-xs">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Monthly Revenue
                </CardTitle>
                <div className="flex h-7 w-7 items-center justify-center rounded-md bg-emerald-500/10 text-emerald-400">
                  <TrendingUp className="h-3.5 w-3.5" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold tabular-nums text-emerald-400">
                  {formatLessonCurrency(tutorMetrics.earnedCents)}
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {tutorMetrics.plannedCents > 0
                    ? `+ ${formatLessonCurrency(tutorMetrics.plannedCents)} scheduled`
                    : "From completed sessions"}
                </p>
              </CardContent>
            </Card>

            <Card className="border-border/70 bg-card/70 shadow-xs">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Active Students
                </CardTitle>
                <div className="flex h-7 w-7 items-center justify-center rounded-md bg-amber-500/10 text-amber-400">
                  <Users className="h-3.5 w-3.5" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold tabular-nums">
                  {connectedStudents.length}
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {tutorMetrics.scheduledStudentsCount} scheduled this month
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="hidden md:block">
            <GoogleCalendarSyncCard
              available={googleCalendarAvailable}
              connectHref={connectHref}
              connection={googleCalendarConnection}
            />
          </div>

          <div className="-mx-4 -mt-4 md:hidden">
            <MobileWeeklyLessonsView
              lessons={localizedLessons}
              referenceMonth={monthDate}
              todayIso={tutorMetrics.todayIso}
              timeZoneShortLabel={timeZoneShortLabel}
              canManageLessons
              studentOptions={connectedStudents}
              onLessonUpdated={handleLessonUpdated}
              onLessonDeleted={handleLessonDeleted}
              onVisibleMonthChange={handleVisibleMonthChange}
              headerTabs={
                <LessonsSectionTabs
                  role={role}
                  currentSection="schedule"
                  scheduleHref={scheduleHref}
                />
              }
              googleCalendarSync={{
                available: googleCalendarAvailable,
                connectHref,
                connection: googleCalendarConnection,
              }}
            />
          </div>

          <div className="hidden md:block">
            <MonthlyLessonsCalendar
              month={monthDate}
              lessons={monthLessons}
              showDailyEarnings
              emptyMessage={
                connectedStudents.length > 0
                  ? "No lessons scheduled in this month yet. Add a one-time lesson or one for a connected student."
                  : "No lessons scheduled in this month yet. Add a one-time lesson or connect a student."
              }
              canManageLessons
              studentOptions={connectedStudents}
              onStepMonth={handleStepMonth}
              onJumpToToday={handleJumpToToday}
              previousLabel={previousLabel}
              nextLabel={nextLabel}
              onLessonUpdated={handleLessonUpdated}
              hasTranscriptScope={
                googleCalendarConnection?.hasTranscriptScope ?? false
              }
              googleConnectHref={connectHref}
            />
          </div>
        </div>
      )}
    </div>
  );
}

