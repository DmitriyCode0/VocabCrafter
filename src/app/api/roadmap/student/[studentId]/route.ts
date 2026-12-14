import { NextRequest, NextResponse } from "next/server";
import { tutorHasStudentAccess } from "@/lib/rbac/tutor-access";
import { requireAuthenticatedRoadmapUser } from "@/lib/roadmap/auth";
import { getStudentRoadmapSummary } from "@/lib/roadmap/service";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ studentId: string }> },
) {
  try {
    const { studentId } = await context.params;
    const auth = await requireAuthenticatedRoadmapUser();
    if ("error" in auth) return auth.error;

    const isSelf = auth.user.id === studentId;
    const isSuperadmin = auth.profile.role === "superadmin";
    const isTutor = auth.profile.role === "tutor";

    if (!isSelf && !isSuperadmin) {
      if (!isTutor) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      const hasAccess = await tutorHasStudentAccess(
        auth.supabaseAdmin,
        auth.user.id,
        studentId,
      );
      if (!hasAccess) {
        return NextResponse.json(
          { error: "Student is not connected to this tutor" },
          { status: 403 },
        );
      }
    }

    const includeTutorPrivate = !isSelf && (isTutor || isSuperadmin);
    const summary = await getStudentRoadmapSummary(
      auth.supabaseAdmin,
      studentId,
      { includeTutorPrivate },
    );

    return NextResponse.json(summary);
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to load student roadmap",
      },
      { status: 500 },
    );
  }
}
