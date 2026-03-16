"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { integrationsApi } from "@/lib/api";
import {
  CheckCircle,
  XCircle,
  Settings2,
  Loader2,
  X,
  Zap,
  Globe,
  Users,
  BarChart3,
  Send,
} from "lucide-react";

// ─── Field registry per integration ──────────────────────────────────────────

interface FieldDef {
  key: string;
  label: string;
  type: "text" | "password" | "url";
  placeholder?: string;
}

const INTEGRATION_REGISTRY: Record<string, FieldDef[]> = {
  meta: [
    { key: "accessToken",  label: "Access Token",     type: "password", placeholder: "EAAxxxxx..." },
    { key: "adAccountId",  label: "Ad Account ID",    type: "text",     placeholder: "1234567890 (without act_ prefix)" },
    { key: "pixelId",      label: "Pixel ID",         type: "text",     placeholder: "1234567890" },
    { key: "notifyNumber", label: "WhatsApp Notify #", type: "text",    placeholder: "919876543210 (notified on new leads)" },
  ],
  whatsapp: [
    { key: "accessToken",        label: "Access Token",        type: "password", placeholder: "EAAxxxxx..." },
    { key: "phoneNumberId",      label: "Phone Number ID",     type: "text",     placeholder: "12345678901234" },
    { key: "webhookVerifyToken", label: "Webhook Verify Token",type: "password", placeholder: "your-secret-token" },
    { key: "notifyNumber",       label: "Default Notify To",   type: "text",     placeholder: "919876543210" },
  ],
  slack: [
    { key: "webhookUrl", label: "Webhook URL", type: "url", placeholder: "https://hooks.slack.com/services/..." },
  ],
  github: [
    { key: "token", label: "Personal Access Token",   type: "password", placeholder: "ghp_xxxxx..." },
    { key: "org",   label: "Organisation / Username", type: "text",     placeholder: "my-org" },
  ],
  razorpay: [
    { key: "keyId",         label: "Key ID",         type: "text",     placeholder: "rzp_live_xxxxxx" },
    { key: "keySecret",     label: "Key Secret",     type: "password", placeholder: "••••••••" },
    { key: "webhookSecret", label: "Webhook Secret", type: "password", placeholder: "••••••••" },
  ],
  stripe: [
    { key: "secretKey",     label: "Secret Key",      type: "password", placeholder: "sk_live_xxxxxx" },
    { key: "publishableKey",label: "Publishable Key", type: "text",     placeholder: "pk_live_xxxxxx" },
    { key: "webhookSecret", label: "Webhook Secret",  type: "password", placeholder: "whsec_xxxxxx" },
  ],
  google: [
    { key: "trackingId",        label: "Measurement ID",     type: "text", placeholder: "G-XXXXXXXXXX" },
    { key: "serviceAccountJson",label: "Service Account JSON",type: "text",placeholder: '{"type":"service_account",...}' },
  ],
  figma: [
    { key: "accessToken", label: "Personal Access Token", type: "password", placeholder: "figd_xxxxxx" },
    { key: "teamId",      label: "Team ID",               type: "text",     placeholder: "123456789" },
  ],
};

const BADGE_COLORS: Record<string, string> = {
  "Lead Gen":     "bg-blue-100 text-blue-700",
  "Messaging":    "bg-green-100 text-green-700",
  "Analytics":    "bg-orange-100 text-orange-700",
  "Notifications":"bg-purple-100 text-purple-700",
  "Dev":          "bg-slate-100 text-slate-700",
  "Payments":     "bg-teal-100 text-teal-700",
  "Design":       "bg-pink-100 text-pink-700",
};

interface Integration {
  name: string;
  label: string;
  badge: string;
  logo: string;
  desc: string;
  isEnabled: boolean;
  config: Record<string, string>;
  lastTestedAt: string | null;
  lastSyncAt: string | null;
  syncStatus: string | null;
}

// ─── CAPI section (inside Meta config panel) ──────────────────────────────────

