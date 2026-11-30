import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import {
  isValidIanaTimeZone,
  USER_TIMEZONE_COOKIE_NAME,
} from "@/lib/lesson-timezone";
import {
  fetchUnapprovedTranscriptsPage,
  TRANSCRIPTS_PAGE_SIZE,
} from "@/lib/lessons-transcripts";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const supabaseAdmin = createAdminClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: profile, error: profileError } = await supabaseAdmin
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profileError || !profile || profile.role !== "tutor") {
    return NextResponse.json(
      { error: "Only tutors can inspect lesson transcripts" },
      { status: 403 },
    );
  }

  const searchParams = request.nextUrl.searchParams;
  const rawLimit = searchParams.get("limit");
  const rawOffset = searchParams.get("offset");
  const limit = rawLimit
    ? Number.parseInt(rawLimit, 10)
    : TRANSCRIPTS_PAGE_SIZE;
  const offset = rawOffset ? Number.parseInt(rawOffset, 10) : 0;

  const rawCookieTz = request.cookies.get(USER_TIMEZONE_COOKIE_NAME)?.value;
  let decodedCookieTz: string | null = null;
  if (rawCookieTz) {
    try {
      decodedCookieTz = decodeURIComponent(rawCookieTz);
    } catch {
      decodedCookieTz = rawCookieTz;
    }
  }
  const viewerTimeZone = isValidIanaTimeZone(decodedCookieTz)
    ? (decodedCookieTz as string)
    : undefined;

  const pageData = await fetchUnapprovedTranscriptsPage({
    tutorId: user.id,
    viewerTimeZone,
    limit: Number.isNaN(limit) ? TRANSCRIPTS_PAGE_SIZE : limit,
    offset: Number.isNaN(offset) ? 0 : offset,
    supabaseAdmin,
  });

  return NextResponse.json(pageData);
}
