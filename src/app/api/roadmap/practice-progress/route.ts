import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthenticatedRoadmapUser } from "@/lib/roadmap/auth";

export const dynamic = "force-dynamic";

const practiceProgressSchema = z.object({
  lessonId: z.string().uuid(),
  masteredWords: z.array(z.string().trim().min(1)),
});

export async function POST(request: NextRequest) {
  try {
    const auth = await requireAuthenticatedRoadmapUser();
    if ("error" in auth) return auth.error;

    const parsed = practiceProgressSchema.safeParse(
      await request.json().catch(() => null),
    );
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid practice progress payload", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const uniqueWords = [...new Set(parsed.data.masteredWords)];

    const { data, error } = await auth.supabase
      .from("student_vocab_practice_progress")
      .upsert(
        {
          student_id: auth.user.id,
          lesson_id: parsed.data.lessonId,
          mastered_words: uniqueWords,
          last_practiced_at: new Date().toISOString(),
        },
        { onConflict: "student_id,lesson_id" },
      )
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message ?? "Failed to save practice progress" },
        { status: 500 },
      );
    }

    return NextResponse.json({ progress: data });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to save practice progress",
      },
      { status: 500 },
    );
  }
}
