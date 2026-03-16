"use client";

import { FolderKanban, CheckSquare, Receipt, FileText, MessageSquare } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { portalApi } from "@/lib/api";

const statusColor: Record<string, string> = {
  PLANNING: "bg-slate-100 text-slate-700",
  IN_PROGRESS: "bg-blue-100 text-blue-700",
  DEVELOPMENT: "bg-blue-100 text-blue-700",
  DESIGN: "bg-purple-100 text-purple-700",
  TESTING: "bg-yellow-100 text-yellow-700",
  COMPLETED: "bg-green-100 text-green-700",
  ON_HOLD: "bg-orange-100 text-orange-700",
};

const invoiceColor: Record<string, string> = {
  PAID: "bg-green-100 text-green-700",
  PENDING: "bg-yellow-100 text-yellow-700",
  SENT: "bg-blue-100 text-blue-700",
  OVERDUE: "bg-red-100 text-red-700",
  DRAFT: "bg-slate-100 text-slate-700",
};

export default function PortalPage() {
  const { data: projectsData, isLoading: projectsLoading } = useQuery({
    queryKey: ["portal", "projects"],
    queryFn: () => portalApi.projects().then((r) => r.data),
  });

  const { data: invoicesData, isLoading: invoicesLoading } = useQuery({
    queryKey: ["portal", "invoices"],
    queryFn: () => portalApi.invoices().then((r) => r.data),
  });

  const projects: any[] = Array.isArray(projectsData) ? projectsData : projectsData?.data ?? [];
  const invoices: any[] = Array.isArray(invoicesData) ? invoicesData : invoicesData?.data ?? [];
  const pendingInvoices = invoices.filter((inv: any) => inv.status === "PENDING" || inv.status === "SENT");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Welcome back</h1>
        <p className="text-muted-foreground">Here&apos;s what&apos;s happening with your projects and account.</p>
      </div>

      {/* Quick stats */}
      <div className="grid gap-4 sm:grid-cols-4">
        {[
          { label: "Active Projects", value: projects.length.toString(), icon: FolderKanban, color: "text-blue-500 bg-blue-50" },
          { label: "Open Tasks", value: projects.reduce((sum: number, p: any) => sum + (p._count?.tasks ?? 0), 0).toString(), icon: CheckSquare, color: "text-purple-500 bg-purple-50" },
          { label: "Pending Invoices", value: pendingInvoices.length.toString(), icon: Receipt, color: "text-orange-500 bg-orange-50" },
          { label: "Total Invoices", value: invoices.length.toString(), icon: FileText, color: "text-green-500 bg-green-50" },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border bg-white p-4">
            <div className={`mb-2 inline-flex rounded-lg p-2 ${s.color.split(" ")[1]}`}>
              <s.icon className={`h-4 w-4 ${s.color.split(" ")[0]}`} />
            </div>
            <p className="text-2xl font-bold">{projectsLoading || invoicesLoading ? "…" : s.value}</p>
            <p className="text-sm text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Projects */}
        <div className="rounded-xl border bg-white p-5">
          <h3 className="mb-4 font-semibold">Your Projects</h3>
          <div className="space-y-4">
            {projectsLoading ? (
              <p className="text-sm text-muted-foreground animate-pulse">Loading projects...</p>
            ) : projects.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No projects yet.</p>
            ) : (
              projects.map((p: any) => (
                <div key={p.id}>
                  <div className="mb-2 flex items-center justify-between">
                    <div>
                      <p className="font-medium">{p.name}</p>
                      <p className="text-xs text-muted-foreground">{p.type?.replace(/_/g, " ")}</p>
                    </div>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusColor[p.status] ?? "bg-muted"}`}>
                      {p.status?.replace(/_/g, " ")}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 rounded-full bg-slate-100 h-2">
                      <div className="h-full rounded-full bg-primary" style={{ width: `${p.completionPercentage ?? 0}%` }} />
                    </div>
                    <span className="text-xs font-medium text-muted-foreground">{p.completionPercentage ?? 0}%</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Invoices */}
        <div className="rounded-xl border bg-white p-5">
          <h3 className="mb-4 font-semibold">Recent Invoices</h3>
          <div className="space-y-3">
            {invoicesLoading ? (
              <p className="text-sm text-muted-foreground animate-pulse">Loading invoices...</p>
            ) : invoices.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No invoices yet.</p>
            ) : (
              invoices.slice(0, 5).map((inv: any) => (
                <div key={inv.id} className="flex items-center justify-between rounded-lg border p-3">
                  <div>
                    <p className="text-sm font-medium">{inv.invoiceNumber ?? inv.id}</p>
                    <p className="text-xs text-muted-foreground">
                      {inv.issueDate ? new Date(inv.issueDate).toLocaleDateString() : "—"}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <p className="font-semibold">₹{(inv.total ?? 0).toLocaleString()}</p>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${invoiceColor[inv.status] ?? "bg-muted"}`}>
                      {inv.status}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Message team */}
      <div className="rounded-xl border bg-white p-5">
        <div className="flex items-center gap-2 mb-3">
          <MessageSquare className="h-4 w-4 text-primary" />
          <h3 className="font-semibold">Message Your Team</h3>
        </div>
        <div className="flex gap-3">
          <input
            placeholder="Type a message to your project team..."
            className="flex-1 rounded-lg border bg-slate-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />
          <button className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90">
            Send
          </button>
        </div>
      </div>
    </div>
  );
}
