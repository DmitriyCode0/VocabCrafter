"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import type { RoadmapCoverageTier } from "./roadmap-client-types";

function pct(completed: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(100, Math.round((completed / total) * 100));
}

export function CoverageOverviewBar({
  coverage,
  title = "Curriculum Coverage",
}: {
  coverage: RoadmapCoverageTier[];
  title?: string;
}) {
  if (coverage.length === 0) return null;

  return (
    <Card className="border-border/70 bg-card/80 shadow-xs">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold">{title}</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4 md:grid-cols-3">
        {coverage.map((tier) => (
          <div
            key={tier.cefr_level}
            className={cn(
              "space-y-3 rounded-xl border p-3.5",
              tier.is_current
                ? "border-primary/40 bg-primary/[0.04]"
                : "border-border/60 bg-background/50",
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold">{tier.cefr_level}</span>
                {tier.is_current ? (
                  <Badge variant="default" className="h-5 px-1.5 text-[10px]">
                    Current
                  </Badge>
                ) : (
                  <Badge variant="outline" className="h-5 px-1.5 text-[10px]">
                    Bridge
                  </Badge>
                )}
              </div>
              <span className="text-xs font-medium text-muted-foreground tabular-nums">
                {tier.completed}/{tier.total} ({pct(tier.completed, tier.total)}%)
              </span>
            </div>

            <div className="space-y-2 text-xs">
              <div>
                <div className="mb-1 flex items-center justify-between text-muted-foreground">
                  <span>Grammar</span>
                  <span className="tabular-nums">
                    {tier.grammar.completed}/{tier.grammar.total}
                  </span>
                </div>
                <Progress
                  value={pct(tier.grammar.completed, tier.grammar.total)}
                  className="h-1.5"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between text-muted-foreground">
                  <span>Vocab Any Time</span>
                  <span className="tabular-nums">
                    {tier.vocab_anytime.completed}/{tier.vocab_anytime.total}
                  </span>
                </div>
                <Progress
                  value={pct(
                    tier.vocab_anytime.completed,
                    tier.vocab_anytime.total,
                  )}
                  className="h-1.5"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between text-muted-foreground">
                  <span>Vocab Seasonal</span>
                  <span className="tabular-nums">
                    {tier.vocab_seasonal.completed}/{tier.vocab_seasonal.total}
                  </span>
                </div>
                <Progress
                  value={pct(
                    tier.vocab_seasonal.completed,
                    tier.vocab_seasonal.total,
                  )}
                  className="h-1.5"
                />
              </div>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
