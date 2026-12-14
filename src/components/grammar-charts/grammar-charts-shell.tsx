"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { AIAnalyzerBar } from "@/components/grammar-charts/shared/ai-analyzer-bar";
import { ChartFeedbackPanel } from "@/components/grammar-charts/shared/chart-feedback-panel";
import { ThinkingStepsPanel } from "@/components/grammar-charts/shared/thinking-steps-panel";
import { TopicSwitcher } from "@/components/grammar-charts/topic-switcher";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { getGrammarChartTopic } from "@/lib/grammar/charts/registry";
import type {
  AIAnalysisResult,
  GrammarChartTopicModuleProps,
} from "@/lib/grammar/charts/types";
import type { DetectorMode } from "@/lib/grammar/charts/tagging";
import { isThinkingPanelEnabledForMode } from "@/lib/grammar/tense-detector-rollout";
import type { Role } from "@/types/roles";

function TopicModuleSkeleton() {
  return (
    <Card className="overflow-hidden border-border/70 bg-card/70 shadow-sm">
      <CardHeader className="space-y-3 border-b border-border/50 bg-card/40 px-4 py-4 sm:px-6">
        <div className="h-7 w-64 animate-pulse rounded-md bg-muted" />
        <div className="grid gap-3 lg:h-[160px] lg:grid-cols-3">
          <div className="animate-pulse rounded-xl bg-muted lg:col-span-2" />
          <div className="animate-pulse rounded-xl bg-muted" />
        </div>
      </CardHeader>
      <CardContent className="pt-5">
        <div className="h-80 w-full animate-pulse rounded-xl bg-muted" />
      </CardContent>
    </Card>
  );
}

const AspectsTopicModule = dynamic<GrammarChartTopicModuleProps>(
  () =>
    import("@/components/grammar-charts/topics/aspects-topic-module").then(
      (mod) => mod.AspectsTopicModule,
    ),
  { loading: () => <TopicModuleSkeleton /> },
);

const BeVsDoTopicModule = dynamic<GrammarChartTopicModuleProps>(
  () =>
    import("@/components/grammar-charts/topics/be-vs-do-topic-module").then(
      (mod) => mod.BeVsDoTopicModule,
    ),
  { loading: () => <TopicModuleSkeleton /> },
);

const PastVsPerfectTopicModule = dynamic<GrammarChartTopicModuleProps>(
  () =>
    import(
      "@/components/grammar-charts/topics/past-vs-perfect-topic-module"
    ).then((mod) => mod.PastVsPerfectTopicModule),
  { loading: () => <TopicModuleSkeleton /> },
);

const ConditionalsTopicModule = dynamic<GrammarChartTopicModuleProps>(
  () =>
    import(
      "@/components/grammar-charts/topics/conditionals-topic-module"
    ).then((mod) => mod.ConditionalsTopicModule),
  { loading: () => <TopicModuleSkeleton /> },
);

const ReportedTopicModule = dynamic<GrammarChartTopicModuleProps>(
  () =>
    import("@/components/grammar-charts/topics/reported-topic-module").then(
      (mod) => mod.ReportedTopicModule,
    ),
  { loading: () => <TopicModuleSkeleton /> },
);

const RelativeClausesTopicModule = dynamic<GrammarChartTopicModuleProps>(
  () =>
    import(
      "@/components/grammar-charts/topics/relative-clauses-topic-module"
    ).then((mod) => mod.RelativeClausesTopicModule),
  { loading: () => <TopicModuleSkeleton /> },
);

const PassiveTopicModule = dynamic<GrammarChartTopicModuleProps>(
  () =>
    import("@/components/grammar-charts/topics/passive-topic-module").then(
      (mod) => mod.PassiveTopicModule,
    ),
  { loading: () => <TopicModuleSkeleton /> },
);

const PrepositionsTopicModule = dynamic<GrammarChartTopicModuleProps>(
  () =>
    import(
      "@/components/grammar-charts/topics/prepositions-topic-module"
    ).then((mod) => mod.PrepositionsTopicModule),
  { loading: () => <TopicModuleSkeleton /> },
);

const ArticlesTopicModule = dynamic<GrammarChartTopicModuleProps>(
  () =>
    import("@/components/grammar-charts/topics/articles-topic-module").then(
      (mod) => mod.ArticlesTopicModule,
    ),
  { loading: () => <TopicModuleSkeleton /> },
);

interface GrammarChartsShellProps {
  mode: DetectorMode;
  allowedModes: DetectorMode[];
  viewerRole: Role;
}

