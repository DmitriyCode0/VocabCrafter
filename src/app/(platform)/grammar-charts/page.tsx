import { GrammarChartsCatalog } from "@/components/grammar-charts/grammar-charts-catalog";
import { getAllowedTenseDetectorModes } from "@/lib/grammar/tense-detector-rollout";
import { requireRole } from "@/lib/rbac/require-role";
import type { Role } from "@/types/roles";

export const dynamic = "force-dynamic";

export default async function GrammarChartsPage() {
  const { profile } = await requireRole("student", "tutor", "superadmin");
  const role = profile.role as Role;
  const allowedModes = getAllowedTenseDetectorModes(role);

  return (
    <GrammarChartsCatalog allowedModes={allowedModes} viewerRole={role} />
  );
}
