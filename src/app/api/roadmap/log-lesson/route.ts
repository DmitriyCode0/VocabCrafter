import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireTutorOrAdminForStudent } from "@/lib/roadmap/auth";
import { ingestLessonWrapUp } from "@/lib/roadmap/service";
import { wrapUpModeASchema, wrapUpModeBSchema } from "@/lib/roadmap/types";

export const dynamic = "force-dynamic";

const logLessonSchema = z.union([wrapUpModeBSchema, wrapUpModeASchema]);

export async function POST(request: NextRequest) {
  try {
    const parsed = logLessonSchema.safeParse(
      await request.json().catch(() => null),
    );
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid wrap-up payload", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    if (!parsed.data.student_id) {
      return NextResponse.json(
        { error: "student_id is required" },
        { status: 400 },
      );
    }

    const auth = await requireTutorOrAdminForStudent(parsed.data.student_id);
    if ("error" in auth) return auth.error;

    const result = await ingestLessonWrapUp(auth.supabaseAdmin, parsed.data);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to log lesson wrap-up",
      },
      { status: 500 },
    );
  }
}
