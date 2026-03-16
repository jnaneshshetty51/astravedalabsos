import { Controller, Get, Post, Put, Body, Param, Query, UseGuards } from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { IntegrationsService } from "./integrations.service";

@ApiTags("Integrations")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("integrations")
export class IntegrationsController {
  constructor(private readonly integrationsService: IntegrationsService) {}

  @Get()
  @ApiOperation({ summary: "Get all integrations with DB-backed status and masked config" })
  findAll() {
    return this.integrationsService.findAll();
  }

  @Put(":name")
  @ApiOperation({ summary: "Save/update integration config and credentials" })
  upsertConfig(
    @Param("name") name: string,
    @Body() dto: { isEnabled?: boolean; config?: Record<string, unknown> },
  ) {
    return this.integrationsService.upsertConfig(name, dto);
  }

  @Post(":name/test")
  @ApiOperation({ summary: "Test integration connection" })
  testConnection(@Param("name") name: string) {
    return this.integrationsService.testConnection(name);
  }

  // ─── Meta Ads ─────────────────────────────────────────────────────────────

  @Post("meta/sync")
  @ApiOperation({ summary: "Sync campaigns from Meta Marketing API into DB" })
  syncMetaCampaigns() {
    return this.integrationsService.syncMetaCampaigns();
  }

  @Post("meta/sync-leads")
  @ApiOperation({ summary: "Sync recent leads from Meta Lead Ads (last 30 days)" })
  syncMetaLeads(@Query("formId") formId?: string) {
    return this.integrationsService.syncMetaLeads(formId);
  }

  @Post("meta/capi")
  @ApiOperation({ summary: "Send a server-side event to Meta Conversions API" })
  sendCAPIEvent(
    @Body()
    dto: {
      eventName: string;
      email?: string;
      phone?: string;
      value?: number;
      currency?: string;
      clientIp?: string;
      clientUserAgent?: string;
      sourceUrl?: string;
      customData?: Record<string, unknown>;
    },
  ) {
    return this.integrationsService.sendConversionEvent(dto);
  }

  // ─── Legacy endpoints (backward compat) ──────────────────────────────────

  @Get("status")
  @ApiOperation({ summary: "Get connection status (legacy)" })
  getStatus() {
    return this.integrationsService.getStatus();
  }

  @Post("whatsapp/send")
  @ApiOperation({ summary: "Send a WhatsApp message" })
  sendWhatsApp(@Body() dto: { to: string; message: string }) {
    return this.integrationsService.sendWhatsAppMessage(dto.to, dto.message);
  }

  @Post("slack/notify")
  @ApiOperation({ summary: "Send a Slack notification" })
  sendSlack(@Body() dto: { message: string }) {
    return this.integrationsService.sendSlackNotification(dto.message);
  }
}
