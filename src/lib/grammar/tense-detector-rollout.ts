import type { DetectorMode } from "@/lib/grammar/tense-detector-data";
import type { Role } from "@/types/roles";

export const ALL_TENSE_DETECTOR_MODES: readonly DetectorMode[] = [
  "aspects",
  "be_vs_do",
  "past_vs_perfect",
  "conditionals",
  "reported",
  "relative_clauses",
  "passive",
  "prepositions",
  "articles",
];

/**
 * Single source of truth for which Tense Detector modes are visible to students.
 * Tutors and superadmins always have access to all modes in `ALL_TENSE_DETECTOR_MODES`
 * so you can test and refine upcoming tabs before unlocking them here.
 *
 * To roll out a finalized mode to students, uncomment its entry below.
 */
export const STUDENT_RELEASED_TENSE_DETECTOR_MODES: readonly DetectorMode[] = [
  "aspects",
  "be_vs_do",
  "past_vs_perfect",
  // "conditionals",
  // "reported",
  "relative_clauses",
  // "passive",
  "prepositions",
  "articles",
];

export function isTenseDetectorMode(value: string): value is DetectorMode {
  return (ALL_TENSE_DETECTOR_MODES as readonly string[]).includes(value);
}

export function getAllowedTenseDetectorModes(role: Role): DetectorMode[] {
  if (role === "tutor" || role === "superadmin") {
    return [...ALL_TENSE_DETECTOR_MODES];
  }

  return [...STUDENT_RELEASED_TENSE_DETECTOR_MODES];
}

/**
 * Controls which Grammar Charts topics display the visual "Хід думок"
 * (step-by-step thinking process) panel and toggle button.
 * Toggle any topic to true/false here.
 */
export const TENSE_DETECTOR_THINKING_PANEL_ENABLED: Record<
  DetectorMode,
  boolean
> = {
  aspects: true,
  be_vs_do: false,
  past_vs_perfect: false,
  conditionals: true,
  reported: true,
  relative_clauses: false,
  passive: true,
  prepositions: false,
  articles: false,
};

export function isThinkingPanelEnabledForMode(mode: DetectorMode): boolean {
  return TENSE_DETECTOR_THINKING_PANEL_ENABLED[mode];
}
