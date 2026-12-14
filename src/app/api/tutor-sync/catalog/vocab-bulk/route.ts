import { NextRequest, NextResponse } from "next/server";
import { verifyTutorSyncBearer } from "@/lib/roadmap/auth";
import { bulkUpsertCatalogVocab } from "@/lib/roadmap/service";
import { bulkVocabPayloadSchema } from "@/lib/roadmap/types";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const authError = verifyTutorSyncBearer(request);
  if (authError) return authError;

  try {
    const parsed = bulkVocabPayloadSchema.safeParse(
      await request.json().catch(() => null),
    );
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid bulk vocab payload", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const supabaseAdmin = createAdminClient();
    const result = await bulkUpsertCatalogVocab(supabaseAdmin, parsed.data);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to bulk upsert catalog vocab",
      },
      { status: 500 },
    );
  }
}
