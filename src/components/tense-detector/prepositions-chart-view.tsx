"use client";

import { Anchor, Clock, MapPin, RotateCcw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  PREPOSITION_TIERS,
  getPrepositionTierMeta,
  type PrepositionAxisFilter,
  type PrepositionKey,
  type PrepositionRuleItem,
} from "@/lib/grammar/prepositions-chart-data";
import {
  parseTaggedSentence,
  type MarkerColor,
} from "@/lib/grammar/tense-detector-data";
import { cn } from "@/lib/utils";

export interface PrepositionsCustomSpotlight {
  preposition: PrepositionKey;
  axis: "time" | "place" | "both";
  matchedRuleIds?: string[];
  sentenceTagged: string;
  labelUk: string;
  contrastNoteUk?: string | null;
}

interface PrepositionsChartViewProps {
  activeTier: PrepositionKey | null;
  onSelectTier: (tier: PrepositionKey | null) => void;
  axisFilter: PrepositionAxisFilter;
  selectedRuleId: string | null;
  focusedRuleId?: string | null;
  onSelectRule: (rule: PrepositionRuleItem) => void;
  customSpotlight?: PrepositionsCustomSpotlight | null;
  onClearCustomSpotlight?: () => void;
}

const DESKTOP_GRID_COLUMNS =
  "lg:grid-cols-[minmax(220px,1fr)_380px_minmax(220px,1fr)] xl:grid-cols-[minmax(250px,1fr)_480px_minmax(250px,1fr)]";

const ROW_START_CLASSES = ["row-start-1", "row-start-2", "row-start-3"] as const;

const TIER_VISUAL_STYLES: Record<
  PrepositionKey,
  {
    funnelBg: string;
    funnelActiveRing: string;
    mobileWidthClass: string;
    ruleActiveBorder: string;
    pillClass: string;
    markerColor: MarkerColor;
  }
> = {
  in: {
    funnelBg:
      "bg-emerald-600/90 hover:bg-emerald-600 text-white dark:bg-emerald-600/80 dark:hover:bg-emerald-600/95",
    funnelActiveRing: "ring-2 ring-emerald-400/70 shadow-md",
    mobileWidthClass: "w-full",
    ruleActiveBorder:
      "border-emerald-500/50 bg-emerald-500/12 text-foreground shadow-2xs",
    pillClass:
      "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
    markerColor: "emerald",
  },
  on: {
    funnelBg:
      "bg-rose-600/90 hover:bg-rose-600 text-white dark:bg-rose-600/80 dark:hover:bg-rose-600/95",
    funnelActiveRing: "ring-2 ring-rose-400/70 shadow-md",
    mobileWidthClass: "w-[86%]",
    ruleActiveBorder:
      "border-rose-500/50 bg-rose-500/12 text-foreground shadow-2xs",
    pillClass:
      "border-rose-500/40 bg-rose-500/15 text-rose-700 dark:text-rose-300",
    markerColor: "amber",
  },
  at: {
    funnelBg:
      "bg-violet-600/90 hover:bg-violet-600 text-white dark:bg-violet-600/80 dark:hover:bg-violet-600/95",
    funnelActiveRing: "ring-2 ring-violet-400/70 shadow-md",
    mobileWidthClass: "w-[70%]",
    ruleActiveBorder:
      "border-violet-500/50 bg-violet-500/12 text-foreground shadow-2xs",
    pillClass:
      "border-violet-500/40 bg-violet-500/15 text-violet-700 dark:text-violet-300",
    markerColor: "sky",
  },
};

function renderHighlightedPrepositionSentence(
  tagged: string,
  preposition: PrepositionKey,
) {
  const prepColor = TIER_VISUAL_STYLES[preposition].markerColor;
  const parsed = parseTaggedSentence(tagged, prepColor, "sky", "amber");

  return parsed.segments.map((segment, index) => {
    if (!segment.color) {
      return <span key={index}>{segment.text}</span>;
    }

    const isPrepositionToken =
      segment.color === prepColor && segment.text.trim().length <= 4;
    const normalizedToken = segment.text.trim().toLowerCase();
    const tokenPillClass =
      normalizedToken === "in" ||
      normalizedToken === "on" ||
      normalizedToken === "at"
        ? TIER_VISUAL_STYLES[normalizedToken].pillClass
        : TIER_VISUAL_STYLES[preposition].pillClass;

    return (
      <span
        key={index}
        className={cn(
          "mx-0.5 inline-block rounded-md border px-1.5 py-0.5 font-semibold",
          isPrepositionToken
            ? tokenPillClass
            : "border-sky-500/35 bg-sky-500/12 text-sky-700 dark:text-sky-300",
        )}
      >
        {segment.text}
      </span>
    );
  });
}

