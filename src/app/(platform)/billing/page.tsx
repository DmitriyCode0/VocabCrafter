import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { BillingPageHeader } from "@/components/billing/billing-page-header";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  CreditCard,
  Captions,
  Cpu,
  Zap,
  TrendingUp,
  BookOpen,
  Crown,
  Check,
  Database,
} from "lucide-react";
import type { Role } from "@/types/roles";
import { fmtLimit } from "@/lib/plans";
import { getPlan } from "@/lib/plans-server";
import {
  normalizeAppLanguage,
  type AppLanguage,
} from "@/lib/i18n/app-language";
import { formatMonthNameForAppLanguage } from "@/lib/i18n/format";
import { getAppMessages, type AppMessages } from "@/lib/i18n/messages";
import {
  getLocalizedPlanFeatures,
  getLocalizedPlanName,
} from "@/lib/i18n/plans";
import {
  AUDIO_TOKENS_PER_SECOND,
  GEMINI_STT_INPUT_COST_PER_MILLION,
  GEMINI_STT_OUTPUT_COST_PER_MILLION,
  GEMINI_TEXT_INPUT_COST_PER_MILLION,
  GEMINI_TEXT_OUTPUT_COST_PER_MILLION,
  GEMINI_TTS_INPUT_COST_PER_MILLION,
  GEMINI_TTS_OUTPUT_COST_PER_MILLION,
  calculateSttCostUsd,
  calculateTextCostUsd,
  calculateTtsCostUsd,
  isSpeechToTextFeature,
} from "@/lib/ai/usage";
import {
  GEMINI_MODEL,
  GEMINI_TRANSCRIPTION_MODEL,
  GEMINI_TTS_MODEL,
} from "@/lib/gemini/client";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

function pct(used: number, total: number) {
  if (!isFinite(total) || total === 0) return 0;
  return Math.min(100, Math.round((used / total) * 100));
}

function formatApproxUsd(value: number) {
  const digits = value > 0 && value < 0.01 ? 4 : 2;
  return `$${value.toFixed(digits)}`;
}

function isCurrentMonth(
  isoString: string | null | undefined,
  monthStart: Date,
) {
  if (!isoString) {
    return false;
  }

  const date = new Date(isoString);
  return (
    date.getUTCFullYear() === monthStart.getUTCFullYear() &&
    date.getUTCMonth() === monthStart.getUTCMonth()
  );
}

