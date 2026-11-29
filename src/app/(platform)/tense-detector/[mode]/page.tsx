import { redirect } from "next/navigation";
import { TenseDetectorClient } from "@/components/tense-detector/tense-detector-client";
import {
  getAllowedTenseDetectorModes,
  isTenseDetectorMode,
} from "@/lib/grammar/tense-detector-rollout";
import { requireRole } from "@/lib/rbac/require-role";
import type { Role } from "@/types/roles";

export const dynamic = "force-dynamic";

export default async function TenseDetectorModePage({
  params,
}: {
  params: Promise<{ mode: string }>;
}) {
  const { mode } = await params;
  const { profile } = await requireRole("student", "tutor", "superadmin");
  const role = profile.role as Role;
  const allowedModes = getAllowedTenseDetectorModes(role);

  if (!isTenseDetectorMode(mode) || !allowedModes.includes(mode)) {
    redirect("/tense-detector");
  }

  return (
    <TenseDetectorClient
      allowedModes={allowedModes}
      initialMode={mode}
      viewerRole={role}
    />
  );
}
