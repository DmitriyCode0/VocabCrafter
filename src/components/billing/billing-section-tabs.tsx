"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CreditCard, Crown, Loader2 } from "lucide-react";
import { useAppI18n } from "@/components/providers/app-language-provider";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

export type BillingSection = "usage" | "plans";

interface BillingSectionTabsProps {
  currentSection: BillingSection;
  basePath?: string;
}

export function BillingSectionTabs({
  currentSection,
  basePath = "/billing",
}: BillingSectionTabsProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { messages } = useAppI18n();
  const [loadingTab, setLoadingTab] = useState<BillingSection | null>(null);
  const sections = [
    {
      value: "usage",
      href: basePath,
      label: messages.billing.usageTab,
      icon: CreditCard,
    },
    {
      value: "plans",
      href: `${basePath}/plans`,
      label: messages.billing.plansTab,
      icon: Crown,
    },
  ] as const;

  return (
    <Tabs
      value={currentSection}
      onValueChange={(value) => {
        const nextSection = sections.find((section) => section.value === value);

        if (!nextSection || value === currentSection) {
          return;
        }

        setLoadingTab(nextSection.value);
        const queryString = searchParams.toString();
        router.push(
          queryString ? `${nextSection.href}?${queryString}` : nextSection.href,
        );
      }}
      className="w-auto"
    >
      <TabsList className="inline-flex h-auto items-center gap-1 rounded-xl border border-border/70 bg-card/70 p-1 shadow-xs">
        {sections.map((section) => {
          const Icon = section.icon;

          return (
            <TabsTrigger
              key={section.value}
              value={section.value}
              className={cn(
                "h-9 gap-2 rounded-lg border border-transparent px-3.5 py-1.5 text-sm font-medium text-muted-foreground transition-all after:hidden",
                "hover:bg-accent/30 hover:text-foreground",
                "data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-xs",
                "dark:data-[state=active]:border-transparent dark:data-[state=active]:bg-primary dark:data-[state=active]:text-primary-foreground",
              )}
            >
              {loadingTab === section.value ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Icon className="h-4 w-4" />
              )}
              <span>{section.label}</span>
            </TabsTrigger>
          );
        })}
      </TabsList>
    </Tabs>
  );
}
