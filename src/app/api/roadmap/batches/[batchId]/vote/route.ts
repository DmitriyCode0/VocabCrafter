import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthenticatedRoadmapUser } from "@/lib/roadmap/auth";
import type { RecommendationOption } from "@/lib/roadmap/types";

export const dynamic = "force-dynamic";

const voteSchema = z.object({
  lessonId: z.string().uuid(),
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ batchId: string }> },
) {
  try {
    const { batchId } = await context.params;
    const parsed = voteSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid vote payload", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const auth = await requireAuthenticatedRoadmapUser();
    if ("error" in auth) return auth.error;

    const { data: batch, error: fetchError } = await auth.supabase
      .from("lesson_recommendation_batches")
      .select("*")
      .eq("id", batchId)
      .eq("student_id", auth.user.id)
      .maybeSingle();

    if (fetchError || !batch) {
      return NextResponse.json(
        { error: "Recommendation batch not found" },
        { status: 404 },
      );
    }

    if (batch.status !== "pending_vote" && batch.status !== "student_voted") {
      return NextResponse.json(
        { error: "This recommendation batch is no longer open for voting" },
        { status: 409 },
      );
    }

    const options = Array.isArray(batch.options)
      ? (batch.options as unknown as RecommendationOption[])
      : [];
    const isValidChoice = options.some(
      (opt) => opt.lesson_id === parsed.data.lessonId,
    );
    if (!isValidChoice) {
      return NextResponse.json(
        { error: "Selected lesson is not in this recommendation batch" },
        { status: 400 },
      );
    }

    const { data: updated, error: updateError } = await auth.supabase
      .from("lesson_recommendation_batches")
      .update({
        student_selected_lesson_id: parsed.data.lessonId,
        status: "student_voted",
      })
      .eq("id", batchId)
      .eq("student_id", auth.user.id)
      .select("*")
      .single();

    if (updateError || !updated) {
      return NextResponse.json(
        { error: updateError?.message ?? "Failed to record vote" },
        { status: 500 },
      );
    }

    return NextResponse.json({ batch: updated });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to submit vote",
      },
      { status: 500 },
    );
  }
}
