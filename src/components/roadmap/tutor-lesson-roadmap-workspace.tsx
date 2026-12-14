"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  FilePlus2,
  Library,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  ROADMAP_CEFR_LEVELS,
  type RoadmapCategory,
  type RoadmapCefrLevel,
} from "@/lib/roadmap/types";
import { cn } from "@/lib/utils";
import { CoverageOverviewBar } from "./coverage-overview-bar";
import { ExactVocabManagerModal } from "./exact-vocab-manager-modal";
import { QuickLogWrapUpDrawer } from "./quick-log-wrapup-drawer";
import {
  CATEGORY_BADGE_META,
  type RoadmapCatalogLesson,
  type RoadmapSummaryPayload,
} from "./roadmap-client-types";

export function TutorLessonRoadmapWorkspace({
  studentId,
  studentName,
  initialSummary,
}: {
  studentId: string;
  studentName: string;
  initialSummary: RoadmapSummaryPayload;
}) {
  const router = useRouter();
  const [summary, setSummary] = useState<RoadmapSummaryPayload>(initialSummary);
  const [refreshing, setRefreshing] = useState(false);

  const [generatingRecs, setGeneratingRecs] = useState(false);
  const [wrapUpOpen, setWrapUpOpen] = useState(false);
  const [vocabModalOpen, setVocabModalOpen] = useState(false);

  const [overrideOpen, setOverrideOpen] = useState(false);
  const [catalog, setCatalog] = useState<RoadmapCatalogLesson[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [catalogSearch, setCatalogSearch] = useState("");
  const [catalogLevelFilter, setCatalogLevelFilter] = useState<string>("all");
  const [catalogCategoryFilter, setCatalogCategoryFilter] =
    useState<string>("all");
  const [catalogBrowserOpen, setCatalogBrowserOpen] = useState(false);

  const [confirmingLessonId, setConfirmingLessonId] = useState<string | null>(
    null,
  );
  const [updatingLogId, setUpdatingLogId] = useState<string | null>(null);
  const [expandedLogIds, setExpandedLogIds] = useState<Record<string, boolean>>(
    {},
  );

  // Editable student roadmap profile
  const [cefrLevel, setCefrLevel] = useState<RoadmapCefrLevel>(
    initialSummary.profile.current_cefr_level,
  );
  const [interestsText, setInterestsText] = useState(
    initialSummary.profile.interests.join(", "),
  );
  const [weakSpotsText, setWeakSpotsText] = useState(
    initialSummary.profile.recurring_weak_spots.join(", "),
  );
  const [teacherNotes, setTeacherNotes] = useState(
    initialSummary.profile.teacher_notes,
  );
  const [savingProfile, setSavingProfile] = useState(false);

  async function reloadSummary() {
    setRefreshing(true);
    try {
      const res = await fetch(`/api/roadmap/student/${studentId}`);
      if (!res.ok) throw new Error("Failed to refresh roadmap");
      const data = (await res.json()) as RoadmapSummaryPayload;
      setSummary(data);
      setCefrLevel(data.profile.current_cefr_level);
      setInterestsText(data.profile.interests.join(", "));
      setWeakSpotsText(data.profile.recurring_weak_spots.join(", "));
      setTeacherNotes(data.profile.teacher_notes);
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to refresh roadmap",
      );
    } finally {
      setRefreshing(false);
    }
  }

  async function ensureCatalogLoaded() {
    if (catalog.length > 0 || catalogLoading) return;
    setCatalogLoading(true);
    try {
      const res = await fetch("/api/roadmap/catalog");
      if (!res.ok) throw new Error("Failed to load catalog");
      const data = (await res.json()) as { lessons: RoadmapCatalogLesson[] };
      setCatalog(data.lessons ?? []);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to load catalog",
      );
    } finally {
      setCatalogLoading(false);
    }
  }

  async function handleGenerateRecommendations() {
    setGeneratingRecs(true);
    try {
      const res = await fetch("/api/roadmap/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Failed to generate recommendations");
      }
      toast.success("Generated 3 recommendations & sent to student!");
      await reloadSummary();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to generate recommendations",
      );
    } finally {
      setGeneratingRecs(false);
    }
  }

  async function handleConfirmBatch(
    action: "confirm" | "dismiss",
    lessonId?: string,
  ) {
    if (!summary.active_batch) return;
    setConfirmingLessonId(lessonId ?? action);
    try {
      const res = await fetch(
        `/api/roadmap/batches/${summary.active_batch.id}/confirm`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action, lessonId }),
        },
      );
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Action failed");
      toast.success(
        action === "dismiss"
          ? "Recommendation batch dismissed"
          : "Next lesson confirmed & added to planned!",
      );
      await reloadSummary();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Action failed");
    } finally {
      setConfirmingLessonId(null);
    }
  }

  async function handlePickOverrideLesson(lessonId: string) {
    setConfirmingLessonId(lessonId);
    try {
      const res = await fetch("/api/roadmap/logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId,
          lessonId,
          status: "planned",
          replaceExistingPlanned: true,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Failed to plan lesson");
      setOverrideOpen(false);
      toast.success("Planned next lesson updated!");
      await reloadSummary();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to plan lesson",
      );
    } finally {
      setConfirmingLessonId(null);
    }
  }

  async function handleMarkLogStatus(
    logId: string,
    status: "completed" | "skipped",
  ) {
    setUpdatingLogId(logId);
    try {
      const res = await fetch(`/api/roadmap/logs/${logId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Failed to update log");
      toast.success(
        status === "completed" ? "Marked as completed!" : "Lesson skipped",
      );
      await reloadSummary();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to update log",
      );
    } finally {
      setUpdatingLogId(null);
    }
  }

  async function handleDeleteLog(logId: string) {
    setUpdatingLogId(logId);
    try {
      const res = await fetch(`/api/roadmap/logs/${logId}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete log");
      toast.success("Lesson log removed");
      await reloadSummary();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to delete log",
      );
    } finally {
      setUpdatingLogId(null);
    }
  }

  async function handleSaveProfile() {
    setSavingProfile(true);
    try {
      const parseTags = (text: string) =>
        text
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean);

      const res = await fetch("/api/roadmap/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId,
          current_cefr_level: cefrLevel,
          interests: parseTags(interestsText),
          recurring_weak_spots: parseTags(weakSpotsText),
          teacher_notes: teacherNotes,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Failed to save profile");
      toast.success("Student roadmap profile saved");
      await reloadSummary();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to save profile",
      );
    } finally {
      setSavingProfile(false);
    }
  }

  const completedLessonIdSet = new Set(
    summary.completed_lessons
      .map((l) => l.lesson_id)
      .filter((id): id is string => Boolean(id)),
  );

  const activeBatch = summary.active_batch;
  const studentPickedOption = activeBatch?.student_selected_lesson_id
    ? activeBatch.options.find(
        (o) => o.lesson_id === activeBatch.student_selected_lesson_id,
      )
    : null;

  const filteredCatalog = catalog
    .filter((item) => {
      if (
        catalogLevelFilter !== "all" &&
        item.cefr_level !== catalogLevelFilter
      ) {
        return false;
      }
      if (
        catalogCategoryFilter !== "all" &&
        item.category !== catalogCategoryFilter
      ) {
        return false;
      }
      if (catalogSearch.trim()) {
        return item.title
          .toLowerCase()
          .includes(catalogSearch.trim().toLowerCase());
      }
      return true;
    })
    .slice(0, 80);

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/70 bg-card/70 p-4 shadow-xs">
        <div>
          <h3 className="text-base font-semibold">
            {studentName}&apos;s Lesson Roadmap
          </h3>
          <p className="text-xs text-muted-foreground">
            {summary.completed_lessons.length} completed ·{" "}
            {summary.planned_lessons.length} planned
            {refreshing ? " · refreshing..." : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="default"
            size="sm"
            disabled={generatingRecs}
            onClick={handleGenerateRecommendations}
          >
            {generatingRecs ? (
              <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="mr-1.5 h-4 w-4" />
            )}
            Generate 3 Recommendations
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setWrapUpOpen(true)}
          >
            <FilePlus2 className="mr-1.5 h-4 w-4" />
            Log Lesson / Wrap-Up
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setVocabModalOpen(true)}
          >
            <BookOpen className="mr-1.5 h-4 w-4" />
            Exact Vocab Manager
          </Button>
        </div>
      </div>

      {/* 1. Coverage Overview Bar */}
      <CoverageOverviewBar coverage={summary.coverage} />

      {/* 2. Next-Lesson Vote & Confirmation Panel + Planned Lessons */}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)]">
        <Card className="border-border/70 bg-card/80 shadow-xs">
          <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2 pb-3">
            <div>
              <CardTitle className="text-base font-semibold">
                Next-Lesson Vote &amp; Confirmation
              </CardTitle>
              <CardDescription>
                Review AI recommendations, see the student&apos;s vote, and
                confirm or override.
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setOverrideOpen(true);
                  void ensureCatalogLoaded();
                }}
              >
                Override &amp; Pick Another
              </Button>
              {activeBatch ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={confirmingLessonId !== null}
                  onClick={() => handleConfirmBatch("dismiss")}
                >
                  <X className="mr-1 h-3.5 w-3.5" />
                  Dismiss
                </Button>
              ) : null}
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {activeBatch ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/60 bg-muted/20 px-3 py-2 text-xs">
                  <span>
                    Status:{" "}
                    <strong className="uppercase">
                      {activeBatch.status === "student_voted"
                        ? "Student Voted"
                        : "Pending Student Vote"}
                    </strong>
                  </span>
                  {studentPickedOption ? (
                    <Button
                      type="button"
                      size="sm"
                      disabled={confirmingLessonId !== null}
                      onClick={() =>
                        handleConfirmBatch(
                          "confirm",
                          studentPickedOption.lesson_id,
                        )
                      }
                    >
                      {confirmingLessonId === studentPickedOption.lesson_id ? (
                        <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Check className="mr-1.5 h-3.5 w-3.5" />
                      )}
                      Confirm Student&apos;s Pick
                    </Button>
                  ) : null}
                </div>

                <div className="grid gap-3 md:grid-cols-3">
                  {activeBatch.options.map((opt) => {
                    const isStudentPick =
                      activeBatch.student_selected_lesson_id === opt.lesson_id;
                    const catMeta =
                      CATEGORY_BADGE_META[opt.category as RoadmapCategory] ??
                      CATEGORY_BADGE_META.vocab_anytime;
                    const vocabCount = opt.target_vocab?.length ?? 0;

                    return (
                      <div
                        key={opt.lesson_id}
                        className={cn(
                          "flex flex-col justify-between gap-3 rounded-xl border p-3.5",
                          isStudentPick
                            ? "border-primary bg-primary/[0.06]"
                            : "border-border/70 bg-background/60",
                        )}
                      >
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge variant="outline" className="text-[10px]">
                              {opt.cefr_level}
                            </Badge>
                            <Badge
                              variant="outline"
                              className={cn("text-[10px]", catMeta.className)}
                            >
                              {catMeta.label}
                            </Badge>
                            {isStudentPick ? (
                              <Badge variant="default" className="text-[10px]">
                                Student&apos;s Pick
                              </Badge>
                            ) : null}
                          </div>
                          <p className="text-sm font-semibold leading-snug">
                            {opt.title}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            <span className="font-medium text-foreground">
                              Tutor note:
                            </span>{" "}
                            {opt.teacher_reason}
                          </p>
                          {vocabCount > 0 ? (
                            <Badge variant="secondary" className="text-[10px]">
                              {vocabCount} target words ready
                            </Badge>
                          ) : null}
                        </div>

                        <Button
                          type="button"
                          size="sm"
                          variant={isStudentPick ? "default" : "outline"}
                          disabled={confirmingLessonId !== null}
                          onClick={() =>
                            handleConfirmBatch("confirm", opt.lesson_id)
                          }
                        >
                          {confirmingLessonId === opt.lesson_id ? (
                            <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Check className="mr-1.5 h-3.5 w-3.5" />
                          )}
                          Confirm
                        </Button>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <p className="rounded-lg border border-dashed border-border/70 p-6 text-center text-sm text-muted-foreground">
                No active recommendation vote. Click{" "}
                <strong>Generate 3 Recommendations</strong> or log a lesson
                wrap-up to send options to {studentName}.
              </p>
            )}

            {/* Planned Upcoming Lessons */}
            {summary.planned_lessons.length > 0 ? (
              <div className="space-y-2 border-t border-border/60 pt-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Planned Upcoming Lesson(s)
                </p>
                {summary.planned_lessons.map((log) => (
                  <div
                    key={log.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/[0.05] px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">
                        {log.lesson?.title ?? log.custom_title}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {(log.lesson?.target_vocab?.length ?? 0) > 0
                          ? `${log.lesson!.target_vocab.length} pre-lesson words available to student`
                          : "No pre-lesson target vocab attached"}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        disabled={updatingLogId === log.id}
                        onClick={() => handleMarkLogStatus(log.id, "completed")}
                      >
                        {updatingLogId === log.id ? (
                          <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <ClipboardCheck className="mr-1 h-3.5 w-3.5" />
                        )}
                        Mark Completed
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={updatingLogId === log.id}
                        onClick={() => handleDeleteLog(log.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : null}
          </CardContent>
        </Card>

        {/* Student Roadmap Profile (Tutor-Only) */}
        <Card className="border-border/70 bg-card/80 shadow-xs">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">
              Student Roadmap Profile
            </CardTitle>
            <CardDescription>
              Guides AI lesson recommendations (weak spots &amp; notes are
              tutor-only).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1">
              <Label className="text-xs">Current CEFR Level</Label>
              <Select
                value={cefrLevel}
                onValueChange={(v) => setCefrLevel(v as RoadmapCefrLevel)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ROADMAP_CEFR_LEVELS.map((lvl) => (
                    <SelectItem key={lvl} value={lvl}>
                      {lvl}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Interests (comma-separated)</Label>
              <Input
                value={interestsText}
                onChange={(e) => setInterestsText(e.target.value)}
                placeholder="travel, AI, design, coffee"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs">
                Recurring Weak Spots (comma-separated)
              </Label>
              <Input
                value={weakSpotsText}
                onChange={(e) => setWeakSpotsText(e.target.value)}
                placeholder="articles, 2nd conditional, stative verbs"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Teacher Notes</Label>
              <Textarea
                rows={3}
                value={teacherNotes}
                onChange={(e) => setTeacherNotes(e.target.value)}
                placeholder="Private pacing or focus notes..."
              />
            </div>

            <Button
              type="button"
              size="sm"
              className="w-full"
              disabled={savingProfile}
              onClick={handleSaveProfile}
            >
              {savingProfile ? (
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
              ) : null}
              Save Roadmap Profile
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* 3. Lesson History Feed */}
      <Card className="border-border/70 bg-card/80 shadow-xs">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold">
            Lesson History Feed ({summary.completed_lessons.length})
          </CardTitle>
          <CardDescription>
            Completed lessons with expandable summary bullets, Said → Better
            corrections, and tutor loose ends.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {summary.completed_lessons.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No completed lessons logged yet.
            </p>
          ) : (
            summary.completed_lessons.slice(0, 30).map((log) => {
              const hasDetails =
                log.summary_bullets.length > 0 ||
                log.key_corrections.length > 0 ||
                log.loose_ends.length > 0;
              const isExpanded = Boolean(expandedLogIds[log.id]);
              const catMeta = log.lesson
                ? CATEGORY_BADGE_META[log.lesson.category]
                : null;

              return (
                <div
                  key={log.id}
                  className="rounded-xl border border-border/70 bg-background/60 p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                      <span className="truncate text-sm font-semibold">
                        {log.lesson?.title ?? log.custom_title}
                      </span>
                      {log.lesson ? (
                        <Badge variant="outline" className="text-[10px]">
                          {log.lesson.cefr_level}
                        </Badge>
                      ) : null}
                      {catMeta ? (
                        <Badge
                          variant="outline"
                          className={cn("text-[10px]", catMeta.className)}
                        >
                          {catMeta.label}
                        </Badge>
                      ) : null}
                      {log.completed_at ? (
                        <span className="text-xs text-muted-foreground">
                          {new Date(log.completed_at).toLocaleDateString()}
                        </span>
                      ) : null}
                    </div>

                    <div className="flex items-center gap-1">
                      {hasDetails ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-xs"
                          onClick={() =>
                            setExpandedLogIds((prev) => ({
                              ...prev,
                              [log.id]: !prev[log.id],
                            }))
                          }
                        >
                          {isExpanded ? (
                            <>
                              Hide Details{" "}
                              <ChevronUp className="ml-1 h-3.5 w-3.5" />
                            </>
                          ) : (
                            <>
                              Details{" "}
                              <ChevronDown className="ml-1 h-3.5 w-3.5" />
                            </>
                          )}
                        </Button>
                      ) : null}
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground hover:text-destructive"
                        disabled={updatingLogId === log.id}
                        onClick={() => handleDeleteLog(log.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>

                  {isExpanded && hasDetails ? (
                    <div className="mt-3 space-y-3 border-t border-border/50 pt-3 text-xs">
                      {log.summary_bullets.length > 0 ? (
                        <div>
                          <p className="mb-1 font-semibold uppercase tracking-wide text-muted-foreground">
                            Summary
                          </p>
                          <ul className="list-disc space-y-1 pl-4">
                            {log.summary_bullets.map((b, i) => (
                              <li key={i}>{b}</li>
                            ))}
                          </ul>
                        </div>
                      ) : null}

                      {log.key_corrections.length > 0 ? (
                        <div>
                          <p className="mb-1 font-semibold uppercase tracking-wide text-muted-foreground">
                            Key Corrections (Said → Better)
                          </p>
                          <div className="space-y-1.5">
                            {log.key_corrections.map((c, i) => (
                              <div
                                key={i}
                                className="rounded-md border border-border/50 bg-muted/20 px-2.5 py-1.5"
                              >
                                <span className="line-through text-rose-600 dark:text-rose-400">
                                  {c.said}
                                </span>{" "}
                                <span className="mx-1 text-muted-foreground">
                                  →
                                </span>{" "}
                                <span className="font-medium text-emerald-700 dark:text-emerald-300">
                                  {c.better}
                                </span>
                                {c.pattern ? (
                                  <Badge
                                    variant="secondary"
                                    className="ml-2 h-4 px-1 text-[10px]"
                                  >
                                    {c.pattern}
                                  </Badge>
                                ) : null}
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : null}

                      {log.loose_ends.length > 0 ? (
                        <div>
                          <p className="mb-1 font-semibold uppercase tracking-wide text-amber-600 dark:text-amber-400">
                            Loose Ends (Tutor Reminder)
                          </p>
                          <ul className="list-disc space-y-1 pl-4">
                            {log.loose_ends.map((le, i) => (
                              <li key={i}>{le}</li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              );
            })
          )}
        </CardContent>
      </Card>

      {/* 4. Unified Catalog Browser */}
      <Card className="border-border/70 bg-card/80 shadow-xs">
        <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <Library className="h-4 w-4" />
              Unified Lesson Catalog
            </CardTitle>
            <CardDescription>
              Browse all lessons with Grammar / Vocab / Seasonal / N/A badges
              and plan or mark completed.
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              const next = !catalogBrowserOpen;
              setCatalogBrowserOpen(next);
              if (next) void ensureCatalogLoaded();
            }}
          >
            {catalogBrowserOpen ? "Collapse" : "Browse Catalog"}
          </Button>
        </CardHeader>

        {catalogBrowserOpen ? (
          <CardContent className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <div className="relative min-w-[200px] flex-1">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  value={catalogSearch}
                  onChange={(e) => setCatalogSearch(e.target.value)}
                  placeholder="Search catalog..."
                  className="pl-8"
                />
              </div>
              <Select
                value={catalogLevelFilter}
                onValueChange={setCatalogLevelFilter}
              >
                <SelectTrigger className="w-28">
                  <SelectValue placeholder="Level" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Levels</SelectItem>
                  {ROADMAP_CEFR_LEVELS.map((lvl) => (
                    <SelectItem key={lvl} value={lvl}>
                      {lvl}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={catalogCategoryFilter}
                onValueChange={setCatalogCategoryFilter}
              >
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  <SelectItem value="grammar">Grammar</SelectItem>
                  <SelectItem value="vocab_anytime">Vocab Any Time</SelectItem>
                  <SelectItem value="vocab_seasonal">Vocab Seasonal</SelectItem>
                  <SelectItem value="unavailable">N/A</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {catalogLoading ? (
              <div className="flex items-center justify-center py-8 text-xs text-muted-foreground">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Loading unified catalog...
              </div>
            ) : (
              <div className="max-h-96 space-y-1.5 overflow-y-auto pr-1">
                {filteredCatalog.map((item) => {
                  const isDone = completedLessonIdSet.has(item.id);
                  const catMeta = CATEGORY_BADGE_META[item.category];
                  return (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/60 px-3 py-2 text-xs"
                    >
                      <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                        <Badge variant="outline" className="text-[10px]">
                          {item.cefr_level}
                        </Badge>
                        <Badge
                          variant="outline"
                          className={cn("text-[10px]", catMeta.className)}
                        >
                          {catMeta.label}
                        </Badge>
                        <span className="truncate font-medium">
                          {item.title}
                        </span>
                        {isDone ? (
                          <Badge variant="secondary" className="text-[10px]">
                            Completed
                          </Badge>
                        ) : null}
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs"
                        disabled={confirmingLessonId !== null}
                        onClick={() => handlePickOverrideLesson(item.id)}
                      >
                        <Plus className="mr-1 h-3 w-3" />
                        Plan Next
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        ) : null}
      </Card>

      {/* Override & Pick Another Lesson Dialog */}
      <Dialog open={overrideOpen} onOpenChange={setOverrideOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Override &amp; Pick Next Lesson</DialogTitle>
            <DialogDescription>
              Select any lesson from the unified catalog as {studentName}
              &apos;s next planned lesson.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                value={catalogSearch}
                onChange={(e) => setCatalogSearch(e.target.value)}
                placeholder="Search by title or CEFR level..."
                className="pl-8"
              />
            </div>
            <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
              {catalogLoading ? (
                <div className="flex items-center justify-center py-6 text-xs text-muted-foreground">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Loading catalog...
                </div>
              ) : (
                catalog
                  .filter(
                    (item) =>
                      item.category !== "unavailable" &&
                      (!catalogSearch.trim() ||
                        item.title
                          .toLowerCase()
                          .includes(catalogSearch.trim().toLowerCase())),
                  )
                  .slice(0, 40)
                  .map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-border/60 px-2.5 py-2 text-sm"
                    >
                      <div className="min-w-0">
                        <span className="mr-1.5 rounded bg-muted px-1.5 py-0.5 text-[10px] font-semibold">
                          {item.cefr_level}
                        </span>
                        <span className="truncate font-medium">
                          {item.title}
                        </span>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={confirmingLessonId !== null}
                        onClick={() => handlePickOverrideLesson(item.id)}
                      >
                        {confirmingLessonId === item.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          "Select"
                        )}
                      </Button>
                    </div>
                  ))
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <QuickLogWrapUpDrawer
        open={wrapUpOpen}
        onOpenChange={setWrapUpOpen}
        studentId={studentId}
        studentName={studentName}
        onLogged={reloadSummary}
      />

      <ExactVocabManagerModal
        open={vocabModalOpen}
        onOpenChange={setVocabModalOpen}
        onUpdated={reloadSummary}
      />
    </div>
  );
}
