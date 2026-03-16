import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateAutomationDto } from './dto/create-automation.dto';
import { UpdateAutomationDto } from './dto/update-automation.dto';
import { AutomationStatus } from '@prisma/client';

@Injectable()
export class AutomationService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return this.prisma.automation.findMany({
      include: {
        _count: { select: { steps: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const automation = await this.prisma.automation.findUnique({
      where: { id },
      include: { steps: { orderBy: { order: 'asc' } } },
    });

    if (!automation) throw new NotFoundException(`Automation ${id} not found`);
    return automation;
  }

  async create(dto: CreateAutomationDto) {
    return this.prisma.automation.create({
      data: {
        name: dto.name,
        description: dto.description,
        trigger: dto.trigger,
        conditions: dto.conditions ?? {},
        status: dto.status ?? AutomationStatus.DRAFT,
        steps: dto.steps
          ? {
              create: dto.steps.map((step, index) => ({
                action: step.action,
                config: step.config ?? {},
                order: step.order ?? index,
              })),
            }
          : undefined,
      },
      include: { steps: true },
    });
  }

  async update(id: string, dto: UpdateAutomationDto) {
    await this.findOne(id);

    const { steps, ...rest } = dto;

    if (steps) {
      await this.prisma.automationStep.deleteMany({ where: { automationId: id } });
      await this.prisma.automationStep.createMany({
        data: steps.map((step, index) => ({
          automationId: id,
          action: step.action,
          config: step.config ?? {},
          order: step.order ?? index,
        })),
      });
    }

    return this.prisma.automation.update({
      where: { id },
      data: rest as any,
      include: { steps: { orderBy: { order: 'asc' } } },
    });
  }

  async toggle(id: string) {
    const automation = await this.findOne(id);
    const newStatus =
      automation.status === AutomationStatus.ACTIVE
        ? AutomationStatus.INACTIVE
        : AutomationStatus.ACTIVE;

    return this.prisma.automation.update({
      where: { id },
      data: { status: newStatus },
    });
  }

  async triggerManual(id: string) {
    const automation = await this.findOne(id);

    await this.prisma.automation.update({
      where: { id },
      data: { lastRunAt: new Date(), runCount: { increment: 1 } },
    });

    return {
      message: `Automation "${automation.name}" triggered manually`,
      automationId: id,
      status: 'QUEUED',
    };
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.automation.delete({ where: { id } });
  }
}
