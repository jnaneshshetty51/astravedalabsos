import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PrismaService } from "../../prisma/prisma.service";
import * as crypto from "crypto";
import axios from "axios";

const INTEGRATION_DEFAULTS = [
  { name: "meta",      label: "Meta Ads",           badge: "Lead Gen",     logo: "📘", desc: "Connect Meta Business Manager to auto-capture leads from ad campaigns" },
  { name: "whatsapp",  label: "WhatsApp Business",  badge: "Messaging",    logo: "💬", desc: "Send automated messages and receive client queries via WhatsApp Cloud API" },
  { name: "slack",     label: "Slack",              badge: "Notifications",logo: "💼", desc: "Get notifications for new leads, deals and project updates in Slack" },
  { name: "github",    label: "GitHub",             badge: "Dev",          logo: "🐙", desc: "Link repositories to projects and track deployments" },
  { name: "razorpay",  label: "Razorpay",           badge: "Payments",     logo: "💳", desc: "Accept payments and auto-reconcile invoices" },
  { name: "stripe",    label: "Stripe",             badge: "Payments",     logo: "⚡", desc: "International payments and subscription billing" },
  { name: "google",    label: "Google Analytics",   badge: "Analytics",    logo: "📊", desc: "Track website traffic and connect goals to lead conversions" },
  { name: "figma",     label: "Figma",              badge: "Design",       logo: "🎨", desc: "Embed design files and share with clients directly in the portal" },
];

const CREDENTIAL_KEYS: Record<string, string[]> = {
  meta:      ["accessToken"],
  whatsapp:  ["accessToken", "webhookVerifyToken"],
  slack:     ["webhookUrl"],
  github:    ["token"],
  razorpay:  ["keySecret", "webhookSecret"],
  stripe:    ["secretKey", "webhookSecret"],
  google:    ["serviceAccountJson"],
  figma:     ["accessToken"],
};

const MASK = "••••••••";

function maskConfig(name: string, config: Record<string, unknown>): Record<string, unknown> {
  const keys = CREDENTIAL_KEYS[name] ?? [];
  const masked: Record<string, unknown> = { ...config };
  for (const key of keys) {
    if (masked[key]) masked[key] = MASK;
  }
  return masked;
}

function sha256(value: string): string {
  return crypto.createHash("sha256").update(value.trim().toLowerCase()).digest("hex");
}

@Injectable()
export class IntegrationsService {
  private readonly logger = new Logger(IntegrationsService.name);

  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  // ─── List all integrations ────────────────────────────────────────────────

  async findAll() {
    const rows = await this.prisma.integrationConfig.findMany();
    const rowMap = new Map(rows.map((r) => [r.name, r]));

    return INTEGRATION_DEFAULTS.map((def) => {
      const row = rowMap.get(def.name);
      return {
        name: def.name,
        label: def.label,
        badge: def.badge,
        logo: def.logo,
        desc: def.desc,
        isEnabled: row?.isEnabled ?? false,
        config: row ? maskConfig(def.name, row.config as Record<string, unknown>) : {},
        lastTestedAt: row?.lastTestedAt ?? null,
        lastSyncAt: row?.lastSyncAt ?? null,
        syncStatus: row?.syncStatus ?? null,
      };
    });
  }

  // ─── Save / update config ─────────────────────────────────────────────────

  async upsertConfig(name: string, dto: { isEnabled?: boolean; config?: Record<string, unknown> }) {
    if (!INTEGRATION_DEFAULTS.find((d) => d.name === name)) {
      throw new NotFoundException(`Integration "${name}" not found`);
    }

    const existing = await this.prisma.integrationConfig.findUnique({ where: { name } });
    const existingConfig = (existing?.config as Record<string, unknown>) ?? {};

    let mergedConfig = existingConfig;
    if (dto.config) {
      mergedConfig = { ...existingConfig };
      for (const [key, value] of Object.entries(dto.config)) {
        mergedConfig[key] = value === MASK ? existingConfig[key] : value;
      }
    }

    const data: any = { config: mergedConfig };
    if (dto.isEnabled !== undefined) data.isEnabled = dto.isEnabled;

    return this.prisma.integrationConfig.upsert({
      where: { name },
      update: data,
      create: { name, isEnabled: dto.isEnabled ?? false, config: mergedConfig as any },
    });
  }

  // ─── Test connection ──────────────────────────────────────────────────────

