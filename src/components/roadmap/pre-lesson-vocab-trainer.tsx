"use client";

import { useMemo, useState } from "react";
import {
  BookOpenCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Loader2,
  RotateCcw,
  Sparkles,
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
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { TargetVocabItem } from "@/lib/roadmap/types";
import { cn } from "@/lib/utils";
import type { VocabPracticeProgressItem } from "./roadmap-client-types";

export interface TrainerLessonTarget {
  lessonId: string;
  title: string;
  cefrLevel: string;
  kind: "upcoming" | "recent";
  targetVocab: TargetVocabItem[];
}

function buildQuizOptions(
  words: TargetVocabItem[],
  correctIdx: number,
): string[] {
  const correctWord = words[correctIdx].word;
  const distractors = words
    .filter((_, idx) => idx !== correctIdx)
    .map((w) => w.word);
  // Deterministic rotation so options don't jump on re-render
  const picked: string[] = [correctWord];
  for (let i = 0; i < distractors.length && picked.length < 4; i++) {
    const pick = distractors[(correctIdx + i * 2) % distractors.length];
    if (!picked.includes(pick)) picked.push(pick);
  }
  for (const w of distractors) {
    if (picked.length >= 4) break;
    if (!picked.includes(w)) picked.push(w);
  }
  return [...picked].sort((a, b) => a.localeCompare(b));
}

export function PreLessonVocabTrainer({
  lessons,
  initialProgress,
}: {
  lessons: TrainerLessonTarget[];
  initialProgress: VocabPracticeProgressItem[];
}) {
  const [selectedLessonId, setSelectedLessonId] = useState(
    lessons[0]?.lessonId ?? "",
  );
  const [progressByLesson, setProgressByLesson] = useState<
    Record<string, string[]>
  >(() => {
    const map: Record<string, string[]> = {};
    for (const p of initialProgress) {
      map[p.lesson_id] = p.mastered_words ?? [];
    }
    return map;
  });

  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [saving, setSaving] = useState(false);

  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [quizCorrectCount, setQuizCorrectCount] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);

  const activeLesson =
    lessons.find((l) => l.lessonId === selectedLessonId) ?? lessons[0] ?? null;

  const words = useMemo(
    () => activeLesson?.targetVocab ?? [],
    [activeLesson],
  );
  const masteredSet = useMemo(
    () => new Set(progressByLesson[activeLesson?.lessonId ?? ""] ?? []),
    [progressByLesson, activeLesson],
  );

  const quizOptions = useMemo(() => {
    if (words.length < 2 || quizIndex >= words.length) return [];
    return buildQuizOptions(words, quizIndex);
  }, [words, quizIndex]);

  if (!activeLesson || words.length === 0) return null;

  const safeCardIdx = Math.min(cardIndex, words.length - 1);
  const currentCard = words[safeCardIdx];
  const masteredCount = words.filter((w) => masteredSet.has(w.word)).length;
  const masteryPct = Math.round((masteredCount / words.length) * 100);

  async function saveMasteredWords(nextWords: string[]) {
    if (!activeLesson) return;
    const lessonId = activeLesson.lessonId;
    setProgressByLesson((prev) => ({ ...prev, [lessonId]: nextWords }));
    setSaving(true);
    try {
      const res = await fetch("/api/roadmap/practice-progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId, masteredWords: nextWords }),
      });
      if (!res.ok) throw new Error("Failed to save progress");
    } catch {
      toast.error("Could not save practice progress");
    } finally {
      setSaving(false);
    }
  }

  function handleMarkCard(gotIt: boolean) {
    const next = new Set(masteredSet);
    if (gotIt) next.add(currentCard.word);
    else next.delete(currentCard.word);
    void saveMasteredWords([...next]);
    setFlipped(false);
    if (safeCardIdx < words.length - 1) {
      setCardIndex(safeCardIdx + 1);
    }
  }

  function handleQuizAnswer(option: string) {
    if (selectedAnswer !== null) return;
    setSelectedAnswer(option);
    const currentQuizWord = words[quizIndex];
    const isCorrect = option === currentQuizWord.word;
    if (isCorrect) {
      setQuizCorrectCount((c) => c + 1);
      if (!masteredSet.has(currentQuizWord.word)) {
        const next = new Set(masteredSet);
        next.add(currentQuizWord.word);
        void saveMasteredWords([...next]);
      }
    }
  }

  function handleNextQuizQuestion() {
    if (quizIndex + 1 >= words.length) {
      setQuizFinished(true);
    } else {
      setQuizIndex((i) => i + 1);
      setSelectedAnswer(null);
    }
  }

  function resetQuiz() {
    setQuizIndex(0);
    setSelectedAnswer(null);
    setQuizCorrectCount(0);
    setQuizFinished(false);
  }

  return (
    <Card className="border-primary/30 bg-card/85 shadow-xs">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <BookOpenCheck className="h-4 w-4 text-primary" />
              Prepare Words for{" "}
              {activeLesson.kind === "upcoming"
                ? "Next Lesson"
                : "Recent Lesson"}
            </CardTitle>
            <CardDescription className="mt-0.5">
              {activeLesson.title} ({activeLesson.cefrLevel})
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
            ) : null}
            <Badge variant="secondary" className="tabular-nums">
              {masteredCount}/{words.length} mastered
            </Badge>
          </div>
        </div>

        {lessons.length > 1 ? (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {lessons.map((l) => (
              <Button
                key={l.lessonId}
                type="button"
                size="sm"
                variant={
                  l.lessonId === activeLesson.lessonId ? "default" : "outline"
                }
                className="h-7 text-xs"
                onClick={() => {
                  setSelectedLessonId(l.lessonId);
                  setCardIndex(0);
                  setFlipped(false);
                  resetQuiz();
                }}
              >
                {l.kind === "upcoming" ? "Next: " : "Review: "}
                {l.title}
              </Button>
            ))}
          </div>
        ) : null}

        <Progress value={masteryPct} className="mt-2 h-1.5" />
      </CardHeader>

      <CardContent>
        <Tabs defaultValue="flashcards" className="space-y-4">
          <TabsList>
            <TabsTrigger value="flashcards" className="gap-1.5">
              <Sparkles className="h-3.5 w-3.5" />
              Flashcards ({words.length})
            </TabsTrigger>
            <TabsTrigger value="quiz" className="gap-1.5">
              <HelpCircle className="h-3.5 w-3.5" />
              Quick Match Quiz
            </TabsTrigger>
          </TabsList>

          <TabsContent value="flashcards" className="space-y-3">
            <button
              type="button"
              onClick={() => setFlipped((f) => !f)}
              className="flex min-h-44 w-full flex-col items-center justify-center rounded-xl border-2 border-border/80 bg-background/80 p-6 text-center transition-colors hover:border-primary/50"
            >
              {!flipped ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-center gap-2">
                    <span className="text-2xl font-bold tracking-tight">
                      {currentCard.word}
                    </span>
                    {currentCard.pos ? (
                      <Badge variant="outline" className="text-xs">
                        {currentCard.pos}
                      </Badge>
                    ) : null}
                  </div>
                  {masteredSet.has(currentCard.word) ? (
                    <Badge variant="default" className="text-[10px]">
                      Mastered
                    </Badge>
                  ) : null}
                  <p className="text-xs text-muted-foreground">
                    Tap card to reveal meaning &amp; example
                  </p>
                </div>
              ) : (
                <div className="max-w-lg space-y-2.5">
                  <p className="text-base font-medium leading-relaxed">
                    {currentCard.definition}
                  </p>
                  {currentCard.example ? (
                    <p className="text-sm italic text-muted-foreground">
                      &ldquo;{currentCard.example}&rdquo;
                    </p>
                  ) : null}
                  {currentCard.translation ? (
                    <p className="text-xs font-semibold text-primary">
                      {currentCard.translation}
                    </p>
                  ) : null}
                </div>
              )}
            </button>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={safeCardIdx === 0}
                  onClick={() => {
                    setCardIndex((i) => Math.max(0, i - 1));
                    setFlipped(false);
                  }}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="px-2 text-xs text-muted-foreground tabular-nums">
                  {safeCardIdx + 1} / {words.length}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={safeCardIdx >= words.length - 1}
                  onClick={() => {
                    setCardIndex((i) => Math.min(words.length - 1, i + 1));
                    setFlipped(false);
                  }}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleMarkCard(false)}
                >
                  Practice again
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => handleMarkCard(true)}
                >
                  <Check className="mr-1 h-3.5 w-3.5" />
                  Got it
                </Button>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="quiz" className="space-y-3">
            {words.length < 2 ? (
              <p className="rounded-lg border border-dashed border-border/70 p-6 text-center text-xs text-muted-foreground">
                Quick Match Quiz requires at least 2 words in this lesson. Use
                Flashcards to review!
              </p>
            ) : quizFinished ? (
              <div className="space-y-3 rounded-xl border border-border/70 bg-background/70 p-6 text-center">
                <p className="text-lg font-bold">
                  Score: {quizCorrectCount} / {words.length}
                </p>
                <p className="text-xs text-muted-foreground">
                  Correct answers were added to your mastered words.
                </p>
                <Button type="button" size="sm" onClick={resetQuiz}>
                  <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                  Play Again
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>
                    Question {quizIndex + 1} of {words.length}
                  </span>
                  <span className="tabular-nums">
                    Score: {quizCorrectCount}
                  </span>
                </div>

                <div className="rounded-xl border border-border/70 bg-background/70 p-4">
                  <p className="text-sm font-medium leading-relaxed">
                    {words[quizIndex].definition}
                  </p>
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  {quizOptions.map((option) => {
                    const isPicked = selectedAnswer === option;
                    const isCorrect = option === words[quizIndex].word;
                    const showFeedback = selectedAnswer !== null;

                    return (
                      <Button
                        key={option}
                        type="button"
                        variant="outline"
                        disabled={showFeedback}
                        onClick={() => handleQuizAnswer(option)}
                        className={cn(
                          "h-auto justify-start px-3 py-2.5 text-left text-sm",
                          showFeedback &&
                            isCorrect &&
                            "border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
                          showFeedback &&
                            isPicked &&
                            !isCorrect &&
                            "border-rose-500 bg-rose-500/15 text-rose-700 dark:text-rose-300",
                        )}
                      >
                        {option}
                      </Button>
                    );
                  })}
                </div>

                {selectedAnswer !== null ? (
                  <div className="flex justify-end">
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleNextQuizQuestion}
                    >
                      {quizIndex + 1 >= words.length
                        ? "See Results"
                        : "Next Word →"}
                    </Button>
                  </div>
                ) : null}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
