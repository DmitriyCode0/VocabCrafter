"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import {
  CalendarClock,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Filter,
  PencilLine,
  Plus,
  RotateCcw,
  Trash2,
  Video,
} from "lucide-react";
import { useClientNow } from "@/components/dashboard/tutor-next-up-cards";
import { CreateLessonDialog } from "@/components/lessons/create-lesson-dialog";
import { DeleteLessonButton } from "@/components/lessons/delete-lesson-button";
import { EditLessonDialog } from "@/components/lessons/edit-lesson-dialog";
import { GoogleCalendarSyncCard } from "@/components/lessons/google-calendar-sync-card";
import { RescheduleLessonDialog } from "@/components/lessons/reschedule-lesson-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import {
  formatLessonCurrency,
  formatLessonDayLabel,
  formatLessonMonthParam,
  formatLessonTimeRange,
  getLessonDisplayTitle,
  getLessonStatusBadgeClassName,
  getLessonStatusLabel,
  LESSON_STATUSES,
  ONE_TIME_LESSON_OPTION_VALUE,
  toLocalIsoDate,
  type LessonStatus,
  type LessonStudentOption,
  type MonthlyLessonItem,
} from "@/lib/lessons";

const START_HOUR = 6;
const END_HOUR = 23;
const TOTAL_HOURS = END_HOUR - START_HOUR;
const HOUR_HEIGHT = 54;
const GRID_HEIGHT = TOTAL_HOURS * HOUR_HEIGHT;
const SNAP_MINUTES = 15;
const LONG_PRESS_MS = 220;
const DRAG_MOVE_THRESHOLD_PX = 6;
const SHORT_WEEKDAY_LABELS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];

export interface MobileWeeklyGoogleSyncConfig {
  available: boolean;
  connectHref: string;
  connection: {
    googleEmail: string | null;
    calendarId: string;
    connectedAt: string;
    lastSyncedAt: string | null;
    lastSyncError: string | null;
    hasTranscriptScope?: boolean;
  } | null;
}

interface MobileWeeklyLessonsViewProps {
  lessons: MonthlyLessonItem[];
  referenceMonth: Date;
  todayIso: string;
  timeZoneShortLabel?: string | null;
  canManageLessons?: boolean;
  studentOptions?: LessonStudentOption[];
  onLessonUpdated?: (lesson: MonthlyLessonItem) => void;
  onLessonDeleted?: (lessonId: string) => void;
  onVisibleMonthChange?: (monthParam: string) => void;
  headerTabs?: ReactNode;
  googleCalendarSync?: MobileWeeklyGoogleSyncConfig;
}

interface PositionedGridEvent {
  lesson: MonthlyLessonItem;
  startMin: number;
  endMin: number;
  visualEndMin: number;
  colIndex: number;
  colCount: number;
}

interface DragPreviewState {
  lesson: MonthlyLessonItem;
  targetDayIndex: number;
  targetIsoDate: string;
  startMin: number;
  endMin: number;
}

interface DragSession {
  pointerId: number;
  pointerType: string;
  lesson: MonthlyLessonItem;
  startX: number;
  startY: number;
  offsetYInBlock: number;
  durationMin: number;
  isDragging: boolean;
  movedTooFarBeforeTimer: boolean;
  timerId: number | null;
}

function parseIsoDate(isoDate: string): Date {
  return new Date(`${isoDate}T00:00:00`);
}

function getMondayOfWeek(date: Date): Date {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const offset = (copy.getDay() + 6) % 7;
  copy.setDate(copy.getDate() - offset);
  return copy;
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

function computeInitialWeekStartIso(referenceMonth: Date, todayIso: string): string {
  const today = parseIsoDate(todayIso);
  const sameMonthAsToday =
    referenceMonth.getFullYear() === today.getFullYear() &&
    referenceMonth.getMonth() === today.getMonth();
  const anchor = sameMonthAsToday
    ? today
    : new Date(referenceMonth.getFullYear(), referenceMonth.getMonth(), 1);
  return toLocalIsoDate(getMondayOfWeek(anchor));
}

function parseHhMmToMinutes(value: string | null | undefined): number | null {
  if (!value) return null;
  const parts = value.trim().split(":");
  if (parts.length < 2) return null;
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  if (!Number.isInteger(h) || !Number.isInteger(m) || h < 0 || h > 23 || m < 0 || m > 59) {
    return null;
  }
  return h * 60 + m;
}

function formatMinutesToHhMm(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, totalMinutes));
  const hours = Math.floor(clamped / 60);
  const mins = clamped % 60;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

function formatHourGutter(hour: number): string {
  return `${String(hour).padStart(2, "0")}:00`;
}

function formatMonthTitle(weekStart: Date): string {
  const thursday = addDays(weekStart, 3);
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
  }).format(thursday);
}

