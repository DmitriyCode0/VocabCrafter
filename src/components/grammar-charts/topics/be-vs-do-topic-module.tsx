"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import {
  Anchor,
  ArrowDown,
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import {
  FOCUS_RING_CLASS,
  HighlightedSegments,
} from "@/components/grammar-charts/shared/chart-motion";
import { ChartWorkspaceCard } from "@/components/grammar-charts/shared/chart-workspace-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { parseTaggedSentence } from "@/lib/grammar/charts/tagging";
import {
  BE_VS_DO_ANCHOR_RULE_UK,
  BE_VS_DO_POLARITY_OPTIONS,
  BE_VS_DO_PRONOUN_MAPPINGS,
  BE_VS_DO_TO_BE_EXAMPLES,
  BE_VS_DO_TO_BE_FORMS,
  BE_VS_DO_TO_DO_EXAMPLES,
  type BeVsDoBranch,
  type BeVsDoPolarity,
} from "@/lib/grammar/charts/topics/be-vs-do/data";
import type { GrammarChartTopicModuleProps } from "@/lib/grammar/charts/types";
import { cn } from "@/lib/utils";

interface ManualBeVsDoState {
  forTick: number;
  activeBranch: BeVsDoBranch | null;
  polarity: BeVsDoPolarity;
  clearCustomSpotlight: boolean;
}

