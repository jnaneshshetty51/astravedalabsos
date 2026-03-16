import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

@Injectable()
export class ReportsService {
  constructor(private prisma: PrismaService) {}

  async getSalesReport(from?: Date, to?: Date) {
    const dateFilter = from && to ? { gte: from, lte: to } : undefined;
    const where = dateFilter ? { createdAt: dateFilter } : {};

    const [
      totalLeads,
      leadsByStatus,
      leadsBySource,
      dealsByStage,
      recentDeals,
      topSalespeople,
    ] = await Promise.all([
      this.prisma.lead.count({ where }),
      this.prisma.lead.groupBy({ by: ["status"], _count: true, where }),
      this.prisma.lead.groupBy({ by: ["source"], _count: true, where }),
      this.prisma.deal.groupBy({
        by: ["stage"],
        _count: true,
        _sum: { value: true },
        where: dateFilter ? { createdAt: dateFilter } : {},
      }),
      this.prisma.deal.findMany({
        where: { stage: "CLOSED_WON", ...(dateFilter ? { updatedAt: dateFilter } : {}) },
        include: { assignedTo: { select: { id: true, name: true } } },
        orderBy: { value: "desc" },
        take: 10,
      }),
      this.prisma.deal.groupBy({
        by: ["assignedToId"],
        where: { stage: "CLOSED_WON" },
        _count: true,
        _sum: { value: true },
      }),
    ]);

    const totalRevenue = recentDeals.reduce((s, d) => s + Number(d.value), 0);
    const conversionRate = totalLeads > 0
      ? (leadsByStatus.find((l) => l.status === "WON")?._count ?? 0) / totalLeads * 100
      : 0;

    return {
      totalLeads,
      leadsByStatus,
      leadsBySource,
      dealsByStage,
      totalRevenue,
      conversionRate: Math.round(conversionRate),
      topSalespeople,
    };
  }

  async getProjectsReport(from?: Date, to?: Date) {
    const where = from && to ? { createdAt: { gte: from, lte: to } } : {};

    const [projectsByStatus, taskCompletion, recentProjects] = await Promise.all([
      this.prisma.project.groupBy({ by: ["status"], _count: true }),
      this.prisma.task.groupBy({
        by: ["status"],
        _count: true,
        where,
      }),
      this.prisma.project.findMany({
        take: 10,
        orderBy: { createdAt: "desc" },
        include: {
          client: { select: { companyName: true } },
          _count: { select: { tasks: true } },
        },
      }),
    ]);

    const totalTasks = taskCompletion.reduce((s, t) => s + t._count, 0);
    const completedTasks = taskCompletion.find((t) => t.status === "DONE")?._count ?? 0;
    const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    return { projectsByStatus, taskCompletion, completionRate, recentProjects };
  }

  async getMarketingReport() {
    const [campaigns, leadsBySource, totalCampaignSpend] = await Promise.all([
      this.prisma.campaign.findMany({ orderBy: { spend: "desc" }, take: 10 }),
      this.prisma.lead.groupBy({ by: ["source"], _count: true }),
      this.prisma.campaign.aggregate({ _sum: { spend: true, leads: true } }),
    ]);

    const avgCpl =
      totalCampaignSpend._sum.leads && totalCampaignSpend._sum.spend
        ? Number(totalCampaignSpend._sum.spend) / totalCampaignSpend._sum.leads
        : 0;

    return { campaigns, leadsBySource, totalSpend: totalCampaignSpend._sum.spend, avgCpl };
  }

  async getTeamReport() {
    const [tasksByUser, projectsByManager] = await Promise.all([
      this.prisma.task.groupBy({
        by: ["assignedToId"],
        _count: true,
        where: { assignedToId: { not: null } },
      }),
      this.prisma.project.groupBy({
        by: ["managerId"],
        _count: true,
        where: { managerId: { not: null } },
      }),
    ]);

    const users = await this.prisma.user.findMany({
      select: { id: true, name: true, role: true },
      where: { isActive: true },
    });

    const enriched = users.map((u) => ({
      ...u,
      assignedTasks: tasksByUser.find((t) => t.assignedToId === u.id)?._count ?? 0,
      managedProjects: projectsByManager.find((p) => p.managerId === u.id)?._count ?? 0,
    }));

    return { users: enriched };
  }
}
