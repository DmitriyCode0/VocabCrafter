"use client";

import {
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeft, Link2, Link2Off } from "lucide-react";
import {
  clientXToColumnSlot,
  FOCUS_RING_CLASS,
  getColumnCenterPercent,
  getCrossfadeTransition,
  getSpringTransition,
  HighlightedSegments,
} from "@/components/grammar-charts/shared/chart-motion";
import { ChartWorkspaceCard } from "@/components/grammar-charts/shared/chart-workspace-card";
import { Switch } from "@/components/ui/switch";
import { MARKER_STYLES } from "@/lib/grammar/charts/tagging";
import {
  CONDITIONAL_META,
  CONDITIONAL_POSITIONS,
  resolveConditionalVariantKey,
  sanitizeConditionalSlots,
  splitConditionalSentence,
  type ConditionalPresentMode,
  type ConditionalSentenceTemplate,
  type ConditionalSlot,
} from "@/lib/grammar/charts/topics/conditionals/data";
import type { GrammarChartTopicModuleProps } from "@/lib/grammar/charts/types";
import { cn } from "@/lib/utils";

interface ManualConditionalState {
  forTick: number;
  linked: boolean;
  ifSlot: ConditionalSlot;
  resultSlot: ConditionalSlot;
  presentMode: ConditionalPresentMode;
}

const DEFAULT_CONDITIONAL_STATE: Omit<ManualConditionalState, "forTick"> = {
  linked: true,
  ifSlot: 2,
  resultSlot: 2,
  presentMode: "unreal",
};