export default async function BillingPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, plan, ai_calls_this_month, ai_calls_reset_at, app_language")
    .eq("id", user.id)
    .single();
  if (!profile) redirect("/login");

  const role = profile.role as Role;
  const appLanguage = normalizeAppLanguage(profile.app_language);
  const messages = getAppMessages(appLanguage);
  const plan = await getPlan(profile.plan);
  const isSuperadmin = role === "superadmin";

  const resetAt = new Date(profile.ai_calls_reset_at);
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  let aiCallsUsed = profile.ai_calls_this_month ?? 0;
  if (resetAt < monthStart) {
    aiCallsUsed = 0;
    supabase
      .from("profiles")
      .update({
        ai_calls_this_month: 0,
        ai_calls_reset_at: monthStart.toISOString(),
      })
      .eq("id", user.id)
      .then(() => {});
  }

  const monthISO = monthStart.toISOString();

  let quizUsed = 0;
  let wbUsed = 0;

  if (!isSuperadmin) {
    const [myMonthlyQuizzesResult, myWordBanksResult] = await Promise.all([
      supabase
        .from("quizzes")
        .select("*", { count: "exact", head: true })
        .eq("creator_id", user.id)
        .gte("created_at", monthISO),
      supabase
        .from("word_banks")
        .select("*", { count: "exact", head: true })
        .eq("user_id", user.id),
    ]);

    quizUsed = myMonthlyQuizzesResult.count ?? 0;
    wbUsed = myWordBanksResult.count ?? 0;
  }

  return (
    <div className="space-y-5">
      <BillingPageHeader
        currentSection="usage"
        title={messages.billing.title}
        description={
          isSuperadmin
            ? messages.billing.adminDescription
            : messages.billing.userDescription
        }
      />

      {!isSuperadmin ? (
        <Card className="border-primary/30 bg-card/70 shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                {messages.billing.currentPlanTitle(
                  getLocalizedPlanName(messages, plan.key),
                )}
              </CardTitle>
              <Badge variant={plan.badge} className="text-[11px]">
                {plan.price === 0
                  ? messages.billing.freeBadge
                  : messages.billing.paidBadge(plan.price)}
              </Badge>
            </div>
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-amber-500/15 text-amber-500">
              <Crown className="h-3.5 w-3.5" />
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-muted-foreground">
                {plan.key === "free"
                  ? messages.billing.freePlanDescription
                  : messages.billing.subscribedDescription(
                      getLocalizedPlanName(messages, plan.key),
                    )}
              </p>
              <Button
                asChild
                variant="outline"
                size="sm"
                className="h-7 shrink-0 px-2.5 text-xs"
              >
                <Link href="/billing/plans" prefetch={false}>
                  {messages.billing.plansTab}
                </Link>
              </Button>
            </div>
            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {getLocalizedPlanFeatures(messages, plan).map((f) => (
                <li
                  key={f}
                  className="flex items-start gap-2 text-xs text-foreground/90"
                >
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}

      {isSuperadmin ? (
        <SuperadminOverviewCards
          appLanguage={appLanguage}
          messages={messages}
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <UsageMeter
            title={messages.billing.usageTitles.aiCalls}
            icon={<Cpu className="h-3.5 w-3.5" />}
            iconBgClass="bg-violet-500/10 text-violet-400"
            used={aiCallsUsed}
            limit={plan.aiCallsPerMonth}
            color="bg-violet-500"
            messages={messages}
          />
          <UsageMeter
            title={messages.billing.usageTitles.quizzesCreated}
            icon={<BookOpen className="h-3.5 w-3.5" />}
            iconBgClass="bg-sky-500/10 text-sky-400"
            used={quizUsed}
            limit={plan.quizzesPerMonth}
            color="bg-sky-500"
            messages={messages}
          />
          <UsageMeter
            title={messages.billing.usageTitles.wordBanks}
            icon={<Database className="h-3.5 w-3.5" />}
            iconBgClass="bg-amber-500/10 text-amber-400"
            used={wbUsed}
            limit={plan.wordBanks}
            color="bg-amber-500"
            isTotal
            messages={messages}
          />
        </div>
      )}

      {role === "superadmin" ? (
        <AdminUsageSection appLanguage={appLanguage} messages={messages} />
      ) : null}
    </div>
  );
}

async function SuperadminOverviewCards({
  appLanguage,
  messages,
}: {
  appLanguage: AppLanguage;
  messages: AppMessages;
}) {
  const supabaseAdmin = createAdminClient();

  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const monthISO = monthStart.toISOString();

  const [
    profilesResult,
    totalQuizzesResult,
    monthlyQuizzesResult,
    totalWordBanksResult,
  ] = await Promise.all([
    supabaseAdmin
      .from("profiles")
      .select("ai_calls_this_month, ai_calls_reset_at"),
    supabaseAdmin.from("quizzes").select("id", { count: "exact", head: true }),
    supabaseAdmin
      .from("quizzes")
      .select("id", { count: "exact", head: true })
      .gte("created_at", monthISO),
    supabaseAdmin
      .from("word_banks")
      .select("id", { count: "exact", head: true }),
  ]);

  const totalAiCallsThisMonth = (profilesResult.data ?? []).reduce(
    (sum, profile) => {
      if (!isCurrentMonth(profile.ai_calls_reset_at, monthStart)) {
        return sum;
      }

      return sum + (profile.ai_calls_this_month ?? 0);
    },
    0,
  );
  const totalQuizzes = totalQuizzesResult.count ?? 0;
  const monthlyQuizzes = monthlyQuizzesResult.count ?? 0;
  const totalWordBanks = totalWordBanksResult.count ?? 0;
  const monthLabel = formatMonthNameForAppLanguage(appLanguage, new Date());

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <PlatformStatCard
        title={messages.billing.usageTitles.aiCalls}
        icon={<Cpu className="h-3.5 w-3.5" />}
        iconBgClass="bg-violet-500/10 text-violet-400"
        value={totalAiCallsThisMonth.toLocaleString()}
        description={messages.billing.platformDescriptions.aiCalls(monthLabel)}
      />
      <PlatformStatCard
        title={messages.billing.usageTitles.quizzesCreated}
        icon={<BookOpen className="h-3.5 w-3.5" />}
        iconBgClass="bg-sky-500/10 text-sky-400"
        value={totalQuizzes.toLocaleString()}
        description={messages.billing.platformDescriptions.quizzesCreated(
          monthlyQuizzes.toLocaleString(),
        )}
      />
      <PlatformStatCard
        title={messages.billing.usageTitles.wordBanks}
        icon={<Database className="h-3.5 w-3.5" />}
        iconBgClass="bg-amber-500/10 text-amber-400"
        value={totalWordBanks.toLocaleString()}
        description={messages.billing.platformDescriptions.wordBanks}
      />
    </div>
  );
}

