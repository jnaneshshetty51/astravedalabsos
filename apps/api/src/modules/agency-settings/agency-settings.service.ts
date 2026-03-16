import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { UpdateAgencyConfigDto } from './dto/update-agency-config.dto';
import * as nodemailer from 'nodemailer';

@Injectable()
export class AgencySettingsService {
  constructor(private readonly prisma: PrismaService) {}

  async getConfig() {
    let config = await (this.prisma as any).agencyConfig.findFirst();
    if (!config) {
      config = await (this.prisma as any).agencyConfig.create({
        data: { name: 'Astraveda Labs' },
      });
    }
    return config;
  }

  async updateConfig(dto: UpdateAgencyConfigDto) {
    const config = await this.getConfig();
    return (this.prisma as any).agencyConfig.update({
      where: { id: config.id },
      data: dto,
    });
  }

  async testSmtpConnection() {
    const config = await this.getConfig();
    if (!config.smtpHost || !config.smtpUser || !config.smtpPass) {
      return { success: false, message: 'SMTP credentials not configured' };
    }

    try {
      const transporter = nodemailer.createTransport({
        host: config.smtpHost,
        port: config.smtpPort || 587,
        secure: config.smtpPort === 465,
        auth: {
          user: config.smtpUser,
          pass: config.smtpPass,
        },
      });

      await transporter.verify();
      return { success: true, message: 'Connection successful!' };
    } catch (error: any) {
      return { success: false, message: error.message };
    }
  }
}