export function ConditionalsTopicModule({
  aiResult,
  analysisTick,
  onReset,
  feedbackPanel,
}: GrammarChartTopicModuleProps) {
  const reduceMotion = useReducedMotion();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [draggingMarker, setDraggingMarker] = useState<"if" | "result" | null>(
    null,
  );
  const [manualState, setManualState] = useState<ManualConditionalState | null>(
    null,
  );

  const derivedAiState = useMemo(() => {
    if (
      analysisTick === 0 ||
      !aiResult ||
      aiResult.detectedMode !== "conditionals"
    ) {
      return null;
    }

    const sanitized = sanitizeConditionalSlots(
      aiResult.ifSlot,
      aiResult.resultSlot,
    );
    const customSentence: ConditionalSentenceTemplate | null =
      aiResult.conditionalForms
        ? {
            id: `ai-${analysisTick}`,
            labelUk: aiResult.shortLabelUk || "Речення на дошці",
            isCustom: true,
            forms: aiResult.conditionalForms,
          }
        : null;

    return {
      linked: sanitized.ifSlot === sanitized.resultSlot,
      ifSlot: sanitized.ifSlot,
      resultSlot: sanitized.resultSlot,
      presentMode: aiResult.presentMode,
      customSentence,
    };
  }, [aiResult, analysisTick]);

  const activeManualState =
    manualState && manualState.forTick === analysisTick ? manualState : null;

  const condLinked =
    activeManualState?.linked ??
    derivedAiState?.linked ??
    DEFAULT_CONDITIONAL_STATE.linked;
  const condIfSlot =
    activeManualState?.ifSlot ??
    derivedAiState?.ifSlot ??
    DEFAULT_CONDITIONAL_STATE.ifSlot;
  const condResultSlot =
    activeManualState?.resultSlot ??
    derivedAiState?.resultSlot ??
    DEFAULT_CONDITIONAL_STATE.resultSlot;
  const condPresentMode =
    activeManualState?.presentMode ??
    derivedAiState?.presentMode ??
    DEFAULT_CONDITIONAL_STATE.presentMode;
  const customCondSentence = derivedAiState?.customSentence ?? null;

  const activeCondKey = resolveConditionalVariantKey(
    condIfSlot,
    condResultSlot,
    condPresentMode,
  );
  const activeCondMeta = CONDITIONAL_META[activeCondKey];
  const activeCondTagged = customCondSentence?.forms[activeCondKey] ?? null;
  const activeCondParts = activeCondTagged
    ? splitConditionalSentence(activeCondTagged)
    : null;

  const condIfPct = getColumnCenterPercent(condIfSlot);
  const condResultPct = getColumnCenterPercent(condResultSlot);
  const condMaxSlot: ConditionalSlot = condLinked ? 2 : 1;
  const condIfPosMeta = CONDITIONAL_POSITIONS[condIfSlot];
  const condResultPosMeta = CONDITIONAL_POSITIONS[condResultSlot];

  const condIfSpring = getSpringTransition(
    draggingMarker === "if",
    reduceMotion,
  );
  const condResultSpring = getSpringTransition(
    draggingMarker === "result",
    reduceMotion,
  );
  const condConnectorSpring = getSpringTransition(
    draggingMarker !== null,
    reduceMotion,
  );

  function updateManualState(
    updater: (
      current: Omit<ManualConditionalState, "forTick">,
    ) => Omit<ManualConditionalState, "forTick">,
  ) {
    setManualState((prev) => {
      const base =
        prev && prev.forTick === analysisTick
          ? prev
          : {
              linked: condLinked,
              ifSlot: condIfSlot,
              resultSlot: condResultSlot,
              presentMode: condPresentMode,
            };
      return {
        forTick: analysisTick,
        ...updater(base),
      };
    });
  }

  function setCondPositions(marker: "if" | "result", slot: ConditionalSlot) {
    updateManualState((curr) => {
      if (curr.linked) {
        return { ...curr, ifSlot: slot, resultSlot: slot };
      }
      const mixedSafeSlot = (slot === 2 ? 1 : slot) as 0 | 1;
      return marker === "if"
        ? { ...curr, ifSlot: mixedSafeSlot }
        : { ...curr, resultSlot: mixedSafeSlot };
    });
  }

  function handlePointerDown(
    marker: "if" | "result",
    event: PointerEvent<HTMLButtonElement>,
  ) {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    setDraggingMarker(marker);
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!draggingMarker || !trackRef.current) return;
    const rect = trackRef.current.getBoundingClientRect();
    const rawSlot = clientXToColumnSlot(event.clientX, rect);
    const nextSlot = condLinked
      ? rawSlot
      : ((rawSlot === 2 ? 1 : rawSlot) as ConditionalSlot);
    setCondPositions(draggingMarker, nextSlot);
  }

  function handleMarkerKeyDown(
    marker: "if" | "result",
    currentSlot: ConditionalSlot,
    event: KeyboardEvent<HTMLButtonElement>,
  ) {
    const maxSlot = condLinked ? 2 : 1;
    let nextSlot: ConditionalSlot | null = null;
    if (event.key === "ArrowLeft") {
      nextSlot = Math.max(0, currentSlot - 1) as ConditionalSlot;
    } else if (event.key === "ArrowRight") {
      nextSlot = Math.min(maxSlot, currentSlot + 1) as ConditionalSlot;
    } else if (event.key === "Home") {
      nextSlot = 0;
    } else if (event.key === "End") {
      nextSlot = maxSlot as ConditionalSlot;
    }
    if (nextSlot !== null) {
      event.preventDefault();
      setCondPositions(marker, nextSlot);
    }
  }

  const leftSummary = (
    <>
      <div
        aria-label="Режим умовних речень"
        className="flex h-full min-h-0 flex-col rounded-xl border border-border/60 bg-background/45 px-3.5 py-2.5 text-left"
      >
        <div className="mb-2 flex min-h-[18px] shrink-0 items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            Режим умови
          </span>
        </div>
        <div className="flex min-h-0 flex-1 flex-col justify-center gap-2 overflow-y-auto">
          <label className="flex w-fit cursor-pointer items-center gap-2 rounded-lg border border-border/70 bg-background/50 px-3 py-1.5 text-xs font-medium">
            {condLinked ? (
              <Link2 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            ) : (
              <Link2Off
                className="h-3.5 w-3.5 text-amber-400"
                aria-hidden="true"
              />
            )}
            <span>
              {condLinked ? "Чисті (1 · 2 · 3)" : "Міксовані (2 ↔ 3)"}
            </span>
            <Switch
              checked={condLinked}
              onCheckedChange={(checked) => {
                updateManualState((curr) => {
                  if (checked) {
                    if (curr.ifSlot === 2 || curr.resultSlot === 2) {
                      return {
                        ...curr,
                        linked: true,
                        ifSlot: 2,
                        resultSlot: 2,
                      };
                    }
                    return {
                      ...curr,
                      linked: true,
                      resultSlot: curr.ifSlot,
                    };
                  }
                  return {
                    ...curr,
                    linked: false,
                    ifSlot: 0,
                    resultSlot: 1,
                  };
                });
              }}
            />
          </label>

          {condIfSlot === 1 && condResultSlot === 1 ? (
            <div
              role="group"
              aria-label="Тип умови для позиції 2"
              className="inline-flex w-fit rounded-lg border border-border/70 bg-background/50 p-0.5 text-xs"
            >
              <button
                type="button"
                aria-pressed={condPresentMode === "unreal"}
                onClick={() =>
                  updateManualState((curr) => ({
                    ...curr,
                    presentMode: "unreal",
                  }))
                }
                className={cn(
                  "rounded-md px-2.5 py-1 font-medium transition-colors",
                  FOCUS_RING_CLASS,
                  condPresentMode === "unreal"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                Нереальна (2nd)
              </button>
              <button
                type="button"
                aria-pressed={condPresentMode === "zero"}
                onClick={() =>
                  updateManualState((curr) => ({
                    ...curr,
                    presentMode: "zero",
                  }))
                }
                className={cn(
                  "rounded-md px-2.5 py-1 font-medium transition-colors",
                  FOCUS_RING_CLASS,
                  condPresentMode === "zero"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                Реальний факт (Zero)
              </button>
            </div>
          ) : null}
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
        </div>
        <div className="flex min-h-0 w-full flex-1 overflow-y-auto">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={`cond-uses-${activeCondKey}`}
              initial={reduceMotion ? false : { opacity: 0, y: 3 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, y: -3 }}
              transition={getCrossfadeTransition(reduceMotion)}
              className="my-auto flex w-full flex-col items-center justify-center gap-2"
            >
              <p className="text-xs leading-snug text-foreground/90 sm:text-sm">
                {activeCondMeta.explanationUk}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                <span
                  className={cn(
                    "rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                    MARKER_STYLES.amber.badge,
                  )}
                >
                  IF · {activeCondMeta.ifClauseTense}
                </span>
                <span
                  className={cn(
                    "rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                    MARKER_STYLES.emerald.badge,
                  )}
                >
                  RESULT · {activeCondMeta.resultClauseTense}
                </span>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </>
  );

  return (
    <ChartWorkspaceCard
      title={activeCondMeta.nameUk}
      structureFormula={activeCondMeta.formula}
      onReset={onReset}
      leftSummary={leftSummary}
      feedbackPanel={feedbackPanel}
    >
      <div className="space-y-4">
        <div
          ref={trackRef}
          onPointerMove={handlePointerMove}
          onPointerUp={() => setDraggingMarker(null)}
          onPointerCancel={() => setDraggingMarker(null)}
          className="relative h-[364px] w-full select-none overflow-hidden rounded-xl border border-border/70 bg-background/55"
        >
          <div className="pointer-events-none absolute inset-0 grid grid-cols-3 divide-x divide-border/40">
            {CONDITIONAL_POSITIONS.map((pos) => {
              const isFutureDisabled = !condLinked && pos.slot === 2;
              const isActiveCol =
                !isFutureDisabled &&
                (condIfSlot === pos.slot || condResultSlot === pos.slot);
              return (
                <div
                  key={pos.slot}
                  className={cn(
                    "flex flex-col items-center px-2 pt-2.5 text-center transition-colors",
                    isActiveCol && "bg-primary/[0.04]",
                    isFutureDisabled && "bg-muted/20 opacity-40",
                  )}
                >
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-muted text-xs font-bold text-foreground">
                      {pos.numberLabel}
                    </span>
                    <span className="text-xs font-semibold text-foreground sm:text-sm">
                      {pos.situationLabelUk}
                    </span>
                  </div>
                  {isFutureDisabled ? (
                    <span className="mt-0.5 text-[11px] text-muted-foreground">
                      лише чистий 1st
                    </span>
                  ) : null}
                </div>
              );
            })}
          </div>

          <svg
            viewBox="0 0 1000 364"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            <motion.path
              animate={{
                d: `M ${condIfPct * 10} 152 C ${condIfPct * 10} 226, ${condResultPct * 10} 226, ${condResultPct * 10} 300`,
              }}
              transition={condConnectorSpring}
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeDasharray="5 5"
              className="text-primary/35"
            />
          </svg>

          {/* IF track */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-[5%] top-[152px] h-0.5 -translate-y-1/2 bg-border"
          />
          <span
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute left-3 top-[152px] -translate-y-1/2 rounded border px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wider",
              MARKER_STYLES.amber.badge,
            )}
          >
            IF
          </span>

          {CONDITIONAL_POSITIONS.map((pos) => {
            const pct = getColumnCenterPercent(pos.slot);
            const isDisabled = !condLinked && pos.slot === 2;
            const isZero =
              pos.slot === 1 &&
              condIfSlot === 1 &&
              condResultSlot === 1 &&
              condPresentMode === "zero";
            return (
              <button
                key={`if-tick-${pos.slot}`}
                type="button"
                disabled={isDisabled}
                aria-pressed={condIfSlot === pos.slot}
                onClick={() => setCondPositions("if", pos.slot)}
                className={cn(
                  "group/tick absolute top-[152px] -translate-x-1/2 -translate-y-1/2 rounded-lg px-5 py-3.5 transition-opacity",
                  FOCUS_RING_CLASS,
                  isDisabled && "pointer-events-none opacity-35",
                )}
                style={{ left: `${pct}%` }}
                aria-label={`Умова IF: ${pos.situationLabelUk}`}
              >
                <span className="mx-auto block h-3 w-0.5 rounded-full bg-border group-hover/tick:bg-amber-400" />
                <span className="mt-10 block whitespace-nowrap text-[11px] font-medium text-muted-foreground/85 group-hover/tick:text-foreground">
                  {isZero ? "Present Simple" : pos.ifShortFormula}
                </span>
              </button>
            );
          })}

          <motion.div
            initial={false}
            animate={{ x: `${condIfPct - 50}%` }}
            transition={condIfSpring}
            className="pointer-events-none absolute inset-x-0 top-[62px] z-10 flex justify-center will-change-transform"
          >
            <div className="w-max max-w-[29%] rounded-xl border border-amber-500/35 bg-card/95 px-3 py-2 text-center shadow-xs backdrop-blur-xs sm:max-w-[30%]">
              <div className="flex items-center justify-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-300">
                <span>IF · {activeCondMeta.ifClauseTense}</span>
                {activeCondMeta.ifBackshifted ? (
                  <span className="inline-flex items-center gap-0.5 font-semibold opacity-85">
                    <ArrowLeft className="h-3 w-3" aria-hidden="true" />
                    backshift
                  </span>
                ) : null}
              </div>
              {activeCondParts ? (
                <p className="mt-0.5 text-xs leading-snug font-medium text-foreground sm:text-sm">
                  <HighlightedSegments
                    segments={activeCondParts.ifPart.segments}
                    badgeClassName="py-0"
                  />
                </p>
              ) : null}
            </div>
          </motion.div>

          <motion.div
            initial={false}
            animate={{ x: `${condIfPct - 50}%` }}
            transition={condIfSpring}
            className="pointer-events-none absolute inset-x-0 top-[152px] z-20 flex -translate-y-1/2 justify-center will-change-transform"
          >
            <button
              type="button"
              role="slider"
              aria-label="Позиція умови IF на лінії часу"
              aria-valuemin={0}
              aria-valuemax={condMaxSlot}
              aria-valuenow={condIfSlot}
              aria-valuetext={`${condIfPosMeta.situationLabelUk} — IF: ${activeCondMeta.ifClauseTense}`}
              onPointerDown={(event) => handlePointerDown("if", event)}
              onKeyDown={(event) => handleMarkerKeyDown("if", condIfSlot, event)}
              className={cn(
                "pointer-events-auto flex h-9 w-9 touch-none select-none items-center justify-center rounded-full border-2 text-base font-black shadow-md ring-4 transition-transform hover:scale-110",
                FOCUS_RING_CLASS,
                MARKER_STYLES.amber.markerBg,
                MARKER_STYLES.amber.markerBorder,
                MARKER_STYLES.amber.ring,
                draggingMarker === "if"
                  ? "scale-115 cursor-grabbing shadow-lg"
                  : "cursor-grab",
              )}
            >
              ✕
            </button>
          </motion.div>

          {/* RESULT track */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-[5%] top-[300px] h-0.5 -translate-y-1/2 bg-border"
          />
          <span
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute left-3 top-[300px] -translate-y-1/2 rounded border px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wider",
              MARKER_STYLES.emerald.badge,
            )}
          >
            RESULT
          </span>

          {CONDITIONAL_POSITIONS.map((pos) => {
            const pct = getColumnCenterPercent(pos.slot);
            const isDisabled = !condLinked && pos.slot === 2;
            const isZero =
              pos.slot === 1 &&
              condIfSlot === 1 &&
              condResultSlot === 1 &&
              condPresentMode === "zero";
            return (
              <button
                key={`res-tick-${pos.slot}`}
                type="button"
                disabled={isDisabled}
                aria-pressed={condResultSlot === pos.slot}
                onClick={() => setCondPositions("result", pos.slot)}
                className={cn(
                  "group/tick absolute top-[300px] -translate-x-1/2 -translate-y-1/2 rounded-lg px-5 py-3.5 transition-opacity",
                  FOCUS_RING_CLASS,
                  isDisabled && "pointer-events-none opacity-35",
                )}
                style={{ left: `${pct}%` }}
                aria-label={`Результат RESULT: ${pos.situationLabelUk}`}
              >
                <span className="mx-auto block h-3 w-0.5 rounded-full bg-border group-hover/tick:bg-emerald-400" />
                <span className="mt-10 block whitespace-nowrap text-[11px] font-medium text-muted-foreground/85 group-hover/tick:text-foreground">
                  {isZero ? "Present Simple" : pos.resultShortFormula}
                </span>
              </button>
            );
          })}

          <motion.div
            initial={false}
            animate={{ x: `${condResultPct - 50}%` }}
            transition={condResultSpring}
            className="pointer-events-none absolute inset-x-0 top-[212px] z-10 flex justify-center will-change-transform"
          >
            <div className="w-max max-w-[29%] rounded-xl border border-emerald-500/35 bg-card/95 px-3 py-2 text-center shadow-xs backdrop-blur-xs sm:max-w-[30%]">
              <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-300">
                RESULT · {activeCondMeta.resultClauseTense}
              </div>
              {activeCondParts && activeCondParts.resultPart.plainText ? (
                <p className="mt-0.5 text-xs leading-snug font-medium text-foreground sm:text-sm">
                  <HighlightedSegments
                    segments={activeCondParts.resultPart.segments}
                    badgeClassName="py-0"
                  />
                </p>
              ) : null}
            </div>
          </motion.div>

          <motion.div
            initial={false}
            animate={{ x: `${condResultPct - 50}%` }}
            transition={condResultSpring}
            className="pointer-events-none absolute inset-x-0 top-[300px] z-20 flex -translate-y-1/2 justify-center will-change-transform"
          >
            <button
              type="button"
              role="slider"
              aria-label="Позиція результату RESULT на лінії часу"
              aria-valuemin={0}
              aria-valuemax={condMaxSlot}
              aria-valuenow={condResultSlot}
              aria-valuetext={`${condResultPosMeta.situationLabelUk} — RESULT: ${activeCondMeta.resultClauseTense}`}
              onPointerDown={(event) => handlePointerDown("result", event)}
              onKeyDown={(event) =>
                handleMarkerKeyDown("result", condResultSlot, event)
              }
              className={cn(
                "pointer-events-auto flex h-9 w-9 touch-none select-none items-center justify-center rounded-full border-2 text-base font-black shadow-md ring-4 transition-transform hover:scale-110",
                FOCUS_RING_CLASS,
                MARKER_STYLES.emerald.markerBg,
                MARKER_STYLES.emerald.markerBorder,
                MARKER_STYLES.emerald.ring,
                draggingMarker === "result"
                  ? "scale-115 cursor-grabbing shadow-lg"
                  : "cursor-grab",
              )}
            >
              ✕
            </button>
          </motion.div>
        </div>
      </div>
    </ChartWorkspaceCard>
  );
}
