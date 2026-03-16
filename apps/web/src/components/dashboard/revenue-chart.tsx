"use client";

import { useQuery } from "@tanstack/react-query";
import { reportsApi } from "@/lib/api";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function RevenueChart() {
  const { data: salesData } = useQuery({
    queryKey: ["reports", "sales"],
    queryFn: () => reportsApi.sales().then((r) => r.data),
  });

  // Build chart data from real invoices/deals grouped by month
  const chartData = (() => {
    const monthlyRevenue = salesData?.monthlyRevenue;
    if (Array.isArray(monthlyRevenue) && monthlyRevenue.length > 0) {
      return monthlyRevenue.map((m: any) => ({
        month: typeof m.month === "number" ? MONTH_NAMES[m.month - 1] : m.month,
        revenue: m.revenue ?? m.total ?? 0,
        target: m.target ?? 0,
      }));
    }

    // Fallback: build from totalRevenue if monthly breakdown isn't available
    const totalRevenue = salesData?.totalRevenue ?? 0;
    const now = new Date();
    return Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
      const isCurrentMonth = d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      return {
        month: MONTH_NAMES[d.getMonth()],
        revenue: isCurrentMonth ? totalRevenue : 0,
        target: 0,
      };
    });
  })();

  return (
    <div className="rounded-xl border bg-card p-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="font-semibold">Revenue Overview</h3>
          <p className="text-sm text-muted-foreground">Last 6 months</p>
        </div>
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2 w-4 rounded-sm bg-primary opacity-80" />
            Actual
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2 w-4 rounded-sm bg-muted-foreground opacity-50" />
            Target
          </span>
        </div>
      </div>
      <ResponsiveContainer width="100%" height={220}>
        <AreaChart data={chartData} margin={{ top: 5, right: 5, left: 5, bottom: 0 }}>
          <defs>
            <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="hsl(262.1 83.3% 57.8%)" stopOpacity={0.3} />
              <stop offset="95%" stopColor="hsl(262.1 83.3% 57.8%)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
          <XAxis dataKey="month" tick={{ fontSize: 12 }} className="text-muted-foreground" />
          <YAxis
            tick={{ fontSize: 12 }}
            tickFormatter={(v) => `₹${(v / 100000).toFixed(0)}L`}
            className="text-muted-foreground"
          />
          <Tooltip
            formatter={(v: number) => [`₹${(v / 100000).toFixed(1)}L`, ""]}
            contentStyle={{ borderRadius: "8px", border: "1px solid hsl(var(--border))" }}
          />
          <Area
            type="monotone"
            dataKey="target"
            stroke="hsl(var(--muted-foreground))"
            strokeWidth={1.5}
            strokeDasharray="4 4"
            fill="none"
          />
          <Area
            type="monotone"
            dataKey="revenue"
            stroke="hsl(262.1 83.3% 57.8%)"
            strokeWidth={2}
            fill="url(#revenueGrad)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