function CAPISection() {
  const [capiResult, setCapiResult] = useState<{
    success: boolean;
    message: string;
    events_received?: number;
  } | null>(null);

  const capiMutation = useMutation({
    mutationFn: () =>
      integrationsApi.sendCAPIEvent({
        eventName: "Lead",
        email: "test@example.com",
        phone: "9999999999",
        value: 0,
        currency: "INR",
        sourceUrl: typeof window !== "undefined" ? window.location.origin : "https://agencyos.app",
        customData: { content_name: "CAPI Test from AgencyOS" },
      }),
    onSuccess: (res: any) => setCapiResult(res.data ?? res),
    onError: (err: any) =>
      setCapiResult({ success: false, message: err?.response?.data?.message ?? "CAPI test failed" }),
  });

  return (
    <div className="border-t pt-4">
      <p className="text-sm font-semibold mb-1">Conversions API (CAPI)</p>
      <p className="text-xs text-muted-foreground mb-3">
        Server-side event tracking sent directly to Meta — bypasses ad blockers and improves attribution accuracy.
      </p>
      <button
        onClick={() => {
          setCapiResult(null);
          capiMutation.mutate();
        }}
        disabled={capiMutation.isPending}
        className="flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium hover:bg-muted transition-colors disabled:opacity-60"
      >
        {capiMutation.isPending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Send className="h-4 w-4" />
        )}
        Send Test Event
      </button>
      {capiResult && (
        <div
          className={`mt-3 flex items-start gap-2 rounded-lg p-3 text-sm ${
            capiResult.success
              ? "bg-green-50 text-green-700 border border-green-200"
              : "bg-red-50 text-red-700 border border-red-200"
          }`}
        >
          {capiResult.success ? (
            <CheckCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
          ) : (
            <XCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
          )}
          <span>
            {capiResult.message}
            {capiResult.events_received !== undefined &&
              ` (${capiResult.events_received} received by Meta)`}
          </span>
        </div>
      )}
    </div>
  );
}

// ─── Configure slide-over panel ───────────────────────────────────────────────

