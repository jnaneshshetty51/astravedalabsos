"use client";

import { useState } from "react";
import { Plus, TrendingUp, TrendingDown, Search, X, BarChart3, Target, MousePointerClick, Wallet } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { campaignsApi } from "@/lib/api";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { format } from "date-fns";

const PLATFORM_COLORS: Record<string, string> = {
  META: "bg-blue-100 text-blue-700",
  GOOGLE: "bg-green-100 text-green-700",
  LINKEDIN: "bg-cyan-100 text-cyan-700",
  OTHER: "bg-slate-100 text-slate-700",
};

const campaignSchema = z.object({
  name: z.string().min(1, "Campaign name is required"),
  platform: z.enum(["META", "GOOGLE", "LINKEDIN", "OTHER"]),
  budget: z.number().min(0).optional(),
  externalId: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

type CampaignFormValues = z.infer<typeof campaignSchema>;

export default function CampaignsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<CampaignFormValues>({
    resolver: zodResolver(campaignSchema),
    defaultValues: {
      platform: "META",
      startDate: new Date().toISOString().split("T")[0],
    },
  });

  const { data: metricsData } = useQuery({
    queryKey: ["campaigns", "metrics"],
    queryFn: () => campaignsApi.metrics().then((r) => r.data),
  });

  const { data, isLoading } = useQuery({
    queryKey: ["campaigns"],
    queryFn: () => campaignsApi.list().then((r) => r.data),
  });

  const createMutation = useMutation({
    mutationFn: (data: CampaignFormValues) => campaignsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["campaigns"] });
      setIsAddModalOpen(false);
      reset();
    },
  });

  const campaigns: any[] = data?.data ?? data ?? [];

  const filteredCampaigns = search
    ? campaigns.filter((c: any) => c.name.toLowerCase().includes(search.toLowerCase()))
    : campaigns;

  const totalSpend = Number(metricsData?.spend?._sum ?? 0);
  const totalLeads = metricsData?.leads?._sum ?? 0;
  const avgCpl = Number(metricsData?.cpl?._avg ?? 0);
  const activeCount = metricsData?.activeCampaigns ?? 0;

  const kpis = [
    { label: "Total Spend", value: `₹${(totalSpend / 1000).toFixed(1)}K`, icon: Wallet, color: "text-blue-600", bg: "bg-blue-50" },
    { label: "Total Leads", value: String(totalLeads), icon: Target, color: "text-green-600", bg: "bg-green-50" },
    { label: "Avg CPL", value: `₹${Math.round(avgCpl)}`, icon: MousePointerClick, color: "text-orange-600", bg: "bg-orange-50" },
    { label: "Active", value: String(activeCount), icon: BarChart3, color: "text-purple-600", bg: "bg-purple-50" },
  ];

  const onSubmit = (data: CampaignFormValues) => {
    createMutation.mutate(data);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Campaigns</h1>
          <p className="text-muted-foreground">Paid advertising performance across platforms</p>
        </div>
        <button 
          onClick={() => setIsAddModalOpen(true)}
          className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 shadow-lg shadow-primary/20"
        >
          <Plus className="h-4 w-4" /> Add Campaign
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        {kpis.map((kpi) => (
          <div key={kpi.label} className={`rounded-xl border p-4 ${kpi.bg}`}>
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">{kpi.label}</p>
              <kpi.icon className={cn("h-4 w-4", kpi.color)} />
            </div>
            <p className={`mt-1 text-2xl font-bold ${kpi.color}`}>{kpi.value}</p>
          </div>
        ))}
      </div>

      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search campaigns..."
            className="w-full rounded-lg border bg-background pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
      </div>

      <div className="rounded-xl border bg-card overflow-hidden shadow-sm">
        <table className="w-full">
          <thead>
            <tr className="border-b text-left text-xs text-muted-foreground font-bold uppercase tracking-wider bg-muted/30">
              <th className="px-4 py-3">Campaign</th>
              <th className="px-4 py-3">Platform</th>
              <th className="px-4 py-3 text-right">Budget</th>
              <th className="px-4 py-3 text-right">Spend</th>
              <th className="px-4 py-3 text-right">Leads</th>
              <th className="px-4 py-3 text-right">CPL</th>
              <th className="px-4 py-3 text-right">ROAS</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {isLoading &&
              Array.from({ length: 4 }).map((_, i) => (
                <tr key={i}>
                  {Array.from({ length: 8 }).map((_, j) => (
                    <td key={j} className="px-4 py-4">
                      <div className="h-4 bg-muted animate-pulse rounded" />
                    </td>
                  ))}
                </tr>
              ))}
            {!isLoading &&
              filteredCampaigns.map((c: any) => {
                const budget = Number(c.budget ?? 0);
                const spend = Number(c.spend ?? 0);
                const pct = budget > 0 ? Math.round((spend / budget) * 100) : 0;
                const cpl = c.leads > 0 ? Math.round(spend / c.leads) : 0;
                const isActive = c.status === "ACTIVE" || c.isActive;
                return (
                  <tr key={c.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-4">
                      <p className="text-sm font-bold">{c.name}</p>
                      <div className="mt-1.5 h-1 w-24 rounded-full bg-muted overflow-hidden">
                        <div className="h-full bg-primary transition-all" style={{ width: `${Math.min(pct, 100)}%` }} />
                      </div>
                      <p className="text-[10px] text-muted-foreground font-medium mt-1 uppercase">{pct}% of budget spent</p>
                    </td>
                    <td className="px-4 py-4">
                      <span className={`rounded-md px-2 py-0.5 text-[10px] font-black uppercase tracking-wider ${PLATFORM_COLORS[c.platform] ?? "bg-muted text-muted-foreground"}`}>
                        {c.platform}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-right text-sm font-medium">
                      {budget >= 1000 ? `₹${(budget / 1000).toFixed(0)}K` : `₹${budget}`}
                    </td>
                    <td className="px-4 py-4 text-right text-sm font-bold text-primary">
                      {spend >= 1000 ? `₹${(spend / 1000).toFixed(1)}K` : `₹${spend}`}
                    </td>
                    <td className="px-4 py-4 text-right text-sm font-medium">{c.leads ?? 0}</td>
                    <td className="px-4 py-4 text-right text-sm font-medium">
                      {cpl > 0 ? `₹${cpl.toLocaleString()}` : "—"}
                    </td>
                    <td className="px-4 py-4 text-right text-sm font-black text-green-600">
                      {c.roas ? `${Number(c.roas).toFixed(1)}x` : "—"}
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-1.5">
                        <div className={cn("h-1.5 w-1.5 rounded-full", isActive ? "bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]" : "bg-slate-300")} />
                        <span className={cn("text-[10px] font-bold uppercase tracking-widest", isActive ? "text-green-700" : "text-slate-500")}>
                          {isActive ? "Active" : "Paused"}
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            {!isLoading && filteredCampaigns.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-20 text-center text-muted-foreground bg-muted/5">
                   <div className="flex flex-col items-center">
                     <BarChart3 className="h-10 w-10 text-muted-foreground/20 mb-3" />
                     <p className="font-bold uppercase tracking-widest text-[10px]">No active campaigns</p>
                     <p className="text-xs mt-1">Scale your business with paid advertising.</p>
                   </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Add Campaign Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="bg-card w-full max-w-lg rounded-2xl border shadow-2xl animate-in zoom-in-95 duration-200 overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b">
              <h2 className="text-lg font-black uppercase tracking-tighter">Add New Campaign</h2>
              <button onClick={() => setIsAddModalOpen(false)} className="rounded-full p-2 hover:bg-muted transition-colors">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit(onSubmit)} className="p-8 space-y-6">
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Campaign Name *</label>
                  <input {...register("name")} placeholder="e.g. Q4 Website Traffic" className="w-full rounded-xl border bg-background px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-primary" />
                  {errors.name && <p className="text-xs text-destructive font-bold">{errors.name.message}</p>}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Platform *</label>
                    <select {...register("platform")} className="w-full rounded-xl border bg-background px-3 py-3 text-sm font-bold focus:ring-2 focus:ring-primary">
                      <option value="META">Meta (FB/Insta)</option>
                      <option value="GOOGLE">Google Ads</option>
                      <option value="LINKEDIN">LinkedIn</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Budget (INR)</label>
                    <input type="number" {...register("budget", { valueAsNumber: true })} placeholder="Total budget" className="w-full rounded-xl border bg-background px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-primary" />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">External ID (Optional)</label>
                  <input {...register("externalId")} placeholder="Campaign ID from platform" className="w-full rounded-xl border bg-background px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-primary" />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Start Date</label>
                    <input type="date" {...register("startDate")} className="w-full rounded-xl border bg-background px-3 py-2.5 text-xs font-bold focus:ring-2 focus:ring-primary" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">End Date</label>
                    <input type="date" {...register("endDate")} className="w-full rounded-xl border bg-background px-3 py-2.5 text-xs font-bold focus:ring-2 focus:ring-primary" />
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-4 border-t">
                <button type="button" onClick={() => setIsAddModalOpen(false)} className="flex-1 rounded-xl border py-3 text-xs font-black uppercase tracking-widest hover:bg-muted transition-colors">Cancel</button>
                <button 
                  type="submit" 
                  disabled={createMutation.isPending}
                  className="flex-1 rounded-xl bg-primary py-3 text-xs font-black uppercase tracking-widest text-white hover:bg-primary/90 disabled:opacity-50 transition-all shadow-lg shadow-primary/20"
                >
                  {createMutation.isPending ? "Creating..." : "Create Campaign"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

const cn = (...classes: any[]) => classes.filter(Boolean).join(" ");