function RuleRowButton({
  rule,
  isFocused,
  isSelectedPreview,
  isDimmed,
  align,
  onSelect,
}: {
  rule: PrepositionRuleItem;
  isFocused: boolean;
  isSelectedPreview: boolean;
  isDimmed: boolean;
  align: "time" | "place";
  onSelect: (rule: PrepositionRuleItem) => void;
}) {
  const styles = TIER_VISUAL_STYLES[rule.preposition];
  const isAnchor = Boolean(rule.isAnchor);
  const isException = Boolean(rule.isException);

  return (
    <button
      type="button"
      onClick={() => onSelect(rule)}
      className={cn(
        "group flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-1 text-left text-xs transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        isFocused
          ? cn(styles.ruleActiveBorder, "ring-1 ring-current/40 shadow-xs")
          : isDimmed
            ? "border-border/40 bg-background/30 opacity-30 grayscale-[65%] hover:opacity-85 hover:grayscale-0"
            : isAnchor
              ? "border-primary/40 bg-primary/[0.06] text-foreground hover:bg-primary/10"
              : isSelectedPreview
                ? "border-border bg-accent/30 text-foreground"
                : "border-border/55 bg-background/60 hover:border-border hover:bg-accent/35",
      )}
    >
      {align === "time" ? (
        <>
          <span className="inline-flex shrink-0 items-center gap-1.5 font-semibold text-muted-foreground group-hover:text-foreground">
            {isAnchor ? (
              <Anchor
                className="h-3 w-3 shrink-0 text-primary/80"
                aria-hidden="true"
              />
            ) : null}
            <span
              className={cn(
                ((isAnchor && !isDimmed) || isFocused) && "text-foreground",
              )}
            >
              {rule.categoryUk}
            </span>
            {isAnchor ? (
              <span className="rounded border border-primary/25 bg-primary/10 px-1.5 py-0 text-[10px] font-medium text-primary/85">
                Опора
              </span>
            ) : null}
            {isException ? (
              <span className="rounded border border-amber-500/35 bg-amber-500/12 px-1.5 py-0 text-[10px] font-medium text-amber-700 dark:text-amber-300">
                Виключення
              </span>
            ) : null}
          </span>
          <span
            className={cn(
              "mx-1 h-px min-w-[8px] flex-1 border-b border-dotted",
              isFocused ? "border-current/35" : "border-border/70",
            )}
          />
          <span
            className={cn(
              "min-w-0 truncate font-mono text-[11px] group-hover:text-foreground",
              isFocused
                ? "font-semibold text-foreground"
                : "text-muted-foreground",
            )}
          >
            {rule.sampleEn}
          </span>
        </>
      ) : (
        <>
          <span
            className={cn(
              "min-w-0 truncate font-mono text-[11px] group-hover:text-foreground",
              isFocused
                ? "font-semibold text-foreground"
                : "font-medium text-muted-foreground",
            )}
          >
            {rule.sampleEn}
          </span>
          <span
            className={cn(
              "mx-1 h-px min-w-[8px] flex-1 border-b border-dotted",
              isFocused ? "border-current/35" : "border-border/70",
            )}
          />
          <span className="inline-flex shrink-0 items-center gap-1.5 text-right font-semibold text-muted-foreground group-hover:text-foreground">
            {isException ? (
              <span className="rounded border border-amber-500/35 bg-amber-500/12 px-1.5 py-0 text-[10px] font-medium text-amber-700 dark:text-amber-300">
                Виключення
              </span>
            ) : null}
            {isAnchor ? (
              <span className="rounded border border-primary/25 bg-primary/10 px-1.5 py-0 text-[10px] font-medium text-primary/85">
                Опора
              </span>
            ) : null}
            <span
              className={cn(
                ((isAnchor && !isDimmed) || isFocused) && "text-foreground",
              )}
            >
              {rule.categoryUk}
            </span>
            {isAnchor ? (
              <Anchor
                className="h-3 w-3 shrink-0 text-primary/80"
                aria-hidden="true"
              />
            ) : null}
          </span>
        </>
      )}
    </button>
  );
}

