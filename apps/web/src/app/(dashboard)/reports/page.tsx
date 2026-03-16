"use client";

import { useState, useMemo } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from "recharts";
import { useQuery } from "@tanstack/react-query";
import { reportsApi } from "@/lib/api";
import { 
  TrendingUp, 
  TrendingDown, 
  Calendar, 
  Target, 
  Briefcase, 
  Users, 
  Megaphone,
  BarChart3,
  Loader2,
  Download
} from "lucide-react";
import { format, subMonths, startOfMonth, endOfMonth } from "date-fns";

const COLORS = ["hsl(262.1 83.3% 57.8%)", "#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"];

const TABS = [
  { id: "Sales", icon: Target },
  { id: "Projects", icon: Briefcase },
  { id: "Marketing", icon: Megaphone },
  { id: "Team", icon: Users },
];

export default function ReportsPage() {
  const [activeTab, setActiveTab] = useState("Sales");
  const [dateRange, setDateRange] = useState({
    from: format(startOfMonth(subMonths(new Date(), 1)), "yyyy-MM-dd"),
    to: format(endOfMonth(new Date()), "yyyy-MM-dd"),
  });

  const params = { from: dateRange.from, to: dateRange.to };

  // Sales Data
  const { data: salesData, isLoading: isSalesLoading } = useQuery({
    queryKey: ["reports", "sales", params],
    queryFn: () => reportsApi.sales(params).then((r) => r.data),
    enabled: activeTab === "Sales",
  });

  // Projects Data
  const { data: projectsData, isLoading: isProjectsLoading } = useQuery({
    queryKey: ["reports", "projects", params],
    queryFn: () => reportsApi.projects(params).then((r) => r.data),
    enabled: activeTab === "Projects",
  });

  // Marketing Data
  const { data: marketingData, isLoading: isMarketingLoading } = useQuery({
    queryKey: ["reports", "marketing"],
    queryFn: () => reportsApi.marketing().then((r) => r.data),
    enabled: activeTab === "Marketing",
  });

  // Team Data
  const { data: teamData, isLoading: isTeamLoading } = useQuery({
    queryKey: ["reports", "team"],
    queryFn: () => reportsApi.team().then((r) => r.data),
    enabled: activeTab === "Team",
  });

  const isTabLoading = 
    (activeTab === "Sales" && isSalesLoading) ||
    (activeTab === "Projects" && isProjectsLoading) ||
    (activeTab === "Marketing" && isMarketingLoading) ||
    (activeTab === "Team" && isTeamLoading);

  const salesKpis = useMemo(() => {
    if (!salesData) return [];
    return [
      { label: "Total Leads", value: String(salesData.totalLeads), icon: Target, color: "text-blue-600", bg: "bg-blue-50" },
      { label: "Conversion Rate", value: `${salesData.conversionRate}%`, icon: TrendingUp, color: "text-green-600", bg: "bg-green-50" },
      { label: "Revenue Won", value: `₹${(salesData.totalRevenue / 100000).toFixed(1)}L`, icon: BarChart3, color: "text-purple-600", bg: "bg-purple-50" },
      { label: "Top Stage", value: salesData.dealsByStage?.[0]?.stage || "N/A", icon: TrendingUp, color: "text-orange-600", bg: "bg-orange-50" },
    ];
  }, [salesData]);

  const leadSourceData = useMemo(() => {
    if (!salesData?.leadsBySource) return [];
    return salesData.leadsBySource.map((l: any) => ({
      name: l.source.replace("_", " "),
      value: l._count,
    }));
  }, [salesData]);

  const projectStatusData = useMemo(() => {
    if (!projectsData?.projectsByStatus) return [];
    return projectsData.projectsByStatus.map((p: any) => ({
      status: p.status.replace("_", " "),
      count: p._count,
    }));
  }, [projectsData]);

  const handleExport = () => {
    let csvContent = "";
    let fileName = `report-${activeTab.toLowerCase()}-${format(new Date(), "yyyy-MM-dd")}.csv`;

    if (activeTab === "Sales" && salesData) {
      csvContent = "Source,Count\n";
      leadSourceData.forEach((l: any) => {
        csvContent += `${l.name},${l.value}\n`;
      });
      csvContent += "\nStage,Count,Total Value\n";
      salesData.dealsByStage.forEach((d: any) => {
        csvContent += `${d.stage},${d._count},${d._sum.value}\n`;
      });
    } else if (activeTab === "Projects" && projectsData) {
      csvContent = "Status,Count\n";
      projectStatusData.forEach((p: any) => {
        csvContent += `${p.status},${p.count}\n`;
      });
      csvContent += "\nProject Name,Client,Tasks,Status\n";
      projectsData.recentProjects.forEach((p: any) => {
        csvContent += `${p.name},${p.client?.companyName},${p._count.tasks},${p.status}\n`;
      });
    } else if (activeTab === "Marketing" && marketingData) {
      csvContent = "Campaign Name,Spend,Leads,CPL,ROAS\n";
      marketingData.campaigns.forEach((c: any) => {
        csvContent += `${c.name},${c.spend},${c.leads},${c.leads > 0 ? (c.spend / c.leads).toFixed(2) : 0},${c.roas}\n`;
      });
    } else if (activeTab === "Team" && teamData) {
      csvContent = "Name,Role,Assigned Tasks,Managed Projects\n";
      teamData.users.forEach((u: any) => {
        csvContent += `${u.name},${u.role},${u.assignedTasks},${u.managedProjects}\n`;
      });
    }

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", fileName);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Reports & Analytics</h1>
          <p className="text-muted-foreground">Real-time performance metrics</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 rounded-xl border bg-card p-1 shadow-sm">
            <Calendar className="ml-2 h-4 w-4 text-muted-foreground" />
            <input 
              type="date" 
              value={dateRange.from} 
              onChange={(e) => setDateRange(prev => ({ ...prev, from: e.target.value }))}
              className="bg-transparent px-1 py-1 text-xs font-bold focus:outline-none"
            />
            <span className="text-muted-foreground">→</span>
            <input 
              type="date" 
              value={dateRange.to} 
              onChange={(e) => setDateRange(prev => ({ ...prev, to: e.target.value }))}
              className="bg-transparent px-1 py-1 text-xs font-bold focus:outline-none"
            />
          </div>
          <button 
            onClick={handleExport}
            disabled={isTabLoading}
            className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-black uppercase tracking-widest text-white hover:bg-primary/90 shadow-lg shadow-primary/20 disabled:opacity-50"
          >
            <Download className="h-4 w-4" /> Export CSV
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 rounded-xl border bg-muted/30 p-1">
        {TABS.map((tab) => (
          <button 
            key={tab.id} 
            onClick={() => setActiveTab(tab.id)} 
            className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-bold transition-all ${activeTab === tab.id ? "bg-card text-primary shadow-sm ring-1 ring-primary/10" : "text-muted-foreground hover:bg-card/50 hover:text-foreground"}`}
          >
            <tab.icon className="h-4 w-4" />
            {tab.id}
          </button>
        ))}
      </div>

      {isTabLoading ? (
        <div className="flex h-96 flex-col items-center justify-center space-y-4 rounded-2xl border bg-card/50 backdrop-blur-sm">
          <Loader2 className="h-10 w-10 animate-spin text-primary/30" />
          <p className="text-sm font-bold uppercase tracking-widest text-muted-foreground">Aggregating real-time data...</p>
        </div>
      ) : (
        <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
          {activeTab === "Sales" && salesData && (
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="grid grid-cols-2 gap-4 col-span-full">
                {salesKpis.map((kpi) => (
                  <div key={kpi.label} className={`rounded-2xl border p-5 ${kpi.bg} shadow-sm border-t-4 border-t-primary/10`}>
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">{kpi.label}</p>
                      <kpi.icon className={`h-4 w-4 ${kpi.color}`} />
                    </div>
                    <p className={`text-2xl font-black tracking-tighter ${kpi.color}`}>{kpi.value}</p>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border bg-card p-6 shadow-sm">
                <h3 className="mb-6 text-sm font-black uppercase tracking-widest flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-primary" /> Lead Sources
                </h3>
                <ResponsiveContainer width="100%" height={280}>
                  <PieChart>
                    <Pie 
                      data={leadSourceData} 
                      cx="50%" 
                      cy="50%" 
                      innerRadius={70} 
                      outerRadius={100} 
                      dataKey="value" 
                      label={({ name }) => name}
                      paddingAngle={5}
                    >
                      {leadSourceData.map((_: any, i: number) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                    <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{ fontSize: '10px', fontWeight: 'bold', textTransform: 'uppercase' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="rounded-2xl border bg-card p-6 shadow-sm">
                <h3 className="mb-6 text-sm font-black uppercase tracking-widest flex items-center gap-2">
                   <Target className="h-4 w-4 text-primary" /> Deal Stages
                </h3>
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={salesData.dealsByStage}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                    <XAxis dataKey="stage" tick={{ fontSize: 10, fontWeight: 'bold' }} />
                    <YAxis tick={{ fontSize: 10, fontWeight: 'bold' }} />
                    <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                    <Bar dataKey="_count" name="Deals" fill="hsl(262.1 83.3% 57.8%)" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {activeTab === "Projects" && projectsData && (
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border bg-card p-6 shadow-sm">
                <h3 className="mb-6 text-sm font-black uppercase tracking-widest">Projects by Status</h3>
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={projectStatusData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E2E8F0" />
                    <XAxis type="number" tick={{ fontSize: 10, fontWeight: 'bold' }} />
                    <YAxis dataKey="status" type="category" tick={{ fontSize: 10, fontWeight: 'bold' }} width={80} />
                    <Tooltip contentStyle={{ borderRadius: '12px', border: 'none' }} />
                    <Bar dataKey="count" name="Projects" fill="#3b82f6" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="rounded-2xl border bg-card p-6 shadow-sm">
                <h3 className="mb-6 text-sm font-black uppercase tracking-widest">Health Metrics</h3>
                <div className="space-y-6">
                  {[
                    { label: "Overall Task Completion", value: projectsData.completionRate, color: "bg-green-500" },
                    { label: "On-time Probability", value: 82, color: "bg-blue-500" },
                    { label: "Avg Milestone Gap", value: 65, color: "bg-purple-500" },
                  ].map((m) => (
                    <div key={m.label}>
                      <div className="mb-2 flex justify-between text-xs font-bold uppercase tracking-wider">
                        <span>{m.label}</span>
                        <span className="text-primary">{m.value}%</span>
                      </div>
                      <div className="h-3 w-full rounded-full bg-muted overflow-hidden">
                        <div className={`h-full rounded-full ${m.color} transition-all duration-1000`} style={{ width: `${m.value}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border bg-card p-6 shadow-sm col-span-full overflow-hidden">
                <h3 className="mb-6 text-sm font-black uppercase tracking-widest">Recent Projects Performance</h3>
                <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                        <thead className="border-b bg-muted/30 uppercase tracking-widest text-[10px] font-black text-muted-foreground">
                            <tr>
                                <th className="px-4 py-3 text-left">Project</th>
                                <th className="px-4 py-3 text-left">Client</th>
                                <th className="px-4 py-3 text-center">Tasks</th>
                                <th className="px-4 py-3 text-left">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {projectsData.recentProjects?.map((p: any) => (
                                <tr key={p.id} className="hover:bg-muted/30">
                                    <td className="px-4 py-4 font-bold">{p.name}</td>
                                    <td className="px-4 py-4 text-muted-foreground font-medium">{p.client?.companyName}</td>
                                    <td className="px-4 py-4 text-center font-black text-primary">{p._count.tasks}</td>
                                    <td className="px-4 py-4">
                                        <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-black text-blue-700 uppercase">{p.status}</span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === "Marketing" && marketingData && (
            <div className="grid gap-6">
               <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                  <div className="rounded-2xl border bg-blue-50 p-6 shadow-sm">
                    <p className="text-[10px] font-black uppercase tracking-widest text-blue-600 mb-1">Total Ad Spend</p>
                    <p className="text-3xl font-black text-blue-800 tracking-tighter">₹{Number(marketingData.totalSpend || 0).toLocaleString()}</p>
                  </div>
                  <div className="rounded-2xl border bg-green-50 p-6 shadow-sm">
                    <p className="text-[10px] font-black uppercase tracking-widest text-green-600 mb-1">Avg Cost Per Lead</p>
                    <p className="text-3xl font-black text-green-800 tracking-tighter">₹{Math.round(marketingData.avgCpl)}</p>
                  </div>
                  <div className="rounded-2xl border bg-purple-50 p-6 shadow-sm">
                    <p className="text-[10px] font-black uppercase tracking-widest text-purple-600 mb-1">Lead Attribution</p>
                    <p className="text-3xl font-black text-purple-800 tracking-tighter">{marketingData.leadsBySource?.length || 0} Sources</p>
                  </div>
               </div>

              <div className="rounded-2xl border bg-card p-6 shadow-sm">
                <h3 className="mb-6 text-sm font-black uppercase tracking-widest">Active Campaigns ROI</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="border-b bg-muted/30 uppercase tracking-widest text-[10px] font-black text-muted-foreground">
                        <tr>
                            <th className="px-4 py-3 text-left">Campaign</th>
                            <th className="px-4 py-3 text-right">Spend</th>
                            <th className="px-4 py-3 text-right">Leads</th>
                            <th className="px-4 py-3 text-right">CPL</th>
                            <th className="px-4 py-3 text-right">ROAS</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y">
                      {marketingData.campaigns.map((c: any) => (
                        <tr key={c.id} className="hover:bg-muted/30 transition-colors">
                          <td className="px-4 py-4 font-bold">{c.name}</td>
                          <td className="px-4 py-4 text-right font-medium">₹{Number(c.spend || 0).toLocaleString()}</td>
                          <td className="px-4 py-4 text-right font-bold text-primary">{c.leads || 0}</td>
                          <td className="px-4 py-4 text-right font-medium">₹{c.leads > 0 ? Math.round(c.spend/c.leads) : 0}</td>
                          <td className="px-4 py-4 text-right font-black text-green-600 uppercase">{Number(c.roas||0).toFixed(1)}x</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === "Team" && teamData && (
            <div className="space-y-6">
              <div className="rounded-2xl border bg-card p-8 shadow-sm">
                <h3 className="mb-8 text-sm font-black uppercase tracking-widest text-center flex items-center justify-center gap-2">
                   <Users className="h-4 w-4 text-primary" /> Team Resource Allocation
                </h3>
                <ResponsiveContainer width="100%" height={320}>
                  <BarChart data={teamData.users}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fontWeight: 'bold' }} />
                    <YAxis tick={{ fontSize: 10, fontWeight: 'bold' }} />
                    <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                    <Legend iconType="circle" wrapperStyle={{ fontSize: '10px', fontWeight: 'bold', textTransform: 'uppercase', paddingTop: '20px' }} />
                    <Bar dataKey="assignedTasks" name="Ongoing Tasks" fill="#E2E8F0" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="managedProjects" name="Projects" fill="hsl(262.1 83.3% 57.8%)" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                 {teamData.users.filter((u: any) => u.assignedTasks > 0 || u.managedProjects > 0).map((u: any) => (
                     <div key={u.id} className="rounded-2xl border bg-card p-6 shadow-sm hover:shadow-md transition-shadow">
                        <div className="flex items-center gap-4 mb-4">
                            <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-black">
                                {u.name.charAt(0)}
                            </div>
                            <div>
                                <p className="font-bold text-sm">{u.name}</p>
                                <p className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">{u.role}</p>
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4 border-t pt-4 mt-auto">
                            <div className="text-center">
                                <p className="text-[9px] font-black uppercase tracking-widest text-muted-foreground">Tasks</p>
                                <p className="text-xl font-black text-primary">{u.assignedTasks}</p>
                            </div>
                            <div className="text-center">
                                <p className="text-[9px] font-black uppercase tracking-widest text-muted-foreground">Projects</p>
                                <p className="text-xl font-black text-primary">{u.managedProjects}</p>
                            </div>
                        </div>
                     </div>
                 ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const cn = (...classes: any[]) => classes.filter(Boolean).join(" ");
