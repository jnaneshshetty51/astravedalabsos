import axios from "axios";
import { useAuthStore } from "@/store/auth";

export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api",
  headers: { "Content-Type": "application/json" },
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Auto-refresh on 401
api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config;
    if (err.response?.status === 401 && !original._retry) {
      original._retry = true;
      try {
        const { refreshToken, setTokens } = useAuthStore.getState();
        if (!refreshToken) throw new Error("No refresh token");
        
        const instanceBaseUrl = api.defaults.baseURL || "http://localhost:4000/api";
        const res = await axios.post(
          `${instanceBaseUrl}/auth/refresh`,
          { refreshToken },
        );
        setTokens(res.data.accessToken, res.data.refreshToken);
        original.headers.Authorization = `Bearer ${res.data.accessToken}`;
        return api(original);
      } catch {
        useAuthStore.getState().logout();
        window.location.href = "/login";
      }
    }
    return Promise.reject(err);
  },
);

// Typed API helpers
export const leadsApi = {
  list: (params?: Record<string, unknown>) => api.get("/leads", { params }),
  get: (id: string) => api.get(`/leads/${id}`),
  create: (data: unknown) => api.post("/leads", data),
  update: (id: string, data: unknown) => api.patch(`/leads/${id}`, data),
  updateStatus: (id: string, status: string) => api.patch(`/leads/${id}/status`, { status }),
  assign: (id: string, userId: string) => api.patch(`/leads/${id}/assign`, { userId }),
  delete: (id: string) => api.delete(`/leads/${id}`),
  stats: () => api.get("/leads/stats"),
};

export const dealsApi = {
  list: (params?: Record<string, unknown>) => api.get("/deals", { params }),
  kanban: () => api.get("/deals/kanban"),
  get: (id: string) => api.get(`/deals/${id}`),
  create: (data: unknown) => api.post("/deals", data),
  update: (id: string, data: unknown) => api.patch(`/deals/${id}`, data),
  updateStage: (id: string, stage: string) => api.patch(`/deals/${id}/stage`, { stage }),
  createProposal: (id: string, data: unknown) => api.post(`/deals/${id}/proposals`, data),
  delete: (id: string) => api.delete(`/deals/${id}`),
};

export const clientsApi = {
  list: (params?: Record<string, unknown>) => api.get("/clients", { params }),
  get: (id: string) => api.get(`/clients/${id}`),
  create: (data: unknown) => api.post("/clients", data),
  update: (id: string, data: unknown) => api.patch(`/clients/${id}`, data),
  delete: (id: string) => api.delete(`/clients/${id}`),
  addContact: (id: string, data: unknown) => api.post(`/clients/${id}/contacts`, data),
  removeContact: (id: string, contactId: string) => api.delete(`/clients/${id}/contacts/${contactId}`),
};

export const projectsApi = {
  list: (params?: Record<string, unknown>) => api.get("/projects", { params }),
  stats: () => api.get("/projects/stats"),
  get: (id: string) => api.get(`/projects/${id}`),
  create: (data: unknown) => api.post("/projects", data),
  update: (id: string, data: unknown) => api.patch(`/projects/${id}`, data),
  updateStatus: (id: string, status: string) => api.patch(`/projects/${id}/status`, { status }),
  addMember: (id: string, userId: string) => api.post(`/projects/${id}/members`, { userId }),
  removeMember: (id: string, userId: string) => api.delete(`/projects/${id}/members/${userId}`),
  addMilestone: (id: string, data: unknown) => api.post(`/projects/${id}/milestones`, data),
  delete: (id: string) => api.delete(`/projects/${id}`),
};

export const tasksApi = {
  list: (params?: Record<string, unknown>) => api.get("/tasks", { params }),
  get: (id: string) => api.get(`/tasks/${id}`),
  create: (data: unknown) => api.post("/tasks", data),
  update: (id: string, data: unknown) => api.patch(`/tasks/${id}`, data),
  updateStatus: (id: string, status: string) => api.patch(`/tasks/${id}/status`, { status }),
  delete: (id: string) => api.delete(`/tasks/${id}`),
  addComment: (id: string, content: string) => api.post(`/tasks/${id}/comments`, { content }),
};

export const invoicesApi = {
  list: (params?: Record<string, unknown>) => api.get("/invoices", { params }),
  stats: () => api.get("/invoices/stats"),
  get: (id: string) => api.get(`/invoices/${id}`),
  create: (data: unknown) => api.post("/invoices", data),
  update: (id: string, data: unknown) => api.patch(`/invoices/${id}`, data),
  send: (id: string) => api.post(`/invoices/${id}/send`),
  markPaid: (id: string, paymentData: unknown) => api.post(`/invoices/${id}/pay`, paymentData),
  delete: (id: string) => api.delete(`/invoices/${id}`),
};

export const quotationsApi = {
  list: (params?: Record<string, unknown>) => api.get("/quotations", { params }),
  stats: () => api.get("/quotations/stats"),
  get: (id: string) => api.get(`/quotations/${id}`),
  create: (data: unknown) => api.post("/quotations", data),
  update: (id: string, data: unknown) => api.patch(`/quotations/${id}`, data),
  send: (id: string) => api.post(`/quotations/${id}/send`),
  approve: (id: string) => api.post(`/quotations/${id}/approve`),
  reject: (id: string) => api.post(`/quotations/${id}/reject`),
  convert: (id: string) => api.post(`/quotations/${id}/convert`),
  updateStatus: (id: string, status: string) => api.patch(`/quotations/${id}/status`, { status }),
  delete: (id: string) => api.delete(`/quotations/${id}`),
};

