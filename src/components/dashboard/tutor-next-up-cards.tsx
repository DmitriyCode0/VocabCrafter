"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  BookOpen,
  Check,
  Clock3,
  ExternalLink,
  Loader2,
  Presentation,
  Search,
  Sparkles,
  Video,
} from "lucide-react";
import { toast } from "sonner";
import { useAppI18n } from "@/components/providers/app-language-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  formatLessonTimeRange,
  getLessonTimingInfo,
  isLessonUpcomingOrLive,
  toLocalIsoDate,
  type LessonStatus,
} from "@/lib/lessons";
import { projectLessonToTimeZone } from "@/lib/lesson-timezone";
import { useClientTimeZone } from "@/components/providers/timezone-cookie-sync";
import { cn } from "@/lib/utils";

export interface TutorDashboardLessonItem {
  id: string;
  studentId: string | null;
  studentName: string;
  lessonDate: string;
  startTime: string | null;
  endTime: string | null;
  timeZone?: string | null;
  startAt?: string | null;
  endAt?: string | null;
  status: LessonStatus;
  meetUrl: string | null;
  miroBoardUrl?: string | null;
  lessonsLeft: number | null;
  isLowBalance: boolean;
  plannedLessonId?: string | null;
  plannedLessonTitle?: string | null;
  activeBatchId?: string | null;
  activeBatchStatus?: "pending_vote" | "student_voted" | null;
  studentVotedLessonId?: string | null;
  studentVotedLessonTitle?: string | null;
  activeBatchOptions?: Array<{
    lesson_id: string;
    title: string;
    cefr_level: string;
    category: string;
    teacher_reason: string;
  }>;
}

const clockListeners = new Set<() => void>();
let clockTimer: ReturnType<typeof setInterval> | null = null;
let sharedNowMs = 0;

function subscribeClock(listener: () => void) {
  if (clockListeners.size === 0) {
    sharedNowMs = Date.now();
    clockTimer = setInterval(() => {
      sharedNowMs = Date.now();
      clockListeners.forEach((cb) => cb());
    }, 30_000);
  }
  clockListeners.add(listener);

  return () => {
    clockListeners.delete(listener);
    if (clockListeners.size === 0 && clockTimer) {
      clearInterval(clockTimer);
      clockTimer = null;
    }
  };
}

function getClientClockSnapshot(): number {
  if (sharedNowMs === 0) {
    sharedNowMs = Date.now();
  }
  return sharedNowMs;
}

/**
 * Hydration-safe live local clock updating every 30s on the client.
 */
export function useLiveClock(initialNowMs: number): Date {
  const nowMs = useSyncExternalStore(
    subscribeClock,
    getClientClockSnapshot,
    () => initialNowMs,
  );
  return new Date(nowMs);
}

/**
 * Returns null on SSR/initial hydration and a live local Date once mounted.
 */
export function useClientNow(): Date | null {
  const nowMs = useSyncExternalStore(
    subscribeClock,
    getClientClockSnapshot,
    () => 0,
  );
  return nowMs > 0 ? new Date(nowMs) : null;
}

/**
 * Syncs browser IANA timezone cookie and auto-completes planned lessons on
 * the backend right after their scheduled local finish time passes.
 */
