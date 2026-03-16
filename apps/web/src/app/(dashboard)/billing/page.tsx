"use client";

import { useState } from "react";
import { Plus, Search, Download, Send, FileText, Trash2, X, Receipt } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { invoicesApi, clientsApi, projectsApi } from "@/lib/api";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import Link from "next/link";
import { format } from "date-fns";

const STATUS_COLOR: Record<string, string> = {
  DRAFT: "bg-slate-100 text-slate-600",
  SENT: "bg-blue-100 text-blue-700",
  PAID: "bg-green-100 text-green-700",
  OVERDUE: "bg-red-100 text-red-700",
  CANCELLED: "bg-orange-100 text-orange-700",
  PARTIALLY_PAID: "bg-yellow-100 text-yellow-700",
};

const invoiceSchema = z.object({
  clientId: z.string().min(1, "Client is required"),
  projectId: z.string().optional(),
  dueDate: z.string().min(1, "Due date is required"),
  currency: z.string().default("INR"),
  taxRate: z.number().min(0).default(0),
  discount: z.number().min(0).default(0),
  notes: z.string().optional(),
  lineItems: z.array(z.object({
    description: z.string().min(1, "Description is required"),
    quantity: z.number().min(1),
    unitPrice: z.number().min(0),
  })).min(1, "At least one item is required"),
});

type InvoiceFormValues = z.infer<typeof invoiceSchema>;

function fmt(n: number | string | null | undefined) {
  if (!n) return "₹0";
  return `₹${Number(n).toLocaleString("en-IN")}`;
}

