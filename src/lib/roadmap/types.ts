import { z } from "zod";

export const ROADMAP_CEFR_LEVELS = [
  "A1",
  "A1-A2",
  "A2",
  "A2-B1",
  "B1",
  "B1-B2",
  "B2",
  "B2-C1",
  "C1",
] as const;

export type RoadmapCefrLevel = (typeof ROADMAP_CEFR_LEVELS)[number];

export const ROADMAP_CATEGORIES = [
  "grammar",
  "vocab_anytime",
  "vocab_seasonal",
  "unavailable",
] as const;

export type RoadmapCategory = (typeof ROADMAP_CATEGORIES)[number];

export interface TargetVocabItem {
  word: string;
  pos?: string;
  definition: string;
  example?: string;
  translation?: string;
}

export interface KeyCorrectionItem {
  said: string;
  better: string;
  pattern?: string;
}

export interface RecommendationOption {
  lesson_id: string;
  title: string;
  cefr_level: string;
  category: string;
  teacher_reason: string;
  student_blurb: string;
}

export interface HydratedRecommendationOption extends RecommendationOption {
  target_vocab?: TargetVocabItem[];
}

export const roadmapCefrLevelSchema = z.enum(ROADMAP_CEFR_LEVELS);
export const roadmapCategorySchema = z.enum(ROADMAP_CATEGORIES);

export const targetVocabItemSchema = z.object({
  word: z.string().trim().min(1),
  pos: z.string().trim().optional(),
  definition: z.string().trim().min(1),
  example: z.string().trim().optional(),
  translation: z.string().trim().optional(),
});

export const keyCorrectionSchema = z.object({
  said: z.string().trim().min(1),
  better: z.string().trim().min(1),
  pattern: z.string().trim().optional(),
});

export const wrapUpModeASchema = z.object({
  mode: z.literal("json").optional().default("json"),
  student_id: z.string().uuid().optional(),
  student_email: z.string().email().optional(),
  student_name: z.string().trim().min(1).optional(),
  lesson_id: z.string().uuid().optional(),
  lesson_title: z.string().trim().min(1).optional(),
  custom_title: z.string().trim().min(1).optional(),
  completed_at: z.string().datetime({ offset: true }).optional(),
  summary_bullets: z.array(z.string().trim().min(1)).default([]),
  key_corrections: z.array(keyCorrectionSchema).default([]),
  weak_spots: z.array(z.string().trim().min(1)).default([]),
  loose_ends: z.array(z.string().trim().min(1)).default([]),
  recommended_titles: z.array(z.string().trim().min(1)).optional(),
  recommended_lesson_ids: z.array(z.string().uuid()).optional(),
  create_recommendations: z.boolean().optional().default(true),
});

export const wrapUpModeBSchema = z.object({
  mode: z.literal("transcript"),
  student_id: z.string().uuid().optional(),
  student_email: z.string().email().optional(),
  student_name: z.string().trim().min(1).optional(),
  lesson_id: z.string().uuid().optional(),
  lesson_title: z.string().trim().min(1).optional(),
  custom_title: z.string().trim().min(1).optional(),
  completed_at: z.string().datetime({ offset: true }).optional(),
  transcript: z.string().trim().min(20),
  create_recommendations: z.boolean().optional().default(true),
});

export const bulkVocabPayloadSchema = z.union([
  z.object({
    entries: z.record(z.string(), z.array(targetVocabItemSchema)),
    dry_run: z.boolean().optional().default(false),
  }),
  z.object({
    items: z
      .array(
        z.object({
          id: z.string().uuid().optional(),
          title: z.string().trim().min(1).optional(),
          target_vocab: z.array(targetVocabItemSchema),
        }),
      )
      .min(1),
    dry_run: z.boolean().optional().default(false),
  }),
]);

export function normalizeCefrLevel(value?: string | null): RoadmapCefrLevel {
  if (value && (ROADMAP_CEFR_LEVELS as readonly string[]).includes(value)) {
    return value as RoadmapCefrLevel;
  }
  return "B1";
}

export function getAdjacentCefrLevels(
  level: RoadmapCefrLevel,
): RoadmapCefrLevel[] {
  const index = ROADMAP_CEFR_LEVELS.indexOf(level);
  if (index === -1) return ["B1"];
  const result: RoadmapCefrLevel[] = [];
  if (index > 0) result.push(ROADMAP_CEFR_LEVELS[index - 1]);
  result.push(ROADMAP_CEFR_LEVELS[index]);
  if (index < ROADMAP_CEFR_LEVELS.length - 1) {
    result.push(ROADMAP_CEFR_LEVELS[index + 1]);
  }
  return result;
}

export function getCurrentAndUpcomingMonths(
  referenceDate: Date = new Date(),
): number[] {
  const currentMonth = referenceDate.getUTCMonth() + 1;
  const nextMonth = currentMonth === 12 ? 1 : currentMonth + 1;
  return [currentMonth, nextMonth];
}

export function isSeasonallyEligible(
  seasonMonths: number[] | null | undefined,
  eligibleMonths: number[],
): boolean {
  if (!seasonMonths || seasonMonths.length === 0) {
    return true;
  }
  return seasonMonths.some((month) => eligibleMonths.includes(month));
}

export function normalizeTitleForMatch(input: string): string {
  return input
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/[–—]/g, "-")
    .replace(/\s*-\s*/g, " ")
    .replace(/[?!.,:()]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function stripCefrPrefix(title: string): string {
  const sorted = [...ROADMAP_CEFR_LEVELS].sort((a, b) => b.length - a.length);
  for (const lvl of sorted) {
    if (title.startsWith(`${lvl} `)) {
      return title.slice(lvl.length + 1).trim();
    }
  }
  return title.trim();
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function matchCatalogLessonByTitle<
  T extends { id: string; title: string; legacy_keys?: string[] | null },
>(catalog: T[], query: string): T | null {
  const trimmed = query.trim();
  if (!trimmed) return null;

  if (UUID_REGEX.test(trimmed)) {
    const byId = catalog.find((item) => item.id === trimmed);
    if (byId) return byId;
  }

  const exactTitle = catalog.find((item) => item.title === trimmed);
  if (exactTitle) return exactTitle;

  const exactLegacy = catalog.find((item) =>
    (item.legacy_keys ?? []).includes(trimmed),
  );
  if (exactLegacy) return exactLegacy;

  const normQuery = normalizeTitleForMatch(trimmed);
  const normFullMatch = catalog.find(
    (item) => normalizeTitleForMatch(item.title) === normQuery,
  );
  if (normFullMatch) return normFullMatch;

  const strippedQuery = normalizeTitleForMatch(stripCefrPrefix(trimmed));
  const normStrippedMatch = catalog.find(
    (item) =>
      normalizeTitleForMatch(stripCefrPrefix(item.title)) === strippedQuery,
  );
  if (normStrippedMatch) return normStrippedMatch;

  return null;
}
