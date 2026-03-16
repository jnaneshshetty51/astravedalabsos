"use client";

import { useState, useEffect } from "react";
import { Plus, Search, Download, UserPlus, X, Target, TrendingUp, Sparkles, Clock } from "lucide-react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { leadsApi } from "@/lib/api";
import { formatDistanceToNow } from "date-fns";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

/* ── Status + Source metadata ──────────────────────────────────────────── */
const STATUS_META: Record<string, { label: string; cls: string }> = {
  NEW:           { label: "New",         cls: "badge badge-blue" },
  CONTACTED:     { label: "Contacted",   cls: "badge badge-yellow" },
  QUALIFIED:     { label: "Qualified",   cls: "badge badge-purple" },
  PROPOSAL_SENT: { label: "Proposal",    cls: "badge badge-orange" },
  NEGOTIATION:   { label: "Negotiating", cls: "badge badge-orange" },
  WON:           { label: "Won",         cls: "badge badge-green" },
  LOST:          { label: "Lost",        cls: "badge badge-red" },
};

const SOURCE_META: Record<string, { label: string; cls: string }> = {
  META_ADS:  { label: "Meta Ads",  cls: "badge badge-purple" },
  WEBSITE:   { label: "Website",   cls: "badge badge-blue" },
  WHATSAPP:  { label: "WhatsApp",  cls: "badge badge-green" },
  LINKEDIN:  { label: "LinkedIn",  cls: "badge badge-blue" },
  REFERRAL:  { label: "Referral",  cls: "badge badge-green" },
  MANUAL:    { label: "Manual",    cls: "badge badge-gray" },
  OTHER:     { label: "Other",     cls: "badge badge-gray" },
};

/* ── Form schema ───────────────────────────────────────────────────────── */
const formSchema = z.object({
  name:    z.string().min(2, "Name is required"),
  phone:   z.string().min(6, "Phone is required"),
  email:   z.string().email("Invalid email").optional().or(z.literal("")),
  company: z.string().optional(),
  source:  z.enum(["META_ADS","WEBSITE","WHATSAPP","MANUAL","LINKEDIN","REFERRAL","OTHER"]),
  budget:  z.preprocess((v) => (v === "" ? undefined : Number(v)), z.number().optional()),
  notes:   z.string().optional(),
});
type FormValues = z.infer<typeof formSchema>;

/* ── Field helper ──────────────────────────────────────────────────────── */
function Field({
  label, error, children, required,
}: {
  label: string; error?: string; children: React.ReactNode; required?: boolean;
}) {
  return (
    <div className="space-y-1">
      <label className="text-[12px] font-semibold text-foreground/70">
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      {children}
      {error && <p className="text-[11px] text-red-500">{error}</p>}
    </div>
  );
}

