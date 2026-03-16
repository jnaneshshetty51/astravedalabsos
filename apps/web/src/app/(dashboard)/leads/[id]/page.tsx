"use client";

import { useState } from "react";
import { ArrowLeft, Phone, Mail, Building2, DollarSign, Calendar, User, CheckCircle, Circle, ArrowRight, Edit, UserCheck, TrendingUp } from "lucide-react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { leadsApi } from "@/lib/api";
import { format } from "date-fns";
import { useParams } from "next/navigation";

const pipeline = ["NEW", "CONTACTED", "QUALIFIED", "PROPOSAL_SENT", "NEGOTIATION", "WON"];

const activityColors: Record<string, string> = {
  call: "bg-blue-100 text-blue-600",
  email: "bg-purple-100 text-purple-600",
  note: "bg-yellow-100 text-yellow-600",
  status_changed: "bg-green-100 text-green-600",
  created: "bg-gray-100 text-gray-600",
  assigned: "bg-indigo-100 text-indigo-600",
};

export default function LeadDetailPage() {
  const { id } = useParams() as { id: string };
  const queryClient = useQueryClient();

  const { data: lead, isLoading } = useQuery({
    queryKey: ["leads", id],
    queryFn: () => leadsApi.get(id).then((r) => r.data),
  });

  const updateStatusMutation = useMutation({
    mutationFn: (status: string) => leadsApi.updateStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["leads", id] });
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!lead) {
    return (
      <div className="text-center py-12">
        <h2 className="text-xl font-semibold">Lead not found</h2>
        <Link href="/leads" className="text-primary hover:underline mt-2 inline-block">Back to leads</Link>
      </div>
    );
  }

  const currentIdx = pipeline.indexOf(lead.status);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/leads" className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Leads
        </Link>
        <span className="text-muted-foreground">/</span>
        <span className="text-sm font-medium">{lead.name}</span>
      </div>

      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{lead.name}</h1>
          <p className="text-sm text-muted-foreground">{lead.company || "No Company"} &middot; {lead.country || "No Country"}</p>
        </div>
        <div className="flex gap-2">
          <button className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium hover:bg-muted">
            <Edit className="h-4 w-4" /> Edit
          </button>
          <button className="flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700">
            <TrendingUp className="h-4 w-4" /> Convert to Deal
          </button>
        </div>
      </div>

      <div className="rounded-xl border bg-card p-6">
        <h2 className="text-sm font-semibold text-muted-foreground mb-4 uppercase tracking-wide">Status Pipeline</h2>
        <div className="flex items-center overflow-x-auto gap-0">
          {pipeline.map((stage, idx) => (
            <div key={stage} className="flex items-center">
              <button
                onClick={() => updateStatusMutation.mutate(stage)}
                disabled={updateStatusMutation.isPending}
                className={"flex flex-col items-center gap-1 px-3 py-2 rounded-lg transition-colors " + (idx <= currentIdx ? "text-primary" : "text-muted-foreground")}
              >
                {idx < currentIdx ? (
                  <CheckCircle className="h-5 w-5 text-green-500" />
                ) : idx === currentIdx ? (
                  <div className="h-5 w-5 rounded-full bg-primary flex items-center justify-center">
                    {updateStatusMutation.isPending ? (
                      <div className="h-2 w-2 animate-pulse bg-white rounded-full" />
                    ) : (
                      <div className="h-2 w-2 rounded-full bg-white" />
                    )}
                  </div>
                ) : (
                  <Circle className="h-5 w-5" />
                )}
                <span className="text-xs font-medium whitespace-nowrap">{stage.replace(/_/g, " ")}</span>
              </button>
              {idx < pipeline.length - 1 && (
                <ArrowRight className={"h-4 w-4 flex-shrink-0 " + (idx < currentIdx ? "text-green-400" : "text-muted-foreground/30")} />
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-1 space-y-4">
          <div className="rounded-xl border bg-card p-5 space-y-4">
            <h2 className="font-semibold">Lead Information</h2>
            <div className="space-y-3">
              {[
                { icon: Phone, label: "Phone", value: lead.phone || "—" },
                { icon: Mail, label: "Email", value: lead.email || "—" },
                { icon: Building2, label: "Company", value: lead.company || "—" },
                { icon: DollarSign, label: "Budget", value: lead.budget ? `₹${Number(lead.budget).toLocaleString()}` : "—" },
                { icon: User, label: "Assigned To", value: lead.assignedTo?.name || "Unassigned" },
                { icon: Calendar, label: "Created", value: lead.createdAt ? format(new Date(lead.createdAt), "PPP") : "—" },
              ].map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex items-start gap-3">
                  <Icon className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-xs text-muted-foreground">{label}</p>
                    <p className="text-sm font-medium">{value}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-xl border bg-card p-5 space-y-2">
            <h2 className="font-semibold mb-3">Quick Actions</h2>
            {[
              { icon: UserCheck, label: "Assign Lead", color: "hover:bg-blue-50 text-blue-700" },
              { icon: Phone, label: "Log a Call", color: "hover:bg-purple-50 text-purple-700" },
              { icon: Mail, label: "Send Email", color: "hover:bg-orange-50 text-orange-700" },
              { icon: TrendingUp, label: "Convert to Deal", color: "hover:bg-green-50 text-green-700" },
            ].map(({ icon: Icon, label, color }) => (
              <button key={label} className={"flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors " + color}>
                <Icon className="h-4 w-4" /> {label}
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-2">
          <div className="rounded-xl border bg-card p-5">
            <h2 className="font-semibold mb-4">Activity Timeline</h2>
            <div className="space-y-4">
              {lead.activities?.map((item: any) => (
                <div key={item.id} className="flex gap-3 pb-4 border-b last:border-0">
                  <div className={"mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold " + (activityColors[item.action] ?? "bg-gray-100")}>
                    {(item.action || "a")[0].toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm">
                      {item.action === "status_changed" 
                        ? `Status changed: ${item.metadata?.from} to ${item.metadata?.to}` 
                        : item.action === "created" 
                        ? "Lead created" 
                        : item.action === "assigned"
                        ? `Assigned to user ID: ${item.metadata?.assignedToId}`
                        : item.action.replace(/_/g, " ")}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">{item.user?.name || "System"} &middot; {format(new Date(item.createdAt), "PPp")}</p>
                  </div>
                </div>
              ))}
              {(!lead.activities || lead.activities.length === 0) && (
                <p className="text-sm text-muted-foreground py-4 text-center">No activities recorded yet.</p>
              )}
            </div>
            <div className="mt-4 pt-4 border-t">
              <textarea placeholder="Add a note or activity..." rows={3} className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-none" />
              <button className="mt-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">Add Note</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
