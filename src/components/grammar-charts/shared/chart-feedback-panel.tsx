"use client";

import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Languages,
  Lightbulb,
  Loader2,
  Sparkles,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { AIAnalysisResult, GrammarChartTopicMeta } from "@/lib/grammar/charts/types";
import { isThinkingPanelEnabledForMode } from "@/lib/grammar/tense-detector-rollout";
import { cn } from "@/lib/utils";

const FOCUS_RING_CLASS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70 focus-visible:ring-offset-2 focus-visible:ring-offset-background";

interface ChartFeedbackPanelProps {
  topic: GrammarChartTopicMeta;
  isAnalyzing: boolean;
  aiError: string | null;
  aiResult: AIAnalysisResult | null;
  showThinkingPanel: boolean;
  onToggleThinkingPanel: () => void;
  onDismissError: () => void;
  onDismissResult: () => void;
  onReapplyToChart: (result: AIAnalysisResult) => void;
}

export function ChartFeedbackPanel({
  topic,
  isAnalyzing,
  aiError,
  aiResult,
  showThinkingPanel,
  onToggleThinkingPanel,
  onDismissError,
  onDismissResult,
  onReapplyToChart,
}: ChartFeedbackPanelProps) {
  return (
    <div
      className={cn(
        "flex h-full min-h-0 flex-col rounded-xl border px-3.5 py-2.5 text-left transition-colors",
        aiError
          ? "border-destructive/40 bg-destructive/10"
          : isAnalyzing
            ? "border-primary/35 bg-primary/[0.06]"
            : aiResult
              ? aiResult.isCorrect
                ? "border-emerald-500/35 bg-emerald-500/[0.07]"
                : "border-amber-500/40 bg-amber-500/[0.07]"
              : "border-dashed border-border/60 bg-background/30",
      )}
    >
      {isAnalyzing ? (
        <>
          <div className="mb-1.5 flex min-h-[18px] shrink-0 items-center gap-1.5">
            <Loader2
              className="h-3.5 w-3.5 animate-spin text-primary"
              aria-hidden="true"
            />
            <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
              Перевіряємо речення...
            </span>
          </div>
          <div className="flex min-h-0 flex-1 items-center justify-center text-center text-xs text-muted-foreground">
            {topic.analyzingMessageUk}
          </div>
        </>
      ) : aiError ? (
        <div role="alert" className="flex min-h-0 flex-1 flex-col">
          <div className="mb-1.5 flex min-h-[18px] shrink-0 items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-destructive">
              Помилка перевірки
            </span>
            <button
              type="button"
              onClick={onDismissError}
              aria-label="Закрити повідомлення про помилку"
              className={cn(
                "flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-destructive transition-colors hover:bg-destructive/15",
                FOCUS_RING_CLASS,
              )}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
          <div className="flex min-h-0 flex-1 items-center overflow-y-auto text-xs leading-snug text-destructive">
            {aiError}
          </div>
        </div>
      ) : aiResult ? (
        (() => {
          const normalizeCompare = (s: string) =>
            s.trim().replace(/[.!?]+$/, "").toLowerCase();
          const hasTransformedSentence =
            normalizeCompare(aiResult.originalSentence) !==
            normalizeCompare(aiResult.correctedSentence);
          const isBoardMode =
            aiResult.detectedMode === "passive" ||
            aiResult.detectedMode === "reported";

          return (
            <div
              role="status"
              aria-live="polite"
              className="flex min-h-0 flex-1 flex-col"
            >
              <div className="mb-1.5 flex shrink-0 items-center justify-between gap-1.5">
                <div className="flex min-w-0 flex-wrap items-center gap-1">
                  {aiResult.inputLanguage === "uk" ? (
                    <Badge
                      variant="outline"
                      className="border-sky-500/40 bg-sky-500/15 px-2 py-0 text-[11px] text-sky-700 dark:text-sky-300"
                    >
                      <Languages className="mr-1 h-3 w-3" aria-hidden="true" />
                      UA → EN
                    </Badge>
                  ) : aiResult.isCorrect ? (
                    <Badge
                      variant="outline"
                      className="border-emerald-500/40 bg-emerald-500/15 px-2 py-0 text-[11px] text-emerald-700 dark:text-emerald-300"
                    >
                      <CheckCircle2
                        className="mr-1 h-3 w-3"
                        aria-hidden="true"
                      />
                      {hasTransformedSentence
                        ? "Правильно · Конвертовано"
                        : "Правильно"}
                    </Badge>
                  ) : (
                    <Badge
                      variant="outline"
                      className="border-amber-500/40 bg-amber-500/15 px-2 py-0 text-[11px] text-amber-700 dark:text-amber-300"
                    >
                      <AlertTriangle
                        className="mr-1 h-3 w-3"
                        aria-hidden="true"
                      />
                      Виправлено
                    </Badge>
                  )}
                  <Badge
                    variant="secondary"
                    className="px-2 py-0 font-mono text-[11px]"
                  >
                    {aiResult.detectedTitle}
                  </Badge>
                  {aiResult.isStateVerb &&
                  aiResult.detectedMode === "aspects" ? (
                    <Badge
                      variant="outline"
                      className="border-amber-500/40 bg-amber-500/10 px-1.5 py-0 text-[10px] text-amber-700 dark:text-amber-300"
                    >
                      State verb
                    </Badge>
                  ) : null}
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  {isThinkingPanelEnabledForMode(aiResult.detectedMode) &&
                  aiResult.thinkingSteps &&
                  aiResult.thinkingSteps.length > 0 ? (
                    <Button
                      type="button"
                      variant={showThinkingPanel ? "secondary" : "outline"}
                      size="sm"
                      className="h-6 px-2 text-[11px]"
                      onClick={onToggleThinkingPanel}
                    >
                      <Lightbulb
                        className="mr-1 h-3 w-3"
                        aria-hidden="true"
                      />
                      Хід думок
                      {showThinkingPanel ? (
                        <ChevronUp
                          className="ml-0.5 h-3 w-3"
                          aria-hidden="true"
                        />
                      ) : (
                        <ChevronDown
                          className="ml-0.5 h-3 w-3"
                          aria-hidden="true"
                        />
                      )}
                    </Button>
                  ) : null}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-6 px-2 text-[11px]"
                    onClick={() => onReapplyToChart(aiResult)}
                    aria-label={
                      isBoardMode
                        ? "Показати розбір на дошці"
                        : "Показати на графіку"
                    }
                  >
                    {isBoardMode ? "До розбору" : "На графік"}
                  </Button>
                  <button
                    type="button"
                    onClick={onDismissResult}
                    aria-label="Сховати результат перевірки"
                    className={cn(
                      "flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-background/70 hover:text-foreground",
                      FOCUS_RING_CLASS,
                    )}
                    title="Сховати"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-0.5">
                {!aiResult.isCorrect ? (
                  <div className="rounded-lg border border-border/60 bg-background/60 px-2.5 py-1 text-xs">
                    <span className="text-muted-foreground line-through">
                      {aiResult.originalSentence}
                    </span>{" "}
                    <span className="text-muted-foreground" aria-hidden="true">
                      →
                    </span>{" "}
                    <span className="font-semibold text-foreground">
                      {aiResult.correctedSentence}
                    </span>
                  </div>
                ) : hasTransformedSentence ? (
                  <div className="rounded-lg border border-emerald-500/30 bg-background/65 px-2.5 py-1 text-xs">
                    <span className="text-muted-foreground">
                      {aiResult.originalSentence}
                    </span>{" "}
                    <span
                      className="text-emerald-600 dark:text-emerald-400"
                      aria-hidden="true"
                    >
                      →
                    </span>{" "}
                    <span className="font-semibold text-foreground">
                      {aiResult.correctedSentence}
                    </span>
                  </div>
                ) : null}
                <p className="text-xs leading-snug text-muted-foreground">
                  {aiResult.explanationUk}
                </p>
              </div>
            </div>
          );
        })()
      ) : (
        <>
          <div className="mb-1.5 flex min-h-[18px] shrink-0 items-center gap-1.5">
            <Sparkles
              className="h-3.5 w-3.5 text-primary/80"
              aria-hidden="true"
            />
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Зворотний зв&apos;язок AI
            </span>
          </div>
          <div className="flex min-h-0 flex-1 items-center justify-center px-2 text-center text-xs leading-relaxed text-muted-foreground/85">
            Введіть речення у поле вище та натисніть «Перевірити» — тут
            з’явиться граматичний розбір.
          </div>
        </>
      )}
    </div>
  );
}
