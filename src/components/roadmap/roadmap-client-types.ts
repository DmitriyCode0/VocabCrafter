import type {
  HydratedRecommendationOption,
  KeyCorrectionItem,
  RoadmapCategory,
  RoadmapCefrLevel,
  TargetVocabItem,
} from "@/lib/roadmap/types";

export interface RoadmapCoverageBucket {
  completed: number;
  total: number;
}

export interface RoadmapCoverageTier {
  cefr_level: RoadmapCefrLevel;
  is_current: boolean;
  completed: number;
  total: number;
  grammar: RoadmapCoverageBucket;
  vocab_anytime: RoadmapCoverageBucket;
  vocab_seasonal: RoadmapCoverageBucket;
}

export interface RoadmapLessonMeta {
  id: string;
  title: string;
  cefr_level: string;
  category: RoadmapCategory;
  grammar_focus: string | null;
  target_vocab: TargetVocabItem[];
}

export interface RoadmapLessonLogItem {
  id: string;
  student_id: string;
  lesson_id: string | null;
  custom_title: string | null;
  status: "planned" | "completed" | "skipped";
  completed_at: string | null;
  summary_bullets: string[];
  key_corrections: KeyCorrectionItem[];
  loose_ends: string[];
  created_at: string;
  updated_at: string;
  lesson: RoadmapLessonMeta | null;
}

export interface RoadmapRecommendationBatch {
  id: string;
  student_id: string;
  source_lesson_log_id: string | null;
  options: HydratedRecommendationOption[];
  student_selected_lesson_id: string | null;
  tutor_confirmed_lesson_id: string | null;
  status: "pending_vote" | "student_voted" | "confirmed" | "dismissed";
  created_at: string;
  updated_at: string;
}

export interface VocabPracticeProgressItem {
  id: string;
  student_id: string;
  lesson_id: string;
  mastered_words: string[];
  last_practiced_at: string;
}

export interface RoadmapProfileData {
  student_id: string;
  current_cefr_level: RoadmapCefrLevel;
  interests: string[];
  recurring_weak_spots: string[];
  teacher_notes: string;
}

export interface RoadmapSummaryPayload {
  profile: RoadmapProfileData;
  coverage: RoadmapCoverageTier[];
  active_batch: RoadmapRecommendationBatch | null;
  planned_lessons: RoadmapLessonLogItem[];
  completed_lessons: RoadmapLessonLogItem[];
  vocab_practice_progress: VocabPracticeProgressItem[];
}

export interface RoadmapCatalogLesson {
  id: string;
  title: string;
  cefr_level: RoadmapCefrLevel;
  category: RoadmapCategory;
  grammar_focus: string | null;
  season_months: number[] | null;
  target_vocab: TargetVocabItem[];
}

export const CATEGORY_BADGE_META: Record<
  RoadmapCategory,
  { label: string; className: string }
> = {
  grammar: {
    label: "Grammar",
    className:
      "border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300",
  },
  vocab_anytime: {
    label: "Vocab Any Time",
    className:
      "border-teal-500/30 bg-teal-500/10 text-teal-700 dark:text-teal-300",
  },
  vocab_seasonal: {
    label: "Vocab Seasonal",
    className:
      "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  },
  unavailable: {
    label: "N/A",
    className:
      "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300",
  },
};
