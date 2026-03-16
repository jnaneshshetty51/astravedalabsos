"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { leadsApi } from "@/lib/api";
import { formatDistanceToNow } from "date-fns";

const STATUS_MAP: Record<string, { label: string; cls: string }> = {
  NEW:           { label: "New",           cls: "badge badge-blue" },
  CONTACTED:     { label: "Contacted",     cls: "badge badge-yellow" },
  QUALIFIED:     { label: "Qualified",     cls: "badge badge-purple" },
  PROPOSAL_SENT: { label: "Proposal",      cls: "badge badge-orange" },
  NEGOTIATION:   { label: "Negotiating",   cls: "badge badge-orange" },
  WON:           { label: "Won",           cls: "badge badge-green" },
  LOST:          { label: "Lost",          cls: "badge badge-red" },
};

function LeadAvatar({ name }: { name: string }) {
  const initials = name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const colors = [
    "bg-blue-100 text-blue-600",
    "bg-purple-100 text-purple-600",
    "bg-green-100 text-green-600",
    "bg-orange-100 text-orange-600",
    "bg-pink-100 text-pink-600",
  ];
  const color = colors[name.charCodeAt(0) % colors.length];
  return (
    <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${color}`}>
      {initials}
    </div>
  );
}

export function RecentLeads() {
  const { data, isLoading } = useQuery({
    queryKey: ["leads", { limit: 6 }],
    queryFn: () => leadsApi.list({ limit: 6 }).then((r) => r.data),
  });

  const leads: any[] = data?.data ?? data ?? [];

  return (
    <div className="card-hover flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-5 pt-5 pb-4 border-b border-border/50">
        <div>
          <h3 className="text-[14px] font-semibold text-foreground">Recent Leads</h3>
          <p className="text-[11px] text-muted-foreground mt-0.5">Latest inbound enquiries</p>
        </div>
        <Link
          href="/leads"
          className="flex items-center gap-1 text-[12px] font-medium text-primary hover:text-primary/80 transition-colors"
        >
          View all <ArrowRight className="h-3 w-3" />
        </Link>
      </div>

      {/* List */}
      <div className="flex-1 divide-y divide-border/40">
        {isLoading &&
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 px-5 py-3">
              <div className="h-8 w-8 rounded-full shimmer" />
              <div className="flex-1 space-y-1.5">
                <div className="h-3 w-28 shimmer rounded" />
                <div className="h-2.5 w-20 shimmer rounded" />
              </div>
            </div>
          ))}

        {!isLoading && leads.length === 0 && (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <p className="text-[13px] text-muted-foreground">No leads yet</p>
            <Link href="/leads" className="mt-2 text-[12px] text-primary hover:underline">
              Add your first lead →
            </Link>
          </div>
        )}

        {!isLoading &&
          leads.map((lead: any) => {
            const st = STATUS_MAP[lead.status] ?? { label: lead.status, cls: "badge badge-gray" };
            return (
              <div
                key={lead.id}
                className="flex items-center gap-3 px-5 py-3 hover:bg-muted/30 transition-colors"
              >
                <LeadAvatar name={lead.name ?? "?"} />
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-medium text-foreground truncate">{lead.name}</p>
                  <p className="text-[11px] text-muted-foreground truncate">
                    {[lead.company, lead.source?.replace(/_/g, " ")].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span className={st.cls}>{st.label}</span>
                  <span className="text-[10px] text-muted-foreground/60">
                    {lead.createdAt
                      ? formatDistanceToNow(new Date(lead.createdAt), { addSuffix: true })
                      : ""}
                  </span>
                </div>
              </div>
            );
          })}
      </div>
    </div>
  );
}
