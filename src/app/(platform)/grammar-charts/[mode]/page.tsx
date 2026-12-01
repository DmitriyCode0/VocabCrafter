import { redirect } from "next/navigation";
import { GrammarChartsShell } from "@/components/grammar-charts/grammar-charts-shell";
import {
  getAllowedTenseDetectorModes,
  isTenseDetectorMode,
} from "@/lib/grammar/tense-detector-rollout";
import { requireRole } from "@/lib/rbac/require-role";
import type { Role } from "@/types/roles";

export const dynamic = "force-dynamic";

export default async function GrammarChartsModePage({
  params,
}: {
  params: Promise<{ mode: string }>;
}) {
  const { mode } = await params;
  const { profile } = await requireRole("student", "tutor", "superadmin");
  const role = profile.role as Role;
  const allowedModes = getAllowedTenseDetectorModes(role);

  if (!isTenseDetectorMode(mode) || !allowedModes.includes(mode)) {
    redirect("/grammar-charts");
  }

  return (
    <GrammarChartsShell
      mode={mode}
      allowedModes={allowedModes}
      viewerRole={role}
    />
  );
}
