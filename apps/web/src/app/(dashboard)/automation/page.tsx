"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { automationApi } from "@/lib/api";
import { formatDistanceToNow } from "date-fns";
import {
  Plus,
  Zap,
  Play,
  Pencil,
  Trash2,
  X,
  ChevronUp,
  ChevronDown,
  Loader2,
} from "lucide-react";

// ─── Constants ────────────────────────────────────────────────────────────────

const TRIGGER_LABELS: Record<string, string> = {
  NEW_LEAD: "New Lead Arrives",
  LEAD_STATUS_CHANGE: "Lead Status Changes",
  DEAL_STAGE_CHANGE: "Deal Stage Changes",
  PROJECT_CREATED: "Project Created",
  TASK_COMPLETED: "Task Completed",
  INVOICE_PAID: "Invoice Paid",
  MANUAL: "Manual Trigger",
};

const TRIGGER_OPTIONS = Object.entries(TRIGGER_LABELS);

const STATUS_OPTIONS = [
  { value: "DRAFT", label: "Draft" },
  { value: "ACTIVE", label: "Active" },
  { value: "INACTIVE", label: "Inactive" },
];

const STATUS_COLORS: Record<string, string> = {
  ACTIVE: "bg-green-100 text-green-700",
  INACTIVE: "bg-muted text-muted-foreground",
  DRAFT: "bg-yellow-100 text-yellow-700",
};

// ─── Action type registry ─────────────────────────────────────────────────────

interface ConfigField {
  key: string;
  label: string;
  type: "text" | "textarea" | "number" | "select";
  options?: string[];
  placeholder?: string;
}

interface ActionDef {
  label: string;
  fields: ConfigField[];
}

const ACTION_REGISTRY: Record<string, ActionDef> = {
  SEND_EMAIL: {
    label: "Send Email",
    fields: [
      { key: "to", label: "To (email)", type: "text", placeholder: "client@example.com" },
      { key: "subject", label: "Subject", type: "text", placeholder: "Follow-up from Astraveda Labs" },
      { key: "body", label: "Message Body", type: "textarea", placeholder: "Hi {{name}}, ..." },
    ],
  },
  SEND_WHATSAPP: {
    label: "Send WhatsApp",
    fields: [
      { key: "to", label: "To (phone with country code)", type: "text", placeholder: "919876543210" },
      { key: "message", label: "Message", type: "textarea", placeholder: "Hi {{name}}, ..." },
    ],
  },
  SEND_SLACK_NOTIFICATION: {
    label: "Notify Slack",
    fields: [
      { key: "message", label: "Message", type: "textarea", placeholder: "New lead: {{name}}" },
    ],
  },
  ASSIGN_TO_USER: {
    label: "Assign to User",
    fields: [
      { key: "userId", label: "User ID", type: "text", placeholder: "Enter user ID" },
    ],
  },
  UPDATE_LEAD_STATUS: {
    label: "Update Lead Status",
    fields: [
      { key: "status", label: "New Status", type: "select", options: ["NEW", "CONTACTED", "QUALIFIED", "PROPOSAL_SENT", "CONVERTED", "LOST"] },
    ],
  },
  UPDATE_DEAL_STAGE: {
    label: "Update Deal Stage",
    fields: [
      { key: "stage", label: "New Stage", type: "select", options: ["PROSPECT", "QUALIFIED", "PROPOSAL", "NEGOTIATION", "CLOSED_WON", "CLOSED_LOST"] },
    ],
  },
  CREATE_TASK: {
    label: "Create Task",
    fields: [
      { key: "title", label: "Task Title", type: "text", placeholder: "Follow up with client" },
      { key: "priority", label: "Priority", type: "select", options: ["LOW", "MEDIUM", "HIGH", "URGENT"] },
    ],
  },
  ADD_NOTE: {
    label: "Add Note",
    fields: [
      { key: "content", label: "Note Content", type: "textarea", placeholder: "Auto-generated note: ..." },
    ],
  },
  DELAY: {
    label: "Wait / Delay",
    fields: [
      { key: "hours", label: "Wait (hours)", type: "number", placeholder: "24" },
    ],
  },
  SEND_NOTIFICATION: {
    label: "In-app Notification",
    fields: [
      { key: "message", label: "Notification Message", type: "text", placeholder: "Lead {{name}} requires attention" },
    ],
  },
  WEBHOOK_CALL: {
    label: "Call Webhook",
    fields: [
      { key: "url", label: "URL", type: "text", placeholder: "https://hooks.example.com/notify" },
      { key: "method", label: "HTTP Method", type: "select", options: ["GET", "POST", "PATCH"] },
    ],
  },
};

