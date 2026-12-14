"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowLeftRight,
  BookOpen,
  Check,
  ChevronDown,
  GitBranch,
  Layers,
  Link2,
  MapPin,
  MessageSquareQuote,
  Scale,
  Search,
  Split,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  getAllowedGrammarChartTopics,
  getGrammarChartTopic,
  GRAMMAR_CHART_CATEGORIES,
  isTopicReleasedToStudents,
} from "@/lib/grammar/charts/registry";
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

interface TopicSwitcherProps {
  currentMode: DetectorMode;
  allowedModes: readonly DetectorMode[];
  viewerRole: Role;
}

export function TopicSwitcher({
  currentMode,
  allowedModes,
  viewerRole,
}: TopicSwitcherProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const currentTopic = getGrammarChartTopic(currentMode);
  const CurrentIcon = TOPIC_ICON_MAP[currentMode];
  const allowedTopics = useMemo(
    () => getAllowedGrammarChartTopics(allowedModes),
    [allowedModes],
  );

  const filteredTopics = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allowedTopics;
    return allowedTopics.filter(
      (topic) =>
        topic.titleUk.toLowerCase().includes(q) ||
        topic.shortTitle.toLowerCase().includes(q) ||
        topic.subtitleUk.toLowerCase().includes(q) ||
        topic.cefrRange.toLowerCase().includes(q) ||
        topic.keywords.some((kw) => kw.toLowerCase().includes(q)),
    );
  }, [allowedTopics, query]);

  function closeSwitcher() {
    setOpen(false);
    setQuery("");
  }

  function handleToggleSwitcher() {
    setOpen((prev) => {
      if (prev) setQuery("");
      return !prev;
    });
  }

  useEffect(() => {
    if (!open) return;

    const focusTimer = requestAnimationFrame(() => {
      searchInputRef.current?.focus();
    });

    function handlePointerDown(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        closeSwitcher();
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        closeSwitcher();
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      cancelAnimationFrame(focusTimer);
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative flex flex-wrap items-center gap-2">
      <Button
        asChild
        variant="ghost"
        size="sm"
        className="h-9 px-2.5 text-xs text-muted-foreground hover:text-foreground"
      >
        <Link href="/grammar-charts" prefetch={false}>
          <ArrowLeft className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
          Усі теми
        </Link>
      </Button>

      <Button
        type="button"
        variant="outline"
        size="sm"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={handleToggleSwitcher}
        className="h-9 gap-2 border-border/70 bg-card/80 px-3 text-sm font-semibold shadow-xs hover:bg-card"
      >
        <CurrentIcon className="h-4 w-4 text-primary" aria-hidden="true" />
        <span>{currentTopic.shortTitle}</span>
        <Badge
          variant="secondary"
          className="hidden h-5 px-1.5 text-[10px] font-medium sm:inline-flex"
        >
          {currentTopic.cefrRange}
        </Badge>
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 text-muted-foreground transition-transform duration-150",
            open && "rotate-180",
          )}
          aria-hidden="true"
        />
      </Button>

      {open ? (
        <div
          role="dialog"
          aria-label="Перемкнути тему граматики"
          className="absolute left-0 top-full z-50 mt-2 w-[min(92vw,380px)] rounded-xl border border-border/80 bg-popover p-2.5 text-popover-foreground shadow-xl lg:left-auto lg:right-0"
        >
          <div className="relative mb-2">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              ref={searchInputRef}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Пошук теми (EN / UA)..."
              className="h-8 bg-background/70 pl-8 pr-8 text-xs"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Очистити пошук"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <div className="max-h-[340px] space-y-2.5 overflow-y-auto pr-0.5">
            {filteredTopics.length === 0 ? (
              <p className="px-2 py-6 text-center text-xs text-muted-foreground">
                Нічого не знайдено за запитом «{query}»
              </p>
            ) : (
              GRAMMAR_CHART_CATEGORIES.map((category) => {
                const groupTopics = filteredTopics.filter(
                  (topic) => topic.category === category.id,
                );
                if (groupTopics.length === 0) return null;

                return (
                  <div key={category.id} className="space-y-1">
                    <div className="px-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      {category.labelUk}
                    </div>
                    <div className="space-y-0.5">
                      {groupTopics.map((topic) => {
                        const Icon = TOPIC_ICON_MAP[topic.id];
                        const isActive = topic.id === currentMode;
                        const isDraft =
                          viewerRole !== "student" &&
                          !isTopicReleasedToStudents(topic.id);

                        return (
                          <Link
                            key={topic.id}
                            href={`/grammar-charts/${topic.id}`}
                            prefetch={false}
                            onClick={closeSwitcher}
                            className={cn(
                              "flex items-start justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors",
                              isActive
                                ? "bg-primary/12 text-foreground"
                                : "hover:bg-muted/70",
                            )}
                          >
                            <div className="flex min-w-0 items-start gap-2.5">
                              <div
                                className={cn(
                                  "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md",
                                  isActive
                                    ? "bg-primary text-primary-foreground"
                                    : "bg-muted text-muted-foreground",
                                )}
                              >
                                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                              </div>
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-xs font-semibold">
                                    {topic.shortTitle}
                                  </span>
                                  <Badge
                                    variant="outline"
                                    className="h-4 px-1 text-[10px] font-normal text-muted-foreground"
                                  >
                                    {topic.cefrRange}
                                  </Badge>
                                  {isDraft ? (
                                    <Badge
                                      variant="outline"
                                      className="h-4 border-amber-500/40 bg-amber-500/10 px-1 text-[10px] text-amber-600 dark:text-amber-300"
                                    >
                                      Чернетка
                                    </Badge>
                                  ) : null}
                                </div>
                                <p className="mt-0.5 line-clamp-1 text-[11px] text-muted-foreground">
                                  {topic.subtitleUk}
                                </p>
                              </div>
                            </div>
                            {isActive ? (
                              <Check
                                className="mt-1 h-4 w-4 shrink-0 text-primary"
                                aria-hidden="true"
                              />
                            ) : null}
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
