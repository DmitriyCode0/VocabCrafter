import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { verifyTutorSyncBearer } from "@/lib/roadmap/auth";
import { ingestLessonWrapUp } from "@/lib/roadmap/service";
import { wrapUpModeASchema, wrapUpModeBSchema } from "@/lib/roadmap/types";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const syncLogSchema = z.union([wrapUpModeBSchema, wrapUpModeASchema]);

export async function POST(request: NextRequest) {
  const authError = verifyTutorSyncBearer(request);
  if (authError) return authError;

  try {
    const parsed = syncLogSchema.safeParse(
      await request.json().catch(() => null),
    );
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid wrap-up payload", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const supabaseAdmin = createAdminClient();
    const result = await ingestLessonWrapUp(supabaseAdmin, parsed.data);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to ingest lesson log",
      },
      { status: 500 },
    );
  }
}
