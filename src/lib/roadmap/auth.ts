import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { tutorHasStudentAccess } from "@/lib/rbac/tutor-access";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export async function requireAuthenticatedRoadmapUser() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  const supabaseAdmin = createAdminClient();
  const { data: profile, error: profileError } = await supabaseAdmin
    .from("profiles")
    .select("id, role, email, full_name, cefr_level")
    .eq("id", user.id)
    .single();

  if (profileError || !profile) {
    return {
      error: NextResponse.json({ error: "Profile not found" }, { status: 403 }),
    };
  }

  return { user, profile, supabase, supabaseAdmin };
}

export async function requireTutorOrAdmin() {
  const auth = await requireAuthenticatedRoadmapUser();
  if ("error" in auth) return auth;

  if (auth.profile.role !== "tutor" && auth.profile.role !== "superadmin") {
    return {
      error: NextResponse.json(
        { error: "Only tutors or superadmins can perform this action" },
        { status: 403 },
      ),
    };
  }

  return auth;
}

export async function requireTutorOrAdminForStudent(studentId: string) {
  const auth = await requireTutorOrAdmin();
  if ("error" in auth) return auth;

  if (auth.profile.role === "superadmin") {
    return auth;
  }

  const hasAccess = await tutorHasStudentAccess(
    auth.supabaseAdmin,
    auth.user.id,
    studentId,
  );

  if (!hasAccess) {
    return {
      error: NextResponse.json(
        { error: "Student is not connected to this tutor" },
        { status: 403 },
      ),
    };
  }

  return auth;
}

export function verifyTutorSyncBearer(
  request: NextRequest,
): NextResponse | null {
  const expectedKey = process.env.TUTOR_SYNC_API_KEY;
  if (!expectedKey) {
    return NextResponse.json(
      { error: "TUTOR_SYNC_API_KEY is not configured on the server" },
      { status: 503 },
    );
  }

  const authHeader = request.headers.get("authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const token = authHeader.slice("Bearer ".length).trim();
  const tokenBuf = Buffer.from(token);
  const expectedBuf = Buffer.from(expectedKey);

  if (
    tokenBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(tokenBuf, expectedBuf)
  ) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return null;
}
