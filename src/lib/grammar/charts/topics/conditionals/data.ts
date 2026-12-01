import {
  parseTaggedSentence,
  type SentenceSegment,
} from "@/lib/grammar/charts/tagging";

export type ConditionalSlot = 0 | 1 | 2;
export type ConditionalPresentMode = "unreal" | "zero";
export type ConditionalVariantKey =
  | "zero"
  | "first"
  | "second"
  | "third"
  | "mixed_past_present"
  | "mixed_present_past";

export interface ConditionalPositionMeta {
  slot: ConditionalSlot;
  numberLabel: string;
  shortTimeUk: string;
  situationLabelUk: string;
  ifGrammar: string;
  ifShortFormula: string;
  resultGrammar: string;
  resultShortFormula: string;
  hasBackshift: boolean;
}

export const CONDITIONAL_POSITIONS: readonly ConditionalPositionMeta[] = [
  {
    slot: 0,
    numberLabel: "3",
    shortTimeUk: "Минуле",
    situationLabelUk: "Минуле (Past)",
    ifGrammar: "Past Perfect (had + V3)",
    ifShortFormula: "had + V3",
    resultGrammar: "would / could + have V3",
    resultShortFormula: "would + have V3",
    hasBackshift: true,
  },
  {
    slot: 1,
    numberLabel: "2",
    shortTimeUk: "Теперішнє / Загальне",
    situationLabelUk: "Теперішнє / Загальне (Now / General)",
    ifGrammar: "Past Simple (V2 / were)",
    ifShortFormula: "V2 / were",
    resultGrammar: "would / could + V0",
    resultShortFormula: "would + V0",
    hasBackshift: true,
  },
  {
    slot: 2,
    numberLabel: "1",
    shortTimeUk: "Майбутнє",
    situationLabelUk: "Майбутнє (Future)",
    ifGrammar: "Present Simple (V1 / -s)",
    ifShortFormula: "Present Simple",
    resultGrammar: "will / can + V0",
    resultShortFormula: "will + V0",
    hasBackshift: false,
  },
] as const;

/**
 * Enforces pure 1st/2nd/3rd conditionals and limits Mixed conditionals exclusively to positions 2 <-> 3.
 */
export function sanitizeConditionalSlots(
  ifSlot: ConditionalSlot,
  resultSlot: ConditionalSlot,
): { ifSlot: ConditionalSlot; resultSlot: ConditionalSlot } {
  if (ifSlot === 2 || resultSlot === 2) {
    return { ifSlot: 2, resultSlot: 2 };
  }
  return { ifSlot, resultSlot };
}

export function resolveConditionalVariantKey(
  rawIfSlot: ConditionalSlot,
  rawResultSlot: ConditionalSlot,
  presentMode: ConditionalPresentMode,
): ConditionalVariantKey {
  const { ifSlot, resultSlot } = sanitizeConditionalSlots(
    rawIfSlot,
    rawResultSlot,
  );
  if (ifSlot === 1 && resultSlot === 1 && presentMode === "zero") {
    return "zero";
  }
  if (ifSlot === 2 && resultSlot === 2) {
    return "first";
  }
  if (ifSlot === 1 && resultSlot === 1) {
    return "second";
  }
  if (ifSlot === 0 && resultSlot === 0) {
    return "third";
  }
  if (ifSlot === 0 && resultSlot === 1) {
    return "mixed_past_present";
  }
  return "mixed_present_past";
}

export interface ConditionalVariantMeta {
  nameUk: string;
  formula: string;
  explanationUk: string;
  ifClauseTense: string;
  resultClauseTense: string;
  ifBackshifted: boolean;
  resultBackshifted: boolean;
}

export interface SplitConditionalParts {
  ifPart: { plainText: string; segments: SentenceSegment[] };
  resultPart: { plainText: string; segments: SentenceSegment[] };
}

/**
 * Splits a conditional tagged string into highlighted IF (amber) and RESULT (emerald) clauses.
 */
