"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { quotationsApi, clientsApi, dealsApi } from "@/lib/api";
import { format } from "date-fns";
import {
  Plus,
  FileText,
  Search,
  Loader2,
  X,
  Trash2,
  Send,
  CheckCircle,
  XCircle,
  RefreshCw,
  Eye,
} from "lucide-react";

// ─── Constants ────────────────────────────────────────────────────────────────

const STATUS_COLORS: Record<string, string> = {
  DRAFT: "bg-slate-100 text-slate-600",
  SENT: "bg-blue-100 text-blue-700",
  APPROVED: "bg-green-100 text-green-700",
  REJECTED: "bg-red-100 text-red-700",
  EXPIRED: "bg-orange-100 text-orange-700",
  CONVERTED: "bg-purple-100 text-purple-700",
};

const STATUS_FILTERS = ["ALL", "DRAFT", "SENT", "APPROVED", "REJECTED", "CONVERTED"] as const;

const fmt = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

const getInitials = (name: string) => {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase();
};

// ─── Line item row ────────────────────────────────────────────────────────────

interface LineItem {
  description: string;
  quantity: number;
  unitPrice: number;
}

function LineItemRow({
  item,
  index,
  onChange,
  onRemove,
  canRemove,
}: {
  item: LineItem;
  index: number;
  onChange: (i: number, updated: LineItem) => void;
  onRemove: (i: number) => void;
  canRemove: boolean;
}) {
  const total = item.quantity * item.unitPrice;
  return (
    <div className="grid grid-cols-[1fr_80px_100px_100px_32px] gap-2 items-center">
      <input
        type="text"
        value={item.description}
        onChange={(e) => onChange(index, { ...item, description: e.target.value })}
        placeholder="Description"
        className="rounded-md border bg-background px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
      />
      <input
        type="number"
        min={1}
        value={item.quantity}
        onChange={(e) => onChange(index, { ...item, quantity: +e.target.value || 1 })}
        className="rounded-md border bg-background px-2 py-1.5 text-sm text-center focus:outline-none focus:ring-2 focus:ring-primary/30"
      />
      <input
        type="number"
        min={0}
        value={item.unitPrice}
        onChange={(e) => onChange(index, { ...item, unitPrice: +e.target.value || 0 })}
        className="rounded-md border bg-background px-2 py-1.5 text-sm text-right focus:outline-none focus:ring-2 focus:ring-primary/30"
      />
      <div className="text-sm text-right font-medium px-2">
        {fmt(total)}
      </div>
      <button
        type="button"
        onClick={() => onRemove(index)}
        disabled={!canRemove}
        className="rounded p-1 hover:bg-destructive/10 hover:text-destructive disabled:opacity-30"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

// ─── Create / Edit slide-over ─────────────────────────────────────────────────

interface QuotationForm {
  clientId: string;
  dealId: string;
  title: string;
  validUntil: string;
  items: LineItem[];
  taxRate: number;
  discount: number;
  notes: string;
  terms: string;
}

const defaultForm = (): QuotationForm => ({
  clientId: "",
  dealId: "",
  title: "",
  validUntil: "",
  items: [{ description: "", quantity: 1, unitPrice: 0 }],
  taxRate: 0,
  discount: 0,
  notes: "",
  terms: "Payment due within 30 days of invoice date. All prices are in INR and inclusive of applicable taxes unless stated otherwise.",
});

function QuotationSlideOver({
  editing,
  onClose,
}: {
  editing: any | "new";
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const isNew = editing === "new";

  const [form, setForm] = useState<QuotationForm>(() => {
    if (isNew) return defaultForm();
    const q = editing as any;
    return {
      clientId: q.clientId ?? "",
      dealId: q.dealId ?? "",
      title: q.title ?? "",
      validUntil: q.validUntil ? format(new Date(q.validUntil), "yyyy-MM-dd") : "",
      items: (q.items as LineItem[]) ?? [{ description: "", quantity: 1, unitPrice: 0 }],
      taxRate: Number(q.taxRate ?? 0),
      discount: Number(q.discount ?? 0),
      notes: q.notes ?? "",
      terms: q.terms ?? "",
    };
  });

  const [error, setError] = useState("");

  const { data: clientsData } = useQuery({
    queryKey: ["clients-select"],
    queryFn: () => clientsApi.list({ limit: 100 }).then((r) => r.data),
  });
  const clients: any[] = clientsData?.data ?? clientsData ?? [];

  const { data: dealsData } = useQuery({
    queryKey: ["deals-select"],
    queryFn: () => dealsApi.list({ limit: 100 }).then((r) => r.data),
  });
  const deals: any[] = dealsData?.data ?? dealsData ?? [];

  const createMutation = useMutation({
    mutationFn: (data: unknown) => quotationsApi.create(data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["quotations"] }); onClose(); },
    onError: (e: any) => setError(e?.response?.data?.message ?? "Failed to create"),
  });

  const updateMutation = useMutation({
    mutationFn: (data: unknown) => quotationsApi.update((editing as any).id, data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["quotations"] }); onClose(); },
    onError: (e: any) => setError(e?.response?.data?.message ?? "Failed to update"),
  });

  const isPending = createMutation.isPending || updateMutation.isPending;

  // Live totals
  const subtotal = form.items.reduce((s, i) => s + i.quantity * i.unitPrice, 0);
  const afterDiscount = subtotal - form.discount;
  const taxAmount = (afterDiscount * form.taxRate) / 100;
  const total = afterDiscount + taxAmount;

  const updateItem = (i: number, updated: LineItem) =>
    setForm((f) => ({ ...f, items: f.items.map((it, idx) => (idx === i ? updated : it)) }));
  const removeItem = (i: number) =>
    setForm((f) => ({ ...f, items: f.items.filter((_, idx) => idx !== i) }));
  const addItem = () =>
    setForm((f) => ({ ...f, items: [...f.items, { description: "", quantity: 1, unitPrice: 0 }] }));

  const handleSubmit = () => {
    setError("");
    if (!form.clientId) { setError("Please select a client"); return; }
    if (!form.title.trim()) { setError("Title is required"); return; }
    if (form.items.some((i) => !i.description.trim())) { setError("All line item descriptions are required"); return; }

    const payload = {
      title: form.title.trim(),
      clientId: form.clientId,
      dealId: form.dealId || undefined,
      items: form.items,
      taxRate: form.taxRate,
      discount: form.discount,
      validUntil: form.validUntil || undefined,
      notes: form.notes || undefined,
      terms: form.terms || undefined,
    };

    if (isNew) createMutation.mutate(payload);
    else updateMutation.mutate(payload);
  };

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm" onClick={onClose} />
      <div className="fixed right-0 top-0 z-50 h-full w-full max-w-xl bg-background border-l shadow-2xl flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b px-6 py-4 flex-shrink-0">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-primary" />
            <p className="font-semibold">{isNew ? "New Quotation" : `Edit ${(editing as any).quotationNumber}`}</p>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 hover:bg-muted"><X className="h-4 w-4" /></button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {/* Client + Deal */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Client <span className="text-destructive">*</span></label>
              <select
                value={form.clientId}
                onChange={(e) => setForm((f) => ({ ...f, clientId: e.target.value }))}
                className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              >
                <option value="">— Select client —</option>
                {clients.map((c: any) => (
                  <option key={c.id} value={c.id}>{c.companyName}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Deal (optional)</label>
              <select
                value={form.dealId}
                onChange={(e) => setForm((f) => ({ ...f, dealId: e.target.value }))}
                className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              >
                <option value="">— None —</option>
                {deals.map((d: any) => (
                  <option key={d.id} value={d.id}>{d.title}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Title + Valid Until */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Title <span className="text-destructive">*</span></label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="Website Redesign Proposal"
                className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Valid Until</label>
              <input
                type="date"
                value={form.validUntil}
                onChange={(e) => setForm((f) => ({ ...f, validUntil: e.target.value }))}
                className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
          </div>

          {/* Line items */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium text-muted-foreground">Line Items</label>
              <button type="button" onClick={addItem} className="flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium hover:bg-muted">
                <Plus className="h-3 w-3" /> Add Row
              </button>
            </div>
            <div className="grid grid-cols-[1fr_80px_100px_100px_32px] gap-2 mb-1 px-0.5">
              {["Description", "Qty", "Unit Price (₹)", "Total", ""].map((h) => (
                <p key={h} className="text-xs text-muted-foreground font-medium">{h}</p>
              ))}
            </div>
            <div className="space-y-2">
              {form.items.map((item, i) => (
                <LineItemRow
                  key={i}
                  item={item}
                  index={i}
                  onChange={updateItem}
                  onRemove={removeItem}
                  canRemove={form.items.length > 1}
                />
              ))}
            </div>
          </div>

          {/* Tax + Discount */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Discount (₹)</label>
              <input
                type="number"
                min={0}
                value={form.discount}
                onChange={(e) => setForm((f) => ({ ...f, discount: +e.target.value || 0 }))}
                className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Tax Rate (%)</label>
              <input
                type="number"
                min={0}
                max={100}
                step={0.5}
                value={form.taxRate}
                onChange={(e) => setForm((f) => ({ ...f, taxRate: +e.target.value || 0 }))}
                className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
          </div>

          {/* Live totals */}
          <div className="rounded-lg bg-muted/30 border p-3 space-y-1 text-sm">
            <div className="flex justify-between text-muted-foreground">
              <span>Subtotal</span><span>{fmt(subtotal)}</span>
            </div>
            {form.discount > 0 && (
              <div className="flex justify-between text-muted-foreground">
                <span>Discount</span><span>-{fmt(form.discount)}</span>
              </div>
            )}
            {form.taxRate > 0 && (
              <div className="flex justify-between text-muted-foreground">
                <span>Tax ({form.taxRate}%)</span><span>{fmt(taxAmount)}</span>
              </div>
            )}
            <div className="flex justify-between font-semibold border-t pt-1 mt-1">
              <span>Total</span><span className="text-primary">{fmt(total)}</span>
            </div>
          </div>

          {/* Notes + Terms */}
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">Notes</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              placeholder="Additional notes for the client..."
              className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">Terms & Conditions</label>
            <textarea
              rows={3}
              value={form.terms}
              onChange={(e) => setForm((f) => ({ ...f, terms: e.target.value }))}
              className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none"
            />
          </div>

          {error && (
            <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>
          )}
        </div>

        {/* Footer */}
        <div className="flex gap-2 border-t px-6 py-4 flex-shrink-0">
          <button onClick={onClose} className="flex-1 rounded-lg border px-4 py-2 text-sm font-medium hover:bg-muted">
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={isPending}
            className="flex-1 flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
          >
            {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {isNew ? "Create Quotation" : "Save Changes"}
          </button>
        </div>
      </div>
    </>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function QuotationsPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [slideOver, setSlideOver] = useState<any | "new" | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  const params: Record<string, unknown> = {};
  if (debouncedSearch) params.search = debouncedSearch;
  if (statusFilter !== "ALL") params.status = statusFilter;

  const { data: statsData } = useQuery({
    queryKey: ["quotations", "stats"],
    queryFn: () => quotationsApi.stats().then((r) => r.data),
  });

  const { data, isLoading } = useQuery({
    queryKey: ["quotations", params],
    queryFn: () => quotationsApi.list(params).then((r) => r.data),
  });

  const quotations: any[] = data?.data ?? data ?? [];

  const sendMutation = useMutation({
    mutationFn: (id: string) => quotationsApi.send(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["quotations"] }),
  });

  const approveMutation = useMutation({
    mutationFn: (id: string) => quotationsApi.approve(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["quotations"] }),
  });

  const rejectMutation = useMutation({
    mutationFn: (id: string) => quotationsApi.reject(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["quotations"] }),
  });

  const convertMutation = useMutation({
    mutationFn: (id: string) => quotationsApi.convert(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["quotations"] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => quotationsApi.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["quotations"] }),
  });

  const stats = statsData ?? {};

  return (
    <div className="space-y-8 pb-10">
      {/* Header Section */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-foreground">Quotations</h1>
          <p className="text-sm font-medium text-muted-foreground mt-1">
            <span className="text-primary font-bold">{stats.total ?? 0}</span> quotations generated · 
            <span className="text-foreground font-bold ml-1">{fmt(Number(stats.totalValue ?? 0))}</span> in pipeline
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setSlideOver("new")}
            className="flex items-center gap-2 rounded-2xl bg-primary px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-primary/25 hover:bg-primary/90 hover:scale-[1.02] active:scale-[0.98] transition-all"
          >
            <Plus className="h-4 w-4" />
            New Quotation
          </button>
        </div>
      </div>

      {/* Stats Panel */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Pending Sent", value: stats.sentCount ?? 0, icon: Send, color: "text-blue-500", bg: "bg-blue-500/10" },
          { label: "Approved", value: stats.approvedCount ?? 0, icon: CheckCircle, color: "text-emerald-500", bg: "bg-emerald-500/10" },
          { label: "Rejected", value: stats.rejectedCount ?? 0, icon: XCircle, color: "text-rose-500", bg: "bg-rose-500/10" },
          { label: "Converted", value: stats.convertedCount ?? 0, icon: RefreshCw, color: "text-purple-500", bg: "bg-purple-500/10" },
        ].map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} className="relative overflow-hidden group rounded-3xl border bg-card p-6 shadow-sm hover:shadow-md transition-all">
            <div className={`absolute -right-2 -top-2 h-16 w-16 rounded-full ${bg} blur-2xl opacity-50 group-hover:opacity-100 transition-opacity`} />
            <div className="flex items-center justify-between relative z-10">
              <div className={`rounded-xl ${bg} p-2`}>
                <Icon className={`h-5 w-5 ${color}`} />
              </div>
              <p className={`text-2xl font-black tracking-tighter ${color}`}>{value}</p>
            </div>
            <p className="mt-4 text-xs font-bold uppercase tracking-widest text-muted-foreground opacity-60">{label}</p>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between bg-muted/30 p-2 rounded-2xl border">
        <div className="flex gap-1 overflow-x-auto whitespace-nowrap p-1">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setStatusFilter(f)}
              className={`rounded-xl px-4 py-1.5 text-xs font-bold transition-all ${
                statusFilter === f 
                  ? "bg-background text-foreground shadow-sm ring-1 ring-black/5" 
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              }`}
            >
              {f === "ALL" ? "All Versions" : f.charAt(0) + f.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:max-w-[300px] px-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/50" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Find quotation..."
            className="w-full rounded-xl border-none bg-background pl-10 pr-4 py-2 text-sm font-medium placeholder:text-muted-foreground/30 focus:ring-2 focus:ring-primary/20 transition-all shadow-inner"
          />
        </div>
      </div>

      {/* Quotations Grid */}
      <div className="grid gap-6 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
        {isLoading ? (
          Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-48 rounded-3xl bg-muted animate-pulse" />
          ))
        ) : quotations.length === 0 ? (
          <div className="col-span-full py-24 text-center">
            <div className="mx-auto h-20 w-20 bg-muted/30 rounded-full flex items-center justify-center mb-6">
              <FileText className="h-10 w-10 text-muted-foreground/30" />
            </div>
            <h3 className="text-xl font-black tracking-tighter mb-2">No Quotations Found</h3>
            <p className="text-sm text-muted-foreground font-medium max-w-[280px] mx-auto italic">
              {statusFilter !== "ALL" ? `No ${statusFilter.toLowerCase()} quotations match your filter.` : "Start by creating a new quotation for your leads."}
            </p>
          </div>
        ) : (
          quotations.map((q: any) => (
            <div key={q.id} className="group relative flex flex-col rounded-[2rem] border bg-card p-6 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 overflow-hidden">
              <div className="flex items-start justify-between mb-4">
                 <div className="flex flex-col">
                   <div className="flex items-center gap-2 mb-1">
                     <span className="font-mono text-[10px] font-black uppercase tracking-tighter bg-primary/5 text-primary px-2 py-0.5 rounded-full">
                       {q.quotationNumber}
                     </span>
                     <span className={`rounded-full px-2 py-0.5 text-[9px] font-black uppercase tracking-widest ${STATUS_COLORS[q.status] ?? ""}`}>
                        {q.status}
                     </span>
                   </div>
                   <h3 className="text-lg font-black tracking-tighter group-hover:text-primary transition-colors truncate max-w-[180px]">
                     {q.title}
                   </h3>
                 </div>
                 <div className="text-right flex flex-col items-end">
                    <p className="text-xl font-black tracking-tighter">{fmt(Number(q.total))}</p>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase opacity-60">Total Value</p>
                 </div>
              </div>

              <div className="mt-auto space-y-4 pt-4 border-t border-dashed">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                     <div className="h-7 w-7 rounded-lg bg-muted flex items-center justify-center text-[10px] font-black">
                       {getInitials(q.client?.companyName ?? "—")}
                     </div>
                     <span className="text-sm font-bold text-foreground/80 truncate max-w-[120px]">
                       {q.client?.companyName ?? "Unknown Client"}
                     </span>
                  </div>
                  <div className="flex flex-col items-end">
                    <p className="text-[10px] font-black text-muted-foreground/60 uppercase">Expires</p>
                    <p className="text-[11px] font-bold">
                       {q.validUntil ? format(new Date(q.validUntil), "dd MMM yyyy") : "No expiry"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <Link
                    href={`/quotations/${q.id}`}
                    className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-muted/50 py-2.5 text-xs font-black uppercase tracking-widest hover:bg-muted transition-all"
                  >
                    <Eye className="h-3.5 w-3.5" /> Details
                  </Link>
                  
                  <div className="flex items-center gap-1.5 px-2 ml-auto">
                    {(q.status === "DRAFT" || q.status === "SENT") && (
                      <button
                        onClick={() => setSlideOver(q)}
                        className="rounded-xl p-2.5 bg-primary/5 text-primary hover:bg-primary hover:text-white transition-all shadow-sm"
                        title="Edit"
                      >
                        <FileText className="h-4 w-4" />
                      </button>
                    )}

                    {q.status === "DRAFT" && (
                      <button
                        onClick={() => sendMutation.mutate(q.id)}
                        disabled={sendMutation.isPending}
                        className="rounded-xl p-2.5 bg-blue-500/10 text-blue-600 hover:bg-blue-500 hover:text-white transition-all shadow-sm"
                        title="Send to Client"
                      >
                        <Send className="h-4 w-4" />
                      </button>
                    )}

                    {q.status === "SENT" && (
                      <button
                        onClick={() => approveMutation.mutate(q.id)}
                        disabled={approveMutation.isPending}
                        className="rounded-xl p-2.5 bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500 hover:text-white transition-all shadow-sm"
                        title="Approve"
                      >
                        <CheckCircle className="h-4 w-4" />
                      </button>
                    )}

                    {q.status === "APPROVED" && (
                      <button
                        onClick={() => convertMutation.mutate(q.id)}
                        disabled={convertMutation.isPending}
                        className="rounded-xl p-2.5 bg-purple-500/10 text-purple-600 hover:bg-purple-500 hover:text-white transition-all shadow-sm animate-pulse"
                        title="Generate Invoice"
                      >
                        <RefreshCw className="h-4 w-4" />
                      </button>
                    )}

                    {(q.status === "DRAFT" || q.status === "REJECTED" || q.status === "EXPIRED") && (
                      <button
                        onClick={() => confirm(`Permanently delete ${q.quotationNumber}?`) && deleteMutation.mutate(q.id)}
                        disabled={deleteMutation.isPending}
                        className="rounded-xl p-2.5 bg-rose-500/10 text-rose-500 hover:bg-rose-500 hover:text-white transition-all shadow-sm"
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {slideOver !== null && (
        <QuotationSlideOver editing={slideOver} onClose={() => setSlideOver(null)} />
      )}
    </div>
  );
}
