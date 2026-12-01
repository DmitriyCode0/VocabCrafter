"use client";

import {
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, Check } from "lucide-react";
import {
  clientXToColumnSlot,
  FOCUS_RING_CLASS,
  FOCUS_RING_INSET_CLASS,
  getColumnCenterPercent,
  getCrossfadeTransition,
  getSpringTransition,
  HighlightedSegments,
} from "@/components/grammar-charts/shared/chart-motion";
import { ChartWorkspaceCard } from "@/components/grammar-charts/shared/chart-workspace-card";
import { MARKER_STYLES, parseTaggedSentence } from "@/lib/grammar/charts/tagging";
import {
  ASPECT_DEFINITIONS,
  ASPECT_MATRIX_META,
  extractAspectTimelineLabels,
  getAspectCellKey,
  resolveActiveTimeMarkers,
  resolveActiveUseCases,
  resolveAspectType,
  TIME_AXIS_OPTIONS,
  type AspectSentenceTemplate,
  type AspectTime,
  type AspectType,
} from "@/lib/grammar/charts/topics/aspects/data";
import type { GrammarChartTopicModuleProps } from "@/lib/grammar/charts/types";
import { cn } from "@/lib/utils";

interface ManualAspectState {
  forTick: number;
  aspectTime: AspectTime;
  activeAspect: AspectType;
  manualUseCaseIndex: number | null;
}

const DEFAULT_ASPECT_STATE: Omit<ManualAspectState, "forTick"> = {
  aspectTime: "present",
  activeAspect: "continuous",
  manualUseCaseIndex: null,
};