export function splitConditionalSentence(
  tagged: string,
): SplitConditionalParts {
  const commaIndex = tagged.indexOf(",");
  let ifRaw = "";
  let resultRaw = "";

  if (commaIndex !== -1) {
    const left = tagged.slice(0, commaIndex).trim();
    const right = tagged.slice(commaIndex + 1).trim();

    if (
      left.includes("[[") ||
      /^(if|unless|when|provided|suppose)\b/i.test(left)
    ) {
      ifRaw = `${left},`;
      resultRaw = right;
    } else if (right.includes("[[")) {
      ifRaw = right;
      resultRaw = left;
    } else {
      ifRaw = `${left},`;
      resultRaw = right;
    }
  } else {
    const match = /\s+(if|unless)\s+/i.exec(tagged);
    if (match && match.index >= 0) {
      resultRaw = tagged.slice(0, match.index).trim();
      ifRaw = tagged.slice(match.index).trim();
    } else {
      ifRaw = tagged;
      resultRaw = "";
    }
  }

  return {
    ifPart: parseTaggedSentence(ifRaw, "amber", "emerald"),
    resultPart: parseTaggedSentence(resultRaw, "amber", "emerald"),
  };
}

export const CONDITIONAL_META: Record<
  ConditionalVariantKey,
  ConditionalVariantMeta
> = {
  zero: {
    nameUk: "Zero Conditional (Реальний факт)",
    formula: "If + Present Simple , Present Simple",
    explanationUk: "Загальний факт або закономірність, що справджується завжди.",
    ifClauseTense: "Present Simple",
    resultClauseTense: "Present Simple",
    ifBackshifted: false,
    resultBackshifted: false,
  },
  first: {
    nameUk: "1st Conditional (Майбутня умова)",
    formula: "If + Present Simple , will / can + V0",
    explanationUk: "Реальна умова та ймовірний результат у майбутньому.",
    ifClauseTense: "Present Simple",
    resultClauseTense: "will / can + V0",
    ifBackshifted: false,
    resultBackshifted: false,
  },
  second: {
    nameUk: "2nd Conditional (Теперішнє / загальне)",
    formula: "If + Past Simple , would / could + V0",
    explanationUk: "Нереальна або загальна уявна умова (теперішній чи загальний план).",
    ifClauseTense: "Past Simple",
    resultClauseTense: "would / could + V0",
    ifBackshifted: true,
    resultBackshifted: false,
  },
  third: {
    nameUk: "3rd Conditional (Уявне минуле)",
    formula: "If + Past Perfect , would / could + have V3",
    explanationUk: "Нереальна ситуація в минулому, яку вже неможливо змінити.",
    ifClauseTense: "Past Perfect",
    resultClauseTense: "would / could + have V3",
    ifBackshifted: true,
    resultBackshifted: true,
  },
  mixed_past_present: {
    nameUk: "Mixed (3 → 2: Минуле → Теперішнє / Загальне)",
    formula: "If + Past Perfect , would / could + V0",
    explanationUk: "Умова стосується минулого, а результат відчутний зараз або загалом.",
    ifClauseTense: "Past Perfect",
    resultClauseTense: "would / could + V0",
    ifBackshifted: true,
    resultBackshifted: false,
  },
  mixed_present_past: {
    nameUk: "Mixed (2 → 3: Теперішнє / Загальне → Минуле)",
    formula: "If + Past Simple , would / could + have V3",
    explanationUk: "Постійна чи теперішня умова вплинула на результат у минулому.",
    ifClauseTense: "Past Simple",
    resultClauseTense: "would / could + have V3",
    ifBackshifted: true,
    resultBackshifted: true,
  },
};

export interface ConditionalSentenceTemplate {
  id: string;
  labelUk: string;
  isCustom?: boolean;
  forms: Record<ConditionalVariantKey, string>;
}

// ─────────────────────────────────────────────────────────────────
// 3. НЕПРЯМА МОВА (REPORTED SPEECH)
// ─────────────────────────────────────────────────────────────────
