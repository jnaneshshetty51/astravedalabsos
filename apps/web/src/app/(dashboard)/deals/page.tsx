"use client";

import { useState } from "react";
import { Plus, TrendingUp, LayoutGrid, List, MoreHorizontal, X } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { dealsApi, clientsApi, leadsApi } from "@/lib/api";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import Link from "next/link";


const STAGES = [
  { key: "PROSPECT", label: "Prospect", color: "bg-slate-100 text-slate-700", border: "border-slate-200" },
  { key: "QUALIFIED", label: "Qualified", color: "bg-blue-100 text-blue-700", border: "border-blue-200" },
  { key: "PROPOSAL", label: "Proposal", color: "bg-purple-100 text-purple-700", border: "border-purple-200" },
  { key: "NEGOTIATION", label: "Negotiation", color: "bg-orange-100 text-orange-700", border: "border-orange-200" },
  { key: "CLOSED_WON", label: "Won", color: "bg-green-100 text-green-700", border: "border-green-200" },
  { key: "CLOSED_LOST", label: "Lost", color: "bg-red-100 text-red-700", border: "border-red-200" },
];

function formatValue(val: number) {
  if (val >= 100000) return "₹" + (val / 100000).toFixed(1) + "L";
  if (val >= 1000) return "₹" + (val / 1000).toFixed(0) + "K";
  return "₹" + val;
}

function getAssigneeName(assignedTo: any) {
  if (!assignedTo) return "—";
  if (assignedTo.name) return assignedTo.name;
  const parts = [assignedTo.firstName, assignedTo.lastName].filter(Boolean);
  return parts.length > 0 ? parts.join(" ") : "—";
}

