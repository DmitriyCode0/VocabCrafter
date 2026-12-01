"use client";

import type { Transition } from "motion/react";
import {
  MARKER_STYLES,
  type SentenceSegment,
} from "@/lib/grammar/charts/tagging";
import { cn } from "@/lib/utils";

export const FOCUS_RING_CLASS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

export const FOCUS_RING_INSET_CLASS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring";

export function getSpringTransition(
  isDragging: boolean,
  reduceMotion: boolean | null,
): Transition {
  if (reduceMotion) {
    return { duration: 0 };
  }
  if (isDragging) {
    return {
      type: "spring",
      stiffness: 680,
      damping: 40,
      mass: 0.5,
    };
  }
  return {
    type: "spring",
    stiffness: 340,
    damping: 30,
    mass: 0.75,
  };
}

export function getCrossfadeTransition(
  reduceMotion: boolean | null,
): Transition {
  if (reduceMotion) {
    return { duration: 0 };
  }
  return {
    duration: 0.16,
    ease: [0.22, 1, 0.36, 1],
  };
}

export function getColumnCenterPercent(slot: 0 | 1 | 2): number {
  return 16.6667 + slot * 33.3333;
}

export function clientXToColumnSlot(clientX: number, rect: DOMRect): 0 | 1 | 2 {
  const ratio = Math.min(
    0.9999,
    Math.max(0, (clientX - rect.left) / Math.max(1, rect.width)),
  );
  return Math.floor(ratio * 3) as 0 | 1 | 2;
}

export function HighlightedSegments({
  segments,
  badgeClassName,
}: {
  segments: SentenceSegment[];
  badgeClassName?: string;
}) {
  return (
    <>
      {segments.map((seg, segIdx) => {
        if (seg.strikethrough) {
          return (
            <span
              key={segIdx}
              className="mx-0.5 inline-block rounded bg-rose-500/10 px-1 py-0.5 text-rose-600 line-through decoration-rose-500/90 decoration-2 dark:bg-rose-500/15 dark:text-rose-300/85"
            >
              {seg.text}
            </span>
          );
        }
        if (!seg.color) {
          return <span key={segIdx}>{seg.text}</span>;
        }
        const styles = MARKER_STYLES[seg.color];
        return (
          <span
            key={segIdx}
            className={cn(
              "mx-0.5 inline-block rounded-md border px-1.5 py-0.5 font-semibold transition-colors duration-200",
              styles.badge,
              badgeClassName,
            )}
          >
            {seg.text}
          </span>
        );
      })}
    </>
  );
}