/* ── Avatar ────────────────────────────────────────────────────────────── */
function Avatar({ name }: { name: string }) {
  const initials = name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();
  const palette = ["bg-violet-100 text-violet-600","bg-blue-100 text-blue-600","bg-emerald-100 text-emerald-600","bg-orange-100 text-orange-600","bg-pink-100 text-pink-600"];
  const cls = palette[(name.charCodeAt(0) ?? 0) % palette.length];
  return (
    <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${cls}`}>
      {initials}
    </div>
  );
}

/* ── Main page ─────────────────────────────────────────────────────────── */
export default function LeadsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch]             = useState("");
  const [debSearch, setDebSearch]       = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sourceFilter, setSourceFilter] = useState("ALL");
  const [modalOpen, setModalOpen]       = useState(false);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { source: "MANUAL", name: "", phone: "", email: "", company: "", notes: "" },
  });

  useEffect(() => {
    const t = setTimeout(() => setDebSearch(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  const params: Record<string, unknown> = {};
  if (debSearch)              params.search = debSearch;
  if (statusFilter !== "ALL") params.status = statusFilter;
  if (sourceFilter !== "ALL") params.source = sourceFilter;

  const { data, isLoading } = useQuery({
    queryKey: ["leads", params],
    queryFn: () => leadsApi.list(params).then((r) => r.data),
  });
  const { data: statsData } = useQuery({
    queryKey: ["leads", "stats"],
    queryFn: () => leadsApi.stats().then((r) => r.data),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => leadsApi.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["leads"] }),
  });
  const createMutation = useMutation({
    mutationFn: (d: any) => leadsApi.create(d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["leads"] }); setModalOpen(false); reset(); },
  });

  const onSubmit = (d: FormValues) => {
    const clean = Object.fromEntries(Object.entries(d).filter(([, v]) => v !== "" && v !== undefined));
    createMutation.mutate(clean);
  };

  const leads: any[] = data?.data ?? data ?? [];
  const total   = statsData?.total ?? 0;
  const wonCount = statsData?.byStatus?.find((s: any) => s.status === "WON")?._count ?? 0;
  const qualCount = statsData?.byStatus?.find((s: any) => s.status === "QUALIFIED")?._count ?? 0;
  const thisWeek  = statsData?.recentWeek ?? 0;

  return (
    <div className="space-y-5 animate-fade-in">
      {/* ── Page header ── */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight text-foreground">Leads</h1>
          <p className="text-[13px] text-muted-foreground mt-0.5">Track and manage all incoming enquiries</p>
        </div>
        <div className="flex items-center gap-2">
          <button className="flex h-9 items-center gap-1.5 rounded-lg border bg-background px-3 text-[13px] font-medium text-muted-foreground hover:text-foreground hover:border-border/80 hover:shadow-sm transition-all">
            <Download className="h-3.5 w-3.5" /> Export
          </button>
          <button
            onClick={() => setModalOpen(true)}
            className="flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-[13px] font-semibold text-white hover:bg-primary/90 shadow-sm transition-all"
          >
            <Plus className="h-3.5 w-3.5" /> Add Lead
          </button>
        </div>
      </div>

      {/* ── Stat chips ── */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 stagger-children">
        {[
          { label: "Total Leads", value: total,     icon: Target,     cls: "text-blue-600",   bg: "bg-blue-50"   },
          { label: "Qualified",   value: qualCount,  icon: Sparkles,   cls: "text-purple-600", bg: "bg-purple-50" },
          { label: "Won",         value: wonCount,   icon: TrendingUp, cls: "text-green-600",  bg: "bg-green-50"  },
          { label: "This Week",   value: thisWeek,   icon: Clock,      cls: "text-orange-600", bg: "bg-orange-50" },
        ].map((s) => (
          <div key={s.label} className="flex items-center gap-3 rounded-xl border bg-card px-4 py-3 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
            <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${s.bg}`}>
              <s.icon className={`h-4 w-4 ${s.cls}`} />
            </div>
            <div>
              <p className={`text-[22px] font-bold leading-none ${s.cls}`}>{s.value}</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ── Filters bar ── */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground/40 pointer-events-none" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search leads…"
            className="h-9 w-full rounded-lg border bg-background pl-8 pr-3 text-[13px] focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/30 transition-all"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 rounded-lg border bg-background px-3 text-[13px] focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
        >
          <option value="ALL">All Statuses</option>
          {Object.entries(STATUS_META).map(([k, v]) => (
            <option key={k} value={k}>{v.label}</option>
          ))}
        </select>
        <select
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value)}
          className="h-9 rounded-lg border bg-background px-3 text-[13px] focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
        >
          <option value="ALL">All Sources</option>
          {Object.entries(SOURCE_META).map(([k, v]) => (
            <option key={k} value={k}>{v.label}</option>
          ))}
        </select>
        {(statusFilter !== "ALL" || sourceFilter !== "ALL" || search) && (
          <button
            onClick={() => { setSearch(""); setStatusFilter("ALL"); setSourceFilter("ALL"); }}
            className="flex h-9 items-center gap-1.5 rounded-lg border px-3 text-[12px] font-medium text-muted-foreground hover:text-foreground hover:border-border/80 transition-all"
          >
            <X className="h-3.5 w-3.5" /> Clear
          </button>
        )}
      </div>

      {/* ── Table ── */}
      <div className="rounded-xl border bg-card overflow-hidden shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
        <table className="w-full text-[13px]">
          <thead>
            <tr className="border-b bg-muted/30">
              {["Lead","Contact","Source","Status","Budget","Assigned","Added",""].map((h) => (
                <th key={h} className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-[0.05em] text-muted-foreground/60 whitespace-nowrap">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/50">
            {isLoading &&
              Array.from({ length: 6 }).map((_, i) => (
                <tr key={i}>
                  {Array.from({ length: 8 }).map((_, j) => (
                    <td key={j} className="px-4 py-3">
                      <div className="h-3.5 shimmer rounded w-20" />
                    </td>
                  ))}
                </tr>
              ))}

            {!isLoading && leads.map((lead: any) => {
              const st = STATUS_META[lead.status]  ?? { label: lead.status, cls: "badge badge-gray" };
              const sr = SOURCE_META[lead.source]  ?? { label: lead.source?.replace(/_/g," "), cls: "badge badge-gray" };
              return (
                <tr key={lead.id} className="table-row-hover group">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={lead.name ?? "?"} />
                      <div className="min-w-0">
                        <p className="font-semibold text-foreground truncate max-w-[140px]">{lead.name}</p>
                        {lead.company && (
                          <p className="text-[11px] text-muted-foreground truncate">{lead.company}</p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    <p>{lead.phone}</p>
                    {lead.email && <p className="text-[11px] opacity-70 truncate max-w-[140px]">{lead.email}</p>}
                  </td>
                  <td className="px-4 py-3"><span className={sr.cls}>{sr.label}</span></td>
                  <td className="px-4 py-3"><span className={st.cls}>{st.label}</span></td>
                  <td className="px-4 py-3 font-medium text-foreground">
                    {lead.budget ? `₹${Number(lead.budget).toLocaleString("en-IN")}` : <span className="text-muted-foreground/40">—</span>}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {lead.assignedTo?.name ?? <span className="text-muted-foreground/40">Unassigned</span>}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                    {lead.createdAt ? formatDistanceToNow(new Date(lead.createdAt), { addSuffix: true }) : "—"}
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/leads/${lead.id}`}
                      className="rounded-md px-2.5 py-1 text-[12px] font-medium text-primary hover:bg-primary/10 transition-colors opacity-0 group-hover:opacity-100"
                    >
                      View →
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {!isLoading && leads.length === 0 && (
          <div className="flex flex-col items-center justify-center py-14 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
              <UserPlus className="h-5 w-5 text-muted-foreground/50" />
            </div>
            <p className="text-[14px] font-medium text-foreground/70">No leads found</p>
            <p className="mt-1 text-[12px] text-muted-foreground">
              {search || statusFilter !== "ALL" || sourceFilter !== "ALL"
                ? "Try adjusting your filters"
                : "Add your first lead to get started"}
            </p>
            {!search && statusFilter === "ALL" && sourceFilter === "ALL" && (
              <button
                onClick={() => setModalOpen(true)}
                className="mt-4 flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-[13px] font-semibold text-white hover:bg-primary/90 transition-all"
              >
                <Plus className="h-3.5 w-3.5" /> Add Lead
              </button>
            )}
          </div>
        )}
      </div>

      {/* ── Add Lead Modal ── */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-lg rounded-2xl border bg-card shadow-2xl animate-scale-in overflow-hidden">
            {/* Modal header */}
            <div className="flex items-center justify-between border-b px-5 py-4">
              <div>
                <h2 className="text-[15px] font-semibold">Add New Lead</h2>
                <p className="text-[12px] text-muted-foreground mt-0.5">Fill in the contact details below</p>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-all"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal body */}
            <form onSubmit={handleSubmit(onSubmit)} className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-3">
                <Field label="Full Name" error={errors.name?.message} required>
                  <input
                    {...register("name")}
                    placeholder="e.g. Ravi Sharma"
                    className="input-base h-9 w-full text-[13px]"
                  />
                </Field>
                <Field label="Phone" error={errors.phone?.message} required>
                  <input
                    {...register("phone")}
                    placeholder="+91 98765 43210"
                    className="input-base h-9 w-full text-[13px]"
                  />
                </Field>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Email" error={errors.email?.message}>
                  <input
                    {...register("email")}
                    type="email"
                    placeholder="name@company.com"
                    className="input-base h-9 w-full text-[13px]"
                  />
                </Field>
                <Field label="Company">
                  <input
                    {...register("company")}
                    placeholder="Company name"
                    className="input-base h-9 w-full text-[13px]"
                  />
                </Field>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Source">
                  <select {...register("source")} className="input-base h-9 w-full text-[13px]">
                    <option value="MANUAL">Manual</option>
                    <option value="WEBSITE">Website</option>
                    <option value="META_ADS">Meta Ads</option>
                    <option value="WHATSAPP">WhatsApp</option>
                    <option value="LINKEDIN">LinkedIn</option>
                    <option value="REFERRAL">Referral</option>
                    <option value="OTHER">Other</option>
                  </select>
                </Field>
                <Field label="Budget (₹)">
                  <input
                    type="number"
                    {...register("budget")}
                    placeholder="e.g. 50000"
                    className="input-base h-9 w-full text-[13px]"
                  />
                </Field>
              </div>
              <Field label="Notes">
                <textarea
                  {...register("notes")}
                  rows={3}
                  placeholder="Any initial notes about this lead…"
                  className="input-base w-full text-[13px] resize-none"
                />
              </Field>

              <div className="flex gap-2 justify-end pt-1 border-t mt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="h-9 rounded-lg border px-4 text-[13px] font-medium text-muted-foreground hover:text-foreground hover:border-border/80 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="h-9 rounded-lg bg-primary px-5 text-[13px] font-semibold text-white hover:bg-primary/90 disabled:opacity-50 shadow-sm transition-all"
                >
                  {createMutation.isPending ? "Adding…" : "Add Lead"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
