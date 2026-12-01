"use client";

import type { FormEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Languages, Loader2, RotateCcw, Sparkles, Wand2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { AIAnalysisResult, GrammarChartTopicMeta } from "@/lib/grammar/charts/types";
import { cn } from "@/lib/utils";

const FOCUS_RING_CLASS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70 focus-visible:ring-offset-2 focus-visible:ring-offset-background";

function detectUkrainianText(text: string): boolean {
  return /[а-яіїєґА-ЯІЇЄҐ]/.test(text);
}

interface AIAnalyzerBarProps {
  topic: GrammarChartTopicMeta;
  inputSentence: string;
  onInputChange: (value: string) => void;
  isAnalyzing: boolean;
  aiResult: AIAnalysisResult | null;
  onSubmitSentence: (rawSentence?: string) => void;
  onReset: () => void;
}

export function AIAnalyzerBar({
  topic,
  inputSentence,
  onInputChange,
  isAnalyzing,
  aiResult,
  onSubmitSentence,
  onReset,
}: AIAnalyzerBarProps) {
  const reduceMotion = useReducedMotion();
  const showLeftReset = inputSentence.length > 0 || aiResult !== null;
  const isUkrainianInput = detectUkrainianText(inputSentence);
  const hasInput = inputSentence.trim().length > 0;
  const isRecheckSameSentence =
    !isAnalyzing &&
    aiResult !== null &&
    inputSentence.trim() === aiResult.originalSentence.trim();

  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmitSentence(inputSentence);
  }

  return (
    <div className="space-y-2">
      <form
        onSubmit={handleFormSubmit}
        className="flex flex-col gap-2 sm:flex-row"
      >
        <div className="relative flex-1">
          <label htmlFor="grammar-chart-sentence-input" className="sr-only">
            Речення українською (щоб обрати граматику) або англійською (для
            перевірки)
          </label>

          <div className="absolute left-1.5 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center">
            <AnimatePresence mode="wait" initial={false}>
              {showLeftReset ? (
                <motion.button
                  key="input-reset-btn"
                  type="button"
                  disabled={isAnalyzing}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={onReset}
                  aria-label="Скинути речення та дошку"
                  title="Скинути речення та дошку"
                  initial={
                    reduceMotion
                      ? false
                      : { opacity: 0, scale: 0.65, rotate: -90 }
                  }
                  animate={{ opacity: 1, scale: 1, rotate: 0 }}
                  exit={
                    reduceMotion
                      ? undefined
                      : { opacity: 0, scale: 0.65, rotate: 90 }
                  }
                  transition={
                    reduceMotion
                      ? { duration: 0 }
                      : {
                          type: "spring",
                          stiffness: 460,
                          damping: 26,
                          mass: 0.6,
                        }
                  }
                  className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-lg border border-primary/35 bg-primary/12 text-primary transition-colors hover:bg-primary/20 active:scale-95 disabled:pointer-events-none disabled:opacity-50",
                    FOCUS_RING_CLASS,
                  )}
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                </motion.button>
              ) : (
                <motion.span
                  key="input-wand-icon"
                  aria-hidden="true"
                  initial={
                    reduceMotion
                      ? false
                      : { opacity: 0, scale: 0.65, rotate: 20 }
                  }
                  animate={{ opacity: 1, scale: 1, rotate: 0 }}
                  exit={
                    reduceMotion
                      ? undefined
                      : { opacity: 0, scale: 0.65, rotate: -20 }
                  }
                  transition={
                    reduceMotion
                      ? { duration: 0 }
                      : { duration: 0.18, ease: [0.22, 1, 0.36, 1] }
                  }
                  className="pointer-events-none flex h-8 w-8 items-center justify-center text-primary"
                >
                  <Wand2 className="h-4 w-4" aria-hidden="true" />
                </motion.span>
              )}
            </AnimatePresence>
          </div>

          <Input
            id="grammar-chart-sentence-input"
            value={inputSentence}
            onChange={(event) => onInputChange(event.target.value)}
            placeholder={topic.placeholderUk}
            className={cn(
              "h-11 bg-card pl-11 text-sm shadow-xs sm:text-base",
              hasInput ? "pr-28" : "pr-10",
            )}
            maxLength={400}
            disabled={isAnalyzing}
          />

          {hasInput ? (
            <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1">
              <span
                className={cn(
                  "pointer-events-none rounded-md border px-1.5 py-0.5 text-[10px] font-bold tracking-wide",
                  isUkrainianInput
                    ? "border-sky-500/35 bg-sky-500/12 text-sky-700 dark:text-sky-300"
                    : "border-border/70 bg-muted/70 text-muted-foreground",
                )}
              >
                {isUkrainianInput ? "UA → EN" : "EN"}
              </span>
              {!isAnalyzing ? (
                <button
                  type="button"
                  onClick={() => onInputChange("")}
                  aria-label="Очистити поле введення"
                  className={cn(
                    "flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground",
                    FOCUS_RING_CLASS,
                  )}
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          ) : null}
        </div>

        <Button
          type="submit"
          disabled={isAnalyzing || inputSentence.trim().length < 2}
          className="h-11 shrink-0 px-5"
        >
          {isAnalyzing ? (
            <>
              <Loader2
                className="mr-2 h-4 w-4 animate-spin"
                aria-hidden="true"
              />
              Аналізую...
            </>
          ) : isRecheckSameSentence ? (
            <>
              <RotateCcw className="mr-2 h-4 w-4" aria-hidden="true" />
              Перевірити ще раз
            </>
          ) : isUkrainianInput ? (
            <>
              <Languages className="mr-2 h-4 w-4" aria-hidden="true" />
              Як перекласти
            </>
          ) : (
            <>
              <Sparkles className="mr-2 h-4 w-4" aria-hidden="true" />
              Перевірити
            </>
          )}
        </Button>
      </form>

      {!aiResult && !isAnalyzing ? (
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1 font-medium text-foreground/80">
            <Languages className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            Спробуй українською ({topic.titleUk}):
          </span>
          {topic.quickExamplesUk.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => {
                onInputChange(sample);
                onSubmitSentence(sample);
              }}
              className={cn(
                "rounded-full border border-border/70 bg-card/70 px-2.5 py-0.5 text-xs text-foreground/90 transition-colors hover:border-primary/40 hover:bg-primary/10 hover:text-foreground",
                FOCUS_RING_CLASS,
              )}
            >
              «{sample}»
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
