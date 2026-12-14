import type { ReactNode } from "react";
import type { ArticleKey } from "@/lib/grammar/articles-chart-data";
import type { PrepositionKey } from "@/lib/grammar/prepositions-chart-data";
import type {
  AspectCellKey,
  AspectTime,
  ConditionalPresentMode,
  ConditionalSlot,
  ConditionalVariantKey,
  DetectorMode,
  PassiveCategory,
  PassiveFormEntry,
  ReportedCategory,
  ReportedFormEntry,
} from "@/lib/grammar/tense-detector-data";

export type GrammarChartCategoryId = "verbs" | "sentences" | "determiners";

export interface GrammarChartCategoryMeta {
  id: GrammarChartCategoryId;
  labelUk: string;
  descriptionUk: string;
}

export interface GrammarChartTopicMeta {
  id: DetectorMode;
  titleUk: string;
  shortTitle: string;
  subtitleUk: string;
  category: GrammarChartCategoryId;
  cefrRange: string;
  thinkingPanelEnabled: boolean;
  placeholderUk: string;
  analyzingMessageUk: string;
  quickExamplesUk: readonly string[];
  keywords: readonly string[];
}

export interface ThinkingStep {
  stepTitle: string;
  questionUk: string;
  cueFromSentence?: string | null;
  decisionChip: string;
  reasonUk: string;
}

export interface AIAnalysisResult {
  inputLanguage?: "uk" | "en";
  fitsCurrentTopic?: boolean;
  topicScopeNoteUk?: string | null;
  ukTrapNote?: string | null;
  thinkingSteps?: ThinkingStep[];
  isCorrect: boolean;
  originalSentence: string;
  correctedSentence: string;
  shortLabelUk: string;
  detectedMode: DetectorMode;
  detectedTitle: string;
  explanationUk: string;
  time: AspectTime;
  isContinuous: boolean;
  isPerfect: boolean;
  isStateVerb?: boolean;
  ifSlot: ConditionalSlot;
  resultSlot: ConditionalSlot;
  presentMode: ConditionalPresentMode;
  detectedUseCaseIndex?: number | null;
  reportedCategory?: ReportedCategory;
  passiveCategory?: PassiveCategory;
  aspectForms?: Record<AspectCellKey, string>;
  conditionalForms?: Record<ConditionalVariantKey, string>;
  reportedForms?: Record<ReportedCategory, ReportedFormEntry>;
  passiveForms?: Record<PassiveCategory, PassiveFormEntry>;
  prepositionChoice?: PrepositionKey;
  prepositionAxis?: "time" | "place" | "both";
  prepositionRuleIds?: string[];
  prepositionExampleTagged?: string | null;
  prepositionContrastNoteUk?: string | null;
  articleChoice?: ArticleKey;
  articleRuleIds?: string[];
  articleExampleTagged?: string | null;
  articleContrastNoteUk?: string | null;
  pastVsPerfectChoice?: "past_simple" | "present_perfect";
  pastVsPerfectRuleId?: string | null;
  pastVsPerfectCue?: string | null;
  pastSimpleSentenceTagged?: string | null;
  presentPerfectSentenceTagged?: string | null;
  pastVsPerfectContrastNoteUk?: string | null;
  beVsDoBranch?: "to_do" | "to_be";
  beVsDoPolarity?: "positive" | "negative" | "question";
  beVsDoSubjectCue?: string | null;
  beVsDoForms?: {
    positiveTagged: string;
    negativeTagged: string;
    questionTagged: string;
  };
  beVsDoContrastNoteUk?: string | null;
  relativeClauseType?: "defining" | "non_defining";
  relativePronoun?: "who" | "which" | "that" | "where" | "when" | "whose";
  relativePronounRole?: "subject" | "object" | "adverbial" | "possessive";
  relativeCanOmitInDefining?: boolean;
  relativeClauseForms?: {
    definingTagged: string;
    definingOmittedTagged?: string | null;
    nonDefiningTagged: string;
    definingMeaningUk: string;
    nonDefiningMeaningUk: string;
    conversionChangesUk: string[];
  };
  relativeContrastNoteUk?: string | null;
}

export interface GrammarChartTopicModuleProps {
  aiResult: AIAnalysisResult | null;
  analysisTick: number;
  onReset: () => void;
  feedbackPanel: ReactNode;
}
