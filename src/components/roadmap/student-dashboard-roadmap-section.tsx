"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Newspaper, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PixelNewspaperModal } from "./pixel-newspaper-modal";
import {
  PreLessonVocabTrainer,
  type TrainerLessonTarget,
} from "./pre-lesson-vocab-trainer";
import type {
  RoadmapRecommendationBatch,
  RoadmapSummaryPayload,
} from "./roadmap-client-types";

export function buildTrainerLessons(
  summary: RoadmapSummaryPayload,
): TrainerLessonTarget[] {
  const result: TrainerLessonTarget[] = [];
  const seen = new Set<string>();

  for (const log of summary.planned_lessons) {
    if (log.lesson && log.lesson.target_vocab.length > 0 && !seen.has(log.lesson.id)) {
      seen.add(log.lesson.id);
      result.push({
        lessonId: log.lesson.id,
        title: log.lesson.title,
        cefrLevel: log.lesson.cefr_level,
        kind: "upcoming",
        targetVocab: log.lesson.target_vocab,
      });
    }
  }

  const fourteenDaysAgo = Date.now() - 14 * 24 * 60 * 60 * 1000;
  for (const log of summary.completed_lessons) {
    if (
      log.lesson &&
      log.lesson.target_vocab.length > 0 &&
      !seen.has(log.lesson.id)
    ) {
      const completedTime = log.completed_at
        ? new Date(log.completed_at).getTime()
        : 0;
      if (completedTime >= fourteenDaysAgo || result.length === 0) {
        seen.add(log.lesson.id);
        result.push({
          lessonId: log.lesson.id,
          title: log.lesson.title,
          cefrLevel: log.lesson.cefr_level,
          kind: "recent",
          targetVocab: log.lesson.target_vocab,
        });
      }
    }
    if (result.length >= 3) break;
  }

  return result;
}

export function StudentDashboardRoadmapSection({
  initialSummary,
}: {
  initialSummary: RoadmapSummaryPayload;
}) {
  const [batch, setBatch] = useState<RoadmapRecommendationBatch | null>(
    initialSummary.active_batch,
  );
  const [modalOpen, setModalOpen] = useState(false);

  const trainerLessons = buildTrainerLessons(initialSummary);

  useEffect(() => {
    if (!batch || batch.status !== "pending_vote") return;
    const storageKey = `vc_newspaper_dismissed_${batch.id}`;
    let shouldOpen = true;
    try {
      shouldOpen = !sessionStorage.getItem(storageKey);
    } catch {
      shouldOpen = true;
    }
    if (!shouldOpen) return;
    const rafId = requestAnimationFrame(() => {
      setModalOpen(true);
    });
    return () => cancelAnimationFrame(rafId);
  }, [batch]);

  function handleModalOpenChange(nextOpen: boolean) {
    setModalOpen(nextOpen);
    if (!nextOpen && batch) {
      try {
        sessionStorage.setItem(`vc_newspaper_dismissed_${batch.id}`, "1");
      } catch {
        // Ignore storage errors
      }
    }
  }

  if (!batch && trainerLessons.length === 0) {
    return null;
  }

  return (
    <div className="space-y-4">
      {batch ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-amber-500/45 bg-amber-500/[0.08] px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-500/20 text-amber-700 dark:text-amber-300">
              <Newspaper className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold">
                {batch.status === "pending_vote"
                  ? "Extra! Extra! Choose your next lesson issue"
                  : "Your next-lesson vote was sent to your tutor"}
              </p>
              <p className="text-xs text-muted-foreground">
                {batch.status === "pending_vote"
                  ? "3 new lesson stories are ready for your vote."
                  : "You can reopen the paper to review or change your vote before confirmation."}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              onClick={() => setModalOpen(true)}
            >
              <Sparkles className="mr-1.5 h-3.5 w-3.5" />
              {batch.status === "pending_vote"
                ? "Open Newspaper"
                : "View / Change Vote"}
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/progress?tab=roadmap">Roadmap</Link>
            </Button>
          </div>

          <PixelNewspaperModal
            batch={batch}
            open={modalOpen}
            onOpenChange={handleModalOpenChange}
            onVoted={(updated) => setBatch(updated)}
          />
        </div>
      ) : null}

      {trainerLessons.length > 0 ? (
        <PreLessonVocabTrainer
          lessons={trainerLessons}
          initialProgress={initialSummary.vocab_practice_progress}
        />
      ) : null}
    </div>
  );
}
