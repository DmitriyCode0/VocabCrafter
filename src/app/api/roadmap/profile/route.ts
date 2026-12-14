import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { loadOrInitializeRoadmapProfile } from "@/lib/roadmap/ai";
import { requireTutorOrAdminForStudent } from "@/lib/roadmap/auth";
import { roadmapCefrLevelSchema } from "@/lib/roadmap/types";

export const dynamic = "force-dynamic";

const updateProfileSchema = z.object({
  studentId: z.string().uuid(),
  current_cefr_level: roadmapCefrLevelSchema.optional(),
  interests: z.array(z.string().trim().min(1)).optional(),
  recurring_weak_spots: z.array(z.string().trim().min(1)).optional(),
  teacher_notes: z.string().optional(),
});

export async function PATCH(request: NextRequest) {
  try {
    const parsed = updateProfileSchema.safeParse(
      await request.json().catch(() => null),
    );
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid profile payload", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const auth = await requireTutorOrAdminForStudent(parsed.data.studentId);
    if ("error" in auth) return auth.error;

    const existing = await loadOrInitializeRoadmapProfile(
      auth.supabaseAdmin,
      parsed.data.studentId,
    );

    const { data, error } = await auth.supabaseAdmin
      .from("student_roadmap_profiles")
      .upsert(
        {
          student_id: parsed.data.studentId,
          current_cefr_level:
            parsed.data.current_cefr_level ?? existing.current_cefr_level,
          interests: parsed.data.interests ?? existing.interests,
          recurring_weak_spots:
            parsed.data.recurring_weak_spots ?? existing.recurring_weak_spots,
          teacher_notes: parsed.data.teacher_notes ?? existing.teacher_notes,
        },
        { onConflict: "student_id" },
      )
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message ?? "Failed to update roadmap profile" },
        { status: 500 },
      );
    }

    return NextResponse.json({ profile: data });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to update roadmap profile",
      },
      { status: 500 },
    );
  }
}