function getInitials(name: string) {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export default function DealsPage() {
  const queryClient = useQueryClient();
  const [view, setView] = useState<"kanban" | "list">("kanban");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const formSchema = z.object({
    title: z.string().min(2, "Title is required"),
    value: z.preprocess((val) => Number(val), z.number().min(0, "Value must be positive")),
    currency: z.string().default("INR"),
    stage: z.enum(["PROSPECT", "QUALIFIED", "PROPOSAL", "NEGOTIATION", "CLOSED_WON", "CLOSED_LOST"]),
    clientId: z.string().min(1, "Client is required"),
    expectedCloseDate: z.string().optional(),
    description: z.string().optional(),
  });

  type FormValues = z.infer<typeof formSchema>;

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      stage: "PROSPECT",
      currency: "INR",
    },
  });


  const { data: kanbanData, isLoading: kanbanLoading } = useQuery({
    queryKey: ["deals", "kanban"],
    queryFn: () => dealsApi.kanban().then((r) => r.data),
    enabled: view === "kanban",
  });

  const { data: listData, isLoading: listLoading } = useQuery({
    queryKey: ["deals", "list"],
    queryFn: () => dealsApi.list().then((r) => r.data),
    enabled: view === "list",
  });

  const stageMutation = useMutation({
    mutationFn: ({ id, stage }: { id: string; stage: string }) =>
      dealsApi.updateStage(id, stage),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["deals"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => dealsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["deals"] });
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => dealsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["deals"] });
      setIsAddModalOpen(false);
      reset();
    },
  });

  const { data: clientsData } = useQuery({
    queryKey: ["clients"],
    queryFn: () => clientsApi.list().then((r) => r.data),
  });

  const clients = Array.isArray(clientsData) ? clientsData : (clientsData as any)?.data ?? [];

  const onSubmit = (data: any) => {
    createMutation.mutate(data);
  };


  const kanbanColumns: Array<{ stage: string; deals: any[]; count: number }> =
    kanbanData ?? [];

  const allDeals: any[] = listData?.data ?? listData ?? [];

  const totalPipeline = kanbanColumns.reduce(
    (sum, col) =>
      col.stage !== "CLOSED_LOST"
        ? sum + col.deals.reduce((s: number, d: any) => s + Number(d.value ?? 0), 0)
        : sum,
    0,
  );
  const wonDeals = kanbanColumns.find((c) => c.stage === "CLOSED_WON");
  const wonValue = wonDeals?.deals.reduce(
    (s: number, d: any) => s + Number(d.value ?? 0),
    0,
  ) ?? 0;

  const summaryStats = [
    { label: "Pipeline Value", value: formatValue(totalPipeline), color: "text-blue-600" },
    { label: "Won This Period", value: formatValue(wonValue), color: "text-green-600" },
    { label: "Total Deals", value: kanbanColumns.reduce((s, c) => s + c.count, 0), color: "text-purple-600" },
    { label: "Open Deals", value: kanbanColumns.filter((c) => !["CLOSED_WON", "CLOSED_LOST"].includes(c.stage)).reduce((s, c) => s + c.count, 0), color: "text-orange-600" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Deals</h1>
          <p className="text-sm text-muted-foreground">Track your sales pipeline</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border overflow-hidden">
            <button
              onClick={() => setView("kanban")}
              className={`px-3 py-2 text-sm font-medium transition-colors ${view === "kanban" ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              onClick={() => setView("list")}
              className={`px-3 py-2 text-sm font-medium transition-colors ${view === "list" ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}
            >
              <List className="h-4 w-4" />
            </button>
          </div>
          <button 
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            <Plus className="h-4 w-4" /> Add Deal
          </button>
        </div>
      </div>

      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-card w-full max-w-lg rounded-xl border shadow-xl overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b">
              <h2 className="text-lg font-semibold">Add New Deal</h2>
              <button onClick={() => setIsAddModalOpen(false)} className="text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit(onSubmit)} className="p-4 space-y-4 max-h-[80vh] overflow-y-auto">
              <div className="space-y-1">
                <label className="text-sm font-medium">Title *</label>
                <input {...register("title")} className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none" placeholder="Deal Title" />
                {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-sm font-medium">Value *</label>
                  <input type="number" {...register("value")} className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none" placeholder="Amount" />
                  {errors.value && <p className="text-xs text-destructive">{errors.value.message}</p>}
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium">Currency</label>
                  <select {...register("currency")} className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none">
                    <option value="INR">INR (₹)</option>
                    <option value="USD">USD ($)</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-sm font-medium">Stage</label>
                  <select {...register("stage")} className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none">
                    {STAGES.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium">Client *</label>
                  <select {...register("clientId")} className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none">
                    <option value="">Select Client</option>
                    {clients.map((c: any) => <option key={c.id} value={c.id}>{c.name || c.companyName}</option>)}
                  </select>
                  {errors.clientId && <p className="text-xs text-destructive">{errors.clientId.message}</p>}
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Expected Close Date</label>
                <input type="date" {...register("expectedCloseDate")} className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none" />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Description</label>
                <textarea {...register("description")} rows={3} className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none resize-none" placeholder="Deal description..." />
              </div>
              <div className="flex gap-3 justify-end pt-4">
                <button 
                  type="button" 
                  onClick={() => setIsAddModalOpen(false)} 
                  className="rounded-lg border px-4 py-2 text-sm font-medium hover:bg-muted"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  disabled={createMutation.isPending}
                  className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                >
                  {createMutation.isPending ? "Adding..." : "Add Deal"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}


      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {summaryStats.map((s) => (
          <div key={s.label} className="rounded-xl border bg-card p-4">
            <p className="text-xs text-muted-foreground">{s.label}</p>
            <p className={`mt-1 text-2xl font-bold ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {view === "kanban" && (
        <div className="overflow-x-auto pb-4">
          {kanbanLoading ? (
            <div className="flex gap-4">
              {STAGES.map((s) => (
                <div key={s.key} className="w-72 shrink-0 rounded-xl border bg-card p-4">
                  <div className="h-5 w-24 bg-muted animate-pulse rounded mb-3" />
                  {Array.from({ length: 2 }).map((_, i) => (
                    <div key={i} className="mb-3 h-24 bg-muted animate-pulse rounded-lg" />
                  ))}
                </div>
              ))}
            </div>
          ) : (
            <div className="flex gap-4">
              {STAGES.map((stage) => {
                const col = kanbanColumns.find((c) => c.stage === stage.key);
                const deals = col?.deals ?? [];
                const colValue = deals.reduce(
                  (s: number, d: any) => s + Number(d.value ?? 0),
                  0,
                );
                return (
                  <div
                    key={stage.key}
                    className={`w-72 shrink-0 rounded-xl border ${stage.border} bg-card`}
                  >
                    <div className="p-4 border-b border-inherit">
                      <div className="flex items-center justify-between">
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${stage.color}`}>
                          {stage.label}
                        </span>
                        <span className="text-xs text-muted-foreground">{deals.length}</span>
                      </div>
                      {colValue > 0 && (
                        <p className="mt-1 text-xs text-muted-foreground">
                          {formatValue(colValue)}
                        </p>
                      )}
                    </div>
                    <div className="p-3 space-y-3 min-h-[200px]">
                      {deals.length === 0 && (
                        <p className="text-xs text-muted-foreground text-center py-8">
                          No deals
                        </p>
                      )}
                      {deals.map((deal: any) => (
                        <div
                          key={deal.id}
                          className="rounded-lg border bg-background p-3 hover:shadow-sm transition-shadow"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <Link href={`/deals/${deal.id}`} className="text-sm font-medium leading-snug hover:underline">{deal.title}</Link>
                            <button className="text-muted-foreground hover:text-foreground shrink-0">
                              <MoreHorizontal className="h-4 w-4" />
                            </button>
                          </div>
                          {deal.client && (
                            <p className="mt-1 text-xs text-muted-foreground">{deal.client.companyName}</p>
                          )}
                          <div className="mt-2 flex items-center justify-between">
                            <span className="text-sm font-semibold text-primary">
                              {formatValue(Number(deal.value ?? 0))}
                            </span>
                            {deal.assignedTo && (
                              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground">
                                {getInitials(getAssigneeName(deal.assignedTo))}
                              </div>
                            )}
                          </div>
                          {deal.expectedCloseDate && (
                            <p className="mt-1.5 text-xs text-muted-foreground">
                              Close: {new Date(deal.expectedCloseDate).toLocaleDateString("en-IN")}
                            </p>
                          )}
                          <div className="mt-2 flex gap-1 flex-wrap">
                            {STAGES.filter((s) => s.key !== stage.key && s.key !== "CLOSED_LOST" && STAGES.indexOf(s) === STAGES.indexOf(stage) + 1).map((nextStage) => (
                              <button
                                key={nextStage.key}
                                onClick={() =>
                                  stageMutation.mutate({ id: deal.id, stage: nextStage.key })
                                }
                                disabled={stageMutation.isPending}
                                className="rounded px-2 py-0.5 text-xs bg-muted hover:bg-muted/80 text-muted-foreground transition-colors"
                              >
                                → {nextStage.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {view === "list" && (
        <div className="rounded-xl border bg-card overflow-hidden">
          <table className="w-full">
            <thead className="bg-muted/50">
              <tr className="border-b text-left text-xs text-muted-foreground uppercase tracking-wider">
                <th className="px-4 py-3 font-medium">Deal</th>
                <th className="px-4 py-3 font-medium">Client</th>
                <th className="px-4 py-3 font-medium">Value</th>
                <th className="px-4 py-3 font-medium">Stage</th>
                <th className="px-4 py-3 font-medium">Assigned To</th>
                <th className="px-4 py-3 font-medium">Close Date</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {listLoading &&
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 6 }).map((_, j) => (
                      <td key={j} className="px-4 py-3">
                        <div className="h-4 bg-muted animate-pulse rounded" />
                      </td>
                    ))}
                  </tr>
                ))}
              {!listLoading &&
                allDeals.map((deal: any) => {
                  const stage = STAGES.find((s) => s.key === deal.stage);
                  return (
                    <tr key={deal.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3">
                        <Link href={`/deals/${deal.id}`} className="text-sm font-medium hover:underline">{deal.title}</Link>
                        <p className="text-xs text-muted-foreground">{deal.description}</p>
                      </td>
                      <td className="px-4 py-3 text-sm text-muted-foreground">
                        {deal.client?.companyName ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-sm font-semibold text-primary">
                        {formatValue(Number(deal.value ?? 0))}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${stage?.color ?? "bg-muted text-muted-foreground"}`}>
                          {stage?.label ?? deal.stage}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-muted-foreground">
                        {getAssigneeName(deal.assignedTo)}
                      </td>
                      <td className="px-4 py-3 text-sm text-muted-foreground">
                        {deal.expectedCloseDate
                          ? new Date(deal.expectedCloseDate).toLocaleDateString("en-IN")
                          : "—"}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
          {!listLoading && allDeals.length === 0 && (
            <div className="py-12 text-center text-muted-foreground">
              <TrendingUp className="mx-auto h-8 w-8 mb-2 opacity-40" />
              <p>No deals yet. Create your first deal to get started.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
