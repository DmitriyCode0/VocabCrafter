import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { z } from "zod";
import { randomBytes } from "crypto";

const connectSchema = z.object({
  connectCode: z.string().min(1),
});

// GET — list connections with profile info
export async function GET() {
  try {
    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (!profile) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }

    const supabaseAdmin = createAdminClient();

    if (profile.role === "tutor" || profile.role === "superadmin") {
      // Tutor: list students connected to them
      const { data: connections, error } = await supabaseAdmin
        .from("tutor_students")
        .select(
          "id, student_id, connect_code, status, miro_board_url, created_at, connected_at, profiles!tutor_students_student_id_fkey(id, full_name, email, avatar_url, cefr_level)",
        )
        .eq("tutor_id", user.id)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Fetch connections error:", error);
        return NextResponse.json(
          { error: "Failed to fetch connections" },
          { status: 500 },
        );
      }

      return NextResponse.json({ connections });
    }

    // Student: list tutors connected to them
    const { data: connections, error } = await supabaseAdmin
      .from("tutor_students")
      .select(
        "id, tutor_id, status, miro_board_url, created_at, connected_at, profiles!tutor_students_tutor_id_fkey(id, full_name, email, avatar_url)",
      )
      .eq("student_id", user.id)
      .eq("status", "active")
      .order("connected_at", { ascending: false });

    if (error) {
      console.error("Fetch connections error:", error);
      return NextResponse.json(
        { error: "Failed to fetch connections" },
        { status: 500 },
      );
    }

    return NextResponse.json({ connections });
  } catch (error) {
    console.error("Connections GET error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

// POST — tutor generates code OR student connects with code
export async function POST(request: Request) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (!profile) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }

    const body = await request.json();

    // Student connecting with a code
    if (body.connectCode !== undefined) {
      const parsed = connectSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: "Invalid connect code" },
          { status: 400 },
        );
      }

      const code = parsed.data.connectCode.trim().toUpperCase();

      const supabaseAdmin = createAdminClient();

      // Find the pending connection with this code
      const { data: connection, error: findError } = await supabaseAdmin
        .from("tutor_students")
        .select("*")
        .eq("connect_code", code)
        .eq("status", "pending")
        .single();

      if (findError || !connection) {
        return NextResponse.json(
          { error: "Invalid or expired connect code" },
          { status: 404 },
        );
      }

      // Can't connect to yourself
      if (connection.tutor_id === user.id) {
        return NextResponse.json(
          { error: "You cannot connect to yourself" },
          { status: 400 },
        );
      }

      // Check if already connected to this tutor
      const { data: existing } = await supabaseAdmin
        .from("tutor_students")
        .select("id")
        .eq("tutor_id", connection.tutor_id)
        .eq("student_id", user.id)
        .eq("status", "active")
        .single();

      if (existing) {
        return NextResponse.json(
          { error: "You are already connected to this tutor" },
          { status: 409 },
        );
      }

      // Activate the connection
      const { data: updated, error: updateError } = await supabaseAdmin
        .from("tutor_students")
        .update({
          student_id: user.id,
          status: "active",
          connected_at: new Date().toISOString(),
          connect_code: null, // Clear the code after use
        })
        .eq("id", connection.id)
        .select(
          "*, profiles!tutor_students_tutor_id_fkey(full_name, email)",
        )
        .single();

      if (updateError) {
        console.error("Activate connection error:", updateError);
        return NextResponse.json(
          { error: "Failed to activate connection" },
          { status: 500 },
        );
      }

      return NextResponse.json({ connection: updated });
    }

    // Tutor generating a connect code
    if (profile.role !== "tutor" && profile.role !== "superadmin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const connectCode = randomBytes(4).toString("hex").toUpperCase();

    // Create a pending connection row (student_id is the tutor themselves temporarily)
    // We'll update student_id when a student activates
    const { data: newConnection, error: insertError } = await supabase
      .from("tutor_students")
      .insert({
        tutor_id: user.id,
        student_id: user.id, // placeholder until student connects
        connect_code: connectCode,
        status: "pending",
      })
      .select()
      .single();

    if (insertError) {
      console.error("Create connection error:", insertError);
      return NextResponse.json(
        { error: "Failed to generate connect code" },
        { status: 500 },
      );
    }

    return NextResponse.json({ connection: newConnection, connectCode });
  } catch (error) {
    console.error("Connections POST error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

function normalizeMiroBoardUrl(
  raw: string | null | undefined,
): { ok: true; value: string | null } | { ok: false; error: string } {
  const trimmed = raw?.trim() ?? "";
  if (!trimmed) {
    return { ok: true, value: null };
  }

  const candidate = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  if (candidate.length > 500) {
    return {
      ok: false,
      error: "Miro board link must be 500 characters or fewer.",
    };
  }

  try {
    const parsed = new URL(candidate);
    if (
      (parsed.protocol !== "https:" && parsed.protocol !== "http:") ||
      !parsed.hostname.includes(".")
    ) {
      return {
        ok: false,
        error: "Please enter a valid URL (e.g. https://miro.com/app/board/...)",
      };
    }

    return { ok: true, value: parsed.toString() };
  } catch {
    return {
      ok: false,
      error: "Please enter a valid URL (e.g. https://miro.com/app/board/...)",
    };
  }
}

const updateConnectionSchema = z
  .object({
    connectionId: z.string().optional(),
    studentId: z.string().optional(),
    action: z.enum(["archive", "restore", "set_miro_url"]),
    miroBoardUrl: z.string().nullable().optional(),
  })
  .refine((data) => data.connectionId || data.studentId, {
    message: "Either connectionId or studentId is required",
  });

// PATCH — update connection status or Miro board URL
export async function PATCH(request: Request) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (!profile || (profile.role !== "tutor" && profile.role !== "superadmin")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json().catch(() => null);
    const parsed = updateConnectionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const { connectionId, studentId, action, miroBoardUrl } = parsed.data;
    const nowIso = new Date().toISOString();
    const updatePayload: {
      archived_at?: string | null;
      miro_board_url?: string | null;
      updated_at: string;
    } = {
      updated_at: nowIso,
    };

    if (action === "set_miro_url") {
      const normalized = normalizeMiroBoardUrl(miroBoardUrl);
      if (!normalized.ok) {
        return NextResponse.json(
          { error: normalized.error },
          { status: 400 },
        );
      }
      updatePayload.miro_board_url = normalized.value;
    } else {
      updatePayload.archived_at = action === "archive" ? nowIso : null;
    }

    const supabaseAdmin = createAdminClient();

    let query = supabaseAdmin
      .from("tutor_students")
      .update(updatePayload);

    if (connectionId) {
      query = query.eq("id", connectionId);
    } else if (studentId) {
      query = query.eq("student_id", studentId);
    }

    if (profile.role !== "superadmin") {
      query = query.eq("tutor_id", user.id);
    }

    const { data: updated, error } = await query
      .select("id, student_id, tutor_id, status, archived_at, miro_board_url")
      .maybeSingle();

    if (error) {
      console.error("Update connection error:", error);
      return NextResponse.json(
        { error: "Failed to update student connection" },
        { status: 500 },
      );
    }

    if (!updated) {
      return NextResponse.json(
        { error: "Student connection not found" },
        { status: 404 },
      );
    }

    return NextResponse.json({ success: true, connection: updated });
  } catch (error) {
    console.error("Connections PATCH error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

// DELETE — remove a connection
export async function DELETE(request: Request) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const connectionId = searchParams.get("id");

    if (!connectionId) {
      return NextResponse.json(
        { error: "Connection ID required" },
        { status: 400 },
      );
    }

    const { error } = await supabase
      .from("tutor_students")
      .delete()
      .eq("id", connectionId);

    if (error) {
      console.error("Delete connection error:", error);
      return NextResponse.json(
        { error: "Failed to delete connection" },
        { status: 500 },
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Connections DELETE error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
