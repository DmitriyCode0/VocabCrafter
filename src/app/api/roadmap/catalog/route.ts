import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  requireAuthenticatedRoadmapUser,
  requireTutorOrAdmin,
} from "@/lib/roadmap/auth";
import {
  roadmapCategorySchema,
  roadmapCefrLevelSchema,
  targetVocabItemSchema,
} from "@/lib/roadmap/types";
import type { Json } from "@/types/database";

export const dynamic = "force-dynamic";

const createCatalogLessonSchema = z.object({
  title: z.string().trim().min(2),
  cefr_level: roadmapCefrLevelSchema,
  category: roadmapCategorySchema,
  grammar_focus: z.string().trim().nullable().optional(),
  season_months: z
    .array(z.number().int().min(1).max(12))
    .nullable()
    .optional(),
  target_vocab: z.array(targetVocabItemSchema).optional().default([]),
});

export async function GET(request: NextRequest) {
  try {
    const auth = await requireAuthenticatedRoadmapUser();
    if ("error" in auth) return auth.error;

    const { searchParams } = request.nextUrl;
    const level = searchParams.get("level");
    const category = searchParams.get("category");
    const search = searchParams.get("search")?.trim();
    const hasVocab = searchParams.get("hasVocab");

    let query = auth.supabaseAdmin
      .from("lesson_catalog")
      .select(
        "id, title, cefr_level, category, grammar_focus, season_months, target_vocab, created_at, updated_at",
      )
      .order("cefr_level", { ascending: true })
      .order("title", { ascending: true });

    if (auth.profile.role === "student") {
      query = query.neq("category", "unavailable");
    }

    if (level) {
      query = query.eq("cefr_level", level);
    }
    if (category) {
      const parsedCategory = roadmapCategorySchema.safeParse(category);
      if (!parsedCategory.success) {
        return NextResponse.json(
          { error: "Invalid category filter" },
          { status: 400 },
        );
      }
      query = query.eq("category", parsedCategory.data);
    }
    if (search) {
      query = query.ilike("title", `%${search}%`);
    }

    const { data, error } = await query;
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    let lessons = data ?? [];
    if (hasVocab === "true") {
      lessons = lessons.filter(
        (l) => Array.isArray(l.target_vocab) && l.target_vocab.length > 0,
      );
    } else if (hasVocab === "false") {
      lessons = lessons.filter(
        (l) => !Array.isArray(l.target_vocab) || l.target_vocab.length === 0,
      );
    }

    return NextResponse.json({ lessons });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to load catalog",
      },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireTutorOrAdmin();
    if ("error" in auth) return auth.error;

    const parsed = createCatalogLessonSchema.safeParse(
      await request.json().catch(() => null),
    );
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid lesson payload", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const { data, error } = await auth.supabaseAdmin
      .from("lesson_catalog")
      .insert({
        title: parsed.data.title,
        cefr_level: parsed.data.cefr_level,
        category: parsed.data.category,
        grammar_focus: parsed.data.grammar_focus ?? null,
        season_months: parsed.data.season_months ?? null,
        target_vocab: parsed.data.target_vocab as unknown as Json,
      })
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message ?? "Failed to create catalog lesson" },
        { status: 500 },
      );
    }

    return NextResponse.json({ lesson: data }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to create catalog lesson",
      },
      { status: 500 },
    );
  }
}