export function GrammarChartsShell({
  mode,
  allowedModes,
  viewerRole,
}: GrammarChartsShellProps) {
  const topic = getGrammarChartTopic(mode);

  const [inputSentence, setInputSentence] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<AIAnalysisResult | null>(null);
  const [showThinkingPanel, setShowThinkingPanel] = useState(false);
  const [analysisTick, setAnalysisTick] = useState(0);
  const [resetTick, setResetTick] = useState(0);

  function handleResetCurrent() {
    setAiError(null);
    setAiResult(null);
    setShowThinkingPanel(false);
    setInputSentence("");
    setResetTick((tick) => tick + 1);
  }

  async function submitSentenceForAnalysis(rawSentence?: string) {
    const trimmed = (rawSentence ?? inputSentence).trim();
    if (trimmed.length < 2 || isAnalyzing) return;

    setIsAnalyzing(true);
    setAiError(null);

    try {
      const response = await fetch("/api/ai/tense-detector", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sentence: trimmed,
          preferredMode: mode,
        }),
      });

      const payload = (await response.json()) as Partial<AIAnalysisResult> & {
        error?: string;
      };

      if (!response.ok) {
        setAiError(
          payload.error ?? "Не вдалося проаналізувати речення. Спробуйте ще раз.",
        );
        return;
      }

      const result = payload as AIAnalysisResult;
      const targetMode = allowedModes.includes(result.detectedMode)
        ? result.detectedMode
        : mode;
      const clampedResult: AIAnalysisResult = {
        ...result,
        detectedMode: targetMode,
      };
      setAiResult(clampedResult);
      setShowThinkingPanel(
        isThinkingPanelEnabledForMode(targetMode) &&
          clampedResult.inputLanguage === "uk" &&
          Boolean(clampedResult.thinkingSteps?.length),
      );
      setAnalysisTick((tick) => tick + 1);
    } catch {
      setAiError("Помилка мережі при зверненні до AI-помічника.");
    } finally {
      setIsAnalyzing(false);
    }
  }

  const feedbackPanel = (
    <ChartFeedbackPanel
      topic={topic}
      isAnalyzing={isAnalyzing}
      aiError={aiError}
      aiResult={aiResult}
      showThinkingPanel={showThinkingPanel}
      onToggleThinkingPanel={() => setShowThinkingPanel((prev) => !prev)}
      onDismissError={() => setAiError(null)}
      onDismissResult={() => {
        setAiResult(null);
        setShowThinkingPanel(false);
      }}
      onReapplyToChart={() => setAnalysisTick((tick) => tick + 1)}
    />
  );

  function renderActiveModule() {
    const sharedProps: GrammarChartTopicModuleProps = {
      aiResult,
      analysisTick,
      onReset: handleResetCurrent,
      feedbackPanel,
    };

    switch (mode) {
      case "aspects":
        return <AspectsTopicModule key={`aspects-${resetTick}`} {...sharedProps} />;
      case "be_vs_do":
        return (
          <BeVsDoTopicModule key={`be_vs_do-${resetTick}`} {...sharedProps} />
        );
      case "past_vs_perfect":
        return (
          <PastVsPerfectTopicModule
            key={`past_vs_perfect-${resetTick}`}
            {...sharedProps}
          />
        );
      case "conditionals":
        return (
          <ConditionalsTopicModule
            key={`conditionals-${resetTick}`}
            {...sharedProps}
          />
        );
      case "reported":
        return (
          <ReportedTopicModule key={`reported-${resetTick}`} {...sharedProps} />
        );
      case "relative_clauses":
        return (
          <RelativeClausesTopicModule
            key={`relative_clauses-${resetTick}`}
            {...sharedProps}
          />
        );
      case "passive":
        return (
          <PassiveTopicModule key={`passive-${resetTick}`} {...sharedProps} />
        );
      case "prepositions":
        return (
          <PrepositionsTopicModule
            key={`prepositions-${resetTick}`}
            {...sharedProps}
          />
        );
      case "articles":
        return (
          <ArticlesTopicModule key={`articles-${resetTick}`} {...sharedProps} />
        );
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 border-b border-border/50 pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-bold tracking-tight">Grammar Charts</h1>
          <Badge
            variant="outline"
            className="border-primary/35 bg-primary/10 text-xs text-primary"
          >
            {viewerRole === "student" ? "Інтерактивна дошка" : "Дошка викладача"}
          </Badge>
        </div>

        <TopicSwitcher
          currentMode={mode}
          allowedModes={allowedModes}
          viewerRole={viewerRole}
        />
      </div>

      <AIAnalyzerBar
        topic={topic}
        inputSentence={inputSentence}
        onInputChange={setInputSentence}
        isAnalyzing={isAnalyzing}
        aiResult={aiResult}
        onSubmitSentence={submitSentenceForAnalysis}
        onReset={handleResetCurrent}
      />

      <ThinkingStepsPanel
        aiResult={aiResult}
        visible={showThinkingPanel}
        onCollapse={() => setShowThinkingPanel(false)}
      />

      {renderActiveModule()}
    </div>
  );
}
