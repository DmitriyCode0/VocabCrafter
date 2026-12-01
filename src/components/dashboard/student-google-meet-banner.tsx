"use client";

import Link from "next/link";
import {
  Video,
  CalendarClock,
  Clock3,
  Ticket,
  Presentation,
  ExternalLink,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  formatLessonTimeRange,
  getLessonTimingInfo,
  isLessonUpcomingOrLive,
  toLocalIsoDate,
  type LessonStatus,
} from "@/lib/lessons";
import { projectLessonToTimeZone } from "@/lib/lesson-timezone";
import { useClientTimeZone } from "@/components/providers/timezone-cookie-sync";
import {
  useAutoCompleteFinishedLessons,
  useClientNow,
} from "@/components/dashboard/tutor-next-up-cards";
import { cn } from "@/lib/utils";

export interface StudentNextLesson {
  id: string;
  tutorId?: string | null;
  title: string | null;
  lessonDate: string;
  startTime: string | null;
  endTime: string | null;
  startAt?: string | null;
  endAt?: string | null;
  timeZone?: string | null;
  status?: LessonStatus;
  meetUrl: string | null;
  tutorName: string;
}

export interface StudentLessonBalanceItem {
  tutorId: string;
  tutorName: string;
  lessonsLeft: number | null;
  balanceCents: number;
  lessonPriceCents: number;
  miroBoardUrl?: string | null;
}

interface StudentGoogleMeetBannerProps {
  nextLesson: StudentNextLesson | null;
  upcomingLessons?: StudentNextLesson[];
  todayIso: string;
  lessonBalances?: StudentLessonBalanceItem[];
  className?: string;
}

function formatDayMonthLabel(isoDate: string) {
  const parsed = new Date(`${isoDate}T00:00:00`);
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
  }).format(parsed);
}

function resolveLessonBalanceBadge(
  lessonBalances: StudentLessonBalanceItem[] | undefined,
  activeLesson: StudentNextLesson | null,
) {
  const configuredBalances = (lessonBalances ?? []).filter(
    (entry): entry is StudentLessonBalanceItem & { lessonsLeft: number } =>
      entry.lessonsLeft !== null,
  );

  if (configuredBalances.length === 0) {
    return null;
  }

  const matched = activeLesson?.tutorId
    ? configuredBalances.find((entry) => entry.tutorId === activeLesson.tutorId)
    : undefined;

  if (matched) {
    return {
      lessonsLeft: matched.lessonsLeft,
      tooltip: `${matched.tutorName}: ${formatLessonsLeftText(matched.lessonsLeft)}`,
    };
  }

  if (configuredBalances.length === 1) {
    const only = configuredBalances[0];
    return {
      lessonsLeft: only.lessonsLeft,
      tooltip: `${only.tutorName}: ${formatLessonsLeftText(only.lessonsLeft)}`,
    };
  }

  const totalLessonsLeft = configuredBalances.reduce(
    (sum, entry) => sum + entry.lessonsLeft,
    0,
  );
  const tooltip = configuredBalances
    .map((entry) => `${entry.tutorName}: ${formatLessonsLeftText(entry.lessonsLeft)}`)
    .join(" · ");

  return {
    lessonsLeft: totalLessonsLeft,
    tooltip,
  };
}

function formatLessonsLeftText(lessonsLeft: number) {
  if (lessonsLeft < 0) {
    const overdue = Math.abs(lessonsLeft);
    return `${overdue} ${overdue === 1 ? "lesson" : "lessons"} overdue`;
  }

  return `${lessonsLeft} ${lessonsLeft === 1 ? "lesson" : "lessons"} left`;
}

function resolveMiroBoardLink(
  lessonBalances: StudentLessonBalanceItem[] | undefined,
  activeLesson: StudentNextLesson | null,
) {
  const entriesWithMiro = (lessonBalances ?? []).filter(
    (entry): entry is StudentLessonBalanceItem & { miroBoardUrl: string } =>
      typeof entry.miroBoardUrl === "string" &&
      entry.miroBoardUrl.trim().length > 0,
  );

  if (entriesWithMiro.length === 0) {
    return null;
  }

  const matched = activeLesson?.tutorId
    ? entriesWithMiro.find((entry) => entry.tutorId === activeLesson.tutorId)
    : undefined;

  const picked = matched ?? entriesWithMiro[0];
  return {
    url: picked.miroBoardUrl,
    tutorName: picked.tutorName,
  };
}

