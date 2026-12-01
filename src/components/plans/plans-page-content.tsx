"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Crown, Save, Sparkles, Zap } from "lucide-react";
import { toast } from "sonner";

import { InfoLabel } from "@/components/shared/info-label";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  fmtLimit,
  PLAN_LIMIT_DETAILS,
  PLAN_LIMIT_DETAIL_ORDER,
  PLAN_ORDER,
  type PlanDefinition,
  type PlanKey,
} from "@/lib/plans";
import { useAppI18n } from "@/components/providers/app-language-provider";
import type { AppMessages } from "@/lib/i18n/messages";
import {
  getLocalizedPlanDescription,
  getLocalizedPlanFeatures,
  getLocalizedPlanLimitDetail,
  getLocalizedPlanName,
} from "@/lib/i18n/plans";
import { cn } from "@/lib/utils";
import type { Role } from "@/types/roles";
import { savePlanLimits } from "@/app/(platform)/plans/actions";

interface PlansPageContentProps {
  currentPlanKey: string | null | undefined;
  plans: PlanDefinition[];
  role: Role;
  showHeader?: boolean;
}

interface PlanEditorState {
  price: string;
  aiCallsPerMonth: string;
  reportsPerMonth: string;
  quizzesPerMonth: string;
  attemptsPerMonth: string;
  wordBanks: string;
}

function toPlanEditorState(plan: PlanDefinition): PlanEditorState {
  return {
    price: String(plan.price),
    aiCallsPerMonth: String(plan.aiCallsPerMonth),
    reportsPerMonth: String(plan.reportsPerMonth),
    quizzesPerMonth: Number.isFinite(plan.quizzesPerMonth)
      ? String(plan.quizzesPerMonth)
      : "",
    attemptsPerMonth: Number.isFinite(plan.attemptsPerMonth)
      ? String(plan.attemptsPerMonth)
      : "",
    wordBanks: Number.isFinite(plan.wordBanks) ? String(plan.wordBanks) : "",
  };
}

function parseRequiredNumber(
  value: string,
  label: string,
  messages: AppMessages["plans"]["editor"],
) {
  const normalized = value.trim();

  if (!normalized) {
    throw new Error(messages.required(label));
  }

  const parsed = Number(normalized);

  if (!Number.isInteger(parsed) || parsed < 0) {
    throw new Error(messages.wholeNumber(label));
  }

  return parsed;
}

function parseOptionalNumber(
  value: string,
  label: string,
  messages: AppMessages["plans"]["editor"],
) {
  const normalized = value.trim();

  if (!normalized) {
    return null;
  }

  return parseRequiredNumber(normalized, label, messages);
}

function getPlanVisuals(planKey: PlanKey) {
  if (planKey === "premium") {
    return {
      icon: Crown,
      iconClassName: "bg-amber-500/15 text-amber-500",
    };
  }

  if (planKey === "pro") {
    return {
      icon: Zap,
      iconClassName: "bg-primary/15 text-primary",
    };
  }

  return {
    icon: Sparkles,
    iconClassName: "bg-muted text-muted-foreground",
  };
}

