import { TenseDetectorClient } from "@/components/tense-detector/tense-detector-client";
import { getAllowedTenseDetectorModes } from "@/lib/grammar/tense-detector-rollout";
import { requireRole } from "@/lib/rbac/require-role";
import type { Role } from "@/types/roles";

export const dynamic = "force-dynamic";

export default async function GrammarChartsPage() {
  const { profile } = await requireRole("student", "tutor", "superadmin");
  const role = profile.role as Role;
  const allowedModes = getAllowedTenseDetectorModes(role);

  return (
    <TenseDetectorClient
      allowedModes={allowedModes}
      initialMode={allowedModes[0]}
      viewerRole={role}
    />
  );
}