function PlatformStatCard({
  title,
  icon,
  iconBgClass,
  value,
  description,
  cardClassName,
}: {
  title: string;
  icon: React.ReactNode;
  iconBgClass: string;
  value: string;
  description: string;
  cardClassName?: string;
}) {
  return (
    <Card
      className={cn(
        "border-border/70 bg-card/70 shadow-xs",
        cardClassName,
      )}
    >
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          {title}
        </CardTitle>
        <div
          className={cn(
            "flex h-7 w-7 shrink-0 items-center justify-center rounded-md",
            iconBgClass,
          )}
        >
          {icon}
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold tabular-nums">{value}</div>
        <p className="mt-1 text-xs text-muted-foreground">{description}</p>
      </CardContent>
    </Card>
  );
}

function UsageMeter({
  title,
  icon,
  iconBgClass,
  used,
  limit,
  color,
  isTotal,
  messages,
}: {
  title: string;
  icon: React.ReactNode;
  iconBgClass: string;
  used: number;
  limit: number;
  color: string;
  isTotal?: boolean;
  messages: AppMessages;
}) {
  const percentage = pct(used, limit);
  const isWarning = percentage >= 80;
  const isOver = percentage >= 100;

  return (
    <Card
      className={cn(
        "shadow-xs",
        isOver
          ? "border-destructive/45 bg-destructive/[0.05]"
          : isWarning
            ? "border-amber-500/40 bg-amber-500/[0.05]"
            : "border-border/70 bg-card/70",
      )}
    >
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          {title}
        </CardTitle>
        <div
          className={cn(
            "flex h-7 w-7 shrink-0 items-center justify-center rounded-md",
            iconBgClass,
          )}
        >
          {icon}
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="flex items-baseline justify-between gap-2">
          <div className="text-2xl font-bold tabular-nums">
            {used.toLocaleString()}{" "}
            <span className="text-sm font-normal text-muted-foreground">
              / {fmtLimit(limit)}
            </span>
          </div>
          {isFinite(limit) ? (
            <span className="text-xs font-medium tabular-nums text-muted-foreground">
              {percentage}%
            </span>
          ) : null}
        </div>
        <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div
            className={cn(
              "h-full rounded-full transition-all",
              isOver ? "bg-destructive" : isWarning ? "bg-amber-500" : color,
            )}
            style={{ width: `${Math.min(percentage, 100)}%` }}
          />
        </div>
        <p className="text-xs text-muted-foreground">
          {isFinite(limit)
            ? isTotal
              ? messages.billing.remaining(
                  Math.max(0, limit - used).toLocaleString(),
                )
              : messages.billing.remainingThisMonth(
                  Math.max(0, limit - used).toLocaleString(),
                )
            : messages.billing.unlimited}
        </p>
      </CardContent>
    </Card>
  );
}