function getLessonsLeftBadgeClassName(lessonsLeft: number) {
  if (lessonsLeft <= 0) {
    return "border-rose-500/30 bg-rose-500/10 text-rose-700 hover:bg-rose-500/15 dark:text-rose-300";
  }

  if (lessonsLeft === 1) {
    return "border-amber-500/30 bg-amber-500/10 text-amber-700 hover:bg-amber-500/15 dark:text-amber-300";
  }

  return "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-300";
}

export function StudentGoogleMeetBanner({
  nextLesson,
  upcomingLessons,
  todayIso: fallbackTodayIso,
  lessonBalances,
  className,
}: StudentGoogleMeetBannerProps) {
  const clientNow = useClientNow();
  const clientTimeZone = useClientTimeZone();

  const candidateList =
    upcomingLessons && upcomingLessons.length > 0
      ? upcomingLessons
      : nextLesson
        ? [nextLesson]
        : [];

  useAutoCompleteFinishedLessons(
    candidateList.map((lesson) => ({
      id: lesson.id,
      lessonDate: lesson.lessonDate,
      startTime: lesson.startTime,
      endTime: lesson.endTime,
      startAt: lesson.startAt,
      endAt: lesson.endAt,
      status: lesson.status ?? "planned",
    })),
    clientNow,
  );

  const activeLesson = clientNow
    ? (candidateList.find((lesson) =>
        isLessonUpcomingOrLive(
          {
            lessonDate: lesson.lessonDate,
            startTime: lesson.startTime,
            endTime: lesson.endTime,
            startAt: lesson.startAt,
            endAt: lesson.endAt,
            status: lesson.status ?? "planned",
          },
          clientNow,
        ),
      ) ?? null)
    : (candidateList[0] ?? null);

  const effectiveTodayIso = clientNow
    ? toLocalIsoDate(clientNow)
    : fallbackTodayIso;

  const localized = activeLesson
    ? projectLessonToTimeZone(
        {
          lessonDate: activeLesson.lessonDate,
          startTime: activeLesson.startTime,
          endTime: activeLesson.endTime,
          startAt: activeLesson.startAt,
          endAt: activeLesson.endAt,
          timeZone: activeLesson.timeZone,
        },
        clientTimeZone ?? undefined,
      )
    : null;

  const displayDate = localized?.lessonDate ?? activeLesson?.lessonDate ?? "";
  const displayStartTime = localized?.startTime ?? activeLesson?.startTime ?? null;
  const displayEndTime = localized?.endTime ?? activeLesson?.endTime ?? null;
  const timeZoneLabel = clientTimeZone ? localized?.timeZoneLabel : null;

  const timing =
    activeLesson && clientNow
      ? getLessonTimingInfo(
          {
            lessonDate: displayDate,
            startTime: displayStartTime,
            endTime: displayEndTime,
            startAt: activeLesson.startAt,
            endAt: activeLesson.endAt,
            status: activeLesson.status ?? "planned",
          },
          clientNow,
        )
      : null;

  const isLessonToday = Boolean(activeLesson) && displayDate === effectiveTodayIso;
  const hasMeetUrl = Boolean(activeLesson?.meetUrl);
  const isButtonActive = isLessonToday && hasMeetUrl;

  const timeLabel = activeLesson
    ? formatLessonTimeRange(displayStartTime, displayEndTime)
    : "";

  const balanceBadge = resolveLessonBalanceBadge(lessonBalances, activeLesson);
  const miroBoard = resolveMiroBoardLink(lessonBalances, activeLesson);

  return (
    <Card
      className={cn(
        "overflow-hidden border transition-all",
        isButtonActive
          ? "border-emerald-500/50 bg-emerald-950/20 shadow-md"
          : "border-border/60 bg-card/60",
        className,
      )}
    >
      <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div
            className={cn(
              "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
              isButtonActive
                ? "bg-emerald-500/20 text-emerald-400"
                : "bg-muted text-muted-foreground",
            )}
          >
            <Video className="h-6 w-6" />
          </div>

          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold">
                {isLessonToday
                  ? "Lesson Today!"
                  : activeLesson
                    ? `Next lesson on ${formatDayMonthLabel(displayDate)}`
                    : "No upcoming lessons scheduled"}
              </span>
              {timing?.state === "live" ? (
                <span className="inline-flex items-center rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
                  Live Now
                </span>
              ) : timing?.state === "soon" && timing.minutesUntilStart !== null ? (
                <span className="inline-flex items-center rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-semibold text-amber-400">
                  In {timing.minutesUntilStart}m
                </span>
              ) : isLessonToday ? (
                <span className="inline-flex items-center rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
                  Live Today
                </span>
              ) : null}
            </div>

            <p className="text-xs text-muted-foreground">
              {activeLesson
                ? `${activeLesson.tutorName ? `With ${activeLesson.tutorName} · ` : ""}${
                    timeLabel !== "Time not set"
                      ? `${timeLabel}${timeZoneLabel ? ` (${timeZoneLabel})` : ""}`
                      : "Time TBA"
                  }`
                : "Your tutor will schedule your next session soon."}
            </p>
          </div>
        </div>

        <div className="flex flex-col items-stretch gap-2 sm:shrink-0 sm:items-end">
          <div className="flex flex-wrap items-center gap-2.5">
            {balanceBadge ? (
              <Link
                href="/lessons"
                prefetch={false}
                title={balanceBadge.tooltip}
                className={cn(
                  "inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  getLessonsLeftBadgeClassName(balanceBadge.lessonsLeft),
                )}
              >
                <Ticket className="h-3.5 w-3.5 shrink-0" />
                <span>{formatLessonsLeftText(balanceBadge.lessonsLeft)}</span>
              </Link>
            ) : null}

            {isButtonActive && activeLesson?.meetUrl ? (
              <Button
                asChild
                size="lg"
                className="h-11 w-full bg-emerald-600 font-semibold text-white shadow-sm hover:bg-emerald-500 sm:w-auto"
              >
                <a
                  href={activeLesson.meetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Video className="mr-2 h-5 w-5" />
                  Join Google Meet
                </a>
              </Button>
            ) : (
              <Button
                asChild
                size="sm"
                variant="outline"
                className="h-9 flex-1 sm:flex-initial"
              >
                <Link href="/lessons" prefetch={false}>
                  <CalendarClock className="mr-1.5 h-4 w-4" />
                  View schedule
                </Link>
              </Button>
            )}
          </div>

          {miroBoard ? (
            <Button
              asChild
              size="sm"
              variant="outline"
              className="h-8 w-full border-amber-500/35 bg-amber-500/10 text-xs font-semibold text-amber-800 hover:bg-amber-500/15 dark:text-amber-300 sm:w-auto"
            >
              <a
                href={miroBoard.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Presentation className="mr-1.5 h-3.5 w-3.5 shrink-0" />
                Open Miro Board
                <ExternalLink className="ml-1.5 h-3 w-3 shrink-0 opacity-70" />
              </a>
            </Button>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}

function addOneDayIso(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return "";
  const next = new Date(y, m - 1, d + 1);
  return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}-${String(next.getDate()).padStart(2, "0")}`;
}

function formatCompactDayLabel(
  isoDate: string,
  todayIso: string,
  tomorrowIso: string,
): string {
  if (isoDate === todayIso) return "Today";
  if (isoDate === tomorrowIso) return "Tomorrow";
  return formatDayMonthLabel(isoDate);
}

export function StudentNextUpCard({
  nextLesson,
  upcomingLessons,
  todayIso: fallbackTodayIso,
  lessonBalances,
}: {
  nextLesson: StudentNextLesson | null;
  upcomingLessons?: StudentNextLesson[];
  todayIso: string;
  lessonBalances?: StudentLessonBalanceItem[];
}) {
  const clientNow = useClientNow();
  const clientTimeZone = useClientTimeZone();

  const candidateList =
    upcomingLessons && upcomingLessons.length > 0
      ? upcomingLessons
      : nextLesson
        ? [nextLesson]
        : [];

  useAutoCompleteFinishedLessons(
    candidateList.map((lesson) => ({
      id: lesson.id,
      lessonDate: lesson.lessonDate,
      startTime: lesson.startTime,
      endTime: lesson.endTime,
      startAt: lesson.startAt,
      endAt: lesson.endAt,
      status: lesson.status ?? "planned",
    })),
    clientNow,
  );

  const activeLesson = clientNow
    ? (candidateList.find((lesson) =>
        isLessonUpcomingOrLive(
          {
            lessonDate: lesson.lessonDate,
            startTime: lesson.startTime,
            endTime: lesson.endTime,
            startAt: lesson.startAt,
            endAt: lesson.endAt,
            status: lesson.status ?? "planned",
          },
          clientNow,
        ),
      ) ?? null)
    : (candidateList[0] ?? null);

  const effectiveTodayIso = clientNow
    ? toLocalIsoDate(clientNow)
    : fallbackTodayIso;
  const effectiveTomorrowIso = addOneDayIso(effectiveTodayIso);

  const localized = activeLesson
    ? projectLessonToTimeZone(
        {
          lessonDate: activeLesson.lessonDate,
          startTime: activeLesson.startTime,
          endTime: activeLesson.endTime,
          startAt: activeLesson.startAt,
          endAt: activeLesson.endAt,
          timeZone: activeLesson.timeZone,
        },
        clientTimeZone ?? undefined,
      )
    : null;

  const displayDate = localized?.lessonDate ?? activeLesson?.lessonDate ?? "";
  const displayStartTime = localized?.startTime ?? activeLesson?.startTime ?? null;
  const displayEndTime = localized?.endTime ?? activeLesson?.endTime ?? null;
  const timeZoneLabel = clientTimeZone ? localized?.timeZoneLabel : null;

  const timing =
    activeLesson && clientNow
      ? getLessonTimingInfo(
          {
            lessonDate: displayDate,
            startTime: displayStartTime,
            endTime: displayEndTime,
            startAt: activeLesson.startAt,
            endAt: activeLesson.endAt,
            status: activeLesson.status ?? "planned",
          },
          clientNow,
        )
      : null;

  const isLive = timing?.state === "live";
  const isImminent =
    isLive ||
    (timing?.state === "soon" &&
      timing.minutesUntilStart !== null &&
      timing.minutesUntilStart <= 15);

  const timeLabel = activeLesson
    ? formatLessonTimeRange(displayStartTime, displayEndTime)
    : "";
  const miroBoard = resolveMiroBoardLink(lessonBalances, activeLesson);

  return (
    <Card
      className={cn(
        "border-border/70 bg-card/70 shadow-xs transition-colors",
        isLive && "border-emerald-500/45 bg-emerald-500/[0.05]",
      )}
    >
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <div className="flex min-w-0 items-center gap-2">
          <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Next Lesson
          </CardTitle>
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
          ) : timing?.state === "soon" && timing.minutesUntilStart !== null ? (
            <Badge
              variant="outline"
              className="h-5 border-amber-500/40 bg-amber-500/15 px-1.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300"
            >
              In {timing.minutesUntilStart}m
            </Badge>
          ) : null}
        </div>
        <div
          className={cn(
            "flex h-7 w-7 shrink-0 items-center justify-center rounded-md",
            isLive
              ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
              : "bg-primary/10 text-primary",
          )}
        >
          <Clock3 className="h-3.5 w-3.5" />
        </div>
      </CardHeader>
      <CardContent>
        {activeLesson ? (
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="truncate text-base font-semibold">
                {activeLesson.tutorName || activeLesson.title || "English Lesson"}
              </div>
              <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                {formatCompactDayLabel(
                  displayDate,
                  effectiveTodayIso,
                  effectiveTomorrowIso,
                )}{" "}
                ·{" "}
                {timeLabel !== "Time not set"
                  ? `${timeLabel}${timeZoneLabel ? ` (${timeZoneLabel})` : ""}`
                  : "Time TBA"}
              </p>
            </div>
            {activeLesson.meetUrl || miroBoard ? (
              <div className="flex w-[98px] shrink-0 flex-col gap-1.5">
                {activeLesson.meetUrl ? (
                  <Button
                    asChild
                    variant={isImminent ? "default" : "outline"}
                    size="sm"
                    className={cn(
                      "h-7 w-full px-2.5 text-xs",
                      isImminent
                        ? "bg-emerald-600 text-white hover:bg-emerald-500"
                        : "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300",
                    )}
                  >
                    <a
                      href={activeLesson.meetUrl}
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
                {miroBoard ? (
                  <Button
                    asChild
                    variant="outline"
                    size="sm"
                    className="h-7 w-full border-amber-500/35 bg-amber-500/10 px-2.5 text-xs text-amber-800 hover:bg-amber-500/20 dark:text-amber-300"
                  >
                    <a
                      href={miroBoard.url}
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
              <div className="text-base font-semibold">No upcoming lessons</div>
              <p className="mt-1 text-xs text-muted-foreground">
                Your tutor will schedule your next session soon.
              </p>
            </div>
            {miroBoard ? (
              <div className="flex w-[98px] shrink-0 flex-col gap-1.5">
                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="h-7 w-full border-amber-500/35 bg-amber-500/10 px-2.5 text-xs text-amber-800 hover:bg-amber-500/20 dark:text-amber-300"
                >
                  <a
                    href={miroBoard.url}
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
  );
}
