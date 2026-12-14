export type MarkerColor = "amber" | "sky" | "emerald";

export type DetectorMode =
  | "aspects"
  | "be_vs_do"
  | "past_vs_perfect"
  | "conditionals"
  | "reported"
  | "relative_clauses"
  | "passive"
  | "prepositions"
  | "articles";

export interface MarkerStyleSpec {
  badge: string;
  markerBg: string;
  markerBorder: string;
  ring: string;
  text: string;
  strokeHex: string;
}

export const MARKER_STYLES: Record<MarkerColor, MarkerStyleSpec> = {
  amber: {
    badge:
      "border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300",
    markerBg: "bg-amber-500 text-amber-950",
    markerBorder: "border-amber-400",
    ring: "ring-amber-400/40",
    text: "text-amber-600 dark:text-amber-400",
    strokeHex: "#f59e0b",
  },
  sky: {
    badge: "border-sky-500/40 bg-sky-500/15 text-sky-700 dark:text-sky-300",
    markerBg: "bg-sky-500 text-sky-950",
    markerBorder: "border-sky-400",
    ring: "ring-sky-400/40",
    text: "text-sky-600 dark:text-sky-400",
    strokeHex: "#38bdf8",
  },
  emerald: {
    badge:
      "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
    markerBg: "bg-emerald-500 text-emerald-950",
    markerBorder: "border-emerald-400",
    ring: "ring-emerald-400/40",
    text: "text-emerald-600 dark:text-emerald-400",
    strokeHex: "#34d399",
  },
};

export interface SentenceSegment {
  text: string;
  color?: MarkerColor;
  strikethrough?: boolean;
}

/**
 * Parses `[[primary]]`, `{{secondary}}`, `<<tertiary>>`, and `~~strikethrough~~` spans into segments.
 */
export function parseTaggedSentence(
  tagged: string,
  primaryColor: MarkerColor = "emerald",
  secondaryColor: MarkerColor = "sky",
  tertiaryColor: MarkerColor = "amber",
): { plainText: string; segments: SentenceSegment[] } {
  const tokenRegex =
    /(\[\[[\s\S]*?\]\]|\{\{[\s\S]*?\}\}|<<[\s\S]*?>>|~~[\s\S]*?~~)/g;
  const parts = tagged.split(tokenRegex).filter((part) => part.length > 0);

  const segments: SentenceSegment[] = parts.map((part) => {
    if (part.startsWith("[[") && part.endsWith("]]")) {
      return { text: part.slice(2, -2), color: primaryColor };
    }
    if (part.startsWith("{{") && part.endsWith("}}")) {
      return { text: part.slice(2, -2), color: secondaryColor };
    }
    if (part.startsWith("<<") && part.endsWith(">>")) {
      return { text: part.slice(2, -2), color: tertiaryColor };
    }
    if (part.startsWith("~~") && part.endsWith("~~")) {
      return { text: part.slice(2, -2), strikethrough: true };
    }
    return { text: part };
  });

  if (segments.length === 0) {
    return {
      plainText: tagged,
      segments: [{ text: tagged }],
    };
  }

  return {
    plainText: segments.map((segment) => segment.text).join(""),
    segments,
  };
}

export interface TimeMarkerSpec {
  id: string;
  label: string;
  pattern: RegExp;
  excludePattern?: RegExp;
}

export interface ResolvedTimeMarker {
  label: string;
  isActive: boolean;
}