export function useAutoCompleteFinishedLessons(
  lessons: Array<{
    id: string;
    lessonDate: string;
    startTime: string | null;
    endTime: string | null;
    startAt?: string | null;
    endAt?: string | null;
    status: LessonStatus;
  }>,
  now: Date | null,
  onCompleted?: (completedIds: string[]) => void,
) {
  const router = useRouter();
  const submittedIdsRef = useRef<Set<string>>(new Set());
  const inFlightRef = useRef(false);
  const onCompletedRef = useRef(onCompleted);

  useEffect(() => {
    onCompletedRef.current = onCompleted;
  }, [onCompleted]);

  useEffect(() => {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (tz) {
        document.cookie = `vc_tz=${encodeURIComponent(tz)}; path=/; max-age=31536000; samesite=lax`;
      }
    } catch {
      // Ignore cookie write failures
    }
  }, []);

  useEffect(() => {
    if (!now || inFlightRef.current) return;

    const overdueIds = lessons
      .filter(
        (lesson) =>
          lesson.status === "planned" &&
          !isLessonUpcomingOrLive(lesson, now) &&
          !submittedIdsRef.current.has(lesson.id),
      )
      .map((lesson) => lesson.id);

    if (overdueIds.length === 0) return;

    overdueIds.forEach((id) => submittedIdsRef.current.add(id));
    inFlightRef.current = true;

    let timeZone: string | undefined;
    try {
      timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    } catch {
      timeZone = undefined;
    }

    fetch("/api/lessons/auto-complete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ timeZone }),
    })
      .then(async (res) => {
        if (!res.ok) {
          overdueIds.forEach((id) => submittedIdsRef.current.delete(id));
          return;
        }
        const data = (await res.json().catch(() => null)) as {
          completedIds?: string[];
        } | null;
        if (data?.completedIds && data.completedIds.length > 0) {
          onCompletedRef.current?.(data.completedIds);
          router.refresh();
        }
      })
      .catch(() => {
        overdueIds.forEach((id) => submittedIdsRef.current.delete(id));
      })
      .finally(() => {
        inFlightRef.current = false;
      });
  }, [lessons, now, router]);
}

function formatShortLessonDate(isoDate: string) {
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
  }).format(parsed);
}

function getRelativeDayLabel(
  isoDate: string,
  todayIso: string,
  tomorrowIso: string,
  todayLabel: string,
  tomorrowLabel: string,
) {
  if (isoDate === todayIso) return todayLabel;
  if (isoDate === tomorrowIso) return tomorrowLabel;
  return formatShortLessonDate(isoDate);
}

