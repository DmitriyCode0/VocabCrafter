import type { GrammarChartTopicAIHandler } from "@/lib/grammar/charts/ai-types";
import type { DetectorMode } from "@/lib/grammar/charts/tagging";
import { articlesAIHandler } from "@/lib/grammar/charts/topics/articles/ai";
import { aspectsAIHandler } from "@/lib/grammar/charts/topics/aspects/ai";
import { conditionalsAIHandler } from "@/lib/grammar/charts/topics/conditionals/ai";
import { passiveAIHandler } from "@/lib/grammar/charts/topics/passive/ai";
import { prepositionsAIHandler } from "@/lib/grammar/charts/topics/prepositions/ai";
import { reportedAIHandler } from "@/lib/grammar/charts/topics/reported/ai";

const AI_HANDLER_BY_MODE: Record<DetectorMode, GrammarChartTopicAIHandler> = {
  aspects: aspectsAIHandler,
  conditionals: conditionalsAIHandler,
  reported: reportedAIHandler,
  passive: passiveAIHandler,
  prepositions: prepositionsAIHandler,
  articles: articlesAIHandler,
};

export function getGrammarChartAIHandler(
  mode: DetectorMode,
): GrammarChartTopicAIHandler {
  return AI_HANDLER_BY_MODE[mode];
}
