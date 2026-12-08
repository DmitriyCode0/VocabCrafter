"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Archive,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  FileText,
  Loader2,
  Minus,
  Pencil,
  PiggyBank,
  Plus,
  RotateCcw,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import {
  buildLessonReport,
  type LessonReportLessonItem,
} from "@/components/lessons/lesson-balance-manager";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { formatAppDate, formatAppDateTime } from "@/lib/dates";
import {
  formatLessonCurrency,
  formatLessonCurrencyInput,
  parseLessonCurrencyInput,
  type LessonBalanceSummaryItem,
} from "@/lib/lessons";
import { cn } from "@/lib/utils";

interface MobileLessonBalanceViewProps {
  summaries: LessonBalanceSummaryItem[];
}

type BalanceFilter = "all" | "needs_topup" | "covered";

function isNeedsTopUp(summary: LessonBalanceSummaryItem): boolean {
  if (summary.balanceCents < 0) return true;
  if (summary.lessonsLeft !== null && summary.lessonsLeft <= 1) return true;
  return false;
}

function getUrgencyRank(summary: LessonBalanceSummaryItem): number {
  if (
    summary.balanceCents < 0 ||
    (summary.lessonsLeft !== null && summary.lessonsLeft < 0)
  ) {
    return 0;
  }
  if (summary.lessonsLeft !== null && summary.lessonsLeft <= 1) {
    return 1;
  }
  return 2;
}