export function TutorNextUpCard({
  lessons,
  initialNowMs,
}: {
  lessons: TutorDashboardLessonItem[];
  initialNowMs: number;
}) {
  const router = useRouter();
  const { messages } = useAppI18n();
  const now = useLiveClock(initialNowMs);
  const clientTimeZone = useClientTimeZone();
  useAutoCompleteFinishedLessons(lessons, now);

  const [pickerOpen, setPickerOpen] = useState(false);
  const [catalogLessons, setCatalogLessons] = useState<
    Array<{ id: string; title: string; cefr_level: string; category: string }>
  >([]);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [savingLessonId, setSavingLessonId] = useState<string | null>(null);
  const [localOverrideTitle, setLocalOverrideTitle] = useState<string | null>(
    null,
  );

  const todayIso = toLocalIsoDate(now);
  const tomorrowIso = toLocalIsoDate(
    new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1),
  );

  const localizedLessons = lessons.map((lesson) => {
    if (!clientTimeZone || !lesson.startAt) return lesson;
    const projected = projectLessonToTimeZone(lesson, clientTimeZone);
    return {
      ...lesson,
      lessonDate: projected.lessonDate,
      startTime: projected.startTime,
      endTime: projected.endTime,
    };
  });

  const activeUpcoming = localizedLessons.filter((lesson) =>
    isLessonUpcomingOrLive(lesson, now),
  );
  const nextLesson = activeUpcoming[0] ?? null;
  const timing = nextLesson ? getLessonTimingInfo(nextLesson, now) : null;
  const remainingTodayCount = activeUpcoming.filter(
    (lesson) => lesson.lessonDate === todayIso,
  ).length;

  const kpi = messages.dashboard.tutor.kpi;
  const cc = messages.dashboard.tutor.commandCenter;
  const isLive = timing?.state === "live";
  const isImminent =
    isLive ||
    (timing?.state === "soon" &&
      timing.minutesUntilStart !== null &&
      timing.minutesUntilStart <= 15);

  const displayNextLessonTitle =
    localOverrideTitle ??
    nextLesson?.plannedLessonTitle ??
    null;

  async function openPicker() {
    setPickerOpen(true);
    if (catalogLessons.length === 0 && !catalogLoading) {
      setCatalogLoading(true);
      try {
        const res = await fetch("/api/roadmap/catalog");
        if (res.ok) {
          const data = (await res.json()) as {
            lessons: Array<{
              id: string;
              title: string;
              cefr_level: string;
              category: string;
            }>;
          };
          setCatalogLessons(
            (data.lessons ?? []).filter((l) => l.category !== "unavailable"),
          );
        }
      } finally {
        setCatalogLoading(false);
      }
    }
  }

  async function handleConfirmBatchOption(lessonId: string, title: string) {
    if (!nextLesson?.activeBatchId) return;
    setSavingLessonId(lessonId);
    try {
      const res = await fetch(
        `/api/roadmap/batches/${nextLesson.activeBatchId}/confirm`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "confirm", lessonId }),
        },
      );
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error || "Failed to confirm lesson");
      }
      setLocalOverrideTitle(title);
      setPickerOpen(false);
      toast.success(`Next lesson set to "${title}"`);
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to set next lesson",
      );
    } finally {
      setSavingLessonId(null);
    }
  }

  async function handlePickCatalogLesson(lessonId: string, title: string) {
    if (!nextLesson?.studentId) return;
    setSavingLessonId(lessonId);
    try {
      const res = await fetch("/api/roadmap/logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: nextLesson.studentId,
          lessonId,
          status: "planned",
          replaceExistingPlanned: true,
        }),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error || "Failed to set next lesson");
      }
      setLocalOverrideTitle(title);
      setPickerOpen(false);
      toast.success(`Next lesson set to "${title}"`);
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to set next lesson",
      );
    } finally {
      setSavingLessonId(null);
    }
  }

  const filteredCatalog = catalogLessons
    .filter((item) =>
      searchQuery.trim()
        ? item.title.toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
          item.cefr_level
            .toLowerCase()
            .includes(searchQuery.trim().toLowerCase())
        : true,
    )
    .slice(0, 40);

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
            {kpi.nextLessonTitle}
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
              {cc.liveNowBadge}
            </Badge>
          ) : timing?.state === "soon" && timing.minutesUntilStart !== null ? (
            <Badge
              variant="outline"
              className="h-5 border-amber-500/40 bg-amber-500/15 px-1.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300"
            >
              {cc.startsInMinutes(timing.minutesUntilStart)}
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
        {nextLesson ? (
          <>
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="truncate text-base font-semibold">
                  {nextLesson.studentName}
                </div>
                <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                  {getRelativeDayLabel(
                    nextLesson.lessonDate,
                    todayIso,
                    tomorrowIso,
                    cc.todayBadge,
                    cc.tomorrowBadge,
                  )}{" "}
                  ·{" "}
                  {formatLessonTimeRange(
                    nextLesson.startTime,
                    nextLesson.endTime,
                  )}
                  {remainingTodayCount > 1
                    ? ` · ${cc.moreTodayLabel(remainingTodayCount - 1)}`
                    : ""}
                </p>
              </div>
              {nextLesson.meetUrl || nextLesson.miroBoardUrl ? (
                <div className="flex w-[98px] shrink-0 flex-col gap-1.5">
                  {nextLesson.meetUrl ? (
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
                        href={nextLesson.meetUrl}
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
                  {nextLesson.miroBoardUrl ? (
                    <Button
                      asChild
                      variant="outline"
                      size="sm"
                      className="h-7 w-full border-amber-500/35 bg-amber-500/10 px-2.5 text-xs text-amber-800 hover:bg-amber-500/20 dark:text-amber-300"
                    >
                      <a
                        href={nextLesson.miroBoardUrl}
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

            {nextLesson.studentId ? (
              <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/50 pt-2.5">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wide text-muted-foreground">
                    <BookOpen className="h-3 w-3 shrink-0" />
                    <span>Next lesson</span>
                  </div>
                  <p className="mt-0.5 truncate text-xs font-medium text-foreground">
                    {displayNextLessonTitle ? (
                      displayNextLessonTitle
                    ) : nextLesson.studentVotedLessonTitle ? (
                      <span className="text-amber-600 dark:text-amber-300">
                        Voted: {nextLesson.studentVotedLessonTitle}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">
                        Not chosen yet
                      </span>
                    )}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={openPicker}
                  className="h-7 shrink-0 px-2.5 text-xs"
                >
                  {displayNextLessonTitle ? "Change" : "Choose"}
                </Button>
              </div>
            ) : null}

            <Dialog open={pickerOpen} onOpenChange={setPickerOpen}>
              <DialogContent className="max-w-lg">
                <DialogHeader>
                  <DialogTitle>
                    Choose Next Lesson — {nextLesson.studentName}
                  </DialogTitle>
                  <DialogDescription>
                    Confirm a recommended topic or pick any lesson from the
                    unified catalog.
                  </DialogDescription>
                </DialogHeader>

                <div className="space-y-4">
                  {(nextLesson.activeBatchOptions ?? []).length > 0 ? (
                    <div className="space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        <Sparkles className="h-3.5 w-3.5 text-primary" />
                        <span>Recommended Options</span>
                      </div>
                      <div className="space-y-2">
                        {(nextLesson.activeBatchOptions ?? []).map((opt) => {
                          const isVoted =
                            nextLesson.studentVotedLessonId === opt.lesson_id;
                          return (
                            <div
                              key={opt.lesson_id}
                              className={cn(
                                "flex items-center justify-between gap-3 rounded-lg border p-2.5",
                                isVoted
                                  ? "border-primary/50 bg-primary/[0.06]"
                                  : "border-border/70 bg-muted/20",
                              )}
                            >
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <Badge
                                    variant="outline"
                                    className="h-5 px-1.5 text-[10px]"
                                  >
                                    {opt.cefr_level}
                                  </Badge>
                                  {isVoted ? (
                                    <Badge
                                      variant="default"
                                      className="h-5 px-1.5 text-[10px]"
                                    >
                                      Student&apos;s Pick
                                    </Badge>
                                  ) : null}
                                </div>
                                <p className="mt-1 truncate text-sm font-medium">
                                  {opt.title}
                                </p>
                              </div>
                              <Button
                                type="button"
                                size="sm"
                                disabled={savingLessonId !== null}
                                onClick={() =>
                                  handleConfirmBatchOption(
                                    opt.lesson_id,
                                    opt.title,
                                  )
                                }
                              >
                                {savingLessonId === opt.lesson_id ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <>
                                    <Check className="mr-1 h-3.5 w-3.5" />
                                    Confirm
                                  </>
                                )}
                              </Button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : null}

                  <div className="space-y-2">
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                      <Input
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search unified lesson catalog..."
                        className="pl-8"
                      />
                    </div>
                    <div className="max-h-60 space-y-1.5 overflow-y-auto pr-1">
                      {catalogLoading ? (
                        <div className="flex items-center justify-center py-6 text-xs text-muted-foreground">
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Loading catalog...
                        </div>
                      ) : filteredCatalog.length === 0 ? (
                        <p className="py-4 text-center text-xs text-muted-foreground">
                          No matching lessons found.
                        </p>
                      ) : (
                        filteredCatalog.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between gap-2 rounded-lg border border-border/60 px-2.5 py-2 text-sm hover:bg-muted/30"
                          >
                            <div className="min-w-0">
                              <span className="mr-1.5 inline-block rounded bg-muted px-1.5 py-0.5 text-[10px] font-semibold">
                                {item.cefr_level}
                              </span>
                              <span className="truncate font-medium">
                                {item.title}
                              </span>
                            </div>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-7 shrink-0 text-xs"
                              disabled={savingLessonId !== null}
                              onClick={() =>
                                handlePickCatalogLesson(item.id, item.title)
                              }
                            >
                              {savingLessonId === item.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                "Select"
                              )}
                            </Button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="flex justify-end border-t border-border/60 pt-2">
                    <Button asChild variant="ghost" size="sm">
                      <Link
                        href={`/results?tab=roadmap&student=${nextLesson.studentId}`}
                      >
                        Open full Lesson Roadmap →
                      </Link>
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </>
        ) : (
          <>
            <div className="text-base font-semibold">{kpi.noUpcomingTitle}</div>
            <p className="mt-1 text-xs text-muted-foreground">
              {kpi.todayAndWeek(0, 0)}
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}
