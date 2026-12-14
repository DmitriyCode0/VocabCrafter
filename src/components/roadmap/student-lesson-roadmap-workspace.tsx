"use client";

import { useState } from "react";
import {
  CalendarCheck2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Newspaper,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { CoverageOverviewBar } from "./coverage-overview-bar";
import { PixelNewspaperModal } from "./pixel-newspaper-modal";
import { PreLessonVocabTrainer } from "./pre-lesson-vocab-trainer";
import {
  CATEGORY_BADGE_META,
  type RoadmapRecommendationBatch,
  type RoadmapSummaryPayload,
} from "./roadmap-client-types";
import { buildTrainerLessons } from "./student-dashboard-roadmap-section";

export function StudentLessonRoadmapWorkspace({
  initialSummary,
}: {
  initialSummary: RoadmapSummaryPayload;
}) {
  const [batch, setBatch] = useState<RoadmapRecommendationBatch | null>(
    initialSummary.active_batch,
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [expandedLogIds, setExpandedLogIds] = useState<Record<string, boolean>>(
    {},
  );

  const trainerLessons = buildTrainerLessons(initialSummary);

  return (
    <div className="space-y-6">
      {/* Active Vote Banner */}
      {batch ? (
        <Card className="border-amber-500/45 bg-amber-500/[0.08] shadow-xs">
          <CardContent className="flex flex-wrap items-center justify-between gap-3 py-4">
            <div className="flex items-center gap-3">
              <Newspaper className="h-5 w-5 shrink-0 text-amber-700 dark:text-amber-300" />
              <div>
                <p className="text-sm font-semibold">
                  {batch.status === "pending_vote"
                    ? "Your Next Issue Is Ready! Vote for your preferred lesson."
                    : "Vote sent to your tutor! You can still change your pick."}
                </p>
                <p className="text-xs text-muted-foreground">
                  Open The Daily English newspaper to inspect all 3 options.
                </p>
              </div>
            </div>
            <Button type="button" size="sm" onClick={() => setModalOpen(true)}>
              <Sparkles className="mr-1.5 h-3.5 w-3.5" />
              Open Newspaper
            </Button>
          </CardContent>
          <PixelNewspaperModal
            batch={batch}
            open={modalOpen}
            onOpenChange={setModalOpen}
            onVoted={(updated) => setBatch(updated)}
          />
        </Card>
      ) : null}

      {/* Confirmed Upcoming Lesson */}
      {initialSummary.planned_lessons.length > 0 ? (
        <Card className="border-emerald-500/35 bg-emerald-500/[0.05] shadow-xs">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <CalendarCheck2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              Confirmed Upcoming Lesson
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {initialSummary.planned_lessons.map((log) => (
              <div
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/60 bg-background/70 px-3 py-2.5"
              >
                <span className="text-sm font-semibold">
                  {log.lesson?.title ?? log.custom_title}
                </span>
                {log.lesson ? (
                  <div className="flex items-center gap-1.5">
                    <Badge variant="outline" className="text-[10px]">
                      {log.lesson.cefr_level}
                    </Badge>
                    <Badge
                      variant="outline"
                      className={cn(
                        "text-[10px]",
                        CATEGORY_BADGE_META[log.lesson.category].className,
                      )}
                    >
                      {CATEGORY_BADGE_META[log.lesson.category].label}
                    </Badge>
                  </div>
                ) : null}
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      {/* Pre- & Post-Lesson Word Trainer */}
      {trainerLessons.length > 0 ? (
        <PreLessonVocabTrainer
          lessons={trainerLessons}
          initialProgress={initialSummary.vocab_practice_progress}
        />
      ) : null}

      {/* Curriculum Coverage */}
      <CoverageOverviewBar
        coverage={initialSummary.coverage}
        title="Your Curriculum Progress"
      />

      {/* Completed Lesson Timeline (Student-Safe Fields Only) */}
      <Card className="border-border/70 bg-card/80 shadow-xs">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold">
            Completed Lessons &amp; Takeaways (
            {initialSummary.completed_lessons.length})
          </CardTitle>
          <CardDescription>
            Review lesson summaries and key corrections from your completed
            sessions.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {initialSummary.completed_lessons.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Your completed lessons will appear here as you progress.
            </p>
          ) : (
            initialSummary.completed_lessons.slice(0, 30).map((log) => {
              const hasDetails =
                log.summary_bullets.length > 0 ||
                log.key_corrections.length > 0;
              const isExpanded = Boolean(expandedLogIds[log.id]);
              const catMeta = log.lesson
                ? CATEGORY_BADGE_META[log.lesson.category]
                : null;

              return (
                <div
                  key={log.id}
                  className="rounded-xl border border-border/70 bg-background/60 p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                      <span className="truncate text-sm font-semibold">
                        {log.lesson?.title ?? log.custom_title}
                      </span>
                      {log.lesson ? (
                        <Badge variant="outline" className="text-[10px]">
                          {log.lesson.cefr_level}
                        </Badge>
                      ) : null}
                      {catMeta ? (
                        <Badge
                          variant="outline"
                          className={cn("text-[10px]", catMeta.className)}
                        >
                          {catMeta.label}
                        </Badge>
                      ) : null}
                      {log.completed_at ? (
                        <span className="text-xs text-muted-foreground">
                          {new Date(log.completed_at).toLocaleDateString()}
                        </span>
                      ) : null}
                    </div>

                    {hasDetails ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-xs"
                        onClick={() =>
                          setExpandedLogIds((prev) => ({
                            ...prev,
                            [log.id]: !prev[log.id],
                          }))
                        }
                      >
                        {isExpanded ? (
                          <>
                            Hide <ChevronUp className="ml-1 h-3.5 w-3.5" />
                          </>
                        ) : (
                          <>
                            Takeaways{" "}
                            <ChevronDown className="ml-1 h-3.5 w-3.5" />
                          </>
                        )}
                      </Button>
                    ) : null}
                  </div>

                  {isExpanded && hasDetails ? (
                    <div className="mt-3 space-y-3 border-t border-border/50 pt-3 text-xs">
                      {log.summary_bullets.length > 0 ? (
                        <div>
                          <p className="mb-1 font-semibold uppercase tracking-wide text-muted-foreground">
                            Lesson Summary
                          </p>
                          <ul className="list-disc space-y-1 pl-4">
                            {log.summary_bullets.map((b, i) => (
                              <li key={i}>{b}</li>
                            ))}
                          </ul>
                        </div>
                      ) : null}

                      {log.key_corrections.length > 0 ? (
                        <div>
                          <p className="mb-1 font-semibold uppercase tracking-wide text-muted-foreground">
                            Key Corrections (Said → Better)
                          </p>
                          <div className="space-y-1.5">
                            {log.key_corrections.map((c, i) => (
                              <div
                                key={i}
                                className="rounded-md border border-border/50 bg-muted/20 px-2.5 py-1.5"
                              >
                                <span className="line-through text-rose-600 dark:text-rose-400">
                                  {c.said}
                                </span>{" "}
                                <span className="mx-1 text-muted-foreground">
                                  →
                                </span>{" "}
                                <span className="font-medium text-emerald-700 dark:text-emerald-300">
                                  {c.better}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}