  async testConnection(name: string): Promise<{ success: boolean; message: string }> {
    if (!INTEGRATION_DEFAULTS.find((d) => d.name === name)) {
      throw new NotFoundException(`Integration "${name}" not found`);
    }

    let result: { success: boolean; message: string };
    try {
      switch (name) {
        case "meta":      result = await this.testMeta(); break;
        case "whatsapp":  result = await this.testWhatsApp(); break;
        case "slack":     result = await this.testSlack(); break;
        case "github":    result = await this.testGitHub(); break;
        case "razorpay":  result = await this.testRazorpay(); break;
        case "stripe":    result = await this.testStripe(); break;
        case "google":    result = { success: false, message: "Verify tracking ID in your GA dashboard" }; break;
        case "figma":     result = await this.testFigma(); break;
        default:          result = { success: false, message: "No test available" };
      }
    } catch (err: any) {
      result = { success: false, message: err.message };
    }

    await this.prisma.integrationConfig.upsert({
      where: { name },
      update: { lastTestedAt: new Date(), syncStatus: result.success ? "ok" : "error" },
      create: { name, isEnabled: false, config: {}, lastTestedAt: new Date(), syncStatus: result.success ? "ok" : "error" },
    });

    return result;
  }

  // ─── Meta: Sync Campaigns from Marketing API ──────────────────────────────

  async syncMetaCampaigns(): Promise<{ synced: number; campaigns?: any[]; error?: string }> {
    const token = await this.getCred("meta", "accessToken", "META_ACCESS_TOKEN");
    const accountId = await this.getCred("meta", "adAccountId", "META_AD_ACCOUNT_ID");
    if (!token || !accountId) return { synced: 0, error: "Meta credentials not configured (accessToken + adAccountId required)" };

    try {
      const res = await axios.get(
        `https://graph.facebook.com/v18.0/act_${accountId}/campaigns`,
        {
          params: {
            access_token: token,
            fields: "id,name,status,daily_budget,lifetime_budget,insights{spend,impressions,clicks,leads,cpl,roas}",
            limit: 100,
          },
          validateStatus: () => true,
          timeout: 15000,
        },
      );

      if (res.status !== 200) {
        const errMsg = res.data?.error?.message ?? `Meta API returned status ${res.status}`;
        this.logger.error(`syncMetaCampaigns failed: ${errMsg}`);
        return { synced: 0, error: errMsg };
      }

      const campaigns: any[] = res.data.data ?? [];
      let synced = 0;

      for (const c of campaigns) {
        const insight = c.insights?.data?.[0] ?? {};
        await this.prisma.campaign.upsert({
          where: { externalId: c.id },
          update: {
            name: c.name,
            isActive: c.status === "ACTIVE",
            spend:        insight.spend        ? Number(insight.spend)        : undefined,
            impressions:  insight.impressions  ? Number(insight.impressions)  : undefined,
            clicks:       insight.clicks       ? Number(insight.clicks)       : undefined,
            leads:        insight.leads        ? Number(insight.leads)        : undefined,
            cpl:          insight.cpl          ? Number(insight.cpl)          : undefined,
            roas:         insight.roas         ? Number(insight.roas)         : undefined,
            budget:       c.daily_budget       ? Number(c.daily_budget) / 100 : c.lifetime_budget ? Number(c.lifetime_budget) / 100 : undefined,
          },
          create: {
            name: c.name,
            platform: "META",
            externalId: c.id,
            isActive: c.status === "ACTIVE",
            spend:        insight.spend        ? Number(insight.spend)        : undefined,
            impressions:  insight.impressions  ? Number(insight.impressions)  : undefined,
            clicks:       insight.clicks       ? Number(insight.clicks)       : undefined,
            leads:        insight.leads        ? Number(insight.leads)        : undefined,
            cpl:          insight.cpl          ? Number(insight.cpl)          : undefined,
            roas:         insight.roas         ? Number(insight.roas)         : undefined,
            budget:       c.daily_budget       ? Number(c.daily_budget) / 100 : c.lifetime_budget ? Number(c.lifetime_budget) / 100 : undefined,
          },
        });
        synced++;
      }

      await this.prisma.integrationConfig.upsert({
        where: { name: "meta" },
        update: { lastSyncAt: new Date(), syncStatus: "ok" },
        create: { name: "meta", isEnabled: true, config: {}, lastSyncAt: new Date(), syncStatus: "ok" },
      });

      this.logger.log(`Meta campaign sync: ${synced} campaigns upserted`);
      return { synced, campaigns };
    } catch (err: any) {
      this.logger.error("syncMetaCampaigns error", err.message);
      return { synced: 0, error: err.message };
    }
  }

