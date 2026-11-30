"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarDays, CheckCircle2, Clock3, FileText } from "lucide-react";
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

interface UnapprovedTranscriptsListProps {
  items: UnapprovedTranscriptLessonItem[];
  hasTranscriptScope: boolean;
  connectHref: string;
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

export function UnapprovedTranscriptsList({
  items,
  hasTranscriptScope,
  connectHref,
}: UnapprovedTranscriptsListProps) {
  const { appLanguage } = useAppI18n();
  const [localItems, setLocalItems] =
    useState<UnapprovedTranscriptLessonItem[]>(items);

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
    </div>
  );
}
