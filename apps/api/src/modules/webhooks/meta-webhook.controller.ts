import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  Res,
  HttpCode,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { Response } from 'express';
import { PrismaService } from '../../prisma/prisma.service';
import axios from 'axios';

@ApiTags('Meta Webhooks')
@Controller('webhooks/meta')
export class MetaWebhookController {
  private readonly logger = new Logger(MetaWebhookController.name);

  constructor(private readonly prisma: PrismaService) {}

  private async getMetaCred(key: string, envKey: string): Promise<string | null> {
    try {
      const cfg = await (this.prisma as any).integrationConfig.findUnique({
        where: { name: 'meta' },
      });
      if (cfg?.config?.[key] && cfg.config[key] !== '••••••••') {
        return cfg.config[key];
      }
    } catch (_) {}
    return process.env[envKey] ?? null;
  }

  /** Meta webhook verification handshake */
  @Get()
  @ApiOperation({ summary: 'Meta webhook verification' })
  async verify(
    @Query('hub.mode') mode: string,
    @Query('hub.verify_token') token: string,
    @Query('hub.challenge') challenge: string,
    @Res() res: Response,
  ) {
    const verifyToken = await this.getMetaCred('webhookVerifyToken', 'META_WEBHOOK_VERIFY_TOKEN');
    const expected = verifyToken || process.env.META_WEBHOOK_VERIFY_TOKEN || 'astravedalabs_verify';

    if (mode === 'subscribe' && token === expected) {
      this.logger.log('Meta webhook verified successfully');
      return res.status(200).send(challenge);
    }
    this.logger.warn(`Meta webhook verification failed: token=${token}`);
    return res.status(403).send('Forbidden');
  }

  /** Meta webhook event receiver */
  @Post()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Receive Meta webhook events' })
  async receive(@Body() body: any) {
    try {
      const entries = body?.entry ?? [];
      for (const entry of entries) {
        for (const change of entry.changes ?? []) {
          if (change.field === 'leadgen') {
            await this.handleLeadgen(change.value);
          } else if (change.field === 'messages') {
            await this.handleWhatsApp(change.value);
          }
        }
      }
    } catch (err: any) {
      this.logger.error('Meta webhook processing error', err?.message);
    }
    return { status: 'ok' };
  }

  private async handleLeadgen(value: any) {
    const leadgenId = value?.leadgen_id ?? value?.id;
    if (!leadgenId) return;

    // Dedup check
    const existing = await this.prisma.lead.findFirst({ where: { metaLeadId: String(leadgenId) } });
    if (existing) {
      this.logger.log(`Lead already exists for metaLeadId ${leadgenId}, skipping`);
      return;
    }

    const accessToken = await this.getMetaCred('accessToken', 'META_ACCESS_TOKEN');
    if (!accessToken) {
      this.logger.warn('No Meta access token configured, cannot fetch lead data');
      return;
    }

    // Fetch lead data from Graph API
    let leadData: any = {};
    try {
      const resp = await axios.get(`https://graph.facebook.com/v18.0/${leadgenId}`, {
        params: {
          access_token: accessToken,
          fields: 'field_data,ad_id,ad_name,adset_id,adset_name,campaign_id,campaign_name,form_id,created_time',
        },
      });
      leadData = resp.data;
    } catch (err: any) {
      this.logger.warn(`Could not fetch lead data from Graph API: ${err?.message}`);
    }

    // Parse field_data into a map
    const fields: Record<string, string> = {};
    for (const f of leadData?.field_data ?? []) {
      fields[f.name?.toLowerCase().replace(/\s+/g, '_')] = Array.isArray(f.values) ? f.values[0] : f.value;
    }

    const name = fields.full_name ?? fields.name ?? fields.first_name
      ? `${fields.first_name ?? ''} ${fields.last_name ?? ''}`.trim()
      : 'Meta Lead';
    const phone = fields.phone_number ?? fields.phone ?? '';
    const email = fields.email ?? undefined;

    // Find admin/sales users for notification
    const admins = await this.prisma.user.findMany({
      where: { role: { in: ['SUPER_ADMIN', 'ADMIN', 'SALES'] as any[] }, isActive: true },
      select: { id: true },
      take: 5,
    });

    // Create the lead
    const lead = await this.prisma.lead.create({
      data: {
        name: name || 'Meta Lead',
        phone: phone || '0000000000',
        email,
        source: 'META_ADS',
        status: 'NEW',
        campaign: leadData?.campaign_name ?? value?.campaign_name ?? undefined,
        adId: String(leadData?.ad_id ?? value?.ad_id ?? ''),
        adsetId: String(leadData?.adset_id ?? value?.adset_id ?? ''),
        leadFormId: String(leadData?.form_id ?? value?.form_id ?? ''),
        metaLeadId: String(leadgenId),
      },
    });

    this.logger.log(`Created lead from Meta webhook: ${lead.id} (${lead.name})`);

    // Auto-create a follow-up task
    const adminUser = admins[0];
    if (adminUser) {
      const project = await this.prisma.project.findFirst({ orderBy: { createdAt: 'desc' }, select: { id: true } });
      if (project) {
        await this.prisma.task.create({
          data: {
            title: `Follow up with ${lead.name} (Meta Lead)`,
            projectId: project.id,
            createdById: adminUser.id,
            assignedToId: adminUser.id,
            priority: 'HIGH',
            dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000),
            tags: ['meta-lead', 'follow-up'],
          },
        });
      }

      // Send in-app notifications
      for (const admin of admins) {
        await this.prisma.notification.create({
          data: {
            userId: admin.id,
            type: 'NEW_LEAD',
            title: 'New Meta Lead',
            body: `${lead.name} submitted a form via Meta Ads`,
            link: `/leads`,
            metadata: { leadId: lead.id },
          },
        });
      }
    }
  }

  private async handleWhatsApp(value: any) {
    const phone = value?.messages?.[0]?.from ?? value?.from;
    if (!phone) return;
    this.logger.log(`WhatsApp message received from ${phone}`);
    // Match to existing lead by phone and log
    await this.prisma.lead.findFirst({ where: { phone } }).catch(() => null);
  }
}
