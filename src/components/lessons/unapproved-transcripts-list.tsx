"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  FileText,
  Loader2,
} from "lucide-react";
import { LessonMeetTranscriptDialog } from "@/components/lessons/lesson-meet-transcript-dialog";
import { useAppI18n } from "@/components/providers/app-language-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  formatLessonTimeRange,
  getLessonDisplayTitle,
  type LessonTranscriptSummary,
} from "@/lib/lessons";
import {
  TRANSCRIPTS_PAGE_SIZE,
  type UnapprovedTranscriptLessonItem,
} from "@/lib/lessons-transcripts";

export type { UnapprovedTranscriptLessonItem };

interface UnapprovedTranscriptsListProps {
  initialItems: UnapprovedTranscriptLessonItem[];
  initialHasMore: boolean;
  totalCount: number;
  hasTranscriptScope: boolean;
  connectHref: string;
}

interface TranscriptsPageApiResponse {
  items: UnapprovedTranscriptLessonItem[];
  hasMore: boolean;
  totalCount: number;
  error?: string;
}

function isTranscriptApproved(summary: LessonTranscriptSummary | null): boolean {
  if (!summary) return false;
  const pendingCount =
    summary.pendingReviewCount ?? summary.pendingLearningCount ?? 0;
  return summary.analysisStatus === "learning_approved" && pendingCount === 0;
}

function formatLessonDateLabel(isoDate: string, locale: string): string {
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat(locale, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(parsed);
}

function mergeTranscriptItems(
  current: UnapprovedTranscriptLessonItem[],
  incoming: UnapprovedTranscriptLessonItem[],
): UnapprovedTranscriptLessonItem[] {
  const seen = new Set(current.map((item) => item.id));
  const next = [...current];
  for (const item of incoming) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      next.push(item);
    }
  }
  return next;
}