export function BeVsDoTopicModule({
  aiResult,
  analysisTick,
  onReset,
  feedbackPanel,
}: GrammarChartTopicModuleProps) {
  const reduceMotion = useReducedMotion();
  const chartRef = useRef<HTMLDivElement | null>(null);
  const [manualState, setManualState] = useState<ManualBeVsDoState | null>(null);

  const derivedAiState = useMemo(() => {
    if (
      analysisTick === 0 ||
      !aiResult ||
      aiResult.detectedMode !== "be_vs_do"
    ) {
      return null;
    }

    const branch: BeVsDoBranch = aiResult.beVsDoBranch ?? "to_be";
    const polarity: BeVsDoPolarity = aiResult.beVsDoPolarity ?? "positive";
    const fallbackTagged = `[[${aiResult.correctedSentence}]]`;

    return {
      branch,
      polarity,
      subjectCue: aiResult.beVsDoSubjectCue ?? null,
      labelUk: aiResult.shortLabelUk || "Ваше речення",
      contrastNoteUk:
        aiResult.beVsDoContrastNoteUk ?? aiResult.explanationUk,
      forms: {
        positiveTagged:
          aiResult.beVsDoForms?.positiveTagged ?? fallbackTagged,
        negativeTagged:
          aiResult.beVsDoForms?.negativeTagged ?? fallbackTagged,
        questionTagged:
          aiResult.beVsDoForms?.questionTagged ?? fallbackTagged,
      },
    };
  }, [aiResult, analysisTick]);

  const activeManualState =
    manualState && manualState.forTick === analysisTick ? manualState : null;

  const isCustomSpotlight = Boolean(
    derivedAiState && !activeManualState?.clearCustomSpotlight,
  );
  const activeBranch: BeVsDoBranch | null = activeManualState
    ? activeManualState.activeBranch
    : (derivedAiState?.branch ?? null);
  const polarity: BeVsDoPolarity = activeManualState
    ? activeManualState.polarity
    : (derivedAiState?.polarity ?? "positive");

  const activePolarityMeta =
    BE_VS_DO_POLARITY_OPTIONS.find((opt) => opt.id === polarity) ??
    BE_VS_DO_POLARITY_OPTIONS[0];
  const toBeFormGroups = BE_VS_DO_TO_BE_FORMS[polarity];

  const isToDoFocused = activeBranch === "to_do";
  const isToBeFocused = activeBranch === "to_be";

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

  function selectBranch(nextBranch: BeVsDoBranch) {
    setManualState((prev) => {
      const currentBranch =
        prev && prev.forTick === analysisTick ? prev.activeBranch : activeBranch;
      const shouldToggleOff = currentBranch === nextBranch && !isCustomSpotlight;
      return {
        forTick: analysisTick,
        activeBranch: shouldToggleOff ? null : nextBranch,
        polarity,
        clearCustomSpotlight: prev?.clearCustomSpotlight ?? false,
      };
    });
  }

  function selectPolarity(nextPolarity: BeVsDoPolarity) {
    setManualState((prev) => ({
      forTick: analysisTick,
      activeBranch:
        prev && prev.forTick === analysisTick ? prev.activeBranch : activeBranch,
      polarity: nextPolarity,
      clearCustomSpotlight:
        prev && prev.forTick === analysisTick
          ? prev.clearCustomSpotlight
          : false,
    }));
  }

  function renderTaggedLine(tagged: string, primaryColor: "sky" | "amber") {
    const parsed = parseTaggedSentence(tagged, primaryColor, "emerald", "amber");
    return (
      <HighlightedSegments segments={parsed.segments} badgeClassName="py-0" />
    );
  }

  const leftSummary = (
    <div
      aria-label={BE_VS_DO_ANCHOR_RULE_UK}
      className="flex h-full min-h-0 items-center gap-3.5 rounded-xl border border-primary/45 bg-gradient-to-r from-primary/14 via-primary/8 to-card/70 px-4 py-3 text-left shadow-xs lg:col-span-2"
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary/35 bg-primary/15 text-primary shadow-2xs">
        <Anchor className="h-5 w-5" aria-hidden="true" />
      </div>
      <div className="min-w-0 space-y-1">
        <p className="text-sm font-semibold leading-snug text-foreground sm:text-base">
          Головне питання:{" "}
          <span className="font-bold text-primary">«В реченні є дієслово?»</span>
        </p>
        <p className="text-xs leading-snug text-foreground/90 sm:text-sm">
          <span className="mr-1 inline-flex items-center rounded-md border border-sky-500/45 bg-sky-500/20 px-1.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-sky-700 dark:text-sky-300">
            Так (TO DO)
          </span>
          {activePolarityMeta.toDoFormula} ·{" "}
          <span className="mx-0.5 inline-flex items-center rounded-md border border-rose-500/45 bg-rose-500/20 px-1.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-rose-700 dark:text-rose-300">
            Ні (TO BE)
          </span>
          {activePolarityMeta.toBeFormula}
        </p>
      </div>
    </div>
  );

  return (
    <ChartWorkspaceCard
      title="Present Simple: To Be vs To Do"
      onReset={onReset}
      leftSummary={leftSummary}
      feedbackPanel={feedbackPanel}
    >
      <div ref={chartRef} className="scroll-my-4 space-y-4">
        {/* ── 3 POLARITY SWITCHERS (+ / - / ?) ─────────────────────── */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/70 bg-background/55 px-3.5 py-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Тип речення
            </span>
            <div
              role="group"
              aria-label="Перемикач типу речення: +, -, ?"
              className="inline-flex rounded-xl border border-border/70 bg-card/80 p-1 shadow-2xs"
            >
              {BE_VS_DO_POLARITY_OPTIONS.map((opt) => {
                const isActive = polarity === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => selectPolarity(opt.id)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                      FOCUS_RING_CLASS,
                      isActive
                        ? "bg-primary text-primary-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <span
                      className={cn(
                        "inline-flex h-4 w-4 items-center justify-center rounded font-mono text-xs font-black",
                        isActive
                          ? "bg-primary-foreground/20 text-primary-foreground"
                          : "bg-muted text-foreground",
                      )}
                    >
                      {opt.symbol}
                    </span>
                    <span>{opt.labelUk}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {activeBranch || isCustomSpotlight ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() =>
                setManualState({
                  forTick: analysisTick,
                  activeBranch: null,
                  polarity,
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

        {/* ── DECISION FLOWCHART + SIGNATURE HELPER BOXES ──────────── */}
        <div className="rounded-2xl border border-border/70 bg-background/45 p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
            {/* LEFT + CENTER: Main Decision Tree */}
            <div className="lg:col-span-8">
              {/* Root Box */}
              <div className="mx-auto max-w-xs">
                <div className="rounded-2xl border-2 border-border/80 bg-card px-5 py-3.5 text-center shadow-xs">
                  <div className="flex items-center justify-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    <HelpCircle
                      className="h-3.5 w-3.5 text-primary"
                      aria-hidden="true"
                    />
                    Крок 1 · Present Simple
                  </div>
                  <p className="mt-1 text-base font-bold tracking-tight text-foreground sm:text-lg">
                    В реченні є дієслово?
                  </p>
                  {isCustomSpotlight && derivedAiState?.subjectCue ? (
                    <Badge
                      variant="outline"
                      className="mt-2 border-primary/35 bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary"
                    >
                      {derivedAiState.subjectCue}
                    </Badge>
                  ) : null}
                </div>
              </div>

              {/* Dual Orthogonal Branch Arrows (Desktop) */}
              <div className="relative mx-auto hidden h-24 w-full md:block">
                <svg
                  viewBox="0 0 600 96"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  className="pointer-events-none h-full w-full overflow-visible"
                >
                  <defs>
                    <marker
                      id="bvd-arrow-sky"
                      markerWidth="8"
                      markerHeight="8"
                      refX="4"
                      refY="4"
                      orient="auto"
                    >
                      <path d="M0,1 L7,4 L0,7 Z" fill="#0ea5e9" />
                    </marker>
                    <marker
                      id="bvd-arrow-rose"
                      markerWidth="8"
                      markerHeight="8"
                      refX="4"
                      refY="4"
                      orient="auto"
                    >
                      <path d="M0,1 L7,4 L0,7 Z" fill="#f43f5e" />
                    </marker>
                    <marker
                      id="bvd-arrow-muted"
                      markerWidth="8"
                      markerHeight="8"
                      refX="4"
                      refY="4"
                      orient="auto"
                    >
                      <path d="M0,1 L7,4 L0,7 Z" fill="currentColor" />
                    </marker>
                  </defs>

                  {/* Left path: Так */}
                  <path
                    d="M 300 0 L 300 36 Q 300 46 290 46 L 154 46 Q 144 46 144 56 L 144 88"
                    fill="none"
                    stroke={isToDoFocused ? "#0ea5e9" : "currentColor"}
                    strokeWidth={isToDoFocused ? 2.5 : 1.75}
                    className={cn(
                      "transition-colors duration-200",
                      !isToDoFocused && "text-border",
                      isToBeFocused && "opacity-35",
                    )}
                    markerEnd={
                      isToDoFocused
                        ? "url(#bvd-arrow-sky)"
                        : "url(#bvd-arrow-muted)"
                    }
                  />

                  {/* Right path: Ні */}
                  <path
                    d="M 300 0 L 300 36 Q 300 46 310 46 L 446 46 Q 456 46 456 56 L 456 88"
                    fill="none"
                    stroke={isToBeFocused ? "#f43f5e" : "currentColor"}
                    strokeWidth={isToBeFocused ? 2.5 : 1.75}
                    className={cn(
                      "transition-colors duration-200",
                      !isToBeFocused && "text-border",
                      isToDoFocused && "opacity-35",
                    )}
                    markerEnd={
                      isToBeFocused
                        ? "url(#bvd-arrow-rose)"
                        : "url(#bvd-arrow-muted)"
                    }
                  />
                </svg>

                <button
                  type="button"
                  onClick={() => selectBranch("to_do")}
                  className={cn(
                    "absolute left-[24%] top-[46px] -translate-x-1/2 -translate-y-1/2 rounded-full border px-3.5 py-0.5 text-xs font-bold shadow-xs transition-all",
                    FOCUS_RING_CLASS,
                    isToDoFocused
                      ? "border-sky-500/60 bg-sky-500/15 text-sky-700 ring-2 ring-sky-400/35 dark:text-sky-300"
                      : isToBeFocused
                        ? "border-border/50 bg-card/70 text-muted-foreground opacity-50 hover:opacity-90"
                        : "border-border/80 bg-card text-foreground hover:border-sky-500/50",
                  )}
                >
                  Так
                </button>

                <button
                  type="button"
                  onClick={() => selectBranch("to_be")}
                  className={cn(
                    "absolute left-[76%] top-[46px] -translate-x-1/2 -translate-y-1/2 rounded-full border px-3.5 py-0.5 text-xs font-bold shadow-xs transition-all",
                    FOCUS_RING_CLASS,
                    isToBeFocused
                      ? "border-rose-500/60 bg-rose-500/15 text-rose-700 ring-2 ring-rose-400/35 dark:text-rose-300"
                      : isToDoFocused
                        ? "border-border/50 bg-card/70 text-muted-foreground opacity-50 hover:opacity-90"
                        : "border-border/80 bg-card text-foreground hover:border-rose-500/50",
                  )}
                >
                  Ні
                </button>
              </div>

              <div className="my-2 flex justify-center text-muted-foreground md:hidden">
                <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </div>

              {/* Two Outcome Columns */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {/* LEFT COLUMN: ТАК → TO DO */}
                <div
                  className={cn(
                    "flex flex-col gap-3 transition-opacity",
                    isToBeFocused && "opacity-50 hover:opacity-85",
                  )}
                >
                  <button
                    type="button"
                    onClick={() => selectBranch("to_do")}
                    className={cn(
                      "rounded-2xl border-2 bg-card p-3.5 text-center shadow-xs transition-all",
                      FOCUS_RING_CLASS,
                      isToDoFocused
                        ? "border-sky-500/65 bg-sky-500/[0.07] ring-1 ring-sky-400/30"
                        : "border-border/75 hover:border-sky-500/45",
                    )}
                  >
                    <div className="flex items-center justify-between gap-2 text-left">
                      <Badge
                        variant="outline"
                        className="border-sky-500/35 bg-sky-500/12 text-[10px] font-bold uppercase text-sky-700 dark:text-sky-300"
                      >
                        Так · To Do ({activePolarityMeta.symbol})
                      </Badge>
                      <code className="font-mono text-[11px] font-bold text-sky-700 dark:text-sky-300">
                        {activePolarityMeta.toDoFormula}
                      </code>
                    </div>
                    <p className="mt-2 text-xs font-medium leading-snug text-foreground sm:text-sm">
                      {activePolarityMeta.toDoStepTitleUk}
                    </p>
                  </button>

                  <div className="flex justify-center text-muted-foreground">
                    <ArrowDown className="h-4 w-4" aria-hidden="true" />
                  </div>

                  {/* To Do Examples Box */}
                  <div
                    className={cn(
                      "rounded-2xl border bg-card/85 p-3.5 text-center shadow-xs transition-colors",
                      isToDoFocused
                        ? "border-sky-500/45 bg-sky-500/[0.04]"
                        : "border-border/70",
                    )}
                  >
                    <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      Приклади ({activePolarityMeta.symbol}{" "}
                      {activePolarityMeta.labelUk})
                    </div>
                    <div className="space-y-2.5">
                      {BE_VS_DO_TO_DO_EXAMPLES.map((item) => {
                        const form = item.forms[polarity];
                        return (
                          <div
                            key={item.id}
                            className="rounded-xl border border-border/55 bg-background/60 px-3 py-2 text-center"
                          >
                            <p className="text-xs text-muted-foreground">
                              {form.uk}
                            </p>
                            <p className="mt-0.5 text-sm font-medium text-foreground">
                              {renderTaggedLine(form.enTagged, "sky")}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* RIGHT COLUMN: НІ → TO BE */}
                <div
                  className={cn(
                    "flex flex-col gap-3 transition-opacity",
                    isToDoFocused && "opacity-50 hover:opacity-85",
                  )}
                >
                  <button
                    type="button"
                    onClick={() => selectBranch("to_be")}
                    className={cn(
                      "rounded-2xl border-2 bg-card p-3.5 text-center shadow-xs transition-all",
                      FOCUS_RING_CLASS,
                      isToBeFocused
                        ? "border-rose-500/65 bg-rose-500/[0.07] ring-1 ring-rose-400/30"
                        : "border-border/75 hover:border-rose-500/45",
                    )}
                  >
                    <div className="flex items-center justify-between gap-2 text-left">
                      <Badge
                        variant="outline"
                        className="border-rose-500/35 bg-rose-500/12 text-[10px] font-bold uppercase text-rose-700 dark:text-rose-300"
                      >
                        Ні · To Be ({activePolarityMeta.symbol})
                      </Badge>
                      <code className="font-mono text-[11px] font-bold text-rose-700 dark:text-rose-300">
                        {activePolarityMeta.toBeFormula}
                      </code>
                    </div>
                    <p className="mt-2 text-xs font-medium leading-snug text-foreground sm:text-sm">
                      {activePolarityMeta.toBeStepTitleUk}
                    </p>
                  </button>

                  <div className="flex justify-center text-muted-foreground">
                    <ArrowDown className="h-4 w-4" aria-hidden="true" />
                  </div>

                  {/* S + V Rule Box */}
                  <div
                    className={cn(
                      "rounded-2xl border bg-card/85 px-3.5 py-3 text-center shadow-xs transition-colors",
                      isToBeFocused
                        ? "border-rose-500/45 bg-rose-500/[0.04]"
                        : "border-border/70",
                    )}
                  >
                    <div className="text-xs font-bold text-foreground">
                      По правилу{" "}
                      <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-primary">
                        {activePolarityMeta.toBeFormula}
                      </code>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {activePolarityMeta.toBeRuleDescriptionUk}
                    </p>
                  </div>

                  <div className="flex items-center justify-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Приклади</span>
                  </div>

                  {/* To Be Examples Box */}
                  <div
                    className={cn(
                      "rounded-2xl border bg-card/85 p-3.5 text-center shadow-xs transition-colors",
                      isToBeFocused
                        ? "border-rose-500/45 bg-rose-500/[0.04]"
                        : "border-border/70",
                    )}
                  >
                    <div className="space-y-2.5">
                      {BE_VS_DO_TO_BE_EXAMPLES.map((item) => {
                        const form = item.forms[polarity];
                        return (
                          <div
                            key={item.id}
                            className="rounded-xl border border-border/55 bg-background/60 px-3 py-2 text-center"
                          >
                            <p className="text-xs text-muted-foreground">
                              {form.uk}
                            </p>
                            <p className="mt-0.5 text-sm font-medium text-foreground">
                              {renderTaggedLine(form.enTagged, "amber")}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT SIDEBAR: Signature Pronoun Box (Green) + To Be Forms Box (Coral/Rose) */}
            <div
              className={cn(
                "flex flex-col gap-4 transition-opacity lg:col-span-4 lg:pt-14",
                isToDoFocused && "opacity-60 hover:opacity-95",
              )}
            >
              {/* Green Callout Box */}
              <div className="rounded-2xl border-2 border-emerald-500/45 bg-emerald-500/[0.12] p-4 shadow-xs">
                <div className="mb-2 flex items-center gap-2">
                  <ArrowRight
                    className="hidden h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-300 lg:inline-block"
                    aria-hidden="true"
                  />
                  <h3 className="text-xs font-bold leading-snug text-emerald-900 dark:text-emerald-200 sm:text-sm">
                    Визначаємо займенник для слова в англійській мові
                  </h3>
                </div>
                <div className="space-y-1.5 text-xs">
                  {BE_VS_DO_PRONOUN_MAPPINGS.map((row) => (
                    <div
                      key={row.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-emerald-500/25 bg-card/75 px-2.5 py-1.5"
                    >
                      <span className="text-muted-foreground">{row.nounUk}</span>
                      <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300">
                        {row.pronounEn} → {row.beForm}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Coral/Rose Callout Box */}
              <div className="rounded-2xl border-2 border-rose-500/45 bg-rose-500/[0.12] p-4 shadow-xs">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold leading-snug text-rose-900 dark:text-rose-200 sm:text-sm">
                    Відповідні форми &apos;to be&apos; ({activePolarityMeta.symbol})
                  </h3>
                  <Badge
                    variant="outline"
                    className="border-rose-500/35 bg-card/70 text-[10px] font-semibold text-rose-700 dark:text-rose-300"
                  >
                    {activePolarityMeta.labelUk}
                  </Badge>
                </div>
                <div className="space-y-1.5">
                  {toBeFormGroups.map((group) => (
                    <div
                      key={group.subject}
                      className="flex items-center justify-between gap-2 rounded-lg border border-rose-500/25 bg-card/80 px-3 py-1.5 text-xs sm:text-sm"
                    >
                      <span className="font-medium text-foreground">
                        {group.subject}
                      </span>
                      <span className="font-mono font-bold text-rose-700 dark:text-rose-300">
                        {group.form}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── AI LIVE + / - / ? TRANSFORMER ────────────────────────── */}
        {isCustomSpotlight && derivedAiState ? (
          <div className="space-y-3 rounded-2xl border border-primary/35 bg-primary/[0.04] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant="outline"
                  className="border-primary/40 bg-primary/12 px-2.5 py-0.5 text-xs font-semibold text-primary"
                >
                  <Sparkles className="mr-1 h-3 w-3" aria-hidden="true" />
                  AI · {derivedAiState.labelUk}
                </Badge>
                <Badge
                  variant="outline"
                  className={cn(
                    "px-2 py-0.5 text-[11px] font-semibold",
                    derivedAiState.branch === "to_do"
                      ? "border-sky-500/40 bg-sky-500/12 text-sky-700 dark:text-sky-300"
                      : "border-rose-500/40 bg-rose-500/12 text-rose-700 dark:text-rose-300",
                  )}
                >
                  {derivedAiState.branch === "to_do"
                    ? "Є дієслово → To Do"
                    : "Немає дієслова → To Be"}
                </Badge>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {(
                [
                  {
                    id: "positive" as const,
                    symbol: "+",
                    label: "Ствердження",
                    tagged: derivedAiState.forms.positiveTagged,
                  },
                  {
                    id: "negative" as const,
                    symbol: "-",
                    label: "Заперечення",
                    tagged: derivedAiState.forms.negativeTagged,
                  },
                  {
                    id: "question" as const,
                    symbol: "?",
                    label: "Питання",
                    tagged: derivedAiState.forms.questionTagged,
                  },
                ] as const
              ).map((card) => {
                const isSelectedCard = polarity === card.id;
                const accentColor =
                  derivedAiState.branch === "to_do" ? "sky" : "amber";
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => selectPolarity(card.id)}
                    className={cn(
                      "flex flex-col justify-between gap-2 rounded-xl border p-3.5 text-left transition-all",
                      FOCUS_RING_CLASS,
                      isSelectedCard
                        ? derivedAiState.branch === "to_do"
                          ? "border-sky-500/60 bg-sky-500/[0.08] ring-1 ring-sky-400/35"
                          : "border-rose-500/60 bg-rose-500/[0.08] ring-1 ring-rose-400/35"
                        : "border-border/65 bg-card/75 opacity-85 hover:opacity-100",
                    )}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                        <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-muted font-mono text-foreground">
                          {card.symbol}
                        </span>
                        {card.label}
                      </span>
                      {isSelectedCard ? (
                        <CheckCircle2
                          className={cn(
                            "h-3.5 w-3.5",
                            derivedAiState.branch === "to_do"
                              ? "text-sky-500"
                              : "text-rose-500",
                          )}
                          aria-hidden="true"
                        />
                      ) : null}
                    </div>
                    <p className="text-sm font-medium leading-relaxed text-foreground sm:text-base">
                      {renderTaggedLine(card.tagged, accentColor)}
                    </p>
                  </button>
                );
              })}
            </div>

            <p className="rounded-lg border border-border/60 bg-card/70 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
              {derivedAiState.contrastNoteUk}
            </p>
          </div>
        ) : null}
      </div>
    </ChartWorkspaceCard>
  );
}