export default function BillingPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const { register, control, handleSubmit, watch, reset, formState: { errors } } = useForm<InvoiceFormValues>({
    resolver: zodResolver(invoiceSchema),
    defaultValues: {
      currency: "INR",
      taxRate: 18,
      discount: 0,
      lineItems: [{ description: "", quantity: 1, unitPrice: 0 }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "lineItems",
  });

  const lineItems = watch("lineItems");
  const taxRate = watch("taxRate") || 0;
  const discount = watch("discount") || 0;

  const subtotal = lineItems.reduce((acc, item) => acc + (item.quantity * item.unitPrice), 0);
  const taxableAmount = subtotal - discount;
  const taxAmount = taxableAmount * (taxRate / 100);
  const total = taxableAmount + taxAmount;

  const params: Record<string, unknown> = {};
  if (statusFilter !== "ALL") params.status = statusFilter;

  const { data: statsData } = useQuery({
    queryKey: ["invoices", "stats"],
    queryFn: () => invoicesApi.stats().then((r) => r.data),
  });

  const { data, isLoading } = useQuery({
    queryKey: ["invoices", params],
    queryFn: () => invoicesApi.list(params).then((r) => r.data),
  });

  const { data: clientsData } = useQuery({
    queryKey: ["clients", { limit: 100 }],
    queryFn: () => clientsApi.list({ limit: 100 }).then((r) => r.data),
  });

  const { data: projectsData } = useQuery({
    queryKey: ["projects", { limit: 100 }],
    queryFn: () => projectsApi.list({ limit: 100 }).then((r) => r.data),
  });

  const createMutation = useMutation({
    mutationFn: (data: InvoiceFormValues) => invoicesApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["invoices"] });
      setIsAddModalOpen(false);
      reset();
    },
  });

  const sendMutation = useMutation({
    mutationFn: (id: string) => invoicesApi.send(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["invoices"] }),
  });

  const allInvoices: any[] = data?.data ?? data ?? [];
  const clients = clientsData?.data ?? clientsData ?? [];
  const projects = projectsData?.data ?? projectsData ?? [];

  const invoices = search
    ? allInvoices.filter(
        (i) =>
          i.invoiceNumber?.toLowerCase().includes(search.toLowerCase()) ||
          i.client?.companyName?.toLowerCase().includes(search.toLowerCase()),
      )
    : allInvoices;

  const totalPaid = Number(statsData?.totalPaid ?? 0);
  const totalInvoiced = Number(statsData?.totalInvoiced ?? 0);
  const outstanding = totalInvoiced - totalPaid;
  const overdueCount = statsData?.overdueCount ?? 0;

  const onSubmit = (data: InvoiceFormValues) => {
    createMutation.mutate(data);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Billing & Invoices</h1>
          <p className="text-muted-foreground">{totalInvoiced > 0 ? "Manage your finances" : "Start your billing cycle"}</p>
        </div>
        <button 
          onClick={() => setIsAddModalOpen(true)}
          className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90"
        >
          <Plus className="h-4 w-4" /> Create Invoice
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        {[
          { label: "Total Invoiced", value: fmt(totalInvoiced), color: "text-blue-600", bg: "bg-blue-50/50" },
          { label: "Collected", value: fmt(totalPaid), color: "text-green-600", bg: "bg-green-50/50" },
          { label: "Outstanding", value: fmt(outstanding > 0 ? outstanding : 0), color: "text-orange-600", bg: "bg-orange-50/50" },
          { label: "Overdue", value: overdueCount.toString(), color: "text-red-600", bg: "bg-red-50/50" },
        ].map((card) => (
          <div key={card.label} className={`rounded-xl border p-4 ${card.bg}`}>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{card.label}</p>
            <p className={`mt-1 text-2xl font-bold ${card.color}`}>{card.value}</p>
          </div>
        ))}
      </div>

      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search invoice # or client..."
            className="w-full rounded-lg border bg-background pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none"
        >
          <option value="ALL">All Statuses</option>
          <option value="DRAFT">Draft</option>
          <option value="SENT">Sent</option>
          <option value="PAID">Paid</option>
          <option value="OVERDUE">Overdue</option>
          <option value="PARTIALLY_PAID">Partially Paid</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>

      <div className="rounded-xl border bg-card overflow-hidden shadow-sm">
        <table className="w-full">
          <thead>
            <tr className="border-b text-left text-xs text-muted-foreground font-bold uppercase tracking-wider bg-muted/30">
              <th className="px-4 py-3">Invoice #</th>
              <th className="px-4 py-3">Client</th>
              <th className="px-4 py-3">Project</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Due Date</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {isLoading &&
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>
                  {Array.from({ length: 7 }).map((_, j) => (
                    <td key={j} className="px-4 py-4">
                      <div className="h-4 bg-muted animate-pulse rounded" />
                    </td>
                  ))}
                </tr>
              ))}
            {!isLoading &&
              invoices.map((inv: any) => (
                <tr key={inv.id} className="hover:bg-muted/30 transition-colors group">
                  <td className="px-4 py-4">
                    <Link href={`/billing/${inv.id}`} className="font-mono text-sm font-bold text-primary hover:underline">
                      {inv.invoiceNumber}
                    </Link>
                  </td>
                  <td className="px-4 py-4 text-sm font-medium">{inv.client?.companyName ?? "—"}</td>
                  <td className="px-4 py-4 text-sm text-muted-foreground">
                    {inv.project?.name ?? "—"}
                  </td>
                  <td className="px-4 py-4 text-sm font-bold">{fmt(inv.total)}</td>
                  <td className="px-4 py-4">
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${STATUS_COLOR[inv.status] ?? "bg-muted text-muted-foreground"}`}>
                      {inv.status}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-sm text-muted-foreground">
                    {inv.dueDate ? format(new Date(inv.dueDate), "dd MMM yyyy") : "—"}
                  </td>
                  <td className="px-4 py-4 text-right">
                    <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Link href={`${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000'}/invoices/${inv.id}/pdf`} target="_blank" className="p-1.5 hover:bg-muted rounded-md text-muted-foreground hover:text-primary">
                        <Download className="h-4 w-4" />
                      </Link>
                      {inv.status === "DRAFT" && (
                        <button
                          onClick={() => sendMutation.mutate(inv.id)}
                          disabled={sendMutation.isPending}
                          className="p-1.5 hover:bg-muted rounded-md text-muted-foreground hover:text-blue-600"
                        >
                          <Send className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
        {!isLoading && invoices.length === 0 && (
          <div className="py-20 text-center text-muted-foreground bg-muted/10">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-muted mb-4 text-muted-foreground/50">
               <Receipt className="h-6 w-6" />
            </div>
            <p className="font-medium">No invoices found</p>
            <p className="text-sm">Get started by creating your first client invoice.</p>
          </div>
        )}
      </div>

      {/* Add Invoice Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-card w-full max-w-3xl rounded-xl border shadow-xl flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between p-4 border-b">
              <h2 className="text-lg font-bold">Create New Invoice</h2>
              <button onClick={() => setIsAddModalOpen(false)} className="text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit(onSubmit)} className="overflow-y-auto p-6 space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-semibold">Client *</label>
                  <select {...register("clientId")} className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:ring-2 focus:ring-primary">
                    <option value="">Select Client</option>
                    {clients.map((c: any) => <option key={c.id} value={c.id}>{c.name || c.companyName}</option>)}
                  </select>
                  {errors.clientId && <p className="text-xs text-destructive">{errors.clientId.message}</p>}
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold">Project (Optional)</label>
                  <select {...register("projectId")} className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:ring-2 focus:ring-primary">
                    <option value="">None</option>
                    {projects.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold">Due Date *</label>
                  <input type="date" {...register("dueDate")} className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:ring-2 focus:ring-primary" />
                  {errors.dueDate && <p className="text-xs text-destructive">{errors.dueDate.message}</p>}
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold">Tax Rate (%)</label>
                  <input type="number" {...register("taxRate", { valueAsNumber: true })} className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:ring-2 focus:ring-primary" />
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Line Items</h3>
                  <button type="button" onClick={() => append({ description: "", quantity: 1, unitPrice: 0 })} className="text-xs font-bold text-primary flex items-center gap-1 hover:underline">
                    <Plus className="h-3 w-3" /> Add Item
                  </button>
                </div>
                <div className="space-y-3">
                  {fields.map((field, index) => (
                    <div key={field.id} className="flex gap-3 items-start animate-in slide-in-from-top-1 duration-200">
                      <div className="flex-1">
                        <input {...register(`lineItems.${index}.description`)} placeholder="Item description" className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:ring-1 focus:ring-primary" />
                      </div>
                      <div className="w-24">
                        <input type="number" {...register(`lineItems.${index}.quantity`, { valueAsNumber: true })} placeholder="Qty" className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:ring-1 focus:ring-primary" />
                      </div>
                      <div className="w-32">
                        <input type="number" {...register(`lineItems.${index}.unitPrice`, { valueAsNumber: true })} placeholder="Price" className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:ring-1 focus:ring-primary" />
                      </div>
                      <button type="button" onClick={() => remove(index)} className="p-2 text-muted-foreground hover:text-destructive">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                  {errors.lineItems && <p className="text-xs text-destructive">{errors.lineItems.message}</p>}
                </div>
              </div>

              <div className="flex justify-end border-t pt-6">
                <div className="w-64 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span>{fmt(subtotal)}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Discount</span>
                    <input type="number" {...register("discount", { valueAsNumber: true })} className="w-20 text-right border-b bg-transparent px-1 focus:ring-0 text-sm focus:border-primary" />
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Tax ({taxRate}%)</span>
                    <span>{fmt(taxAmount)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-lg pt-2 border-t">
                    <span>Total</span>
                    <span className="text-primary">{fmt(total)}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold">Notes</label>
                <textarea {...register("notes")} rows={2} className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:ring-2 focus:ring-primary resize-none" placeholder="Bank details, terms, etc." />
              </div>

              <div className="flex justify-end gap-3 pt-4 sticky bottom-0 bg-card py-4 border-t mt-4">
                <button type="button" onClick={() => setIsAddModalOpen(false)} className="rounded-lg border px-6 py-2 text-sm font-medium hover:bg-muted transition-colors">Cancel</button>
                <button type="submit" disabled={createMutation.isPending} className="rounded-lg bg-primary px-8 py-2 text-sm font-bold text-white hover:bg-primary/90 disabled:opacity-50 transition-all shadow-lg shadow-primary/20">
                  {createMutation.isPending ? "Creating..." : "Create Invoice"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
