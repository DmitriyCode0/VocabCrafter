import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  generateRecommendationsWithAI,
  selectCandidateLessonsForStudent,
} from "@/lib/roadmap/ai";
import { requireTutorOrAdminForStudent } from "@/lib/roadmap/auth";
import { createRecommendationBatchForStudent } from "@/lib/roadmap/service";

export const dynamic = "force-dynamic";

const recommendRequestSchema = z.object({
  studentId: z.string().uuid(),
  sourceLessonLogId: z.string().uuid().optional().nullable(),
});

export async function POST(request: NextRequest) {
  try {
    const parsed = recommendRequestSchema.safeParse(
      await request.json().catch(() => null),
    );
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request payload", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const auth = await requireTutorOrAdminForStudent(parsed.data.studentId);
    if ("error" in auth) return auth.error;

    const selection = await selectCandidateLessonsForStudent(
      auth.supabaseAdmin,
      parsed.data.studentId,
    );

    const options = await generateRecommendationsWithAI({
      profile: selection.profile,
      candidates: selection.candidates,
      b2GrammarFallbackUsed: selection.b2GrammarFallbackUsed,
    });

    const batch = await createRecommendationBatchForStudent(
      auth.supabaseAdmin,
      {
        studentId: parsed.data.studentId,
        sourceLessonLogId: parsed.data.sourceLessonLogId ?? null,
        options,
      },
    );

    return NextResponse.json({
      batch,
      b2_grammar_fallback_used: selection.b2GrammarFallbackUsed,
      eligible_months: selection.eligibleMonths,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to generate recommendations",
      },
      { status: 500 },
    );
  }
}
