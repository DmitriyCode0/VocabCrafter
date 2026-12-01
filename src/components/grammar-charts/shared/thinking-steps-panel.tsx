"use client";

import { AlertTriangle, ArrowRight, ChevronUp, Lightbulb } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { getGrammarChartTopic } from "@/lib/grammar/charts/registry";
import type { AIAnalysisResult } from "@/lib/grammar/charts/types";
import { isThinkingPanelEnabledForMode } from "@/lib/grammar/tense-detector-rollout";

interface ThinkingStepsPanelProps {
  aiResult: AIAnalysisResult | null;
  visible: boolean;
  onCollapse: () => void;
}

export function ThinkingStepsPanel({
  aiResult,
  visible,
  onCollapse,
}: ThinkingStepsPanelProps) {
  if (
    !aiResult ||
    !visible ||
    !isThinkingPanelEnabledForMode(aiResult.detectedMode) ||
    !aiResult.thinkingSteps?.length
  ) {
    return null;
  }

  const detectedTopic = getGrammarChartTopic(aiResult.detectedMode);

  return (
    <Card className="border-primary/30 bg-primary/[0.03] shadow-xs">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b border-border/50 px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/15 text-primary">
            <Lightbulb className="h-4 w-4" aria-hidden="true" />
          </div>
          <span className="text-sm font-bold tracking-tight">
            {aiResult.inputLanguage === "uk"
              ? "Хід думок · UA → EN"
              : "Логіка вибору граматики"}
          </span>
          <Badge
            variant="outline"
            className="border-primary/30 bg-primary/10 text-[11px] font-semibold text-primary"
          >
            {detectedTopic.titleUk}
          </Badge>
          <Badge variant="secondary" className="font-mono text-[11px]">
            {aiResult.detectedTitle}
          </Badge>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-7 px-2 text-xs text-muted-foreground"
          onClick={onCollapse}
        >
          Згорнути
          <ChevronUp className="ml-1 h-3.5 w-3.5" aria-hidden="true" />
        </Button>
      </CardHeader>

      <CardContent className="space-y-3 p-4 sm:p-5">
        {aiResult.inputLanguage === "uk" ? (
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border/60 bg-background/75 px-3.5 py-2.5 text-sm">
            <span className="rounded bg-sky-500/12 px-1.5 py-0.5 text-[11px] font-bold text-sky-700 dark:text-sky-300">
              UA
            </span>
            <span className="text-muted-foreground">
              {aiResult.originalSentence}
            </span>
            <ArrowRight
              className="h-4 w-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <span className="rounded bg-emerald-500/12 px-1.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
              EN
            </span>
            <span className="font-semibold text-foreground">
              {aiResult.correctedSentence}
            </span>
          </div>
        ) : null}

        {aiResult.fitsCurrentTopic === false && aiResult.topicScopeNoteUk ? (
          <div className="rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-xs text-sky-800 dark:text-sky-200">
            <span className="font-semibold">
              У межах теми «{detectedTopic.titleUk}»:{" "}
            </span>
            {aiResult.topicScopeNoteUk}
          </div>
        ) : null}

        <div className="grid gap-3 md:grid-cols-3">
          {aiResult.thinkingSteps.map((step, index) => (
            <div
              key={`${step.stepTitle}-${index}`}
              className="flex flex-col justify-between gap-2 rounded-xl border border-border/70 bg-card/85 p-3 shadow-2xs"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold tracking-tight text-foreground">
                    {step.stepTitle}
                  </span>
                  {step.cueFromSentence ? (
                    <span className="max-w-[140px] truncate rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                      «{step.cueFromSentence}»
                    </span>
                  ) : null}
                </div>
                <p className="text-xs leading-snug text-muted-foreground">
                  {step.questionUk}
                </p>
              </div>

              <div className="space-y-1.5 pt-1">
                <Badge
                  variant="outline"
                  className="w-fit border-primary/35 bg-primary/12 text-xs font-semibold text-primary"
                >
                  {step.decisionChip}
                </Badge>
                <p className="text-xs leading-snug text-foreground/85">
                  {step.reasonUk}
                </p>
              </div>
            </div>
          ))}
        </div>

        {aiResult.ukTrapNote ? (
          <div className="flex items-start gap-2 rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-200">
            <AlertTriangle
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400"
              aria-hidden="true"
            />
            <div>
              <span className="font-bold">Пастка української: </span>
              {aiResult.ukTrapNote}
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
