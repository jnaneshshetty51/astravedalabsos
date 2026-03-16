"use client";

import { useState } from "react";
import { ArrowLeft, FileText, Phone, Calendar, CheckCircle, Circle, ArrowRight, Plus } from "lucide-react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { dealsApi } from "@/lib/api";
import { format } from "date-fns";
import { useParams } from "next/navigation";

const STAGES = ["PROSPECT", "QUALIFIED", "PROPOSAL", "NEGOTIATION", "CLOSED_WON", "CLOSED_LOST"];
const STAGE_LABELS: Record<string, string> = {
  PROSPECT: "Prospect", 
  QUALIFIED: "Qualified", 
  PROPOSAL: "Proposal",
  NEGOTIATION: "Negotiation", 
  CLOSED_WON: "Won",
  CLOSED_LOST: "Lost",
};

export default function DealDetailPage() {
  const { id } = useParams() as { id: string };
  const queryClient = useQueryClient();

  const { data: deal, isLoading } = useQuery({
    queryKey: ["deals", id],
    queryFn: () => dealsApi.get(id).then((r) => r.data),
  });

  const updateStageMutation = useMutation({
    mutationFn: (stage: string) => dealsApi.updateStage(id, stage),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["deals", id] });
      queryClient.invalidateQueries({ queryKey: ["deals", "kanban"] });
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!deal) {
    return (
      <div className="text-center py-12">
        <h2 className="text-xl font-semibold">Deal not found</h2>
        <Link href="/deals" className="text-primary hover:underline mt-2 inline-block">Back to deals</Link>
      </div>
    );
  }

  const stageIndex = STAGES.indexOf(deal.stage);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/deals" className="rounded-lg p-1.5 hover:bg-muted">
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">{deal.title}</h1>
          <p className="text-muted-foreground">{deal.client?.name || "No Client"}</p>
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold text-primary">
            {deal.currency === "INR" ? "₹" : "$"}
            {deal.value >= 100000 ? (deal.value / 100000).toFixed(1) + "L" : deal.value.toLocaleString()}
          </p>
          <p className="text-xs text-muted-foreground">{deal.probability || 0}% probability</p>
        </div>
      </div>

      {/* Stage pipeline */}
      <div className="rounded-xl border bg-card p-5">
        <h3 className="mb-4 font-semibold text-sm text-muted-foreground uppercase tracking-wide">Pipeline Stage</h3>
        <div className="flex items-center gap-0 overflow-x-auto">
          {STAGES.filter(s => s !== "CLOSED_LOST" || deal.stage === "CLOSED_LOST").map((stage, i) => (
            <button 
              key={stage} 
              onClick={() => updateStageMutation.mutate(stage)} 
              disabled={updateStageMutation.isPending}
              className={`relative flex flex-1 min-w-[100px] flex-col items-center gap-1 py-2 px-1 text-center ${i <= STAGES.indexOf(deal.stage) ? "text-primary" : "text-muted-foreground"}`}
            >
              <div className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold z-10 ${i < STAGES.indexOf(deal.stage) ? "bg-primary text-white" : stage === deal.stage ? "bg-primary text-white ring-4 ring-primary/20" : "bg-muted text-muted-foreground"}`}>
                {i < STAGES.indexOf(deal.stage) ? "✓" : i + 1}
              </div>
              <span className="text-xs font-medium leading-tight">{STAGE_LABELS[stage]}</span>
              {i < STAGES.filter(s => s !== "CLOSED_LOST" || deal.stage === "CLOSED_LOST").length - 1 && (
                <div className={`absolute top-5 left-1/2 h-0.5 w-full ${i < STAGES.indexOf(deal.stage) ? "bg-primary" : "bg-muted"}`} style={{ zIndex: 0 }} />
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          {/* Details */}
          <div className="rounded-xl border bg-card p-5">
            <h3 className="mb-3 font-semibold">Deal Details</h3>
            <div className="grid gap-2 sm:grid-cols-2">
              {[
                { label: "Assigned To", value: deal.assignedTo ? `${deal.assignedTo.firstName} ${deal.assignedTo.lastName}` : "Unassigned", icon: User },
                { label: "Expected Close", value: deal.expectedCloseDate ? format(new Date(deal.expectedCloseDate), "PP") : "Not Set", icon: Calendar },
                { label: "Probability", value: `${deal.probability || 0}%`, icon: FileText },
                { label: "Currency", value: deal.currency || "USD", icon: DollarSign },
              ].map((item) => (
                <div key={item.label} className="rounded-lg bg-muted/50 p-3 flex items-center gap-3">
                   <item.icon className="h-4 w-4 text-muted-foreground" />
                   <div>
                    <p className="text-xs text-muted-foreground">{item.label}</p>
                    <p className="text-sm font-medium">{item.value}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-3">
              <p className="text-xs text-muted-foreground mb-1">Description</p>
              <p className="text-sm">{deal.description || "No description provided."}</p>
            </div>
          </div>

          {/* Quotations */}
          <div className="rounded-xl border bg-card p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="rounded-lg bg-primary/10 p-2 text-primary">
                  <FileText className="h-4 w-4" />
                </div>
                <h3 className="font-semibold text-base">Quotations</h3>
              </div>
              <Link 
                href={`/quotations?dealId=${deal.id}&clientId=${deal.client?.id || ""}`}
                className="flex items-center gap-1.5 text-xs font-semibold text-primary hover:text-primary/80 transition-colors"
              >
                <Plus className="h-3.5 w-3.5" />
                New Quote
              </Link>
            </div>
            
            {deal.quotations?.length > 0 ? (
              <div className="space-y-3">
                {deal.quotations.map((q: any) => (
                  <div key={q.id} className="group flex items-center justify-between rounded-xl border bg-muted/30 p-4 transition-all hover:bg-muted/50 hover:border-primary/20">
                    <div className="flex items-center gap-3">
                      <div className={`h-2 w-2 rounded-full ${
                        q.status === 'APPROVED' ? 'bg-green-500' : 
                        q.status === 'SENT' ? 'bg-blue-500' : 
                        q.status === 'REJECTED' ? 'bg-red-500' : 'bg-slate-400'
                      }`} />
                      <div>
                        <p className="text-sm font-semibold text-foreground">{q.quotationNumber}</p>
                        <p className="text-xs text-muted-foreground">{q.title}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right hidden sm:block">
                        <p className="text-sm font-bold text-foreground">
                          {q.currency === 'INR' ? '₹' : '$'}{Number(q.total).toLocaleString()}
                        </p>
                        <p className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">
                          {q.status}
                        </p>
                      </div>
                      <Link 
                        href={`/quotations/${q.id}`}
                        className="rounded-lg bg-background border px-3 py-1.5 text-xs font-medium shadow-sm hover:bg-muted transition-colors"
                      >
                        View
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
                <div className="text-center py-8 rounded-xl border border-dashed bg-muted/20">
                  <p className="text-sm text-muted-foreground">No quotations created yet.</p>
                  <p className="text-xs text-muted-foreground/60 mt-1">Generate a professional quote to share with your client.</p>
                </div>
            )}
          </div>
        </div>

        {/* Activity log */}
        <div className="rounded-xl border bg-card p-5">
          <h3 className="mb-3 font-semibold">Recent Activity</h3>
          <div className="space-y-3">
            {/* Note: This would typically come from a separate activity endpoint or included in deal */}
            <p className="text-xs text-muted-foreground text-center py-4">Activity log coming soon...</p>
          </div>
          <div className="mt-4 pt-4 border-t">
            <textarea placeholder="Add a call note or comment..." rows={3} className="w-full rounded-lg border bg-background p-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary resize-none" />
            <button className="mt-2 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-white hover:bg-primary/90">Add Note</button>
          </div>
        </div>
      </div>
    </div>
  );
}

import { User, DollarSign } from "lucide-react";
