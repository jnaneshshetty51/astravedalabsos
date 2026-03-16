import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class WebhooksService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return (this.prisma as any).webhookConfig.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(data: { url: string; description?: string; eventTypes: string[] }) {
    return (this.prisma as any).webhookConfig.create({
      data: {
        ...data,
      },
    });
  }

  async update(id: string, data: { url?: string; description?: string; eventTypes?: string[]; isActive?: boolean }) {
    return (this.prisma as any).webhookConfig.update({
      where: { id },
      data,
    });
  }

  async delete(id: string) {
    return (this.prisma as any).webhookConfig.delete({ where: { id } });
  }
}
