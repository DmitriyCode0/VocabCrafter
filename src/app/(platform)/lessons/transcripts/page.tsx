import { cookies } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";
import { LessonsPageHeader } from "@/components/lessons/lessons-page-header";
import { UnapprovedTranscriptsList } from "@/components/lessons/unapproved-transcripts-list";
import { Badge } from "@/components/ui/badge";
import { getGoogleCalendarConnectionSummary } from "@/lib/google-calendar";
import { getAppMessages } from "@/lib/i18n/messages";
import {
  isValidIanaTimeZone,
  USER_TIMEZONE_COOKIE_NAME,
} from "@/lib/lesson-timezone";
import { formatLessonMonthParam } from "@/lib/lessons";
import { getLessonsViewerAccess } from "@/lib/lessons-access";
import { autoCompleteOverduePlannedLessons } from "@/lib/lessons-server";
import {
  fetchUnapprovedTranscriptsPage,
  TRANSCRIPTS_PAGE_SIZE,
} from "@/lib/lessons-transcripts";

export const dynamic = "force-dynamic";

export default async function LessonsTranscriptsPage() {
  const { userId, role, appLanguage } = await getLessonsViewerAccess({
    requireTutor: true,
  });
  const messages = getAppMessages(appLanguage);
  const supabaseAdmin = createAdminClient();
  const cookieStore = await cookies();
  const rawCookieTz = cookieStore.get(USER_TIMEZONE_COOKIE_NAME)?.value;
  const decodedCookieTz = rawCookieTz ? decodeURIComponent(rawCookieTz) : null;
  const viewerTimeZone = isValidIanaTimeZone(decodedCookieTz)
    ? (decodedCookieTz as string)
    : undefined;

  await autoCompleteOverduePlannedLessons({
    tutorId: userId,
    timeZone: viewerTimeZone,
    supabaseAdmin,
  });

  const [pageData, googleCalendarConnection] = await Promise.all([
    fetchUnapprovedTranscriptsPage({
      tutorId: userId,
      viewerTimeZone,
      limit: TRANSCRIPTS_PAGE_SIZE,
      offset: 0,
      supabaseAdmin,
    }),
    getGoogleCalendarConnectionSummary(userId, supabaseAdmin),
  ]);

  const currentMonth = new Date();

  return (
    <div className="space-y-6">
      <LessonsPageHeader
        role={role}
        currentSection="transcripts"
        title={messages.lessons.title}
        description={messages.lessons.transcriptsDescription}
        scheduleHref={`/lessons?month=${formatLessonMonthParam(currentMonth)}`}
        actions={
          <Badge variant="secondary">{messages.lessons.tutorOnlyBadge}</Badge>
        }
      />

      <UnapprovedTranscriptsList
        initialItems={pageData.items}
        initialHasMore={pageData.hasMore}
        totalCount={pageData.totalCount}
        hasTranscriptScope={Boolean(
          googleCalendarConnection?.hasTranscriptScope,
        )}
        connectHref="/api/google-calendar/connect?next=%2Flessons%2Ftranscripts"
      />
    </div>
  );
}