function getCompactParticipantLabel(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "Lesson";
  const parts = trimmed.split(/\s+/);
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[1][0]}.`;
}

function getEventBlockClasses(status: LessonStatus): string {
  switch (status) {
    case "completed":
      return "border-emerald-300/35 bg-emerald-600/85 text-white";
    case "cancelled":
      return "border-rose-400/40 bg-rose-500/25 text-rose-100 line-through opacity-75";
    default:
      return "border-sky-300/40 bg-sky-500/90 text-white";
  }
}

function computeDayPositionedEvents(
  dayLessons: MonthlyLessonItem[],
): {
  positioned: PositionedGridEvent[];
  allDayOrOutside: MonthlyLessonItem[];
} {
  const timed: Array<{
    lesson: MonthlyLessonItem;
    startMin: number;
    endMin: number;
    visualEndMin: number;
  }> = [];
  const allDayOrOutside: MonthlyLessonItem[] = [];

  for (const lesson of dayLessons) {
    const startMin = parseHhMmToMinutes(lesson.startTime);
    if (
      startMin === null ||
      startMin < START_HOUR * 60 ||
      startMin >= END_HOUR * 60
    ) {
      allDayOrOutside.push(lesson);
      continue;
    }

    const parsedEnd = parseHhMmToMinutes(lesson.endTime);
    const rawEnd =
      parsedEnd !== null && parsedEnd > startMin ? parsedEnd : startMin + 60;
    const clampedEnd = Math.min(END_HOUR * 60, rawEnd);
    const visualEndMin = Math.min(
      END_HOUR * 60,
      Math.max(clampedEnd, startMin + 30),
    );

    timed.push({
      lesson,
      startMin,
      endMin: clampedEnd,
      visualEndMin,
    });
  }

  timed.sort(
    (a, b) => a.startMin - b.startMin || b.visualEndMin - a.visualEndMin,
  );

  // Partition into connected overlapping clusters for clean side-by-side widths
  const positioned: PositionedGridEvent[] = [];
  let cluster: typeof timed = [];
  let clusterEnd = -1;

  function flushCluster(items: typeof timed) {
    if (items.length === 0) return;

    const colEnds: number[] = [];
    const assigned = items.map((item) => {
      let colIndex = colEnds.findIndex((end) => end <= item.startMin);
      if (colIndex === -1) {
        colIndex = colEnds.length;
        colEnds.push(item.visualEndMin);
      } else {
        colEnds[colIndex] = item.visualEndMin;
      }
      return { item, colIndex };
    });

    const colCount = Math.max(1, colEnds.length);
    for (const { item, colIndex } of assigned) {
      positioned.push({
        lesson: item.lesson,
        startMin: item.startMin,
        endMin: item.endMin,
        visualEndMin: item.visualEndMin,
        colIndex,
        colCount,
      });
    }
  }

  for (const item of timed) {
    if (cluster.length === 0 || item.startMin < clusterEnd) {
      cluster.push(item);
      clusterEnd = Math.max(clusterEnd, item.visualEndMin);
    } else {
      flushCluster(cluster);
      cluster = [item];
      clusterEnd = item.visualEndMin;
    }
  }
  flushCluster(cluster);

  return { positioned, allDayOrOutside };
}

export function MobileWeeklyLessonsView({
  lessons,
  referenceMonth,
  todayIso,
  timeZoneShortLabel,
  canManageLessons = false,
  studentOptions = [],
  onLessonUpdated,
  onLessonDeleted,
  onVisibleMonthChange,
  headerTabs,
  googleCalendarSync,
}: MobileWeeklyLessonsViewProps) {
  const clientNow = useClientNow();
  const [weekStartIso, setWeekStartIso] = useState<string>(() =>
    computeInitialWeekStartIso(referenceMonth, todayIso),
  );
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [studentFilter, setStudentFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const [quickCreateSlot, setQuickCreateSlot] = useState<{
    date: string;
    startTime?: string;
    endTime?: string;
  } | null>(null);
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);
  const [syncSheetOpen, setSyncSheetOpen] = useState(false);
  const [pendingReschedule, setPendingReschedule] = useState<{
    lesson: MonthlyLessonItem;
    targetDate: string;
    targetStartTime?: string | null;
    targetEndTime?: string | null;
  } | null>(null);

  const [dragPreview, setDragPreview] = useState<DragPreviewState | null>(null);
  const dragSessionRef = useRef<DragSession | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const gridBodyRef = useRef<HTMLDivElement | null>(null);
  const hasAutoScrolledRef = useRef(false);

  // Scroll the calendar canvas once on mount so working hours (~9:00 / live time) sit comfortably in view
  useEffect(() => {
    if (hasAutoScrolledRef.current) return;
    const container = scrollContainerRef.current;
    if (!container) return;

    hasAutoScrolledRef.current = true;
    const currentHour = new Date().getHours();
    const focusHour = Math.min(18, Math.max(9, currentHour));
    const targetScrollTop = Math.max(0, (focusHour - START_HOUR - 2) * HOUR_HEIGHT);
    container.scrollTop = targetScrollTop;
  }, []);

  const filteredLessons = useMemo(() => {
    return lessons.filter((lesson) => {
      if (statusFilter !== "all" && lesson.status !== statusFilter) {
        return false;
      }
      if (studentFilter === "all") {
        return true;
      }
      if (studentFilter === ONE_TIME_LESSON_OPTION_VALUE) {
        return !lesson.studentId;
      }
      return lesson.studentId === studentFilter;
    });
  }, [lessons, statusFilter, studentFilter]);

  const activeFilterCount =
    (studentFilter !== "all" ? 1 : 0) + (statusFilter !== "all" ? 1 : 0);
  const hasActiveFilters = activeFilterCount > 0;

  const weekStartDate = useMemo(() => parseIsoDate(weekStartIso), [weekStartIso]);
  const monthTitle = useMemo(() => formatMonthTitle(weekStartDate), [weekStartDate]);

  const weekDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, index) => {
      const date = addDays(weekStartDate, index);
      const isoDate = toLocalIsoDate(date);
      return {
        index,
        isoDate,
        weekdayShort: SHORT_WEEKDAY_LABELS[index] ?? "",
        dayNumber: date.getDate(),
        isToday: isoDate === todayIso,
      };
    });
  }, [todayIso, weekStartDate]);

  const lessonsByDate = useMemo(() => {
    const startIso = weekDays[0]?.isoDate ?? weekStartIso;
    const endIso = weekDays[6]?.isoDate ?? weekStartIso;
    const map = new Map<string, MonthlyLessonItem[]>();
    for (const lesson of filteredLessons) {
      if (lesson.lessonDate < startIso || lesson.lessonDate > endIso) {
        continue;
      }
      const list = map.get(lesson.lessonDate) ?? [];
      list.push(lesson);
      map.set(lesson.lessonDate, list);
    }
    return map;
  }, [filteredLessons, weekDays, weekStartIso]);

  const positionedByDay = useMemo(() => {
    return weekDays.map((day) => {
      const dayLessons = lessonsByDate.get(day.isoDate) ?? [];
      return computeDayPositionedEvents(dayLessons);
    });
  }, [lessonsByDate, weekDays]);

  const hasAnyAllDayRow = useMemo(
    () => positionedByDay.some((day) => day.allDayOrOutside.length > 0),
    [positionedByDay],
  );

  const activeLesson = useMemo(
    () =>
      activeLessonId
        ? (lessons.find((lesson) => lesson.id === activeLessonId) ?? null)
        : null,
    [activeLessonId, lessons],
  );

  const quickCreateDefaultStudentId =
    studentFilter !== "all" && studentFilter !== ONE_TIME_LESSON_OPTION_VALUE
      ? studentFilter
      : undefined;

  const liveIndicator = useMemo(() => {
    if (!clientNow) return null;
    const todayIndex = weekDays.findIndex((d) => d.isoDate === todayIso);
    if (todayIndex === -1) return null;

    const currentMinutes = clientNow.getHours() * 60 + clientNow.getMinutes();
    if (currentMinutes < START_HOUR * 60 || currentMinutes > END_HOUR * 60) {
      return null;
    }

    return {
      dayIndex: todayIndex,
      topPx: ((currentMinutes - START_HOUR * 60) / 60) * HOUR_HEIGHT,
    };
  }, [clientNow, todayIso, weekDays]);

  function stepWeek(deltaWeeks: number) {
    const nextMonday = addDays(weekStartDate, deltaWeeks * 7);
    setWeekStartIso(toLocalIsoDate(nextMonday));
    const thursday = addDays(nextMonday, 3);
    onVisibleMonthChange?.(formatLessonMonthParam(thursday));
  }

  function jumpToToday() {
    const todayDate = parseIsoDate(todayIso);
    const currentMonday = getMondayOfWeek(todayDate);
    setWeekStartIso(toLocalIsoDate(currentMonday));
    onVisibleMonthChange?.(formatLessonMonthParam(todayDate));
  }

  function computeDragTargets(
    clientX: number,
    clientY: number,
    offsetYInBlock: number,
    durationMin: number,
    lesson: MonthlyLessonItem,
  ): DragPreviewState | null {
    const gridEl = gridBodyRef.current;
    if (!gridEl) return null;

    const rect = gridEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;

    const colWidth = rect.width / 7;
    const rawCol = Math.floor((clientX - rect.left) / colWidth);
    const targetDayIndex = Math.max(0, Math.min(6, rawCol));
    const targetDay = weekDays[targetDayIndex];
    if (!targetDay) return null;

    const topPx = clientY - rect.top - offsetYInBlock;
    const rawMinutes = START_HOUR * 60 + (topPx / HOUR_HEIGHT) * 60;
    const snappedStart = Math.round(rawMinutes / SNAP_MINUTES) * SNAP_MINUTES;
    const maxStart = END_HOUR * 60 - Math.max(30, durationMin);
    const clampedStart = Math.max(START_HOUR * 60, Math.min(maxStart, snappedStart));
    const clampedEnd = Math.min(END_HOUR * 60, clampedStart + durationMin);

    return {
      lesson,
      targetDayIndex,
      targetIsoDate: targetDay.isoDate,
      startMin: clampedStart,
      endMin: clampedEnd,
    };
  }

  function clearDragTimer(session: DragSession | null) {
    if (session?.timerId !== null && session?.timerId !== undefined) {
      window.clearTimeout(session.timerId);
      session.timerId = null;
    }
  }

  function handleLessonPointerDown(
    event: ReactPointerEvent<HTMLDivElement>,
    positioned: PositionedGridEvent,
  ) {
    event.stopPropagation();

    if (event.button !== 0 && event.pointerType === "mouse") {
      return;
    }

    const blockRect = event.currentTarget.getBoundingClientRect();
    const offsetYInBlock = Math.max(
      0,
      Math.min(blockRect.height, event.clientY - blockRect.top),
    );
    const durationMin = Math.max(15, positioned.endMin - positioned.startMin);
    const pointerId = event.pointerId;
    const pointerType = event.pointerType;
    const clientX = event.clientX;
    const clientY = event.clientY;
    const blockEl = event.currentTarget;

    const session: DragSession = {
      pointerId,
      pointerType,
      lesson: positioned.lesson,
      startX: clientX,
      startY: clientY,
      offsetYInBlock,
      durationMin,
      isDragging: false,
      movedTooFarBeforeTimer: false,
      timerId: null,
    };

    if (canManageLessons && pointerType === "touch") {
      session.timerId = window.setTimeout(() => {
        const current = dragSessionRef.current;
        if (!current || current.pointerId !== pointerId || current.movedTooFarBeforeTimer) {
          return;
        }
        current.isDragging = true;
        current.timerId = null;
        try {
          blockEl.setPointerCapture(pointerId);
        } catch {
          // Ignore pointer capture errors
        }
        if (typeof navigator !== "undefined" && "vibrate" in navigator) {
          try {
            navigator.vibrate(15);
          } catch {
            // Ignore vibration failures
          }
        }
        const initialPreview = computeDragTargets(
          current.startX,
          current.startY,
          current.offsetYInBlock,
          current.durationMin,
          current.lesson,
        );
        if (initialPreview) {
          setDragPreview(initialPreview);
        }
      }, LONG_PRESS_MS);
    }

    dragSessionRef.current = session;
  }

  function handleLessonPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const session = dragSessionRef.current;
    if (!session || session.pointerId !== event.pointerId) return;

    const dx = event.clientX - session.startX;
    const dy = event.clientY - session.startY;
    const distance = Math.hypot(dx, dy);

    if (!session.isDragging) {
      if (session.pointerType === "touch") {
        if (distance > DRAG_MOVE_THRESHOLD_PX) {
          session.movedTooFarBeforeTimer = true;
          clearDragTimer(session);
        }
        return;
      }

      if (canManageLessons && distance > DRAG_MOVE_THRESHOLD_PX) {
        session.isDragging = true;
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          // Ignore pointer capture errors
        }
      } else {
        return;
      }
    }

    event.preventDefault();
    event.stopPropagation();

    // Auto-scroll container gently when dragging close to top or bottom edge
    const scrollEl = scrollContainerRef.current;
    if (scrollEl) {
      const scrollRect = scrollEl.getBoundingClientRect();
      if (event.clientY < scrollRect.top + 42) {
        scrollEl.scrollTop -= 12;
      } else if (event.clientY > scrollRect.bottom - 42) {
        scrollEl.scrollTop += 12;
      }
    }

    const nextPreview = computeDragTargets(
      event.clientX,
      event.clientY,
      session.offsetYInBlock,
      session.durationMin,
      session.lesson,
    );
    if (nextPreview) {
      setDragPreview(nextPreview);
    }
  }

  function finishPointerSession(
    event: ReactPointerEvent<HTMLDivElement>,
    cancelled: boolean,
  ) {
    const session = dragSessionRef.current;
    if (!session || session.pointerId !== event.pointerId) return;

    clearDragTimer(session);

    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch {
      // Ignore release errors
    }

    const wasDragging = session.isDragging;
    const movedDist = Math.hypot(
      event.clientX - session.startX,
      event.clientY - session.startY,
    );
    const activePreview = wasDragging
      ? computeDragTargets(
          event.clientX,
          event.clientY,
          session.offsetYInBlock,
          session.durationMin,
          session.lesson,
        ) ?? dragPreview
      : null;

    dragSessionRef.current = null;
    setDragPreview(null);

    if (cancelled) {
      return;
    }

    if (wasDragging && activePreview) {
      const targetStartTime = formatMinutesToHhMm(activePreview.startMin);
      const targetEndTime = formatMinutesToHhMm(activePreview.endMin);
      const originalStart = session.lesson.startTime
        ? session.lesson.startTime.slice(0, 5)
        : null;

      if (
        activePreview.targetIsoDate !== session.lesson.lessonDate ||
        targetStartTime !== originalStart
      ) {
        setPendingReschedule({
          lesson: session.lesson,
          targetDate: activePreview.targetIsoDate,
          targetStartTime,
          targetEndTime,
        });
      }
      return;
    }

    if (!session.movedTooFarBeforeTimer && movedDist < 8) {
      setActiveLessonId(session.lesson.id);
    }
  }

  function handleEmptySlotClick(
    event: React.MouseEvent<HTMLDivElement>,
    isoDate: string,
  ) {
    if (!canManageLessons || dragPreview) return;

    const colRect = event.currentTarget.getBoundingClientRect();
    const clickY = event.clientY - colRect.top;
    const rawMin = START_HOUR * 60 + (clickY / HOUR_HEIGHT) * 60;
    const snappedStart = Math.max(
      START_HOUR * 60,
      Math.min(END_HOUR * 60 - 60, Math.floor(rawMin / 30) * 30),
    );
    const startTime = formatMinutesToHhMm(snappedStart);
    const endTime = formatMinutesToHhMm(snappedStart + 60);

    setQuickCreateSlot({
      date: isoDate,
      startTime,
      endTime,
    });
  }

  const syncConnected = Boolean(
    googleCalendarSync?.available && googleCalendarSync.connection,
  );
  const syncNeedsAttention = Boolean(
    googleCalendarSync?.available &&
      googleCalendarSync.connection &&
      (googleCalendarSync.connection.hasTranscriptScope === false ||
        googleCalendarSync.connection.lastSyncError),
  );

  const hourMarks = useMemo(
    () => Array.from({ length: TOTAL_HOURS }, (_, idx) => START_HOUR + idx),
    [],
  );

  return (
    <div className="flex flex-col bg-background">
      {/* Compact Top Chrome */}
      <div className="space-y-2 border-b border-border/60 bg-background/95 px-3 pt-2 pb-2 backdrop-blur-sm">
        {headerTabs ? (
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0 flex-1">{headerTabs}</div>
            {googleCalendarSync ? (
              <button
                type="button"
                onClick={() => setSyncSheetOpen(true)}
                aria-label="Google Calendar sync settings"
                className="relative flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-border/70 bg-card/70 px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                <CalendarDays className="h-3.5 w-3.5" />
                <span
                  className={cn(
                    "h-2 w-2 rounded-full",
                    syncNeedsAttention
                      ? "bg-amber-500"
                      : syncConnected
                        ? "bg-emerald-500"
                        : "bg-muted-foreground/40",
                  )}
                />
              </button>
            ) : null}
          </div>
        ) : null}

        {/* Google Calendar-style Week Controls */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5">
            {canManageLessons ? (
              <Button
                type="button"
                size="icon"
                aria-label="Add lesson"
                onClick={() => setQuickCreateSlot({ date: todayIso })}
                className="h-8 w-8 shrink-0 rounded-xl shadow-xs"
              >
                <Plus className="h-4 w-4" />
              </Button>
            ) : null}

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={jumpToToday}
              className="h-8 shrink-0 rounded-full px-3 text-xs font-medium"
            >
              Today
            </Button>

            <div className="flex items-center">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-7 px-0"
                onClick={() => stepWeek(-1)}
                aria-label="Previous week"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-7 px-0"
                onClick={() => stepWeek(1)}
                aria-label="Next week"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>

            <h2 className="truncate text-sm font-semibold tracking-tight text-foreground">
              {monthTitle}
            </h2>
          </div>

          {canManageLessons ? (
            <Button
              type="button"
              variant={hasActiveFilters || filtersOpen ? "secondary" : "ghost"}
              size="sm"
              className="relative h-8 shrink-0 gap-1 px-2 text-xs"
              onClick={() => setFiltersOpen((prev) => !prev)}
            >
              <Filter className="h-3.5 w-3.5" />
              {hasActiveFilters ? (
                <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground">
                  {activeFilterCount}
                </span>
              ) : null}
            </Button>
          ) : null}
        </div>

        {canManageLessons && (filtersOpen || hasActiveFilters) ? (
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <Select value={studentFilter} onValueChange={setStudentFilter}>
              <SelectTrigger className="h-8 min-w-[130px] flex-1 bg-card/70 text-xs">
                <SelectValue placeholder="All students" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All students</SelectItem>
                <SelectItem value={ONE_TIME_LESSON_OPTION_VALUE}>
                  One-time only
                </SelectItem>
                {studentOptions.map((student) => (
                  <SelectItem key={student.id} value={student.id}>
                    {student.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-8 w-[118px] bg-card/70 text-xs">
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                {LESSON_STATUSES.map((status) => (
                  <SelectItem key={status} value={status}>
                    {getLessonStatusLabel(status)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {hasActiveFilters ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-8 px-2 text-xs text-muted-foreground hover:text-foreground"
                onClick={() => {
                  setStudentFilter("all");
                  setStatusFilter("all");
                }}
              >
                <RotateCcw className="mr-1 h-3.5 w-3.5" />
                Reset
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Scrollable Google Calendar-Style 7-Column Weekly Grid */}
      <div
        ref={scrollContainerRef}
        className="relative h-[calc(100dvh-14.5rem)] min-h-[380px] overflow-y-auto overflow-x-hidden select-none"
      >
        {/* Sticky Mon-Sun Day Header Row */}
        <div className="sticky top-0 z-20 border-b border-border/60 bg-background/95 backdrop-blur-sm">
          <div className="flex items-center py-1.5">
            <div className="flex w-11 shrink-0 items-end justify-center pb-0.5 text-[9px] font-medium uppercase text-muted-foreground">
              {timeZoneShortLabel || "LOC"}
            </div>
            <div className="grid flex-1 grid-cols-7">
              {weekDays.map((day) => (
                <div
                  key={day.isoDate}
                  className="flex flex-col items-center justify-center gap-0.5"
                >
                  <span
                    className={cn(
                      "text-[10px] font-medium tracking-wide",
                      day.isToday ? "text-primary" : "text-muted-foreground",
                    )}
                  >
                    {day.weekdayShort}
                  </span>
                  <span
                    className={cn(
                      "inline-flex size-7 items-center justify-center rounded-full text-sm font-semibold tabular-nums",
                      day.isToday
                        ? "bg-primary text-primary-foreground shadow-xs"
                        : "text-foreground",
                    )}
                  >
                    {day.dayNumber}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Optional All-Day / Untimed Row */}
          {hasAnyAllDayRow ? (
            <div className="flex border-t border-border/40 py-1">
              <div className="w-11 shrink-0 text-center text-[9px] text-muted-foreground">
                Any
              </div>
              <div className="grid flex-1 grid-cols-7 gap-0.5 px-0.5">
                {positionedByDay.map((dayGroup, idx) => (
                  <div
                    key={weekDays[idx]?.isoDate ?? idx}
                    className="space-y-0.5"
                  >
                    {dayGroup.allDayOrOutside.map((lesson) => (
                      <button
                        key={lesson.id}
                        type="button"
                        onClick={() => setActiveLessonId(lesson.id)}
                        className={cn(
                          "block w-full truncate rounded px-1 py-0.5 text-left text-[9px] font-semibold",
                          getEventBlockClasses(lesson.status),
                        )}
                      >
                        {getCompactParticipantLabel(lesson.participantName)}
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        {/* Time-Grid Canvas (06:00 - 23:00) */}
        <div
          className="relative flex"
          style={{ height: `${GRID_HEIGHT}px` }}
        >
          {/* Left Hour Labels */}
          <div className="relative w-11 shrink-0 border-r border-border/40 bg-background">
            {hourMarks.map((hour, idx) => (
              <div
                key={hour}
                className="relative"
                style={{ height: `${HOUR_HEIGHT}px` }}
              >
                {idx > 0 ? (
                  <span className="absolute -top-2 right-1.5 text-[10px] tabular-nums text-muted-foreground">
                    {formatHourGutter(hour)}
                  </span>
                ) : null}
              </div>
            ))}
          </div>

          {/* 7 Day Columns */}
          <div
            ref={gridBodyRef}
            className={cn(
              "relative grid flex-1 grid-cols-7",
              dragPreview && "touch-none",
            )}
          >
            {/* Background Hour + Half-Hour Lines */}
            <div className="pointer-events-none absolute inset-0">
              {hourMarks.map((hour) => (
                <div
                  key={hour}
                  className="relative border-b border-border/35"
                  style={{ height: `${HOUR_HEIGHT}px` }}
                >
                  <div className="absolute inset-x-0 top-1/2 border-b border-dashed border-border/15" />
                </div>
              ))}
            </div>

            {/* Day Columns + Empty Slot Tap + Events */}
            {weekDays.map((day, dayIndex) => {
              const dayEvents = positionedByDay[dayIndex]?.positioned ?? [];

              return (
                <div
                  key={day.isoDate}
                  onClick={(event) => handleEmptySlotClick(event, day.isoDate)}
                  className={cn(
                    "relative border-l border-border/30 first:border-l-0",
                    day.isToday && "bg-primary/[0.03]",
                    dragPreview?.targetIsoDate === day.isoDate &&
                      "bg-primary/[0.07]",
                  )}
                >
                  {dayEvents.map((positioned) => {
                    const topPx =
                      ((positioned.startMin - START_HOUR * 60) / 60) *
                      HOUR_HEIGHT;
                    const heightPx = Math.max(
                      24,
                      ((positioned.visualEndMin - positioned.startMin) / 60) *
                        HOUR_HEIGHT -
                        2,
                    );
                    const widthPct = 100 / positioned.colCount;
                    const leftPct = positioned.colIndex * widthPct;
                    const isDraggedSource =
                      dragPreview?.lesson.id === positioned.lesson.id;

                    return (
                      <div
                        key={positioned.lesson.id}
                        role="button"
                        tabIndex={0}
                        onPointerDown={(event) =>
                          handleLessonPointerDown(event, positioned)
                        }
                        onPointerMove={handleLessonPointerMove}
                        onPointerUp={(event) =>
                          finishPointerSession(event, false)
                        }
                        onPointerCancel={(event) =>
                          finishPointerSession(event, true)
                        }
                        onClick={(event) => event.stopPropagation()}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            setActiveLessonId(positioned.lesson.id);
                          }
                        }}
                        style={{
                          top: `${topPx + 1}px`,
                          height: `${heightPx}px`,
                          left: `calc(${leftPct}% + 1px)`,
                          width: `calc(${widthPct}% - 2px)`,
                        }}
                        className={cn(
                          "absolute z-10 cursor-pointer overflow-hidden rounded-md border px-1 py-0.5 text-left shadow-xs transition-opacity",
                          canManageLessons ? "touch-pan-y" : "",
                          dragPreview?.lesson.id === positioned.lesson.id &&
                            "touch-none",
                          getEventBlockClasses(positioned.lesson.status),
                          isDraggedSource && "opacity-30",
                        )}
                      >
                        <div className="flex items-center justify-between gap-0.5">
                          <span className="truncate text-[10px] font-semibold leading-tight">
                            {getCompactParticipantLabel(
                              positioned.lesson.participantName,
                            )}
                          </span>
                          {positioned.lesson.meetUrl &&
                          positioned.lesson.status === "planned" ? (
                            <span
                              aria-hidden="true"
                              className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-300"
                            />
                          ) : null}
                        </div>
                        {heightPx >= 32 ? (
                          <p className="truncate text-[9px] leading-tight opacity-90 tabular-nums">
                            {formatMinutesToHhMm(positioned.startMin)}–
                            {formatMinutesToHhMm(positioned.endMin)}
                          </p>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              );
            })}

            {/* Live Red Current-Time Line on Today's Column */}
            {liveIndicator ? (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute z-20 flex items-center"
                style={{
                  top: `${liveIndicator.topPx}px`,
                  left: `${(liveIndicator.dayIndex / 7) * 100}%`,
                  width: `${100 / 7}%`,
                }}
              >
                <span className="-ml-1 h-2 w-2 shrink-0 rounded-full bg-rose-500 shadow-xs" />
                <span className="h-[2px] flex-1 bg-rose-500" />
              </div>
            ) : null}

            {/* Drag-and-Drop Ghost Preview */}
            {dragPreview ? (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute z-30 rounded-md border-2 border-dashed border-primary bg-primary/25 px-1 py-0.5 text-foreground shadow-lg ring-2 ring-primary/40"
                style={{
                  top: `${((dragPreview.startMin - START_HOUR * 60) / 60) * HOUR_HEIGHT}px`,
                  height: `${Math.max(
                    26,
                    ((Math.max(dragPreview.endMin - dragPreview.startMin, 30)) /
                      60) *
                      HOUR_HEIGHT,
                  )}px`,
                  left: `calc(${(dragPreview.targetDayIndex / 7) * 100}% + 1px)`,
                  width: `calc(${100 / 7}% - 2px)`,
                }}
              >
                <div className="pointer-events-none -mt-6 mb-1 inline-flex whitespace-nowrap rounded-md bg-popover px-1.5 py-0.5 text-[10px] font-semibold text-popover-foreground shadow-md ring-1 ring-border">
                  {weekDays[dragPreview.targetDayIndex]?.weekdayShort} ·{" "}
                  {formatMinutesToHhMm(dragPreview.startMin)}–
                  {formatMinutesToHhMm(dragPreview.endMin)}
                </div>
                <p className="truncate text-[10px] font-semibold leading-tight">
                  {getCompactParticipantLabel(dragPreview.lesson.participantName)}
                </p>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {/* Tap-to-Open Lesson Action Bottom Sheet */}
      <Sheet
        open={Boolean(activeLesson)}
        onOpenChange={(open) => {
          if (!open) {
            setActiveLessonId(null);
          }
        }}
      >
        <SheetContent
          side="bottom"
          className="max-h-[85dvh] gap-0 overflow-y-auto rounded-t-2xl px-4 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))]"
        >
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-muted-foreground/30" />

          {activeLesson ? (
            <div className="space-y-4">
              <SheetHeader className="p-0 text-left">
                <div className="flex flex-wrap items-center gap-2 pr-8">
                  <SheetTitle className="text-lg font-semibold">
                    {activeLesson.participantName}
                  </SheetTitle>
                  <Badge
                    variant="outline"
                    className={getLessonStatusBadgeClassName(activeLesson.status)}
                  >
                    {getLessonStatusLabel(activeLesson.status)}
                  </Badge>
                </div>
                <SheetDescription className="text-left">
                  {formatLessonDayLabel(activeLesson.lessonDate)} ·{" "}
                  {formatLessonTimeRange(
                    activeLesson.startTime,
                    activeLesson.endTime,
                  )}{" "}
                  · {formatLessonCurrency(activeLesson.priceCents)}
                  {getLessonDisplayTitle(activeLesson.title) !== "General Lesson"
                    ? ` · ${getLessonDisplayTitle(activeLesson.title)}`
                    : ""}
                </SheetDescription>
              </SheetHeader>

              {activeLesson.notes ? (
                <div className="whitespace-pre-wrap rounded-lg border border-border/60 bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
                  {activeLesson.notes}
                </div>
              ) : null}

              <div className="space-y-2.5">
                {activeLesson.meetUrl || canManageLessons ? (
                  <div
                    className={cn(
                      "grid gap-2",
                      activeLesson.meetUrl && canManageLessons
                        ? "grid-cols-2"
                        : "grid-cols-1",
                    )}
                  >
                    {activeLesson.meetUrl ? (
                      <Button
                        asChild
                        className="h-11 justify-center gap-2 bg-emerald-600 text-white hover:bg-emerald-500"
                      >
                        <a
                          href={activeLesson.meetUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Video className="h-4 w-4" />
                          <span>Join</span>
                        </a>
                      </Button>
                    ) : null}

                    {canManageLessons ? (
                      <Button
                        type="button"
                        variant="outline"
                        className="h-11 justify-center gap-2"
                        onClick={() => {
                          const targetLesson = activeLesson;
                          setActiveLessonId(null);
                          setPendingReschedule({
                            lesson: targetLesson,
                            targetDate: targetLesson.lessonDate,
                          });
                        }}
                      >
                        <CalendarClock className="h-4 w-4 text-primary" />
                        <span>Reschedule</span>
                      </Button>
                    ) : null}
                  </div>
                ) : null}

                {canManageLessons ? (
                  <>
                    <EditLessonDialog
                      lesson={{
                        id: activeLesson.id,
                        studentId: activeLesson.studentId ?? null,
                        title: activeLesson.title,
                        lessonDate: activeLesson.lessonDate,
                        startTime: activeLesson.startTime,
                        endTime: activeLesson.endTime,
                        notes: activeLesson.notes,
                        status: activeLesson.status,
                        priceCents: activeLesson.priceCents,
                      }}
                      students={studentOptions}
                      onUpdated={() => setActiveLessonId(null)}
                      trigger={
                        <Button
                          type="button"
                          variant="outline"
                          className="h-11 w-full justify-start gap-2.5"
                        >
                          <PencilLine className="h-4 w-4 text-muted-foreground" />
                          <span>Edit Details, Price &amp; Notes</span>
                        </Button>
                      }
                    />

                    <DeleteLessonButton
                      lessonId={activeLesson.id}
                      title={activeLesson.title}
                      onDeleted={() => {
                        onLessonDeleted?.(activeLesson.id);
                        setActiveLessonId(null);
                      }}
                      trigger={
                        <Button
                          type="button"
                          variant="outline"
                          className="h-11 w-full justify-start gap-2.5 border-rose-500/30 text-rose-600 hover:bg-rose-500/10 hover:text-rose-500 dark:text-rose-400"
                        >
                          <Trash2 className="h-4 w-4" />
                          <span>Delete Lesson</span>
                        </Button>
                      }
                    />
                  </>
                ) : null}
              </div>
            </div>
          ) : null}
        </SheetContent>
      </Sheet>

      {/* Google Calendar Sync Bottom Sheet */}
      {googleCalendarSync ? (
        <Sheet open={syncSheetOpen} onOpenChange={setSyncSheetOpen}>
          <SheetContent
            side="bottom"
            className="max-h-[85dvh] gap-0 overflow-y-auto rounded-t-2xl px-4 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))]"
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-muted-foreground/30" />
            <SheetHeader className="mb-3 p-0 text-left">
              <SheetTitle>Google Calendar Sync</SheetTitle>
              <SheetDescription>
                Manage your calendar connection and sync status.
              </SheetDescription>
            </SheetHeader>
            <GoogleCalendarSyncCard
              available={googleCalendarSync.available}
              connectHref={googleCalendarSync.connectHref}
              connection={googleCalendarSync.connection}
            />
          </SheetContent>
        </Sheet>
      ) : null}

      <CreateLessonDialog
        key={`mobile-create-${quickCreateSlot?.date ?? "none"}-${quickCreateSlot?.startTime ?? "none"}-${quickCreateDefaultStudentId ?? "none"}`}
        students={studentOptions}
        defaultLessonDate={quickCreateSlot?.date}
        defaultStartTime={quickCreateSlot?.startTime}
        defaultEndTime={quickCreateSlot?.endTime}
        defaultStudentId={quickCreateDefaultStudentId}
        open={Boolean(quickCreateSlot)}
        onOpenChange={(open) => {
          if (!open) {
            setQuickCreateSlot(null);
          }
        }}
        showTrigger={false}
      />

      <RescheduleLessonDialog
        key={`mobile-reschedule-${pendingReschedule?.lesson.id ?? "none"}-${pendingReschedule?.targetDate ?? "none"}-${pendingReschedule?.targetStartTime ?? "none"}`}
        lesson={pendingReschedule?.lesson ?? null}
        targetDate={pendingReschedule?.targetDate ?? null}
        targetStartTime={pendingReschedule?.targetStartTime}
        targetEndTime={pendingReschedule?.targetEndTime}
        open={Boolean(pendingReschedule)}
        onOpenChange={(open) => {
          if (!open) {
            setPendingReschedule(null);
          }
        }}
        onRescheduled={(updatedLesson) => {
          onLessonUpdated?.(updatedLesson);
        }}
      />
    </div>
  );
}