export function AspectsTopicModule({
  aiResult,
  analysisTick,
  onReset,
  feedbackPanel,
}: GrammarChartTopicModuleProps) {
  const reduceMotion = useReducedMotion();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [draggingMarker, setDraggingMarker] = useState(false);
  const [manualState, setManualState] = useState<ManualAspectState | null>(null);

  const derivedAiState = useMemo(() => {
    if (
      analysisTick === 0 ||
      !aiResult ||
      aiResult.detectedMode !== "aspects"
    ) {
      return null;
    }

    const detectedAspect = resolveAspectType(
      aiResult.isStateVerb ? false : aiResult.isContinuous,
      aiResult.isPerfect,
    );
    const detectedCellKey = getAspectCellKey(aiResult.time, detectedAspect);
    const customSentence: AspectSentenceTemplate | null = aiResult.aspectForms
      ? {
          id: `custom-${analysisTick}`,
          labelUk: aiResult.shortLabelUk || "Речення на дошці",
          isCustom: true,
          isStateVerb: Boolean(aiResult.isStateVerb),
          detectedCellKey,
          detectedUseCaseIndex: aiResult.detectedUseCaseIndex ?? null,
          forms: aiResult.aspectForms,
        }
      : null;

    return {
      aspectTime: aiResult.time,
      activeAspect: detectedAspect,
      manualUseCaseIndex: aiResult.detectedUseCaseIndex ?? null,
      customSentence,
    };
  }, [aiResult, analysisTick]);

  const activeManualState =
    manualState && manualState.forTick === analysisTick ? manualState : null;

  const aspectTime =
    activeManualState?.aspectTime ??
    derivedAiState?.aspectTime ??
    DEFAULT_ASPECT_STATE.aspectTime;
  const activeAspect =
    activeManualState?.activeAspect ??
    derivedAiState?.activeAspect ??
    DEFAULT_ASPECT_STATE.activeAspect;
  const manualUseCaseIndex = activeManualState
    ? activeManualState.manualUseCaseIndex
    : (derivedAiState?.manualUseCaseIndex ??
      DEFAULT_ASPECT_STATE.manualUseCaseIndex);
  const customAspectSentence = derivedAiState?.customSentence ?? null;

  const isStateVerb = Boolean(customAspectSentence?.isStateVerb);
  const effectiveAspect: AspectType = isStateVerb
    ? activeAspect === "perfect" || activeAspect === "perfect_continuous"
      ? "perfect"
      : "simple"
    : activeAspect;
  const isContinuous =
    effectiveAspect === "continuous" ||
    effectiveAspect === "perfect_continuous";
  const isPerfect =
    effectiveAspect === "perfect" || effectiveAspect === "perfect_continuous";
  const activeCellKey = getAspectCellKey(aspectTime, effectiveAspect);
  const activeCellMeta = ASPECT_MATRIX_META[activeCellKey];
  const activeAspectDef =
    ASPECT_DEFINITIONS.find((def) => def.key === effectiveAspect) ??
    ASPECT_DEFINITIONS[0];
  const activeTimeMeta =
    TIME_AXIS_OPTIONS.find((item) => item.key === aspectTime) ??
    TIME_AXIS_OPTIONS[1];
  const clampedManualUseCaseIndex =
    manualUseCaseIndex !== null &&
    manualUseCaseIndex >= 0 &&
    manualUseCaseIndex < activeCellMeta.useCaseSpecs.length
      ? manualUseCaseIndex
      : null;

  const activeAspectTagged = (() => {
    if (customAspectSentence) {
      if (
        clampedManualUseCaseIndex !== null &&
        !(
          activeCellKey === customAspectSentence.detectedCellKey &&
          clampedManualUseCaseIndex ===
            customAspectSentence.detectedUseCaseIndex
        )
      ) {
        return (
          activeCellMeta.useCaseSpecs[clampedManualUseCaseIndex]
            ?.exampleTagged ?? customAspectSentence.forms[activeCellKey]
        );
      }
      return customAspectSentence.forms[activeCellKey] ?? null;
    }

    return (
      activeCellMeta.useCaseSpecs[clampedManualUseCaseIndex ?? 0]
        ?.exampleTagged ?? null
    );
  })();

  const activeAspectParsed = activeAspectTagged
    ? parseTaggedSentence(activeAspectTagged, "emerald", "sky", "amber")
    : null;
  const resolvedUseCases = resolveActiveUseCases(
    activeCellKey,
    activeAspectParsed,
    {
      isStateVerb,
      detectedCellKey: customAspectSentence?.detectedCellKey,
      detectedUseCaseIndex: customAspectSentence?.detectedUseCaseIndex,
      selectedUseCaseIndex:
        clampedManualUseCaseIndex ?? (customAspectSentence ? null : 0),
    },
  );
  const hasActiveUseCase = resolvedUseCases.some((item) => item.isActive);
  const activeResolvedUseCase =
    resolvedUseCases.find((item) => item.isActive) ?? resolvedUseCases[0];
  const activeUseCaseSpec =
    activeCellMeta.useCaseSpecs[activeResolvedUseCase?.index ?? 0] ??
    activeCellMeta.useCaseSpecs[0];
  const activeGraphVariant =
    activeResolvedUseCase?.graphVariant ?? activeUseCaseSpec.graphVariant;
  const resolvedTimeMarkers = resolveActiveTimeMarkers(
    activeCellKey,
    activeAspectParsed,
    { graphVariant: activeGraphVariant },
  );
  const hasActiveTimeMarker = resolvedTimeMarkers.some(
    (marker) => marker.isActive,
  );
  const timelineLabels = extractAspectTimelineLabels(
    activeCellKey,
    aspectTime,
    activeAspectParsed,
    activeUseCaseSpec,
  );

  const aspectSpring = getSpringTransition(draggingMarker, reduceMotion);
  const colCenterPct = getColumnCenterPercent(activeTimeMeta.slot);
  const nowPct = getColumnCenterPercent(1);
  const cutoffPct = isPerfect
    ? aspectTime === "past"
      ? 26
      : aspectTime === "present"
        ? 50
        : 90
    : colCenterPct;
  const actionPct = isPerfect
    ? aspectTime === "past"
      ? 11
      : aspectTime === "present"
        ? 35
        : 75
    : colCenterPct;

  function updateManualState(
    updater: (
      curr: Omit<ManualAspectState, "forTick">,
    ) => Omit<ManualAspectState, "forTick">,
  ) {
    setManualState((prev) => {
      const base: Omit<ManualAspectState, "forTick"> =
        prev && prev.forTick === analysisTick
          ? prev
          : {
              aspectTime,
              activeAspect,
              manualUseCaseIndex,
            };
      return {
        forTick: analysisTick,
        ...updater(base),
      };
    });
  }

  function selectAspectTime(nextTime: AspectTime) {
    updateManualState((curr) => ({
      ...curr,
      aspectTime: nextTime,
      manualUseCaseIndex: nextTime !== curr.aspectTime ? null : curr.manualUseCaseIndex,
    }));
  }

  function handlePointerDown(event: PointerEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    setDraggingMarker(true);
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!draggingMarker || !trackRef.current) return;
    const rect = trackRef.current.getBoundingClientRect();
    const slot = clientXToColumnSlot(event.clientX, rect);
    const nextTime = TIME_AXIS_OPTIONS[slot]?.key ?? "present";
    selectAspectTime(nextTime);
  }

  function handleMarkerKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const currentSlot = activeTimeMeta.slot;
    let nextSlot: 0 | 1 | 2 | null = null;
    if (event.key === "ArrowLeft") {
      nextSlot = Math.max(0, currentSlot - 1) as 0 | 1 | 2;
    } else if (event.key === "ArrowRight") {
      nextSlot = Math.min(2, currentSlot + 1) as 0 | 1 | 2;
    } else if (event.key === "Home") {
      nextSlot = 0;
    } else if (event.key === "End") {
      nextSlot = 2;
    }
    if (nextSlot !== null) {
      event.preventDefault();
      selectAspectTime(TIME_AXIS_OPTIONS[nextSlot]?.key ?? "present");
    }
  }

  const isInterrupted = activeGraphVariant === "interrupted";
  const isPointInProgress = activeGraphVariant === "point_in_progress";
  const isParallelLong = activeGraphVariant === "parallel_long";
  const isDurationSpan = activeGraphVariant === "duration_span";
  const isSequence = activeGraphVariant === "sequence";
  const isGeneralTruth = activeGraphVariant === "general_truth";
  const isHabitRegular = activeGraphVariant === "habit_regular";
  const isTimetableFuture = activeGraphVariant === "timetable_future";
  const isFutureTimeClause = activeGraphVariant === "future_time_clause";
  const isFutureArrangement = activeGraphVariant === "future_arrangement";
  const isFutureLinked =
    isTimetableFuture || isFutureTimeClause || isFutureArrangement;
  const isDevelopingTrend = activeGraphVariant === "developing_trend";
  const isLifeExperience = activeGraphVariant === "life_experience";
  const isDurationUpToCutoff = activeGraphVariant === "duration_up_to_cutoff";

  const handlePct = isInterrupted
    ? Math.min(92, actionPct + 4)
    : actionPct;
  const futureTargetPct = Math.min(89, actionPct + 28);
  const experienceStartPct = 14;

  const leftSummary = (
    <>
      <div
        aria-label="Типові маркери часу"
        className="flex h-full min-h-0 flex-col rounded-xl border border-border/60 bg-background/45 px-3.5 py-2.5 text-left"
      >
        <div className="mb-2 flex min-h-[18px] shrink-0 items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            Типові маркери часу
          </span>
          {hasActiveTimeMarker ? (
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[11px] font-semibold text-sky-600 dark:text-sky-300">
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-full bg-sky-400"
              />
              На графіку
            </span>
          ) : null}
        </div>
        <div className="flex min-h-0 flex-1 flex-wrap content-start gap-1.5 overflow-y-auto pr-0.5">
          {resolvedTimeMarkers.map((marker) => (
            <span
              key={marker.label}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs transition-colors",
                marker.isActive
                  ? cn(
                      MARKER_STYLES.sky.badge,
                      "font-semibold shadow-xs ring-1 ring-sky-400/40",
                    )
                  : "border-border/60 bg-card/65 font-medium text-muted-foreground",
              )}
            >
              {marker.isActive ? (
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full bg-sky-400"
                />
              ) : null}
              {marker.label}
            </span>
          ))}
        </div>
      </div>

      <div
        aria-label="Функції (коли вживаємо)"
        className="flex h-full min-h-0 flex-col items-center rounded-xl border border-border/60 bg-background/45 px-3.5 py-2.5 text-center"
      >
        <div className="mb-1.5 flex min-h-[18px] w-full shrink-0 items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            Функції (коли вживаємо)
          </span>
          {hasActiveUseCase ? (
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[11px] font-semibold text-emerald-600 dark:text-emerald-300">
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-full bg-emerald-400"
              />
              У реченні
            </span>
          ) : null}
        </div>
        <div className="flex min-h-0 w-full flex-1 overflow-y-auto">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={`uses-${activeCellKey}`}
              initial={reduceMotion ? false : { opacity: 0, y: 3 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, y: -3 }}
              transition={getCrossfadeTransition(reduceMotion)}
              className="my-auto flex w-full flex-wrap items-center justify-center gap-1.5"
            >
              {resolvedUseCases.map((useCase) => (
                <button
                  key={useCase.label}
                  type="button"
                  aria-pressed={useCase.isActive}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() =>
                    updateManualState((curr) => ({
                      ...curr,
                      manualUseCaseIndex: useCase.index,
                    }))
                  }
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-1 focus-visible:ring-offset-background",
                    useCase.isActive
                      ? "border-emerald-500/60 bg-emerald-500/20 font-semibold text-emerald-800 shadow-xs ring-1 ring-emerald-400/45 dark:text-emerald-200"
                      : "border-border/60 bg-card/55 font-medium text-muted-foreground hover:border-border hover:bg-muted/50 hover:text-foreground",
                  )}
                >
                  {useCase.isActive ? (
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 rounded-full bg-emerald-400"
                    />
                  ) : null}
                  {useCase.label}
                </button>
              ))}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </>
  );

  return (
    <ChartWorkspaceCard
      title={activeCellMeta.tenseName}
      structureFormula={activeCellMeta.formula}
      onReset={onReset}
      leftSummary={leftSummary}
      feedbackPanel={feedbackPanel}
    >
      <div className="space-y-4">
        {/* 4 Aspect Selectors */}
        <div
          role="group"
          aria-label="Вибір аспекту"
          className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4"
        >
          {ASPECT_DEFINITIONS.map((aspect) => {
            const isBlockedByStateVerb =
              isStateVerb &&
              (aspect.key === "continuous" ||
                aspect.key === "perfect_continuous");
            const isSelected = effectiveAspect === aspect.key;
            return (
              <button
                key={aspect.key}
                type="button"
                disabled={isBlockedByStateVerb}
                onClick={() =>
                  updateManualState((curr) => ({
                    ...curr,
                    activeAspect: aspect.key,
                    manualUseCaseIndex: null,
                  }))
                }
                aria-pressed={isSelected}
                className={cn(
                  "relative flex flex-col items-center justify-between gap-1.5 overflow-hidden rounded-xl border px-3.5 py-3 text-center transition-colors",
                  FOCUS_RING_CLASS,
                  isBlockedByStateVerb
                    ? "cursor-not-allowed border-amber-500/25 bg-amber-500/[0.04] opacity-55"
                    : isSelected
                      ? "border-transparent"
                      : "border-border/70 bg-background/55 hover:border-border hover:bg-accent/20",
                )}
              >
                {isSelected && !isBlockedByStateVerb ? (
                  <motion.span
                    layoutId="aspect-active-ring"
                    transition={getSpringTransition(false, reduceMotion)}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-xl border-2 border-primary bg-primary/[0.11] shadow-xs"
                  />
                ) : null}
                <div className="relative z-10 flex w-full items-center justify-center gap-2">
                  <span
                    className={cn(
                      "text-sm font-bold tracking-tight",
                      isBlockedByStateVerb
                        ? "text-muted-foreground"
                        : isSelected
                          ? "text-primary"
                          : "text-foreground",
                    )}
                  >
                    {aspect.title}
                  </span>
                  {isBlockedByStateVerb ? (
                    <span className="rounded border border-amber-500/35 bg-amber-500/10 px-1.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                      State verb · без -ing
                    </span>
                  ) : (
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
                  )}
                </div>
                <span className="relative z-10 text-xs leading-snug text-muted-foreground">
                  {aspect.explanationUk}
                </span>
              </button>
            );
          })}
        </div>

        {/* Interactive Past / Present / Future Timeline */}
        <div
          ref={trackRef}
          onPointerMove={handlePointerMove}
          onPointerUp={() => setDraggingMarker(false)}
          onPointerCancel={() => setDraggingMarker(false)}
          className="relative h-[352px] w-full select-none overflow-hidden rounded-xl border border-border/70 bg-background/55"
        >
          <div className="absolute inset-0 grid grid-cols-3 divide-x divide-border/40">
            {TIME_AXIS_OPTIONS.map((opt) => {
              const isColActive = aspectTime === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  aria-pressed={isColActive}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => selectAspectTime(opt.key)}
                  className={cn(
                    "flex h-full flex-col items-center pt-3 text-center transition-colors",
                    FOCUS_RING_INSET_CLASS,
                    isColActive ? "bg-primary/[0.045]" : "hover:bg-muted/20",
                  )}
                >
                  <span
                    className={cn(
                      "text-xs font-bold tracking-tight sm:text-sm",
                      isColActive ? "text-primary" : "text-muted-foreground",
                    )}
                  >
                    {opt.labelEn} · {opt.labelUk}
                  </span>
                </button>
              );
            })}
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-11 bottom-12 z-0 w-px -translate-x-1/2 bg-border/80"
            style={{ left: `${nowPct}%` }}
          />

          <motion.div
            initial={false}
            animate={{ x: `${colCenterPct - 50}%` }}
            transition={aspectSpring}
            className="pointer-events-none absolute inset-x-0 top-[50px] z-20 flex justify-center will-change-transform"
          >
            <div className="w-max max-w-[29%] rounded-xl border border-emerald-500/35 bg-card/95 px-3.5 py-2.5 text-center shadow-xs backdrop-blur-xs sm:max-w-[30%]">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={`bubble-${activeCellKey}-${activeGraphVariant}-${activeAspectParsed?.plainText ?? "default"}`}
                  initial={reduceMotion ? false : { opacity: 0, y: 2 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduceMotion ? undefined : { opacity: 0, y: -2 }}
                  transition={getCrossfadeTransition(reduceMotion)}
                >
                  <div className="text-xs font-bold tracking-tight text-emerald-700 dark:text-emerald-300">
                    {activeCellMeta.tenseName}
                  </div>
                  {activeAspectParsed ? (
                    <p className="mt-1 text-xs leading-snug font-medium text-foreground sm:text-sm">
                      <HighlightedSegments
                        segments={activeAspectParsed.segments}
                        badgeClassName="py-0"
                      />
                    </p>
                  ) : (
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {activeAspectDef.explanationUk}
                    </p>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-[5%] top-[230px] z-10 h-0.5 -translate-y-1/2 bg-border"
          />

          {TIME_AXIS_OPTIONS.map((opt) => (
            <span
              key={`axis-tick-${opt.key}`}
              aria-hidden="true"
              className="pointer-events-none absolute top-[230px] z-10 block h-3 w-0.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-border"
              style={{ left: `${getColumnCenterPercent(opt.slot)}%` }}
            />
          ))}

          <AnimatePresence initial={false}>
            {isPerfect ? (
              <motion.div
                key="perfect-cutoff"
                initial={
                  reduceMotion
                    ? false
                    : { opacity: 0, x: `${cutoffPct - 50}%` }
                }
                animate={{ opacity: 1, x: `${cutoffPct - 50}%` }}
                exit={reduceMotion ? undefined : { opacity: 0 }}
                transition={{
                  ...aspectSpring,
                  opacity: getCrossfadeTransition(reduceMotion),
                }}
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-[174px] z-10 flex justify-center will-change-transform"
              >
                <div className="h-[96px] w-0.5 bg-sky-500" />
              </motion.div>
            ) : null}

            {isPerfect ? (
              <motion.div
                key="perfect-arrow"
                initial={
                  reduceMotion
                    ? false
                    : {
                        opacity: 0,
                        x: `${(actionPct + cutoffPct) / 2 - 50}%`,
                      }
                }
                animate={{
                  opacity: 1,
                  x: `${(actionPct + cutoffPct) / 2 - 50}%`,
                }}
                exit={reduceMotion ? undefined : { opacity: 0 }}
                transition={{
                  ...aspectSpring,
                  opacity: getCrossfadeTransition(reduceMotion),
                }}
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-[160px] z-10 flex justify-center will-change-transform"
              >
                <div
                  className="h-[56px]"
                  style={{ width: `${cutoffPct - actionPct}%` }}
                >
                  <svg
                    viewBox="0 0 200 60"
                    preserveAspectRatio="none"
                    className="h-full w-full overflow-visible"
                  >
                    <defs>
                      <marker
                        id="perfect-cutoff-arrow"
                        markerWidth="8"
                        markerHeight="8"
                        refX="6"
                        refY="4"
                        orient="auto"
                      >
                        <path d="M0,0 L8,4 L0,8 Z" fill="#38bdf8" />
                      </marker>
                    </defs>
                    <path
                      d="M 200 40 Q 100 -4 4 40"
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth="2.5"
                      strokeDasharray="6 4"
                      vectorEffect="non-scaling-stroke"
                      markerEnd="url(#perfect-cutoff-arrow)"
                    />
                  </svg>
                </div>
              </motion.div>
            ) : null}

            {isPerfect ? (
              <motion.div
                key="perfect-badge"
                initial={
                  reduceMotion
                    ? false
                    : {
                        opacity: 0,
                        scale: 0.94,
                        x: `${(cutoffPct + actionPct) / 2 - 50}%`,
                      }
                }
                animate={{
                  opacity: 1,
                  scale: 1,
                  x: `${(cutoffPct + actionPct) / 2 - 50}%`,
                }}
                exit={
                  reduceMotion ? undefined : { opacity: 0, scale: 0.94 }
                }
                transition={{
                  ...aspectSpring,
                  opacity: getCrossfadeTransition(reduceMotion),
                  scale: getCrossfadeTransition(reduceMotion),
                }}
                className="pointer-events-none absolute inset-x-0 top-[146px] z-20 flex justify-center will-change-transform"
              >
                <span className="rounded-full border border-sky-500/40 bg-card/95 px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap text-sky-700 shadow-xs dark:text-sky-300">
                  {isContinuous
                    ? 'тривало "ДО"'
                    : isLifeExperience
                      ? timelineLabels.secondaryLabel
                        ? `досвід ДО зараз · ${timelineLabels.secondaryLabel}`
                        : "досвід ДО зараз"
                      : isDurationUpToCutoff
                        ? "триває ДО NOW"
                        : 'завершено "ДО"'}
                </span>
              </motion.div>
            ) : null}

            {isLifeExperience ? (
              <motion.div
                key="aspect-life-experience"
                initial={
                  reduceMotion
                    ? false
                    : {
                        opacity: 0,
                        x: `${(experienceStartPct + cutoffPct) / 2 - 50}%`,
                      }
                }
                animate={{
                  opacity: 1,
                  x: `${(experienceStartPct + cutoffPct) / 2 - 50}%`,
                }}
                exit={reduceMotion ? undefined : { opacity: 0 }}
                transition={aspectSpring}
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-[230px] z-10 flex -translate-y-1/2 justify-center will-change-transform"
              >
                <div
                  className="flex h-8 items-center justify-around rounded-l-full border border-r-0 border-emerald-500/35 bg-emerald-500/12 px-5"
                  style={{ width: `${cutoffPct - experienceStartPct}%` }}
                >
                  <span className="flex h-4 w-4 items-center justify-center rounded-full border border-emerald-500/50 bg-emerald-500/20 text-[10px] font-bold text-emerald-600 dark:text-emerald-300">
                    ?
                  </span>
                  <span className="w-8" />
                  <span className="flex h-4 w-4 items-center justify-center rounded-full border border-emerald-500/50 bg-emerald-500/20 text-[10px] font-bold text-emerald-600 dark:text-emerald-300">
                    ?
                  </span>
                </div>
              </motion.div>
            ) : null}

            {isDurationUpToCutoff ? (
              <motion.div
                key="aspect-perfect-continuous"
                initial={
                  reduceMotion
                    ? false
                    : {
                        opacity: 0,
                        scale: 0.94,
                        x: `${(actionPct + cutoffPct) / 2 - 50}%`,
                      }
                }
                animate={{
                  opacity: 1,
                  scale: 1,
                  x: `${(actionPct + cutoffPct) / 2 - 50}%`,
                }}
                exit={
                  reduceMotion ? undefined : { opacity: 0, scale: 0.94 }
                }
                transition={{
                  ...aspectSpring,
                  opacity: getCrossfadeTransition(reduceMotion),
                  scale: getCrossfadeTransition(reduceMotion),
                }}
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-[230px] z-10 flex -translate-y-1/2 justify-center will-change-transform"
              >
                <div
                  className="flex h-10 items-center justify-center rounded-l-full border border-r-0 border-emerald-500/45 bg-emerald-500/15 pl-8 pr-2"
                  style={{ width: `${cutoffPct - actionPct}%` }}
                >
                  {isContinuous ? (
                    <span className="text-xs font-bold tracking-widest text-emerald-600 dark:text-emerald-300">
                      〰〰
                    </span>
                  ) : (
                    <span className="h-1 w-full rounded-full bg-emerald-500/55" />
                  )}
                </div>
              </motion.div>
            ) : null}

            {isPerfect && aspectTime !== "present" ? (
              <motion.div
                key={`cutoff-label-${timelineLabels.cutoffLabel}`}
                initial={
                  reduceMotion
                    ? false
                    : { opacity: 0, x: `${cutoffPct - 50}%` }
                }
                animate={{ opacity: 1, x: `${cutoffPct - 50}%` }}
                exit={reduceMotion ? undefined : { opacity: 0 }}
                transition={{
                  ...aspectSpring,
                  opacity: getCrossfadeTransition(reduceMotion),
                }}
                className="pointer-events-none absolute inset-x-0 top-[292px] z-20 flex justify-center will-change-transform"
              >
                <span
                  title={timelineLabels.cutoffLabel}
                  className="max-w-[180px] truncate rounded-md border border-sky-500/45 bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap text-sky-700 shadow-xs dark:text-sky-300"
                >
                  {timelineLabels.cutoffLabel}
                </span>
              </motion.div>
            ) : null}

            {isPerfect &&
            (isDurationUpToCutoff
              ? timelineLabels.durationOrStartLabel
              : isLifeExperience
                ? timelineLabels.primaryLabel
                : false) ? (
              <motion.div
                key="perfect-action-label"
                initial={
                  reduceMotion
                    ? false
                    : { opacity: 0, x: `${actionPct - 50}%` }
                }
                animate={{ opacity: 1, x: `${actionPct - 50}%` }}
                exit={reduceMotion ? undefined : { opacity: 0 }}
                transition={aspectSpring}
                className="pointer-events-none absolute inset-x-0 top-[292px] z-20 flex justify-center will-change-transform"
              >
                <span
                  className={cn(
                    "max-w-[160px] truncate rounded-md border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap",
                    isDurationUpToCutoff && timelineLabels.durationOrStartLabel
                      ? MARKER_STYLES.amber.badge
                      : MARKER_STYLES.emerald.badge,
                  )}
                >
                  {isDurationUpToCutoff
                    ? timelineLabels.durationOrStartLabel
                    : timelineLabels.primaryLabel}
                </span>
              </motion.div>
            ) : null}

            {isGeneralTruth ? (
              <motion.div
                key="aspect-general-truth"
                initial={reduceMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reduceMotion ? undefined : { opacity: 0 }}
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-[10%] top-[230px] z-10 flex -translate-y-1/2 items-center justify-between"
              >
                <span className="text-xs font-bold text-emerald-500">◀</span>
                <div className="mx-1 h-2 flex-1 rounded-full bg-emerald-500/30" />
                <span className="text-xs font-bold text-emerald-500">▶</span>
              </motion.div>
            ) : null}

            {isHabitRegular ? (
              <motion.div
                key="aspect-habit-regular"
                initial={
                  reduceMotion
                    ? false
                    : { opacity: 0, scale: 0.94, x: `${actionPct - 50}%` }
                }
                animate={{
                  opacity: 1,
                  scale: 1,
                  x: `${actionPct - 50}%`,
                }}
                exit={
                  reduceMotion ? undefined : { opacity: 0, scale: 0.94 }
                }
                transition={{
                  ...aspectSpring,
                  opacity: getCrossfadeTransition(reduceMotion),
                  scale: getCrossfadeTransition(reduceMotion),
                }}
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-[230px] z-10 flex -translate-y-1/2 justify-center will-change-transform"
              >
                <div className="flex items-center gap-5">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/45" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/75" />
                  <span className="w-14" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/75" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/45" />
                </div>
              </motion.div>
            ) : null}

            {isSequence ? (
              <motion.div
                key="aspect-sequence-labels"
                initial={
                  reduceMotion
                    ? false
                    : { opacity: 0, x: `${actionPct - 50}%` }
                }
                animate={{ opacity: 1, x: `${actionPct - 50}%` }}
                exit={reduceMotion ? undefined : { opacity: 0 }}
                transition={aspectSpring}
                className="pointer-events-none absolute inset-x-0 top-[168px] z-20 flex justify-center will-change-transform"
              >
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  <span
                    className={cn(
                      "rounded-md border px-2 py-0.5 text-[11px] font-semibold",
                      MARKER_STYLES.emerald.badge,
                    )}
                  >
                    1 · {timelineLabels.primaryLabel ?? "дія 1"}
                  </span>
                  <ArrowRight
                    className="h-3 w-3 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <span
                    className={cn(
                      "rounded-md border px-2 py-0.5 text-[11px] font-semibold",
                      MARKER_STYLES.sky.badge,
                    )}
                  >
                    2 · {timelineLabels.secondaryLabel ?? "дія 2"}
                  </span>
                  {timelineLabels.tertiaryLabel ? (
                    <>
                      <ArrowRight
                        className="h-3 w-3 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <span
                        className={cn(
                          "rounded-md border px-2 py-0.5 text-[11px] font-semibold",
                          MARKER_STYLES.amber.badge,
                        )}
                      >
                        3 · {timelineLabels.tertiaryLabel}
                      </span>
                    </>
                  ) : null}
                </div>
              </motion.div>
            ) : null}

            {isSequence ? (
              <motion.div
                key="aspect-sequence-nodes"
                initial={
                  reduceMotion
                    ? false
                    : { opacity: 0, x: `${actionPct - 50}%` }
                }
                animate={{ opacity: 1, x: `${actionPct - 50}%` }}
                exit={reduceMotion ? undefined : { opacity: 0 }}
                transition={aspectSpring}
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-[230px] z-10 flex -translate-y-1/2 items-center justify-center will-change-transform"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full border border-emerald-400 bg-emerald-500 text-[11px] font-bold text-emerald-950 shadow-xs">
                    1
                  </span>
                  <span className="h-0.5 w-6 bg-sky-400/75" />
                  <span className="w-10" />
                  <span className="h-0.5 w-6 bg-amber-400/75" />
                  <span className="flex h-6 w-6 items-center justify-center rounded-full border border-amber-400 bg-amber-500 text-[11px] font-bold text-amber-950 shadow-xs">
                    3
                  </span>
                </div>
              </motion.div>
            ) : null}

            {isTimetableFuture ? (
              <motion.div
                key="aspect-timetable-cadence"
                initial={reduceMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reduceMotion ? undefined : { opacity: 0 }}
                transition={getCrossfadeTransition(reduceMotion)}
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-[230px] z-10 -translate-y-1/2"
              >
                {[24, 34, 42, 62, 70, 86, 93].map((dotPct) => (
                  <span
                    key={dotPct}
                    className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-emerald-400/50 bg-emerald-500/45"
                    style={{ left: `${dotPct}%` }}
                  />
                ))}
              </motion.div>
            ) : null}

            {isFutureLinked ? (
              <motion.div
                key="aspect-future-link"
                initial={
                  reduceMotion
                    ? false
                    : {
                        opacity: 0,
                        x: `${(actionPct + futureTargetPct) / 2 - 50}%`,
                      }
                }
                animate={{
                  opacity: 1,
                  x: `${(actionPct + futureTargetPct) / 2 - 50}%`,
                }}
                exit={reduceMotion ? undefined : { opacity: 0 }}
                transition={aspectSpring}
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-[172px] z-10 flex justify-center will-change-transform"
              >
                <div
                  className="h-[58px]"
                  style={{
                    width: `${Math.max(8, futureTargetPct - actionPct)}%`,
                  }}
                >
                  <svg
                    viewBox="0 0 200 60"
                    preserveAspectRatio="none"
                    className="h-full w-full overflow-visible"
                  >
                    <defs>
                      <marker
                        id="future-link-arrow"
                        markerWidth="8"
                        markerHeight="8"
                        refX="6"
                        refY="4"
                        orient="auto"
                      >
                        <path d="M0,0 L8,4 L0,8 Z" fill="#38bdf8" />
                      </marker>
                    </defs>
                    <path
                      d="M 4 50 Q 100 0 196 50"
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth="2.5"
                      strokeDasharray="6 4"
                      vectorEffect="non-scaling-stroke"
                      markerEnd="url(#future-link-arrow)"
                    />
                  </svg>
                </div>
              </motion.div>
            ) : null}

            {isFutureLinked ? (
              <motion.div
                key="aspect-future-nuance-badge"
                initial={
                  reduceMotion
                    ? false
                    : {
                        opacity: 0,
                        x: `${(actionPct + futureTargetPct) / 2 - 50}%`,
                      }
                }
                animate={{
                  opacity: 1,
                  x: `${(actionPct + futureTargetPct) / 2 - 50}%`,
                }}
                exit={reduceMotion ? undefined : { opacity: 0 }}
                transition={aspectSpring}
                className="pointer-events-none absolute inset-x-0 top-[148px] z-20 flex justify-center will-change-transform"
              >
                <span className="rounded-full border border-sky-500/40 bg-card/95 px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap text-sky-700 shadow-xs dark:text-sky-300">
                  {isTimetableFuture
                    ? "фіксований розклад · повторюється"
                    : isFutureArrangement
                      ? "разова домовленість · 1 подія"
                      : "умова if / when → майбутнє"}
                </span>
              </motion.div>
            ) : null}

            {isFutureLinked ? (
              <motion.div
                key="aspect-future-target-dot"
                initial={reduceMotion ? false : { opacity: 0 }}
                animate={{
                  opacity: 1,
                  x: `${futureTargetPct - 50}%`,
                }}
                exit={reduceMotion ? undefined : { opacity: 0 }}
                transition={aspectSpring}
                className="pointer-events-none absolute inset-x-0 top-[230px] z-20 flex -translate-y-1/2 justify-center will-change-transform"
              >
                {isFutureArrangement ? (
                  <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-sky-400 bg-sky-500 text-[11px] font-black text-sky-950 shadow-sm ring-4 ring-sky-400/35">
                    1
                  </span>
                ) : (
                  <span className="h-4 w-4 rounded-full border-2 border-sky-300 bg-sky-500 shadow-sm ring-4 ring-sky-400/25" />
                )}
              </motion.div>
            ) : null}

            {isFutureLinked && timelineLabels.secondaryLabel ? (
              <motion.div
                key="aspect-future-target-label"
                initial={reduceMotion ? false : { opacity: 0 }}
                animate={{
                  opacity: 1,
                  x: `${futureTargetPct - 50}%`,
                }}
                exit={reduceMotion ? undefined : { opacity: 0 }}
                transition={aspectSpring}
                className="pointer-events-none absolute inset-x-0 top-[292px] z-20 flex justify-center will-change-transform"
              >
                <span className="max-w-[165px] truncate rounded-md border border-sky-500/45 bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap text-sky-700 dark:text-sky-300">
                  {timelineLabels.secondaryLabel}
                </span>
              </motion.div>
            ) : null}

            {isDevelopingTrend ? (
              <motion.div
                key="aspect-developing-trend"
                initial={
                  reduceMotion
                    ? false
                    : { opacity: 0, x: `${actionPct - 50}%` }
                }
                animate={{ opacity: 1, x: `${actionPct - 50}%` }}
                exit={reduceMotion ? undefined : { opacity: 0 }}
                transition={aspectSpring}
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-[188px] z-10 flex justify-center will-change-transform"
              >
                <div className="h-[58px] w-44">
                  <svg
                    viewBox="0 0 180 60"
                    className="h-full w-full overflow-visible"
                  >
                    <defs>
                      <marker
                        id="trend-up-arrow"
                        markerWidth="8"
                        markerHeight="8"
                        refX="6"
                        refY="4"
                        orient="auto"
                      >
                        <path d="M0,0 L8,4 L0,8 Z" fill="#34d399" />
                      </marker>
                    </defs>
                    <path
                      d="M 10 48 Q 88 42 170 10"
                      fill="none"
                      stroke="#34d399"
                      strokeWidth="3"
                      markerEnd="url(#trend-up-arrow)"
                    />
                  </svg>
                </div>
              </motion.div>
            ) : null}

            {isInterrupted || isPointInProgress ? (
              <motion.div
                key="continuous-long-green"
                initial={
                  reduceMotion
                    ? false
                    : {
                        opacity: 0,
                        scale: 0.94,
                        x: `${actionPct - 50}%`,
                      }
                }
                animate={{
                  opacity: 1,
                  scale: 1,
                  x: `${actionPct - 50}%`,
                }}
                exit={
                  reduceMotion ? undefined : { opacity: 0, scale: 0.94 }
                }
                transition={{
                  ...aspectSpring,
                  opacity: getCrossfadeTransition(reduceMotion),
                  scale: getCrossfadeTransition(reduceMotion),
                }}
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-[230px] z-10 flex -translate-y-1/2 justify-center will-change-transform"
              >
                <div className="flex h-11 w-52 items-center justify-between rounded-full border border-emerald-500/50 bg-emerald-500/15 px-3.5 sm:w-56">
                  <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                    〰
                  </span>
                  <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                    〰
                  </span>
                </div>
              </motion.div>
            ) : null}

            {(isInterrupted || isPointInProgress) &&
            timelineLabels.primaryLabel ? (
              <motion.div
                key="continuous-long-label"
                initial={
                  reduceMotion
                    ? false
                    : { opacity: 0, x: `${actionPct - 50}%` }
                }
                animate={{ opacity: 1, x: `${actionPct - 50}%` }}
                exit={reduceMotion ? undefined : { opacity: 0 }}
                transition={aspectSpring}
                className="pointer-events-none absolute inset-x-0 top-[170px] z-20 flex justify-center will-change-transform"
              >
                <span className="max-w-[180px] truncate rounded-md border border-emerald-500/45 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap text-emerald-700 shadow-xs dark:text-emerald-300">
                  {timelineLabels.primaryLabel}
                </span>
              </motion.div>
            ) : null}

            {isInterrupted || isPointInProgress ? (
              <motion.div
                key="continuous-short-blue-line"
                initial={
                  reduceMotion
                    ? false
                    : { opacity: 0, x: `${handlePct - 50}%` }
                }
                animate={{ opacity: 1, x: `${handlePct - 50}%` }}
                exit={reduceMotion ? undefined : { opacity: 0 }}
                transition={aspectSpring}
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-[194px] z-10 flex justify-center will-change-transform"
              >
                <div className="h-[72px] w-0.5 bg-sky-400" />
              </motion.div>
            ) : null}

            {(isInterrupted || isPointInProgress) &&
            timelineLabels.secondaryLabel &&
            aspectTime !== "present" ? (
              <motion.div
                key="continuous-short-label"
                initial={
                  reduceMotion
                    ? false
                    : { opacity: 0, x: `${handlePct - 50}%` }
                }
                animate={{ opacity: 1, x: `${handlePct - 50}%` }}
                exit={reduceMotion ? undefined : { opacity: 0 }}
                transition={aspectSpring}
                className="pointer-events-none absolute inset-x-0 top-[292px] z-20 flex justify-center will-change-transform"
              >
                <span
                  title={timelineLabels.secondaryLabel}
                  className="max-w-[190px] truncate rounded-md border border-sky-500/45 bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap text-sky-700 shadow-xs dark:text-sky-300"
                >
                  {timelineLabels.secondaryLabel}
                </span>
              </motion.div>
            ) : null}

            {isParallelLong ? (
              <motion.div
                key="aspect-parallel-long-top"
                initial={
                  reduceMotion
                    ? false
                    : {
                        opacity: 0,
                        scale: 0.96,
                        x: `${actionPct - 50}%`,
                      }
                }
                animate={{
                  opacity: 1,
                  scale: 1,
                  x: `${actionPct - 50}%`,
                }}
                exit={
                  reduceMotion ? undefined : { opacity: 0, scale: 0.96 }
                }
                transition={aspectSpring}
                className="pointer-events-none absolute inset-x-0 top-[176px] z-10 flex justify-center will-change-transform"
              >
                <div className="flex h-8 w-52 items-center justify-between gap-2 rounded-full border border-emerald-500/50 bg-emerald-500/15 px-3 sm:w-60">
                  <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    〰
                  </span>
                  <span className="truncate text-[11px] font-bold text-emerald-700 dark:text-emerald-200">
                    {timelineLabels.primaryLabel ?? "дія 1 (тривала)"}
                  </span>
                  <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    〰
                  </span>
                </div>
              </motion.div>
            ) : null}

            {isParallelLong ? (
              <motion.div
                key="aspect-parallel-long-bottom"
                initial={
                  reduceMotion
                    ? false
                    : {
                        opacity: 0,
                        scale: 0.96,
                        x: `${actionPct - 50}%`,
                      }
                }
                animate={{
                  opacity: 1,
                  scale: 1,
                  x: `${actionPct - 50}%`,
                }}
                exit={
                  reduceMotion ? undefined : { opacity: 0, scale: 0.96 }
                }
                transition={aspectSpring}
                className="pointer-events-none absolute inset-x-0 top-[252px] z-10 flex justify-center will-change-transform"
              >
                <div className="flex h-8 w-52 items-center justify-between gap-2 rounded-full border border-sky-500/50 bg-sky-500/15 px-3 sm:w-60">
                  <span className="text-xs font-bold text-sky-600 dark:text-sky-400">
                    〰
                  </span>
                  <span className="truncate text-[11px] font-bold text-sky-700 dark:text-sky-200">
                    {timelineLabels.secondaryLabel ?? "дія 2 (паралельно)"}
                  </span>
                  <span className="text-xs font-bold text-sky-600 dark:text-sky-400">
                    〰
                  </span>
                </div>
              </motion.div>
            ) : null}

            {isDurationSpan ? (
              <motion.div
                key="aspect-duration-span"
                initial={
                  reduceMotion
                    ? false
                    : {
                        opacity: 0,
                        scale: 0.94,
                        x: `${actionPct - 50}%`,
                      }
                }
                animate={{
                  opacity: 1,
                  scale: 1,
                  x: `${actionPct - 50}%`,
                }}
                exit={
                  reduceMotion ? undefined : { opacity: 0, scale: 0.94 }
                }
                transition={aspectSpring}
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-[230px] z-10 flex -translate-y-1/2 justify-center will-change-transform"
              >
                <div className="flex h-11 w-48 items-center justify-between rounded-md border-x-2 border-y border-emerald-500/60 bg-emerald-500/15 px-3 sm:w-52">
                  <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                    〰
                  </span>
                  <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                    〰
                  </span>
                </div>
              </motion.div>
            ) : null}

            {isDurationSpan && timelineLabels.primaryLabel ? (
              <motion.div
                key="aspect-duration-primary"
                initial={
                  reduceMotion
                    ? false
                    : { opacity: 0, x: `${actionPct - 50}%` }
                }
                animate={{ opacity: 1, x: `${actionPct - 50}%` }}
                exit={reduceMotion ? undefined : { opacity: 0 }}
                transition={aspectSpring}
                className="pointer-events-none absolute inset-x-0 top-[170px] z-20 flex justify-center will-change-transform"
              >
                <span className="max-w-[180px] truncate rounded-md border border-emerald-500/45 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap text-emerald-700 dark:text-emerald-300">
                  {timelineLabels.primaryLabel}
                </span>
              </motion.div>
            ) : null}

            {isDurationSpan &&
            timelineLabels.secondaryLabel &&
            aspectTime !== "present" ? (
              <motion.div
                key="aspect-duration-cue"
                initial={
                  reduceMotion
                    ? false
                    : { opacity: 0, x: `${actionPct - 50}%` }
                }
                animate={{ opacity: 1, x: `${actionPct - 50}%` }}
                exit={reduceMotion ? undefined : { opacity: 0 }}
                transition={aspectSpring}
                className="pointer-events-none absolute inset-x-0 top-[292px] z-20 flex justify-center will-change-transform"
              >
                <span className="max-w-[180px] truncate rounded-md border border-sky-500/45 bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap text-sky-700 dark:text-sky-300">
                  {timelineLabels.secondaryLabel}
                </span>
              </motion.div>
            ) : null}

            {!isPerfect &&
            !isInterrupted &&
            !isPointInProgress &&
            !isParallelLong &&
            !isDurationSpan &&
            !isSequence &&
            timelineLabels.primaryLabel ? (
              <motion.div
                key="simple-primary-label"
                initial={
                  reduceMotion
                    ? false
                    : { opacity: 0, x: `${actionPct - 50}%` }
                }
                animate={{ opacity: 1, x: `${actionPct - 50}%` }}
                exit={reduceMotion ? undefined : { opacity: 0 }}
                transition={aspectSpring}
                className="pointer-events-none absolute inset-x-0 top-[170px] z-20 flex justify-center will-change-transform"
              >
                <span className="max-w-[180px] truncate rounded-md border border-emerald-500/45 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap text-emerald-700 dark:text-emerald-300">
                  {timelineLabels.primaryLabel}
                </span>
              </motion.div>
            ) : null}

            {!isPerfect &&
            !isInterrupted &&
            !isPointInProgress &&
            !isParallelLong &&
            !isDurationSpan &&
            !isSequence &&
            !isFutureLinked &&
            timelineLabels.secondaryLabel &&
            aspectTime !== "present" ? (
              <motion.div
                key="simple-secondary-cue"
                initial={
                  reduceMotion
                    ? false
                    : { opacity: 0, x: `${actionPct - 50}%` }
                }
                animate={{ opacity: 1, x: `${actionPct - 50}%` }}
                exit={reduceMotion ? undefined : { opacity: 0 }}
                transition={aspectSpring}
                className="pointer-events-none absolute inset-x-0 top-[292px] z-20 flex justify-center will-change-transform"
              >
                <span className="max-w-[180px] truncate rounded-md border border-sky-500/45 bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap text-sky-700 dark:text-sky-300">
                  {timelineLabels.secondaryLabel}
                </span>
              </motion.div>
            ) : null}
          </AnimatePresence>

          <motion.div
            initial={false}
            animate={{ x: `${handlePct - 50}%` }}
            transition={aspectSpring}
            className="pointer-events-none absolute inset-x-0 top-[230px] z-20 flex -translate-y-1/2 justify-center will-change-transform"
          >
            {(() => {
              const markerTone =
                isInterrupted || isPointInProgress
                  ? MARKER_STYLES.sky
                  : MARKER_STYLES.emerald;
              return (
                <button
                  type="button"
                  role="slider"
                  aria-label="Позиція дії на лінії часу"
                  aria-valuemin={0}
                  aria-valuemax={2}
                  aria-valuenow={activeTimeMeta.slot}
                  aria-valuetext={`${activeTimeMeta.labelEn} (${activeTimeMeta.labelUk}) — ${activeCellMeta.tenseName}`}
                  onPointerDown={handlePointerDown}
                  onKeyDown={handleMarkerKeyDown}
                  className={cn(
                    "pointer-events-auto flex touch-none select-none items-center justify-center rounded-full border-2 font-black shadow-md ring-4 transition-transform hover:scale-110",
                    FOCUS_RING_CLASS,
                    isParallelLong ? "h-7 w-7 text-xs" : "h-10 w-10 text-base",
                    markerTone.markerBg,
                    markerTone.markerBorder,
                    markerTone.ring,
                    draggingMarker
                      ? "scale-115 cursor-grabbing shadow-lg"
                      : "cursor-grab",
                  )}
                >
                  {isParallelLong ? "⇄" : isSequence ? "2" : "✕"}
                </button>
              );
            })()}
          </motion.div>

          <div
            className={cn(
              "pointer-events-none absolute top-[292px] z-20 -translate-x-1/2 rounded-md px-2.5 py-0.5 text-[11px] font-bold tracking-wider whitespace-nowrap shadow-xs",
              aspectTime === "present" &&
                (isPerfect ||
                  isInterrupted ||
                  isPointInProgress ||
                  isDurationSpan)
                ? "border border-sky-500/50 bg-sky-500/15 text-sky-700 dark:text-sky-300"
                : "bg-foreground text-background",
            )}
            style={{ left: `${nowPct}%` }}
          >
            {aspectTime === "present" &&
            (isPerfect ||
              isInterrupted ||
              isPointInProgress ||
              isDurationSpan)
              ? timelineLabels.cutoffLabel
              : "NOW"}
          </div>
        </div>
      </div>
    </ChartWorkspaceCard>
  );
}