  // ─── Meta: Sync Leads from Lead Ads ──────────────────────────────────────

  async syncMetaLeads(formId?: string): Promise<{ synced: number; skipped: number; error?: string }> {
    const token = await this.getCred("meta", "accessToken", "META_ACCESS_TOKEN");
    const accountId = await this.getCred("meta", "adAccountId", "META_AD_ACCOUNT_ID");
    if (!token) return { synced: 0, skipped: 0, error: "Meta access token not configured" };

    try {
      let allLeads: any[] = [];

      if (formId) {
        // Fetch from specific form
        const res = await axios.get(
          `https://graph.facebook.com/v18.0/${formId}/leads`,
          {
            params: {
              access_token: token,
              fields: "id,field_data,ad_id,adset_id,campaign_id,form_id,ad_name,campaign_name,created_time",
              limit: 100,
            },
            validateStatus: () => true,
            timeout: 15000,
          },
        );
        if (res.status !== 200) {
          return { synced: 0, skipped: 0, error: res.data?.error?.message ?? `Meta API returned ${res.status}` };
        }
        allLeads = res.data.data ?? [];
      } else if (accountId) {
        // Fetch leads from all forms in the ad account
        const res = await axios.get(
          `https://graph.facebook.com/v18.0/act_${accountId}/leads`,
          {
            params: {
              access_token: token,
              fields: "id,field_data,ad_id,adset_id,campaign_id,form_id,ad_name,campaign_name,created_time",
              limit: 100,
              date_preset: "last_30d",
            },
            validateStatus: () => true,
            timeout: 15000,
          },
        );
        if (res.status !== 200) {
          return { synced: 0, skipped: 0, error: res.data?.error?.message ?? `Meta API returned ${res.status}` };
        }
        allLeads = res.data.data ?? [];
      } else {
        return { synced: 0, skipped: 0, error: "No formId provided and adAccountId not configured" };
      }

      const systemUser = await this.prisma.user.findFirst({
        where: { role: { in: ["SUPER_ADMIN", "ADMIN"] }, isActive: true },
        select: { id: true },
        orderBy: { createdAt: "asc" },
      });

      let synced = 0;
      let skipped = 0;

      for (const rawLead of allLeads) {
        const metaLeadId: string = rawLead.id;
        if (!metaLeadId) continue;

        // Dedup
        const exists = await this.prisma.lead.findFirst({ where: { metaLeadId } });
        if (exists) { skipped++; continue; }

        const fieldData: Array<{ name: string; values: string[] }> = rawLead.field_data ?? [];
        const get = (n: string) => fieldData.find((f) => f.name === n)?.values?.[0];
        const firstName = get("first_name") ?? "";
        const lastName = get("last_name") ?? "";
        const fullName = get("full_name") ?? (firstName || lastName ? `${firstName} ${lastName}`.trim() : "");
        const phone = get("phone_number") ?? get("phone") ?? "";
        const email = get("email");
        const company = get("company_name") ?? get("company");

        const lead = await this.prisma.lead.create({
          data: {
            name: fullName || "Meta Lead",
            phone,
            email,
            company,
            source: "META_ADS",
            campaign: rawLead.campaign_name,
            adId: rawLead.ad_id,
            adsetId: rawLead.adset_id,
            leadFormId: rawLead.form_id,
            metaLeadId,
            status: "NEW",
          },
        });

        if (systemUser) {
          await this.prisma.activity.create({
            data: {
              userId: systemUser.id,
              action: "created_from_meta_sync",
              entityType: "Lead",
              entityId: lead.id,
              leadId: lead.id,
              metadata: { metaLeadId, source: "META_LEAD_SYNC" },
            },
          });
        }
        synced++;
      }

      this.logger.log(`Meta leads sync: ${synced} created, ${skipped} skipped (duplicates)`);
      return { synced, skipped };
    } catch (err: any) {
      this.logger.error("syncMetaLeads error", err.message);
      return { synced: 0, skipped: 0, error: err.message };
    }
  }

  // ─── Meta: Conversions API (CAPI) ─────────────────────────────────────────

