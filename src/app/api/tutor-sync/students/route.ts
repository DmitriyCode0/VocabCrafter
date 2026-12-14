import { NextRequest, NextResponse } from "next/server";
import { verifyTutorSyncBearer } from "@/lib/roadmap/auth";
import { normalizeCefrLevel } from "@/lib/roadmap/types";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const authError = verifyTutorSyncBearer(request);
  if (authError) return authError;

  try {
    const supabaseAdmin = createAdminClient();
    const tutorIdFilter =
      request.nextUrl.searchParams.get("tutorId") ||
      process.env.TUTOR_SYNC_TUTOR_ID ||
      null;
    const search = request.nextUrl.searchParams.get("search")?.trim().toLowerCase();

    let connectionsQuery = supabaseAdmin
      .from("tutor_students")
      .select(
        "tutor_id, student_id, miro_board_url, archived_at, profiles!tutor_students_student_id_fkey(id, full_name, email, cefr_level)",
      )
      .eq("status", "active")
      .is("archived_at", null);

    if (tutorIdFilter) {
      connectionsQuery = connectionsQuery.eq("tutor_id", tutorIdFilter);
    }

    const { data: connections, error: connError } = await connectionsQuery;
    if (connError) {
      return NextResponse.json({ error: connError.message }, { status: 500 });
    }

    const studentMap = new Map<
      string,
      {
        student_id: string;
        tutor_id: string;
        full_name: string | null;
        email: string;
        base_cefr_level: string;
        miro_board_url: string | null;
      }
    >();

    for (const row of connections ?? []) {
      const profile = Array.isArray(row.profiles)
        ? row.profiles[0]
        : row.profiles;
      if (!profile) continue;
      if (search) {
        const nameMatch = (profile.full_name ?? "").toLowerCase().includes(search);
        const emailMatch = profile.email.toLowerCase().includes(search);
        if (!nameMatch && !emailMatch) continue;
      }
      if (!studentMap.has(row.student_id)) {
        studentMap.set(row.student_id, {
          student_id: row.student_id,
          tutor_id: row.tutor_id,
          full_name: profile.full_name,
          email: profile.email,
          base_cefr_level: profile.cefr_level,
          miro_board_url: row.miro_board_url,
        });
      }
    }

    const studentIds = [...studentMap.keys()];
    if (studentIds.length === 0) {
      return NextResponse.json({ students: [] });
    }

    const [{ data: roadmapProfiles }, { data: logRows }, { data: batchRows }] =
      await Promise.all([
        supabaseAdmin
          .from("student_roadmap_profiles")
          .select("student_id, current_cefr_level, interests, recurring_weak_spots")
          .in("student_id", studentIds),
        supabaseAdmin
          .from("student_lesson_logs")
          .select("student_id, status")
          .in("student_id", studentIds)
          .in("status", ["completed", "planned"]),
        supabaseAdmin
          .from("lesson_recommendation_batches")
          .select("student_id, status")
          .in("student_id", studentIds)
          .in("status", ["pending_vote", "student_voted"])
          .order("created_at", { ascending: false }),
      ]);

    const rpMap = new Map(
      (roadmapProfiles ?? []).map((rp) => [rp.student_id, rp]),
    );

    const countsMap = new Map<
      string,
      { completed: number; planned: number }
    >();
    for (const log of logRows ?? []) {
      const entry = countsMap.get(log.student_id) ?? {
        completed: 0,
        planned: 0,
      };
      if (log.status === "completed") entry.completed += 1;
      else if (log.status === "planned") entry.planned += 1;
      countsMap.set(log.student_id, entry);
    }

    const activeBatchStatusMap = new Map<string, string>();
    for (const batch of batchRows ?? []) {
      if (!activeBatchStatusMap.has(batch.student_id)) {
        activeBatchStatusMap.set(batch.student_id, batch.status);
      }
    }

    const students = [...studentMap.values()].map((s) => {
      const rp = rpMap.get(s.student_id);
      const counts = countsMap.get(s.student_id) ?? {
        completed: 0,
        planned: 0,
      };
      return {
        student_id: s.student_id,
        tutor_id: s.tutor_id,
        full_name: s.full_name,
        email: s.email,
        current_cefr_level: normalizeCefrLevel(
          rp?.current_cefr_level ?? s.base_cefr_level,
        ),
        interests: rp?.interests ?? [],
        recurring_weak_spots: rp?.recurring_weak_spots ?? [],
        completed_lessons_count: counts.completed,
        planned_lessons_count: counts.planned,
        active_vote_batch_status: activeBatchStatusMap.get(s.student_id) ?? null,
        miro_board_url: s.miro_board_url,
      };
    });

    return NextResponse.json({ students });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to list students",
      },
      { status: 500 },
    );
  }
}
