"use client";

import { Anchor, RotateCcw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  ARTICLE_GROUPS,
  getArticleGroupMeta,
  type ArticleGroupMeta,
  type ArticleKey,
  type ArticleRuleItem,
} from "@/lib/grammar/articles-chart-data";
import {
  parseTaggedSentence,
  type MarkerColor,
} from "@/lib/grammar/tense-detector-data";
import { cn } from "@/lib/utils";

export interface ArticlesCustomSpotlight {
  article: ArticleKey;
  matchedRuleIds?: string[];
  sentenceTagged: string;
  labelUk: string;
  contrastNoteUk?: string | null;
}

interface ArticlesChartViewProps {
  activeGroup: ArticleKey | null;
  onSelectGroup: (group: ArticleKey | null) => void;
  selectedRuleId: string | null;
  focusedRuleId?: string | null;
  onSelectRule: (rule: ArticleRuleItem) => void;
  customSpotlight?: ArticlesCustomSpotlight | null;
  onClearCustomSpotlight?: () => void;
}

const GROUP_VISUAL_STYLES: Record<
  ArticleKey,
  {
    headerBg: string;
    headerActiveRing: string;
    cardActiveBorder: string;
    ruleActiveBorder: string;
    pillClass: string;
    markerColor: MarkerColor;
  }
> = {
  a_an: {
    headerBg:
      "bg-emerald-600/90 hover:bg-emerald-600 text-white dark:bg-emerald-600/80 dark:hover:bg-emerald-600/95",
    headerActiveRing: "ring-2 ring-emerald-400/70 shadow-md",
    cardActiveBorder: "border-emerald-500/45 bg-emerald-500/[0.04]",
    ruleActiveBorder:
      "border-emerald-500/50 bg-emerald-500/12 text-foreground shadow-2xs",
    pillClass:
      "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
    markerColor: "emerald",
  },
  the: {
    headerBg:
      "bg-rose-600/90 hover:bg-rose-600 text-white dark:bg-rose-600/80 dark:hover:bg-rose-600/95",
    headerActiveRing: "ring-2 ring-rose-400/70 shadow-md",
    cardActiveBorder: "border-rose-500/45 bg-rose-500/[0.04]",
    ruleActiveBorder:
      "border-rose-500/50 bg-rose-500/12 text-foreground shadow-2xs",
    pillClass:
      "border-rose-500/40 bg-rose-500/15 text-rose-700 dark:text-rose-300",
    markerColor: "amber",
  },
  zero: {
    headerBg:
      "bg-violet-600/90 hover:bg-violet-600 text-white dark:bg-violet-600/80 dark:hover:bg-violet-600/95",
    headerActiveRing: "ring-2 ring-violet-400/70 shadow-md",
    cardActiveBorder: "border-violet-500/45 bg-violet-500/[0.04]",
    ruleActiveBorder:
      "border-violet-500/50 bg-violet-500/12 text-foreground shadow-2xs",
    pillClass:
      "border-violet-500/40 bg-violet-500/15 text-violet-700 dark:text-violet-300",
    markerColor: "emerald",
  },
};

function renderHighlightedArticleSentence(
  tagged: string,
  fallbackArticle: ArticleKey,
) {
  // Use "emerald" for [[...]] tokens and "sky" for {{...}} tokens so they never collide.
  const parsed = parseTaggedSentence(tagged, "emerald", "sky", "amber");

  return parsed.segments.map((segment, index) => {
    if (!segment.color) {
      return <span key={index}>{segment.text}</span>;
    }

    if (segment.color === "emerald") {
      const trimmed = segment.text.trim();
      const lower = trimmed.toLowerCase();
      let articleKey: ArticleKey = fallbackArticle;
      let displayText = trimmed;

      if (lower === "a" || lower === "an") {
        articleKey = "a_an";
      } else if (lower === "the") {
        articleKey = "the";
      } else if (
        lower === "–" ||
        lower === "-" ||
        lower === "—" ||
        lower === "ø"
      ) {
        articleKey = "zero";
        displayText = "Ø";
      }

      return (
        <span
          key={index}
          className={cn(
            "mx-0.5 inline-block rounded-md border px-1.5 py-0.5 font-semibold",
            GROUP_VISUAL_STYLES[articleKey].pillClass,
          )}
        >
          {displayText}
        </span>
      );
    }

    return (
      <span
        key={index}
        className="mx-0.5 inline-block rounded-md border border-sky-500/35 bg-sky-500/12 px-1.5 py-0.5 font-semibold text-sky-700 dark:text-sky-300"
      >
        {segment.text}
      </span>
    );
  });
}

