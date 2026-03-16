"use client";

import { useQuery } from "@tanstack/react-query";
import {
  Users,
  Handshake,
  FolderKanban,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
} from "lucide-react";
import { leadsApi, projectsApi, reportsApi } from "@/lib/api";

function formatINR(val: number) {
  if (val >= 10_000_000) return "₹" + (val / 10_000_000).toFixed(1) + "Cr";
  if (val >= 100_000)   return "₹" + (val / 100_000).toFixed(1) + "L";
  if (val >= 1_000)     return "₹" + (val / 1_000).toFixed(1) + "K";
  return "₹" + val;
}

const STATS_CONFIG = [
  {
    key: "leads",
    label: "Total Leads",
    sub: "this week",
    icon: Users,
    accent: "#6366f1",
    accentBg: "rgba(99,102,241,0.08)",
  },
  {
    key: "pipeline",
    label: "Pipeline Value",
    sub: "conversion rate",
    icon: Handshake,
    accent: "#8b5cf6",
    accentBg: "rgba(139,92,246,0.08)",
  },
  {
    key: "projects",
    label: "Active Projects",
    sub: "total",
    icon: FolderKanban,
    accent: "#f59e0b",
    accentBg: "rgba(245,158,11,0.08)",
  },
  {
    key: "revenue",
    label: "Revenue MTD",
    sub: "win rate",
    icon: TrendingUp,
    accent: "#10b981",
    accentBg: "rgba(16,185,129,0.08)",
  },
];

interface StatCardProps {
  label: string;
  value: string;
  change: string;
  changeLabel: string;
  positive: boolean | null;
  icon: React.ElementType;
  accent: string;
  accentBg: string;
  loading?: boolean;
}

function StatCard({
  label, value, change, changeLabel, positive, icon: Icon,
  accent, accentBg, loading,
}: StatCardProps) {
  return (
    <div className="card-stat group">
      <div className="flex items-start justify-between">
        <p className="text-[12px] font-medium text-muted-foreground">{label}</p>
        <div
          className="flex h-8 w-8 items-center justify-center rounded-lg transition-transform duration-200 group-hover:scale-110"
          style={{ background: accentBg }}
        >
          <Icon className="h-4 w-4" style={{ color: accent }} />
        </div>
      </div>

      {loading ? (
        <div className="mt-1 h-8 w-24 shimmer rounded" />
      ) : (
        <p className="text-[28px] font-bold tracking-tight text-foreground leading-none">
          {value}
        </p>
      )}

      <div className="flex items-center gap-1 mt-0.5">
        {positive === null ? (
          <Minus className="h-3 w-3 text-muted-foreground/50" />
        ) : positive ? (
          <ArrowUpRight className="h-3.5 w-3.5 text-emerald-500" />
        ) : (
          <ArrowDownRight className="h-3.5 w-3.5 text-red-500" />
        )}
        <span
          className={`text-[12px] font-semibold ${
            positive === null
              ? "text-muted-foreground/60"
              : positive
              ? "text-emerald-600"
              : "text-red-500"
          }`}
        >
          {change}
        </span>
        <span className="text-[11px] text-muted-foreground/50">{changeLabel}</span>
      </div>
    </div>
  );
}

export function DashboardStats() {
  const { data: leadsStats, isLoading: l1 } = useQuery({
    queryKey: ["leads", "stats"],
    queryFn: () => leadsApi.stats().then((r) => r.data),
  });

  const { data: projectsList, isLoading: l2 } = useQuery({
    queryKey: ["projects", { limit: 1 }],
    queryFn: () => projectsApi.list({ limit: 1 }).then((r) => r.data),
  });

  const { data: salesReport, isLoading: l3 } = useQuery({
    queryKey: ["reports", "sales"],
    queryFn: () => reportsApi.sales().then((r) => r.data),
  });

  const totalLeads   = leadsStats?.total ?? 0;
  const recentWeek   = leadsStats?.recentWeek ?? 0;
  const activeProjects = projectsList?.meta?.total ?? 0;
  const dealsPipeline  = (salesReport?.dealsByStage ?? []).reduce(
    (sum: number, s: { _sum?: { value?: number } }) => sum + (s._sum?.value ?? 0), 0,
  );
  const convRate   = salesReport?.conversionRate ?? 0;
  const revenueMTD = salesReport?.totalRevenue ?? 0;

  const cards = [
    {
      ...STATS_CONFIG[0],
      value: totalLeads.toString(),
      change: `+${recentWeek}`,
      changeLabel: "this week",
      positive: recentWeek > 0,
      loading: l1,
    },
    {
      ...STATS_CONFIG[1],
      value: formatINR(dealsPipeline),
      change: `${convRate}%`,
      changeLabel: "conversion",
      positive: convRate > 0,
      loading: l3,
    },
    {
      ...STATS_CONFIG[2],
      value: activeProjects.toString(),
      change: `${activeProjects}`,
      changeLabel: "total",
      positive: null as boolean | null,
      loading: l2,
    },
    {
      ...STATS_CONFIG[3],
      value: formatINR(revenueMTD),
      change: `${convRate}%`,
      changeLabel: "win rate",
      positive: revenueMTD > 0,
      loading: l3,
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 stagger-children">
      {cards.map(({ key: cardKey, ...rest }) => (
        <StatCard key={cardKey} {...rest} />
      ))}
    </div>
  );
}
