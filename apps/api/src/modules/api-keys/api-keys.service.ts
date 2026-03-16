import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import * as crypto from 'crypto';

@Injectable()
export class ApiKeysService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return (this.prisma as any).apiKey.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(name: string) {
    const key = `ak_${crypto.randomBytes(24).toString('hex')}`;
    return (this.prisma as any).apiKey.create({
      data: {
        name,
        key,
      },
    });
  }

  async toggleActive(id: string) {
    const apiKey = await (this.prisma as any).apiKey.findUnique({ where: { id } });
    if (!apiKey) throw new NotFoundException('API Key not found');

    return (this.prisma as any).apiKey.update({
      where: { id },
      data: { isActive: !apiKey.isActive },
    });
  }

  async delete(id: string) {
    return (this.prisma as any).apiKey.delete({ where: { id } });
  }

  async validateKey(key: string) {
    const apiKey = await (this.prisma as any).apiKey.findUnique({ where: { key } });
    if (!apiKey || !apiKey.isActive) return null;

    await (this.prisma as any).apiKey.update({
      where: { id: apiKey.id },
      data: { lastUsed: new Date() },
    });

    return apiKey;
  }
}
