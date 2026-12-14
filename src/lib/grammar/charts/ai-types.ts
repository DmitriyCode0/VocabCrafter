import { z } from "zod";
import type { DetectorMode } from "@/lib/grammar/charts/tagging";
import type { AIAnalysisResult } from "@/lib/grammar/charts/types";

export const reportedFormEntrySchema = z.object({
  directTagged: z.string().trim().min(1),
  reportedTagged: z.string().trim().min(1),
  directBadge: z.string().trim().nullable().optional().catch(null),
  reportedBadge: z.string().trim().nullable().optional().catch(null),
  bridgeLabelUk: z.string().trim().nullable().optional().catch(null),
  directSlot: z.union([z.literal(0), z.literal(1), z.literal(2)]).catch(2),
  reportedSlot: z.union([z.literal(0), z.literal(1), z.literal(2)]).catch(1),
  hasBackshift: z.boolean().catch(true),
});

export const passiveFormEntrySchema = z.object({
  activeTagged: z.string().trim().nullable().optional().catch(null),
  passiveTagged: z.string().trim().nullable().optional().catch(null),
  active: z.string().trim().nullable().optional().catch(null),
  passive: z.string().trim().nullable().optional().catch(null),
  bridgeLabel: z.string().trim().nullable().optional().catch(null),
  badgeText: z.string().trim().nullable().optional().catch(null),
  functionUk: z.string().trim().nullable().optional().catch(null),
  altPassiveTagged: z.string().trim().nullable().optional().catch(null),
  altPassiveNoteUk: z.string().trim().nullable().optional().catch(null),
  verbPatternTitle: z.string().trim().nullable().optional().catch(null),
  verbPatternExplanationUk: z.string().trim().nullable().optional().catch(null),
  ukThoughtCue: z.string().trim().nullable().optional().catch(null),
  bridgeStepTagged: z.string().trim().nullable().optional().catch(null),
  step2NoteUk: z.string().trim().nullable().optional().catch(null),
  step3NoteUk: z.string().trim().nullable().optional().catch(null),
});

export const thinkingStepSchema = z.object({
  stepTitle: z.string().trim().min(1).max(60),
  questionUk: z.string().trim().min(1).max(140),
  cueFromSentence: z.string().trim().max(90).nullable().optional().catch(null),
  decisionChip: z.string().trim().min(1).max(70),
  reasonUk: z.string().trim().min(1).max(240),
});

export const beVsDoFormsSchema = z.object({
  positiveTagged: z.string().trim().min(1),
  negativeTagged: z.string().trim().min(1),
  questionTagged: z.string().trim().min(1),
});

export const relativeClauseFormsSchema = z.object({
  definingTagged: z.string().trim().min(1),
  definingOmittedTagged: z.string().trim().max(500).nullable().optional().catch(null),
  nonDefiningTagged: z.string().trim().min(1),
  definingMeaningUk: z.string().trim().max(260).catch(""),
  nonDefiningMeaningUk: z.string().trim().max(260).catch(""),
  conversionChangesUk: z.array(z.string().trim().max(180)).max(5).catch([]),
});

