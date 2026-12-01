"use client";

import {
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeftRight, ArrowRight, Check, Layers, Sparkles, X } from "lucide-react";
import {
  clientXToColumnSlot,
  FOCUS_RING_CLASS,
  getColumnCenterPercent,
  getSpringTransition,
  HighlightedSegments,
} from "@/components/grammar-charts/shared/chart-motion";
import { ChartWorkspaceCard } from "@/components/grammar-charts/shared/chart-workspace-card";
import { MARKER_STYLES, parseTaggedSentence } from "@/lib/grammar/charts/tagging";
import {
  PASSIVE_CATEGORIES,
  PASSIVE_PRESETS,
  type PassiveCategory,
  type PassiveDerivationStep,
  type PassiveFormEntry,
  type PassiveSentenceTemplate,
  type PassiveVoiceFocus,
} from "@/lib/grammar/charts/topics/passive/data";
import type { GrammarChartTopicModuleProps } from "@/lib/grammar/charts/types";
import { cn } from "@/lib/utils";

const INITIAL_PRESET_IDS: Record<PassiveCategory, string> = {
  basic: "pas-basic-simple",
  modal_perfect: "pas-modal-could",
  infinitive: "inf-want-tell",
  gerund: "ger-hate-spoken-to",
};

interface ManualPassiveState {
  forTick: number;
  category: PassiveCategory;
  selectedPresetIds: Record<PassiveCategory, string>;
  focus: PassiveVoiceFocus;
  step: PassiveDerivationStep;
  clearCustomSentence: boolean;
}

