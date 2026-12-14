import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { tutorHasStudentAccess } from "@/lib/rbac/tutor-access";
import { requireTutorOrAdmin } from "@/lib/roadmap/auth";
import { keyCorrectionSchema } from "@/lib/roadmap/types";
import type { Json } from "@/types/database";

export const dynamic = "force-dynamic";

const updateLogSchema = z.object({
  status: z.enum(["planned", "completed", "skipped"]).optional(),
  completed_at: z.string().datetime({ offset: true }).nullable().optional(),
  summary_bullets: z.array(z.string().trim().min(1)).optional(),
  key_corrections: z.array(keyCorrectionSchema).optional(),
  loose_ends: z.array(z.string().trim().min(1)).optional(),
});

async function loadAuthorizedLog(logId: string) {
  const auth = await requireTutorOrAdmin();
  if ("error" in auth) return auth;

  const { data: log, error } = await auth.supabaseAdmin
    .from("student_lesson_logs")
    .select("*")
    .eq("id", logId)
    .maybeSingle();

  if (error || !log) {
    return {
      error: NextResponse.json({ error: "Lesson log not found" }, { status: 404 }),
    };
  }

  if (auth.profile.role !== "superadmin") {
    const hasAccess = await tutorHasStudentAccess(
      auth.supabaseAdmin,
      auth.user.id,
      log.student_id,
    );
    if (!hasAccess) {
      return {
        error: NextResponse.json(
          { error: "Student is not connected to this tutor" },
          { status: 403 },
        ),
      };
    }
  }

  return { ...auth, log };
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ logId: string }> },
) {
  try {
    const { logId } = await context.params;
    const parsed = updateLogSchema.safeParse(
      await request.json().catch(() => null),
    );
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid log update", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const auth = await loadAuthorizedLog(logId);
    if ("error" in auth && auth.error) return auth.error;
    if (!("log" in auth)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const nextStatus = parsed.data.status ?? auth.log.status;
    const nextCompletedAt =
      parsed.data.completed_at !== undefined
        ? parsed.data.completed_at
        : nextStatus === "completed" && !auth.log.completed_at
          ? new Date().toISOString()
          : auth.log.completed_at;

    const { data: updated, error } = await auth.supabaseAdmin
      .from("student_lesson_logs")
      .update({
        status: nextStatus,
        completed_at: nextCompletedAt,
        ...(parsed.data.summary_bullets !== undefined
          ? { summary_bullets: parsed.data.summary_bullets as unknown as Json }
          : {}),
        ...(parsed.data.key_corrections !== undefined
          ? { key_corrections: parsed.data.key_corrections as unknown as Json }
          : {}),
        ...(parsed.data.loose_ends !== undefined
          ? { loose_ends: parsed.data.loose_ends }
          : {}),
      })
      .eq("id", logId)
      .select("*")
      .single();

    if (error || !updated) {
      return NextResponse.json(
        { error: error?.message ?? "Failed to update lesson log" },
        { status: 500 },
      );
    }

    return NextResponse.json({ lesson_log: updated });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to update lesson log",
      },
      { status: 500 },
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ logId: string }> },
) {
  try {
    const { logId } = await context.params;
    const auth = await loadAuthorizedLog(logId);
    if ("error" in auth && auth.error) return auth.error;
    if (!("log" in auth)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { error } = await auth.supabaseAdmin
      .from("student_lesson_logs")
      .delete()
      .eq("id", logId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ deleted: true, id: logId });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to delete lesson log",
      },
      { status: 500 },
    );
  }
}
