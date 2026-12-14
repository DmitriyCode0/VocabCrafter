import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

try {
  process.loadEnvFile(path.resolve(process.cwd(), ".env.local"));
} catch {
  // .env.local is optional if environment variables are already set
}

const VALID_LEVELS = new Set([
  "A1",
  "A1-A2",
  "A2",
  "A2-B1",
  "B1",
  "B1-B2",
  "B2",
  "B2-C1",
  "C1",
]);

const VALID_CATEGORIES = new Set([
  "grammar",
  "vocab_anytime",
  "vocab_seasonal",
  "unavailable",
]);

interface SeedLesson {
  title: string;
  cefr_level: string;
  category: string;
  grammar_focus: string | null;
  season_months: number[] | null;
  legacy_keys: string[];
}

function normalizeForFallback(input: string): string {
  return input
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/[–—]/g, "-")
    .replace(/[?!.,:()]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function stripCefrPrefix(title: string): string {
  const sorted = [...VALID_LEVELS].sort((a, b) => b.length - a.length);
  for (const level of sorted) {
    if (title.startsWith(`${level} `)) {
      return title.slice(level.length + 1).trim();
    }
  }
  return title;
}

async function main() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY",
    );
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const seedPath = path.resolve(process.cwd(), "data/lesson-catalog-seed.json");
  const raw = fs.readFileSync(seedPath, "utf8");
  const lessons = JSON.parse(raw) as SeedLesson[];

  const seenTitles = new Set<string>();
  for (const lesson of lessons) {
    if (!lesson.title || seenTitles.has(lesson.title)) {
      throw new Error(`Duplicate or empty lesson title: ${lesson.title}`);
    }
    seenTitles.add(lesson.title);
    if (!VALID_LEVELS.has(lesson.cefr_level)) {
      throw new Error(
        `Invalid cefr_level "${lesson.cefr_level}" on "${lesson.title}"`,
      );
    }
    if (!VALID_CATEGORIES.has(lesson.category)) {
      throw new Error(
        `Invalid category "${lesson.category}" on "${lesson.title}"`,
      );
    }
  }

  console.log(`Seeding ${lessons.length} unified lessons into lesson_catalog...`);

  // Upsert in chunks, strictly omitting target_vocab so tutor-imported vocab is preserved.
  const CHUNK_SIZE = 100;
  for (let i = 0; i < lessons.length; i += CHUNK_SIZE) {
    const chunk = lessons.slice(i, i + CHUNK_SIZE).map((lesson) => ({
      title: lesson.title,
      cefr_level: lesson.cefr_level,
      category: lesson.category,
      grammar_focus: lesson.grammar_focus,
      season_months: lesson.season_months,
      legacy_keys: lesson.legacy_keys ?? [],
    }));

    const { error } = await supabase
      .from("lesson_catalog")
      .upsert(chunk, { onConflict: "title" });

    if (error) {
      throw new Error(`Failed to upsert lesson_catalog chunk ${i}: ${error.message}`);
    }
  }

  // Fetch all catalog rows to build lookup maps for legacy checkmark migration.
  const { data: catalogRows, error: catalogFetchError } = await supabase
    .from("lesson_catalog")
    .select("id, title, cefr_level, category, legacy_keys");

  if (catalogFetchError || !catalogRows) {
    throw new Error(
      `Failed to fetch lesson_catalog: ${catalogFetchError?.message}`,
    );
  }

  const byLegacyKey = new Map<string, string>();
  const byNormTitle = new Map<string, string>();
  const levelCounts: Record<string, number> = {};
  const categoryCounts: Record<string, number> = {};

  for (const row of catalogRows) {
    levelCounts[row.cefr_level] = (levelCounts[row.cefr_level] ?? 0) + 1;
    categoryCounts[row.category] = (categoryCounts[row.category] ?? 0) + 1;

    for (const legacyKey of row.legacy_keys ?? []) {
      byLegacyKey.set(legacyKey, row.id);
    }
    byNormTitle.set(
      `${row.cefr_level}:${normalizeForFallback(stripCefrPrefix(row.title))}`,
      row.id,
    );
  }

  // Migrate existing checkmarks from tutor_student_lesson_library into student_lesson_logs.
  const { data: legacyRows, error: legacyError } = await supabase
    .from("tutor_student_lesson_library")
    .select("student_id, lesson_key, completed_at");

  if (legacyError) {
    throw new Error(
      `Failed to read tutor_student_lesson_library: ${legacyError.message}`,
    );
  }

  const { data: existingLogs, error: existingLogsError } = await supabase
    .from("student_lesson_logs")
    .select("student_id, lesson_id")
    .eq("status", "completed")
    .not("lesson_id", "is", null);

  if (existingLogsError) {
    throw new Error(
      `Failed to read student_lesson_logs: ${existingLogsError.message}`,
    );
  }

  const existingCompletedPairs = new Set(
    (existingLogs ?? []).map((row) => `${row.student_id}:${row.lesson_id}`),
  );

  const toInsert: Array<{
    student_id: string;
    lesson_id: string;
    status: "completed";
    completed_at: string;
  }> = [];
  const unmatchedKeys: string[] = [];
  let alreadyPresent = 0;

  for (const row of legacyRows ?? []) {
    let lessonId = byLegacyKey.get(row.lesson_key);
    if (!lessonId) {
      const colonIdx = row.lesson_key.indexOf(":");
      if (colonIdx !== -1) {
        const level = row.lesson_key.slice(0, colonIdx);
        const titlePart = row.lesson_key.slice(colonIdx + 1);
        lessonId = byNormTitle.get(
          `${level}:${normalizeForFallback(stripCefrPrefix(titlePart))}`,
        );
      }
    }

    if (!lessonId) {
      unmatchedKeys.push(row.lesson_key);
      continue;
    }

    const pairKey = `${row.student_id}:${lessonId}`;
    if (existingCompletedPairs.has(pairKey)) {
      alreadyPresent++;
      continue;
    }

    existingCompletedPairs.add(pairKey);
    toInsert.push({
      student_id: row.student_id,
      lesson_id: lessonId,
      status: "completed",
      completed_at: row.completed_at,
    });
  }

  if (toInsert.length > 0) {
    for (let i = 0; i < toInsert.length; i += CHUNK_SIZE) {
      const chunk = toInsert.slice(i, i + CHUNK_SIZE);
      const { error: insertError } = await supabase
        .from("student_lesson_logs")
        .insert(chunk);

      if (insertError) {
        throw new Error(
          `Failed to migrate legacy checkmarks: ${insertError.message}`,
        );
      }
    }
  }

  console.log("Seed complete.");
  console.log("Catalog total:", catalogRows.length);
  console.log("By CEFR level:", levelCounts);
  console.log("By category:", categoryCounts);
  console.log(
    `Legacy checkmarks: ${(legacyRows ?? []).length} total, ${toInsert.length} migrated, ${alreadyPresent} already present, ${unmatchedKeys.length} unmatched`,
  );

  if (unmatchedKeys.length > 0) {
    console.error("Unmatched legacy keys:", [...new Set(unmatchedKeys)]);
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
