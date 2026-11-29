import { redirect } from "next/navigation";
import { isTenseDetectorMode } from "@/lib/grammar/tense-detector-rollout";

export default async function TenseDetectorModeRedirectPage({
  params,
}: {
  params: Promise<{ mode: string }>;
}) {
  const { mode } = await params;

  redirect(isTenseDetectorMode(mode) ? `/grammar-charts/${mode}` : "/grammar-charts");
}