  async sendConversionEvent(eventData: {
    eventName: string;
    email?: string;
    phone?: string;
    value?: number;
    currency?: string;
    clientIp?: string;
    clientUserAgent?: string;
    sourceUrl?: string;
    customData?: Record<string, unknown>;
  }): Promise<{ success: boolean; message: string; events_received?: number }> {
    const token = await this.getCred("meta", "accessToken", "META_ACCESS_TOKEN");
    const pixelId = await this.getCred("meta", "pixelId", "META_PIXEL_ID");

    if (!token || !pixelId) {
      return { success: false, message: "Meta access token and Pixel ID required for CAPI" };
    }

    const userData: Record<string, unknown> = {};
    if (eventData.email) userData.em = [sha256(eventData.email)];
    if (eventData.phone) userData.ph = [sha256(eventData.phone.replace(/\D/g, ""))];
    if (eventData.clientIp) userData.client_ip_address = eventData.clientIp;
    if (eventData.clientUserAgent) userData.client_user_agent = eventData.clientUserAgent;

    const event: Record<string, unknown> = {
      event_name: eventData.eventName,
      event_time: Math.floor(Date.now() / 1000),
      action_source: "website",
      user_data: userData,
    };

    if (eventData.sourceUrl) event.event_source_url = eventData.sourceUrl;

    if (eventData.value || eventData.customData) {
      event.custom_data = {
        currency: eventData.currency ?? "INR",
        value: eventData.value ?? 0,
        ...eventData.customData,
      };
    }

    try {
      const res = await axios.post(
        `https://graph.facebook.com/v18.0/${pixelId}/events`,
        { data: [event] },
        {
          params: { access_token: token },
          validateStatus: () => true,
          timeout: 10000,
        },
      );

      if (res.status === 200) {
        this.logger.log(`CAPI event sent: ${eventData.eventName} → ${res.data.events_received} received`);
        return {
          success: true,
          message: `Event "${eventData.eventName}" sent successfully`,
          events_received: res.data.events_received,
        };
      }

      const errMsg = res.data?.error?.message ?? `Meta CAPI returned status ${res.status}`;
      return { success: false, message: errMsg };
    } catch (err: any) {
      return { success: false, message: err.message };
    }
  }

  // ─── WhatsApp + Slack ─────────────────────────────────────────────────────

  async sendWhatsAppMessage(to: string, message: string) {
    const token = await this.getCred("whatsapp", "accessToken", "WHATSAPP_ACCESS_TOKEN");
    const phoneId = await this.getCred("whatsapp", "phoneNumberId", "WHATSAPP_PHONE_NUMBER_ID");

    const res = await axios.post(
      `https://graph.facebook.com/v18.0/${phoneId}/messages`,
      { messaging_product: "whatsapp", to, type: "text", text: { body: message } },
      { headers: { Authorization: `Bearer ${token}` } },
    );
    return res.data;
  }

  async sendSlackNotification(message: string) {
    const webhookUrl = await this.getCred("slack", "webhookUrl", "SLACK_WEBHOOK_URL");
    if (!webhookUrl) return;
    await axios.post(webhookUrl, { text: message });
  }

  // ─── Legacy methods (backward compat) ────────────────────────────────────

  getStatus() {
    return {
      meta:      { connected: !!this.config.get("META_ACCESS_TOKEN"),     name: "Meta Ads" },
      whatsapp:  { connected: !!this.config.get("WHATSAPP_ACCESS_TOKEN"), name: "WhatsApp Business" },
      slack:     { connected: !!this.config.get("SLACK_WEBHOOK_URL"),     name: "Slack" },
      github:    { connected: !!this.config.get("GITHUB_TOKEN"),          name: "GitHub" },
      razorpay:  { connected: !!this.config.get("RAZORPAY_KEY_ID"),       name: "Razorpay" },
      stripe:    { connected: !!this.config.get("STRIPE_SECRET_KEY"),     name: "Stripe" },
    };
  }

  // ─── Credential helpers ───────────────────────────────────────────────────

  private async getConfig(integrationName: string): Promise<Record<string, unknown>> {
    const row = await this.prisma.integrationConfig.findUnique({ where: { name: integrationName } });
    return (row?.config as Record<string, unknown>) ?? {};
  }

  private getEnv(key: string): string | undefined {
    return this.config.get<string>(key);
  }

  private async getCred(integrationName: string, dbKey: string, envKey: string): Promise<string | undefined> {
    const cfg = await this.getConfig(integrationName);
    return (cfg[dbKey] as string) || this.getEnv(envKey);
  }