export function UnapprovedTranscriptsList({
  initialItems,
  initialHasMore,
  totalCount,
  hasTranscriptScope,
  connectHref,
}: UnapprovedTranscriptsListProps) {
  const { appLanguage } = useAppI18n();
  const [localItems, setLocalItems] =
    useState<UnapprovedTranscriptLessonItem[]>(initialItems);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const loadingMoreRef = useRef(false);

  const locale = appLanguage === "uk" ? "uk-UA" : "en-GB";

  function handleSummaryUpdated(
    targetLessonId: string,
    nextSummary: LessonTranscriptSummary,
  ) {
    setLocalItems((prev) =>
      prev.map((item) =>
        item.id === targetLessonId
          ? { ...item, transcriptSummary: nextSummary }
          : item,
      ),
    );
  }

  const loadMore = useCallback(async () => {
    if (!hasMore || loadingMoreRef.current) {
      return;
    }

    loadingMoreRef.current = true;
    setIsLoadingMore(true);
    setLoadError(null);

    try {
      const searchParams = new URLSearchParams({
        limit: String(TRANSCRIPTS_PAGE_SIZE),
        offset: String(localItems.length),
      });
      const response = await fetch(
        `/api/lessons/transcripts?${searchParams.toString()}`,
        { cache: "no-store" },
      );
      const data = (await response.json()) as TranscriptsPageApiResponse;

      if (!response.ok) {
        throw new Error(
          data.error ||
            (appLanguage === "uk"
              ? "Не вдалося завантажити ще транскрипти."
              : "Failed to load more transcripts."),
        );
      }

      setLocalItems((prev) => mergeTranscriptItems(prev, data.items));
      setHasMore(data.hasMore);
    } catch (error) {
      setLoadError(
        error instanceof Error
          ? error.message
          : appLanguage === "uk"
            ? "Не вдалося завантажити ще транскрипти."
            : "Failed to load more transcripts.",
      );
    } finally {
      loadingMoreRef.current = false;
      setIsLoadingMore(false);
    }
  }, [appLanguage, hasMore, localItems.length]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasMore || loadError) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          void loadMore();
        }
      },
      { rootMargin: "200px" },
    );

    observer.observe(sentinel);

    return () => {
      observer.disconnect();
    };
  }, [hasMore, loadError, loadMore]);

  if (localItems.length === 0) {
    return (
      <Card className="border-emerald-500/30 bg-emerald-500/[0.04]">
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-500">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-base">
                {appLanguage === "uk"
                  ? "Усі транскрипти підтверджено"
                  : "All lesson transcripts approved"}
              </CardTitle>
              <CardDescription>
                {appLanguage === "uk"
                  ? "Наразі немає завершених уроків без підтвердженого транскрипту."
                  : "There are currently no completed lessons waiting for transcript approval."}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Button asChild variant="outline" size="sm">
            <Link href="/lessons" prefetch={false}>
              <CalendarDays className="mr-2 h-4 w-4" />
              {appLanguage === "uk" ? "Відкрити розклад" : "Open Schedule"}
            </Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {totalCount > TRANSCRIPTS_PAGE_SIZE ? (
        <div className="flex items-center justify-between px-1 text-xs text-muted-foreground">
          <span>
            {appLanguage === "uk"
              ? `Показано ${localItems.length} із ${totalCount}`
              : `Showing ${localItems.length} of ${totalCount}`}
          </span>
        </div>
      ) : null}

      <div className="space-y-2.5">
        {localItems.map((lesson) => {
          const summary = lesson.transcriptSummary;
          const approved = isTranscriptApproved(summary);
          const pendingCount =
            summary?.pendingReviewCount ?? summary?.pendingLearningCount ?? 0;
          const readyToApprove =
            !approved &&
            (summary?.analysisStatus === "analyzed" || pendingCount > 0);
          const timeRange = formatLessonTimeRange(
            lesson.startTime,
            lesson.endTime,
          );

          return (
            <Card
              key={lesson.id}
              className="border-border/70 bg-card/70 shadow-xs transition-colors"
            >
              <CardContent className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-foreground">
                      {lesson.studentName}
                    </span>
                    <span className="text-muted-foreground">·</span>
                    <span className="truncate text-sm text-muted-foreground">
                      {getLessonDisplayTitle(lesson.title)}
                    </span>

                    {approved ? (
                      <Badge
                        variant="outline"
                        className="gap-1 border-emerald-500/35 bg-emerald-500/10 text-xs text-emerald-500"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        {appLanguage === "uk" ? "Підтверджено" : "Approved"}
                      </Badge>
                    ) : readyToApprove ? (
                      <Badge
                        variant="outline"
                        className="gap-1 border-amber-500/40 bg-amber-500/12 text-xs text-amber-600 dark:text-amber-300"
                      >
                        <FileText className="h-3 w-3" />
                        {appLanguage === "uk"
                          ? "Готово до підтвердження"
                          : "Ready to approve"}
                        {pendingCount > 0 ? ` (${pendingCount})` : ""}
                      </Badge>
                    ) : (
                      <Badge
                        variant="outline"
                        className="text-xs text-muted-foreground"
                      >
                        {appLanguage === "uk"
                          ? "Ще не синхронізовано"
                          : "Not synced yet"}
                      </Badge>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays className="h-3.5 w-3.5" />
                      {formatLessonDateLabel(lesson.lessonDate, locale)}
                    </span>
                    {timeRange ? (
                      <span className="inline-flex items-center gap-1">
                        <Clock3 className="h-3.5 w-3.5" />
                        {timeRange}
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <LessonMeetTranscriptDialog
                    lessonId={lesson.id}
                    lessonTitle={getLessonDisplayTitle(lesson.title)}
                    lessonDate={lesson.lessonDate}
                    studentId={lesson.studentId}
                    studentName={lesson.studentName}
                    hasTranscriptScope={hasTranscriptScope}
                    connectHref={connectHref}
                    summary={summary}
                    onSummaryUpdated={handleSummaryUpdated}
                  />
                </div>
              </CardContent>
            </Card>
          );
        })}

        <div ref={sentinelRef} className="h-1" aria-hidden="true" />

        {isLoadingMore ? (
          <div className="flex items-center justify-center gap-2 py-4 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            {appLanguage === "uk"
              ? "Завантаження ще транскриптів..."
              : "Loading more transcripts..."}
          </div>
        ) : null}

        {loadError ? (
          <div className="flex items-center justify-center gap-3 py-4 text-sm text-destructive">
            <span>{loadError}</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void loadMore()}
            >
              {appLanguage === "uk" ? "Повторити" : "Retry"}
            </Button>
          </div>
        ) : null}

        {!hasMore &&
        !isLoadingMore &&
        !loadError &&
        localItems.length > TRANSCRIPTS_PAGE_SIZE ? (
          <p className="py-2 text-center text-sm text-muted-foreground">
            {appLanguage === "uk"
              ? "Ви дійшли до кінця списку транскриптів."
              : "You've reached the end of the transcripts list."}
          </p>
        ) : null}
      </div>
    </div>
  );
}
