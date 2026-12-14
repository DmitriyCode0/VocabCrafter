"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Loader2,
  Plus,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  ROADMAP_CATEGORIES,
  ROADMAP_CEFR_LEVELS,
  type RoadmapCategory,
  type RoadmapCefrLevel,
  type TargetVocabItem,
} from "@/lib/roadmap/types";
import {
  CATEGORY_BADGE_META,
  type RoadmapCatalogLesson,
} from "./roadmap-client-types";

interface BulkPreviewResult {
  dry_run: boolean;
  matched: Array<{
    query: string;
    lesson_id: string;
    matched_title: string;
    word_count: number;
  }>;
  unmatched: string[];
  updated_count: number;
}

const BULK_TEMPLATE = `{
  "B2 Cashless society": [
    {
      "word": "contactless",
      "pos": "adj",
      "definition": "paying by tapping a card or phone without entering a PIN",
      "example": "Most cafes prefer contactless payments nowadays."
    }
  ]
}`;

export function ExactVocabManagerModal({
  open,
  onOpenChange,
  onUpdated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdated?: () => void;
}) {
  const [bulkJson, setBulkJson] = useState("");
  const [previewResult, setPreviewResult] = useState<BulkPreviewResult | null>(
    null,
  );
  const [bulkLoading, setBulkLoading] = useState(false);

  const [catalog, setCatalog] = useState<RoadmapCatalogLesson[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedLessonId, setSelectedLessonId] = useState<string>("");
  const [editingWords, setEditingWords] = useState<TargetVocabItem[]>([]);
  const [savingWords, setSavingWords] = useState(false);

  const [showAddLesson, setShowAddLesson] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newLevel, setNewLevel] = useState<RoadmapCefrLevel>("B1");
  const [newCategory, setNewCategory] =
    useState<RoadmapCategory>("vocab_anytime");
  const [newGrammarFocus, setNewGrammarFocus] = useState("");
  const [creatingLesson, setCreatingLesson] = useState(false);

  async function loadCatalog() {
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

  useEffect(() => {
    if (open && catalog.length === 0) {
      void loadCatalog();
    }
  }, [open, catalog.length]);

  const selectedLesson =
    catalog.find((l) => l.id === selectedLessonId) ?? null;

  function handleSelectLesson(lesson: RoadmapCatalogLesson) {
    setSelectedLessonId(lesson.id);
    setEditingWords(
      Array.isArray(lesson.target_vocab)
        ? lesson.target_vocab.map((w) => ({ ...w }))
        : [],
    );
  }

  function parseBulkPayload(): Record<string, TargetVocabItem[]> | null {
    try {
      const parsed = JSON.parse(bulkJson);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        toast.error(
          'Expected a JSON object mapping { "Exact Lesson Title": [ ... ] }',
        );
        return null;
      }
      return parsed as Record<string, TargetVocabItem[]>;
    } catch {
      toast.error("Invalid JSON syntax. Please check commas and quotes.");
      return null;
    }
  }

  async function runBulkImport(dryRun: boolean) {
    const entries = parseBulkPayload();
    if (!entries) return;

    setBulkLoading(true);
    try {
      const res = await fetch("/api/roadmap/catalog/vocab-bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entries, dry_run: dryRun }),
      });
      const data = (await res.json()) as BulkPreviewResult & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Bulk vocab request failed");
      }
      setPreviewResult(data);
      if (!dryRun) {
        toast.success(
          `Updated target vocabulary for ${data.updated_count} lesson(s)`,
        );
        await loadCatalog();
        onUpdated?.();
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Bulk import failed",
      );
    } finally {
      setBulkLoading(false);
    }
  }

  async function handleSaveInlineWords() {
    if (!selectedLesson) return;
    const cleaned = editingWords
      .map((w) => ({
        word: w.word.trim(),
        pos: w.pos?.trim() || undefined,
        definition: w.definition.trim(),
        example: w.example?.trim() || undefined,
        translation: w.translation?.trim() || undefined,
      }))
      .filter((w) => w.word && w.definition);

    setSavingWords(true);
    try {
      const res = await fetch(
        `/api/roadmap/catalog/${selectedLesson.id}/vocab`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ target_vocab: cleaned }),
        },
      );
      const data = (await res.json()) as {
        lesson?: RoadmapCatalogLesson;
        error?: string;
      };
      if (!res.ok || !data.lesson) {
        throw new Error(data.error || "Failed to save vocabulary");
      }
      setCatalog((prev) =>
        prev.map((item) =>
          item.id === selectedLesson.id ? data.lesson! : item,
        ),
      );
      setEditingWords(cleaned);
      toast.success(`Saved ${cleaned.length} exact words`);
      onUpdated?.();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to save vocabulary",
      );
    } finally {
      setSavingWords(false);
    }
  }

  async function handleCreateLesson() {
    if (!newTitle.trim()) {
      toast.error("Lesson title is required");
      return;
    }
    setCreatingLesson(true);
    try {
      const res = await fetch("/api/roadmap/catalog", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newTitle.trim(),
          cefr_level: newLevel,
          category: newCategory,
          grammar_focus:
            newCategory === "grammar" && newGrammarFocus.trim()
              ? newGrammarFocus.trim()
              : null,
        }),
      });
      const data = (await res.json()) as {
        lesson?: RoadmapCatalogLesson;
        error?: string;
      };
      if (!res.ok || !data.lesson) {
        throw new Error(data.error || "Failed to create lesson");
      }
      setCatalog((prev) => [...prev, data.lesson!]);
      handleSelectLesson(data.lesson);
      setNewTitle("");
      setNewGrammarFocus("");
      setShowAddLesson(false);
      toast.success(`Added "${data.lesson.title}" to unified catalog`);
      onUpdated?.();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to create lesson",
      );
    } finally {
      setCreatingLesson(false);
    }
  }

  const filteredCatalog = catalog
    .filter((item) =>
      search.trim()
        ? item.title.toLowerCase().includes(search.trim().toLowerCase()) ||
          item.cefr_level.toLowerCase().includes(search.trim().toLowerCase())
        : true,
    )
    .slice(0, 60);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Exact Vocab Manager &amp; Catalog Admin</DialogTitle>
          <DialogDescription>
            Import exact target words from your lesson files. AI never generates
            target vocabulary.
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="bulk" className="space-y-4">
          <TabsList>
            <TabsTrigger value="bulk">Bulk JSON Importer</TabsTrigger>
            <TabsTrigger value="inline">Inline Word Editor</TabsTrigger>
          </TabsList>

          <TabsContent value="bulk" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label htmlFor="bulk-vocab-json">
                Paste &#123; &quot;Exact Lesson Title&quot;: [&#123; word, pos,
                definition, example &#125;] &#125;
              </Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setBulkJson(BULK_TEMPLATE);
                  setPreviewResult(null);
                }}
              >
                Insert Template
              </Button>
            </div>

            <Textarea
              id="bulk-vocab-json"
              rows={10}
              value={bulkJson}
              onChange={(e) => {
                setBulkJson(e.target.value);
                setPreviewResult(null);
              }}
              placeholder={BULK_TEMPLATE}
              className="font-mono text-xs"
            />

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={bulkLoading || !bulkJson.trim()}
                onClick={() => runBulkImport(true)}
              >
                {bulkLoading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Search className="mr-2 h-4 w-4" />
                )}
                Preview Matches
              </Button>
              <Button
                type="button"
                disabled={bulkLoading || !bulkJson.trim()}
                onClick={() => runBulkImport(false)}
              >
                {bulkLoading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="mr-2 h-4 w-4" />
                )}
                Commit Import
              </Button>
            </div>

            {previewResult ? (
              <div className="space-y-3 rounded-lg border border-border/70 bg-muted/20 p-3 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="default">
                    Matched: {previewResult.matched.length}
                  </Badge>
                  <Badge
                    variant={
                      previewResult.unmatched.length > 0
                        ? "destructive"
                        : "secondary"
                    }
                  >
                    Unmatched: {previewResult.unmatched.length}
                  </Badge>
                  {!previewResult.dry_run ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Committed {previewResult.updated_count} update(s)
                    </span>
                  ) : null}
                </div>

                {previewResult.matched.length > 0 ? (
                  <div className="max-h-40 space-y-1 overflow-y-auto text-xs">
                    {previewResult.matched.map((m) => (
                      <div
                        key={m.lesson_id}
                        className="flex items-center justify-between rounded border border-border/50 bg-background/70 px-2 py-1"
                      >
                        <span className="truncate font-medium">
                          {m.matched_title}
                        </span>
                        <span className="shrink-0 text-muted-foreground">
                          {m.word_count} words
                        </span>
                      </div>
                    ))}
                  </div>
                ) : null}

                {previewResult.unmatched.length > 0 ? (
                  <div className="space-y-1 text-xs text-rose-600 dark:text-rose-400">
                    <p className="font-semibold">Unmatched titles:</p>
                    <ul className="list-disc pl-5">
                      {previewResult.unmatched.map((title) => (
                        <li key={title}>{title}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            ) : null}
          </TabsContent>

          <TabsContent value="inline" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search catalog lessons..."
                  className="pl-8"
                />
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowAddLesson((v) => !v)}
              >
                <Plus className="mr-1.5 h-4 w-4" />
                Add Lesson to Catalog
              </Button>
            </div>

            {showAddLesson ? (
              <div className="grid gap-3 rounded-lg border border-border/70 bg-muted/20 p-3 sm:grid-cols-4">
                <div className="sm:col-span-2">
                  <Label className="text-xs">Title (with CEFR prefix)</Label>
                  <Input
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="e.g. B2 Urban Gardening"
                  />
                </div>
                <div>
                  <Label className="text-xs">CEFR Level</Label>
                  <Select
                    value={newLevel}
                    onValueChange={(v) => setNewLevel(v as RoadmapCefrLevel)}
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
                <div>
                  <Label className="text-xs">Category</Label>
                  <Select
                    value={newCategory}
                    onValueChange={(v) => setNewCategory(v as RoadmapCategory)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ROADMAP_CATEGORIES.map((cat) => (
                        <SelectItem key={cat} value={cat}>
                          {CATEGORY_BADGE_META[cat].label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {newCategory === "grammar" ? (
                  <div className="sm:col-span-3">
                    <Label className="text-xs">Grammar Focus (optional)</Label>
                    <Input
                      value={newGrammarFocus}
                      onChange={(e) => setNewGrammarFocus(e.target.value)}
                      placeholder="e.g. Mixed Conditionals"
                    />
                  </div>
                ) : null}
                <div className="flex items-end sm:col-span-4">
                  <Button
                    type="button"
                    size="sm"
                    disabled={creatingLesson}
                    onClick={handleCreateLesson}
                  >
                    {creatingLesson ? (
                      <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    ) : null}
                    Create Lesson
                  </Button>
                </div>
              </div>
            ) : null}

            <div className="grid gap-4 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
              <div className="max-h-96 space-y-1.5 overflow-y-auto rounded-lg border border-border/70 p-2">
                {catalogLoading ? (
                  <div className="flex items-center justify-center py-8 text-xs text-muted-foreground">
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Loading catalog...
                  </div>
                ) : (
                  filteredCatalog.map((lesson) => {
                    const count = Array.isArray(lesson.target_vocab)
                      ? lesson.target_vocab.length
                      : 0;
                    const active = lesson.id === selectedLessonId;
                    return (
                      <button
                        key={lesson.id}
                        type="button"
                        onClick={() => handleSelectLesson(lesson)}
                        className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-xs transition-colors ${
                          active
                            ? "bg-primary/10 text-foreground ring-1 ring-primary/40"
                            : "hover:bg-muted/50"
                        }`}
                      >
                        <span className="truncate font-medium">
                          {lesson.title}
                        </span>
                        <Badge
                          variant={count > 0 ? "default" : "outline"}
                          className="h-5 shrink-0 px-1.5 text-[10px]"
                        >
                          {count}
                        </Badge>
                      </button>
                    );
                  })
                )}
              </div>

              <div className="space-y-3 rounded-lg border border-border/70 p-3">
                {selectedLesson ? (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold">
                          {selectedLesson.title}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {editingWords.length} word(s)
                        </p>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          setEditingWords((prev) => [
                            ...prev,
                            { word: "", pos: "", definition: "", example: "" },
                          ])
                        }
                      >
                        <Plus className="mr-1 h-3.5 w-3.5" />
                        Add Word
                      </Button>
                    </div>

                    <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
                      {editingWords.length === 0 ? (
                        <p className="py-6 text-center text-xs text-muted-foreground">
                          No target vocabulary yet. Click &quot;Add Word&quot;
                          or use the Bulk JSON Importer.
                        </p>
                      ) : (
                        editingWords.map((item, idx) => (
                          <div
                            key={idx}
                            className="space-y-2 rounded-md border border-border/60 bg-muted/20 p-2.5"
                          >
                            <div className="flex items-center gap-2">
                              <Input
                                value={item.word}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setEditingWords((prev) =>
                                    prev.map((row, i) =>
                                      i === idx ? { ...row, word: val } : row,
                                    ),
                                  );
                                }}
                                placeholder="Word / phrase"
                                className="h-8 text-xs"
                              />
                              <Input
                                value={item.pos ?? ""}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setEditingWords((prev) =>
                                    prev.map((row, i) =>
                                      i === idx ? { ...row, pos: val } : row,
                                    ),
                                  );
                                }}
                                placeholder="POS"
                                className="h-8 w-20 text-xs"
                              />
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 shrink-0 text-destructive"
                                onClick={() =>
                                  setEditingWords((prev) =>
                                    prev.filter((_, i) => i !== idx),
                                  )
                                }
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                            <Input
                              value={item.definition}
                              onChange={(e) => {
                                const val = e.target.value;
                                setEditingWords((prev) =>
                                  prev.map((row, i) =>
                                    i === idx
                                      ? { ...row, definition: val }
                                      : row,
                                  ),
                                );
                              }}
                              placeholder="Definition"
                              className="h-8 text-xs"
                            />
                            <Input
                              value={item.example ?? ""}
                              onChange={(e) => {
                                const val = e.target.value;
                                setEditingWords((prev) =>
                                  prev.map((row, i) =>
                                    i === idx ? { ...row, example: val } : row,
                                  ),
                                );
                              }}
                              placeholder="Example sentence (optional)"
                              className="h-8 text-xs"
                            />
                          </div>
                        ))
                      )}
                    </div>

                    <div className="flex justify-end">
                      <Button
                        type="button"
                        size="sm"
                        disabled={savingWords}
                        onClick={handleSaveInlineWords}
                      >
                        {savingWords ? (
                          <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                        ) : null}
                        Save Target Vocab
                      </Button>
                    </div>
                  </>
                ) : (
                  <p className="py-12 text-center text-xs text-muted-foreground">
                    Select a lesson on the left to view or edit its exact target
                    words.
                  </p>
                )}
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
