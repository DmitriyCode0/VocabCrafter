"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  UserPlus,
  Users,
  Copy,
  Check,
  Trash2,
  Loader2,
  Clock,
  Link2,
  TrendingUp,
  BookMarked,
  FileText,
  Target,
  Archive,
  RotateCcw,
  ExternalLink,
  Pencil,
  Presentation,
} from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";
import { formatAppDate } from "@/lib/dates";

interface StudentProfile {
  id?: string;
  full_name?: string | null;
  email?: string;
  avatar_url?: string | null;
  cefr_level?: string;
}

interface QuizInfo {
  title?: string;
  type?: string;
  cefr_level?: string;
}

interface StudentsClientProps {
  connections: Record<string, unknown>[];
  recentAttempts: Record<string, unknown>[];
  tutorId: string;
  intent?: string;
}

export function StudentsClient({
  connections,
  recentAttempts,
  tutorId,
  intent,
}: StudentsClientProps) {
  const router = useRouter();
  const [generating, setGenerating] = useState(false);
  const [generatedCode, setGeneratedCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [archivingId, setArchivingId] = useState<string | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [miroDialogStudent, setMiroDialogStudent] = useState<{
    connectionId: string;
    studentName: string;
    currentUrl: string | null;
  } | null>(null);
  const [miroUrlInput, setMiroUrlInput] = useState("");
  const [savingMiro, setSavingMiro] = useState(false);

  const activeConnections = connections.filter(
    (c) => c.status === "active" && c.student_id !== tutorId && !c.archived_at,
  );
  const archivedConnections = connections.filter(
    (c) => c.status === "active" && c.student_id !== tutorId && Boolean(c.archived_at),
  );
  const pendingConnections = connections.filter((c) => c.status === "pending");
  const showPassiveImportChooser = intent === "passive-recognition";

  async function handleGenerate() {
    setGenerating(true);
    try {
      const res = await fetch("/api/connections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      if (res.ok) {
        const data = await res.json();
        setGeneratedCode(data.connectCode);
        router.refresh();
      }
    } catch (err) {
      console.error("Generate code error:", err);
    } finally {
      setGenerating(false);
    }
  }

  async function handleCopy() {
    if (generatedCode) {
      await navigator.clipboard.writeText(generatedCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  async function handleCopyExisting(code: string) {
    await navigator.clipboard.writeText(code);
  }

  async function handleDelete(connectionId: string) {
    setDeletingId(connectionId);
    try {
      const res = await fetch(`/api/connections?id=${connectionId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        toast.success("Connection deleted");
        router.refresh();
      } else {
        toast.error("Failed to delete connection");
      }
    } catch (err) {
      console.error("Delete connection error:", err);
      toast.error("Network error while deleting connection");
    } finally {
      setDeletingId(null);
    }
  }

  async function handleToggleArchive(
    connectionId: string,
    action: "archive" | "restore",
  ) {
    setArchivingId(connectionId);
    try {
      const res = await fetch("/api/connections", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ connectionId, action }),
      });
      if (res.ok) {
        toast.success(
          action === "archive"
            ? "Student moved to archive"
            : "Student restored from archive",
        );
        router.refresh();
      } else {
        const err = await res.json().catch(() => null);
        toast.error(err?.error || "Failed to update student archive status");
      }
    } catch (err) {
      console.error("Archive connection error:", err);
      toast.error("Network error while updating archive status");
    } finally {
      setArchivingId(null);
    }
  }

  function openMiroDialog(
    connectionId: string,
    studentName: string,
    currentUrl: string | null,
  ) {
    setMiroDialogStudent({ connectionId, studentName, currentUrl });
    setMiroUrlInput(currentUrl ?? "");
  }

  async function handleSaveMiroUrl(urlValue: string | null) {
    if (!miroDialogStudent || savingMiro) return;
    setSavingMiro(true);
    try {
      const res = await fetch("/api/connections", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          connectionId: miroDialogStudent.connectionId,
          action: "set_miro_url",
          miroBoardUrl: urlValue,
        }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok) {
        toast.success(
          urlValue?.trim()
            ? "Miro board link saved"
            : "Miro board link removed",
        );
        setMiroDialogStudent(null);
        router.refresh();
      } else {
        toast.error(data?.error || "Failed to save Miro board link");
      }
    } catch (err) {
      console.error("Save Miro URL error:", err);
      toast.error("Network error while saving Miro board link");
    } finally {
      setSavingMiro(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">My Students</h1>
          <p className="text-muted-foreground">
            Manage direct student connections and monitor their activity.
          </p>
        </div>
        <Dialog
          open={dialogOpen}
          onOpenChange={(open) => {
            setDialogOpen(open);
            if (!open) {
              setGeneratedCode(null);
              setCopied(false);
            }
          }}
        >
          <DialogTrigger asChild>
            <Button>
              <UserPlus className="mr-2 h-4 w-4" />
              Connect Student
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Connect a Student</DialogTitle>
              <DialogDescription>
                Generate a connect code and share it with your student. They
                will enter it to establish a direct connection with you.
              </DialogDescription>
            </DialogHeader>

            {generatedCode ? (
              <div className="space-y-4">
                <div className="flex items-center justify-center gap-3 p-6 bg-muted rounded-lg">
                  <span className="text-3xl font-mono font-bold tracking-widest">
                    {generatedCode}
                  </span>
                  <Button variant="ghost" size="icon" onClick={handleCopy}>
                    {copied ? (
                      <Check className="h-4 w-4 text-green-600" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </Button>
                </div>
                <p className="text-sm text-muted-foreground text-center">
                  Share this code with your student. It can only be used once.
                </p>
              </div>
            ) : (
              <div className="py-4 text-center">
                <p className="text-sm text-muted-foreground mb-4">
                  Click below to generate a unique connect code for your
                  student.
                </p>
              </div>
            )}

            <DialogFooter>
              {!generatedCode ? (
                <Button onClick={handleGenerate} disabled={generating}>
                  {generating ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    "Generate Code"
                  )}
                </Button>
              ) : (
                <Button
                  variant="outline"
                  onClick={() => {
                    setDialogOpen(false);
                    setGeneratedCode(null);
                  }}
                >
                  Done
                </Button>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {showPassiveImportChooser ? (
        <Card className="border-primary/30 bg-primary/5">
          <CardHeader>
            <div className="flex items-start gap-3">
              <BookMarked className="mt-0.5 h-5 w-5 text-primary" />
              <div>
                <CardTitle className="text-base">
                  Choose a Student for Passive Vocabulary Import
                </CardTitle>
                <CardDescription>
                  Jump straight to the passive vocabulary view for a connected
                  student.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {activeConnections.length === 0 ? (
              <div className="rounded-lg border border-dashed bg-background/80 px-4 py-5 text-sm text-muted-foreground">
                No connected students yet. Connect a student first, then you can
                import text they already understand.
              </div>
            ) : (
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {activeConnections.map((conn) => {
                  const student = conn.profiles as StudentProfile | null;
                  const studentName =
                    student?.full_name || student?.email || "Unknown student";
                  const studentEmail = student?.email;
                  const studentLevel = student?.cefr_level;

                  return (
                    <div
                      key={`passive-import-${conn.id as string}`}
                      className="rounded-xl border bg-background/90 p-4 shadow-sm"
                    >
                      <div className="space-y-1">
                        <p className="font-medium text-foreground">
                          {studentName}
                        </p>
                        {studentEmail ? (
                          <p className="text-sm text-muted-foreground">
                            {studentEmail}
                          </p>
                        ) : null}
                        {studentLevel ? (
                          <Badge variant="secondary">{studentLevel}</Badge>
                        ) : null}
                      </div>
                      <Button asChild className="mt-4 w-full">
                        <Link
                          href={`/vocabulary?student=${conn.student_id as string}`}
                        >
                          Import Passive Vocabulary
                        </Link>
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      ) : null}

      {/* Pending connections */}
      {pendingConnections.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Clock className="h-4 w-4 text-muted-foreground" />
            Pending Codes
          </h2>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {pendingConnections.map((conn) => (
              <Card key={conn.id as string} className="border-dashed">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base font-mono">
                      {conn.connect_code as string}
                    </CardTitle>
                    <Badge variant="outline">Pending</Badge>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">
                      Created {formatAppDate(conn.created_at as string)}
                    </span>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() =>
                          handleCopyExisting(conn.connect_code as string)
                        }
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive"
                        onClick={() => handleDelete(conn.id as string)}
                        disabled={deletingId === (conn.id as string)}
                      >
                        {deletingId === (conn.id as string) ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="h-3.5 w-3.5" />
                        )}
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Active students */}
      <div className="space-y-3">
        <h2 className="text-lg font-semibold flex items-center gap-2">
          <Link2 className="h-4 w-4 text-muted-foreground" />
          Active Students ({activeConnections.length})
        </h2>

        {activeConnections.length === 0 ? (
          <Card>
            <CardHeader className="items-center text-center py-12">
              <Users className="h-12 w-12 text-muted-foreground/50 mb-2" />
              <CardTitle className="text-lg">No connected students</CardTitle>
              <CardDescription>
                Generate a connect code and share it with your students to
                establish a direct connection.
              </CardDescription>
            </CardHeader>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {activeConnections.map((conn) => {
              const student = conn.profiles as StudentProfile | null;
              const studentAttempts = recentAttempts.filter(
                (a) => a.student_id === conn.student_id,
              );

              return (
                <Card key={conn.id as string} className="h-full">
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base">
                        {student?.full_name || student?.email || "Unknown"}
                      </CardTitle>
                      {student?.cefr_level && (
                        <Badge variant="secondary">{student.cefr_level}</Badge>
                      )}
                    </div>
                    <CardDescription>{student?.email}</CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-1 flex-col space-y-3">
                    <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                      <span>
                        Connected{" "}
                        {conn.connected_at
                          ? formatAppDate(conn.connected_at as string)
                          : "—"}
                      </span>
                      {conn.miro_board_url ? (
                        <div className="flex items-center gap-1">
                          <a
                            href={conn.miro_board_url as string}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-full border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-800 hover:bg-amber-500/15 dark:text-amber-300"
                          >
                            <Presentation className="h-3 w-3 shrink-0" />
                            <span>Miro Board</span>
                            <ExternalLink className="h-2.5 w-2.5 opacity-70" />
                          </a>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 text-muted-foreground hover:text-foreground"
                            title="Edit Miro board link"
                            onClick={() =>
                              openMiroDialog(
                                conn.id as string,
                                student?.full_name || student?.email || "Student",
                                (conn.miro_board_url as string | null) ?? null,
                              )
                            }
                          >
                            <Pencil className="h-3 w-3" />
                          </Button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            openMiroDialog(
                              conn.id as string,
                              student?.full_name || student?.email || "Student",
                              null,
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-full border border-dashed border-border/80 px-2 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:border-amber-500/40 hover:text-foreground"
                        >
                          <Presentation className="h-3 w-3 shrink-0" />
                          <span>Add Miro board</span>
                        </button>
                      )}
                    </div>

                    {studentAttempts.length > 0 && (
                      <div className="space-y-1">
                        <p className="text-xs font-medium text-muted-foreground">
                          Recent Activity
                        </p>
                        {studentAttempts.slice(0, 3).map((a) => {
                          const quiz = a.quizzes as QuizInfo | null;
                          const pct =
                            a.score != null && a.max_score != null
                              ? Math.round(
                                  (Number(a.score) / Number(a.max_score)) * 100,
                                )
                              : null;

                          return (
                            <div
                              key={a.id as string}
                              className="flex items-center justify-between text-xs"
                            >
                              <span className="truncate max-w-[140px]">
                                {quiz?.title ?? "Quiz"}
                              </span>
                              <div className="flex items-center gap-1">
                                {pct !== null && (
                                  <Badge
                                    variant="outline"
                                    className={`text-[10px] px-1 ${
                                      pct >= 80
                                        ? "text-green-600"
                                        : pct >= 50
                                          ? "text-orange-600"
                                          : "text-red-600"
                                    }`}
                                  >
                                    {pct}%
                                  </Badge>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </CardContent>
                  <CardFooter className="mt-auto flex-wrap gap-2 border-t pt-4">
                    <Button variant="outline" size="sm" asChild>
                      <Link
                        href={`/results?student=${conn.student_id as string}`}
                      >
                        <TrendingUp className="mr-2 h-4 w-4" />
                        Results
                      </Link>
                    </Button>
                    <Button variant="outline" size="sm" asChild>
                      <Link
                        href={`/results?tab=plan&student=${conn.student_id as string}`}
                      >
                        <Target className="mr-2 h-4 w-4" />
                        Plan
                      </Link>
                    </Button>
                    <Button variant="outline" size="sm" asChild>
                      <Link
                        href={`/results?tab=reports&student=${conn.student_id as string}`}
                      >
                        <FileText className="mr-2 h-4 w-4" />
                        Reports
                      </Link>
                    </Button>
                    <Button variant="outline" size="sm" asChild>
                      <Link
                        href={`/history?student=${conn.student_id as string}`}
                      >
                        View History
                      </Link>
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-foreground"
                      title="Archive student"
                      onClick={() => handleToggleArchive(conn.id as string, "archive")}
                      disabled={archivingId === (conn.id as string)}
                    >
                      {archivingId === (conn.id as string) ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Archive className="h-3.5 w-3.5" />
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive"
                      onClick={() => handleDelete(conn.id as string)}
                      disabled={deletingId === (conn.id as string)}
                    >
                      {deletingId === (conn.id as string) ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                    </Button>
                  </CardFooter>
                </Card>
              );
            })}
          </div>
        )}

        {/* Archived students collapsible section */}
        {archivedConnections.length > 0 && (
          <div className="pt-8 border-t space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Archive className="h-5 w-5 text-muted-foreground" />
                <h2 className="text-lg font-semibold">
                  Archived Students ({archivedConnections.length})
                </h2>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowArchived((prev) => !prev)}
              >
                {showArchived ? "Hide Archived" : "Show Archived"}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Inactive students hidden from your active schedule and classroom list. All their learning history, plans, and reports are fully preserved.
            </p>

            {showArchived && (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {archivedConnections.map((conn) => {
                  const student = conn.profiles as StudentProfile | null;
                  const isArchiving = archivingId === (conn.id as string);

                  return (
                    <Card
                      key={`archived-${conn.id as string}`}
                      className="opacity-80 border-dashed hover:opacity-100 transition-opacity"
                    >
                      <CardHeader className="pb-2">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-base">
                            {student?.full_name || student?.email || "Unknown"}
                          </CardTitle>
                          <Badge variant="outline">Archived</Badge>
                        </div>
                        <CardDescription>{student?.email}</CardDescription>
                      </CardHeader>
                      <CardContent className="flex flex-1 flex-col space-y-3">
                        <div className="text-xs text-muted-foreground">
                          Connected{" "}
                          {conn.connected_at
                            ? formatAppDate(conn.connected_at as string)
                            : "—"}
                        </div>
                      </CardContent>
                      <CardFooter className="flex flex-wrap gap-2 pt-2 border-t">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            handleToggleArchive(conn.id as string, "restore")
                          }
                          disabled={isArchiving}
                        >
                          {isArchiving ? (
                            <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                          )}
                          Restore Student
                        </Button>
                        <Button variant="outline" size="sm" asChild>
                          <Link
                            href={`/results?tab=reports&student=${conn.student_id as string}`}
                          >
                            <FileText className="mr-1.5 h-3.5 w-3.5" />
                            Reports
                          </Link>
                        </Button>
                        <Button variant="outline" size="sm" asChild>
                          <Link
                            href={`/history?student=${conn.student_id as string}`}
                          >
                            History
                          </Link>
                        </Button>
                      </CardFooter>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      <Dialog
        open={Boolean(miroDialogStudent)}
        onOpenChange={(open) => {
          if (!open && !savingMiro) {
            setMiroDialogStudent(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Presentation className="h-5 w-5 text-amber-600 dark:text-amber-400" />
              Miro Board Link
            </DialogTitle>
            <DialogDescription>
              Assign a shared Miro board link for{" "}
              <span className="font-medium text-foreground">
                {miroDialogStudent?.studentName}
              </span>
              . Both you and the student will see it under the lesson Join button
              on your dashboards.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSaveMiroUrl(miroUrlInput.trim() || null);
            }}
            className="space-y-4"
          >
            <Input
              type="url"
              value={miroUrlInput}
              onChange={(e) => setMiroUrlInput(e.target.value)}
              placeholder="https://miro.com/app/board/..."
              disabled={savingMiro}
              autoFocus
            />

            <DialogFooter className="gap-2 sm:justify-between">
              {miroDialogStudent?.currentUrl ? (
                <Button
                  type="button"
                  variant="ghost"
                  className="text-destructive hover:text-destructive"
                  disabled={savingMiro}
                  onClick={() => void handleSaveMiroUrl(null)}
                >
                  Remove link
                </Button>
              ) : (
                <div />
              )}

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={savingMiro}
                  onClick={() => setMiroDialogStudent(null)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={savingMiro}>
                  {savingMiro ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    "Save link"
                  )}
                </Button>
              </div>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
