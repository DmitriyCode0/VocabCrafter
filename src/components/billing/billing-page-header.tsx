import type { ReactNode } from "react";
import {
  BillingSectionTabs,
  type BillingSection,
} from "@/components/billing/billing-section-tabs";

interface BillingPageHeaderProps {
  currentSection: BillingSection;
  title?: string;
  description: string;
  actions?: ReactNode;
  basePath?: string;
}

export function BillingPageHeader({
  currentSection,
  title = "Billing & Usage",
  description,
  actions,
  basePath,
}: BillingPageHeaderProps) {
  return (
    <div className="flex flex-col gap-4 border-b border-border/50 pb-4 lg:flex-row lg:items-center lg:justify-between">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">{description}</p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <BillingSectionTabs currentSection={currentSection} basePath={basePath} />
        {actions}
      </div>
    </div>
  );
}
