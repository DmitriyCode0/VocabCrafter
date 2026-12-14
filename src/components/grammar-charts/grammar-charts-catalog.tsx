"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowLeftRight,
  ArrowRight,
  BookOpen,
  GitBranch,
  Layers,
  Link2,
  MapPin,
  MessageSquareQuote,
  Scale,
  Search,
  Sparkles,
  Split,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  getAllowedGrammarChartTopics,
  GRAMMAR_CHART_CATEGORIES,
  isTopicReleasedToStudents,
} from "@/lib/grammar/charts/registry";
import type {
  GrammarChartCategoryId,
  GrammarChartTopicMeta,
} from "@/lib/grammar/charts/types";
import type { DetectorMode } from "@/lib/grammar/tense-detector-data";
import { cn } from "@/lib/utils";
import type { Role } from "@/types/roles";

const TOPIC_ICON_MAP: Record<
  DetectorMode,
  React.ComponentType<{ className?: string }>
> = {
  aspects: Layers,
  be_vs_do: Scale,
  past_vs_perfect: Split,
  conditionals: GitBranch,
  reported: MessageSquareQuote,
  relative_clauses: Link2,
  passive: ArrowLeftRight,
  prepositions: MapPin,
  articles: BookOpen,
};

const TOPIC_ACCENT_STYLES: Record<DetectorMode, string> = {
  aspects: "bg-primary/12 text-primary",
  be_vs_do: "bg-emerald-500/12 text-emerald-400",
  past_vs_perfect: "bg-amber-500/12 text-amber-400",
  passive: "bg-sky-500/12 text-sky-400",
  conditionals: "bg-emerald-500/12 text-emerald-400",
  reported: "bg-amber-500/12 text-amber-400",
  relative_clauses: "bg-sky-500/12 text-sky-400",
  prepositions: "bg-rose-500/12 text-rose-400",
  articles: "bg-violet-500/12 text-violet-400",
};

interface GrammarChartsCatalogProps {
  allowedModes: readonly DetectorMode[];
  viewerRole: Role;
}

export function GrammarChartsCatalog({
  allowedModes,
  viewerRole,
}: GrammarChartsCatalogProps) {
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<
    GrammarChartCategoryId | "all"
  >("all");

  const allowedTopics = useMemo(
    () => getAllowedGrammarChartTopics(allowedModes),
    [allowedModes],
  );

  const visibleCategories = useMemo(
    () =>
      GRAMMAR_CHART_CATEGORIES.filter((category) =>
        allowedTopics.some((topic) => topic.category === category.id),
      ),
    [allowedTopics],
  );

  const filteredTopics = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allowedTopics.filter((topic) => {
      if (selectedCategory !== "all" && topic.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        topic.titleUk.toLowerCase().includes(q) ||
        topic.shortTitle.toLowerCase().includes(q) ||
        topic.subtitleUk.toLowerCase().includes(q) ||
        topic.cefrRange.toLowerCase().includes(q) ||
        topic.keywords.some((kw) => kw.toLowerCase().includes(q))
      );
    });
  }, [allowedTopics, query, selectedCategory]);

  const showGrouped = selectedCategory === "all" && query.trim().length === 0;

  function renderTopicCard(topic: GrammarChartTopicMeta) {
    const Icon = TOPIC_ICON_MAP[topic.id];
    const isDraft =
      viewerRole !== "student" && !isTopicReleasedToStudents(topic.id);

    return (
      <Link
        key={topic.id}
        href={`/grammar-charts/${topic.id}`}
        prefetch={false}
        className="group flex flex-col justify-between rounded-xl border border-border/70 bg-card/70 p-4 shadow-xs transition-all hover:border-primary/45 hover:bg-card"
      >
        <div>
          <div className="flex items-start justify-between gap-2">
            <div
              className={cn(
                "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                TOPIC_ACCENT_STYLES[topic.id],
              )}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-1.5">
              {isDraft ? (
                <Badge
                  variant="outline"
                  className="border-amber-500/40 bg-amber-500/10 px-1.5 py-0 text-[10px] font-semibold text-amber-600 dark:text-amber-300"
                >
                  Чернетка
                </Badge>
              ) : null}
              <Badge
                variant="secondary"
                className="px-2 py-0 text-[11px] font-medium tabular-nums"
              >
                {topic.cefrRange}
              </Badge>
            </div>
          </div>

          <div className="mt-3 space-y-1">
            <h3 className="text-base font-semibold tracking-tight text-foreground">
              {topic.shortTitle}
            </h3>
            <p className="text-xs font-medium text-primary/90">
              {topic.titleUk}
            </p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {topic.subtitleUk}
            </p>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-border/50 pt-3 text-xs font-medium text-muted-foreground transition-colors group-hover:text-primary">
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Відкрити схему
          </span>
          <ArrowRight
            className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </div>
      </Link>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 border-b border-border/50 pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">
              Grammar Charts
            </h1>
            <Badge
              variant="outline"
              className="border-primary/35 bg-primary/10 text-xs text-primary tabular-nums"
            >
              {allowedTopics.length}{" "}
              {allowedTopics.length === 1
                ? "тема"
                : allowedTopics.length < 5
                  ? "теми"
                  : "тем"}
            </Badge>
          </div>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Інтерактивні схеми граматики з AI-розбором речень та прикладами
            українською й англійською.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Пошук граматичної теми..."
            className="h-9 bg-card/70 pl-9 pr-9 text-sm shadow-xs"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Очистити пошук"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>

      {visibleCategories.length > 1 ? (
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant={selectedCategory === "all" ? "default" : "outline"}
            size="sm"
            className="h-8 rounded-full px-3 text-xs"
            onClick={() => setSelectedCategory("all")}
          >
            Усі ({allowedTopics.length})
          </Button>
          {visibleCategories.map((category) => {
            const count = allowedTopics.filter(
              (topic) => topic.category === category.id,
            ).length;
            return (
              <Button
                key={category.id}
                type="button"
                variant={
                  selectedCategory === category.id ? "default" : "outline"
                }
                size="sm"
                className="h-8 rounded-full px-3 text-xs"
                onClick={() => setSelectedCategory(category.id)}
              >
                {category.labelUk} ({count})
              </Button>
            );
          })}
        </div>
      ) : null}

      {filteredTopics.length === 0 ? (
        <Card className="border-dashed border-border/70 bg-card/60">
          <CardContent className="flex flex-col items-center justify-center gap-3 py-10 text-center">
            <p className="text-sm text-muted-foreground">
              Не знайдено жодної теми за запитом «{query}».
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setQuery("");
                setSelectedCategory("all");
              }}
            >
              Скинути фільтри
            </Button>
          </CardContent>
        </Card>
      ) : showGrouped ? (
        <div className="space-y-6">
          {visibleCategories.map((category) => {
            const groupTopics = filteredTopics.filter(
              (topic) => topic.category === category.id,
            );
            if (groupTopics.length === 0) return null;

            return (
              <section key={category.id} className="space-y-3">
                <div className="space-y-0.5">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {category.labelUk}
                  </h2>
                  <p className="text-xs text-muted-foreground/85">
                    {category.descriptionUk}
                  </p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {groupTopics.map(renderTopicCard)}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filteredTopics.map(renderTopicCard)}
        </div>
      )}
    </div>
  );
}
