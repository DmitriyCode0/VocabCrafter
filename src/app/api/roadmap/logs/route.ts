import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireTutorOrAdminForStudent } from "@/lib/roadmap/auth";

export const dynamic = "force-dynamic";

const createLogSchema = z.object({
  studentId: z.string().uuid(),
  lessonId: z.string().uuid(),
  status: z.enum(["planned", "completed"]).optional().default("planned"),
  replaceExistingPlanned: z.boolean().optional().default(true),
});

export async function POST(request: NextRequest) {
  try {
    const parsed = createLogSchema.safeParse(
      await request.json().catch(() => null),
    );
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid lesson log payload", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const { studentId, lessonId, status, replaceExistingPlanned } = parsed.data;
    const auth = await requireTutorOrAdminForStudent(studentId);
    if ("error" in auth) return auth.error;

    const { data: catalogLesson, error: catalogError } = await auth.supabaseAdmin
      .from("lesson_catalog")
      .select("id, title, cefr_level, category")
      .eq("id", lessonId)
      .maybeSingle();

    if (catalogError || !catalogLesson) {
      return NextResponse.json(
        { error: "Catalog lesson not found" },
        { status: 404 },
      );
    }

    if (status === "completed") {
      const { data: existingCompleted } = await auth.supabaseAdmin
        .from("student_lesson_logs")
        .select("*")
        .eq("student_id", studentId)
        .eq("lesson_id", lessonId)
        .eq("status", "completed")
        .maybeSingle();

      if (existingCompleted) {
        return NextResponse.json({
          lesson_log: existingCompleted,
          lesson: catalogLesson,
        });
      }

      const { data: inserted, error: insertError } = await auth.supabaseAdmin
        .from("student_lesson_logs")
        .insert({
          student_id: studentId,
          lesson_id: lessonId,
          status: "completed",
          completed_at: new Date().toISOString(),
        })
        .select("*")
        .single();

      if (insertError || !inserted) {
        return NextResponse.json(
          { error: insertError?.message ?? "Failed to mark completed" },
          { status: 500 },
        );
      }

      return NextResponse.json({ lesson_log: inserted, lesson: catalogLesson });
    }

    // status === "planned"
    if (replaceExistingPlanned) {
      await auth.supabaseAdmin
        .from("student_lesson_logs")
        .delete()
        .eq("student_id", studentId)
        .eq("status", "planned");
    }

    const { data: plannedLog, error: planError } = await auth.supabaseAdmin
      .from("student_lesson_logs")
      .insert({
        student_id: studentId,
        lesson_id: lessonId,
        status: "planned",
      })
      .select("*")
      .single();

    if (planError || !plannedLog) {
      return NextResponse.json(
        { error: planError?.message ?? "Failed to plan lesson" },
        { status: 500 },
      );
    }

    // Confirm any open recommendation batch for this student
    await auth.supabaseAdmin
      .from("lesson_recommendation_batches")
      .update({
        tutor_confirmed_lesson_id: lessonId,
        status: "confirmed",
      })
      .eq("student_id", studentId)
      .in("status", ["pending_vote", "student_voted"]);

    return NextResponse.json({
      lesson_log: plannedLog,
      lesson: catalogLesson,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to save lesson log",
      },
      { status: 500 },
    );
  }
}
