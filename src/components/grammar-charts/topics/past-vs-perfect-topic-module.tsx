"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { Anchor, ArrowDown, CheckCircle2, HelpCircle, RotateCcw, Sparkles } from "lucide-react";
import {
  FOCUS_RING_CLASS,
  HighlightedSegments,
} from "@/components/grammar-charts/shared/chart-motion";
import { ChartWorkspaceCard } from "@/components/grammar-charts/shared/chart-workspace-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { parseTaggedSentence } from "@/lib/grammar/charts/tagging";
import {
  ALL_PAST_VS_PERFECT_RULES,
  PAST_VS_PERFECT_ANCHOR_RULE_UK,
  PAST_VS_PERFECT_COMPARISON_PAIRS,
  type PastVsPerfectChoice,
  type PastVsPerfectRuleItem,
} from "@/lib/grammar/charts/topics/past-vs-perfect/data";
import type { GrammarChartTopicModuleProps } from "@/lib/grammar/charts/types";
import { cn } from "@/lib/utils";

interface ManualPastVsPerfectState {
  forTick: number;
  activeChoice: PastVsPerfectChoice | null;
  selectedRuleId: string | null;
  selectedPairId: string;
  clearCustomSpotlight: boolean;
}

export function PastVsPerfectTopicModule({
  aiResult,
  analysisTick,
  onReset,
  feedbackPanel,
}: GrammarChartTopicModuleProps) {
  const reduceMotion = useReducedMotion();
  const chartRef = useRef<HTMLDivElement | null>(null);
  const [manualState, setManualState] =
    useState<ManualPastVsPerfectState | null>(null);

  const derivedAiState = useMemo(() => {
    if (
      analysisTick === 0 ||
      !aiResult ||
      aiResult.detectedMode !== "past_vs_perfect"
    ) {
      return null;
    }

    const choice: PastVsPerfectChoice =
      aiResult.pastVsPerfectChoice ?? "past_simple";
    const ruleId =
      aiResult.pastVsPerfectRuleId ??
      (choice === "past_simple" ? "ps-yesterday" : "pp-no-time-result");

    return {
      choice,
      ruleId,
      cue:
        aiResult.pastVsPerfectCue ??
        (choice === "past_simple"
          ? "yesterday / last / ago / when"
          : "без маркера «коли»"),
      labelUk: aiResult.shortLabelUk || "Порівняння 2 речень",
      ukIdea: aiResult.originalSentence,
      pastSimpleTagged:
        aiResult.pastSimpleSentenceTagged || "I [[did]] it {{yesterday}}.",
      presentPerfectTagged:
        aiResult.presentPerfectSentenceTagged ||
        "I [[have]] {{already}} [[done]] it.",
      contrastNoteUk:
        aiResult.pastVsPerfectContrastNoteUk ?? aiResult.explanationUk,
    };
  }, [aiResult, analysisTick]);

  const activeManualState =
    manualState && manualState.forTick === analysisTick ? manualState : null;

  const isCustomSpotlight = Boolean(
    derivedAiState && !activeManualState?.clearCustomSpotlight,
  );
  const activeChoice: PastVsPerfectChoice | null = activeManualState
    ? activeManualState.activeChoice
    : (derivedAiState?.choice ?? null);
  const selectedRuleId: string | null = activeManualState
    ? activeManualState.selectedRuleId
    : (derivedAiState?.ruleId ?? null);
  const selectedPairId =
    activeManualState?.selectedPairId ?? PAST_VS_PERFECT_COMPARISON_PAIRS[0].id;

  const selectedPair =
    PAST_VS_PERFECT_COMPARISON_PAIRS.find((p) => p.id === selectedPairId) ??
    PAST_VS_PERFECT_COMPARISON_PAIRS[0];
  const selectedRule: PastVsPerfectRuleItem | null = selectedRuleId
    ? (ALL_PAST_VS_PERFECT_RULES.find((r) => r.id === selectedRuleId) ?? null)
    : null;

  const pastSimpleRules = ALL_PAST_VS_PERFECT_RULES.filter(
    (rule) => rule.choice === "past_simple",
  );
  const presentPerfectRules = ALL_PAST_VS_PERFECT_RULES.filter(
    (rule) => rule.choice === "present_perfect",
  );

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

  function selectBranch(choice: PastVsPerfectChoice) {
    setManualState((prev) => {
      const currChoice =
        prev && prev.forTick === analysisTick ? prev.activeChoice : activeChoice;
      const toggledOff =
        currChoice === choice &&
        !(prev && prev.forTick === analysisTick && prev.selectedRuleId) &&
        !isCustomSpotlight;

      if (toggledOff) {
        return {
          forTick: analysisTick,
          activeChoice: null,
          selectedRuleId: null,
          selectedPairId,
          clearCustomSpotlight: true,
        };
      }

      const matchingPair =
        PAST_VS_PERFECT_COMPARISON_PAIRS.find(
          (p) => p.recommendedChoice === choice,
        ) ?? selectedPair;

      return {
        forTick: analysisTick,
        activeChoice: choice,
        selectedRuleId: null,
        selectedPairId: matchingPair.id,
        clearCustomSpotlight: true,
      };
    });
  }

  function selectRule(rule: PastVsPerfectRuleItem) {
    setManualState((prev) => {
      const currRuleId =
        prev && prev.forTick === analysisTick
          ? prev.selectedRuleId
          : selectedRuleId;

      if (currRuleId === rule.id && !isCustomSpotlight) {
        return {
          forTick: analysisTick,
          activeChoice: null,
          selectedRuleId: null,
          selectedPairId,
          clearCustomSpotlight: true,
        };
      }

      const matchingPair =
        PAST_VS_PERFECT_COMPARISON_PAIRS.find((p) => p.ruleId === rule.id) ??
        selectedPair;

      return {
        forTick: analysisTick,
        activeChoice: rule.choice,
        selectedRuleId: rule.id,
        selectedPairId: matchingPair.id,
        clearCustomSpotlight: true,
      };
    });
  }

  function selectPair(pairId: string) {
    const pair = PAST_VS_PERFECT_COMPARISON_PAIRS.find((p) => p.id === pairId);
    if (!pair) return;
    setManualState({
      forTick: analysisTick,
      activeChoice: pair.recommendedChoice,
      selectedRuleId: pair.ruleId,
      selectedPairId: pair.id,
      clearCustomSpotlight: true,
    });
  }

  // Decide what 2 sentences are compared in the comparator panel below the flowchart
  const comparisonDisplay = (() => {
    if (isCustomSpotlight && derivedAiState) {
      return {
        source: "ai" as const,
        headerBadge: `AI · ${derivedAiState.labelUk}`,
        cueLabel: derivedAiState.cue,
        winner: derivedAiState.choice,
        pastSimpleTagged: derivedAiState.pastSimpleTagged,
        presentPerfectTagged: derivedAiState.presentPerfectTagged,
        pastSimpleSubnote:
          derivedAiState.choice === "past_simple"
            ? "Відповідає на «Коли?» (yesterday / last / ago / when)."
            : "Якби вказали конкретний час у минулому (yesterday / ago).",
        presentPerfectSubnote:
          derivedAiState.choice === "present_perfect"
            ? "Без точного «коли» — фокус на результаті / досвіді зараз."
            : "Якби прибрали «коли?» й говорили про результат чи досвід зараз.",
        contrastNoteUk: derivedAiState.contrastNoteUk,
      };
    }

    if (selectedRule) {
      const pastTagged =
        selectedRule.choice === "past_simple"
          ? selectedRule.sampleTagged
          : selectedRule.contrastTagged;
      const perfectTagged =
        selectedRule.choice === "present_perfect"
          ? selectedRule.sampleTagged
          : selectedRule.contrastTagged;

      return {
        source: "rule" as const,
        headerBadge: selectedRule.triggerLabel,
        cueLabel: selectedRule.categoryUk,
        winner: selectedRule.choice,
        pastSimpleTagged: pastTagged,
        presentPerfectTagged: perfectTagged,
        pastSimpleSubnote:
          selectedRule.choice === "past_simple"
            ? selectedRule.hintUk
            : "Контраст із точним минулим маркером «коли».",
        presentPerfectSubnote:
          selectedRule.choice === "present_perfect"
            ? selectedRule.hintUk
            : "Контраст без маркера «коли» (факт / досвід / результат).",
        contrastNoteUk: selectedRule.contrastNoteUk,
      };
    }

    return {
      source: "pair" as const,
      headerBadge: selectedPair.labelUk,
      cueLabel: selectedPair.cueLabel,
      winner: activeChoice ?? selectedPair.recommendedChoice,
      pastSimpleTagged: selectedPair.pastSimpleTagged,
      presentPerfectTagged: selectedPair.presentPerfectTagged,
      pastSimpleSubnote: selectedPair.pastSimpleReasonUk,
      presentPerfectSubnote: selectedPair.presentPerfectReasonUk,
      contrastNoteUk: `Ідея: «${selectedPair.ukIdea}» — порівняй 2 варіанти залежно від питання «Коли?».`,
    };
  })();

  const pastParsed = parseTaggedSentence(
    comparisonDisplay.pastSimpleTagged,
    "amber",
    "amber",
    "sky",
  );
  const perfectParsed = parseTaggedSentence(
    comparisonDisplay.presentPerfectTagged,
    "emerald",
    "emerald",
    "sky",
  );

  const isPastFocused = activeChoice === "past_simple";
  const isPerfectFocused = activeChoice === "present_perfect";

  const leftSummary = (
    <div
      aria-label={PAST_VS_PERFECT_ANCHOR_RULE_UK}
      className="flex h-full min-h-0 items-center gap-3.5 rounded-xl border border-primary/45 bg-gradient-to-r from-primary/14 via-primary/8 to-card/70 px-4 py-3 text-left shadow-xs lg:col-span-2"
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary/35 bg-primary/15 text-primary shadow-2xs">
        <Anchor className="h-5 w-5" aria-hidden="true" />
      </div>
      <div className="min-w-0 space-y-1">
        <p className="text-sm font-semibold leading-snug text-foreground sm:text-base">
          Головне питання:{" "}
          <span className="font-bold text-primary">«Коли відбулася дія?»</span>
        </p>
        <p className="text-xs leading-snug text-foreground/90 sm:text-sm">
          <span className="mr-1 inline-flex items-center rounded-md border border-amber-500/45 bg-amber-500/20 px-1.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-amber-700 dark:text-amber-300">
            Yesterday / last / ago / when
          </span>
          → Past Simple ·{" "}
          <span className="mx-0.5 inline-flex items-center rounded-md border border-emerald-500/45 bg-emerald-500/20 px-1.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
            Усе інше
          </span>
          → Present Perfect.
        </p>
      </div>
    </div>
  );

  return (
    <ChartWorkspaceCard
      title="Past Simple vs Present Perfect"
      onReset={onReset}
      leftSummary={leftSummary}
      feedbackPanel={feedbackPanel}
    >
      <div ref={chartRef} className="scroll-my-4 space-y-5">
        {/* ── DECISION FLOWCHART DIAGRAM ──────────────────────────── */}
        <div className="rounded-2xl border border-border/70 bg-background/45 p-4 sm:p-6">
          {/* Root Question Node */}
          <div className="mx-auto flex max-w-sm flex-col items-center">
            <div className="w-full rounded-2xl border-2 border-border/80 bg-card px-5 py-3.5 text-center shadow-xs">
              <div className="flex items-center justify-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <HelpCircle
                  className="h-3.5 w-3.5 text-primary"
                  aria-hidden="true"
                />
                Переклад <span className="font-extrabold text-foreground">МИНУЛОГО</span> українською
              </div>
              <p className="mt-1 text-base font-bold tracking-tight text-foreground sm:text-lg">
                Коли відбулася дія?
              </p>
              {activeChoice ? (
                <div className="mt-2 flex justify-center">
                  <Badge
                    variant="outline"
                    className={cn(
                      "px-2.5 py-0.5 text-[11px] font-semibold",
                      isPastFocused
                        ? "border-amber-500/40 bg-amber-500/12 text-amber-700 dark:text-amber-300"
                        : "border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
                    )}
                  >
                    {comparisonDisplay.cueLabel}
                  </Badge>
                </div>
              ) : null}
            </div>
          </div>

          {/* Orthogonal Branch Connectors (Desktop SVG + clickable condition labels) */}
          <div className="relative mx-auto hidden h-28 w-full max-w-4xl md:block">
            <svg
              viewBox="0 0 800 112"
              preserveAspectRatio="none"
              aria-hidden="true"
              className="pointer-events-none h-full w-full overflow-visible"
            >
              <defs>
                <marker
                  id="pvp-arrow-amber"
                  markerWidth="8"
                  markerHeight="8"
                  refX="4"
                  refY="4"
                  orient="auto"
                >
                  <path d="M0,1 L7,4 L0,7 Z" fill="#f59e0b" />
                </marker>
                <marker
                  id="pvp-arrow-emerald"
                  markerWidth="8"
                  markerHeight="8"
                  refX="4"
                  refY="4"
                  orient="auto"
                >
                  <path d="M0,1 L7,4 L0,7 Z" fill="#10b981" />
                </marker>
                <marker
                  id="pvp-arrow-muted"
                  markerWidth="8"
                  markerHeight="8"
                  refX="4"
                  refY="4"
                  orient="auto"
                >
                  <path d="M0,1 L7,4 L0,7 Z" fill="currentColor" />
                </marker>
              </defs>

              {/* Left orthogonal branch */}
              <path
                d="M 400 0 L 400 44 Q 400 54 390 54 L 200 54 Q 190 54 190 64 L 190 104"
                fill="none"
                stroke={isPastFocused ? "#f59e0b" : "currentColor"}
                strokeWidth={isPastFocused ? 2.5 : 1.75}
                className={cn(
                  "transition-colors duration-200",
                  !isPastFocused && "text-border",
                  isPerfectFocused && "opacity-35",
                )}
                markerEnd={
                  isPastFocused
                    ? "url(#pvp-arrow-amber)"
                    : "url(#pvp-arrow-muted)"
                }
              />

              {/* Right orthogonal branch */}
              <path
                d="M 400 0 L 400 44 Q 400 54 410 54 L 600 54 Q 610 54 610 64 L 610 104"
                fill="none"
                stroke={isPerfectFocused ? "#10b981" : "currentColor"}
                strokeWidth={isPerfectFocused ? 2.5 : 1.75}
                className={cn(
                  "transition-colors duration-200",
                  !isPerfectFocused && "text-border",
                  isPastFocused && "opacity-35",
                )}
                markerEnd={
                  isPerfectFocused
                    ? "url(#pvp-arrow-emerald)"
                    : "url(#pvp-arrow-muted)"
                }
              />
            </svg>

            {/* Left branch pill */}
            <button
              type="button"
              onClick={() => selectBranch("past_simple")}
              className={cn(
                "absolute left-[23.75%] top-[54px] -translate-x-1/2 -translate-y-1/2 rounded-full border px-3 py-1 text-xs font-semibold shadow-xs transition-all",
                FOCUS_RING_CLASS,
                isPastFocused
                  ? "border-amber-500/60 bg-amber-500/15 text-amber-800 ring-2 ring-amber-400/35 dark:text-amber-200"
                  : isPerfectFocused
                    ? "border-border/50 bg-card/70 text-muted-foreground opacity-50 hover:opacity-90"
                    : "border-border/80 bg-card text-foreground hover:border-amber-500/45",
              )}
            >
              Yesterday / last / ago / when
            </button>

            {/* Right branch pill */}
            <button
              type="button"
              onClick={() => selectBranch("present_perfect")}
              className={cn(
                "absolute left-[76.25%] top-[54px] -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-semibold shadow-xs transition-all",
                FOCUS_RING_CLASS,
                isPerfectFocused
                  ? "border-emerald-500/60 bg-emerald-500/15 text-emerald-800 ring-2 ring-emerald-400/35 dark:text-emerald-200"
                  : isPastFocused
                    ? "border-border/50 bg-card/70 text-muted-foreground opacity-50 hover:opacity-90"
                    : "border-border/80 bg-card text-foreground hover:border-emerald-500/45",
              )}
            >
              Усе, крім yesterday / last / ago / when
            </button>
          </div>

          {/* Mobile Compact Branch Pills */}
          <div className="my-3 grid grid-cols-1 gap-2 md:hidden">
            <div className="flex items-center justify-center text-muted-foreground">
              <ArrowDown className="h-4 w-4" aria-hidden="true" />
            </div>
          </div>

          {/* Two Interactive Outcome Cards */}
          <div className="mx-auto grid max-w-4xl grid-cols-1 gap-4 md:grid-cols-2">
            {/* LEFT CARD: Past Simple */}
            <div
              className={cn(
                "flex flex-col rounded-2xl border-2 bg-card/85 p-4 transition-all",
                isPastFocused
                  ? "border-amber-500/65 bg-amber-500/[0.06] shadow-sm ring-1 ring-amber-400/30"
                  : isPerfectFocused
                    ? "border-border/50 opacity-50 hover:opacity-85"
                    : "border-border/75 hover:border-amber-500/45",
              )}
            >
              <button
                type="button"
                onClick={() => selectBranch("past_simple")}
                className={cn(
                  "flex w-full items-start justify-between gap-2 rounded-lg text-left",
                  FOCUS_RING_CLASS,
                )}
              >
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                    Є маркер «коли»
                  </span>
                  <h3 className="text-lg font-bold tracking-tight text-foreground sm:text-xl">
                    Past Simple
                  </h3>
                </div>
                <code className="rounded-lg border border-amber-500/35 bg-amber-500/12 px-2.5 py-1 font-mono text-xs font-bold text-amber-700 dark:text-amber-300">
                  V2 / did + V0
                </code>
              </button>

              <p className="mt-1 text-xs text-muted-foreground md:hidden">
                Умова: Yesterday / last / ago / when
              </p>

              <div className="mt-3 space-y-1.5">
                {pastSimpleRules.map((rule) => {
                  const isRuleActive = selectedRuleId === rule.id;
                  return (
                    <button
                      key={rule.id}
                      type="button"
                      onClick={() => selectRule(rule)}
                      className={cn(
                        "flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition-all",
                        FOCUS_RING_CLASS,
                        isRuleActive
                          ? "border-amber-500/60 bg-amber-500/15 font-semibold text-foreground shadow-2xs"
                          : "border-border/60 bg-background/55 text-muted-foreground hover:border-amber-500/40 hover:text-foreground",
                      )}
                    >
                      <span className="font-mono font-semibold text-amber-700 dark:text-amber-300">
                        {rule.triggerLabel}
                      </span>
                      <span className="truncate text-right text-[11px]">
                        {rule.categoryUk}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* RIGHT CARD: Present Perfect */}
            <div
              className={cn(
                "flex flex-col rounded-2xl border-2 bg-card/85 p-4 transition-all",
                isPerfectFocused
                  ? "border-emerald-500/65 bg-emerald-500/[0.06] shadow-sm ring-1 ring-emerald-400/30"
                  : isPastFocused
                    ? "border-border/50 opacity-50 hover:opacity-85"
                    : "border-border/75 hover:border-emerald-500/45",
              )}
            >
              <button
                type="button"
                onClick={() => selectBranch("present_perfect")}
                className={cn(
                  "flex w-full items-start justify-between gap-2 rounded-lg text-left",
                  FOCUS_RING_CLASS,
                )}
              >
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                    Усе, крім yesterday / last / ago / when
                  </span>
                  <h3 className="text-lg font-bold tracking-tight text-foreground sm:text-xl">
                    Present Perfect
                  </h3>
                </div>
                <code className="rounded-lg border border-emerald-500/35 bg-emerald-500/12 px-2.5 py-1 font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  have / has + V3
                </code>
              </button>

              <p className="mt-1 text-xs text-muted-foreground md:hidden">
                Умова: Усе інше (без маркера «коли»)
              </p>

              <div className="mt-3 space-y-1.5">
                {presentPerfectRules.map((rule) => {
                  const isRuleActive = selectedRuleId === rule.id;
                  return (
                    <button
                      key={rule.id}
                      type="button"
                      onClick={() => selectRule(rule)}
                      className={cn(
                        "flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition-all",
                        FOCUS_RING_CLASS,
                        isRuleActive
                          ? "border-emerald-500/60 bg-emerald-500/15 font-semibold text-foreground shadow-2xs"
                          : "border-border/60 bg-background/55 text-muted-foreground hover:border-emerald-500/40 hover:text-foreground",
                      )}
                    >
                      <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-300">
                        {rule.triggerLabel}
                      </span>
                      <span className="truncate text-right text-[11px]">
                        {rule.categoryUk}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* ── 2-SENTENCE DECISION COMPARATOR ───────────────────────── */}
        <div className="space-y-3 rounded-2xl border border-border/70 bg-background/55 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant="outline"
                className="border-primary/35 bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary"
              >
                <Sparkles className="mr-1 h-3 w-3" aria-hidden="true" />
                {comparisonDisplay.headerBadge}
              </Badge>
              <span className="text-xs text-muted-foreground">
                Порівняння 2 речень · клікни варіант, щоб підсвітити гілку на схемі
              </span>
            </div>

            {isCustomSpotlight || selectedRuleId || activeChoice ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() =>
                  setManualState({
                    forTick: analysisTick,
                    activeChoice: null,
                    selectedRuleId: null,
                    selectedPairId: PAST_VS_PERFECT_COMPARISON_PAIRS[0].id,
                    clearCustomSpotlight: true,
                  })
                }
                className="h-7 px-2.5 text-xs text-muted-foreground hover:text-foreground"
              >
                <RotateCcw className="mr-1 h-3 w-3" aria-hidden="true" />
                До прикладів схеми
              </Button>
            ) : null}
          </div>

          {!isCustomSpotlight ? (
            <div className="flex flex-wrap items-center gap-1.5">
              {PAST_VS_PERFECT_COMPARISON_PAIRS.map((pair) => {
                const isPairActive =
                  !selectedRuleId && selectedPair.id === pair.id;
                return (
                  <button
                    key={pair.id}
                    type="button"
                    aria-pressed={isPairActive}
                    onClick={() => selectPair(pair.id)}
                    className={cn(
                      "rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                      FOCUS_RING_CLASS,
                      isPairActive
                        ? "border-primary/55 bg-primary/12 font-semibold text-primary"
                        : "border-border/60 bg-card/70 text-muted-foreground hover:border-border hover:text-foreground",
                    )}
                  >
                    {pair.labelUk}
                  </button>
                );
              })}
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {/* Sentence A: Past Simple */}
            <button
              type="button"
              onClick={() => selectBranch("past_simple")}
              className={cn(
                "flex flex-col justify-between gap-2.5 rounded-xl border p-3.5 text-left transition-all",
                FOCUS_RING_CLASS,
                comparisonDisplay.winner === "past_simple"
                  ? "border-amber-500/60 bg-amber-500/[0.08] ring-1 ring-amber-400/35"
                  : "border-border/65 bg-card/75 opacity-80 hover:opacity-100",
              )}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                  Past Simple · Є «коли?»
                </span>
                {comparisonDisplay.winner === "past_simple" ? (
                  <Badge
                    variant="outline"
                    className="gap-1 border-amber-500/45 bg-amber-500/15 px-2 py-0 text-[10px] font-semibold text-amber-700 dark:text-amber-300"
                  >
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    Обрано за схемою
                  </Badge>
                ) : (
                  <span className="text-[10px] font-medium text-muted-foreground">
                    Порівняння
                  </span>
                )}
              </div>
              <p className="text-sm font-medium leading-relaxed text-foreground sm:text-base">
                <HighlightedSegments
                  segments={pastParsed.segments}
                  badgeClassName="py-0"
                />
              </p>
              <p className="text-xs leading-snug text-muted-foreground">
                {comparisonDisplay.pastSimpleSubnote}
              </p>
            </button>

            {/* Sentence B: Present Perfect */}
            <button
              type="button"
              onClick={() => selectBranch("present_perfect")}
              className={cn(
                "flex flex-col justify-between gap-2.5 rounded-xl border p-3.5 text-left transition-all",
                FOCUS_RING_CLASS,
                comparisonDisplay.winner === "present_perfect"
                  ? "border-emerald-500/60 bg-emerald-500/[0.08] ring-1 ring-emerald-400/35"
                  : "border-border/65 bg-card/75 opacity-80 hover:opacity-100",
              )}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  Present Perfect · Усе інше
                </span>
                {comparisonDisplay.winner === "present_perfect" ? (
                  <Badge
                    variant="outline"
                    className="gap-1 border-emerald-500/45 bg-emerald-500/15 px-2 py-0 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300"
                  >
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    Обрано за схемою
                  </Badge>
                ) : (
                  <span className="text-[10px] font-medium text-muted-foreground">
                    Порівняння
                  </span>
                )}
              </div>
              <p className="text-sm font-medium leading-relaxed text-foreground sm:text-base">
                <HighlightedSegments
                  segments={perfectParsed.segments}
                  badgeClassName="py-0"
                />
              </p>
              <p className="text-xs leading-snug text-muted-foreground">
                {comparisonDisplay.presentPerfectSubnote}
              </p>
            </button>
          </div>

          <p className="rounded-lg border border-border/60 bg-card/60 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
            {comparisonDisplay.contrastNoteUk}
          </p>
        </div>
      </div>
    </ChartWorkspaceCard>
  );
}