  // ─── Test helpers ─────────────────────────────────────────────────────────

  private async testMeta(): Promise<{ success: boolean; message: string }> {
    const token = await this.getCred("meta", "accessToken", "META_ACCESS_TOKEN");
    if (!token) return { success: false, message: "Meta access token not configured" };

    const res = await axios.get("https://graph.facebook.com/v18.0/me", {
      params: { access_token: token },
      validateStatus: () => true,
    });
    if (res.status === 200) return { success: true, message: `Connected as: ${res.data.name ?? "Meta user"}` };
    return { success: false, message: res.data?.error?.message ?? "Meta connection failed" };
  }

  private async testWhatsApp(): Promise<{ success: boolean; message: string }> {
    const token = await this.getCred("whatsapp", "accessToken", "WHATSAPP_ACCESS_TOKEN");
    const phoneId = await this.getCred("whatsapp", "phoneNumberId", "WHATSAPP_PHONE_NUMBER_ID");
    if (!token || !phoneId) return { success: false, message: "WhatsApp credentials not configured" };

    const res = await axios.get(`https://graph.facebook.com/v18.0/${phoneId}`, {
      headers: { Authorization: `Bearer ${token}` },
      validateStatus: () => true,
    });
    if (res.status === 200) return { success: true, message: `WhatsApp phone ID ${phoneId} verified` };
    return { success: false, message: res.data?.error?.message ?? "WhatsApp connection failed" };
  }

  private async testSlack(): Promise<{ success: boolean; message: string }> {
    const webhookUrl = await this.getCred("slack", "webhookUrl", "SLACK_WEBHOOK_URL");
    if (!webhookUrl) return { success: false, message: "Slack webhook URL not configured" };

    const res = await axios.post(webhookUrl, { text: "✅ AgencyOS connection test" }, { validateStatus: () => true });
    if (res.status === 200) return { success: true, message: "Test message sent to Slack" };
    return { success: false, message: `Slack returned status ${res.status}` };
  }

  private async testGitHub(): Promise<{ success: boolean; message: string }> {
    const token = await this.getCred("github", "token", "GITHUB_TOKEN");
    if (!token) return { success: false, message: "GitHub token not configured" };

    const res = await axios.get("https://api.github.com/user", {
      headers: { Authorization: `Bearer ${token}` },
      validateStatus: () => true,
    });
    if (res.status === 200) return { success: true, message: `Connected as: ${res.data.login}` };
    return { success: false, message: res.data?.message ?? "GitHub connection failed" };
  }

  private async testRazorpay(): Promise<{ success: boolean; message: string }> {
    const keyId = await this.getCred("razorpay", "keyId", "RAZORPAY_KEY_ID");
    const keySecret = await this.getCred("razorpay", "keySecret", "RAZORPAY_KEY_SECRET");
    if (!keyId || !keySecret) return { success: false, message: "Razorpay credentials not configured" };

    const res = await axios.get("https://api.razorpay.com/v1/orders?count=1", {
      auth: { username: keyId, password: keySecret },
      validateStatus: () => true,
    });
    if (res.status === 200) return { success: true, message: "Razorpay credentials verified" };
    return { success: false, message: `Razorpay returned status ${res.status}` };
  }

  private async testStripe(): Promise<{ success: boolean; message: string }> {
    const secretKey = await this.getCred("stripe", "secretKey", "STRIPE_SECRET_KEY");
    if (!secretKey) return { success: false, message: "Stripe secret key not configured" };

    const res = await axios.get("https://api.stripe.com/v1/balance", {
      headers: { Authorization: `Bearer ${secretKey}` },
      validateStatus: () => true,
    });
    if (res.status === 200) return { success: true, message: "Stripe credentials verified" };
    return { success: false, message: res.data?.error?.message ?? `Stripe returned status ${res.status}` };
  }

  private async testFigma(): Promise<{ success: boolean; message: string }> {
    const token = await this.getCred("figma", "accessToken", "FIGMA_ACCESS_TOKEN");
    if (!token) return { success: false, message: "Figma access token not configured" };

    const res = await axios.get("https://api.figma.com/v1/me", {
      headers: { "X-Figma-Token": token },
      validateStatus: () => true,
    });
    if (res.status === 200) return { success: true, message: `Connected as: ${res.data.email ?? "Figma user"}` };
    return { success: false, message: res.data?.message ?? `Figma returned status ${res.status}` };
  }
}
