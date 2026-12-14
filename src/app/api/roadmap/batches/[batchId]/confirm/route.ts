import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireTutorOrAdminForStudent } from "@/lib/roadmap/auth";

export const dynamic = "force-dynamic";

const confirmBatchSchema = z.object({
  action: z.enum(["confirm", "dismiss"]).optional().default("confirm"),
  lessonId: z.string().uuid().optional(),
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ batchId: string }> },
) {
  try {
    const { batchId } = await context.params;
    const parsed = confirmBatchSchema.safeParse(
      await request.json().catch(() => null),
    );
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid confirm payload", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const authFirst = await requireTutorOrAdminForStudentCheck(batchId);
    if ("error" in authFirst && authFirst.error) return authFirst.error;
    if (!("batch" in authFirst)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { batch, supabaseAdmin } = authFirst;

    if (parsed.data.action === "dismiss") {
      const { data: dismissed, error } = await supabaseAdmin
        .from("lesson_recommendation_batches")
        .update({ status: "dismissed" })
        .eq("id", batchId)
        .select("*")
        .single();

      if (error || !dismissed) {
        return NextResponse.json(
          { error: error?.message ?? "Failed to dismiss batch" },
          { status: 500 },
        );
      }

      return NextResponse.json({ batch: dismissed, planned_log: null });
    }

    const confirmedLessonId =
      parsed.data.lessonId ?? batch.student_selected_lesson_id;

    if (!confirmedLessonId) {
      return NextResponse.json(
        {
          error:
            "Select a lessonId to confirm (student has not voted yet).",
        },
        { status: 400 },
      );
    }

    const { data: confirmedBatch, error: updateError } = await supabaseAdmin
      .from("lesson_recommendation_batches")
      .update({
        tutor_confirmed_lesson_id: confirmedLessonId,
        status: "confirmed",
      })
      .eq("id", batchId)
      .select("*")
      .single();

    if (updateError || !confirmedBatch) {
      return NextResponse.json(
        { error: updateError?.message ?? "Failed to confirm batch" },
        { status: 500 },
      );
    }

    // Ensure a planned log exists for this student + confirmed lesson
    const { data: existingPlanned } = await supabaseAdmin
      .from("student_lesson_logs")
      .select("*")
      .eq("student_id", batch.student_id)
      .eq("lesson_id", confirmedLessonId)
      .eq("status", "planned")
      .maybeSingle();

    let plannedLog = existingPlanned;
    if (!plannedLog) {
      const { data: insertedLog, error: logError } = await supabaseAdmin
        .from("student_lesson_logs")
        .insert({
          student_id: batch.student_id,
          lesson_id: confirmedLessonId,
          status: "planned",
        })
        .select("*")
        .single();

      if (logError) {
        return NextResponse.json(
          { error: `Confirmed batch, but failed to plan lesson: ${logError.message}` },
          { status: 500 },
        );
      }
      plannedLog = insertedLog;
    }

    return NextResponse.json({ batch: confirmedBatch, planned_log: plannedLog });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to confirm batch",
      },
      { status: 500 },
    );
  }
}

async function requireTutorOrAdminForStudentCheck(batchId: string) {
  const { requireTutorOrAdmin } = await import("@/lib/roadmap/auth");
  const auth = await requireTutorOrAdmin();
  if ("error" in auth) return auth;

  const { data: batch, error: batchError } = await auth.supabaseAdmin
    .from("lesson_recommendation_batches")
    .select("*")
    .eq("id", batchId)
    .maybeSingle();

  if (batchError || !batch) {
    return {
      error: NextResponse.json(
        { error: "Recommendation batch not found" },
        { status: 404 },
      ),
    };
  }

  const studentAuth = await requireTutorOrAdminForStudent(batch.student_id);
  if ("error" in studentAuth) return studentAuth;

  return { ...studentAuth, batch };
}
