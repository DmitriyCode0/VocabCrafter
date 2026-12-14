import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireTutorOrAdmin } from "@/lib/roadmap/auth";
import { targetVocabItemSchema } from "@/lib/roadmap/types";
import type { Json } from "@/types/database";

export const dynamic = "force-dynamic";

const updateVocabSchema = z.object({
  target_vocab: z.array(targetVocabItemSchema),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ lessonId: string }> },
) {
  try {
    const { lessonId } = await context.params;
    const auth = await requireTutorOrAdmin();
    if ("error" in auth) return auth.error;

    const parsed = updateVocabSchema.safeParse(
      await request.json().catch(() => null),
    );
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid target_vocab payload", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const { data, error } = await auth.supabaseAdmin
      .from("lesson_catalog")
      .update({
        target_vocab: parsed.data.target_vocab as unknown as Json,
      })
      .eq("id", lessonId)
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message ?? "Lesson not found" },
        { status: 404 },
      );
    }

    return NextResponse.json({ lesson: data });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to update lesson vocab",
      },
      { status: 500 },
    );
  }
}
