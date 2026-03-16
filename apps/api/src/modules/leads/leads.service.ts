import { Injectable, NotFoundException } from "@nestjs/common";
import { LeadStatus, LeadSource } from "@prisma/client";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateLeadDto } from "./dto/create-lead.dto";
import { UpdateLeadDto } from "./dto/update-lead.dto";

export interface LeadFilters {
  status?: LeadStatus;
  source?: LeadSource;
  assignedToId?: string;
  search?: string;
  page?: number;
  limit?: number;
}

@Injectable()
export class LeadsService {
  constructor(private prisma: PrismaService) {}

  async findAll(filters: LeadFilters = {}) {
    const { status, source, assignedToId, search } = filters;
    const page = Math.max(1, Number(filters.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(filters.limit) || 20));
    const where: any = {};

    if (status) where.status = status;
    if (source) where.source = source;
    if (assignedToId) where.assignedToId = assignedToId;
    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
        { company: { contains: search, mode: "insensitive" } },
        { phone: { contains: search, mode: "insensitive" } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.lead.findMany({
        where,
        include: { assignedTo: { select: { id: true, name: true, avatar: true } } },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.lead.count({ where }),
    ]);

    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async findOne(id: string) {
    const lead = await this.prisma.lead.findUnique({
      where: { id },
      include: {
        assignedTo: { select: { id: true, name: true, avatar: true } },
        deal: true,
        activities: {
          include: { user: { select: { id: true, name: true } } },
          orderBy: { createdAt: "desc" },
          take: 20,
        },
      },
    });
    if (!lead) throw new NotFoundException(`Lead ${id} not found`);
    return lead;
  }

  async create(dto: CreateLeadDto, createdById: string) {
    const lead = await this.prisma.lead.create({
      data: {
        ...dto,
        status: "NEW",
      },
    });
    await this.prisma.activity.create({
      data: {
        userId: createdById,
        action: "created",
        entityType: "Lead",
        entityId: lead.id,
        leadId: lead.id,
      },
    });
    return lead;
  }

  async update(id: string, dto: UpdateLeadDto, userId: string) {
    await this.findOne(id);
    const lead = await this.prisma.lead.update({ where: { id }, data: dto });
    await this.prisma.activity.create({
      data: {
        userId,
        action: "updated",
        entityType: "Lead",
        entityId: id,
        leadId: id,
        metadata: { changes: Object.keys(dto) },
      },
    });
    return lead;
  }

  async updateStatus(id: string, status: LeadStatus, userId: string) {
    const lead = await this.findOne(id);
    const updated = await this.prisma.lead.update({ where: { id }, data: { status } });
    await this.prisma.activity.create({
      data: {
        userId,
        action: "status_changed",
        entityType: "Lead",
        entityId: id,
        leadId: id,
        metadata: { from: lead.status, to: status },
      },
    });
    return updated;
  }

  async assign(id: string, assignedToId: string, userId: string) {
    await this.findOne(id);
    const updated = await this.prisma.lead.update({ where: { id }, data: { assignedToId } });
    await this.prisma.activity.create({
      data: {
        userId,
        action: "assigned",
        entityType: "Lead",
        entityId: id,
        leadId: id,
        metadata: { assignedToId },
      },
    });
    // Create notification for assignee
    await this.prisma.notification.create({
      data: {
        userId: assignedToId,
        type: "NEW_LEAD",
        title: "Lead assigned to you",
        body: `You have been assigned a new lead`,
        link: `/leads/${id}`,
      },
    });
    return updated;
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.lead.delete({ where: { id } });
  }

  async getStats() {
    const [total, byStatus, bySource, recent] = await Promise.all([
      this.prisma.lead.count(),
      this.prisma.lead.groupBy({ by: ["status"], _count: true }),
      this.prisma.lead.groupBy({ by: ["source"], _count: true }),
      this.prisma.lead.count({
        where: { createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } },
      }),
    ]);
    return { total, byStatus, bySource, recentWeek: recent };
  }
}
