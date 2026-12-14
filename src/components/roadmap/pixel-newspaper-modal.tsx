"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Loader2, Newspaper, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import type { RoadmapCategory } from "@/lib/roadmap/types";
import { cn } from "@/lib/utils";
import type { RoadmapRecommendationBatch } from "./roadmap-client-types";

const CATEGORY_LABELS: Record<RoadmapCategory, string> = {
  grammar: "GRAMMAR",
  vocab_anytime: "VOCAB",
  vocab_seasonal: "SEASONAL",
  unavailable: "SPECIAL",
};

export function PixelNewspaperModal({
  batch,
  open,
  onOpenChange,
  onVoted,
}: {
  batch: RoadmapRecommendationBatch;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onVoted?: (updatedBatch: RoadmapRecommendationBatch) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const pressedOutsideRef = useRef(false);
  const [votingLessonId, setVotingLessonId] = useState<string | null>(null);
  const [justVoted, setJustVoted] = useState(false);

  // Sync native modal <dialog> with open prop
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Handle native close event (Esc key, form method="dialog", etc.)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = "";
      onOpenChange(false);
    };

    dialog.addEventListener("close", handleClose);
    return () => {
      dialog.removeEventListener("close", handleClose);
    };
  }, [onOpenChange]);

  function isOutsideDialog(clientX: number, clientY: number): boolean {
    const dialog = dialogRef.current;
    if (!dialog) return false;
    const rect = dialog.getBoundingClientRect();
    return (
      clientX < rect.left ||
      clientX > rect.right ||
      clientY < rect.top ||
      clientY > rect.bottom
    );
  }

  async function handleVote(lessonId: string) {
    setVotingLessonId(lessonId);
    try {
      const res = await fetch(`/api/roadmap/batches/${batch.id}/vote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId }),
      });
      const data = (await res.json()) as {
        batch?: RoadmapRecommendationBatch;
        error?: string;
      };
      if (!res.ok || !data.batch) {
        throw new Error(data.error || "Failed to record vote");
      }

      setJustVoted(true);
      const mergedBatch: RoadmapRecommendationBatch = {
        ...batch,
        student_selected_lesson_id: data.batch.student_selected_lesson_id,
        status: data.batch.status,
      };
      onVoted?.(mergedBatch);
      toast.success("Vote sent to your tutor!");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to submit vote",
      );
    } finally {
      setVotingLessonId(null);
    }
  }

  const issueDate = new Date(batch.created_at).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="pixel-newspaper-title"
      className="pixel-newspaper-dialog"
      onPointerDown={(e) => {
        pressedOutsideRef.current = isOutsideDialog(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        if (
          pressedOutsideRef.current &&
          isOutsideDialog(e.clientX, e.clientY)
        ) {
          onOpenChange(false);
        }
        pressedOutsideRef.current = false;
      }}
    >
      <div
        className={cn(
          "pixel-newspaper-paper max-h-[90vh] overflow-y-auto p-4 sm:p-6",
          open && "pixel-newspaper-enter",
        )}
      >
        {/* Top edition strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-dashed border-[#1f1a14] pb-2 text-xs">
          <span className="pixel-font-accent text-base tracking-wider text-[#5a4a36]">
            VOL. 1 · {issueDate.toUpperCase()} · SPECIAL STUDENT EDITION
          </span>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="pixel-newspaper-btn inline-flex items-center gap-1 bg-[#f4ebd9] px-2.5 py-1 text-xs font-bold uppercase text-[#1f1a14]"
          >
            <X className="h-3.5 w-3.5" />
            Decide Later
          </button>
        </div>

        {/* Masthead */}
        <div className="my-4 border-y-4 border-[#1f1a14] py-3 text-center">
          <div className="mb-1 flex items-center justify-center gap-2 text-[#9b2c2c]">
            <Newspaper className="h-4 w-4 shrink-0" />
            <span className="pixel-font-accent text-lg font-bold tracking-widest uppercase">
              Extra! Extra! Read All About It!
            </span>
          </div>
          <h1
            id="pixel-newspaper-title"
            className="pixel-font-header text-sm leading-relaxed tracking-tight text-[#1f1a14] sm:text-lg"
          >
            THE DAILY ENGLISH — CHOOSE YOUR NEXT ISSUE
          </h1>
          <p className="mt-1.5 text-xs font-medium text-[#4a3e30]">
            Pick your favorite topic below! Your tutor will confirm the final
            lesson plan.
          </p>
        </div>

        {/* Vote Sent Stamp Banner */}
        {(justVoted || batch.status === "student_voted") && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-2 border-[#1f1a14] bg-[#e6f4ea] px-4 py-2.5 text-[#14532d]">
            <div className="flex items-center gap-2 text-xs font-semibold sm:text-sm">
              <Check className="h-4 w-4 shrink-0" />
              <span>
                Your vote has been recorded! You can still switch your pick
                until your tutor confirms.
              </span>
            </div>
            <span className="pixel-font-header pixel-stamp-pop inline-block border-2 border-[#9b2c2c] bg-[#fff5f5] px-2.5 py-1 text-[10px] text-[#9b2c2c]">
              VOTE SENT TO TUTOR!
            </span>
          </div>
        )}

        {/* 3 Newspaper Article Cards */}
        <div className="grid gap-4 md:grid-cols-3">
          {batch.options.map((opt, idx) => {
            const isSelected = batch.student_selected_lesson_id === opt.lesson_id;
            const vocab = opt.target_vocab ?? [];
            const previewWords = vocab.slice(0, 5);
            const remainingCount = Math.max(0, vocab.length - previewWords.length);
            const catLabel =
              CATEGORY_LABELS[opt.category as RoadmapCategory] ?? "TOPIC";

            return (
              <article
                key={opt.lesson_id}
                className={cn(
                  "pixel-newspaper-card flex flex-col justify-between gap-4 p-4",
                  isSelected && "bg-[#fffbeb] ring-4 ring-[#d97706]",
                )}
              >
                <div className="space-y-2.5">
                  {/* Stamp row */}
                  <div className="flex flex-wrap items-center justify-between gap-1.5 border-b-2 border-[#1f1a14]/20 pb-2">
                    <span className="pixel-font-accent text-base font-bold text-[#5a4a36]">
                      STORY #{idx + 1}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="border-2 border-[#1f1a14] bg-[#1f1a14] px-1.5 py-0.5 text-[10px] font-bold text-[#f4ebd9]">
                        {opt.cefr_level}
                      </span>
                      <span className="border-2 border-[#1f1a14] bg-[#e5d5b5] px-1.5 py-0.5 text-[10px] font-bold text-[#1f1a14]">
                        {catLabel}
                      </span>
                    </div>
                  </div>

                  <h2 className="text-base font-extrabold leading-snug text-[#1f1a14]">
                    {opt.title}
                  </h2>

                  <p className="text-sm leading-relaxed text-[#3b3126]">
                    {opt.student_blurb}
                  </p>

                  {/* Conditional Exact Vocab Preview — ONLY shown when target_vocab is non-empty */}
                  {vocab.length > 0 ? (
                    <div className="space-y-1.5 border-t-2 border-dashed border-[#1f1a14]/25 pt-2.5">
                      <div className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide text-[#5a4a36]">
                        <Sparkles className="h-3 w-3 shrink-0" />
                        <span>Words You&apos;ll Learn</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {previewWords.map((w, wIdx) => (
                          <span
                            key={`${w.word}-${wIdx}`}
                            className="border border-[#1f1a14] bg-[#f4ebd9] px-1.5 py-0.5 text-xs font-semibold text-[#1f1a14]"
                          >
                            {w.word}
                          </span>
                        ))}
                        {remainingCount > 0 ? (
                          <span className="border border-[#1f1a14]/50 bg-[#e5d5b5] px-1.5 py-0.5 text-xs font-semibold text-[#4a3e30]">
                            +{remainingCount} more
                          </span>
                        ) : null}
                      </div>
                    </div>
                  ) : null}
                </div>

                <button
                  type="button"
                  disabled={votingLessonId !== null}
                  onClick={() => handleVote(opt.lesson_id)}
                  className={cn(
                    "pixel-newspaper-btn flex w-full items-center justify-center gap-2 px-3 py-2.5 text-xs font-bold uppercase tracking-wide",
                    isSelected
                      ? "bg-[#15803d] text-white"
                      : "bg-[#f59e0b] text-[#1f1a14] hover:bg-[#fbbf24]",
                  )}
                >
                  {votingLessonId === opt.lesson_id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : isSelected ? (
                    <>
                      <Check className="h-4 w-4" />
                      Your Current Vote
                    </>
                  ) : (
                    "Vote for This Issue"
                  )}
                </button>
              </article>
            );
          })}
        </div>
      </div>
    </dialog>
  );
}
