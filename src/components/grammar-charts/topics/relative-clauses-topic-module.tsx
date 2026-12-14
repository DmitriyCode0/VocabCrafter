"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import {
  Anchor,
  ArrowLeftRight,
  Ban,
  CheckCircle2,
  EyeOff,
  Lock,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { FOCUS_RING_CLASS } from "@/components/grammar-charts/shared/chart-motion";
import { ChartWorkspaceCard } from "@/components/grammar-charts/shared/chart-workspace-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { parseTaggedSentence } from "@/lib/grammar/charts/tagging";
import {
  RELATIVE_ANCHOR_RULE_UK,
  RELATIVE_CONVERSION_PAIRS,
  type RelativeClauseType,
  type RelativeComparisonRowId,
  type RelativePronoun,
  type RelativePronounRole,
} from "@/lib/grammar/charts/topics/relative-clauses/data";
import type { GrammarChartTopicModuleProps } from "@/lib/grammar/charts/types";
import { cn } from "@/lib/utils";

interface ManualRelativeState {
  forTick: number;
  activeType: RelativeClauseType;
  selectedPairId: string;
  omitPronoun: boolean;
  clearCustomSpotlight: boolean;
}

interface ActiveConversionData {
  isCustom: boolean;
  titleUk: string;
  pronoun: RelativePronoun;
  pronounRole: RelativePronounRole;
  canOmitInDefining: boolean;
  highlightRowId: RelativeComparisonRowId | null;
  definingTagged: string;
  definingOmittedTagged: string | null;
  nonDefiningTagged: string;
  definingMeaningUk: string;
  nonDefiningMeaningUk: string;
  conversionChangesUk: readonly string[];
  contrastNoteUk?: string | null;
}

function renderRelativeSentence(
  tagged: string,
  variant: RelativeClauseType,
  size: "lg" | "md" | "sm" = "md",
) {
  const { segments } = parseTaggedSentence(tagged, "amber", "emerald", "sky");

  return (
    <span className="leading-relaxed">
      {segments.map((segment, index) => {
        if (segment.strikethrough) {
          return (
            <span
              key={index}
              className="mx-0.5 rounded px-1 text-rose-500 line-through decoration-rose-500/80"
            >
              {segment.text}
            </span>
          );
        }

        if (segment.color === "amber") {
          return (
            <span
              key={index}
              className={cn(
                "mx-0.5 inline rounded-md border px-1.5 py-0.5 font-semibold",
                size === "sm" && "px-1 py-0 text-xs",
                variant === "defining"
                  ? "border-rose-500/40 bg-rose-500/18 text-rose-800 dark:text-rose-200"
                  : "border-sky-500/40 bg-sky-500/18 text-sky-800 dark:text-sky-200",
              )}
            >
              {segment.text}
            </span>
          );
        }

        if (segment.color === "emerald") {
          return (
            <span
              key={index}
              className={cn(
                "mx-0.5 inline rounded-md border border-emerald-500/35 bg-emerald-500/15 px-1.5 py-0.5 font-semibold text-emerald-800 dark:text-emerald-200",
                size === "sm" && "px-1 py-0 text-xs",
              )}
            >
              {segment.text}
            </span>
          );
        }

        return <span key={index}>{segment.text}</span>;
      })}
    </span>
  );
}

