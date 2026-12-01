"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { Anchor } from "lucide-react";
import { ChartWorkspaceCard } from "@/components/grammar-charts/shared/chart-workspace-card";
import {
  ArticlesChartView,
  type ArticlesCustomSpotlight,
} from "@/components/tense-detector/articles-chart-view";
import {
  ARTICLES_ANCHOR_RULE_UK,
  type ArticleKey,
  type ArticleRuleItem,
} from "@/lib/grammar/articles-chart-data";
import type { GrammarChartTopicModuleProps } from "@/lib/grammar/charts/types";

interface ManualArticleState {
  forTick: number;
  activeGroup: ArticleKey | null;
  selectedRuleId: string | null;
  focusedRuleId: string | null;
}

export function ArticlesTopicModule({
  aiResult,
  analysisTick,
  onReset,
  feedbackPanel,
}: GrammarChartTopicModuleProps) {
  const reduceMotion = useReducedMotion();
  const chartRef = useRef<HTMLDivElement | null>(null);
  const [manualState, setManualState] = useState<ManualArticleState | null>(
    null,
  );

  const derivedAiState = useMemo(() => {
    if (
      analysisTick === 0 ||
      !aiResult ||
      aiResult.detectedMode !== "articles"
    ) {
      return null;
    }

    const choice = aiResult.articleChoice ?? "the";
    const matchedRuleIds = aiResult.articleRuleIds ?? [];
    const customSpotlight: ArticlesCustomSpotlight = {
      article: choice,
      matchedRuleIds,
      sentenceTagged:
        aiResult.articleExampleTagged || aiResult.correctedSentence,
      labelUk: aiResult.shortLabelUk || "Приклад на дошці",
      contrastNoteUk:
        aiResult.articleContrastNoteUk ?? aiResult.explanationUk,
    };

    return {
      activeGroup: choice,
      selectedRuleId: matchedRuleIds[0] ?? "a-first-mention",
      customSpotlight,
    };
  }, [aiResult, analysisTick]);

  const activeManualState =
    manualState && manualState.forTick === analysisTick ? manualState : null;

  const activeGroup =
    activeManualState?.activeGroup ?? derivedAiState?.activeGroup ?? null;
  const selectedRuleId =
    activeManualState?.selectedRuleId ??
    derivedAiState?.selectedRuleId ??
    "a-first-mention";
  const focusedRuleId = activeManualState?.focusedRuleId ?? null;
  const customSpotlight = activeManualState
    ? null
    : (derivedAiState?.customSpotlight ?? null);

  useEffect(() => {
    if (analysisTick === 0 || !derivedAiState) return;

    let frame1 = 0;
    let frame2 = 0;
    frame1 = requestAnimationFrame(() => {
      frame2 = requestAnimationFrame(() => {
        const target = chartRef.current;
        if (!target) return;
        const fitsInViewport =
          target.getBoundingClientRect().height <= window.innerHeight - 96;
        target.scrollIntoView({
          behavior: reduceMotion ? "auto" : "smooth",
          block: fitsInViewport ? "center" : "end",
        });
      });
    });

    return () => {
      cancelAnimationFrame(frame1);
      cancelAnimationFrame(frame2);
    };
  }, [analysisTick, derivedAiState, reduceMotion]);

  const leftSummary = (
    <div
      aria-label={ARTICLES_ANCHOR_RULE_UK}
      className="flex h-full min-h-0 items-center gap-3.5 rounded-xl border border-primary/45 bg-gradient-to-r from-primary/14 via-primary/8 to-card/70 px-4 py-3 text-left shadow-xs lg:col-span-2"
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary/35 bg-primary/15 text-primary shadow-2xs">
        <Anchor className="h-5 w-5" aria-hidden="true" />
      </div>
      <div className="min-w-0 space-y-1">
        <p className="text-sm font-semibold leading-snug text-foreground sm:text-base">
          <span className="mr-1 inline-flex items-center rounded-md border border-emerald-500/45 bg-emerald-500/20 px-1.5 py-0.5 text-xs font-extrabold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
            A / AN
          </span>
          — вперше, професія, будь-який один (злічувана однина).
        </p>
        <p className="text-sm font-semibold leading-snug text-foreground sm:text-base">
          <span className="mr-1 inline-flex items-center rounded-md border border-rose-500/45 bg-rose-500/20 px-1.5 py-0.5 text-xs font-extrabold uppercase tracking-wide text-rose-700 dark:text-rose-300">
            THE
          </span>
          — конкретне, вже відоме, унікальне;{" "}
          <span className="mx-0.5 inline-flex items-center rounded-md border border-violet-500/45 bg-violet-500/20 px-1.5 py-0.5 text-xs font-extrabold uppercase tracking-wide text-violet-700 dark:text-violet-300">
            Ø
          </span>
          — множина й незлічувані загалом.
        </p>
      </div>
    </div>
  );

  return (
    <ChartWorkspaceCard
      title="Артиклі (A / AN · THE · Ø)"
      onReset={onReset}
      leftSummary={leftSummary}
      feedbackPanel={feedbackPanel}
    >
      <div ref={chartRef} className="scroll-my-4">
        <ArticlesChartView
          activeGroup={activeGroup}
          onSelectGroup={(nextGroup) => {
            setManualState({
              forTick: analysisTick,
              activeGroup: nextGroup,
              selectedRuleId,
              focusedRuleId: null,
            });
          }}
          selectedRuleId={selectedRuleId}
          focusedRuleId={focusedRuleId}
          onSelectRule={(rule: ArticleRuleItem) => {
            if (focusedRuleId === rule.id) {
              setManualState({
                forTick: analysisTick,
                activeGroup: null,
                selectedRuleId,
                focusedRuleId: null,
              });
            } else {
              setManualState({
                forTick: analysisTick,
                activeGroup: rule.article,
                selectedRuleId: rule.id,
                focusedRuleId: rule.id,
              });
            }
          }}
          customSpotlight={customSpotlight}
          onClearCustomSpotlight={() => {
            setManualState({
              forTick: analysisTick,
              activeGroup: null,
              selectedRuleId: "a-first-mention",
              focusedRuleId: null,
            });
          }}
        />
      </div>
    </ChartWorkspaceCard>
  );
}