async function AdminUsageSection({
  appLanguage,
  messages,
}: {
  appLanguage: AppLanguage;
  messages: AppMessages;
}) {
  const supabaseAdmin = createAdminClient();

  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const monthISO = monthStart.toISOString();
  const monthLabel = formatMonthNameForAppLanguage(appLanguage, new Date());

  const [profilesResult, monthlyUsageEventsResult] = await Promise.all([
    supabaseAdmin
      .from("profiles")
      .select("ai_calls_this_month, ai_calls_reset_at"),
    supabaseAdmin
      .from("ai_usage_events")
      .select(
        "feature, request_type, prompt_tokens, response_tokens, audio_output_tokens, is_estimated",
      )
      .gte("created_at", monthISO),
  ]);

  if (profilesResult.error || monthlyUsageEventsResult.error) {
    console.error("Failed to load AI billing metrics:", {
      profilesError: profilesResult.error,
      usageEventsError: monthlyUsageEventsResult.error,
    });

    return (
      <Card className="border-destructive/40 bg-destructive/[0.05] shadow-xs">
        <CardHeader className="pb-2">
          <CardTitle className="text-xs font-medium uppercase tracking-wider text-destructive">
            {messages.billing.loadFailedTitle}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-xs text-muted-foreground">
            {messages.billing.loadFailedDescription}
          </p>
        </CardContent>
      </Card>
    );
  }

  const totalAiCallsThisMonth = (profilesResult.data ?? []).reduce(
    (sum, profile) => {
      if (!isCurrentMonth(profile.ai_calls_reset_at, monthStart)) {
        return sum;
      }

      return sum + (profile.ai_calls_this_month ?? 0);
    },
    0,
  );
  const monthlyUsageEvents = monthlyUsageEventsResult.data ?? [];
  const speechToTextEvents = monthlyUsageEvents.filter(
    (event) =>
      event.request_type === "text" && isSpeechToTextFeature(event.feature),
  );
  const textEvents = monthlyUsageEvents.filter(
    (event) =>
      event.request_type === "text" && !isSpeechToTextFeature(event.feature),
  );
  const ttsEvents = monthlyUsageEvents.filter(
    (event) => event.request_type === "tts",
  );

  const textRequestCount = textEvents.length;
  const speechToTextRequestCount = speechToTextEvents.length;
  const ttsRequestCount = ttsEvents.length;
  const trackedRequestCount = monthlyUsageEvents.length;
  const estimatedEventCount = monthlyUsageEvents.filter(
    (event) => event.is_estimated,
  ).length;
  const legacyCombinedCalls = Math.max(
    0,
    totalAiCallsThisMonth - trackedRequestCount,
  );

  const textPromptTokens = textEvents.reduce(
    (sum, event) => sum + (event.prompt_tokens ?? 0),
    0,
  );
  const textResponseTokens = textEvents.reduce(
    (sum, event) => sum + (event.response_tokens ?? 0),
    0,
  );
  const speechToTextPromptTokens = speechToTextEvents.reduce(
    (sum, event) => sum + (event.prompt_tokens ?? 0),
    0,
  );
  const speechToTextResponseTokens = speechToTextEvents.reduce(
    (sum, event) => sum + (event.response_tokens ?? 0),
    0,
  );
  const ttsPromptTokens = ttsEvents.reduce(
    (sum, event) => sum + (event.prompt_tokens ?? 0),
    0,
  );
  const ttsAudioOutputTokens = ttsEvents.reduce(
    (sum, event) => sum + (event.audio_output_tokens ?? 0),
    0,
  );

  const textCost = calculateTextCostUsd(textPromptTokens, textResponseTokens);
  const speechToTextCost = calculateSttCostUsd(
    speechToTextPromptTokens,
    speechToTextResponseTokens,
  );
  const ttsCost = calculateTtsCostUsd(ttsPromptTokens, ttsAudioOutputTokens);
  const totalTrackedCost = textCost + speechToTextCost + ttsCost;

  return (
    <div className="space-y-4">
      <div className="space-y-0.5 border-t border-border/50 pt-4">
        <h2 className="text-base font-semibold tracking-tight">
          {messages.billing.platformAiUsageTitle}
        </h2>
        <p className="text-xs text-muted-foreground">
          {messages.billing.platformAiUsageDescription(
            GEMINI_MODEL,
            GEMINI_TTS_MODEL,
            GEMINI_TRANSCRIPTION_MODEL,
            monthLabel,
          )}
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <PlatformStatCard
          title={messages.billing.usageTitles.generalTextRequests}
          icon={<Cpu className="h-3.5 w-3.5" />}
          iconBgClass="bg-sky-500/10 text-sky-400"
          value={textRequestCount.toLocaleString()}
          description={messages.billing.generalTextRequestsSummary(
            formatApproxUsd(textCost),
            textPromptTokens.toLocaleString(),
            textResponseTokens.toLocaleString(),
          )}
        />
        <PlatformStatCard
          title={messages.billing.usageTitles.speechToTextRequests}
          icon={<Captions className="h-3.5 w-3.5" />}
          iconBgClass="bg-violet-500/10 text-violet-400"
          value={speechToTextRequestCount.toLocaleString()}
          description={messages.billing.speechToTextRequestsSummary(
            formatApproxUsd(speechToTextCost),
            speechToTextPromptTokens.toLocaleString(),
            speechToTextResponseTokens.toLocaleString(),
          )}
        />
        <PlatformStatCard
          title={messages.billing.usageTitles.ttsRequests}
          icon={<Zap className="h-3.5 w-3.5" />}
          iconBgClass="bg-amber-500/10 text-amber-400"
          value={ttsRequestCount.toLocaleString()}
          description={messages.billing.ttsRequestsSummary(
            formatApproxUsd(ttsCost),
            ttsPromptTokens.toLocaleString(),
            ttsAudioOutputTokens.toLocaleString(),
          )}
        />
        <PlatformStatCard
          title={messages.billing.usageTitles.trackedAiCost}
          icon={<CreditCard className="h-3.5 w-3.5" />}
          iconBgClass="bg-emerald-500/15 text-emerald-500"
          cardClassName="border-emerald-500/35 bg-emerald-500/[0.05]"
          value={formatApproxUsd(totalTrackedCost)}
          description={messages.billing.trackedCostSummary(
            trackedRequestCount.toLocaleString(),
            monthLabel,
          )}
        />
        <PlatformStatCard
          title={messages.billing.usageTitles.unallocatedCalls}
          icon={<TrendingUp className="h-3.5 w-3.5" />}
          iconBgClass="bg-muted text-muted-foreground"
          value={legacyCombinedCalls.toLocaleString()}
          description={
            legacyCombinedCalls > 0
              ? messages.billing.unallocatedCallsOld
              : messages.billing.unallocatedCallsNone
          }
        />
      </div>

      <Card className="border-border/70 bg-card/70 shadow-xs">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {messages.billing.pricingBasisTitle}
          </CardTitle>
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
            <CreditCard className="h-3.5 w-3.5" />
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-xs text-muted-foreground">
            {messages.billing.pricingBasisDescription}
          </p>
          <div className="grid gap-3 md:grid-cols-3">
            <div className="space-y-1 rounded-lg border border-border/60 bg-background/50 p-3 text-xs tabular-nums">
              <p className="font-semibold text-foreground">{GEMINI_MODEL}</p>
              <p className="text-muted-foreground">
                {messages.billing.inputTokensPrice(
                  formatApproxUsd(GEMINI_TEXT_INPUT_COST_PER_MILLION),
                )}
              </p>
              <p className="text-muted-foreground">
                {messages.billing.outputTokensPrice(
                  formatApproxUsd(GEMINI_TEXT_OUTPUT_COST_PER_MILLION),
                )}
              </p>
            </div>
            <div className="space-y-1 rounded-lg border border-border/60 bg-background/50 p-3 text-xs tabular-nums">
              <p className="font-semibold text-foreground">
                {GEMINI_TTS_MODEL}
              </p>
              <p className="text-muted-foreground">
                {messages.billing.inputTextTokensPrice(
                  formatApproxUsd(GEMINI_TTS_INPUT_COST_PER_MILLION),
                )}
              </p>
              <p className="text-muted-foreground">
                {messages.billing.outputAudioTokensPrice(
                  formatApproxUsd(GEMINI_TTS_OUTPUT_COST_PER_MILLION),
                )}
              </p>
            </div>
            <div className="space-y-1 rounded-lg border border-border/60 bg-background/50 p-3 text-xs tabular-nums">
              <p className="font-semibold text-foreground">
                {GEMINI_TRANSCRIPTION_MODEL}
              </p>
              <p className="text-muted-foreground">
                {messages.billing.inputAudioTokensPrice(
                  formatApproxUsd(GEMINI_STT_INPUT_COST_PER_MILLION),
                )}
              </p>
              <p className="text-muted-foreground">
                {messages.billing.outputTokensPrice(
                  formatApproxUsd(GEMINI_STT_OUTPUT_COST_PER_MILLION),
                )}
              </p>
            </div>
          </div>
          <div className="space-y-1 text-xs text-muted-foreground">
            <p>{messages.billing.estimationNote(AUDIO_TOKENS_PER_SECOND)}</p>
            <p>{messages.billing.estimatedRequests(estimatedEventCount)}</p>
            {legacyCombinedCalls > 0 ? (
              <p>
                {messages.billing.legacyCombinedCalls(
                  monthLabel,
                  legacyCombinedCalls.toLocaleString(),
                )}
              </p>
            ) : null}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
