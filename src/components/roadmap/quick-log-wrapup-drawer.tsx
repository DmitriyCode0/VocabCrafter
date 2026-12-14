"use client";

import { useState } from "react";
import { FileJson, FileText, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";

const WRAP_UP_JSON_TEMPLATE = `{
  "lesson_title": "",
  "summary_bullets": [
    "Practiced speaking fluently about recent travel plans."
  ],
  "key_corrections": [
    {
      "said": "I am agree with you",
      "better": "I agree with you",
      "pattern": "stative verb agreement"
    }
  ],
  "weak_spots": ["stative verbs", "article omission"],
  "loose_ends": ["Review irregular past participles next time"],
  "recommended_titles": []
}`;

export function QuickLogWrapUpDrawer({
  open,
  onOpenChange,
  studentId,
  studentName,
  onLogged,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  studentId: string;
  studentName: string;
  onLogged: () => void;
}) {
  const [mode, setMode] = useState<"json" | "transcript">("json");
  const [lessonTitle, setLessonTitle] = useState("");
  const [jsonInput, setJsonInput] = useState("");
  const [transcriptInput, setTranscriptInput] = useState("");
  const [createRecommendations, setCreateRecommendations] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit() {
    setSubmitting(true);
    try {
      let payload: Record<string, unknown>;

      if (mode === "json") {
        let parsed: Record<string, unknown>;
        try {
          parsed = JSON.parse(jsonInput);
        } catch {
          toast.error("Invalid JSON syntax. Please check your wrap-up JSON.");
          setSubmitting(false);
          return;
        }
        payload = {
          mode: "json",
          student_id: studentId,
          create_recommendations: createRecommendations,
          ...parsed,
          ...(lessonTitle.trim() && !parsed.lesson_title
            ? { lesson_title: lessonTitle.trim() }
            : {}),
        };
      } else {
        if (transcriptInput.trim().length < 20) {
          toast.error("Please paste at least 20 characters of transcript.");
          setSubmitting(false);
          return;
        }
        payload = {
          mode: "transcript",
          student_id: studentId,
          lesson_title: lessonTitle.trim() || undefined,
          transcript: transcriptInput.trim(),
          create_recommendations: createRecommendations,
        };
      }

      const res = await fetch("/api/roadmap/log-lesson", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as {
        error?: string;
        recommendation_batch?: unknown;
      };
      if (!res.ok) {
        throw new Error(data.error || "Failed to log lesson wrap-up");
      }

      toast.success(
        data.recommendation_batch
          ? "Lesson logged & 3 next-lesson options sent to student!"
          : "Lesson logged!",
      );
      setJsonInput("");
      setTranscriptInput("");
      setLessonTitle("");
      onOpenChange(false);
      onLogged();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to log wrap-up",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>Quick Log &amp; Wrap-Up — {studentName}</SheetTitle>
          <SheetDescription>
            Paste a structured wrap-up JSON (primary) or raw lesson transcript
            to log the lesson and trigger the student&apos;s next-lesson vote.
          </SheetDescription>
        </SheetHeader>

        <div className="mt-5 space-y-4 px-1">
          <div className="space-y-1.5">
            <Label htmlFor="wrapup-lesson-title">
              Lesson Title (optional if inside JSON)
            </Label>
            <Input
              id="wrapup-lesson-title"
              value={lessonTitle}
              onChange={(e) => setLessonTitle(e.target.value)}
              placeholder="e.g. B2 Cashless society"
            />
          </div>

          <Tabs
            value={mode}
            onValueChange={(v) => setMode(v as "json" | "transcript")}
          >
            <TabsList className="w-full">
              <TabsTrigger value="json" className="flex-1 gap-1.5">
                <FileJson className="h-3.5 w-3.5" />
                Paste Wrap-Up JSON
              </TabsTrigger>
              <TabsTrigger value="transcript" className="flex-1 gap-1.5">
                <FileText className="h-3.5 w-3.5" />
                Paste Raw Transcript
              </TabsTrigger>
            </TabsList>

            <TabsContent value="json" className="mt-3 space-y-2">
              <div className="flex justify-end">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setJsonInput(WRAP_UP_JSON_TEMPLATE)}
                >
                  Insert JSON Template
                </Button>
              </div>
              <Textarea
                rows={12}
                value={jsonInput}
                onChange={(e) => setJsonInput(e.target.value)}
                placeholder={WRAP_UP_JSON_TEMPLATE}
                className="font-mono text-xs"
              />
            </TabsContent>

            <TabsContent value="transcript" className="mt-3 space-y-2">
              <p className="text-xs text-muted-foreground">
                Uses Gemini 3.1 Flash Lite (2-step) to extract corrections,
                summary, and weak spots, then recommends 3 catalog lessons.
              </p>
              <Textarea
                rows={12}
                value={transcriptInput}
                onChange={(e) => setTranscriptInput(e.target.value)}
                placeholder="Paste the raw Google Meet / lesson transcript here..."
                className="text-xs"
              />
            </TabsContent>
          </Tabs>

          <div className="flex items-center justify-between rounded-lg border border-border/70 bg-muted/20 p-3">
            <div>
              <p className="text-sm font-medium">
                Trigger Next-Lesson Newspaper Vote
              </p>
              <p className="text-xs text-muted-foreground">
                Creates a 3-option recommendation batch for the student.
              </p>
            </div>
            <Switch
              checked={createRecommendations}
              onCheckedChange={setCreateRecommendations}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="button" disabled={submitting} onClick={handleSubmit}>
              {submitting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : null}
              Save Wrap-Up
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
