"use client";

import { useState, useEffect } from "react";
import { Plus, Search, Calendar, Users, FolderKanban, X } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { projectsApi, clientsApi } from "@/lib/api";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import Link from "next/link";

const TYPE_META: Record<string, { label: string; cls: string }> = {
  WEB_DEVELOPMENT: { label: "Web Dev",      cls: "badge badge-blue" },
  MOBILE_APP:      { label: "Mobile App",   cls: "badge badge-purple" },
  BRANDING:        { label: "Branding",     cls: "badge badge-orange" },
  SEO:             { label: "SEO",          cls: "badge badge-green" },
  SOCIAL_MEDIA:    { label: "Social Media", cls: "badge badge-yellow" },
  CONSULTING:      { label: "Consulting",   cls: "badge badge-purple" },
  OTHER:           { label: "Other",        cls: "badge badge-gray" },
};

const STATUS_META: Record<string, { label: string; cls: string; bar: string }> = {
  PLANNING:    { label: "Planning",     cls: "badge badge-gray",   bar: "bg-muted-foreground/40" },
  IN_PROGRESS: { label: "In Progress", cls: "badge badge-blue",   bar: "bg-blue-500" },
  ON_HOLD:     { label: "On Hold",     cls: "badge badge-orange", bar: "bg-orange-400" },
  COMPLETED:   { label: "Completed",   cls: "badge badge-green",  bar: "bg-green-500" },
  CANCELLED:   { label: "Cancelled",   cls: "badge badge-red",    bar: "bg-red-400" },
};

const formSchema = z.object({
  name: z.string().min(2, "Name is required"),
  type: z.enum(["WEB_DEVELOPMENT", "MOBILE_APP", "BRANDING", "SEO", "SOCIAL_MEDIA", "CONSULTING", "OTHER"]),
  status: z.enum(["PLANNING", "IN_PROGRESS", "ON_HOLD", "COMPLETED", "CANCELLED"]),
  clientId: z.string().min(1, "Client is required"),
  budget: z.preprocess((val) => (val === "" ? undefined : Number(val)), z.number().min(0).optional()),
  currency: z.string().default("INR"),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  description: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-[13px] font-medium text-foreground">{label}</label>
      {children}
      {error && <p className="text-[11px] text-destructive">{error}</p>}
    </div>
  );
}