export function RelativeClausesTopicModule({
  aiResult,
  analysisTick,
  onReset,
  feedbackPanel,
}: GrammarChartTopicModuleProps) {
  const reduceMotion = useReducedMotion();
  const converterRef = useRef<HTMLDivElement | null>(null);
  const [manualState, setManualState] = useState<ManualRelativeState | null>(
    null,
  );

  const derivedAiState = useMemo(() => {
    if (
      analysisTick === 0 ||
      !aiResult ||
      aiResult.detectedMode !== "relative_clauses"
    ) {
      return null;
    }

    const detectedType: RelativeClauseType =
      aiResult.relativeClauseType ?? "defining";
    const pronoun: RelativePronoun = aiResult.relativePronoun ?? "who";
    const pronounRole: RelativePronounRole =
      aiResult.relativePronounRole ?? "subject";
    const canOmitInDefining = Boolean(aiResult.relativeCanOmitInDefining);
    const forms = aiResult.relativeClauseForms;
    const fallbackTagged = `[[${aiResult.correctedSentence}]]`;

    const highlightRowId: RelativeComparisonRowId =
      canOmitInDefining
        ? "omission"
        : pronoun === "that"
          ? "that_rule"
          : "commas_meaning";

    return {
      detectedType,
      data: {
        isCustom: true,
        titleUk: aiResult.shortLabelUk || "Ваше речення (AI-конвертер)",
        pronoun,
        pronounRole,
        canOmitInDefining,
        highlightRowId,
        definingTagged: forms?.definingTagged || fallbackTagged,
        definingOmittedTagged: forms?.definingOmittedTagged ?? null,
        nonDefiningTagged: forms?.nonDefiningTagged || fallbackTagged,
        definingMeaningUk:
          forms?.definingMeaningUk ||
          "= Обов'язкова інформація, що уточнює, про кого/що саме йдеться.",
        nonDefiningMeaningUk:
          forms?.nonDefiningMeaningUk ||
          "= Додаткова інформація в комах; речення зрозуміле і без неї.",
        conversionChangesUk: forms?.conversionChangesUk ?? [],
        contrastNoteUk:
          aiResult.relativeContrastNoteUk ?? aiResult.explanationUk,
      } satisfies ActiveConversionData,
    };
  }, [aiResult, analysisTick]);

  const activeManualState =
    manualState && manualState.forTick === analysisTick ? manualState : null;

  const isCustomSpotlight = Boolean(
    derivedAiState && !activeManualState?.clearCustomSpotlight,
  );

  const selectedPairId =
    activeManualState?.selectedPairId ?? RELATIVE_CONVERSION_PAIRS[0].id;
  const selectedPair =
    RELATIVE_CONVERSION_PAIRS.find((pair) => pair.id === selectedPairId) ??
    RELATIVE_CONVERSION_PAIRS[0];

  const activeType: RelativeClauseType = activeManualState
    ? activeManualState.activeType
    : (derivedAiState?.detectedType ?? "defining");

  const omitPronoun = activeManualState?.omitPronoun ?? false;

  const activeConversion: ActiveConversionData = useMemo(() => {
    if (isCustomSpotlight && derivedAiState) {
      return derivedAiState.data;
    }

    return {
      isCustom: false,
      titleUk: selectedPair.titleUk,
      pronoun: selectedPair.pronoun,
      pronounRole: selectedPair.pronounRole,
      canOmitInDefining: selectedPair.canOmitInDefining,
      highlightRowId: selectedPair.highlightRowId,
      definingTagged: selectedPair.definingTagged,
      definingOmittedTagged: selectedPair.definingOmittedTagged ?? null,
      nonDefiningTagged: selectedPair.nonDefiningTagged,
      definingMeaningUk: selectedPair.definingMeaningUk,
      nonDefiningMeaningUk: selectedPair.nonDefiningMeaningUk,
      conversionChangesUk: selectedPair.conversionChangesUk,
      contrastNoteUk: null,
    };
  }, [derivedAiState, isCustomSpotlight, selectedPair]);

  useEffect(() => {
    if (analysisTick === 0 || !derivedAiState) return;

    let frame1 = 0;
    let frame2 = 0;
    frame1 = requestAnimationFrame(() => {
      frame2 = requestAnimationFrame(() => {
        const target = converterRef.current;
        if (!target) return;
        target.scrollIntoView({
          behavior: reduceMotion ? "auto" : "smooth",
          block: "nearest",
        });
      });
    });

    return () => {
      cancelAnimationFrame(frame1);
      cancelAnimationFrame(frame2);
    };
  }, [analysisTick, derivedAiState, reduceMotion]);

  function setActiveClauseType(nextType: RelativeClauseType) {
    setManualState((prev) => ({
      forTick: analysisTick,
      activeType: nextType,
      selectedPairId:
        prev && prev.forTick === analysisTick
          ? prev.selectedPairId
          : selectedPairId,
      omitPronoun:
        nextType === "non_defining"
          ? false
          : prev && prev.forTick === analysisTick
            ? prev.omitPronoun
            : false,
      clearCustomSpotlight:
        prev && prev.forTick === analysisTick
          ? prev.clearCustomSpotlight
          : false,
    }));
  }

  function handleSelectPair(pairId: string) {
    setManualState({
      forTick: analysisTick,
      activeType,
      selectedPairId: pairId,
      omitPronoun: false,
      clearCustomSpotlight: true,
    });
  }

  function handleToggleOmitPronoun() {
    if (!activeConversion.canOmitInDefining) return;
    setManualState((prev) => ({
      forTick: analysisTick,
      activeType: "defining",
      selectedPairId:
        prev && prev.forTick === analysisTick
          ? prev.selectedPairId
          : selectedPairId,
      omitPronoun: !(prev && prev.forTick === analysisTick
        ? prev.omitPronoun
        : omitPronoun),
      clearCustomSpotlight:
        prev && prev.forTick === analysisTick
          ? prev.clearCustomSpotlight
          : false,
    }));
  }

  const isDefiningActive = activeType === "defining";
  const showingOmitted =
    isDefiningActive &&
    activeConversion.canOmitInDefining &&
    Boolean(activeConversion.definingOmittedTagged) &&
    omitPronoun;

  const currentTaggedSentence = isDefiningActive
    ? showingOmitted && activeConversion.definingOmittedTagged
      ? activeConversion.definingOmittedTagged
      : activeConversion.definingTagged
    : activeConversion.nonDefiningTagged;

  const oppositeType: RelativeClauseType = isDefiningActive
    ? "non_defining"
    : "defining";
  const oppositeTaggedSentence = isDefiningActive
    ? activeConversion.nonDefiningTagged
    : activeConversion.definingTagged;

  const leftSummary = (
    <div
      aria-label={RELATIVE_ANCHOR_RULE_UK}
      className="flex h-full min-h-0 items-center gap-3.5 rounded-xl border border-primary/45 bg-gradient-to-r from-primary/14 via-primary/8 to-card/70 px-4 py-3 text-left shadow-xs lg:col-span-2"
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary/35 bg-primary/15 text-primary shadow-2xs">
        <Anchor className="h-5 w-5" aria-hidden="true" />
      </div>
      <div className="min-w-0 space-y-1">
        <p className="text-sm font-semibold leading-snug text-foreground sm:text-base">
          Головна перевірка:{" "}
          <span className="font-bold text-primary">
            інформація обов&apos;язкова чи додаткова?
          </span>
        </p>
        <p className="text-xs leading-snug text-foreground/90 sm:text-sm">
          <span className="mr-1 inline-flex items-center rounded-md border border-rose-500/45 bg-rose-500/20 px-1.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-rose-700 dark:text-rose-300">
            Defining
          </span>
          без ком · можна <code className="font-mono font-bold">that</code> ·
          можна опустити об&apos;єкт{" "}
          <span className="mx-1 inline-flex items-center rounded-md border border-sky-500/45 bg-sky-500/20 px-1.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-sky-700 dark:text-sky-300">
            Non-Defining
          </span>
          у комах · без <code className="font-mono font-bold">that</code> · не
          можна опускати.
        </p>
        <p className="text-[11px] leading-snug text-muted-foreground sm:text-xs">
          <span className="font-semibold text-foreground">Підказка:</span>{" "}
          спробуйте подумки викреслити підрядну частину. Якщо речення втрачає
          сенс («Я подзвонив брату… якому саме?») — це{" "}
          <strong className="text-foreground">Defining</strong>.
        </p>
      </div>
    </div>
  );

  return (
    <ChartWorkspaceCard
      title="Defining vs Non-Defining Relative Clauses"
      onReset={onReset}
      leftSummary={leftSummary}
      feedbackPanel={feedbackPanel}
    >
      {/* 1. Interactive Defining ⇄ Non-Defining Sentence Converter */}
      <div
        ref={converterRef}
        className="space-y-4 rounded-2xl border border-border/70 bg-card/60 p-4 shadow-xs sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
              <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-sm font-bold tracking-tight text-foreground sm:text-base">
                Конвертер: Defining ⇄ Non-Defining
              </h3>
              <p className="text-xs text-muted-foreground">
                Перемикайте будь-яке речення між двома формами (або введіть своє
                у полі AI вище)
              </p>
            </div>
          </div>

          {isCustomSpotlight ? (
            <div className="flex items-center gap-2">
              <Badge
                variant="outline"
                className="gap-1 border-primary/40 bg-primary/12 text-xs font-semibold text-primary"
              >
                <Sparkles className="h-3 w-3" />
                Ваше речення (AI)
              </Badge>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground"
                onClick={() =>
                  setManualState({
                    forTick: analysisTick,
                    activeType: "defining",
                    selectedPairId,
                    omitPronoun: false,
                    clearCustomSpotlight: true,
                  })
                }
              >
                <RotateCcw className="h-3 w-3" />
                До прикладів
              </Button>
            </div>
          ) : null}
        </div>

        {/* Curated Example Pair Switcher Chips */}
        <div className="flex flex-wrap items-center gap-1.5">
          {RELATIVE_CONVERSION_PAIRS.map((pair) => {
            const isSelected = !isCustomSpotlight && selectedPair.id === pair.id;
            return (
              <button
                key={pair.id}
                type="button"
                onClick={() => handleSelectPair(pair.id)}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-xs font-medium transition-all",
                  FOCUS_RING_CLASS,
                  isSelected
                    ? "border-primary bg-primary text-primary-foreground shadow-xs"
                    : "border-border/70 bg-background/60 text-muted-foreground hover:border-primary/40 hover:text-foreground",
                )}
              >
                {pair.shortLabel}
              </button>
            );
          })}
        </div>

        {/* Main Defining ⇄ Non-Defining Segmented Switcher + Flip Button */}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div
            role="tablist"
            aria-label="Режим підрядного речення"
            className="grid grid-cols-2 gap-1.5 rounded-xl border border-border/70 bg-muted/40 p-1 sm:inline-grid sm:w-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={isDefiningActive}
              onClick={() => setActiveClauseType("defining")}
              className={cn(
                "flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all sm:text-sm",
                FOCUS_RING_CLASS,
                isDefiningActive
                  ? "bg-rose-600 text-white shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <span>Defining</span>
              <span
                className={cn(
                  "rounded px-1.5 py-0.5 text-[10px] font-bold uppercase",
                  isDefiningActive
                    ? "bg-white/20 text-white"
                    : "bg-muted text-muted-foreground",
                )}
              >
                без ком
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={!isDefiningActive}
              onClick={() => setActiveClauseType("non_defining")}
              className={cn(
                "flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all sm:text-sm",
                FOCUS_RING_CLASS,
                !isDefiningActive
                  ? "bg-sky-600 text-white shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <span>Non-Defining</span>
              <span
                className={cn(
                  "rounded px-1.5 py-0.5 text-[10px] font-bold uppercase",
                  !isDefiningActive
                    ? "bg-white/20 text-white"
                    : "bg-muted text-muted-foreground",
                )}
              >
                у комах
              </span>
            </button>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setActiveClauseType(oppositeType)}
            className={cn(
              "h-9 gap-2 text-xs font-semibold",
              isDefiningActive
                ? "border-sky-500/40 bg-sky-500/10 text-sky-700 hover:bg-sky-500/20 dark:text-sky-300"
                : "border-rose-500/40 bg-rose-500/10 text-rose-700 hover:bg-rose-500/20 dark:text-rose-300",
            )}
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
            {isDefiningActive
              ? "Конвертувати у Non-Defining"
              : "Конвертувати у Defining"}
          </Button>
        </div>

        {/* Active Converted Sentence Display */}
        <div
          className={cn(
            "rounded-xl border-2 p-4 transition-colors sm:p-5",
            isDefiningActive
              ? "border-rose-500/45 bg-rose-500/[0.06]"
              : "border-sky-500/45 bg-sky-500/[0.06]",
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge
                className={cn(
                  "text-[11px] font-bold uppercase tracking-wide text-white",
                  isDefiningActive ? "bg-rose-600" : "bg-sky-600",
                )}
              >
                {isDefiningActive ? "Defining · No Commas" : "Non-Defining · Between Commas"}
              </Badge>
              <Badge variant="outline" className="font-mono text-[11px]">
                {activeConversion.pronoun}
              </Badge>
              <Badge
                variant="secondary"
                className="text-[11px] font-medium text-muted-foreground"
              >
                {activeConversion.titleUk}
              </Badge>
            </div>

            {isDefiningActive &&
            activeConversion.canOmitInDefining &&
            activeConversion.definingOmittedTagged ? (
              <Button
                type="button"
                variant={showingOmitted ? "default" : "outline"}
                size="sm"
                onClick={handleToggleOmitPronoun}
                className={cn(
                  "h-7 gap-1.5 text-xs",
                  !showingOmitted &&
                    "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300",
                )}
              >
                <EyeOff className="h-3.5 w-3.5" />
                {showingOmitted
                  ? "Показати займенник"
                  : "Опустити who/which/that"}
              </Button>
            ) : null}
          </div>

          <p className="mt-3 text-lg font-semibold text-foreground sm:text-xl">
            {renderRelativeSentence(currentTaggedSentence, activeType, "lg")}
          </p>

          <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground sm:text-sm">
            {isDefiningActive
              ? activeConversion.definingMeaningUk
              : activeConversion.nonDefiningMeaningUk}
          </p>

          {/* Rule Status Badges for Current Mode */}
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border/50 pt-3 text-xs">
            {isDefiningActive ? (
              <>
                <span className="inline-flex items-center gap-1 rounded-md border border-rose-500/30 bg-background/70 px-2 py-0.5 font-medium text-foreground">
                  <CheckCircle2 className="h-3.5 w-3.5 text-rose-500" />
                  Без ком
                </span>
                <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-background/70 px-2 py-0.5 font-medium text-foreground">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  Можна <code className="font-mono">that</code> замість who/which
                </span>
                {activeConversion.canOmitInDefining ? (
                  <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-medium text-emerald-700 dark:text-emerald-300">
                    <EyeOff className="h-3.5 w-3.5" />
                    Можна опустити займенник (далі Subject + Verb)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 font-medium text-amber-700 dark:text-amber-300">
                    <Lock className="h-3.5 w-3.5" />
                    Не можна опустити (
                    {activeConversion.pronounRole === "subject"
                      ? "займенник = підмет"
                      : activeConversion.pronounRole === "possessive"
                        ? "whose ніколи не опускається"
                        : "обставина місця/часу"}
                    )
                  </span>
                )}
              </>
            ) : (
              <>
                <span className="inline-flex items-center gap-1 rounded-md border border-sky-500/35 bg-background/70 px-2 py-0.5 font-medium text-foreground">
                  <CheckCircle2 className="h-3.5 w-3.5 text-sky-500" />
                  Коми обов&apos;язкові
                </span>
                <span className="inline-flex items-center gap-1 rounded-md border border-rose-500/35 bg-rose-500/10 px-2 py-0.5 font-medium text-rose-700 dark:text-rose-300">
                  <Ban className="h-3.5 w-3.5" />
                  Без <code className="font-mono">that</code>
                </span>
                <span className="inline-flex items-center gap-1 rounded-md border border-rose-500/35 bg-rose-500/10 px-2 py-0.5 font-medium text-rose-700 dark:text-rose-300">
                  <Lock className="h-3.5 w-3.5" />
                  Займенник не можна опустити
                </span>
              </>
            )}
          </div>
        </div>

        {/* Opposite Preview + Conversion Changes Checklist */}
        <div className="grid gap-3 lg:grid-cols-2">
          <button
            type="button"
            onClick={() => setActiveClauseType(oppositeType)}
            className={cn(
              "group rounded-xl border border-dashed p-3.5 text-left transition-all",
              FOCUS_RING_CLASS,
              oppositeType === "non_defining"
                ? "border-sky-500/40 bg-sky-500/[0.04] hover:bg-sky-500/[0.09]"
                : "border-rose-500/40 bg-rose-500/[0.04] hover:bg-rose-500/[0.09]",
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={cn(
                  "text-[11px] font-bold uppercase tracking-wider",
                  oppositeType === "non_defining"
                    ? "text-sky-600 dark:text-sky-400"
                    : "text-rose-600 dark:text-rose-400",
                )}
              >
                {oppositeType === "non_defining"
                  ? "Альтернатива: Non-Defining (у комах)"
                  : "Альтернатива: Defining (без ком)"}
              </span>
              <span className="text-[11px] font-medium text-muted-foreground group-hover:text-foreground">
                Натисніть, щоб перемкнути →
              </span>
            </div>
            <p className="mt-2 text-sm font-medium text-foreground">
              {renderRelativeSentence(oppositeTaggedSentence, oppositeType, "sm")}
            </p>
            <p className="mt-1.5 text-xs text-muted-foreground">
              {oppositeType === "non_defining"
                ? activeConversion.nonDefiningMeaningUk
                : activeConversion.definingMeaningUk}
            </p>
          </button>

          <div className="rounded-xl border border-border/60 bg-background/50 p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Що змінюється при конвертації
            </p>
            <ul className="mt-2 space-y-1.5 text-xs text-foreground/90">
              {activeConversion.conversionChangesUk.map((change, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                  <span>{change}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </ChartWorkspaceCard>
  );
}