export function PlansPageContent({
  currentPlanKey,
  plans,
  role,
  showHeader = true,
}: PlansPageContentProps) {
  const { messages } = useAppI18n();
  const router = useRouter();
  const isSuperadmin = role === "superadmin";
  const [isPending, startTransition] = useTransition();
  const [pendingPlanKey, setPendingPlanKey] = useState<PlanKey | null>(null);
  const [plansState, setPlansState] = useState<Record<PlanKey, PlanDefinition>>(
    () =>
      plans.reduce(
        (catalog, plan) => {
          catalog[plan.key] = plan;
          return catalog;
        },
        {} as Record<PlanKey, PlanDefinition>,
      ),
  );
  const [editorState, setEditorState] = useState<
    Record<PlanKey, PlanEditorState>
  >(() =>
    plans.reduce(
      (catalog, plan) => {
        catalog[plan.key] = toPlanEditorState(plan);
        return catalog;
      },
      {} as Record<PlanKey, PlanEditorState>,
    ),
  );

  const orderedPlans = useMemo(
    () => PLAN_ORDER.map((planKey) => plansState[planKey]),
    [plansState],
  );
  const visibleLimitDetailOrder = useMemo(
    () =>
      PLAN_LIMIT_DETAIL_ORDER.filter((detailKey) => detailKey !== "attempts"),
    [],
  );

  function updateField(
    planKey: PlanKey,
    field: keyof PlanEditorState,
    value: string,
  ) {
    setEditorState((current) => ({
      ...current,
      [planKey]: {
        ...current[planKey],
        [field]: value,
      },
    }));
  }

  function handleSave(planKey: PlanKey) {
    const draft = editorState[planKey];
    setPendingPlanKey(planKey);

    startTransition(async () => {
      try {
        const updatedPlan = await savePlanLimits({
          key: planKey,
          price: parseRequiredNumber(
            draft.price,
            messages.plans.editor.monthlyPrice,
            messages.plans.editor,
          ),
          aiCallsPerMonth: parseRequiredNumber(
            draft.aiCallsPerMonth,
            messages.plans.editor.aiCallsPerMonth,
            messages.plans.editor,
          ),
          reportsPerMonth: parseOptionalNumber(
            draft.reportsPerMonth,
            messages.plans.editor.reportsPerMonth,
            messages.plans.editor,
          ),
          quizzesPerMonth: parseOptionalNumber(
            draft.quizzesPerMonth,
            messages.plans.editor.quizzesPerMonth,
            messages.plans.editor,
          ),
          attemptsPerMonth: parseOptionalNumber(
            draft.attemptsPerMonth,
            messages.plans.editor.attemptsPerMonth,
            messages.plans.editor,
          ),
          wordBanks: parseOptionalNumber(
            draft.wordBanks,
            messages.plans.editor.wordBanks,
            messages.plans.editor,
          ),
        });

        setPlansState((current) => ({
          ...current,
          [planKey]: updatedPlan,
        }));
        setEditorState((current) => ({
          ...current,
          [planKey]: toPlanEditorState(updatedPlan),
        }));
        toast.success(
          messages.plans.editor.saved(
            getLocalizedPlanName(messages, updatedPlan.key),
          ),
        );
        router.refresh();
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : messages.plans.editor.saveFailed,
        );
      } finally {
        setPendingPlanKey(null);
      }
    });
  }

  return (
    <div className="space-y-6">
      {showHeader ? (
        <div className="border-b border-border/50 pb-4">
          <h1 className="text-2xl font-bold tracking-tight">
            {messages.plans.title}
          </h1>
          <p className="text-sm text-muted-foreground">
            {messages.plans.description}
          </p>
        </div>
      ) : null}

      <div className="grid gap-3 md:grid-cols-3">
        {orderedPlans.map((plan) => {
          const visuals = getPlanVisuals(plan.key);
          const Icon = visuals.icon;
          const isCurrent = currentPlanKey === plan.key;
          const planName = getLocalizedPlanName(messages, plan.key);
          const planDescription = getLocalizedPlanDescription(
            messages,
            plan.key,
          );

          return (
            <Card
              key={plan.key}
              className={cn(
                "border-border/70 bg-card/70 shadow-xs",
                isCurrent
                  ? "border-primary/50 bg-primary/[0.04] ring-1 ring-primary/20"
                  : plan.highlighted
                    ? "border-primary/30"
                    : "",
              )}
            >
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    {planName}
                  </CardTitle>
                  {isCurrent ? (
                    <Badge className="text-[11px]">
                      {messages.plans.currentBadge}
                    </Badge>
                  ) : plan.highlighted ? (
                    <Badge variant="secondary" className="text-[11px]">
                      {messages.plans.popularBadge}
                    </Badge>
                  ) : null}
                </div>
                <div
                  className={cn(
                    "flex h-7 w-7 shrink-0 items-center justify-center rounded-md",
                    visuals.iconClassName,
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                <div className="space-y-1">
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-bold tabular-nums">
                      {plan.price === 0
                        ? messages.plans.freePrice
                        : `$${plan.price}`}
                    </span>
                    {plan.price > 0 ? (
                      <span className="text-xs text-muted-foreground">
                        {messages.plans.perMonth}
                      </span>
                    ) : null}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {planDescription}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  <div className="rounded-lg border border-border/55 bg-background/50 px-2.5 py-1.5">
                    <p className="text-sm font-semibold tabular-nums">
                      {fmtLimit(plan.aiCallsPerMonth)}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      <InfoLabel
                        label={messages.plans.usageLabels.aiCalls}
                        description={
                          getLocalizedPlanLimitDetail(messages, "aiCalls")
                            .description
                        }
                      />
                    </p>
                  </div>
                  <div className="rounded-lg border border-border/55 bg-background/50 px-2.5 py-1.5">
                    <p className="text-sm font-semibold tabular-nums">
                      {fmtLimit(plan.reportsPerMonth)}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      <InfoLabel
                        label={messages.plans.usageLabels.reports}
                        description={
                          getLocalizedPlanLimitDetail(messages, "reports")
                            .description
                        }
                      />
                    </p>
                  </div>
                  <div className="rounded-lg border border-border/55 bg-background/50 px-2.5 py-1.5">
                    <p className="text-sm font-semibold tabular-nums">
                      {fmtLimit(plan.quizzesPerMonth)}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      <InfoLabel
                        label={messages.plans.usageLabels.quizzes}
                        description={
                          getLocalizedPlanLimitDetail(messages, "quizzes")
                            .description
                        }
                      />
                    </p>
                  </div>
                  <div className="rounded-lg border border-border/55 bg-background/50 px-2.5 py-1.5">
                    <p className="text-sm font-semibold tabular-nums">
                      {fmtLimit(plan.attemptsPerMonth)}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      <InfoLabel
                        label={messages.plans.usageLabels.attempts}
                        description={
                          getLocalizedPlanLimitDetail(messages, "attempts")
                            .description
                        }
                      />
                    </p>
                  </div>
                  <div className="rounded-lg border border-border/55 bg-background/50 px-2.5 py-1.5">
                    <p className="text-sm font-semibold tabular-nums">
                      {fmtLimit(plan.wordBanks)}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      <InfoLabel
                        label={messages.plans.usageLabels.wordBanks}
                        description={
                          getLocalizedPlanLimitDetail(messages, "wordBanks")
                            .description
                        }
                      />
                    </p>
                  </div>
                </div>

                <ul className="space-y-1.5 text-xs text-muted-foreground">
                  {getLocalizedPlanFeatures(messages, plan).map((feature) => (
                    <li key={feature} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="space-y-3">
        <div className="space-y-0.5">
          <h2 className="text-base font-semibold tracking-tight">
            {messages.plans.howLimitsWorkTitle}
          </h2>
          <p className="text-xs text-muted-foreground">
            {messages.plans.howLimitsWorkDescription}
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {visibleLimitDetailOrder.map((detailKey) => {
            const detail = PLAN_LIMIT_DETAILS[detailKey];
            const localizedDetail = getLocalizedPlanLimitDetail(
              messages,
              detailKey,
            );

            return (
              <Card
                key={detailKey}
                className="border-border/70 bg-card/70 shadow-xs"
              >
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    {localizedDetail.title}
                  </CardTitle>
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                    <detail.icon className="h-3.5 w-3.5" />
                  </div>
                </CardHeader>
                <CardContent className="space-y-1.5 text-xs text-muted-foreground">
                  <p>{localizedDetail.description}</p>
                  {localizedDetail.extra ? (
                    <p className="text-[11px] leading-relaxed text-muted-foreground/85">
                      {localizedDetail.extra}
                    </p>
                  ) : null}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {isSuperadmin ? (
        <div className="space-y-3">
          <div className="space-y-0.5 border-t border-border/50 pt-4">
            <h2 className="text-base font-semibold tracking-tight">
              {messages.plans.editor.title}
            </h2>
            <p className="text-xs text-muted-foreground">
              {messages.plans.editor.description}
            </p>
          </div>

          <div className="grid gap-3 xl:grid-cols-3">
            {orderedPlans.map((plan) => {
              const visuals = getPlanVisuals(plan.key);
              const Icon = visuals.icon;
              const draft = editorState[plan.key];
              const savingThisPlan = isPending && pendingPlanKey === plan.key;

              return (
                <Card
                  key={`${plan.key}-editor`}
                  className="border-border/70 bg-card/70 shadow-xs"
                >
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <div>
                      <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                        {getLocalizedPlanName(messages, plan.key)}
                      </CardTitle>
                      <CardDescription className="mt-1 text-xs">
                        {getLocalizedPlanDescription(messages, plan.key)}
                      </CardDescription>
                    </div>
                    <div
                      className={cn(
                        "flex h-7 w-7 shrink-0 items-center justify-center rounded-md",
                        visuals.iconClassName,
                      )}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-1.5">
                          <Label
                            htmlFor={`${plan.key}-price`}
                            className="text-xs"
                          >
                            {messages.plans.editor.monthlyPrice}
                          </Label>
                          <InfoLabel
                            label=""
                            className="[&>span:first-child]:sr-only"
                            description={
                              getLocalizedPlanLimitDetail(messages, "price")
                                .description
                            }
                          />
                        </div>
                        <Input
                          id={`${plan.key}-price`}
                          type="number"
                          min="0"
                          step="1"
                          value={draft.price}
                          onChange={(event) =>
                            updateField(plan.key, "price", event.target.value)
                          }
                        />
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center gap-1.5">
                          <Label
                            htmlFor={`${plan.key}-ai-calls`}
                            className="text-xs"
                          >
                            {messages.plans.editor.aiCallsPerMonth}
                          </Label>
                          <InfoLabel
                            label=""
                            className="[&>span:first-child]:sr-only"
                            description={
                              getLocalizedPlanLimitDetail(messages, "aiCalls")
                                .description
                            }
                          />
                        </div>
                        <Input
                          id={`${plan.key}-ai-calls`}
                          type="number"
                          min="0"
                          step="1"
                          value={draft.aiCallsPerMonth}
                          onChange={(event) =>
                            updateField(
                              plan.key,
                              "aiCallsPerMonth",
                              event.target.value,
                            )
                          }
                        />
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center gap-1.5">
                          <Label
                            htmlFor={`${plan.key}-reports`}
                            className="text-xs"
                          >
                            {messages.plans.editor.reportsPerMonth}
                          </Label>
                          <InfoLabel
                            label=""
                            className="[&>span:first-child]:sr-only"
                            description={
                              getLocalizedPlanLimitDetail(messages, "reports")
                                .description
                            }
                          />
                        </div>
                        <Input
                          id={`${plan.key}-reports`}
                          type="number"
                          min="0"
                          step="1"
                          placeholder={messages.plans.editor.reportsPlaceholder}
                          value={draft.reportsPerMonth}
                          onChange={(event) =>
                            updateField(
                              plan.key,
                              "reportsPerMonth",
                              event.target.value,
                            )
                          }
                        />
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center gap-1.5">
                          <Label
                            htmlFor={`${plan.key}-quizzes`}
                            className="text-xs"
                          >
                            {messages.plans.editor.quizzesPerMonth}
                          </Label>
                          <InfoLabel
                            label=""
                            className="[&>span:first-child]:sr-only"
                            description={
                              getLocalizedPlanLimitDetail(messages, "quizzes")
                                .description
                            }
                          />
                        </div>
                        <Input
                          id={`${plan.key}-quizzes`}
                          type="number"
                          min="0"
                          step="1"
                          placeholder={
                            messages.plans.editor.unlimitedPlaceholder
                          }
                          value={draft.quizzesPerMonth}
                          onChange={(event) =>
                            updateField(
                              plan.key,
                              "quizzesPerMonth",
                              event.target.value,
                            )
                          }
                        />
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center gap-1.5">
                          <Label
                            htmlFor={`${plan.key}-attempts`}
                            className="text-xs"
                          >
                            {messages.plans.editor.attemptsPerMonth}
                          </Label>
                          <InfoLabel
                            label=""
                            className="[&>span:first-child]:sr-only"
                            description={
                              getLocalizedPlanLimitDetail(messages, "attempts")
                                .description
                            }
                          />
                        </div>
                        <Input
                          id={`${plan.key}-attempts`}
                          type="number"
                          min="0"
                          step="1"
                          placeholder={
                            messages.plans.editor.unlimitedPlaceholder
                          }
                          value={draft.attemptsPerMonth}
                          onChange={(event) =>
                            updateField(
                              plan.key,
                              "attemptsPerMonth",
                              event.target.value,
                            )
                          }
                        />
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center gap-1.5">
                          <Label
                            htmlFor={`${plan.key}-word-banks`}
                            className="text-xs"
                          >
                            {messages.plans.editor.wordBanks}
                          </Label>
                          <InfoLabel
                            label=""
                            className="[&>span:first-child]:sr-only"
                            description={
                              getLocalizedPlanLimitDetail(messages, "wordBanks")
                                .description
                            }
                          />
                        </div>
                        <Input
                          id={`${plan.key}-word-banks`}
                          type="number"
                          min="0"
                          step="1"
                          placeholder={
                            messages.plans.editor.unlimitedPlaceholder
                          }
                          value={draft.wordBanks}
                          onChange={(event) =>
                            updateField(
                              plan.key,
                              "wordBanks",
                              event.target.value,
                            )
                          }
                        />
                      </div>
                    </div>

                    <p className="text-[11px] text-muted-foreground">
                      {messages.plans.editor.helperText}
                    </p>

                    <Button
                      size="sm"
                      onClick={() => handleSave(plan.key)}
                      disabled={savingThisPlan}
                      className="w-full"
                    >
                      <Save className="mr-1.5 h-3.5 w-3.5" />
                      {savingThisPlan
                        ? messages.plans.editor.saving
                        : messages.plans.editor.save}
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