export const grammarChartAIResponseSchema = z.object({
  inputLanguage: z.enum(["uk", "en"]).optional(),
  fitsCurrentTopic: z.boolean().catch(true),
  topicScopeNoteUk: z.string().trim().max(260).nullable().optional().catch(null),
  ukTrapNote: z.string().trim().max(280).nullable().optional().catch(null),
  thinkingSteps: z.array(thinkingStepSchema).max(4).optional().catch([]),
  isCorrect: z.boolean(),
  correctedSentence: z.string().trim().min(1),
  shortLabelUk: z.string().trim().min(1).max(60),
  detectedMode: z.enum([
    "aspects",
    "be_vs_do",
    "past_vs_perfect",
    "conditionals",
    "reported",
    "relative_clauses",
    "passive",
    "prepositions",
    "articles",
  ]),
  prepositionChoice: z.enum(["in", "on", "at"]).catch("in"),
  prepositionAxis: z.enum(["time", "place", "both"]).catch("both"),
  prepositionRuleIds: z.array(z.string()).max(4).optional().catch([]),
  prepositionExampleTagged: z
    .string()
    .trim()
    .max(500)
    .nullable()
    .optional()
    .catch(null),
  prepositionContrastNoteUk: z
    .string()
    .trim()
    .max(320)
    .nullable()
    .optional()
    .catch(null),
  articleChoice: z.enum(["a_an", "the", "zero"]).catch("the"),
  articleRuleIds: z.array(z.string()).max(6).optional().catch([]),
  articleExampleTagged: z
    .string()
    .trim()
    .max(500)
    .nullable()
    .optional()
    .catch(null),
  articleContrastNoteUk: z
    .string()
    .trim()
    .max(320)
    .nullable()
    .optional()
    .catch(null),
  pastVsPerfectChoice: z
    .enum(["past_simple", "present_perfect"])
    .catch("past_simple"),
  pastVsPerfectRuleId: z.string().trim().max(80).nullable().optional().catch(null),
  pastVsPerfectCue: z.string().trim().max(120).nullable().optional().catch(null),
  pastSimpleSentenceTagged: z
    .string()
    .trim()
    .max(500)
    .nullable()
    .optional()
    .catch(null),
  presentPerfectSentenceTagged: z
    .string()
    .trim()
    .max(500)
    .nullable()
    .optional()
    .catch(null),
  pastVsPerfectContrastNoteUk: z
    .string()
    .trim()
    .max(320)
    .nullable()
    .optional()
    .catch(null),
  beVsDoBranch: z.enum(["to_do", "to_be"]).catch("to_be"),
  beVsDoPolarity: z
    .enum(["positive", "negative", "question"])
    .catch("positive"),
  beVsDoSubjectCue: z.string().trim().max(120).nullable().optional().catch(null),
  beVsDoForms: beVsDoFormsSchema.nullable().optional().catch(null),
  beVsDoContrastNoteUk: z
    .string()
    .trim()
    .max(320)
    .nullable()
    .optional()
    .catch(null),
  relativeClauseType: z.enum(["defining", "non_defining"]).catch("defining"),
  relativePronoun: z
    .enum(["who", "which", "that", "where", "when", "whose"])
    .catch("who"),
  relativePronounRole: z
    .enum(["subject", "object", "adverbial", "possessive"])
    .catch("subject"),
  relativeCanOmitInDefining: z.boolean().catch(false),
  relativeClauseForms: relativeClauseFormsSchema.nullable().optional().catch(null),
  relativeContrastNoteUk: z
    .string()
    .trim()
    .max(320)
    .nullable()
    .optional()
    .catch(null),
  detectedTitle: z.string().trim().min(1).max(100),
  explanationUk: z.string().trim().min(1).max(1200),
  time: z.enum(["past", "present", "future"]).catch("present"),
  isContinuous: z.boolean().catch(false),
  isPerfect: z.boolean().catch(false),
  isStateVerb: z.boolean().catch(false),
  ifSlot: z.union([z.literal(0), z.literal(1), z.literal(2)]).catch(1),
  resultSlot: z.union([z.literal(0), z.literal(1), z.literal(2)]).catch(1),
  presentMode: z.enum(["unreal", "zero"]).catch("unreal"),
  detectedUseCaseIndex: z
    .number()
    .int()
    .min(0)
    .max(10)
    .nullable()
    .optional()
    .catch(null),
  reportedCategory: z
    .enum(["statement", "yes_no_question", "wh_question", "imperative"])
    .catch("statement"),
  passiveCategory: z
    .enum(["basic", "modal_perfect", "infinitive", "gerund"])
    .catch("basic"),
  aspectForms: z.record(z.string(), z.string()).nullable().optional(),
  conditionalForms: z.record(z.string(), z.string()).nullable().optional(),
  reportedForms: z
    .record(z.string(), reportedFormEntrySchema)
    .nullable()
    .optional(),
  passiveForms: z
    .record(z.string(), passiveFormEntrySchema)
    .nullable()
    .optional()
    .catch(null),
});

export type GrammarChartAIRawPayload = z.infer<
  typeof grammarChartAIResponseSchema
>;

export interface GrammarChartTopicAIHandler {
  mode: DetectorMode;
  formsFieldRequirement: string;
  thinkingStepsPrompt?: string;
  buildGraphRulesPrompt: () => string;
  jsonSchemaFragment: string;
  normalizeResponse: (
    result: GrammarChartAIRawPayload,
    originalSentence: string,
  ) => Partial<AIAnalysisResult>;
}
