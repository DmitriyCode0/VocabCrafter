"use client";

import { useSyncExternalStore } from "react";
import { Clock3 } from "lucide-react";
import { useAppI18n } from "@/components/providers/app-language-provider";
import { useClientTimeZone } from "@/components/providers/timezone-cookie-sync";
import {
  getShortTimeZoneLabel,
  resolveLessonTimeZone,
} from "@/lib/lesson-timezone";

const secondClockListeners = new Set<() => void>();
let secondClockTimer: ReturnType<typeof setInterval> | null = null;
let sharedSecondNowMs = 0;

function subscribeSecondClock(listener: () => void) {
  if (secondClockListeners.size === 0) {
    sharedSecondNowMs = Date.now();
    secondClockTimer = setInterval(() => {
      sharedSecondNowMs = Date.now();
      secondClockListeners.forEach((cb) => cb());
    }, 1_000);
  }
  secondClockListeners.add(listener);

  return () => {
    secondClockListeners.delete(listener);
    if (secondClockListeners.size === 0 && secondClockTimer) {
      clearInterval(secondClockTimer);
      secondClockTimer = null;
    }
  };
}

function getClientSecondSnapshot(): number {
  if (sharedSecondNowMs === 0) {
    sharedSecondNowMs = Date.now();
  }
  return sharedSecondNowMs;
}

function getServerSecondSnapshot(): number {
  return 0;
}

function formatZonedClockTime(date: Date, timeZone: string): string {
  const formatted = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).format(date);

  return formatted.startsWith("24:") ? `00:${formatted.slice(3)}` : formatted;
}

function formatZonedClockDate(
  date: Date,
  timeZone: string,
  locale: string,
): string {
  return new Intl.DateTimeFormat(locale, {
    timeZone,
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(date);
}

function extractTimeZoneCity(timeZone: string): string {
  const segment = timeZone.split("/").pop() ?? timeZone;
  return segment.replace(/_/g, " ");
}

/**
 * Hydration-safe live tutor clock ticking every second, synchronized with the
 * active browser IANA timezone (matching lesson projection and vc_tz sync).
 */
export function TutorLiveClock() {
  const nowMs = useSyncExternalStore(
    subscribeSecondClock,
    getClientSecondSnapshot,
    getServerSecondSnapshot,
  );
  const clientTimeZone = useClientTimeZone();
  const { appLanguage } = useAppI18n();

  const resolvedTimeZone = resolveLessonTimeZone(clientTimeZone);
  const locale = appLanguage === "uk" ? "uk-UA" : "en-GB";

  if (nowMs === 0) {
    return (
      <div
        aria-live="off"
        className="inline-flex h-7 min-w-[210px] items-center gap-2 rounded-full border border-border/60 bg-card/70 px-3 text-xs text-muted-foreground shadow-2xs"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500/60" />
        <Clock3 className="h-3.5 w-3.5 text-primary/70" />
        <span className="font-semibold text-foreground/70 tabular-nums">
          --:--:--
        </span>
      </div>
    );
  }

  const now = new Date(nowMs);
  const timeText = formatZonedClockTime(now, resolvedTimeZone);
  const dateText = formatZonedClockDate(now, resolvedTimeZone, locale);
  const shortTz = getShortTimeZoneLabel(now, resolvedTimeZone);
  const city = extractTimeZoneCity(resolvedTimeZone);
  const tzDisplay =
    shortTz && shortTz !== city ? `${city} (${shortTz})` : city || shortTz;

  return (
    <div
      title={resolvedTimeZone}
      aria-live="off"
      className="inline-flex h-7 items-center gap-2 rounded-full border border-border/60 bg-card/70 px-3 text-xs text-muted-foreground shadow-2xs"
    >
      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
      <Clock3 className="h-3.5 w-3.5 shrink-0 text-primary" />
      <span className="font-semibold text-foreground tabular-nums">
        {timeText}
      </span>
      <span aria-hidden="true" className="text-border">
        ·
      </span>
      <span className="whitespace-nowrap">{dateText}</span>
      {tzDisplay ? (
        <span className="rounded bg-muted/70 px-1.5 py-0.5 text-[11px] font-medium text-foreground/80 whitespace-nowrap">
          {tzDisplay}
        </span>
      ) : null}
    </div>
  );
}
