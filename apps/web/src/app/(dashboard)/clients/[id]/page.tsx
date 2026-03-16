"use client";

import { useState } from "react";
import {
  Building2,
  Mail,
  Phone,
  Globe,
  ArrowLeft,
  ExternalLink,
  MapPin,
  Plus,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { clientsApi } from "@/lib/api";
import { format } from "date-fns";

const TABS = ["Overview", "Projects", "Invoices"];

const statusColor: Record<string, string> = {
  ACTIVE: "bg-green-100 text-green-700",
  INACTIVE: "bg-slate-100 text-slate-600",
  CHURNED: "bg-red-100 text-red-700",
};

const invoiceStatusColor: Record<string, string> = {
  PAID: "bg-green-100 text-green-700",
  SENT: "bg-blue-100 text-blue-700",
  DRAFT: "bg-slate-100 text-slate-600",
  OVERDUE: "bg-red-100 text-red-700",
  CANCELLED: "bg-slate-100 text-slate-600",
};

const projectStatusColor: Record<string, string> = {
  PLANNING: "bg-slate-100 text-slate-600",
  DEVELOPMENT: "bg-blue-100 text-blue-700",
  REVIEW: "bg-yellow-100 text-yellow-700",
  LIVE: "bg-green-100 text-green-700",
  MAINTENANCE: "bg-purple-100 text-purple-700",
  ON_HOLD: "bg-orange-100 text-orange-700",
  CANCELLED: "bg-red-100 text-red-700",
};

function fmtContract(val: number | string | null | undefined) {
  if (!val) return "—";
  const n = Number(val);
  if (n >= 100000) return `₹${(n / 100000).toFixed(1)}L/yr`;
  return `₹${n.toLocaleString("en-IN")}/yr`;
}

function fmtDate(d: string | null | undefined) {
  if (!d) return "—";
  try {
    return format(new Date(d), "dd MMM yyyy");
  } catch {
    return "—";
  }
}

function fmtMoney(val: number | string | null | undefined) {
  if (!val) return "—";
  const n = Number(val);
  return `₹${n.toLocaleString("en-IN")}`;
}

const EMPTY_CONTACT = { firstName: "", lastName: "", email: "", phone: "", position: "" };

export default function ClientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("Overview");
  const [showAddContact, setShowAddContact] = useState(false);
  const [contactForm, setContactForm] = useState(EMPTY_CONTACT);

  const { data: client, isLoading } = useQuery({
    queryKey: ["clients", id],
    queryFn: () => clientsApi.get(id).then((r) => r.data),
    enabled: !!id,
  });

  const addContactMutation = useMutation({
    mutationFn: (data: unknown) => clientsApi.addContact(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["clients", id] });
      setShowAddContact(false);
      setContactForm(EMPTY_CONTACT);
    },
  });

  const removeContactMutation = useMutation({
    mutationFn: (contactId: string) => clientsApi.removeContact(id, contactId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["clients", id] }),
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Link href="/clients" className="rounded-lg p-1.5 hover:bg-muted">
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="h-8 w-48 bg-muted animate-pulse rounded" />
        </div>
        <div className="grid gap-4 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="rounded-xl border bg-card p-4 h-20 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (!client) {
    return (
      <div className="flex h-64 items-center justify-center text-muted-foreground">
        <div className="text-center">
          <Building2 className="mx-auto h-8 w-8 mb-2 opacity-40" />
          <p>Client not found.</p>
          <Link href="/clients" className="mt-2 inline-block text-sm text-primary hover:underline">
            Back to Clients
          </Link>
        </div>
      </div>
    );
  }

  const contacts: any[] = client.contacts ?? [];
  const projects: any[] = client.projects ?? [];
  const invoices: any[] = client.invoices ?? [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link href="/clients" className="rounded-lg p-1.5 hover:bg-muted">
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">{client.companyName}</h1>
          <p className="text-muted-foreground text-sm">
            Account Manager: {client.accountManager?.name ?? "Unassigned"}
          </p>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-sm font-medium ${
            statusColor[client.status] ?? "bg-muted text-muted-foreground"
          }`}
        >
          {client.status}
        </span>
      </div>

      {/* Info cards */}
      <div className="grid gap-4 sm:grid-cols-4">
        {[
          { label: "Contract Value", value: fmtContract(client.contractValue), icon: Building2 },
          { label: "Email", value: client.email, icon: Mail },
          { label: "Phone", value: client.phone, icon: Phone },
          { label: "Website", value: client.website ?? "—", icon: Globe },
        ].map((item) => (
          <div key={item.label} className="rounded-xl border bg-card p-4">
            <p className="text-xs text-muted-foreground">{item.label}</p>
            <div className="mt-1 flex items-center gap-1.5">
              <item.icon className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <p className="text-sm font-medium truncate">{item.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="border-b flex gap-0">
        {TABS.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              activeTab === tab
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {tab}
            {tab === "Projects" && projects.length > 0 && (
              <span className="ml-1.5 rounded-full bg-muted px-1.5 py-0.5 text-xs">
                {projects.length}
              </span>
            )}
            {tab === "Invoices" && invoices.length > 0 && (
              <span className="ml-1.5 rounded-full bg-muted px-1.5 py-0.5 text-xs">
                {invoices.length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Overview tab */}
      {activeTab === "Overview" && (
        <div className="grid gap-4 lg:grid-cols-2">
          {/* Contact Persons */}
          <div className="rounded-xl border bg-card p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-semibold">Contact Persons</h3>
              <button
                onClick={() => setShowAddContact((v) => !v)}
                className="flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs hover:bg-muted"
              >
                <Plus className="h-3 w-3" /> Add
              </button>
            </div>

            {showAddContact && (
              <div className="mb-3 rounded-lg border bg-muted/30 p-3 space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={contactForm.firstName}
                    onChange={(e) => setContactForm((p) => ({ ...p, firstName: e.target.value }))}
                    placeholder="First name *"
                    className="rounded-md border bg-background px-2 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                  <input
                    value={contactForm.lastName}
                    onChange={(e) => setContactForm((p) => ({ ...p, lastName: e.target.value }))}
                    placeholder="Last name *"
                    className="rounded-md border bg-background px-2 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={contactForm.email}
                    onChange={(e) => setContactForm((p) => ({ ...p, email: e.target.value }))}
                    placeholder="Email"
                    className="rounded-md border bg-background px-2 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                  <input
                    value={contactForm.phone}
                    onChange={(e) => setContactForm((p) => ({ ...p, phone: e.target.value }))}
                    placeholder="Phone"
                    className="rounded-md border bg-background px-2 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
                <input
                  value={contactForm.position}
                  onChange={(e) => setContactForm((p) => ({ ...p, position: e.target.value }))}
                  placeholder="Position / Designation"
                  className="w-full rounded-md border bg-background px-2 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                />
                <div className="flex justify-end gap-1.5">
                  <button
                    onClick={() => setShowAddContact(false)}
                    className="rounded-md border px-2.5 py-1 text-xs hover:bg-muted"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => addContactMutation.mutate(contactForm)}
                    disabled={
                      addContactMutation.isPending ||
                      !contactForm.firstName ||
                      !contactForm.lastName
                    }
                    className="rounded-md bg-primary px-2.5 py-1 text-xs text-white disabled:opacity-70"
                  >
                    {addContactMutation.isPending ? "Adding…" : "Add Contact"}
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-2">
              {contacts.length === 0 && (
                <p className="py-6 text-center text-xs text-muted-foreground">No contacts yet.</p>
              )}
              {contacts.map((c: any) => (
                <div key={c.id} className="flex items-center gap-3 rounded-lg border p-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                    {c.name?.[0]?.toUpperCase() ?? "?"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">
                      {c.name}
                      {c.isPrimary && (
                        <span className="ml-1.5 rounded-full bg-primary/10 px-1.5 py-0.5 text-xs text-primary">
                          Primary
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {[c.designation, c.email].filter(Boolean).join(" · ")}
                    </p>
                    {c.phone && (
                      <p className="text-xs text-muted-foreground">{c.phone}</p>
                    )}
                  </div>
                  <button
                    onClick={() => removeContactMutation.mutate(c.id)}
                    disabled={removeContactMutation.isPending}
                    className="rounded-md p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Contract + Address + Notes */}
          <div className="space-y-4">
            <div className="rounded-xl border bg-card p-5">
              <h3 className="mb-3 font-semibold">Contract Details</h3>
              <div className="space-y-2.5">
                {[
                  { label: "Contract Value", value: fmtContract(client.contractValue) },
                  { label: "Contract Start", value: fmtDate(client.contractStartDate) },
                  { label: "Renewal Date", value: fmtDate(client.contractRenewalDate) },
                ].map((item) => (
                  <div key={item.label} className="flex justify-between text-sm">
                    <span className="text-muted-foreground">{item.label}</span>
                    <span className="font-medium">{item.value}</span>
                  </div>
                ))}
              </div>
            </div>

            {(client.address || client.city || client.country) && (
              <div className="rounded-xl border bg-card p-5">
                <h3 className="mb-3 font-semibold">Address</h3>
                <div className="flex items-start gap-2 text-sm text-muted-foreground">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
                  <p>{[client.address, client.city, client.country].filter(Boolean).join(", ")}</p>
                </div>
              </div>
            )}

            {client.notes && (
              <div className="rounded-xl border bg-card p-5">
                <h3 className="mb-2 font-semibold">Notes</h3>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">{client.notes}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Projects tab */}
      {activeTab === "Projects" && (
        <div className="space-y-3">
          {projects.length === 0 && (
            <div className="rounded-xl border bg-card py-12 text-center text-muted-foreground">
              No projects for this client yet.
            </div>
          )}
          {projects.map((p: any) => (
            <Link
              key={p.id}
              href={`/projects/${p.id}`}
              className="flex items-center gap-4 rounded-xl border bg-card p-4 hover:shadow-md transition-shadow"
            >
              <div className="flex-1">
                <div className="mb-1 flex items-center gap-2">
                  <p className="font-medium">{p.name}</p>
                  <span
                    className={`rounded-md px-2 py-0.5 text-xs font-medium ${
                      projectStatusColor[p.status] ?? "bg-muted text-muted-foreground"
                    }`}
                  >
                    {p.status?.replace(/_/g, " ")}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">{p.type?.replace(/_/g, " ")}</p>
                <div className="mt-2 h-1.5 w-48 rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{ width: `${Math.min(p.completionPercentage ?? 0, 100)}%` }}
                  />
                </div>
              </div>
              <div className="text-right">
                <span className="text-sm font-semibold">{p.completionPercentage ?? 0}%</span>
                <p className="text-xs text-muted-foreground">complete</p>
              </div>
              <ExternalLink className="h-4 w-4 shrink-0 text-muted-foreground" />
            </Link>
          ))}
        </div>
      )}

      {/* Invoices tab */}
      {activeTab === "Invoices" && (
        <div className="rounded-xl border bg-card overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b bg-muted/50 text-sm text-muted-foreground">
                <th className="px-4 py-3 text-left font-medium">Invoice #</th>
                <th className="px-4 py-3 text-right font-medium">Amount</th>
                <th className="px-4 py-3 text-left font-medium">Status</th>
                <th className="px-4 py-3 text-left font-medium">Due Date</th>
                <th className="px-4 py-3 text-left font-medium">Created</th>
              </tr>
            </thead>
            <tbody>
              {invoices.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-muted-foreground">
                    No invoices for this client yet.
                  </td>
                </tr>
              )}
              {invoices.map((inv: any) => (
                <tr key={inv.id} className="border-b last:border-0 hover:bg-muted/50">
                  <td className="px-4 py-3 font-mono text-sm">
                    {inv.invoiceNumber ?? inv.number ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-right text-sm font-semibold">
                    {fmtMoney(inv.total ?? inv.amount)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        invoiceStatusColor[inv.status] ?? "bg-muted text-muted-foreground"
                      }`}
                    >
                      {inv.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-muted-foreground">
                    {fmtDate(inv.dueDate)}
                  </td>
                  <td className="px-4 py-3 text-sm text-muted-foreground">
                    {fmtDate(inv.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
