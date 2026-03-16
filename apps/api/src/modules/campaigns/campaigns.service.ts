import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

@Injectable()
export class CampaignsService {
  constructor(private prisma: PrismaService) {}

  async findAll(filters: { platform?: string; isActive?: boolean } = {}) {
    const where: any = {};
    if (filters.platform) where.platform = filters.platform;
    if (filters.isActive !== undefined) where.isActive = filters.isActive;
    return this.prisma.campaign.findMany({ where, orderBy: { createdAt: "desc" } });
  }

  async findOne(id: string) {
    const campaign = await this.prisma.campaign.findUnique({ where: { id } });
    if (!campaign) throw new NotFoundException("Campaign not found");
    return campaign;
  }

  async create(dto: any) {
    return this.prisma.campaign.create({ data: dto });
  }

  async update(id: string, dto: any) {
    await this.findOne(id);
    return this.prisma.campaign.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.campaign.delete({ where: { id } });
  }

  async getOverallMetrics() {
    const result = await this.prisma.campaign.aggregate({
      _sum: { spend: true, budget: true, leads: true, impressions: true, clicks: true },
      _avg: { cpl: true, roas: true },
      _count: true,
    });
    const activeCampaigns = await this.prisma.campaign.count({ where: { isActive: true } });
    return { ...result, activeCampaigns };
  }
}
