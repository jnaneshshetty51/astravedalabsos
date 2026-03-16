"use client";

import { useState, useEffect } from "react";
import { Plus, Search, ExternalLink, Building2, Pencil, Trash2, X } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { clientsApi } from "@/lib/api";
import Link from "next/link";

const STATUS_FILTERS = ["ALL", "ACTIVE", "INACTIVE", "CHURNED"] as const;

const statusMeta: Record<string, string> = {
  ACTIVE:   "badge badge-green",
  INACTIVE: "badge badge-gray",
  CHURNED:  "badge badge-red",
};

function fmtContract(val: number | string | null | undefined) {
  if (!val) return "—";
  const n = Number(val);
  if (n >= 100000) return `₹${(n / 100000).toFixed(1)}L/yr`;
  return `₹${n.toLocaleString("en-IN")}/yr`;
}

const EMPTY_FORM = {
  companyName: "",
  email: "",
  phone: "",
  address: "",
  city: "",
  country: "",
  website: "",
  contractValue: "",
  status: "ACTIVE",
  notes: "",
};
type FormData = typeof EMPTY_FORM;

function ClientModal({
  open,
  initial,
  onClose,
  onSave,
  isPending,
}: {
  open: boolean;
  initial: FormData | null;
  onClose: () => void;
  onSave: (data: FormData) => void;
  isPending: boolean;
}) {
  const [form, setForm] = useState<FormData>(initial ?? EMPTY_FORM);

  useEffect(() => {
    setForm(initial ?? EMPTY_FORM);
  }, [initial, open]);

  if (!open) return null;

  function set(key: keyof FormData, val: string) {
    setForm((p) => ({ ...p, [key]: val }));
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative z-10 w-full max-w-lg rounded-2xl border bg-card shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h2 className="font-semibold">{initial ? "Edit Client" : "Add Client"}</h2>
          <button onClick={onClose} className="rounded-lg p-1 hover:bg-muted">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="space-y-4 p-6">
          <div>
            <label className="mb-1 block text-sm font-medium">
              Company Name <span className="text-destructive">*</span>
            </label>
            <input
              value={form.companyName}
              onChange={(e) => set("companyName", e.target.value)}
              placeholder="Acme Corp"
              className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-sm font-medium">
                Email <span className="text-destructive">*</span>
              </label>
              <input
                value={form.email}
                onChange={(e) => set("email", e.target.value)}
                type="email"
                placeholder="contact@company.com"
                className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">
                Phone <span className="text-destructive">*</span>
              </label>
              <input
                value={form.phone}
                onChange={(e) => set("phone", e.target.value)}
                type="tel"
                placeholder="+91 98765 00000"
                className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Address</label>
            <input
              value={form.address}
              onChange={(e) => set("address", e.target.value)}
              placeholder="Street address"
              className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-sm font-medium">City</label>
              <input
                value={form.city}
                onChange={(e) => set("city", e.target.value)}
                placeholder="Mumbai"
                className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Country</label>
              <input
                value={form.country}
                onChange={(e) => set("country", e.target.value)}
                placeholder="India"
                className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-sm font-medium">Website</label>
              <input
                value={form.website}
                onChange={(e) => set("website", e.target.value)}
                placeholder="https://..."
                className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Contract Value (₹/yr)</label>
              <input
                value={form.contractValue}
                onChange={(e) => set("contractValue", e.target.value)}
                type="number"
                placeholder="960000"
                className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Status</label>
            <select
              value={form.status}
              onChange={(e) => set("status", e.target.value)}
              className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
              <option value="CHURNED">Churned</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Notes</label>
            <textarea
              value={form.notes}
              onChange={(e) => set("notes", e.target.value)}
              rows={3}
              placeholder="Any additional notes..."
              className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-none"
            />
          </div>
        </div>
        <div className="flex justify-end gap-2 border-t px-6 py-4">
          <button onClick={onClose} className="rounded-lg border px-4 py-2 text-sm hover:bg-muted">
            Cancel
          </button>
          <button
            onClick={() => onSave(form)}
            disabled={isPending || !form.companyName || !form.email || !form.phone}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-70"
          >
            {isPending ? "Saving…" : initial ? "Update Client" : "Add Client"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ClientsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<any | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  const params: Record<string, unknown> = {};
  if (debouncedSearch) params.search = debouncedSearch;
  if (statusFilter !== "ALL") params.status = statusFilter;

  const { data, isLoading } = useQuery({
    queryKey: ["clients", params],
    queryFn: () => clientsApi.list(params).then((r) => r.data),
  });

  const clients: any[] = data?.data ?? data ?? [];
  const total: number = data?.meta?.total ?? clients.length;

  const createMutation = useMutation({
    mutationFn: (formData: FormData) => {
      const payload: Record<string, unknown> = { ...(formData as any) };
      if ((formData as any).contractValue) payload.contractValue = Number((formData as any).contractValue);
      else delete payload.contractValue;
      return clientsApi.create(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["clients"] });
      setModalOpen(false);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, formData }: { id: string; formData: FormData }) => {
      const payload: Record<string, unknown> = { ...(formData as any) };
      if ((formData as any).contractValue) payload.contractValue = Number((formData as any).contractValue);
      else delete payload.contractValue;
      return clientsApi.update(id, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["clients"] });
      setModalOpen(false);
      setEditingClient(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => clientsApi.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["clients"] }),
  });

  function openAdd() {
    setEditingClient(null);
    setModalOpen(true);
  }

  function openEdit(client: any) {
    setEditingClient(client);
    setModalOpen(true);
  }

  function handleSave(formData: FormData) {
    if (editingClient) {
      updateMutation.mutate({ id: editingClient.id, formData });
    } else {
      createMutation.mutate(formData);
    }
  }

  function handleDelete(client: any) {
    if (!confirm(`Delete "${client.companyName}"? This cannot be undone.`)) return;
    deleteMutation.mutate(client.id);
  }

  const isMutating = createMutation.isPending || updateMutation.isPending;

  const initialForm: FormData | null = editingClient
    ? {
        companyName: editingClient.companyName ?? "",
        email: editingClient.email ?? "",
        phone: editingClient.phone ?? "",
        address: editingClient.address ?? "",
        city: editingClient.city ?? "",
        country: editingClient.country ?? "",
        website: editingClient.website ?? "",
        contractValue: editingClient.contractValue ? String(editingClient.contractValue) : "",
        status: editingClient.status ?? "ACTIVE",
        notes: editingClient.notes ?? "",
      }
    : null;

  return (
    <div className="space-y-6">
      <ClientModal
        open={modalOpen}
        initial={initialForm}
        onClose={() => {
          setModalOpen(false);
          setEditingClient(null);
        }}
        onSave={handleSave}
        isPending={isMutating}
      />

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Clients</h1>
          <p className="text-muted-foreground">
            {total} client{total !== 1 ? "s" : ""}
          </p>
        </div>
        <button
          onClick={openAdd}
          className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90"
        >
          <Plus className="h-4 w-4" /> Add Client
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search clients..."
            className="w-full rounded-lg border bg-background pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
        <div className="flex gap-1.5">
          {STATUS_FILTERS.map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                statusFilter === s
                  ? "bg-primary text-white border-primary"
                  : "bg-background text-muted-foreground hover:bg-muted"
              }`}
            >
              {s === "ALL" ? "All" : s.charAt(0) + s.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl border bg-card overflow-hidden shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
        <table className="w-full text-[13px]">
          <thead>
            <tr className="border-b bg-muted/30">
              {["Company","Email","Projects","Contract","Account Manager","Status",""].map((h) => (
                <th key={h} className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-[0.05em] text-muted-foreground/60 whitespace-nowrap">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/50">
            {isLoading &&
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>
                  {Array.from({ length: 7 }).map((_, j) => (
                    <td key={j} className="px-4 py-3">
                      <div className="h-3.5 shimmer rounded w-20" />
                    </td>
                  ))}
                </tr>
              ))}
            {!isLoading &&
              clients.map((client: any) => (
                <tr key={client.id} className="table-row-hover group">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary text-[11px] font-bold">
                        {client.companyName?.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-semibold text-foreground">{client.companyName}</p>
                        <p className="text-[11px] text-muted-foreground">{client.phone}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{client.email}</td>
                  <td className="px-4 py-3">
                    <span className="badge badge-purple">
                      {client._count?.projects ?? 0} projects
                    </span>
                  </td>
                  <td className="px-4 py-3 font-semibold text-foreground">
                    {fmtContract(client.contractValue)}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {client.accountManager?.name ?? <span className="text-muted-foreground/40">—</span>}
                  </td>
                  <td className="px-4 py-3">
                    <span className={statusMeta[client.status] ?? "badge badge-gray"}>
                      {client.status?.charAt(0) + client.status?.slice(1).toLowerCase()}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <Link
                        href={`/clients/${client.id}`}
                        className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-primary hover:bg-primary/10"
                      >
                        View <ExternalLink className="h-3 w-3" />
                      </Link>
                      <button
                        onClick={() => openEdit(client)}
                        className="rounded-md p-1.5 hover:bg-muted text-muted-foreground hover:text-foreground"
                        title="Edit"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(client)}
                        disabled={deleteMutation.isPending}
                        className="rounded-md p-1.5 hover:bg-destructive/10 text-muted-foreground hover:text-destructive disabled:opacity-50"
                        title="Delete"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
        {!isLoading && clients.length === 0 && (
          <div className="flex flex-col items-center justify-center py-14 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
              <Building2 className="h-5 w-5 text-muted-foreground/50" />
            </div>
            <p className="text-[14px] font-medium text-foreground/70">No clients yet</p>
            <p className="mt-1 text-[12px] text-muted-foreground">Add your first client to get started</p>
          </div>
        )}
      </div>
    </div>
  );
}