export const reportsApi = {
  sales: (params?: Record<string, unknown>) => api.get("/reports/sales", { params }),
  projects: (params?: Record<string, unknown>) => api.get("/reports/projects", { params }),
  marketing: (params?: Record<string, unknown>) => api.get("/reports/marketing", { params }),
  team: (params?: Record<string, unknown>) => api.get("/reports/team", { params }),
};

export const usersApi = {
  list: (params?: Record<string, unknown>) => api.get("/users", { params }),
  me: () => api.get("/users/me"),
  updateMe: (data: unknown) => api.patch("/users/me", data),
  changePassword: (data: unknown) => api.patch("/users/me/password", data),
  get: (id: string) => api.get(`/users/${id}`),
  update: (id: string, data: unknown) => api.patch(`/users/${id}`, data),
  updateNotificationPrefs: (data: unknown) => api.patch("/users/me/notifications", data),
};

export const settingsApi = {
  getAgencyConfig: () => api.get("/settings/agency"),
  updateAgencyConfig: (data: unknown) => api.patch("/settings/agency", data),
  testSmtp: () => api.post("/settings/agency/test-smtp"),
};

export const notificationsApi = {
  list: (params?: Record<string, unknown>) => api.get("/notifications", { params }),
  unreadCount: () => api.get("/notifications/unread-count"),
  markRead: (id: string) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.patch("/notifications/read-all"),
  delete: (id: string) => api.delete(`/notifications/${id}`),
};

export const automationApi = {
  list: () => api.get("/automation"),
  get: (id: string) => api.get(`/automation/${id}`),
  create: (data: unknown) => api.post("/automation", data),
  update: (id: string, data: unknown) => api.patch(`/automation/${id}`, data),
  toggle: (id: string) => api.patch(`/automation/${id}/toggle`),
  trigger: (id: string) => api.post(`/automation/${id}/trigger`),
  delete: (id: string) => api.delete(`/automation/${id}`),
};

export const communicationApi = {
  channels: () => api.get("/communication/channels"),
  createChannel: (data: unknown) => api.post("/communication/channels", data),
  messages: (channelId: string, params?: Record<string, unknown>) =>
    api.get(`/communication/channels/${channelId}/messages`, { params }),
  sendMessage: (channelId: string, data: unknown) =>
    api.post(`/communication/channels/${channelId}/messages`, data),
};

export const knowledgeBaseApi = {
  list: (params?: Record<string, unknown>) => api.get("/knowledge-base", { params }),
  get: (id: string) => api.get(`/knowledge-base/${id}`),
  create: (data: unknown) => api.post("/knowledge-base", data),
  update: (id: string, data: unknown) => api.patch(`/knowledge-base/${id}`, data),
  publish: (id: string) => api.patch(`/knowledge-base/${id}/publish`),
  delete: (id: string) => api.delete(`/knowledge-base/${id}`),
};

export const campaignsApi = {
  list: (params?: Record<string, unknown>) => api.get("/campaigns", { params }),
  metrics: () => api.get("/campaigns/metrics"),
  get: (id: string) => api.get(`/campaigns/${id}`),
  create: (data: unknown) => api.post("/campaigns", data),
  update: (id: string, data: unknown) => api.patch(`/campaigns/${id}`, data),
  delete: (id: string) => api.delete(`/campaigns/${id}`),
};

export const integrationsApi = {
  list: () => api.get("/integrations"),
  saveConfig: (name: string, data: unknown) => api.put(`/integrations/${name}`, data),
  testConnection: (name: string) => api.post(`/integrations/${name}/test`),
  syncMeta: () => api.post("/integrations/meta/sync"),
  syncLeads: (formId?: string) =>
    api.post("/integrations/meta/sync-leads", null, { params: formId ? { formId } : undefined }),
  sendCAPIEvent: (data: unknown) => api.post("/integrations/meta/capi", data),
  // legacy:
  status: () => api.get("/integrations/status"),
  sendWhatsApp: (data: unknown) => api.post("/integrations/whatsapp/send", data),
  notifySlack: (data: unknown) => api.post("/integrations/slack/notify", data),
};

export const apiKeysApi = {
  list: () => api.get("/api-keys"),
  create: (name: string) => api.post("/api-keys", { name }),
  toggle: (id: string) => api.patch(`/api-keys/${id}/toggle`),
  delete: (id: string) => api.delete(`/api-keys/${id}`),
};

export const webhooksApi = {
  list: () => api.get("/webhooks"),
  create: (data: unknown) => api.post("/webhooks", data),
  update: (id: string, data: unknown) => api.patch(`/webhooks/${id}`, data),
  delete: (id: string) => api.delete(`/webhooks/${id}`),
};

export const portalApi = {
  login: (email: string, password: string) => api.post("/portal/auth/login", { email, password }),
  projects: () => api.get("/portal/projects"),
  invoices: () => api.get("/portal/invoices"),
  projectFiles: (id: string) => api.get(`/portal/projects/${id}/files`),
  projectProgress: (id: string) => api.get(`/portal/projects/${id}/progress`),
};