export function PassiveTopicModule({
  aiResult,
  analysisTick,
  onReset,
  feedbackPanel,
}: GrammarChartTopicModuleProps) {
  const reduceMotion = useReducedMotion();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [draggingMarker, setDraggingMarker] = useState(false);
  const [manualState, setManualState] = useState<ManualPassiveState | null>(
    null,
  );

  const derivedAiState = useMemo(() => {
    if (
      analysisTick === 0 ||
      !aiResult ||
      aiResult.detectedMode !== "passive"
    ) {
      return null;
    }

    const customSentence: PassiveSentenceTemplate | null =
      aiResult.passiveForms
        ? {
            id: `ai-${analysisTick}`,
            labelUk: aiResult.shortLabelUk || "Речення на дошці",
            forms: aiResult.passiveForms,
          }
        : null;

    return {
      category: aiResult.passiveCategory ?? ("basic" as PassiveCategory),
      focus: "passive" as PassiveVoiceFocus,
      step: 3 as PassiveDerivationStep,
      customSentence,
    };
  }, [aiResult, analysisTick]);

  const activeManualState =
    manualState && manualState.forTick === analysisTick ? manualState : null;

  const passiveCategory =
    activeManualState?.category ?? derivedAiState?.category ?? "basic";
  const selectedPresetIds =
    activeManualState?.selectedPresetIds ?? INITIAL_PRESET_IDS;
  const passiveFocus =
    activeManualState?.focus ?? derivedAiState?.focus ?? "passive";
  const passiveStep =
    activeManualState?.step ?? derivedAiState?.step ?? 3;
  const customPassiveSentence = activeManualState?.clearCustomSentence
    ? null
    : (derivedAiState?.customSentence ?? null);

  const activeCategoryMeta =
    PASSIVE_CATEGORIES.find((item) => item.id === passiveCategory) ??
    PASSIVE_CATEGORIES[0];
  const categoryPresets = PASSIVE_PRESETS.filter(
    (preset) => preset.category === passiveCategory,
  );
  const activePreset =
    categoryPresets.find(
      (preset) => preset.id === selectedPresetIds[passiveCategory],
    ) ?? categoryPresets[0];
  const activeEntry: PassiveFormEntry = customPassiveSentence
    ? customPassiveSentence.forms[passiveCategory]
    : activePreset;

  const activeParsed = parseTaggedSentence(
    activeEntry.activeTagged,
    "emerald",
    "sky",
    "amber",
  );
  const resultParsed = parseTaggedSentence(
    activeEntry.passiveTagged,
    "emerald",
    "sky",
    "amber",
  );
  const bridgeParsed = activeEntry.bridgeStepTagged
    ? parseTaggedSentence(
        activeEntry.bridgeStepTagged,
        "emerald",
        "sky",
        "amber",
      )
    : null;
  const altParsed = activeEntry.altPassiveTagged
    ? parseTaggedSentence(
        activeEntry.altPassiveTagged,
        "emerald",
        "sky",
        "amber",
      )
    : null;

  const passiveSpring = getSpringTransition(draggingMarker, reduceMotion);

  function updateManualState(
    updater: (
      curr: Omit<ManualPassiveState, "forTick">,
    ) => Omit<ManualPassiveState, "forTick">,
  ) {
    setManualState((prev) => {
      const base: Omit<ManualPassiveState, "forTick"> =
        prev && prev.forTick === analysisTick
          ? prev
          : {
              category: passiveCategory,
              selectedPresetIds,
              focus: passiveFocus,
              step: passiveStep,
              clearCustomSentence: false,
            };
      return {
        forTick: analysisTick,
        ...updater(base),
      };
    });
  }

  function handlePointerDown(event: PointerEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    setDraggingMarker(true);
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!draggingMarker || !trackRef.current) return;
    const rect = trackRef.current.getBoundingClientRect();
    const ratio = Math.min(
      1,
      Math.max(0, (event.clientX - rect.left) / Math.max(1, rect.width)),
    );
    if (activeCategoryMeta.modeKind === "conversion") {
      updateManualState((curr) => ({
        ...curr,
        focus: ratio < 0.5 ? "active" : "passive",
      }));
    } else {
      const slot = clientXToColumnSlot(event.clientX, rect);
      updateManualState((curr) => ({
        ...curr,
        step: (slot + 1) as PassiveDerivationStep,
      }));
    }
  }

  function handleMarkerKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (activeCategoryMeta.modeKind === "conversion") {
      if (event.key === "ArrowLeft" || event.key === "Home") {
        event.preventDefault();
        updateManualState((curr) => ({ ...curr, focus: "active" }));
      } else if (event.key === "ArrowRight" || event.key === "End") {
        event.preventDefault();
        updateManualState((curr) => ({ ...curr, focus: "passive" }));
      } else if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        updateManualState((curr) => ({
          ...curr,
          focus: curr.focus === "active" ? "passive" : "active",
        }));
      }
      return;
    }

    if (event.key === "ArrowLeft") {
      event.preventDefault();
      updateManualState((curr) => ({
        ...curr,
        step: Math.max(1, curr.step - 1) as PassiveDerivationStep,
      }));
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      updateManualState((curr) => ({
        ...curr,
        step: Math.min(3, curr.step + 1) as PassiveDerivationStep,
      }));
    } else if (event.key === "Home") {
      event.preventDefault();
      updateManualState((curr) => ({ ...curr, step: 1 }));
    } else if (event.key === "End") {
      event.preventDefault();
      updateManualState((curr) => ({ ...curr, step: 3 }));
    }
  }

  const leftSummary = (
    <div
      role="group"
      aria-label="Вибір структури пасивного стану"
      className="grid h-full min-h-0 grid-cols-1 gap-2.5 sm:grid-cols-2 lg:col-span-2"
    >
      {PASSIVE_CATEGORIES.map((cat) => {
        const isSelected = passiveCategory === cat.id;
        return (
          <button
            key={cat.id}
            type="button"
            onClick={() =>
              updateManualState((curr) => ({
                ...curr,
                category: cat.id,
                focus: "passive",
                step: 3,
              }))
            }
            aria-pressed={isSelected}
            className={cn(
              "relative flex h-full min-h-0 flex-col items-center justify-center gap-1 overflow-hidden rounded-xl border px-3.5 py-2 text-center transition-colors",
              FOCUS_RING_CLASS,
              isSelected
                ? "border-transparent"
                : "border-border/70 bg-background/55 hover:border-border hover:bg-accent/20",
            )}
          >
            {isSelected ? (
              <motion.span
                layoutId="passive-active-ring"
                transition={getSpringTransition(false, reduceMotion)}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-xl border-2 border-primary bg-primary/[0.11] shadow-xs"
              />
            ) : null}
            <div className="relative z-10 flex w-full items-center justify-center gap-2">
              <span
                className={cn(
                  "text-sm font-bold tracking-tight",
                  isSelected ? "text-primary" : "text-foreground",
                )}
              >
                {cat.labelUk}
              </span>
              <code className="rounded bg-background/80 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-muted-foreground">
                {cat.formulaBadge}
              </code>
              <span
                aria-hidden="true"
                className={cn(
                  "inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors",
                  isSelected
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border/80 bg-background/60",
                )}
              >
                {isSelected ? <Check className="h-2.5 w-2.5" /> : null}
              </span>
            </div>
            <span className="relative z-10 line-clamp-1 text-xs leading-snug text-muted-foreground">
              {cat.shortLabelUk}
            </span>
          </button>
        );
      })}
    </div>
  );

  return (
    <ChartWorkspaceCard
      title={activeCategoryMeta.headerTitleUk}
      structureFormula={activeCategoryMeta.structureFormula}
      onReset={onReset}
      leftSummary={leftSummary}
      feedbackPanel={feedbackPanel}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {customPassiveSentence ? (
            <button
              type="button"
              onClick={() =>
                updateManualState((curr) => ({
                  ...curr,
                  clearCustomSentence: true,
                }))
              }
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg border border-primary/50 bg-primary/15 px-3 py-1.5 text-xs font-semibold text-primary shadow-xs transition-colors hover:bg-primary/20",
                FOCUS_RING_CLASS,
              )}
              title="Натисніть, щоб повернутися до вбудованих прикладів"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Ваше речення: {customPassiveSentence.labelUk}
              <X className="ml-0.5 h-3 w-3 opacity-75" aria-hidden="true" />
            </button>
          ) : null}
          {categoryPresets.map((preset) => {
            const isActivePreset =
              !customPassiveSentence && activePreset.id === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() =>
                  updateManualState((curr) => ({
                    ...curr,
                    clearCustomSentence: true,
                    selectedPresetIds: {
                      ...curr.selectedPresetIds,
                      [passiveCategory]: preset.id,
                    },
                    focus: "passive",
                    step: 3,
                  }))
                }
                aria-pressed={isActivePreset}
                className={cn(
                  "rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors",
                  FOCUS_RING_CLASS,
                  isActivePreset
                    ? "border-primary/55 bg-primary/15 font-semibold text-primary shadow-xs"
                    : "border-border/70 bg-background/55 text-muted-foreground hover:border-border hover:text-foreground",
                )}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        {activeCategoryMeta.modeKind === "conversion" ? (
          <>
            {activeEntry.verbPatternExplanationUk ? (
              <div className="rounded-2xl border border-amber-500/35 bg-amber-500/[0.06] px-4 py-2.5 shadow-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <Layers
                    className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300"
                    aria-hidden="true"
                  />
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                    Особливість дієслова
                  </span>
                  {activeEntry.verbPatternTitle ? (
                    <code className="rounded-md border border-amber-500/40 bg-background/80 px-2 py-0.5 font-mono text-xs font-bold text-foreground">
                      {activeEntry.verbPatternTitle}
                    </code>
                  ) : null}
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-foreground/90 sm:text-sm">
                  {activeEntry.verbPatternExplanationUk}
                </p>
              </div>
            ) : null}

            <div className="grid grid-cols-1 items-stretch gap-3 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
              <button
                type="button"
                onClick={() =>
                  updateManualState((curr) => ({ ...curr, focus: "active" }))
                }
                className={cn(
                  "flex h-full flex-col justify-between gap-3 rounded-2xl border p-4 text-left transition-all",
                  FOCUS_RING_CLASS,
                  passiveFocus === "active"
                    ? "border-amber-500/55 bg-amber-500/[0.06] shadow-sm ring-1 ring-amber-500/20"
                    : "border-border/65 bg-background/45 opacity-80 hover:opacity-100",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    1. Активний стан (Active Voice)
                  </span>
                  <span
                    className={cn(
                      "rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide",
                      MARKER_STYLES.amber.badge,
                    )}
                  >
                    Фокус на виконавці
                  </span>
                </div>
                <AnimatePresence mode="wait">
                  <motion.p
                    key={`pa-${passiveCategory}-${activeEntry.activeTagged}`}
                    initial={reduceMotion ? false : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduceMotion ? undefined : { opacity: 0, y: -4 }}
                    transition={{ duration: 0.18 }}
                    className="text-base font-medium leading-relaxed text-foreground sm:text-lg"
                  >
                    <HighlightedSegments segments={activeParsed.segments} />
                  </motion.p>
                </AnimatePresence>
                <div className="text-xs text-muted-foreground">
                  Підмет виконує дію над об&apos;єктом.
                </div>
              </button>

              <div className="flex flex-col items-center justify-center gap-1.5 px-1 py-1">
                <div className="flex h-9 w-9 items-center justify-center rounded-full border border-primary/40 bg-primary/12 text-primary shadow-xs">
                  <ArrowRight
                    className="h-4 w-4 rotate-90 lg:rotate-0"
                    aria-hidden="true"
                  />
                </div>
                <span className="max-w-[190px] rounded-full border border-border/70 bg-background/75 px-2.5 py-1 text-center text-[11px] font-semibold leading-tight text-muted-foreground">
                  {activeEntry.bridgeLabel}
                </span>
              </div>

              <button
                type="button"
                onClick={() =>
                  updateManualState((curr) => ({ ...curr, focus: "passive" }))
                }
                className={cn(
                  "flex h-full flex-col justify-between gap-3 rounded-2xl border p-4 text-left transition-all",
                  FOCUS_RING_CLASS,
                  passiveFocus === "passive"
                    ? "border-emerald-500/55 bg-emerald-500/[0.06] shadow-sm ring-1 ring-emerald-500/20"
                    : "border-border/65 bg-background/45 opacity-80 hover:opacity-100",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    2. Пасивний стан (Passive Voice)
                  </span>
                  <span
                    className={cn(
                      "rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wide",
                      MARKER_STYLES.emerald.badge,
                    )}
                  >
                    {activeEntry.badgeText}
                  </span>
                </div>
                <AnimatePresence mode="wait">
                  <motion.p
                    key={`pp-${passiveCategory}-${activeEntry.passiveTagged}`}
                    initial={reduceMotion ? false : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduceMotion ? undefined : { opacity: 0, y: -4 }}
                    transition={{ duration: 0.18 }}
                    className="text-base font-medium leading-relaxed text-foreground sm:text-lg"
                  >
                    <HighlightedSegments segments={resultParsed.segments} />
                  </motion.p>
                </AnimatePresence>
                {altParsed ? (
                  <div className="rounded-xl border border-sky-500/30 bg-sky-500/[0.06] px-3 py-2 text-xs">
                    <span className="font-bold text-sky-700 dark:text-sky-300">
                      Альтернативний варіант:{" "}
                    </span>
                    <span className="text-foreground">
                      <HighlightedSegments
                        segments={altParsed.segments}
                        badgeClassName="text-[11px] px-1 py-0"
                      />
                    </span>
                    {activeEntry.altPassiveNoteUk ? (
                      <p className="mt-1 leading-snug text-muted-foreground">
                        {activeEntry.altPassiveNoteUk}
                      </p>
                    ) : null}
                  </div>
                ) : (
                  <div className="text-xs text-muted-foreground">
                    Об&apos;єкт стає підметом, у фокусі — сама дія або результат.
                  </div>
                )}
              </button>
            </div>

            <div className="flex justify-center">
              <span className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-background/60 px-3.5 py-1 text-xs font-medium text-muted-foreground">
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full bg-primary"
                />
                {activeEntry.functionUk}
              </span>
            </div>

            <div
              ref={trackRef}
              onPointerMove={handlePointerMove}
              onPointerUp={() => setDraggingMarker(false)}
              onPointerCancel={() => setDraggingMarker(false)}
              className="relative h-[112px] select-none overflow-hidden rounded-2xl border border-border/70 bg-gradient-to-b from-background/65 via-background/35 to-background/65 touch-none"
            >
              <div className="grid h-full grid-cols-2 divide-x divide-border/40">
                <button
                  type="button"
                  onClick={() =>
                    updateManualState((curr) => ({ ...curr, focus: "active" }))
                  }
                  className={cn(
                    "flex flex-col items-center justify-start pt-3 text-center transition-colors",
                    FOCUS_RING_CLASS,
                    passiveFocus === "active"
                      ? "bg-amber-500/[0.06]"
                      : "hover:bg-accent/15",
                  )}
                >
                  <span
                    className={cn(
                      "text-xs font-bold uppercase tracking-wider",
                      passiveFocus === "active"
                        ? "text-amber-700 dark:text-amber-300"
                        : "text-muted-foreground",
                    )}
                  >
                    Акцент на виконавці · Active
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateManualState((curr) => ({ ...curr, focus: "passive" }))
                  }
                  className={cn(
                    "flex flex-col items-center justify-start pt-3 text-center transition-colors",
                    FOCUS_RING_CLASS,
                    passiveFocus === "passive"
                      ? "bg-emerald-500/[0.06]"
                      : "hover:bg-accent/15",
                  )}
                >
                  <span
                    className={cn(
                      "text-xs font-bold uppercase tracking-wider",
                      passiveFocus === "passive"
                        ? "text-emerald-700 dark:text-emerald-300"
                        : "text-muted-foreground",
                    )}
                  >
                    Акцент на об&apos;єкті й дії · Passive
                  </span>
                </button>
              </div>

              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-[25%] top-[62%] h-0.5 -translate-y-1/2 rounded-full bg-gradient-to-r from-amber-500/50 via-primary/45 to-emerald-500/60"
              />

              <motion.div
                animate={{
                  x: passiveFocus === "active" ? "-25%" : "25%",
                }}
                transition={passiveSpring}
                className="pointer-events-none absolute inset-0"
              >
                <div className="absolute left-1/2 top-[62%] -translate-x-1/2 -translate-y-1/2">
                  <button
                    type="button"
                    role="slider"
                    aria-label="Перемикач фокусу: Активний або Пасивний стан"
                    aria-valuemin={0}
                    aria-valuemax={1}
                    aria-valuenow={passiveFocus === "active" ? 0 : 1}
                    aria-valuetext={
                      passiveFocus === "active"
                        ? "Активний стан"
                        : "Пасивний стан"
                    }
                    onPointerDown={handlePointerDown}
                    onKeyDown={handleMarkerKeyDown}
                    className={cn(
                      "pointer-events-auto flex h-9 w-9 cursor-grab items-center justify-center rounded-full border-2 shadow-md transition-transform active:scale-95 active:cursor-grabbing",
                      FOCUS_RING_CLASS,
                      passiveFocus === "active"
                        ? "border-amber-500 bg-amber-500 text-white"
                        : "border-emerald-500 bg-emerald-500 text-white",
                    )}
                  >
                    <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </motion.div>
            </div>
          </>
        ) : (
          <>
            <div className="rounded-2xl border border-amber-500/35 bg-amber-500/[0.06] px-4 py-3.5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Layers
                    className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300"
                    aria-hidden="true"
                  />
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                    Verb Pattern · Керування дієслова
                  </span>
                  {activeEntry.verbPatternTitle ? (
                    <code className="rounded-md border border-amber-500/40 bg-background/80 px-2 py-0.5 font-mono text-xs font-bold text-foreground">
                      {activeEntry.verbPatternTitle}
                    </code>
                  ) : null}
                </div>
                <span
                  className={cn(
                    "rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-bold",
                    MARKER_STYLES.emerald.badge,
                  )}
                >
                  {passiveCategory === "infinitive"
                    ? "Infinitive: (not) to be + V3"
                    : "Gerund: (not) being + V3"}
                </span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-foreground/90">
                {activeEntry.verbPatternExplanationUk ?? activeEntry.functionUk}
              </p>
              {activeEntry.ukThoughtCue ? (
                <div className="mt-2.5 inline-flex flex-wrap items-center gap-1.5 rounded-lg border border-border/60 bg-background/75 px-2.5 py-1 text-xs text-muted-foreground">
                  <span className="font-semibold text-foreground/80">
                    Думка українською:
                  </span>
                  <span className="italic">«{activeEntry.ukThoughtCue}»</span>
                </div>
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
              <button
                type="button"
                onClick={() =>
                  updateManualState((curr) => ({ ...curr, step: 1 }))
                }
                className={cn(
                  "flex flex-col justify-between gap-2.5 rounded-2xl border p-4 text-left transition-all",
                  FOCUS_RING_CLASS,
                  passiveStep === 1
                    ? "border-amber-500/60 bg-amber-500/[0.06] shadow-sm ring-1 ring-amber-500/20"
                    : "border-border/65 bg-background/45 hover:border-border",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                    Крок 1 · Повний актив
                  </span>
                  <span className="rounded border border-border/60 bg-background/70 px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                    Active Clause
                  </span>
                </div>
                <AnimatePresence mode="wait">
                  <motion.p
                    key={`pstep1-${passiveCategory}-${activeEntry.activeTagged}`}
                    initial={reduceMotion ? false : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduceMotion ? undefined : { opacity: 0, y: -4 }}
                    transition={{ duration: 0.18 }}
                    className="text-sm font-medium leading-relaxed text-foreground sm:text-base"
                  >
                    <HighlightedSegments segments={activeParsed.segments} />
                  </motion.p>
                </AnimatePresence>
                <p className="text-xs leading-snug text-muted-foreground">
                  Дослівна розгорнута думка з підрядним реченням і загальним
                  виконавцем.
                </p>
              </button>

              <button
                type="button"
                onClick={() =>
                  updateManualState((curr) => ({ ...curr, step: 2 }))
                }
                className={cn(
                  "flex flex-col justify-between gap-2.5 rounded-2xl border p-4 text-left transition-all",
                  FOCUS_RING_CLASS,
                  passiveStep === 2
                    ? "border-sky-500/60 bg-sky-500/[0.06] shadow-sm ring-1 ring-sky-500/20"
                    : "border-border/65 bg-background/45 hover:border-border",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-sky-700 dark:text-sky-300">
                    Крок 2 · Скорочення пасиву
                  </span>
                  <span className="rounded border border-rose-500/35 bg-rose-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700 dark:text-rose-300">
                    Викидаємо зайве
                  </span>
                </div>
                <AnimatePresence mode="wait">
                  <motion.p
                    key={`pstep2-${passiveCategory}-${activeEntry.bridgeStepTagged ?? activeEntry.passiveTagged}`}
                    initial={reduceMotion ? false : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduceMotion ? undefined : { opacity: 0, y: -4 }}
                    transition={{ duration: 0.18 }}
                    className="text-sm font-medium leading-relaxed text-foreground sm:text-base"
                  >
                    <HighlightedSegments
                      segments={(bridgeParsed ?? resultParsed).segments}
                    />
                  </motion.p>
                </AnimatePresence>
                <p className="text-xs leading-snug text-muted-foreground">
                  {activeEntry.step2NoteUk ??
                    "Прибираємо сполучник підрядного, повтор підмета та зайве by + агент, зберігаючи прийменник."}
                </p>
              </button>

              <button
                type="button"
                onClick={() =>
                  updateManualState((curr) => ({ ...curr, step: 3 }))
                }
                className={cn(
                  "flex flex-col justify-between gap-2.5 rounded-2xl border p-4 text-left transition-all",
                  FOCUS_RING_CLASS,
                  passiveStep === 3
                    ? "border-emerald-500/60 bg-emerald-500/[0.07] shadow-sm ring-1 ring-emerald-500/25"
                    : "border-border/65 bg-background/45 hover:border-border",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                    Крок 3 · Природний результат
                  </span>
                  <span
                    className={cn(
                      "rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold",
                      MARKER_STYLES.emerald.badge,
                    )}
                  >
                    {activeEntry.badgeText}
                  </span>
                </div>
                <AnimatePresence mode="wait">
                  <motion.p
                    key={`pstep3-${passiveCategory}-${activeEntry.passiveTagged}`}
                    initial={reduceMotion ? false : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduceMotion ? undefined : { opacity: 0, y: -4 }}
                    transition={{ duration: 0.18 }}
                    className="text-sm font-medium leading-relaxed text-foreground sm:text-base"
                  >
                    <HighlightedSegments segments={resultParsed.segments} />
                  </motion.p>
                </AnimatePresence>
                <p className="text-xs leading-snug text-muted-foreground">
                  {activeEntry.step3NoteUk ??
                    "Ставимо пасив у форму, яку вимагає керуюче слово (to be + V3 або being + V3)."}
                </p>
              </button>
            </div>

            <div
              ref={trackRef}
              onPointerMove={handlePointerMove}
              onPointerUp={() => setDraggingMarker(false)}
              onPointerCancel={() => setDraggingMarker(false)}
              className="relative h-[112px] select-none overflow-hidden rounded-2xl border border-border/70 bg-gradient-to-b from-background/65 via-background/35 to-background/65 touch-none"
            >
              <div className="grid h-full grid-cols-3 divide-x divide-border/40">
                {(
                  [
                    { step: 1 as const, label: "Крок 1 · Повний актив" },
                    { step: 2 as const, label: "Крок 2 · Скорочення" },
                    {
                      step: 3 as const,
                      label:
                        passiveCategory === "infinitive"
                          ? "Крок 3 · to be + V3"
                          : "Крок 3 · being + V3",
                    },
                  ] as const
                ).map((col) => {
                  const isActiveStep = passiveStep === col.step;
                  return (
                    <button
                      key={col.step}
                      type="button"
                      onClick={() =>
                        updateManualState((curr) => ({ ...curr, step: col.step }))
                      }
                      className={cn(
                        "flex flex-col items-center justify-start pt-3 text-center transition-colors",
                        FOCUS_RING_CLASS,
                        isActiveStep
                          ? "bg-primary/[0.06]"
                          : "hover:bg-accent/15",
                      )}
                    >
                      <span
                        className={cn(
                          "text-[11px] font-bold uppercase tracking-wider sm:text-xs",
                          isActiveStep
                            ? "text-primary"
                            : "text-muted-foreground",
                        )}
                      >
                        {col.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-[16.6667%] top-[62%] h-0.5 -translate-y-1/2 rounded-full bg-gradient-to-r from-amber-500/50 via-sky-500/55 to-emerald-500/65"
              />

              <motion.div
                animate={{
                  x: `${getColumnCenterPercent((passiveStep - 1) as 0 | 1 | 2) - 50}%`,
                }}
                transition={passiveSpring}
                className="pointer-events-none absolute inset-0"
              >
                <div className="absolute left-1/2 top-[62%] -translate-x-1/2 -translate-y-1/2">
                  <button
                    type="button"
                    role="slider"
                    aria-label="Крок виведення пасивного інфінітива або герундія"
                    aria-valuemin={1}
                    aria-valuemax={3}
                    aria-valuenow={passiveStep}
                    aria-valuetext={`Крок ${passiveStep} з 3`}
                    onPointerDown={handlePointerDown}
                    onKeyDown={handleMarkerKeyDown}
                    className={cn(
                      "pointer-events-auto flex h-9 w-9 cursor-grab items-center justify-center rounded-full border-2 border-primary bg-primary text-xs font-bold text-primary-foreground shadow-md transition-transform active:scale-95 active:cursor-grabbing",
                      FOCUS_RING_CLASS,
                    )}
                  >
                    {passiveStep}
                  </button>
                </div>
              </motion.div>
            </div>
          </>
        )}
      </div>
    </ChartWorkspaceCard>
  );
}
