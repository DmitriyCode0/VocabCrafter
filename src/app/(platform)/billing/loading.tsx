import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { Card, CardHeader } from "@/components/ui/card";

export default function BillingLoading() {
  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 border-b border-border/50 pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-2">
          <div className="h-8 w-44 animate-pulse rounded bg-muted" />
          <div className="h-4 w-72 animate-pulse rounded bg-muted" />
        </div>
        <div className="h-11 w-56 animate-pulse rounded-xl bg-muted" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Card key={i} className="border-border/70 bg-card/70 shadow-xs">
            <CardHeader>
              <LoadingSkeleton lines={3} />
            </CardHeader>
          </Card>
        ))}
      </div>
    </div>
  );
}
