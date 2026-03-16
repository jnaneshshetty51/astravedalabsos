import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateDealDto, DealStage } from './dto/create-deal.dto';
import { UpdateDealDto } from './dto/update-deal.dto';
import { CreateProposalDto } from './dto/create-proposal.dto';

@Injectable()
export class DealsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(filters: {
    stage?: string;
    page?: number;
    limit?: number;
    assignedToId?: string;
  }) {
    const { stage, assignedToId } = filters;
    const page = Math.max(1, Number(filters.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(filters.limit) || 20));
    const skip = (page - 1) * limit;

    const where: any = {};
    if (stage) where.stage = stage;
    if (assignedToId) where.assignedToId = assignedToId;

    const [deals, total] = await Promise.all([
      this.prisma.deal.findMany({
        where,
        skip,
        take: limit,
        include: {
          assignedTo: {
            select: { id: true, name: true, email: true },
          },
          client: { select: { id: true, companyName: true } },
          lead: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.deal.count({ where }),
    ]);

    return {
      data: deals,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: string) {
    const deal = await this.prisma.deal.findFirst({
      where: { id },
      include: {
        assignedTo: {
          select: { id: true, name: true, email: true },
        },
        client: { select: { id: true, companyName: true } },
        lead: { select: { id: true, name: true, email: true } },
        proposals: true,
      },
    });

    if (!deal) throw new NotFoundException(`Deal ${id} not found`);
    return deal;
  }

  async create(dto: CreateDealDto, userId: string) {
    return this.prisma.deal.create({
      data: {
        title: dto.title,
        value: dto.value,
        currency: dto.currency ?? 'INR',
        stage: (dto.stage ?? DealStage.PROSPECT) as any,
        expectedCloseDate: dto.expectedCloseDate ? new Date(dto.expectedCloseDate) : undefined,
        leadId: dto.leadId,
        clientId: dto.clientId,
        notes: (dto as any).description,
        assignedToId: userId,
      },
    });
  }

  async update(id: string, dto: UpdateDealDto, _userId: string) {
    await this.findOne(id);
    return this.prisma.deal.update({
      where: { id },
      data: dto as any,
    });
  }

  async updateStage(id: string, stage: DealStage, userId: string) {
    const deal = await this.findOne(id);

    const updated = await this.prisma.deal.update({
      where: { id },
      data: { stage: stage as any },
    });

    await this.prisma.activity.create({
      data: {
        action: 'STAGE_CHANGED',
        entityType: 'Deal',
        entityId: id,
        userId,
        metadata: { fromStage: deal.stage, toStage: stage },
      },
    });

    return updated;
  }

  async createProposal(dealId: string, dto: CreateProposalDto) {
    await this.findOne(dealId);
    return this.prisma.proposal.create({
      data: {
        dealId,
        title: dto.title,
        content: {
          amount: dto.amount,
          description: dto.description ?? '',
          validUntil: dto.validUntil,
          fileUrl: dto.fileUrl,
        },
        pdfUrl: dto.fileUrl,
      },
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.deal.delete({
      where: { id },
    });
  }

  async getKanbanBoard() {
    const stages = Object.values(DealStage);
    const dealsByStage = await Promise.all(
      stages.map(async (stage) => {
        const deals = await this.prisma.deal.findMany({
          where: { stage: stage as any },
          include: {
            assignedTo: {
              select: { id: true, name: true },
            },
            client: { select: { id: true, companyName: true } },
          },
          orderBy: { createdAt: 'desc' },
        });
        return { stage, deals, count: deals.length };
      }),
    );

    return dealsByStage;
  }
}
