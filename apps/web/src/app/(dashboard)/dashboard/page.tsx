import { Suspense } from "react";
import { DashboardStats } from "@/components/dashboard/stats";
import { RecentLeads } from "@/components/dashboard/recent-leads";
import { ActiveProjects } from "@/components/dashboard/active-projects";
import { RevenueChart } from "@/components/dashboard/revenue-chart";
import { TeamActivity } from "@/components/dashboard/team-activity";

export default function DashboardPage() {
  return (
    <div className="space-y-6 stagger-children animate-fade-in">
      <div className="animate-fade-up">
        <h1 className="text-2xl font-bold tracking-tight text-foreground/90">Dashboard</h1>
        <p className="text-[13px] text-muted-foreground mt-0.5">Welcome back to AgencyOS</p>
      </div>

      <Suspense fallback={<div className="h-[120px] animate-pulse rounded-xl bg-muted" />}>
        <DashboardStats />
      </Suspense>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Suspense fallback={<div className="h-[340px] animate-pulse rounded-xl bg-muted" />}>
            <RevenueChart />
          </Suspense>
        </div>
        <Suspense fallback={<div className="h-[340px] animate-pulse rounded-xl bg-muted" />}>
          <TeamActivity />
        </Suspense>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Suspense fallback={<div className="h-[340px] animate-pulse rounded-xl bg-muted" />}>
          <RecentLeads />
        </Suspense>
        <Suspense fallback={<div className="h-[340px] animate-pulse rounded-xl bg-muted" />}>
          <ActiveProjects />
        </Suspense>
      </div>
    </div>
  );
}
