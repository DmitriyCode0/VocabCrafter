"use client";

import type { ReactNode } from "react";
import { Clock, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface ChartWorkspaceCardProps {
  title: string;
  structureFormula?: string;
  onReset: () => void;
  leftSummary: ReactNode;
  feedbackPanel: ReactNode;
  children: ReactNode;
}

export function ChartWorkspaceCard({
  title,
  structureFormula,
  onReset,
  leftSummary,
  feedbackPanel,
  children,
}: ChartWorkspaceCardProps) {
  return (
    <Card className="overflow-hidden border-border/70 bg-card/70 shadow-sm">
      <CardHeader className="flex flex-col items-stretch gap-3.5 border-b border-border/50 bg-card/40 px-4 py-4 sm:px-6">
        <div className="flex min-h-[40px] w-full flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-wrap items-center gap-2.5 text-left">
            <Clock
              className="h-5 w-5 shrink-0 text-primary"
              aria-hidden="true"
            />
            <CardTitle className="text-lg font-bold tracking-tight sm:text-xl xl:text-2xl">
              {title}
            </CardTitle>

            {structureFormula ? (
              <div className="inline-flex max-w-full flex-wrap items-center gap-2 rounded-xl border-2 border-primary/45 bg-primary/12 px-3 py-1 shadow-xs">
                <span className="text-[11px] font-bold uppercase tracking-wider text-primary/85">
                  Структура
                </span>
                <code className="font-mono text-xs font-bold tracking-wide text-primary sm:text-sm xl:text-base">
                  {structureFormula}
                </code>
              </div>
            ) : null}
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onReset}
            className="ml-auto h-8 shrink-0 gap-1.5 px-3 text-xs"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Скинути
          </Button>
        </div>

        <div className="grid w-full grid-cols-1 gap-3 lg:h-[160px] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-3.5">
          {leftSummary}
          {feedbackPanel}
        </div>
      </CardHeader>

      <CardContent className="space-y-5 pt-5">{children}</CardContent>
    </Card>
  );
}
