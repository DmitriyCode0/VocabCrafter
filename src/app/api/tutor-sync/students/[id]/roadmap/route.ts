import { NextRequest, NextResponse } from "next/server";
import { selectCandidateLessonsForStudent } from "@/lib/roadmap/ai";
import { verifyTutorSyncBearer } from "@/lib/roadmap/auth";
import { getStudentRoadmapSummary } from "@/lib/roadmap/service";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const authError = verifyTutorSyncBearer(request);
  if (authError) return authError;

  try {
    const { id: studentId } = await context.params;
    const supabaseAdmin = createAdminClient();

    const [{ data: studentProfile, error: profileError }, summary, selection] =
      await Promise.all([
        supabaseAdmin
          .from("profiles")
          .select("id, full_name, email, cefr_level")
          .eq("id", studentId)
          .maybeSingle(),
        getStudentRoadmapSummary(supabaseAdmin, studentId, {
          includeTutorPrivate: true,
        }),
        selectCandidateLessonsForStudent(supabaseAdmin, studentId),
      ]);

    if (profileError || !studentProfile) {
      return NextResponse.json(
        { error: "Student not found" },
        { status: 404 },
      );
    }

    return NextResponse.json({
      student: studentProfile,
      ...summary,
      eligible_months: selection.eligibleMonths,
      b2_grammar_fallback_used: selection.b2GrammarFallbackUsed,
      uncompleted_catalog_candidates: selection.candidates,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to load student roadmap",
      },
      { status: 500 },
    );
  }
}