export function MobileLessonBalanceView({
  summaries,
}: MobileLessonBalanceViewProps) {
  const router = useRouter();
  const [filter, setFilter] = useState<BalanceFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const [restoringStudentId, setRestoringStudentId] = useState<string | null>(
    null,
  );

  // Quick Top-Up / Deduct Bottom Sheet state
  const [topUpStudent, setTopUpStudent] =
    useState<LessonBalanceSummaryItem | null>(null);
  const [topUpDirection, setTopUpDirection] = useState<"credit" | "debit">(
    "credit",
  );
  const [amountInput, setAmountInput] = useState("");
  const [topUpNote, setTopUpNote] = useState("");
  const [isSavingTopUp, setIsSavingTopUp] = useState(false);

  // Quick Report Bottom Sheet state
  const [reportStudent, setReportStudent] =
    useState<LessonBalanceSummaryItem | null>(null);
  const [reportLimitInput, setReportLimitInput] = useState("5");
  const [reportText, setReportText] = useState("");
  const [reportLessonCount, setReportLessonCount] = useState<number | null>(
    null,
  );
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [copiedReport, setCopiedReport] = useState(false);

  // Student Detail, Price & History Bottom Sheet state
  const [detailStudentId, setDetailStudentId] = useState<string | null>(null);
  const [historyFilter, setHistoryFilter] = useState<
    "all" | "payments" | "lessons"
  >("all");
  const [isEditingPrice, setIsEditingPrice] = useState(false);
  const [priceInput, setPriceInput] = useState("");
  const [isSavingPrice, setIsSavingPrice] = useState(false);
  const [isConfirmingArchive, setIsConfirmingArchive] = useState(false);
  const [isArchiving, setIsArchiving] = useState(false);

  const activeSummaries = useMemo(
    () => summaries.filter((s) => !s.archivedAt),
    [summaries],
  );
  const archivedSummaries = useMemo(
    () => summaries.filter((s) => Boolean(s.archivedAt)),
    [summaries],
  );

  const metrics = useMemo(() => {
    const needsTopUpCount = activeSummaries.filter(isNeedsTopUp).length;
    const netBalanceCents = activeSummaries.reduce(
      (sum, s) => sum + s.balanceCents,
      0,
    );
    const coveredCount = activeSummaries.length - needsTopUpCount;
    return {
      needsTopUpCount,
      netBalanceCents,
      coveredCount,
    };
  }, [activeSummaries]);

  const displayedActive = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeSummaries
      .filter((s) => {
        if (filter === "needs_topup" && !isNeedsTopUp(s)) return false;
        if (filter === "covered" && isNeedsTopUp(s)) return false;
        if (q && !s.participantName.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort(
        (left, right) =>
          getUrgencyRank(left) - getUrgencyRank(right) ||
          left.participantName.localeCompare(right.participantName, undefined, {
            sensitivity: "base",
          }),
      );
  }, [activeSummaries, filter, searchQuery]);

  const detailStudent = useMemo(
    () =>
      detailStudentId
        ? (summaries.find((s) => s.participantId === detailStudentId) ?? null)
        : null,
    [detailStudentId, summaries],
  );

  const filteredDetailHistory = useMemo(() => {
    if (!detailStudent) return [];
    return detailStudent.historyEntries.filter((entry) => {
      if (historyFilter === "payments") {
        return entry.type === "payment" || entry.type === "deduction";
      }
      if (historyFilter === "lessons") {
        return entry.type === "lesson";
      }
      return true;
    });
  }, [detailStudent, historyFilter]);

  function openTopUpSheet(
    student: LessonBalanceSummaryItem,
    direction: "credit" | "debit" = "credit",
  ) {
    setTopUpStudent(student);
    setTopUpDirection(direction);
    setAmountInput("");
    setTopUpNote("");
  }

  async function handleSaveTopUp() {
    if (!topUpStudent) return;
    const amountCents = parseLessonCurrencyInput(amountInput);
    if (amountCents === null || amountCents <= 0) {
      toast.error("Please enter a valid amount");
      return;
    }

    setIsSavingTopUp(true);
    try {
      const response = await fetch(
        `/api/lessons/financials/${topUpStudent.participantId}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            amountCents,
            direction: topUpDirection,
            note: topUpNote.trim() || null,
          }),
        },
      );
      const data = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;
      if (!response.ok) {
        throw new Error(data?.error || "Failed to save balance change");
      }

      toast.success(
        topUpDirection === "debit"
          ? `Deducted ${formatLessonCurrency(amountCents)} from ${topUpStudent.participantName}.`
          : `Added ${formatLessonCurrency(amountCents)} to ${topUpStudent.participantName}.`,
      );
      setTopUpStudent(null);
      setAmountInput("");
      setTopUpNote("");
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to save balance change",
      );
    } finally {
      setIsSavingTopUp(false);
    }
  }

  async function fetchReportForStudent(
    student: LessonBalanceSummaryItem,
    limit: number,
  ) {
    setIsGeneratingReport(true);
    setCopiedReport(false);
    try {
      const response = await fetch(
        `/api/lessons/reports/${student.participantId}?limit=${limit}`,
      );
      const data = (await response.json().catch(() => null)) as {
        error?: string;
        lessons?: LessonReportLessonItem[];
      } | null;

      if (!response.ok) {
        throw new Error(data?.error || "Failed to generate lesson report");
      }

      const lessons = data?.lessons ?? [];
      setReportLessonCount(lessons.length);
      setReportText(buildLessonReport(student.participantName, lessons));
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to generate lesson report",
      );
    } finally {
      setIsGeneratingReport(false);
    }
  }

  function openReportSheet(student: LessonBalanceSummaryItem) {
    setReportStudent(student);
    setReportLimitInput("5");
    setReportText("");
    setReportLessonCount(null);
    setCopiedReport(false);
    void fetchReportForStudent(student, 5);
  }

  function handleSelectReportPreset(preset: number) {
    if (!reportStudent) return;
    setReportLimitInput(String(preset));
    void fetchReportForStudent(reportStudent, preset);
  }

  function handleCustomGenerateReport() {
    if (!reportStudent) return;
    const limit = Number(reportLimitInput);
    if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
      toast.error("Please enter a whole number between 1 and 50");
      return;
    }
    void fetchReportForStudent(reportStudent, limit);
  }

  async function handleCopyReport() {
    if (!reportStudent || !reportText) return;
    try {
      await navigator.clipboard.writeText(reportText);
      setCopiedReport(true);
      toast.success(`Copied report for ${reportStudent.participantName}.`);
    } catch {
      toast.error("Failed to copy lesson report");
    }
  }

  function openDetailSheet(student: LessonBalanceSummaryItem) {
    setDetailStudentId(student.participantId);
    setHistoryFilter("all");
    setIsEditingPrice(false);
    setPriceInput(formatLessonCurrencyInput(student.lessonPriceCents));
    setIsConfirmingArchive(false);
  }

  async function handleSavePrice() {
    if (!detailStudent) return;
    const lessonPriceCents = parseLessonCurrencyInput(priceInput);
    if (lessonPriceCents === null) {
      toast.error("Please enter a valid lesson price");
      return;
    }

    setIsSavingPrice(true);
    try {
      const response = await fetch(
        `/api/lessons/financials/${detailStudent.participantId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lessonPriceCents }),
        },
      );
      const data = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;
      if (!response.ok) {
        throw new Error(data?.error || "Failed to update lesson price");
      }

      toast.success(`Updated lesson price for ${detailStudent.participantName}.`);
      setIsEditingPrice(false);
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to update lesson price",
      );
    } finally {
      setIsSavingPrice(false);
    }
  }

  async function handleArchiveToggle(
    student: LessonBalanceSummaryItem,
    action: "archive" | "restore",
  ) {
    if (action === "restore") {
      setRestoringStudentId(student.participantId);
    } else {
      setIsArchiving(true);
    }

    try {
      const response = await fetch("/api/connections", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: student.participantId,
          action,
        }),
      });
      const data = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;
      if (!response.ok) {
        throw new Error(data?.error || "Failed to update archive status");
      }

      toast.success(
        action === "restore"
          ? `Restored ${student.participantName} to active students.`
          : `Moved ${student.participantName} to archive.`,
      );
      if (action === "archive") {
        setDetailStudentId(null);
      }
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to update archive status",
      );
    } finally {
      setIsArchiving(false);
      setRestoringStudentId(null);
    }
  }

  const lessonPresets = topUpDirection === "debit" ? [1, 2, 4] : [1, 4, 8, 10];

  return (
    <div className="space-y-3.5">
      {/* 1. Compact 3-Column Summary Strip */}
      <div className="grid grid-cols-3 divide-x divide-border/60 rounded-xl border border-border/70 bg-card/70 py-2.5 text-center shadow-xs">
        <div className="px-2">
          <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Needs Top-Up
          </p>
          <p
            className={cn(
              "mt-0.5 text-base font-bold tabular-nums",
              metrics.needsTopUpCount > 0
                ? "text-amber-500"
                : "text-emerald-500",
            )}
          >
            {metrics.needsTopUpCount}
          </p>
        </div>
        <div className="px-2">
          <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Net Balance
          </p>
          <p
            className={cn(
              "mt-0.5 truncate text-base font-bold tabular-nums",
              metrics.netBalanceCents < 0
                ? "text-rose-400"
                : metrics.netBalanceCents > 0
                  ? "text-emerald-400"
                  : "text-foreground",
            )}
          >
            {formatLessonCurrency(metrics.netBalanceCents)}
          </p>
        </div>
        <div className="px-2">
          <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Active
          </p>
          <p className="mt-0.5 text-base font-bold tabular-nums">
            {activeSummaries.length}
          </p>
        </div>
      </div>

      {/* 2. Filter Chips & Search */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {(
            [
              { key: "all", label: `All (${activeSummaries.length})` },
              {
                key: "needs_topup",
                label: `Low / Due (${metrics.needsTopUpCount})`,
              },
              { key: "covered", label: `Covered (${metrics.coveredCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={cn(
                "shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                filter === tab.key
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border/70 bg-card/70 text-muted-foreground hover:text-foreground",
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeSummaries.length > 5 ? (
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Find student..."
              className="h-9 bg-card/70 pl-8 text-xs"
            />
          </div>
        ) : null}
      </div>

      {/* 3. Compact Action-First Student Cards */}
      {displayedActive.length > 0 ? (
        <div className="space-y-2.5">
          {displayedActive.map((summary) => {
            const isNegative =
              summary.balanceCents < 0 ||
              (summary.lessonsLeft !== null && summary.lessonsLeft < 0);
            const isLow =
              !isNegative &&
              summary.lessonsLeft !== null &&
              summary.lessonsLeft <= 1;

            return (
              <Card
                key={summary.participantId}
                className={cn(
                  "overflow-hidden border-border/70 bg-card/75 shadow-xs",
                  isNegative && "border-rose-500/40 bg-rose-500/[0.04]",
                  isLow && "border-amber-500/40 bg-amber-500/[0.04]",
                )}
              >
                <CardContent className="space-y-2.5 p-3">
                  {/* Tappable Summary Header -> Opens Detail / History / Price Sheet */}
                  <button
                    type="button"
                    onClick={() => openDetailSheet(summary)}
                    className="flex w-full items-center justify-between gap-2 text-left"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-sm font-semibold text-foreground">
                          {summary.participantName}
                        </span>
                        {isNegative ? (
                          <Badge
                            variant="outline"
                            className="h-4 shrink-0 border-rose-500/35 bg-rose-500/15 px-1.5 text-[10px] font-semibold text-rose-400"
                          >
                            Due
                          </Badge>
                        ) : isLow ? (
                          <Badge
                            variant="outline"
                            className="h-4 shrink-0 border-amber-500/35 bg-amber-500/15 px-1.5 text-[10px] font-semibold text-amber-400"
                          >
                            Low
                          </Badge>
                        ) : summary.lessonsLeft !== null &&
                          summary.lessonsLeft >= 2 ? (
                          <Badge
                            variant="outline"
                            className="h-4 shrink-0 border-emerald-500/35 bg-emerald-500/15 px-1.5 text-[10px] font-semibold text-emerald-400"
                          >
                            Covered
                          </Badge>
                        ) : null}
                      </div>
                      <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                        {formatLessonCurrency(summary.lessonPriceCents)} / lesson
                        {" · "}Tap for history
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5 text-right">
                      <div>
                        <p
                          className={cn(
                            "text-sm font-bold tabular-nums",
                            isNegative
                              ? "text-rose-400"
                              : isLow
                                ? "text-amber-400"
                                : summary.balanceCents > 0
                                  ? "text-emerald-400"
                                  : "text-foreground",
                          )}
                        >
                          {summary.lessonsLeft !== null
                            ? `${summary.lessonsLeft} left`
                            : formatLessonCurrency(summary.balanceCents)}
                        </p>
                        <p className="text-[11px] text-muted-foreground tabular-nums">
                          {formatLessonCurrency(summary.balanceCents)}
                        </p>
                      </div>
                      <ChevronRight className="h-4 w-4 text-muted-foreground/70" />
                    </div>
                  </button>

                  {/* 1-Tap Actions: Quick Top-Up + Auto-Generating Report */}
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      type="button"
                      size="sm"
                      className="h-9 gap-1.5 text-xs font-semibold"
                      onClick={() => openTopUpSheet(summary, "credit")}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Top Up
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-9 gap-1.5 text-xs font-medium"
                      onClick={() => openReportSheet(summary)}
                    >
                      <FileText className="h-3.5 w-3.5" />
                      Report
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card className="border-dashed border-border/70 bg-card/70 shadow-xs">
          <CardContent className="py-8 text-center text-xs text-muted-foreground">
            {activeSummaries.length === 0
              ? "No active students yet."
              : "No students match this filter."}
          </CardContent>
        </Card>
      )}

      {/* 4. Collapsible Archived Students */}
      {archivedSummaries.length > 0 ? (
        <div className="space-y-2.5 border-t border-border/60 pt-3">
          <button
            type="button"
            onClick={() => setShowArchived((prev) => !prev)}
            className="flex w-full items-center justify-between text-left"
          >
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground">
              <Archive className="h-3.5 w-3.5" />
              Archived Students ({archivedSummaries.length})
            </span>
            <ChevronDown
              className={cn(
                "h-4 w-4 text-muted-foreground transition-transform",
                showArchived && "rotate-180",
              )}
            />
          </button>

          {showArchived ? (
            <div className="space-y-2">
              {archivedSummaries.map((student) => (
                <div
                  key={student.participantId}
                  className="flex items-center justify-between gap-2 rounded-xl border border-dashed border-border/70 bg-card/50 px-3 py-2.5"
                >
                  <button
                    type="button"
                    onClick={() => openDetailSheet(student)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="truncate text-sm font-medium">
                      {student.participantName}
                    </p>
                    <p className="text-[11px] text-muted-foreground tabular-nums">
                      Balance: {formatLessonCurrency(student.balanceCents)}
                    </p>
                  </button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={restoringStudentId === student.participantId}
                    onClick={() => handleArchiveToggle(student, "restore")}
                    className="h-8 shrink-0 gap-1 px-2.5 text-xs"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    {restoringStudentId === student.participantId
                      ? "Restoring..."
                      : "Restore"}
                  </Button>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Quick Top-Up / Deduct Bottom Sheet */}
      <Sheet
        open={Boolean(topUpStudent)}
        onOpenChange={(open) => {
          if (!open) {
            setTopUpStudent(null);
          }
        }}
      >
        <SheetContent
          side="bottom"
          className="max-h-[88dvh] gap-0 overflow-y-auto rounded-t-2xl px-4 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))]"
        >
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-muted-foreground/30" />

          {topUpStudent ? (
            <div className="space-y-4">
              <SheetHeader className="p-0 text-left">
                <SheetTitle className="pr-8 text-lg font-semibold">
                  {topUpStudent.participantName}
                </SheetTitle>
                <SheetDescription className="text-left">
                  Current balance:{" "}
                  {formatLessonCurrency(topUpStudent.balanceCents)}
                  {topUpStudent.lessonsLeft !== null
                    ? ` (${topUpStudent.lessonsLeft} left)`
                    : ""}
                </SheetDescription>
              </SheetHeader>

              {/* Inline Top Up vs Deduct Switcher */}
              <div className="grid grid-cols-2 gap-1.5 rounded-lg border bg-muted/40 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setTopUpDirection("credit");
                    setAmountInput("");
                  }}
                  className={cn(
                    "flex h-9 items-center justify-center gap-1.5 rounded-md text-xs font-semibold transition-colors",
                    topUpDirection === "credit"
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Top Up
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTopUpDirection("debit");
                    setAmountInput("");
                  }}
                  className={cn(
                    "flex h-9 items-center justify-center gap-1.5 rounded-md text-xs font-semibold transition-colors",
                    topUpDirection === "debit"
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Minus className="h-3.5 w-3.5" />
                  Deduct
                </button>
              </div>

              {topUpStudent.lessonPriceCents > 0 ? (
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">
                    Package presets (
                    {formatLessonCurrency(topUpStudent.lessonPriceCents)} /
                    lesson)
                  </Label>
                  <div className="grid grid-cols-2 gap-2">
                    {lessonPresets.map((count) => {
                      const totalCents = topUpStudent.lessonPriceCents * count;
                      const formattedInput =
                        formatLessonCurrencyInput(totalCents);
                      const isActive = amountInput === formattedInput;

                      return (
                        <button
                          key={count}
                          type="button"
                          onClick={() => setAmountInput(formattedInput)}
                          className={cn(
                            "flex flex-col items-start rounded-xl border px-3 py-2 text-left transition-colors",
                            isActive
                              ? "border-primary bg-primary/15 text-foreground ring-1 ring-primary"
                              : "border-border/70 bg-muted/25 text-foreground hover:bg-accent/40",
                          )}
                        >
                          <span className="text-xs font-semibold">
                            {topUpDirection === "debit" ? "-" : "+"}
                            {count} lesson{count === 1 ? "" : "s"}
                          </span>
                          <span className="text-[11px] text-muted-foreground tabular-nums">
                            {formatLessonCurrency(totalCents)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              <div className="space-y-2">
                <Label htmlFor="mobile-topup-amount">Amount</Label>
                <Input
                  id="mobile-topup-amount"
                  type="number"
                  inputMode="decimal"
                  min="0.01"
                  step="0.01"
                  value={amountInput}
                  onChange={(event) => setAmountInput(event.target.value)}
                  placeholder="0.00"
                  className="h-11 text-base tabular-nums"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="mobile-topup-note">Note (optional)</Label>
                <Input
                  id="mobile-topup-note"
                  value={topUpNote}
                  onChange={(event) => setTopUpNote(event.target.value)}
                  placeholder={
                    topUpDirection === "debit"
                      ? "Correction or adjustment reason..."
                      : "Invoice ref or payment comment..."
                  }
                  className="h-10"
                />
              </div>

              <Button
                type="button"
                className="h-11 w-full text-sm font-semibold"
                onClick={handleSaveTopUp}
                disabled={isSavingTopUp}
              >
                {isSavingTopUp ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : topUpDirection === "debit" ? (
                  "Save Deduction"
                ) : (
                  "Save Top-Up"
                )}
              </Button>
            </div>
          ) : null}
        </SheetContent>
      </Sheet>

      {/* Auto-Generating Quick Report Bottom Sheet */}
      <Sheet
        open={Boolean(reportStudent)}
        onOpenChange={(open) => {
          if (!open) {
            setReportStudent(null);
          }
        }}
      >
        <SheetContent
          side="bottom"
          className="max-h-[88dvh] gap-0 overflow-y-auto rounded-t-2xl px-4 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))]"
        >
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-muted-foreground/30" />

          {reportStudent ? (
            <div className="space-y-3.5">
              <SheetHeader className="p-0 text-left">
                <SheetTitle className="pr-8 text-lg font-semibold">
                  Lesson Report · {reportStudent.participantName}
                </SheetTitle>
                <SheetDescription className="text-left">
                  Tap a preset below to update and copy for messaging.
                </SheetDescription>
              </SheetHeader>

              <div className="flex flex-wrap gap-1.5">
                {[4, 5, 8, 10, 12].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    disabled={isGeneratingReport}
                    onClick={() => handleSelectReportPreset(preset)}
                    className={cn(
                      "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                      reportLimitInput === String(preset)
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border/70 bg-muted/30 text-muted-foreground hover:text-foreground",
                    )}
                  >
                    Last {preset}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  inputMode="numeric"
                  min="1"
                  max="50"
                  step="1"
                  value={reportLimitInput}
                  onChange={(event) => setReportLimitInput(event.target.value)}
                  className="h-9 w-24 text-xs tabular-nums"
                  aria-label="Custom number of lessons"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-9"
                  onClick={handleCustomGenerateReport}
                  disabled={isGeneratingReport}
                >
                  {isGeneratingReport ? (
                    <>
                      <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                      Loading...
                    </>
                  ) : (
                    "Refresh"
                  )}
                </Button>
                {reportLessonCount !== null ? (
                  <span className="ml-auto text-[11px] text-muted-foreground tabular-nums">
                    {reportLessonCount} lesson
                    {reportLessonCount === 1 ? "" : "s"}
                  </span>
                ) : null}
              </div>

              {isGeneratingReport && !reportText ? (
                <div className="flex h-36 items-center justify-center rounded-xl border border-dashed text-xs text-muted-foreground">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Building report...
                </div>
              ) : (
                <Textarea
                  value={reportText}
                  readOnly
                  rows={Math.max(6, Math.min((reportLessonCount ?? 0) + 3, 12))}
                  className="text-xs leading-relaxed"
                />
              )}

              <Button
                type="button"
                className="h-11 w-full gap-2 text-sm font-semibold"
                onClick={handleCopyReport}
                disabled={!reportText || isGeneratingReport}
              >
                {copiedReport ? (
                  <>
                    <Check className="h-4 w-4" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    Copy Report
                  </>
                )}
              </Button>
            </div>
          ) : null}
        </SheetContent>
      </Sheet>

      {/* Student Detail, Price & History Bottom Sheet */}
      <Sheet
        open={Boolean(detailStudent)}
        onOpenChange={(open) => {
          if (!open) {
            setDetailStudentId(null);
          }
        }}
      >
        <SheetContent
          side="bottom"
          className="max-h-[88dvh] gap-0 overflow-y-auto rounded-t-2xl px-4 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))]"
        >
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-muted-foreground/30" />

          {detailStudent ? (
            <div className="space-y-4">
              <SheetHeader className="p-0 text-left">
                <SheetTitle className="pr-8 text-lg font-semibold">
                  {detailStudent.participantName}
                </SheetTitle>
                <SheetDescription className="text-left">
                  Lifetime paid:{" "}
                  {formatLessonCurrency(detailStudent.totalAmountPaidCents)}
                </SheetDescription>
              </SheetHeader>

              {/* Balance + Editable Lesson Price */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-border/70 bg-muted/25 p-3">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                    Balance
                  </p>
                  <p className="mt-1 text-lg font-bold tabular-nums">
                    {formatLessonCurrency(detailStudent.balanceCents)}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {detailStudent.lessonsLeft !== null
                      ? `${detailStudent.lessonsLeft} lessons left`
                      : "Set price to count lessons"}
                  </p>
                </div>

                <div className="rounded-xl border border-border/70 bg-muted/25 p-3">
                  <div className="flex items-center justify-between gap-1">
                    <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                      Lesson Price
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setPriceInput(
                          formatLessonCurrencyInput(
                            detailStudent.lessonPriceCents,
                          ),
                        );
                        setIsEditingPrice((prev) => !prev);
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-primary"
                    >
                      <Pencil className="h-3 w-3" />
                      {isEditingPrice ? "Cancel" : "Edit"}
                    </button>
                  </div>
                  <p className="mt-1 text-lg font-bold tabular-nums">
                    {formatLessonCurrency(detailStudent.lessonPriceCents)}
                  </p>
                </div>
              </div>

              {isEditingPrice ? (
                <div className="flex items-center gap-2 rounded-xl border border-primary/30 bg-primary/[0.04] p-2.5">
                  <Input
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.01"
                    value={priceInput}
                    onChange={(event) => setPriceInput(event.target.value)}
                    className="h-9 flex-1 text-sm tabular-nums"
                  />
                  <Button
                    type="button"
                    size="sm"
                    className="h-9"
                    onClick={handleSavePrice}
                    disabled={isSavingPrice}
                  >
                    {isSavingPrice ? "Saving..." : "Save Price"}
                  </Button>
                </div>
              ) : null}

              {/* Filterable Balance History */}
              <div className="space-y-2.5 rounded-xl border border-border/60 bg-background/50 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    History ({filteredDetailHistory.length})
                  </p>
                  <div className="flex items-center gap-1 rounded-md border bg-muted/30 p-0.5 text-[11px]">
                    {(
                      [
                        { key: "all", label: "All" },
                        { key: "payments", label: "Payments" },
                        { key: "lessons", label: "Lessons" },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.key}
                        type="button"
                        onClick={() => setHistoryFilter(tab.key)}
                        className={cn(
                          "rounded px-2 py-0.5 transition-colors",
                          historyFilter === tab.key
                            ? "bg-background font-medium text-foreground shadow-sm"
                            : "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredDetailHistory.length > 0 ? (
                  <div className="max-h-60 space-y-1.5 overflow-y-auto pr-0.5">
                    {filteredDetailHistory.map((entry) => (
                      <div
                        key={entry.id}
                        className="flex items-center justify-between gap-3 rounded-lg border border-border/60 bg-muted/20 px-2.5 py-2"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-medium">
                            {entry.description || entry.label}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            {entry.type === "lesson"
                              ? `Lesson · ${formatAppDate(entry.occurredAt)}`
                              : `${entry.label} · ${formatAppDateTime(entry.occurredAt)}`}
                          </p>
                        </div>
                        <span
                          className={cn(
                            "shrink-0 text-xs font-semibold tabular-nums",
                            entry.amountCents >= 0
                              ? "text-emerald-400"
                              : "text-rose-400",
                          )}
                        >
                          {entry.amountCents > 0 ? "+" : ""}
                          {formatLessonCurrency(entry.amountCents)}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex items-center gap-2 py-3 text-xs text-muted-foreground">
                    <PiggyBank className="h-4 w-4" />
                    No balance records in this view.
                  </div>
                )}
              </div>

              {/* Archive / Restore Student */}
              {detailStudent.archivedAt ? (
                <Button
                  type="button"
                  variant="outline"
                  className="h-10 w-full gap-2"
                  disabled={restoringStudentId === detailStudent.participantId}
                  onClick={() => handleArchiveToggle(detailStudent, "restore")}
                >
                  <RotateCcw className="h-4 w-4" />
                  Restore Student to Active
                </Button>
              ) : isConfirmingArchive ? (
                <div className="space-y-2 rounded-xl border border-rose-500/35 bg-rose-500/10 p-3">
                  <p className="text-xs text-rose-200">
                    Archive {detailStudent.participantName}? All balance and
                    lesson history will remain preserved.
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setIsConfirmingArchive(false)}
                      disabled={isArchiving}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      onClick={() =>
                        handleArchiveToggle(detailStudent, "archive")
                      }
                      disabled={isArchiving}
                    >
                      {isArchiving ? "Archiving..." : "Confirm Archive"}
                    </Button>
                  </div>
                </div>
              ) : (
                <Button
                  type="button"
                  variant="ghost"
                  className="h-10 w-full gap-2 text-xs text-muted-foreground hover:text-rose-400"
                  onClick={() => setIsConfirmingArchive(true)}
                >
                  <Archive className="h-4 w-4" />
                  Archive Student
                </Button>
              )}
            </div>
          ) : null}
        </SheetContent>
      </Sheet>
    </div>
  );
}
