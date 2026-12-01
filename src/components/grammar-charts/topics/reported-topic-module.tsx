"use client";

import {
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, Check, X } from "lucide-react";
import {
  FOCUS_RING_CLASS,
  FOCUS_RING_INSET_CLASS,
  getColumnCenterPercent,
  getCrossfadeTransition,
  getSpringTransition,
  HighlightedSegments,
} from "@/components/grammar-charts/shared/chart-motion";
import { ChartWorkspaceCard } from "@/components/grammar-charts/shared/chart-workspace-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MARKER_STYLES, parseTaggedSentence } from "@/lib/grammar/charts/tagging";
import {
  REPORTED_CATEGORIES,
  REPORTED_PRESETS,
  REPORTED_TIME_COLUMNS,
  resolveActiveReportedComponents,
  resolveActiveReportedExpressions,
  type ReportedCategory,
  type ReportedFormEntry,
  type ReportedPerspective,
  type ReportedSentenceTemplate,
} from "@/lib/grammar/charts/topics/reported/data";
import type { GrammarChartTopicModuleProps } from "@/lib/grammar/charts/types";
import { cn } from "@/lib/utils";

const INITIAL_PRESET_IDS: Record<ReportedCategory, string> = {
  statement: "rep-pres-simple",
  yes_no_question: "rep-q-yn-pres",
  wh_question: "rep-q-wh-past",
  imperative: "rep-imp-positive",
};

interface ManualReportedState {
  forTick: number;
  category: ReportedCategory;
  perspective: ReportedPerspective;
  selectedPresetIds: Record<ReportedCategory, string>;
  clearCustomSentence: boolean;
}