function ArticleRuleRowButton({
  rule,
  isFocused,
  isSelectedPreview,
  isDimmed,
  onSelect,
}: {
  rule: ArticleRuleItem;
  isFocused: boolean;
  isSelectedPreview: boolean;
  isDimmed: boolean;
  onSelect: (rule: ArticleRuleItem) => void;
}) {
  const styles = GROUP_VISUAL_STYLES[rule.article];
  const isAnchor = Boolean(rule.isAnchor);
  const isException = Boolean(rule.isException);

  return (
    <button
      type="button"
      onClick={() => onSelect(rule)}
      className={cn(
        "group flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left text-xs transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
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
      <span className="inline-flex min-w-0 shrink-0 items-center gap-1.5 font-semibold text-muted-foreground group-hover:text-foreground">
        {isAnchor ? (
          <Anchor
            className="h-3 w-3 shrink-0 text-primary/80"
            aria-hidden="true"
          />
        ) : null}
        <span
          className={cn(
            "truncate",
            ((isAnchor && !isDimmed) || isFocused) && "text-foreground",
          )}
        >
          {rule.categoryUk}
        </span>
        {isAnchor ? (
          <span className="shrink-0 rounded border border-primary/25 bg-primary/10 px-1.5 py-0 text-[10px] font-medium text-primary/85">
            Опора
          </span>
        ) : null}
        {isException ? (
          <span className="shrink-0 rounded border border-amber-500/35 bg-amber-500/12 px-1.5 py-0 text-[10px] font-medium text-amber-700 dark:text-amber-300">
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
          isFocused ? "font-semibold text-foreground" : "text-muted-foreground",
        )}
      >
        {rule.sampleEn}
      </span>
    </button>
  );
}

export function ArticlesChartView({
  activeGroup,
  onSelectGroup,
  selectedRuleId,
  focusedRuleId = null,
  onSelectRule,
  customSpotlight,
  onClearCustomSpotlight,
}: ArticlesChartViewProps) {
  const allRules = ARTICLE_GROUPS.flatMap((group) => group.rules);
  const selectedRule =
    allRules.find((rule) => rule.id === selectedRuleId) ??
    getArticleGroupMeta(activeGroup ?? "a_an").rules[0];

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

  const focusedGroupSet = new Set<ArticleKey>(
    hasAIMatchedRules
      ? matchedRules.map((rule) => rule.article)
      : customSpotlight
        ? [customSpotlight.article]
        : manualFocusedRule
          ? [manualFocusedRule.article]
          : activeGroup !== null
            ? [activeGroup]
            : [],
  );
  const hasGroupFocus = focusedGroupSet.size > 0;
  const hasAnyFocus = isRuleFocusMode || hasGroupFocus;

  const spotlightArticle = customSpotlight?.article ?? selectedRule.article;
  const spotlightSentence =
    customSpotlight?.sentenceTagged ?? selectedRule.exampleTagged;

  const aAnGroup = getArticleGroupMeta("a_an");
  const theGroup = getArticleGroupMeta("the");
  const zeroGroup = getArticleGroupMeta("zero");

  function renderGroupCard(group: ArticleGroupMeta) {
    const visual = GROUP_VISUAL_STYLES[group.key];
    const isGroupInFocus = hasGroupFocus && focusedGroupSet.has(group.key);
    const isGroupDimmed = hasGroupFocus && !isGroupInFocus;

    return (
      <div
        key={group.key}
        className={cn(
          "flex flex-col gap-2.5 rounded-xl border p-3 transition-all",
          isGroupInFocus
            ? visual.cardActiveBorder
            : isGroupDimmed
              ? "border-border/40 bg-background/30"
              : "border-border/60 bg-background/45",
        )}
      >
        <button
          type="button"
          onClick={() =>
            onSelectGroup(
              isGroupInFocus && focusedGroupSet.size === 1 && !isRuleFocusMode
                ? null
                : group.key,
            )
          }
          aria-pressed={isGroupInFocus}
          className={cn(
            "flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            visual.headerBg,
            isGroupInFocus && cn(visual.headerActiveRing, "brightness-110"),
            isGroupDimmed &&
              "grayscale opacity-30 hover:grayscale-0 hover:opacity-80",
          )}
        >
          <div className="flex items-center gap-2.5">
            <span className="text-xl font-black tracking-wide sm:text-2xl">
              {group.label}
            </span>
            <span className="rounded-md bg-black/20 px-2 py-0.5 text-[11px] font-semibold opacity-95">
              {group.scopeUk}
            </span>
          </div>
          <span className="text-right text-[11px] font-medium opacity-90 sm:text-xs">
            {group.subtitleUk}
          </span>
        </button>

        <div className="flex flex-col gap-1">
          {group.rules.map((rule) => {
            const isFocused = focusedRuleIdSet.has(rule.id);
            const isRowDimmed = isRuleFocusMode
              ? !isFocused
              : hasGroupFocus && !focusedGroupSet.has(rule.article);
            const isSelectedPreview = !hasAnyFocus && selectedRule.id === rule.id;

            return (
              <ArticleRuleRowButton
                key={rule.id}
                rule={rule}
                isFocused={isFocused}
                isSelectedPreview={isSelectedPreview}
                isDimmed={isRowDimmed}
                onSelect={onSelectRule}
              />
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* 2-Column Articles Board: Left (A/AN + Ø) | Right (THE) */}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <div className="flex flex-col gap-4">
          {renderGroupCard(aAnGroup)}
          {renderGroupCard(zeroGroup)}
        </div>
        {renderGroupCard(theGroup)}
      </div>

      {/* Live Example Spotlight Strip */}
      <div className="rounded-xl border border-border/70 bg-background/75 p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
          <div className="flex flex-wrap items-center gap-2">
            {(customSpotlight && matchedRules.length > 0
              ? matchedRules
              : [selectedRule]
            ).map((rule) => (
              <Badge
                key={`spotlight-article-group-${rule.id}`}
                variant="outline"
                className={cn(
                  "text-xs font-semibold",
                  GROUP_VISUAL_STYLES[rule.article].pillClass,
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
          {renderHighlightedArticleSentence(
            spotlightSentence,
            spotlightArticle,
          )}
        </p>
      </div>
    </div>
  );
}
