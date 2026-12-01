"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { Anchor } from "lucide-react";
import { ChartWorkspaceCard } from "@/components/grammar-charts/shared/chart-workspace-card";
import {
  PrepositionsChartView,
  type PrepositionsCustomSpotlight,
} from "@/components/tense-detector/prepositions-chart-view";
import type { GrammarChartTopicModuleProps } from "@/lib/grammar/charts/types";
import {
  ALL_PREPOSITION_RULES,
  PREPOSITIONS_ANCHOR_RULE_UK,
  type PrepositionAxisFilter,
  type PrepositionKey,
  type PrepositionRuleItem,
} from "@/lib/grammar/prepositions-chart-data";

interface ManualPrepositionState {
  forTick: number;
  activeTier: PrepositionKey | null;
  axisFilter: PrepositionAxisFilter;
  selectedRuleId: string | null;
  focusedRuleId: string | null;
}

export function PrepositionsTopicModule({
  aiResult,
  analysisTick,
  onReset,
  feedbackPanel,
}: GrammarChartTopicModuleProps) {
  const reduceMotion = useReducedMotion();
  const chartRef = useRef<HTMLDivElement | null>(null);
  const [manualState, setManualState] = useState<ManualPrepositionState | null>(
    null,
  );

  const derivedAiState = useMemo(() => {
    if (
      analysisTick === 0 ||
      !aiResult ||
      aiResult.detectedMode !== "prepositions"
    ) {
      return null;
    }

    const choice = aiResult.prepositionChoice ?? "in";
    const axis = aiResult.prepositionAxis ?? "both";
    const matchedRuleIds = aiResult.prepositionRuleIds ?? [];
    const matchedRules = ALL_PREPOSITION_RULES.filter((rule) =>
      matchedRuleIds.includes(rule.id),
    );
    const hasMatchedTime = matchedRules.some((rule) => rule.axis === "time");
    const hasMatchedPlace = matchedRules.some((rule) => rule.axis === "place");
    const derivedAxisFilter: PrepositionAxisFilter =
      matchedRules.length > 0
        ? hasMatchedTime && hasMatchedPlace
          ? "all"
          : hasMatchedTime
            ? "time"
            : "place"
        : axis === "both"
          ? "all"
          : axis;

    const customSpotlight: PrepositionsCustomSpotlight = {
      preposition: choice,
      axis,
      matchedRuleIds,
      sentenceTagged:
        aiResult.prepositionExampleTagged || aiResult.correctedSentence,
      labelUk: aiResult.shortLabelUk || "Приклад на дошці",
      contrastNoteUk:
        aiResult.prepositionContrastNoteUk ?? aiResult.explanationUk,
    };

    return {
      activeTier: choice,
      axisFilter: derivedAxisFilter,
      selectedRuleId: matchedRuleIds[0] ?? "in-time-parts-of-day",
      focusedRuleId: null as string | null,
      customSpotlight,
    };
  }, [aiResult, analysisTick]);

  const activeManualState =
    manualState && manualState.forTick === analysisTick ? manualState : null;

  const activeTier =
    activeManualState?.activeTier ?? derivedAiState?.activeTier ?? null;
  const axisFilter =
    activeManualState?.axisFilter ?? derivedAiState?.axisFilter ?? "all";
  const selectedRuleId =
    activeManualState?.selectedRuleId ??
    derivedAiState?.selectedRuleId ??
    "in-time-parts-of-day";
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
      aria-label={PREPOSITIONS_ANCHOR_RULE_UK}
      className="flex h-full min-h-0 items-center gap-3.5 rounded-xl border border-primary/45 bg-gradient-to-r from-primary/14 via-primary/8 to-card/70 px-4 py-3 text-left shadow-xs lg:col-span-2"
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary/35 bg-primary/15 text-primary shadow-2xs">
        <Anchor className="h-5 w-5" aria-hidden="true" />
      </div>
      <div className="min-w-0 space-y-1">
        <p className="text-sm font-semibold leading-snug text-foreground sm:text-base">
          Опора{" "}
          <span className="mx-0.5 inline-flex items-center rounded-md border border-rose-500/45 bg-rose-500/20 px-1.5 py-0.5 text-xs font-extrabold uppercase tracking-wide text-rose-700 dark:text-rose-300">
            ON
          </span>
          : для часу — дні й дати, для місця — вулиці.
        </p>
        <p className="text-sm font-semibold leading-snug text-foreground sm:text-base">
          Усе що більше —{" "}
          <span className="mx-0.5 inline-flex items-center rounded-md border border-emerald-500/45 bg-emerald-500/20 px-1.5 py-0.5 text-xs font-extrabold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
            IN
          </span>
          , усе що менше —{" "}
          <span className="mx-0.5 inline-flex items-center rounded-md border border-violet-500/45 bg-violet-500/20 px-1.5 py-0.5 text-xs font-extrabold uppercase tracking-wide text-violet-700 dark:text-violet-300">
            AT
          </span>
          .
        </p>
      </div>
    </div>
  );

  return (
    <ChartWorkspaceCard
      title="Прийменники часу та місця"
      onReset={onReset}
      leftSummary={leftSummary}
      feedbackPanel={feedbackPanel}
    >
      <div ref={chartRef} className="scroll-my-4">
        <PrepositionsChartView
          activeTier={activeTier}
          onSelectTier={(nextTier) => {
            setManualState({
              forTick: analysisTick,
              activeTier: nextTier,
              axisFilter: nextTier === null ? "all" : axisFilter,
              selectedRuleId,
              focusedRuleId: null,
            });
          }}
          axisFilter={axisFilter}
          selectedRuleId={selectedRuleId}
          focusedRuleId={focusedRuleId}
          onSelectRule={(rule: PrepositionRuleItem) => {
            if (focusedRuleId === rule.id) {
              setManualState({
                forTick: analysisTick,
                activeTier: null,
                axisFilter: "all",
                selectedRuleId,
                focusedRuleId: null,
              });
            } else {
              setManualState({
                forTick: analysisTick,
                activeTier: rule.preposition,
                axisFilter: rule.axis,
                selectedRuleId: rule.id,
                focusedRuleId: rule.id,
              });
            }
          }}
          customSpotlight={customSpotlight}
          onClearCustomSpotlight={() => {
            setManualState({
              forTick: analysisTick,
              activeTier: null,
              axisFilter: "all",
              selectedRuleId: "in-time-parts-of-day",
              focusedRuleId: null,
            });
          }}
        />
      </div>
    </ChartWorkspaceCard>
  );
}