export function PrepositionsChartView({
  activeTier,
  onSelectTier,
  axisFilter,
  selectedRuleId,
  focusedRuleId = null,
  onSelectRule,
  customSpotlight,
  onClearCustomSpotlight,
}: PrepositionsChartViewProps) {
  const allRules = PREPOSITION_TIERS.flatMap((tier) => [
    ...tier.timeRules,
    ...tier.placeRules,
  ]);
  const selectedRule =
    allRules.find((rule) => rule.id === selectedRuleId) ??
    getPrepositionTierMeta(activeTier ?? "in").timeRules[0];

  const matchedRuleIdSet = new Set(customSpotlight?.matchedRuleIds ?? []);
  const matchedRules = allRules.filter((rule) => matchedRuleIdSet.has(rule.id));

  const hasAIMatchedRules =
    Boolean(customSpotlight) && matchedRules.length > 0;
  const manualFocusedRule =
    !customSpotlight && focusedRuleId
      ? (allRules.find((rule) => rule.id === focusedRuleId) ?? null)
      : null;
  const isRuleFocusMode = hasAIMatchedRules || manualFocusedRule !== null;
  const focusedRuleIdSet = hasAIMatchedRules
    ? matchedRuleIdSet
    : manualFocusedRule
      ? new Set([manualFocusedRule.id])
      : new Set<string>();

  const focusedTierSet = new Set<PrepositionKey>(
    hasAIMatchedRules
      ? matchedRules.map((rule) => rule.preposition)
      : customSpotlight
        ? [customSpotlight.preposition]
        : manualFocusedRule
          ? [manualFocusedRule.preposition]
          : activeTier !== null
            ? [activeTier]
            : [],
  );
  const hasTierFocus = focusedTierSet.size > 0;

  const isTimeDimmed = hasAIMatchedRules
    ? !matchedRules.some((rule) => rule.axis === "time")
    : customSpotlight
      ? customSpotlight.axis === "place"
      : manualFocusedRule
        ? manualFocusedRule.axis !== "time"
        : axisFilter === "place";
  const isPlaceDimmed = hasAIMatchedRules
    ? !matchedRules.some((rule) => rule.axis === "place")
    : customSpotlight
      ? customSpotlight.axis === "time"
      : manualFocusedRule
        ? manualFocusedRule.axis !== "place"
        : axisFilter === "time";
  const hasAnyFocus = isRuleFocusMode || hasTierFocus || axisFilter !== "all";

  const spotlightPreposition =
    customSpotlight?.preposition ?? selectedRule.preposition;
  const spotlightSentence =
    customSpotlight?.sentenceTagged ?? selectedRule.exampleTagged;

  return (
    <div className="space-y-4">
      {/* Column headers: ЧАС | IN – ON – AT | МІСЦЕ */}
      <div
        className={cn(
          "hidden items-center gap-4 px-1 lg:grid",
          DESKTOP_GRID_COLUMNS,
        )}
      >
        <div
          className={cn(
            "flex items-center justify-between rounded-lg border border-border/60 bg-background/50 px-3 py-2 transition-all",
            isTimeDimmed
              ? "opacity-30 grayscale-[65%]"
              : hasAnyFocus && "border-primary/40 bg-primary/[0.06]",
          )}
        >
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-primary" aria-hidden="true" />
            <span className="text-sm font-bold tracking-wide uppercase">
              Час
            </span>
          </div>
          <span className="text-xs text-muted-foreground">Коли?</span>
        </div>

        <div className="text-center">
          <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
            IN – ON – AT
          </span>
          <p className="text-[11px] text-muted-foreground">
            Натисніть рівень для фокусу
          </p>
        </div>

        <div
          className={cn(
            "flex items-center justify-between rounded-lg border border-border/60 bg-background/50 px-3 py-2 transition-all",
            isPlaceDimmed
              ? "opacity-30 grayscale-[65%]"
              : hasAnyFocus && "border-primary/40 bg-primary/[0.06]",
          )}
        >
          <span className="text-xs text-muted-foreground">Де?</span>
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold tracking-wide uppercase">
              Місце
            </span>
            <MapPin className="h-4 w-4 text-primary" aria-hidden="true" />
          </div>
        </div>
      </div>

      {/* Mobile / Tablet Stacked View */}
      <div className="space-y-2.5 lg:hidden">
        {PREPOSITION_TIERS.map((tier) => {
          const isTierInFocus = hasTierFocus && focusedTierSet.has(tier.key);
          const isTierDimmed = hasTierFocus && !isTierInFocus;
          const visual = TIER_VISUAL_STYLES[tier.key];

          return (
            <div
              key={tier.key}
              className="grid grid-cols-1 gap-3 rounded-xl border border-border/50 bg-background/30 p-2.5"
            >
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={() =>
                    onSelectTier(
                      isTierInFocus &&
                        focusedTierSet.size === 1 &&
                        !isRuleFocusMode
                        ? null
                        : tier.key,
                    )
                  }
                  aria-pressed={isTierInFocus}
                  className={cn(
                    "flex flex-col items-center justify-center rounded-xl px-4 py-2.5 text-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    visual.mobileWidthClass,
                    visual.funnelBg,
                    isTierInFocus &&
                      cn(visual.funnelActiveRing, "brightness-110"),
                    isTierDimmed &&
                      "grayscale opacity-30 hover:grayscale-0 hover:opacity-80",
                  )}
                >
                  <span className="text-[11px] font-medium opacity-90">
                    {tier.tierScopeUk}
                  </span>
                  <span className="text-2xl font-black tracking-wider">
                    {tier.label}
                  </span>
                  <span className="text-[11px] opacity-90">{tier.sizeUk}</span>
                </button>
              </div>

              <div className="flex flex-col justify-center gap-1">
                <div
                  className={cn(
                    "flex items-center gap-1.5 px-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground transition-opacity",
                    (isTierDimmed || isTimeDimmed) && "opacity-40",
                  )}
                >
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  <span>Час</span>
                </div>
                {tier.timeRules.map((rule) => {
                  const isFocused = focusedRuleIdSet.has(rule.id);
                  const isRowDimmed = isRuleFocusMode
                    ? !isFocused
                    : (hasTierFocus && !focusedTierSet.has(rule.preposition)) ||
                      isTimeDimmed;
                  const isSelectedPreview =
                    !hasAnyFocus && selectedRule.id === rule.id;

                  return (
                    <RuleRowButton
                      key={rule.id}
                      rule={rule}
                      isFocused={isFocused}
                      isSelectedPreview={isSelectedPreview}
                      isDimmed={isRowDimmed}
                      align="time"
                      onSelect={onSelectRule}
                    />
                  );
                })}
              </div>

              <div className="flex flex-col justify-center gap-1">
                <div
                  className={cn(
                    "flex items-center gap-1.5 px-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground transition-opacity",
                    (isTierDimmed || isPlaceDimmed) && "opacity-40",
                  )}
                >
                  <MapPin className="h-3 w-3" aria-hidden="true" />
                  <span>Місце</span>
                </div>
                {tier.placeRules.map((rule) => {
                  const isFocused = focusedRuleIdSet.has(rule.id);
                  const isRowDimmed = isRuleFocusMode
                    ? !isFocused
                    : (hasTierFocus && !focusedTierSet.has(rule.preposition)) ||
                      isPlaceDimmed;
                  const isSelectedPreview =
                    !hasAnyFocus && selectedRule.id === rule.id;

                  return (
                    <RuleRowButton
                      key={rule.id}
                      rule={rule}
                      isFocused={isFocused}
                      isSelectedPreview={isSelectedPreview}
                      isDimmed={isRowDimmed}
                      align="place"
                      onSelect={onSelectRule}
                    />
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop Unified Inverted-Triangle View */}
      <div className={cn("hidden lg:grid lg:gap-x-4", DESKTOP_GRID_COLUMNS)}>
        {PREPOSITION_TIERS.map((tier, tierIndex) => {
          const rowClass = ROW_START_CLASSES[tierIndex];

          return (
            <div
              key={`time-${tier.key}`}
              className={cn(
                "col-start-1 flex flex-col justify-center gap-1 py-2",
                rowClass,
                tierIndex > 0 && "border-t border-border/35",
              )}
            >
              {tier.timeRules.map((rule) => {
                const isFocused = focusedRuleIdSet.has(rule.id);
                const isRowDimmed = isRuleFocusMode
                  ? !isFocused
                  : (hasTierFocus && !focusedTierSet.has(rule.preposition)) ||
                    isTimeDimmed;
                const isSelectedPreview =
                  !hasAnyFocus && selectedRule.id === rule.id;

                return (
                  <RuleRowButton
                    key={rule.id}
                    rule={rule}
                    isFocused={isFocused}
                    isSelectedPreview={isSelectedPreview}
                    isDimmed={isRowDimmed}
                    align="time"
                    onSelect={onSelectRule}
                  />
                );
              })}
            </div>
          );
        })}

        {/* Single inverted triangle mask spanning all 3 aligned subgrid rows */}
        <div
          style={{ clipPath: "polygon(0% 0%, 100% 0%, 50% 100%)" }}
          className="col-start-2 row-start-1 row-span-3 grid grid-rows-subgrid overflow-hidden"
        >
          {PREPOSITION_TIERS.map((tier, tierIndex) => {
            const isTierInFocus = hasTierFocus && focusedTierSet.has(tier.key);
            const isTierDimmed = hasTierFocus && !isTierInFocus;
            const visual = TIER_VISUAL_STYLES[tier.key];
            const isBottomTip = tier.key === "at";

            return (
              <button
                key={`funnel-${tier.key}`}
                type="button"
                onClick={() =>
                  onSelectTier(
                    isTierInFocus &&
                      focusedTierSet.size === 1 &&
                      !isRuleFocusMode
                      ? null
                      : tier.key,
                  )
                }
                aria-pressed={isTierInFocus}
                className={cn(
                  "flex h-full w-full flex-col items-center px-6 text-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/80",
                  isBottomTip
                    ? "min-h-[152px] justify-start pt-3"
                    : "justify-center py-3",
                  tierIndex > 0 && "border-t border-background/25",
                  visual.funnelBg,
                  isTierInFocus && "brightness-110",
                  isTierDimmed &&
                    "grayscale opacity-30 hover:grayscale-0 hover:opacity-80",
                )}
              >
                <span
                  className={cn(
                    "font-medium tracking-wide opacity-90",
                    isBottomTip ? "text-[11px]" : "text-xs",
                  )}
                >
                  {tier.tierScopeUk}
                </span>
                <span
                  className={cn(
                    "font-black tracking-wider leading-none",
                    isBottomTip ? "my-1 text-2xl" : "my-1.5 text-3xl",
                  )}
                >
                  {tier.label}
                </span>
                <span
                  className={cn(
                    "opacity-90",
                    isBottomTip ? "text-[10px]" : "text-xs",
                  )}
                >
                  {tier.sizeUk}
                </span>
              </button>
            );
          })}
        </div>

        {PREPOSITION_TIERS.map((tier, tierIndex) => {
          const rowClass = ROW_START_CLASSES[tierIndex];

          return (
            <div
              key={`place-${tier.key}`}
              className={cn(
                "col-start-3 flex flex-col justify-center gap-1 py-2",
                rowClass,
                tierIndex > 0 && "border-t border-border/35",
              )}
            >
              {tier.placeRules.map((rule) => {
                const isFocused = focusedRuleIdSet.has(rule.id);
                const isRowDimmed = isRuleFocusMode
                  ? !isFocused
                  : (hasTierFocus && !focusedTierSet.has(rule.preposition)) ||
                    isPlaceDimmed;
                const isSelectedPreview =
                  !hasAnyFocus && selectedRule.id === rule.id;

                return (
                  <RuleRowButton
                    key={rule.id}
                    rule={rule}
                    isFocused={isFocused}
                    isSelectedPreview={isSelectedPreview}
                    isDimmed={isRowDimmed}
                    align="place"
                    onSelect={onSelectRule}
                  />
                );
              })}
            </div>
          );
        })}
      </div>

      {/* Live Example & Contrast Spotlight Strip */}
      <div className="rounded-xl border border-border/70 bg-background/75 p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
          <div className="flex flex-wrap items-center gap-2">
            {(customSpotlight && matchedRules.length > 0
              ? matchedRules
              : [selectedRule]
            ).map((rule) => (
              <Badge
                key={`spotlight-group-${rule.id}`}
                variant="outline"
                className={cn(
                  "text-xs font-semibold",
                  TIER_VISUAL_STYLES[rule.preposition].pillClass,
                )}
              >
                {rule.categoryUk}
              </Badge>
            ))}
          </div>

          {customSpotlight && onClearCustomSpotlight ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs text-muted-foreground"
              onClick={onClearCustomSpotlight}
            >
              <RotateCcw className="mr-1 h-3 w-3" aria-hidden="true" />
              До прикладів схеми
            </Button>
          ) : null}
        </div>

        <p className="text-base font-medium leading-relaxed sm:text-lg">
          {renderHighlightedPrepositionSentence(
            spotlightSentence,
            spotlightPreposition,
          )}
        </p>
      </div>
    </div>
  );
}