export default function ProjectsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      type: "WEB_DEVELOPMENT",
      status: "PLANNING",
      currency: "INR",
    },
  });

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  const params: Record<string, unknown> = {};
  if (typeFilter !== "ALL") params.type = typeFilter;
  if (statusFilter !== "ALL") params.status = statusFilter;

  const { data, isLoading } = useQuery({
    queryKey: ["projects", params],
    queryFn: () => projectsApi.list(params).then((r) => r.data),
  });

  const { data: clientsData } = useQuery({
    queryKey: ["clients"],
    queryFn: () => clientsApi.list().then((r) => r.data),
  });

  const createMutation = useMutation({
    mutationFn: (data: FormValues) => projectsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      setIsAddModalOpen(false);
      reset();
    },
  });

  const allProjects: any[] = data?.data ?? data ?? [];
  const clients = Array.isArray(clientsData) ? clientsData : (clientsData as any)?.data ?? [];

  const projects = debouncedSearch
    ? allProjects.filter(
        (p) =>
          p.name?.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
          p.client?.companyName?.toLowerCase().includes(debouncedSearch.toLowerCase()),
      )
    : allProjects;

  const total: number = data?.meta?.total ?? allProjects.length;

  const onSubmit = (data: FormValues) => {
    createMutation.mutate(data);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight">Projects</h1>
          <p className="text-[13px] text-muted-foreground mt-0.5">{total} project{total !== 1 ? "s" : ""} total</p>
        </div>
        <button
          onClick={() => setIsAddModalOpen(true)}
          className="flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-primary/90 transition-colors shadow-sm shadow-primary/20"
        >
          <Plus className="h-4 w-4" />
          New Project
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects or clients…"
            className="input-base w-full pl-8 pr-8"
          />
          {search && (
            <button onClick={() => setSearch("")} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="input-base min-w-[130px]"
        >
          <option value="ALL">All Types</option>
          <option value="WEB_DEVELOPMENT">Web Dev</option>
          <option value="MOBILE_APP">Mobile App</option>
          <option value="BRANDING">Branding</option>
          <option value="SEO">SEO</option>
          <option value="SOCIAL_MEDIA">Social Media</option>
          <option value="CONSULTING">Consulting</option>
          <option value="OTHER">Other</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="input-base min-w-[130px]"
        >
          <option value="ALL">All Statuses</option>
          <option value="PLANNING">Planning</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="ON_HOLD">On Hold</option>
          <option value="COMPLETED">Completed</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="card-hover p-5">
              <div className="h-5 w-16 shimmer rounded-md mb-3" />
              <div className="h-5 w-44 shimmer rounded mb-1.5" />
              <div className="h-3.5 w-28 shimmer rounded mb-5" />
              <div className="h-1.5 w-full shimmer rounded-full mb-4" />
              <div className="flex justify-between">
                <div className="h-3 w-20 shimmer rounded" />
                <div className="h-3 w-24 shimmer rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {projects.map((project: any) => {
            const memberCount = project._count?.members ?? 0;
            const progress = project.completionPercentage ?? 0;
            const typeMeta = TYPE_META[project.type];
            const statusMeta = STATUS_META[project.status];
            const deadline = project.endDate
              ? new Date(project.endDate).toLocaleDateString("en-IN", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })
              : "Ongoing";

            return (
              <Link
                key={project.id}
                href={`/projects/${project.id}`}
                className="card-hover p-5 cursor-pointer block"
              >
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="min-w-0">
                    <span className={typeMeta?.cls ?? "badge badge-gray"}>
                      {typeMeta?.label ?? project.type?.replace(/_/g, " ")}
                    </span>
                    <h3 className="mt-2 text-[14px] font-semibold leading-tight truncate">{project.name}</h3>
                    <p className="text-[12px] text-muted-foreground mt-0.5 truncate">{project.client?.companyName ?? "—"}</p>
                  </div>
                  <span className={`shrink-0 ${statusMeta?.cls ?? "badge badge-gray"}`}>
                    {statusMeta?.label ?? project.status?.replace(/_/g, " ")}
                  </span>
                </div>

                <div className="mb-4">
                  <div className="mb-1.5 flex items-center justify-between text-[11px]">
                    <span className="text-muted-foreground">Progress</span>
                    <span className="font-semibold tabular-nums">{progress}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${statusMeta?.bar ?? "bg-primary"}`}
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Users className="h-3 w-3" />
                    {memberCount} member{memberCount !== 1 ? "s" : ""}
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    {deadline}
                  </span>
                </div>
              </Link>
            );
          })}

          {projects.length === 0 && (
            <div className="col-span-3 py-16 text-center">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-muted mb-3">
                <FolderKanban className="h-5 w-5 text-muted-foreground/60" />
              </div>
              <p className="text-[14px] font-medium text-foreground">No projects found</p>
              <p className="text-[13px] text-muted-foreground mt-1">Create your first project to get started.</p>
            </div>
          )}
        </div>
      )}

      {/* Add Project Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="animate-scale-in bg-card w-full max-w-lg rounded-xl border shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b">
              <h2 className="text-[15px] font-semibold">New Project</h2>
              <button onClick={() => { setIsAddModalOpen(false); reset(); }} className="text-muted-foreground hover:text-foreground transition-colors">
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
              <Field label="Project Name *" error={errors.name?.message}>
                <input {...register("name")} className="input-base w-full" placeholder="e.g. Website Redesign" />
              </Field>

              <div className="grid grid-cols-2 gap-3">
                <Field label="Type">
                  <select {...register("type")} className="input-base w-full">
                    <option value="WEB_DEVELOPMENT">Web Dev</option>
                    <option value="MOBILE_APP">Mobile App</option>
                    <option value="BRANDING">Branding</option>
                    <option value="SEO">SEO</option>
                    <option value="SOCIAL_MEDIA">Social Media</option>
                    <option value="CONSULTING">Consulting</option>
                    <option value="OTHER">Other</option>
                  </select>
                </Field>
                <Field label="Status">
                  <select {...register("status")} className="input-base w-full">
                    <option value="PLANNING">Planning</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="ON_HOLD">On Hold</option>
                    <option value="COMPLETED">Completed</option>
                    <option value="CANCELLED">Cancelled</option>
                  </select>
                </Field>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Field label="Client *" error={errors.clientId?.message}>
                  <select {...register("clientId")} className="input-base w-full">
                    <option value="">Select Client</option>
                    {clients.map((c: any) => (
                      <option key={c.id} value={c.id}>{c.name || c.companyName}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Budget">
                  <div className="flex">
                    <select {...register("currency")} className="input-base rounded-r-none border-r-0 w-16 shrink-0">
                      <option value="INR">₹</option>
                      <option value="USD">$</option>
                    </select>
                    <input type="number" {...register("budget")} className="input-base w-full rounded-l-none" placeholder="Amount" />
                  </div>
                </Field>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Field label="Start Date">
                  <input type="date" {...register("startDate")} className="input-base w-full" />
                </Field>
                <Field label="End Date">
                  <input type="date" {...register("endDate")} className="input-base w-full" />
                </Field>
              </div>

              <Field label="Description">
                <textarea {...register("description")} rows={3} className="input-base w-full resize-none" placeholder="Brief description of the project…" />
              </Field>

              <div className="flex gap-2 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => { setIsAddModalOpen(false); reset(); }}
                  className="rounded-lg border px-4 py-2 text-[13px] font-medium hover:bg-muted transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="rounded-lg bg-primary px-4 py-2 text-[13px] font-semibold text-white hover:bg-primary/90 disabled:opacity-50 transition-colors shadow-sm shadow-primary/20"
                >
                  {createMutation.isPending ? "Creating…" : "Create Project"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