const ACTION_OPTIONS = Object.entries(ACTION_REGISTRY).map(([key, def]) => ({ key, label: def.label }));

// ─── Types ────────────────────────────────────────────────────────────────────

interface AutomationStep {
  action: string;
  config: Record<string, string>;
  order?: number;
}

interface Automation {
  id: string;
  name: string;
  description?: string;
  trigger: string;
  status: string;
  runCount: number;
  lastRunAt: string | null;
  steps?: AutomationStep[];
  _count?: { steps: number };
}

// ─── Step row component ───────────────────────────────────────────────────────

function StepRow({
  step,
  index,
  total,
  onChange,
  onRemove,
  onMoveUp,
  onMoveDown,
}: {
  step: AutomationStep;
  index: number;
  total: number;
  onChange: (updated: AutomationStep) => void;
  onRemove: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
}) {
  const actionDef = ACTION_REGISTRY[step.action];
  const fields: ConfigField[] = actionDef?.fields ?? [];

  return (
    <div className="rounded-lg border bg-muted/20 p-3 space-y-2">
      <div className="flex items-center gap-2">
        {/* Step number */}
        <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
          {index + 1}
        </span>

        {/* Action select */}
        <select
          value={step.action}
          onChange={(e) => onChange({ ...step, action: e.target.value, config: {} })}
          className="flex-1 rounded-md border bg-background px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
        >
          <option value="">— Select action —</option>
          {ACTION_OPTIONS.map(({ key, label }) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>

        {/* Reorder */}
        <div className="flex flex-col gap-0.5">
          <button
            type="button"
            onClick={onMoveUp}
            disabled={index === 0}
            className="rounded p-0.5 hover:bg-muted disabled:opacity-30"
          >
            <ChevronUp className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={onMoveDown}
            disabled={index === total - 1}
            className="rounded p-0.5 hover:bg-muted disabled:opacity-30"
          >
            <ChevronDown className="h-3 w-3" />
          </button>
        </div>

        {/* Remove */}
        <button
          type="button"
          onClick={onRemove}
          className="rounded p-1 hover:bg-destructive/10 hover:text-destructive"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Dynamic config fields */}
      {fields.length > 0 && (
        <div className="grid gap-2 pl-7">
          {fields.map((f) => (
            <div key={f.key}>
              <label className="block text-xs text-muted-foreground mb-0.5">{f.label}</label>
              {f.type === "textarea" ? (
                <textarea
                  rows={2}
                  value={(step.config[f.key] as string) ?? ""}
                  onChange={(e) =>
                    onChange({ ...step, config: { ...step.config, [f.key]: e.target.value } })
                  }
                  placeholder={f.placeholder}
                  className="w-full rounded-md border bg-background px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none"
                />
              ) : f.type === "select" ? (
                <select
                  value={(step.config[f.key] as string) ?? ""}
                  onChange={(e) =>
                    onChange({ ...step, config: { ...step.config, [f.key]: e.target.value } })
                  }
                  className="w-full rounded-md border bg-background px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                >
                  <option value="">— Select —</option>
                  {f.options?.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              ) : (
                <input
                  type={f.type}
                  value={(step.config[f.key] as string) ?? ""}
                  onChange={(e) =>
                    onChange({ ...step, config: { ...step.config, [f.key]: e.target.value } })
                  }
                  placeholder={f.placeholder}
                  className="w-full rounded-md border bg-background px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Slide-over panel ─────────────────────────────────────────────────────────

function AutomationSlideOver({
  editing,
  onClose,
}: {
  editing: Automation | "new";
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const isNew = editing === "new";
  const initial = isNew ? null : (editing as Automation);

  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [trigger, setTrigger] = useState(initial?.trigger ?? "");
  const [status, setStatus] = useState(initial?.status ?? "DRAFT");
  const [steps, setSteps] = useState<AutomationStep[]>(
    initial?.steps?.map((s) => ({ action: s.action, config: s.config ?? {} })) ?? [],
  );
  const [error, setError] = useState("");

  const createMutation = useMutation({
    mutationFn: (data: unknown) => automationApi.create(data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["automations"] }); onClose(); },
    onError: (e: any) => setError(e?.response?.data?.message ?? "Failed to create automation"),
  });

  const updateMutation = useMutation({
    mutationFn: (data: unknown) => automationApi.update(initial!.id, data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["automations"] }); onClose(); },
    onError: (e: any) => setError(e?.response?.data?.message ?? "Failed to update automation"),
  });

  const isPending = createMutation.isPending || updateMutation.isPending;

  const handleSubmit = () => {
    setError("");
    if (!name.trim()) { setError("Name is required"); return; }
    if (!trigger) { setError("Please select a trigger"); return; }
    const payload = {
      name: name.trim(),
      description: description.trim() || undefined,
      trigger,
      status,
      steps: steps.map((s, i) => ({ action: s.action, config: s.config, order: i })),
    };
    if (isNew) createMutation.mutate(payload);
    else updateMutation.mutate(payload);
  };

  const addStep = () => setSteps((prev) => [...prev, { action: "", config: {} }]);

  const updateStep = (i: number, updated: AutomationStep) =>
    setSteps((prev) => prev.map((s, idx) => (idx === i ? updated : s)));

  const removeStep = (i: number) =>
    setSteps((prev) => prev.filter((_, idx) => idx !== i));

  const moveStep = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= steps.length) return;
    const next = [...steps];
    [next[i], next[j]] = [next[j], next[i]];
    setSteps(next);
  };

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm" onClick={onClose} />

      {/* Panel */}
      <div className="fixed right-0 top-0 z-50 h-full w-full max-w-lg bg-background border-l shadow-2xl flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b px-6 py-4 flex-shrink-0">
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-primary" />
            <p className="font-semibold">{isNew ? "New Automation" : "Edit Automation"}</p>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 hover:bg-muted">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {/* Name */}
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              Name <span className="text-destructive">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Welcome new leads via WhatsApp"
              className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What does this automation do?"
              className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none"
            />
          </div>

          {/* Trigger */}
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              Trigger <span className="text-destructive">*</span>
            </label>
            <select
              value={trigger}
              onChange={(e) => setTrigger(e.target.value)}
              className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
            >
              <option value="">— Select trigger —</option>
              {TRIGGER_OPTIONS.map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </div>

          {/* Status */}
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">Status</label>
            <div className="flex gap-2">
              {STATUS_OPTIONS.map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setStatus(value)}
                  className={`flex-1 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    status === value
                      ? "border-primary bg-primary/5 text-primary"
                      : "hover:bg-muted"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Steps */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium text-muted-foreground">
                Steps ({steps.length})
              </label>
              <button
                type="button"
                onClick={addStep}
                className="flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium hover:bg-muted"
              >
                <Plus className="h-3 w-3" /> Add Step
              </button>
            </div>

            {steps.length === 0 && (
              <div className="rounded-lg border border-dashed p-6 text-center text-xs text-muted-foreground">
                No steps yet. Add at least one action for this automation to execute.
              </div>
            )}

            <div className="space-y-2">
              {steps.map((step, i) => (
                <StepRow
                  key={i}
                  step={step}
                  index={i}
                  total={steps.length}
                  onChange={(updated) => updateStep(i, updated)}
                  onRemove={() => removeStep(i)}
                  onMoveUp={() => moveStep(i, -1)}
                  onMoveDown={() => moveStep(i, 1)}
                />
              ))}
            </div>
          </div>

          {error && (
            <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>
          )}
        </div>

        {/* Footer */}
        <div className="flex gap-2 border-t px-6 py-4 flex-shrink-0">
          <button
            onClick={onClose}
            className="flex-1 rounded-lg border px-4 py-2 text-sm font-medium hover:bg-muted"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={isPending}
            className="flex-1 flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
          >
            {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {isNew ? "Create Automation" : "Save Changes"}
          </button>
        </div>
      </div>
    </>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

const STATUS_FILTERS = ["ALL", "ACTIVE", "DRAFT", "INACTIVE"] as const;
type StatusFilter = (typeof STATUS_FILTERS)[number];

export default function AutomationPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [slideOver, setSlideOver] = useState<Automation | "new" | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["automations"],
    queryFn: () => automationApi.list().then((r) => r.data),
  });

  const toggleMutation = useMutation({
    mutationFn: (id: string) => automationApi.toggle(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["automations"] }),
  });

  const triggerMutation = useMutation({
    mutationFn: (id: string) => automationApi.trigger(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["automations"] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => automationApi.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["automations"] }),
  });

  const allAutomations: Automation[] = data ?? [];
  const activeCount = allAutomations.filter((a) => a.status === "ACTIVE").length;
  const totalRuns = allAutomations.reduce((s, a) => s + (a.runCount ?? 0), 0);

  const filtered =
    statusFilter === "ALL"
      ? allAutomations
      : allAutomations.filter((a) => a.status === statusFilter);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Automation Engine</h1>
          <p className="text-muted-foreground">
            {activeCount} active automation{activeCount !== 1 ? "s" : ""} · {totalRuns} total runs
          </p>
        </div>
        <button
          onClick={() => setSlideOver("new")}
          className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90"
        >
          <Plus className="h-4 w-4" />
          New Automation
        </button>
      </div>

      {/* Status filter tabs */}
      <div className="flex gap-1 rounded-lg border bg-muted/30 p-1 w-fit">
        {STATUS_FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setStatusFilter(f)}
            className={`rounded-md px-4 py-1.5 text-xs font-medium transition-colors ${
              statusFilter === f
                ? "bg-background shadow-sm text-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {f === "ALL" ? `All (${allAutomations.length})` : f.charAt(0) + f.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="grid gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="rounded-xl border bg-card p-5 h-32 animate-pulse" />
          ))}
        </div>
      )}

      {/* Empty state */}
      {!isLoading && filtered.length === 0 && (
        <div className="rounded-xl border bg-card p-12 text-center text-muted-foreground">
          <Zap className="mx-auto h-8 w-8 mb-2 opacity-40" />
          {allAutomations.length === 0 ? (
            <p>No automations yet. Create your first automation to get started.</p>
          ) : (
            <p>No {statusFilter.toLowerCase()} automations.</p>
          )}
        </div>
      )}

      {/* Cards */}
      {!isLoading && (
        <div className="grid gap-4">
          {filtered.map((auto) => {
            const isActive = auto.status === "ACTIVE";
            const steps = auto.steps ?? [];
            const stepCount = steps.length || auto._count?.steps || 0;

            return (
              <div key={auto.id} className="rounded-xl border bg-card p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className={`mt-0.5 rounded-lg p-2 ${isActive ? "bg-primary/10" : "bg-muted"}`}>
                      <Zap className={`h-4 w-4 ${isActive ? "text-primary" : "text-muted-foreground"}`} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-semibold">{auto.name}</p>
                        <span className={`rounded-md px-1.5 py-0.5 text-xs font-medium ${STATUS_COLORS[auto.status] ?? "bg-muted text-muted-foreground"}`}>
                          {auto.status}
                        </span>
                      </div>
                      {auto.description && (
                        <p className="text-xs text-muted-foreground mt-0.5">{auto.description}</p>
                      )}
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Trigger:{" "}
                        <span className="font-medium text-foreground">
                          {TRIGGER_LABELS[auto.trigger] ?? auto.trigger}
                        </span>
                      </p>
                      {steps.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {steps.map((step, i) => (
                            <span key={i} className="rounded-md bg-muted px-2 py-0.5 text-xs">
                              {i + 1}. {ACTION_REGISTRY[step.action]?.label ?? step.action}
                            </span>
                          ))}
                        </div>
                      )}
                      {stepCount > 0 && steps.length === 0 && (
                        <p className="mt-1 text-xs text-muted-foreground">{stepCount} step{stepCount !== 1 ? "s" : ""}</p>
                      )}
                    </div>
                  </div>

                  {/* Toggle */}
                  <div className="flex flex-col items-end gap-2 flex-shrink-0">
                    <button
                      onClick={() => toggleMutation.mutate(auto.id)}
                      disabled={toggleMutation.isPending}
                      className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                        isActive ? "bg-primary" : "bg-muted-foreground/30"
                      }`}
                    >
                      <span
                        className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform ${
                          isActive ? "translate-x-[18px]" : "translate-x-0.5"
                        }`}
                      />
                    </button>
                    <span className={`text-xs font-medium ${isActive ? "text-green-600" : "text-muted-foreground"}`}>
                      {isActive ? "ACTIVE" : auto.status === "DRAFT" ? "DRAFT" : "INACTIVE"}
                    </span>
                  </div>
                </div>

                {/* Footer */}
                <div className="mt-4 flex items-center justify-between border-t pt-3">
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <span>{auto.runCount ?? 0} runs</span>
                    <span>
                      Last run:{" "}
                      {auto.lastRunAt
                        ? formatDistanceToNow(new Date(auto.lastRunAt), { addSuffix: true })
                        : "Never"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => triggerMutation.mutate(auto.id)}
                      disabled={triggerMutation.isPending}
                      className="rounded-lg border px-3 py-1 text-xs hover:bg-muted flex items-center gap-1"
                    >
                      <Play className="h-3 w-3" /> Run Now
                    </button>
                    <button
                      onClick={() => setSlideOver(auto)}
                      className="rounded-lg border px-3 py-1 text-xs hover:bg-muted flex items-center gap-1"
                    >
                      <Pencil className="h-3 w-3" /> Edit
                    </button>
                    <button
                      onClick={() => {
                        if (confirm(`Delete "${auto.name}"?`)) deleteMutation.mutate(auto.id);
                      }}
                      disabled={deleteMutation.isPending}
                      className="rounded-lg border px-3 py-1 text-xs hover:bg-destructive/10 hover:text-destructive flex items-center gap-1"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Slide-over */}
      {slideOver !== null && (
        <AutomationSlideOver editing={slideOver} onClose={() => setSlideOver(null)} />
      )}
    </div>
  );
}
