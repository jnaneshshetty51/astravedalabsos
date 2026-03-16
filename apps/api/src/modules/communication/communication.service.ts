import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateChannelDto } from './dto/create-channel.dto';
import { SendMessageDto } from './dto/send-message.dto';

@Injectable()
export class CommunicationService {
  constructor(private readonly prisma: PrismaService) {}

  async getChannels(_userId?: string) {
    return this.prisma.channel.findMany({
      include: {
        _count: { select: { messages: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createChannel(dto: CreateChannelDto, _userId?: string) {
    return this.prisma.channel.create({
      data: {
        name: dto.name,
        type: dto.type,
        projectId: dto.projectId,
        clientId: dto.clientId,
        isPrivate: dto.isPrivate ?? false,
      },
    });
  }

  async getMessages(
    channelId: string,
    pagination: { page?: number; limit?: number },
  ) {
    const page = Math.max(1, Number(pagination.page) || 1);
    const limit = Math.min(200, Math.max(1, Number(pagination.limit) || 50));
    const skip = (page - 1) * limit;

    const channel = await this.prisma.channel.findUnique({ where: { id: channelId } });
    if (!channel) throw new NotFoundException(`Channel ${channelId} not found`);

    const [messages, total] = await Promise.all([
      this.prisma.message.findMany({
        where: { channelId },
        skip,
        take: limit,
        include: {
          user: {
            select: { id: true, name: true, avatar: true },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.message.count({ where: { channelId } }),
    ]);

    return {
      data: messages.reverse(),
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async sendMessage(channelId: string, userId: string, dto: SendMessageDto) {
    const channel = await this.prisma.channel.findUnique({ where: { id: channelId } });
    if (!channel) throw new NotFoundException(`Channel ${channelId} not found`);

    return this.prisma.message.create({
      data: {
        channelId,
        userId,
        content: dto.content,
        metadata: (dto as any).metadata,
      },
      include: {
        user: {
          select: { id: true, name: true, avatar: true },
        },
      },
    });
  }
}