function ConfigPanel({
  integration,
  onClose,
}: {
  integration: Integration;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const fields = INTEGRATION_REGISTRY[integration.name] ?? [];

  const [formValues, setFormValues] = useState<Record<string, string>>(
    Object.fromEntries(fields.map((f) => [f.key, (integration.config[f.key] as string) ?? ""])),
  );
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [showPw, setShowPw] = useState<Record<string, boolean>>({});

  const saveMutation = useMutation({
    mutationFn: () => integrationsApi.saveConfig(integration.name, { config: formValues }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["integrations"] }),
  });

  const toggleMutation = useMutation({
    mutationFn: (isEnabled: boolean) =>
      integrationsApi.saveConfig(integration.name, { isEnabled }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["integrations"] }),
  });

  const testMutation = useMutation({
    mutationFn: () => integrationsApi.testConnection(integration.name),
    onSuccess: (res: any) => setTestResult(res.data ?? res),
    onError: (err: any) =>
      setTestResult({
        success: false,
        message: err?.response?.data?.message ?? "Connection test failed",
      }),
  });

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm" onClick={onClose} />
      <div className="fixed right-0 top-0 z-50 h-full w-full max-w-md bg-background shadow-2xl border-l flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="text-2xl">{integration.logo}</span>
            <div>
              <p className="font-semibold">{integration.label}</p>
              <span className={`rounded-md px-1.5 py-0.5 text-xs font-medium ${BADGE_COLORS[integration.badge]}`}>
                {integration.badge}
              </span>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 hover:bg-muted transition-colors">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {/* Enable toggle */}
          <div className="flex items-center justify-between rounded-lg border bg-muted/30 px-4 py-3">
            <div>
              <p className="text-sm font-medium">Enable Integration</p>
              <p className="text-xs text-muted-foreground">Activate to use in automations</p>
            </div>
            <button
              onClick={() => toggleMutation.mutate(!integration.isEnabled)}
              disabled={toggleMutation.isPending}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                integration.isEnabled ? "bg-primary" : "bg-muted-foreground/30"
              }`}
            >
              <span
                className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                  integration.isEnabled ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>

          {/* Credentials */}
          {fields.length > 0 && (
            <div>
              <p className="text-sm font-semibold mb-3">Credentials & Configuration</p>
              <div className="space-y-3">
                {fields.map((f) => (
                  <div key={f.key}>
                    <label className="block text-xs font-medium text-muted-foreground mb-1">
                      {f.label}
                    </label>
                    <div className="relative">
                      <input
                        type={f.type === "password" && !showPw[f.key] ? "password" : "text"}
                        value={formValues[f.key] ?? ""}
                        onChange={(e) =>
                          setFormValues((prev) => ({ ...prev, [f.key]: e.target.value }))
                        }
                        placeholder={f.placeholder}
                        className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 pr-16"
                      />
                      {f.type === "password" && (
                        <button
                          type="button"
                          onClick={() =>
                            setShowPw((prev) => ({ ...prev, [f.key]: !prev[f.key] }))
                          }
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground hover:text-foreground"
                        >
                          {showPw[f.key] ? "Hide" : "Show"}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              <button
                onClick={() => saveMutation.mutate()}
                disabled={saveMutation.isPending}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60 transition-colors"
              >
                {saveMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                {saveMutation.isSuccess ? "Saved ✓" : "Save Credentials"}
              </button>
            </div>
          )}

          {/* Test connection */}
          <div>
            <p className="text-sm font-semibold mb-2">Test Connection</p>
            <button
              onClick={() => {
                setTestResult(null);
                testMutation.mutate();
              }}
              disabled={testMutation.isPending}
              className="flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium hover:bg-muted transition-colors disabled:opacity-60"
            >
              {testMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Zap className="h-4 w-4" />
              )}
              Test Connection
            </button>

            {testResult && (
              <div
                className={`mt-3 flex items-start gap-2 rounded-lg p-3 text-sm ${
                  testResult.success
                    ? "bg-green-50 text-green-700 border border-green-200"
                    : "bg-red-50 text-red-700 border border-red-200"
                }`}
              >
                {testResult.success ? (
                  <CheckCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                ) : (
                  <XCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                )}
                <span>{testResult.message}</span>
              </div>
            )}

            {integration.lastTestedAt && (
              <p className="mt-2 text-xs text-muted-foreground">
                Last tested: {new Date(integration.lastTestedAt).toLocaleString()}
                {integration.syncStatus && (
                  <span
                    className={`ml-2 rounded px-1 py-0.5 text-xs font-medium ${
                      integration.syncStatus === "ok"
                        ? "bg-green-100 text-green-600"
                        : "bg-red-100 text-red-600"
                    }`}
                  >
                    {integration.syncStatus}
                  </span>
                )}
              </p>
            )}
          </div>

          {/* Meta-specific: Conversions API */}
          {integration.name === "meta" && <CAPISection />}
        </div>
      </div>
    </>
  );
}

// ─── Sync result inline toast ─────────────────────────────────────────────────

interface SyncResult {
  type: "campaigns" | "leads";
  synced?: number;
  skipped?: number;
  error?: string;
}

function SyncResultBadge({
  result,
  onDismiss,
}: {
  result: SyncResult;
  onDismiss: () => void;
}) {
  const ok = !result.error;
  return (
    <div
      className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium ${
        ok
          ? "bg-green-50 border-green-200 text-green-700"
          : "bg-red-50 border-red-200 text-red-700"
      }`}
    >
      {ok ? (
        <CheckCircle className="h-3.5 w-3.5 flex-shrink-0" />
      ) : (
        <XCircle className="h-3.5 w-3.5 flex-shrink-0" />
      )}
      <span>
        {result.type === "campaigns"
          ? ok
            ? `${result.synced} campaign${result.synced !== 1 ? "s" : ""} synced`
            : `Campaign sync failed: ${result.error}`
          : ok
          ? `${result.synced} lead${result.synced !== 1 ? "s" : ""} imported${result.skipped ? `, ${result.skipped} already existed` : ""}`
          : `Lead sync failed: ${result.error}`}
      </span>
      <button onClick={onDismiss} className="ml-1 opacity-70 hover:opacity-100">
        <X className="h-3 w-3" />
      </button>
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function IntegrationsPage() {
  const queryClient = useQueryClient();
  const [configuring, setConfiguring] = useState<Integration | null>(null);
  const [syncResult, setSyncResult] = useState<SyncResult | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["integrations"],
    queryFn: async () => {
      const res = await integrationsApi.list();
      return (res.data as Integration[]) ?? [];
    },
  });

  const syncCampaignsMutation = useMutation({
    mutationFn: () => integrationsApi.syncMeta(),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ["integrations"] });
      const d = res.data ?? res;
      setSyncResult({ type: "campaigns", synced: d.synced ?? 0, error: d.error });
    },
    onError: (err: any) =>
      setSyncResult({
        type: "campaigns",
        synced: 0,
        error: err?.response?.data?.message ?? "Sync failed",
      }),
  });

  const syncLeadsMutation = useMutation({
    mutationFn: () => integrationsApi.syncLeads(),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ["integrations"] });
      const d = res.data ?? res;
      setSyncResult({
        type: "leads",
        synced: d.synced ?? 0,
        skipped: d.skipped ?? 0,
        error: d.error,
      });
    },
    onError: (err: any) =>
      setSyncResult({
        type: "leads",
        synced: 0,
        error: err?.response?.data?.message ?? "Sync failed",
      }),
  });

  const slackTestMutation = useMutation({
    mutationFn: () =>
      integrationsApi.notifySlack({ message: "✅ AgencyOS Slack test from integrations page" }),
  });

  const whatsappTestMutation = useMutation({
    mutationFn: () =>
      integrationsApi.sendWhatsApp({
        to: "919999999999",
        message: "AgencyOS WhatsApp test message",
      }),
  });

  const integrations = data ?? [];
  const connected = integrations.filter((i) => i.isEnabled).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">Integrations</h1>
          <p className="text-muted-foreground">
            {isLoading ? "Loading..." : `${connected} of ${integrations.length} integrations enabled`}
          </p>
        </div>
        {syncResult && (
          <SyncResultBadge result={syncResult} onDismiss={() => setSyncResult(null)} />
        )}
      </div>

      {/* Cards grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {isLoading
          ? Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="rounded-xl border bg-card p-5 animate-pulse">
                <div className="h-8 w-8 rounded bg-muted mb-3" />
                <div className="h-4 w-24 bg-muted rounded mb-2" />
                <div className="h-3 w-full bg-muted rounded mb-1" />
                <div className="h-3 w-3/4 bg-muted rounded mb-4" />
                <div className="h-8 w-full bg-muted rounded" />
              </div>
            ))
          : integrations.map((integration) => (
              <div
                key={integration.name}
                className={`rounded-xl border bg-card p-5 transition-all flex flex-col ${
                  integration.isEnabled ? "border-primary/20 shadow-sm" : ""
                }`}
              >
                <div className="flex items-start justify-between">
                  <span className="text-3xl">{integration.logo}</span>
                  {integration.isEnabled ? (
                    <CheckCircle className="h-5 w-5 text-green-500" />
                  ) : (
                    <XCircle className="h-5 w-5 text-muted-foreground/40" />
                  )}
                </div>

                <div className="mt-3 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-semibold text-sm">{integration.label}</p>
                    <span
                      className={`rounded-md px-1.5 py-0.5 text-xs font-medium ${BADGE_COLORS[integration.badge]}`}
                    >
                      {integration.badge}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                    {integration.desc}
                  </p>
                  {integration.lastSyncAt && (
                    <p className="mt-1.5 text-xs text-primary">
                      Last sync: {new Date(integration.lastSyncAt).toLocaleDateString()}
                    </p>
                  )}
                </div>

                {/* Action buttons */}
                <div className="mt-4 space-y-2">
                  {/* Meta: Sync Campaigns + Sync Leads */}
                  {integration.name === "meta" && integration.isEnabled && (
                    <>
                      <button
                        onClick={() => {
                          setSyncResult(null);
                          syncCampaignsMutation.mutate();
                        }}
                        disabled={syncCampaignsMutation.isPending || syncLeadsMutation.isPending}
                        className="w-full flex items-center justify-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100 transition-colors disabled:opacity-60"
                      >
                        {syncCampaignsMutation.isPending ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <BarChart3 className="h-3 w-3" />
                        )}
                        Sync Campaigns
                      </button>
                      <button
                        onClick={() => {
                          setSyncResult(null);
                          syncLeadsMutation.mutate();
                        }}
                        disabled={syncLeadsMutation.isPending || syncCampaignsMutation.isPending}
                        className="w-full flex items-center justify-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100 transition-colors disabled:opacity-60"
                      >
                        {syncLeadsMutation.isPending ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Users className="h-3 w-3" />
                        )}
                        Sync Leads (last 30d)
                      </button>
                    </>
                  )}

                  {/* Slack test */}
                  {integration.name === "slack" && integration.isEnabled && (
                    <button
                      onClick={() => slackTestMutation.mutate()}
                      disabled={slackTestMutation.isPending}
                      className="w-full flex items-center justify-center gap-1.5 rounded-lg border border-purple-200 bg-purple-50 px-3 py-1.5 text-xs font-medium text-purple-700 hover:bg-purple-100 transition-colors disabled:opacity-60"
                    >
                      {slackTestMutation.isPending ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Zap className="h-3 w-3" />
                      )}
                      Send Test
                    </button>
                  )}

                  {/* WhatsApp test */}
                  {integration.name === "whatsapp" && integration.isEnabled && (
                    <button
                      onClick={() => whatsappTestMutation.mutate()}
                      disabled={whatsappTestMutation.isPending}
                      className="w-full flex items-center justify-center gap-1.5 rounded-lg border border-green-200 bg-green-50 px-3 py-1.5 text-xs font-medium text-green-700 hover:bg-green-100 transition-colors disabled:opacity-60"
                    >
                      {whatsappTestMutation.isPending ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Zap className="h-3 w-3" />
                      )}
                      Send Test
                    </button>
                  )}

                  {/* Configure */}
                  <button
                    onClick={() => setConfiguring(integration)}
                    className="w-full flex items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium hover:bg-muted transition-colors"
                  >
                    <Settings2 className="h-3 w-3" />
                    Configure
                  </button>
                </div>
              </div>
            ))}
      </div>

      {/* Meta Lead Ads info */}
      <div className="rounded-xl border bg-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <span className="text-lg">📘</span>
          <p className="font-semibold text-sm">Meta Lead Ads — How It Works</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-3 text-xs">
          <div className="rounded-lg bg-muted/40 p-3.5">
            <p className="font-medium mb-1.5">🔗 Webhook (Real-time)</p>
            <p className="text-muted-foreground">
              Register the webhook URL below in Meta Business Manager. New leads arrive instantly the
              moment someone submits your lead form.
            </p>
          </div>
          <div className="rounded-lg bg-muted/40 p-3.5">
            <p className="font-medium mb-1.5">🔄 Sync Leads (Pull)</p>
            <p className="text-muted-foreground">
              Click &quot;Sync Leads&quot; on the Meta card to pull the last 30 days of leads from your Ad
              Account. Duplicates are skipped automatically.
            </p>
          </div>
          <div className="rounded-lg bg-muted/40 p-3.5">
            <p className="font-medium mb-1.5">📊 Conversions API (CAPI)</p>
            <p className="text-muted-foreground">
              Click Configure → CAPI to send server-side events to Meta. Works with ad blockers,
              improves attribution and ad optimisation by up to 30%.
            </p>
          </div>
        </div>
      </div>

      {/* Webhook endpoints */}
      <div className="rounded-xl border bg-card p-5">
        <div className="flex items-center gap-2 mb-3">
          <Globe className="h-4 w-4 text-muted-foreground" />
          <p className="font-semibold text-sm">Webhook Endpoints</p>
        </div>
        <p className="text-xs text-muted-foreground mb-3">
          Register these URLs in the respective platforms to receive real-time events.
        </p>
        <div className="space-y-2">
          {[
            {
              label: "Meta Ads Lead Gen",
              path: "/webhooks/meta",
              hint: "Meta Business Manager → App → Webhooks → leadgen field",
            },
            {
              label: "WhatsApp Business",
              path: "/webhooks/whatsapp",
              hint: "WhatsApp Cloud API → Configuration → Webhooks → messages",
            },
          ].map(({ label, path, hint }) => (
            <div key={path} className="rounded-lg bg-muted/50 px-3 py-2.5">
              <div className="flex items-center justify-between mb-0.5 gap-2 flex-wrap">
                <span className="text-xs font-medium">{label}</span>
                <code className="text-xs font-mono text-foreground">
                  {typeof window !== "undefined"
                    ? `${window.location.origin.replace("3000", "4000")}/api${path}`
                    : `http://localhost:4000/api${path}`}
                </code>
              </div>
              <p className="text-xs text-muted-foreground">{hint}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Slide-over configure panel */}
      {configuring && (
        <ConfigPanel
          integration={integrations.find((i) => i.name === configuring.name) ?? configuring}
          onClose={() => setConfiguring(null)}
        />
      )}
    </div>
  );
}
