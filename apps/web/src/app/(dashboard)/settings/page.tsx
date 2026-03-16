"use client";

import { useState, useEffect } from "react";
import {
  Save,
  Bell,
  Shield,
  Palette,
  Globe,
  Users,
  UserCog,
  Moon,
  Sun,
  Monitor,
  Mail,
  Plus,
  Trash2,
  Key,
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { usersApi, settingsApi, integrationsApi, apiKeysApi } from "@/lib/api";

const TABS = [
  { key: "profile", label: "Profile", icon: Users },
  { key: "organization", label: "Organization", icon: Globe },
  { key: "notifications", label: "Notifications", icon: Bell },
  { key: "email", label: "Email Settings", icon: Mail },
  { key: "security", label: "Security", icon: Shield },
  { key: "integrations", label: "Integrations", icon: Monitor },
  { key: "api", label: "API & Developers", icon: Shield },
  { key: "appearance", label: "Appearance", icon: Palette },
  { key: "team", label: "Team", icon: UserCog },
];

const ROLE_COLORS: Record<string, string> = {
  SUPER_ADMIN: "bg-purple-100 text-purple-700",
  ADMIN: "bg-blue-100 text-blue-700",
  PROJECT_MANAGER: "bg-indigo-100 text-indigo-700",
  SALES: "bg-green-100 text-green-700",
  MARKETER: "bg-orange-100 text-orange-700",
  DEVELOPER: "bg-cyan-100 text-cyan-700",
  DESIGNER: "bg-pink-100 text-pink-700",
  ACCOUNT_MANAGER: "bg-teal-100 text-teal-700",
  AUTOMATION_ENGINEER: "bg-violet-100 text-violet-700",
  CLIENT: "bg-slate-100 text-slate-600",
};

const ORG_DEFAULTS = {
  agencyName: "Astraveda Labs",
  website: "astravedalabs.com",
  email: "hello@astravedalabs.com",
  gst: "27AAACA0000A1Z0",
  address: "Mumbai, Maharashtra, India",
};

const NOTIF_DEFAULTS = {
  newLead: true,
  taskAssigned: true,
  dealClosed: true,
  paymentReceived: true,
  weeklyReport: false,
  whatsapp: true,
};

function getInitials(name: string) {
  return (
    name
      ?.split(" ")
      .map((n) => n[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() ?? "??"
  );
}

export default function SettingsPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("profile");

  // ── Profile ──────────────────────────────────────────────────────────────
  const { data: meData } = useQuery({
    queryKey: ["users", "me"],
    queryFn: () => usersApi.me().then((r) => r.data),
  });

  const [profileForm, setProfileForm] = useState({ name: "", email: "", phone: "" });

  useEffect(() => {
    if (meData) {
      setProfileForm({
        name: meData.name ?? "",
        email: meData.email ?? "",
        phone: meData.phone ?? "",
      });
    }
  }, [meData]);

  const updateMeMutation = useMutation({
    mutationFn: (data: unknown) => usersApi.updateMe(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["users", "me"] }),
  });

  // ── Organization ─────────────────────────────────────────────────────────
  const { data: agencyConfig } = useQuery({
    queryKey: ["settings", "agency"],
    queryFn: () => settingsApi.getAgencyConfig().then((r) => r.data),
  });

  const [orgForm, setOrgForm] = useState(ORG_DEFAULTS);
  const [smtpForm, setSmtpForm] = useState({
    smtpHost: "",
    smtpPort: 587,
    smtpUser: "",
    smtpPass: "",
    smtpFrom: "",
  });
  
  useEffect(() => {
    if (agencyConfig) {
      setOrgForm({
        agencyName: agencyConfig.name ?? "",
        website: agencyConfig.website ?? "",
        email: agencyConfig.email ?? "",
        gst: agencyConfig.gstNumber ?? "",
        address: agencyConfig.address ?? "",
      });
      setSmtpForm({
        smtpHost: agencyConfig.smtpHost ?? "",
        smtpPort: agencyConfig.smtpPort ?? 587,
        smtpUser: agencyConfig.smtpUser ?? "",
        smtpPass: agencyConfig.smtpPass ?? "",
        smtpFrom: agencyConfig.smtpFrom ?? "",
      });
    }
  }, [agencyConfig]);

  const updateAgencyMutation = useMutation({
    mutationFn: (data: unknown) => settingsApi.updateAgencyConfig(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["settings", "agency"] }),
  });

  const testSmtpMutation = useMutation({
    mutationFn: () => settingsApi.testSmtp().then((r: any) => r.data),
  });

  // ── Notifications ─────────────────────────────────────────────────────────
  const userNotifPrefs = meData?.notificationPrefs ?? NOTIF_DEFAULTS;

  const updateNotifPrefsMutation = useMutation({
    mutationFn: (prefs: unknown) => usersApi.updateNotificationPrefs(prefs),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["users", "me"] }),
  });

  function toggleNotif(key: keyof typeof NOTIF_DEFAULTS) {
    const updated = { ...userNotifPrefs, [key]: !userNotifPrefs[key] };
    updateNotifPrefsMutation.mutate(updated);
  }

  // ── Security ──────────────────────────────────────────────────────────────
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const changePasswordMutation = useMutation({
    mutationFn: (data: unknown) => usersApi.changePassword(data),
    onSuccess: () =>
      setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" }),
  });

  // ── Appearance ────────────────────────────────────────────────────────────
  const [selectedTheme, setSelectedTheme] = useState<"Light" | "Dark" | "System">("Light");
  const [selectedColor, setSelectedColor] = useState("bg-purple-500");

  useEffect(() => {
    const t = (localStorage.getItem("theme") ?? "Light") as "Light" | "Dark" | "System";
    const c = localStorage.getItem("accent_color") ?? "bg-purple-500";
    setSelectedTheme(t);
    setSelectedColor(c);
    applyTheme(t);
  }, []);

  function applyTheme(theme: "Light" | "Dark" | "System") {
    const root = document.documentElement;
    if (theme === "Dark") {
      root.classList.add("dark");
    } else if (theme === "Light") {
      root.classList.remove("dark");
    } else {
      const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      prefersDark ? root.classList.add("dark") : root.classList.remove("dark");
    }
  }

  function changeTheme(theme: "Light" | "Dark" | "System") {
    setSelectedTheme(theme);
    localStorage.setItem("theme", theme);
    applyTheme(theme);
  }

  function changeColor(color: string) {
    setSelectedColor(color);
    localStorage.setItem("accent_color", color);
  }

  // ── Team ──────────────────────────────────────────────────────────────────
  const { data: usersData, isLoading: usersLoading } = useQuery({
    queryKey: ["users"],
    queryFn: () => usersApi.list().then((r) => r.data),
    enabled: activeTab === "team",
  });

  const teamUsers: any[] = usersData?.data ?? usersData ?? [];
  
  // ── Integrations ──────────────────────────────────────────────────────────
  const { data: integrationsData, isLoading: integrationsLoading } = useQuery({
    queryKey: ["integrations"],
    queryFn: () => integrationsApi.list().then((r) => r.data),
    enabled: activeTab === "integrations",
  });

  const [configuringInteg, setConfiguringInteg] = useState<any>(null);

  const testIntegMutation = useMutation({
    mutationFn: (name: string) => integrationsApi.testConnection(name),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["integrations"] }),
  });

  const saveIntegMutation = useMutation({
    mutationFn: ({ name, data }: { name: string; data: any }) => integrationsApi.saveConfig(name, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["integrations"] });
      setConfiguringInteg(null);
    },
  });

  // ── API & Developers ──────────────────────────────────────────────────────
  const { data: apiKeysData, isLoading: apiKeysLoading } = useQuery({
    queryKey: ["api-keys"],
    queryFn: () => apiKeysApi.list().then((r) => r.data),
    enabled: activeTab === "api",
  });

  const generateApiKeyMutation = useMutation({
    mutationFn: (name: string) => apiKeysApi.create(name),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["api-keys"] }),
  });

  const deleteApiKeyMutation = useMutation({
    mutationFn: (id: string) => apiKeysApi.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["api-keys"] }),
  });

  const toggleApiKeyMutation = useMutation({
    mutationFn: (id: string) => apiKeysApi.toggle(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["api-keys"] }),
  });

  const toggleActiveMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      usersApi.update(id, { isActive }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["users"] }),
  });

  const initials = meData ? getInitials(meData.name ?? "?") : "??";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-muted-foreground">Manage your account and organization settings</p>
      </div>

      <div className="flex gap-6">
        {/* Sidebar nav */}
        <div className="w-48 shrink-0">
          <nav className="space-y-1">
            {TABS.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                onClick={() => setActiveTab(key)}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  activeTab === key
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-muted"
                }`}
              >
                <Icon className="h-4 w-4" /> {label}
              </button>
            ))}
          </nav>
        </div>

        <div className="flex-1 max-w-xl">
          {/* ── Profile ── */}
          {activeTab === "profile" && (
            <div className="rounded-xl border bg-card p-6 space-y-4">
              <h2 className="font-semibold">Profile Settings</h2>
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/20 text-2xl font-bold text-primary">
                  {initials}
                </div>
                <button className="rounded-lg border px-3 py-1.5 text-sm hover:bg-muted">
                  Change photo
                </button>
              </div>
              {(
                [
                  { label: "Full Name", key: "name", type: "text" },
                  { label: "Email", key: "email", type: "email" },
                  { label: "Phone", key: "phone", type: "tel" },
                ] as const
              ).map((field) => (
                <div key={field.key}>
                  <label className="mb-1 block text-sm font-medium">{field.label}</label>
                  <input
                    value={profileForm[field.key]}
                    onChange={(e) =>
                      setProfileForm((prev) => ({ ...prev, [field.key]: e.target.value }))
                    }
                    type={field.type}
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              ))}
              <div>
                <label className="mb-1 block text-sm font-medium">Role</label>
                <input
                  value={meData?.role ?? ""}
                  disabled
                  className="w-full rounded-lg border bg-background px-3 py-2 text-sm opacity-50 cursor-not-allowed"
                />
              </div>
              <button
                onClick={() => updateMeMutation.mutate(profileForm)}
                disabled={updateMeMutation.isPending}
                className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-70"
              >
                <Save className="h-4 w-4" />
                {updateMeMutation.isPending ? "Saving…" : "Save Changes"}
              </button>
              {updateMeMutation.isSuccess && (
                <p className="text-sm text-green-600">Profile updated successfully.</p>
              )}
              {updateMeMutation.isError && (
                <p className="text-sm text-destructive">Failed to update profile.</p>
              )}
            </div>
          )}

          {/* ── Organization ── */}
          {activeTab === "organization" && (
            <div className="rounded-xl border bg-card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold">Organization Settings</h2>
                <span className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                  Saved locally
                </span>
              </div>
              {(
                [
                  { label: "Agency Name", key: "agencyName" },
                  { label: "Website", key: "website" },
                  { label: "Email", key: "email" },
                  { label: "GST Number", key: "gst" },
                  { label: "Address", key: "address" },
                ] as const
              ).map((f) => (
                <div key={f.key}>
                  <label className="mb-1 block text-sm font-medium">{f.label}</label>
                  <input
                    value={orgForm[f.key]}
                    onChange={(e) => setOrgForm((p) => ({ ...p, [f.key]: e.target.value }))}
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              ))}
              <button
                onClick={() => updateAgencyMutation.mutate({
                  name: orgForm.agencyName,
                  website: orgForm.website,
                  email: orgForm.email,
                  gstNumber: orgForm.gst,
                  address: orgForm.address,
                })}
                disabled={updateAgencyMutation.isPending}
                className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-70"
              >
                <Save className="h-4 w-4" /> 
                {updateAgencyMutation.isPending ? "Saving..." : "Save Changes"}
              </button>
              {updateAgencyMutation.isSuccess && (
                <p className="text-sm text-green-600">Organization settings saved.</p>
              )}
            </div>
          )}

          {/* ── Notifications ── */}
          {activeTab === "notifications" && (
            <div className="rounded-xl border bg-card p-6 space-y-4">
              <h2 className="font-semibold">Notification Preferences</h2>
              {(
                [
                  {
                    key: "newLead" as const,
                    label: "New Lead Arrives",
                    desc: "Get notified when a new lead enters the system",
                  },
                  {
                    key: "taskAssigned" as const,
                    label: "Task Assigned to Me",
                    desc: "When someone assigns a task to you",
                  },
                  {
                    key: "dealClosed" as const,
                    label: "Deal Closed",
                    desc: "When any deal is marked as Won or Lost",
                  },
                  {
                    key: "paymentReceived" as const,
                    label: "Payment Received",
                    desc: "When an invoice payment is recorded",
                  },
                  {
                    key: "weeklyReport" as const,
                    label: "Weekly Summary Report",
                    desc: "Agency-wide weekly metrics via email",
                  },
                  {
                    key: "whatsapp" as const,
                    label: "WhatsApp Notifications",
                    desc: "Receive critical alerts via WhatsApp",
                  },
                ] as const
              ).map((n) => (
                <div key={n.key} className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">{n.label}</p>
                    <p className="text-xs text-muted-foreground">{n.desc}</p>
                  </div>
                  <button
                    onClick={() => toggleNotif(n.key)}
                    disabled={updateNotifPrefsMutation.isPending}
                    className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                      userNotifPrefs[n.key] ? "bg-primary" : "bg-muted-foreground/30"
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
                        userNotifPrefs[n.key] ? "translate-x-[18px]" : "translate-x-0.5"
                      }`}
                    />
                  </button>
                </div>
              ))}
              <p className="text-xs text-muted-foreground">
                Preferences are saved to your profile and across all devices.
              </p>
            </div>
          )}

          {/* ── Integrations ── */}
          {activeTab === "integrations" && (
            <div className="rounded-xl border bg-card p-6 space-y-6">
              <h2 className="font-semibold">Integrations</h2>
              <div className="space-y-4">
                {integrationsLoading ? (
                  <p className="text-sm text-muted-foreground animate-pulse">Loading integrations...</p>
                ) : (
                  (integrationsData as any[] ?? []).map((integ: any) => (
                    <div key={integ.name} className="flex items-center justify-between p-4 border rounded-xl hover:bg-muted/30 transition-colors">
                      <div className="flex items-center gap-4">
                        <div className="flex h-10 w-10 items-center justify-center border rounded-lg bg-background text-xl">
                          {integ.logo}
                        </div>
                        <div>
                          <p className="text-sm font-bold flex items-center gap-2">
                            {integ.label}
                            {integ.isEnabled && (
                              <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
                            )}
                          </p>
                          <p className="text-xs text-muted-foreground">{integ.desc}</p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        {integ.isEnabled && (
                          <button 
                            onClick={() => testIntegMutation.mutate(integ.name)}
                            disabled={testIntegMutation.isPending}
                            className="rounded-lg border px-3 py-1.5 text-xs font-semibold hover:bg-muted"
                          >
                            {testIntegMutation.isPending && testIntegMutation.variables === integ.name ? "Testing..." : "Test"}
                          </button>
                        )}
                        <button 
                          onClick={() => setConfiguringInteg(integ)}
                          className="rounded-lg border px-3 py-1.5 text-xs font-semibold hover:bg-muted"
                        >
                          Configure
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* ── API & Developers ── */}
          {activeTab === "api" && (
            <div className="rounded-xl border bg-card p-6 space-y-6">
              <h2 className="font-semibold">Developer Settings</h2>
              
              {/* API Keys Section */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold">API Access Tokens</h3>
                  <button 
                    onClick={() => {
                      const name = prompt("Enter a name for your API key:");
                      if (name) generateApiKeyMutation.mutate(name);
                    }}
                    className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary/90"
                  >
                    <Plus className="h-3.5 w-3.5" /> Generate Token
                  </button>
                </div>
                
                <div className="space-y-2">
                  {apiKeysLoading ? (
                    <p className="text-xs text-muted-foreground animate-pulse">Loading tokens...</p>
                  ) : (
                    (apiKeysData as any[] ?? []).map((key: any) => (
                      <div key={key.id} className="flex items-center justify-between p-3 border rounded-lg bg-muted/20">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <Key className="h-3.5 w-3.5 text-muted-foreground" />
                            <p className="text-sm font-medium truncate">{key.name}</p>
                          </div>
                          <div className="flex items-center gap-2 mt-1">
                            <code className="text-[10px] bg-background border px-1.5 py-0.5 rounded text-muted-foreground">
                              {key.key.slice(0, 8)}...{key.key.slice(-4)}
                            </code>
                            <span className="text-[10px] text-muted-foreground">
                              Created {new Date(key.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 ml-4">
                           <button
                            onClick={() => toggleApiKeyMutation.mutate(key.id)}
                            className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors ${
                              key.isActive ? "bg-primary" : "bg-muted-foreground/30"
                            }`}
                          >
                            <span
                              className={`inline-block h-2.5 w-2.5 transform rounded-full bg-white shadow transition-transform ${
                                key.isActive ? "translate-x-[14px]" : "translate-x-0.5"
                              }`}
                            />
                          </button>
                          <button 
                            onClick={() => {
                              if (confirm("Are you sure you want to delete this key?")) {
                                deleteApiKeyMutation.mutate(key.id);
                              }
                            }}
                            className="p-1 text-muted-foreground hover:text-destructive transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                  {!apiKeysLoading && (apiKeysData as any[] ?? []).length === 0 && (
                    <div className="py-4 text-center border border-dashed rounded-lg">
                      <p className="text-xs text-muted-foreground">No API tokens generated yet.</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-4 pt-4 border-t">
                <div className="p-4 border rounded-xl bg-muted/30">
                  <h3 className="text-sm font-bold mb-1">Webhook URL</h3>
                  <p className="text-xs text-muted-foreground mb-3">Copy this URL to your Meta App or WhatsApp configuration</p>
                  <div className="flex gap-2">
                    <code className="flex-1 bg-background border px-3 py-2 text-xs rounded-lg truncate">
                      {(process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api").replace(/\/api$/, "")}/api/webhooks/meta
                    </code>
                    <button
                      onClick={() => navigator.clipboard.writeText(`${(process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api").replace(/\/api$/, "")}/api/webhooks/meta`)}
                      className="rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-white"
                    >
                      Copy
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ── Email Settings ── */}
          {activeTab === "email" && (
            <div className="rounded-xl border bg-card p-6 space-y-4">
              <h2 className="font-semibold">Email Configuration (SMTP)</h2>
              <p className="text-xs text-muted-foreground">Configure your agency SMTP server to send invoices and quotations from your own domain.</p>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="mb-1 block text-sm font-medium">SMTP Host</label>
                  <input
                    placeholder="smtp.example.com"
                    value={smtpForm.smtpHost}
                    onChange={(e) => setSmtpForm(prev => ({ ...prev, smtpHost: e.target.value }))}
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">Port</label>
                  <input
                    type="number"
                    placeholder="587"
                    value={smtpForm.smtpPort}
                    onChange={(e) => setSmtpForm(prev => ({ ...prev, smtpPort: parseInt(e.target.value) }))}
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">Sender Email</label>
                  <input
                    placeholder="billing@agency.com"
                    value={smtpForm.smtpFrom}
                    onChange={(e) => setSmtpForm(prev => ({ ...prev, smtpFrom: e.target.value }))}
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">Username</label>
                  <input
                    value={smtpForm.smtpUser}
                    onChange={(e) => setSmtpForm(prev => ({ ...prev, smtpUser: e.target.value }))}
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">Password</label>
                  <input
                    type="password"
                    value={smtpForm.smtpPass}
                    onChange={(e) => setSmtpForm(prev => ({ ...prev, smtpPass: e.target.value }))}
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => updateAgencyMutation.mutate(smtpForm)}
                  disabled={updateAgencyMutation.isPending}
                  className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-70"
                >
                  <Save className="h-4 w-4" />
                  {updateAgencyMutation.isPending ? "Saving..." : "Save Config"}
                </button>
                <button 
                  onClick={() => testSmtpMutation.mutate()}
                  disabled={testSmtpMutation.isPending}
                  className="rounded-lg border px-4 py-2 text-sm font-medium hover:bg-muted transition-colors disabled:opacity-50"
                >
                  {testSmtpMutation.isPending ? "Testing..." : "Test Connection"}
                </button>
              </div>
              {updateAgencyMutation.isSuccess && (
                <p className="text-sm text-green-600">SMTP configuration saved.</p>
              )}
              {testSmtpMutation.isSuccess && (
                <p className={`text-sm ${testSmtpMutation.data?.success ? "text-green-600" : "text-destructive"}`}>
                  {testSmtpMutation.data?.message}
                </p>
              )}
              {testSmtpMutation.isError && (
                <p className="text-sm text-destructive">Failed to initiate test connection.</p>
              )}
            </div>
          )}

          {/* ── Security ── */}
          {activeTab === "security" && (
            <div className="rounded-xl border bg-card p-6 space-y-4">
              <h2 className="font-semibold">Security</h2>
              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-sm font-medium">Current Password</label>
                  <input
                    type="password"
                    value={passwordForm.currentPassword}
                    onChange={(e) =>
                      setPasswordForm((p) => ({ ...p, currentPassword: e.target.value }))
                    }
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">New Password</label>
                  <input
                    type="password"
                    value={passwordForm.newPassword}
                    onChange={(e) =>
                      setPasswordForm((p) => ({ ...p, newPassword: e.target.value }))
                    }
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                  <p className="mt-1 text-xs text-muted-foreground">Minimum 8 characters</p>
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">Confirm New Password</label>
                  <input
                    type="password"
                    value={passwordForm.confirmPassword}
                    onChange={(e) =>
                      setPasswordForm((p) => ({ ...p, confirmPassword: e.target.value }))
                    }
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                  {passwordForm.confirmPassword &&
                    passwordForm.newPassword !== passwordForm.confirmPassword && (
                      <p className="mt-1 text-xs text-destructive">Passwords do not match</p>
                    )}
                </div>
                <button
                  onClick={() => {
                    if (passwordForm.newPassword !== passwordForm.confirmPassword) return;
                    changePasswordMutation.mutate({
                      currentPassword: passwordForm.currentPassword,
                      newPassword: passwordForm.newPassword,
                    });
                  }}
                  disabled={
                    changePasswordMutation.isPending ||
                    !passwordForm.currentPassword ||
                    !passwordForm.newPassword ||
                    passwordForm.newPassword.length < 8 ||
                    passwordForm.newPassword !== passwordForm.confirmPassword
                  }
                  className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-70"
                >
                  <Shield className="h-4 w-4" />
                  {changePasswordMutation.isPending ? "Updating…" : "Update Password"}
                </button>
                {changePasswordMutation.isSuccess && (
                  <p className="text-sm text-green-600">Password updated successfully.</p>
                )}
                {changePasswordMutation.isError && (
                  <p className="text-sm text-destructive">
                    Failed to update password. Check your current password.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* ── Appearance ── */}
          {activeTab === "appearance" && (
            <div className="rounded-xl border bg-card p-6 space-y-6">
              <h2 className="font-semibold">Appearance</h2>
              <div>
                <p className="mb-3 text-sm font-medium">Theme</p>
                <div className="flex gap-3">
                  {(
                    [
                      { value: "Light" as const, icon: Sun },
                      { value: "Dark" as const, icon: Moon },
                      { value: "System" as const, icon: Monitor },
                    ] as const
                  ).map(({ value, icon: Icon }) => (
                    <button
                      key={value}
                      onClick={() => changeTheme(value)}
                      className={`flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${
                        selectedTheme === value
                          ? "border-primary bg-primary/10 text-primary"
                          : "hover:bg-muted"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" /> {value}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-3 text-sm font-medium">Accent Color</p>
                <div className="flex gap-2">
                  {["bg-purple-500", "bg-blue-500", "bg-green-500", "bg-orange-500", "bg-red-500"].map(
                    (color) => (
                      <button
                        key={color}
                        onClick={() => changeColor(color)}
                        className={`h-8 w-8 rounded-full ${color} ring-offset-2 transition-all ${
                          selectedColor === color ? `ring-2 ${color.replace("bg-", "ring-")}` : ""
                        }`}
                      />
                    ),
                  )}
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  Note: dark mode requires Tailwind dark mode configuration.
                </p>
              </div>
            </div>
          )}

          {/* ── Team ── */}
          {activeTab === "team" && (
            <div className="rounded-xl border bg-card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold">Team Members</h2>
                <span className="text-xs text-muted-foreground">
                  {teamUsers.length} member{teamUsers.length !== 1 ? "s" : ""}
                </span>
              </div>

              {usersLoading && (
                <div className="space-y-3">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-3 rounded-lg border p-3 animate-pulse"
                    >
                      <div className="h-9 w-9 rounded-full bg-muted shrink-0" />
                      <div className="flex-1 space-y-1.5">
                        <div className="h-3.5 w-32 rounded bg-muted" />
                        <div className="h-3 w-20 rounded bg-muted" />
                      </div>
                      <div className="h-5 w-16 rounded-md bg-muted" />
                    </div>
                  ))}
                </div>
              )}

              {!usersLoading && teamUsers.length === 0 && (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No team members found.
                </p>
              )}

              <div className="space-y-2">
                {teamUsers.map((user: any) => (
                  <div key={user.id} className="flex items-center gap-3 rounded-lg border p-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                      {getInitials(user.name ?? "?")}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{user.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                    </div>
                    <span
                      className={`rounded-md px-2 py-0.5 text-xs font-medium shrink-0 ${
                        ROLE_COLORS[user.role] ?? "bg-muted text-muted-foreground"
                      }`}
                    >
                      {user.role?.replace(/_/g, " ")}
                    </span>
                    <button
                      onClick={() =>
                        toggleActiveMutation.mutate({ id: user.id, isActive: !user.isActive })
                      }
                      disabled={toggleActiveMutation.isPending}
                      title={user.isActive ? "Deactivate user" : "Activate user"}
                      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                        user.isActive ? "bg-primary" : "bg-muted-foreground/30"
                      }`}
                    >
                      <span
                        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
                          user.isActive ? "translate-x-[18px]" : "translate-x-0.5"
                        }`}
                      />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Integration Configuration Modal */}
      {configuringInteg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl border bg-card p-6 shadow-xl">
             <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <span className="text-2xl">{configuringInteg.logo}</span>
                <div>
                  <h3 className="font-bold">Configure {configuringInteg.label}</h3>
                  <p className="text-xs text-muted-foreground">Update connection credentials</p>
                </div>
              </div>
              <button onClick={() => setConfiguringInteg(null)} className="text-muted-foreground hover:text-foreground">
                <Plus className="h-5 w-5 rotate-45" />
              </button>
            </div>
            
            <div className="space-y-4">
              {Object.keys(configuringInteg.config).map(key => (
                <div key={key}>
                  <label className="mb-1 block text-sm font-medium capitalize">
                    {key.replace(/([A-Z])/g, ' $1').trim()}
                  </label>
                  <input 
                    type="password"
                    placeholder="••••••••"
                    onChange={(e) => {
                      configuringInteg.config[key] = e.target.value;
                    }}
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              ))}
              
              <div className="flex items-center gap-3 pt-2">
                <button 
                  onClick={() => {
                    const isEnabled = prompt(`Enable ${configuringInteg.label}? (yes/no)`, configuringInteg.isEnabled ? 'yes' : 'no') === 'yes';
                    saveIntegMutation.mutate({ 
                      name: configuringInteg.name, 
                      data: { isEnabled, config: configuringInteg.config } 
                    });
                  }}
                  className={`flex-1 rounded-lg px-4 py-2 text-sm font-medium text-white transition-opacity ${
                    saveIntegMutation.isPending ? "bg-primary/70 cursor-not-allowed" : "bg-primary hover:bg-primary/90"
                  }`}
                  disabled={saveIntegMutation.isPending}
                >
                  {saveIntegMutation.isPending ? "Saving..." : "Save Config"}
                </button>
                <button 
                  onClick={() => setConfiguringInteg(null)}
                  className="rounded-lg border px-4 py-2 text-sm font-medium hover:bg-muted"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