export function ReportedTopicModule({
  aiResult,
  analysisTick,
  onReset,
  feedbackPanel,
}: GrammarChartTopicModuleProps) {
  const reduceMotion = useReducedMotion();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [draggingMarker, setDraggingMarker] = useState(false);
  const [manualState, setManualState] = useState<ManualReportedState | null>(
    null,
  );

  const derivedAiState = useMemo(() => {
    if (
      analysisTick === 0 ||
      !aiResult ||
      aiResult.detectedMode !== "reported"
    ) {
      return null;
    }

    const customSentence: ReportedSentenceTemplate | null =
      aiResult.reportedForms
        ? {
            id: `ai-${analysisTick}`,
            labelUk: aiResult.shortLabelUk || "Речення на дошці",
            forms: aiResult.reportedForms,
          }
        : null;

    return {
      category: aiResult.reportedCategory ?? ("statement" as ReportedCategory),
      perspective: "reported" as ReportedPerspective,
      customSentence,
    };
  }, [aiResult, analysisTick]);

  const activeManualState =
    manualState && manualState.forTick === analysisTick ? manualState : null;

  const reportedCategory =
    activeManualState?.category ?? derivedAiState?.category ?? "statement";
  const reportedPerspective =
    activeManualState?.perspective ??
    derivedAiState?.perspective ??
    "reported";
  const selectedPresetIds =
    activeManualState?.selectedPresetIds ?? INITIAL_PRESET_IDS;
  const customReportedSentence = activeManualState?.clearCustomSentence
    ? null
    : (derivedAiState?.customSentence ?? null);

  const activeCategoryMeta =
    REPORTED_CATEGORIES.find((item) => item.key === reportedCategory) ??
    REPORTED_CATEGORIES[0];
  const categoryPresets = REPORTED_PRESETS.filter(
    (preset) => preset.category === reportedCategory,
  );
  const activePreset =
    categoryPresets.find(
      (preset) => preset.id === selectedPresetIds[reportedCategory],
    ) ?? categoryPresets[0];
  const activeEntry: ReportedFormEntry = customReportedSentence
    ? customReportedSentence.forms[reportedCategory]
    : activePreset;

  const directParsed = parseTaggedSentence(
    activeEntry.directTagged,
    "emerald",
    "sky",
    "amber",
  );
  const reportedParsed = parseTaggedSentence(
    activeEntry.reportedTagged,
    "emerald",
    "sky",
    "amber",
  );
  const resolvedExpressions = resolveActiveReportedExpressions(
    directParsed.plainText,
    reportedParsed.plainText,
  );
  const hasPerspectiveTokens =
    resolvedExpressions.some((item) => item.isActive) ||
    reportedParsed.segments.some((segment) => segment.color === "sky");
  const resolvedComponents = resolveActiveReportedComponents({
    category: reportedCategory,
    hasBackshift: activeEntry.hasBackshift,
    hasPerspectiveShift: hasPerspectiveTokens,
  });

  const reportedSpring = getSpringTransition(draggingMarker, reduceMotion);
  const directPct = getColumnCenterPercent(activeEntry.directSlot);
  const targetPct = getColumnCenterPercent(activeEntry.reportedSlot);
  const activeSlot =
    reportedPerspective === "direct"
      ? activeEntry.directSlot
      : activeEntry.reportedSlot;
  const markerPct = getColumnCenterPercent(activeSlot);

  function updateManualState(
    updater: (
      curr: Omit<ManualReportedState, "forTick">,
    ) => Omit<ManualReportedState, "forTick">,
  ) {
    setManualState((prev) => {
      const base: Omit<ManualReportedState, "forTick"> =
        prev && prev.forTick === analysisTick
          ? prev
          : {
              category: reportedCategory,
              perspective: reportedPerspective,
              selectedPresetIds,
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
    if (activeEntry.directSlot === activeEntry.reportedSlot) return;
    const rect = trackRef.current.getBoundingClientRect();
    const ratio = Math.min(
      1,
      Math.max(0, (event.clientX - rect.left) / Math.max(1, rect.width)),
    );
    const directDist = Math.abs(
      ratio - getColumnCenterPercent(activeEntry.directSlot) / 100,
    );
    const reportedDist = Math.abs(
      ratio - getColumnCenterPercent(activeEntry.reportedSlot) / 100,
    );
    updateManualState((curr) => ({
      ...curr,
      perspective: reportedDist <= directDist ? "reported" : "direct",
    }));
  }

  function handleMarkerKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "ArrowLeft" || event.key === "Home") {
      event.preventDefault();
      updateManualState((curr) => ({ ...curr, perspective: "reported" }));
    } else if (event.key === "ArrowRight" || event.key === "End") {
      event.preventDefault();
      updateManualState((curr) => ({ ...curr, perspective: "direct" }));
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      updateManualState((curr) => ({
        ...curr,
        perspective: curr.perspective === "reported" ? "direct" : "reported",
      }));
    }
  }

  const leftSummary = (
    <div
      role="group"
      aria-label="Вибір типу непрямої мови"
      className="grid h-full min-h-0 grid-cols-1 gap-2.5 sm:grid-cols-2 lg:col-span-2"
    >
      {REPORTED_CATEGORIES.map((cat) => {
        const isSelected = reportedCategory === cat.key;
        return (
          <button
            key={cat.key}
            type="button"
            onClick={() =>
              updateManualState((curr) => ({
                ...curr,
                category: cat.key,
                perspective: "reported",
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
                layoutId="reported-active-ring"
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
                {cat.title}
              </span>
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
            <span className="relative z-10 text-xs leading-snug text-muted-foreground">
              {cat.explanationUk}
            </span>
          </button>
        );
      })}
    </div>
  );

  return (
    <ChartWorkspaceCard
      title={activeCategoryMeta.headerTitleUk}
      structureFormula={activeCategoryMeta.formula}
      onReset={onReset}
      leftSummary={leftSummary}
      feedbackPanel={feedbackPanel}
    >
      <div className="space-y-4">
        <div className="flex min-h-[38px] flex-wrap items-center justify-between gap-2 rounded-xl border border-border/60 bg-background/40 px-3 py-1.5">
          {customReportedSentence ? (
            <>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <Badge
                  variant="secondary"
                  className="border border-primary/30 bg-primary/10 text-primary"
                >
                  {customReportedSentence.labelUk}
                </Badge>
                <span className="text-muted-foreground">
                  Ваше речення адаптовано під 4 типи непрямої мови
                </span>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() =>
                  updateManualState((curr) => ({
                    ...curr,
                    clearCustomSentence: true,
                  }))
                }
                className="h-7 px-2.5 text-xs text-muted-foreground hover:text-foreground"
              >
                <X className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                Повернути табличні приклади
              </Button>
            </>
          ) : (
            <div
              role="group"
              aria-label="Приклади правил перетворення"
              className="flex flex-wrap items-center gap-1.5"
            >
              {categoryPresets.map((preset) => {
                const isPresetActive = activePreset.id === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={isPresetActive}
                    onClick={() =>
                      updateManualState((curr) => ({
                        ...curr,
                        selectedPresetIds: {
                          ...curr.selectedPresetIds,
                          [reportedCategory]: preset.id,
                        },
                        perspective: "reported",
                      }))
                    }
                    className={cn(
                      "rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors",
                      FOCUS_RING_CLASS,
                      isPresetActive
                        ? "border-primary bg-primary text-primary-foreground shadow-xs"
                        : "border-border/60 bg-card/70 text-muted-foreground hover:border-border hover:text-foreground",
                    )}
                  >
                    {preset.pillLabel}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="space-y-3 rounded-xl border border-border/70 bg-background/55 p-4">
          <div className="grid min-h-[116px] gap-3 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:items-stretch">
            <button
              type="button"
              aria-pressed={reportedPerspective === "direct"}
              onClick={() =>
                updateManualState((curr) => ({
                  ...curr,
                  perspective: "direct",
                }))
              }
              className={cn(
                "flex flex-col items-start justify-between gap-2 rounded-xl border p-3.5 text-left transition-all",
                FOCUS_RING_CLASS,
                reportedPerspective === "direct"
                  ? "border-sky-500/60 bg-sky-500/[0.08] ring-1 ring-sky-400/40"
                  : "border-border/70 bg-card/75 hover:border-border",
              )}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  1. Пряма мова (Direct)
                </span>
                <span
                  className={cn(
                    "rounded-md border px-2 py-0.5 text-[10px] font-bold tracking-wider",
                    MARKER_STYLES.sky.badge,
                  )}
                >
                  {activeEntry.directBadge}
                </span>
              </div>
              <p className="text-sm font-medium leading-relaxed text-foreground sm:text-base">
                <HighlightedSegments
                  segments={directParsed.segments}
                  badgeClassName="py-0"
                />
              </p>
            </button>

            <div className="flex flex-col items-center justify-center gap-1 px-1 text-center">
              <div className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-primary/35 bg-primary/10 text-primary">
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </div>
              <span className="max-w-[155px] rounded-full border border-border/60 bg-card/85 px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground">
                {activeEntry.bridgeLabelUk}
              </span>
            </div>

            <button
              type="button"
              aria-pressed={reportedPerspective === "reported"}
              onClick={() =>
                updateManualState((curr) => ({
                  ...curr,
                  perspective: "reported",
                }))
              }
              className={cn(
                "flex flex-col items-start justify-between gap-2 rounded-xl border p-3.5 text-left transition-all",
                FOCUS_RING_CLASS,
                reportedPerspective === "reported"
                  ? "border-emerald-500/60 bg-emerald-500/[0.08] ring-1 ring-emerald-400/40"
                  : "border-border/70 bg-card/75 hover:border-border",
              )}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  2. Непряма мова (Reported)
                </span>
                <span
                  className={cn(
                    "rounded-md border px-2 py-0.5 text-[10px] font-bold tracking-wider",
                    MARKER_STYLES.emerald.badge,
                  )}
                >
                  {activeEntry.reportedBadge}
                </span>
              </div>
              <p className="text-sm font-medium leading-relaxed text-foreground sm:text-base">
                <HighlightedSegments
                  segments={reportedParsed.segments}
                  badgeClassName="py-0"
                />
              </p>
            </button>
          </div>

          {/* Backshift Timeline */}
          <div
            ref={trackRef}
            onPointerMove={handlePointerMove}
            onPointerUp={() => setDraggingMarker(false)}
            onPointerCancel={() => setDraggingMarker(false)}
            className="relative h-[138px] w-full select-none overflow-hidden rounded-xl border border-border/70 bg-card/45"
          >
            <div className="absolute inset-0 grid grid-cols-3 divide-x divide-border/40">
              {REPORTED_TIME_COLUMNS.map((col) => {
                const isDirectHere = activeEntry.directSlot === col.slot;
                const isReportedHere = activeEntry.reportedSlot === col.slot;
                const isInteractive = isDirectHere || isReportedHere;
                const isColFocused = activeSlot === col.slot;

                return (
                  <button
                    key={col.slot}
                    type="button"
                    disabled={!isInteractive}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => {
                      if (isDirectHere && isReportedHere) {
                        updateManualState((curr) => ({
                          ...curr,
                          perspective:
                            curr.perspective === "direct"
                              ? "reported"
                              : "direct",
                        }));
                      } else if (isReportedHere) {
                        updateManualState((curr) => ({
                          ...curr,
                          perspective: "reported",
                        }));
                      } else if (isDirectHere) {
                        updateManualState((curr) => ({
                          ...curr,
                          perspective: "direct",
                        }));
                      }
                    }}
                    className={cn(
                      "flex h-full flex-col items-center pt-2.5 text-center transition-colors",
                      FOCUS_RING_INSET_CLASS,
                      isColFocused
                        ? "bg-primary/[0.05]"
                        : isInteractive
                          ? "hover:bg-muted/20"
                          : "opacity-55",
                    )}
                  >
                    <span
                      className={cn(
                        "px-2 text-[11px] font-bold tracking-tight sm:text-xs",
                        isColFocused ? "text-primary" : "text-muted-foreground",
                      )}
                    >
                      {col.labelUk}
                    </span>
                  </button>
                );
              })}
            </div>

            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-[6%] top-[90px] z-10 h-0.5 -translate-y-1/2 bg-border"
            />

            {REPORTED_TIME_COLUMNS.map((col) => (
              <span
                key={`rep-tick-${col.slot}`}
                aria-hidden="true"
                className="pointer-events-none absolute top-[90px] z-10 block h-3 w-0.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-border"
                style={{ left: `${getColumnCenterPercent(col.slot)}%` }}
              />
            ))}

            {activeEntry.directSlot !== activeEntry.reportedSlot ? (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-[90px] z-10 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
                style={{ left: `${directPct}%` }}
              >
                <span className="h-6 w-6 rounded-full border-2 border-dashed border-sky-400/70 bg-sky-500/10" />
              </div>
            ) : null}

            <AnimatePresence initial={false}>
              {activeEntry.hasBackshift &&
              activeEntry.directSlot !== activeEntry.reportedSlot ? (
                <motion.div
                  key={`rep-curve-${activeEntry.directSlot}-${activeEntry.reportedSlot}`}
                  initial={reduceMotion ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={reduceMotion ? undefined : { opacity: 0 }}
                  transition={getCrossfadeTransition(reduceMotion)}
                  aria-hidden="true"
                  className="pointer-events-none absolute top-[40px] z-10 h-[50px]"
                  style={{
                    left: `${Math.min(directPct, targetPct)}%`,
                    width: `${Math.abs(directPct - targetPct)}%`,
                  }}
                >
                  <svg
                    viewBox="0 0 200 50"
                    preserveAspectRatio="none"
                    className="h-full w-full overflow-visible"
                  >
                    <defs>
                      <marker
                        id="reported-backshift-arrow"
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
                      d="M 196 42 Q 100 -4 6 42"
                      fill="none"
                      stroke="#34d399"
                      strokeWidth="2.5"
                      strokeDasharray="6 4"
                      vectorEffect="non-scaling-stroke"
                      markerEnd="url(#reported-backshift-arrow)"
                    />
                  </svg>
                  <div className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2 rounded-full border border-emerald-500/40 bg-card/95 px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap text-emerald-700 shadow-xs dark:text-emerald-300">
                    ← Backshift (крок назад)
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="rep-static-note"
                  initial={reduceMotion ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={reduceMotion ? undefined : { opacity: 0 }}
                  transition={getCrossfadeTransition(reduceMotion)}
                  className="pointer-events-none absolute inset-x-0 top-[42px] z-10 flex justify-center"
                >
                  <span className="rounded-full border border-border/70 bg-card/90 px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground shadow-xs">
                    Час дієслова не зсувається
                  </span>
                </motion.div>
              )}
            </AnimatePresence>

            <motion.div
              initial={false}
              animate={{ x: `${markerPct - 50}%` }}
              transition={reportedSpring}
              className="pointer-events-none absolute inset-x-0 top-[90px] z-20 flex -translate-y-1/2 justify-center will-change-transform"
            >
              <button
                type="button"
                role="slider"
                aria-label="Перспектива: пряма чи непряма мова"
                aria-valuemin={0}
                aria-valuemax={2}
                aria-valuenow={activeSlot}
                aria-valuetext={
                  reportedPerspective === "direct"
                    ? "Пряма мова (Direct Speech)"
                    : "Непряма мова (Reported Speech)"
                }
                onPointerDown={handlePointerDown}
                onKeyDown={handleMarkerKeyDown}
                className={cn(
                  "pointer-events-auto flex h-9 w-9 touch-none select-none items-center justify-center rounded-full border-2 text-base font-black shadow-md ring-4 transition-transform hover:scale-110",
                  FOCUS_RING_CLASS,
                  reportedPerspective === "direct"
                    ? cn(
                        MARKER_STYLES.sky.markerBg,
                        MARKER_STYLES.sky.markerBorder,
                        MARKER_STYLES.sky.ring,
                      )
                    : cn(
                        MARKER_STYLES.emerald.markerBg,
                        MARKER_STYLES.emerald.markerBorder,
                        MARKER_STYLES.emerald.ring,
                      ),
                  draggingMarker
                    ? "scale-115 cursor-grabbing shadow-lg"
                    : "cursor-grab",
                )}
              >
                ✕
              </button>
            </motion.div>

            <div className="pointer-events-none absolute inset-x-0 bottom-2 flex justify-around text-[10px] font-semibold text-muted-foreground/85">
              <span>Давніший факт (had + V3)</span>
              <span>Момент переказу (said / asked)</span>
              <span>Озвучення вживу (&quot;Direct&quot;)</span>
            </div>
          </div>

          <div
            aria-label="Активні компоненти перетворення"
            className="flex flex-wrap items-center justify-center gap-1.5 pt-0.5"
          >
            {resolvedComponents.map((comp) => {
              const dotColorClass =
                comp.color === "emerald"
                  ? "bg-emerald-400"
                  : comp.color === "amber"
                    ? "bg-amber-400"
                    : "bg-sky-400";
              return (
                <span
                  key={comp.key}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs transition-colors",
                    comp.isActive
                      ? cn(
                          MARKER_STYLES[comp.color].badge,
                          "font-semibold shadow-xs",
                        )
                      : "border-border/60 bg-card/55 font-medium text-muted-foreground opacity-55",
                  )}
                >
                  {comp.isActive ? (
                    <span
                      aria-hidden="true"
                      className={cn("h-1.5 w-1.5 rounded-full", dotColorClass)}
                    />
                  ) : null}
                  {comp.label}
                </span>
              );
            })}
            {resolvedExpressions
              .filter((expr) => expr.isActive)
              .map((expr) => (
                <span
                  key={expr.label}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold shadow-xs",
                    MARKER_STYLES.sky.badge,
                  )}
                >
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full bg-sky-400"
                  />
                  {expr.label}
                </span>
              ))}
          </div>
        </div>
      </div>
    </ChartWorkspaceCard>
  );
}
