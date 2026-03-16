import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class FilesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(filters: {
    projectId?: string;
    taskId?: string;
    page?: number;
    limit?: number;
  }) {
    const { projectId, taskId } = filters;
    const page = Math.max(1, Number(filters.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(filters.limit) || 20));
    const skip = (page - 1) * limit;

    const where: any = {};
    if (projectId) where.projectId = projectId;
    if (taskId) where.taskId = taskId;

    const [files, total] = await Promise.all([
      this.prisma.file.findMany({ where, skip, take: limit, orderBy: { createdAt: 'desc' } }),
      this.prisma.file.count({ where }),
    ]);

    return {
      data: files,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async getPresignedUploadUrl(
    filename: string,
    _mimeType: string,
    _projectId?: string,
  ): Promise<{ uploadUrl: string; fileUrl: string; key: string }> {
    const ext = filename.split('.').pop();
    const key = `uploads/${Date.now()}-${Math.random().toString(36).substring(2)}.${ext}`;
    const bucket = process.env.AWS_S3_BUCKET ?? 'agencyos-files';
    const region = process.env.AWS_REGION ?? 'us-east-1';
    const fileUrl = `https://${bucket}.s3.${region}.amazonaws.com/${key}`;
    const uploadUrl = `${fileUrl}?X-Amz-Signature=PLACEHOLDER&X-Amz-Expires=3600`;
    return { uploadUrl, fileUrl, key };
  }

  async create(dto: {
    name: string;
    url: string;
    size: number;
    mimeType: string;
    projectId?: string;
    taskId?: string;
  }, uploadedById: string) {
    return this.prisma.file.create({
      data: {
        name: dto.name,
        url: dto.url,
        size: dto.size,
        mimeType: dto.mimeType,
        projectId: dto.projectId,
        taskId: dto.taskId,
        uploadedById,
      },
    });
  }

  async remove(id: string) {
    const file = await this.prisma.file.findUnique({ where: { id } });
    if (!file) throw new NotFoundException(`File ${id} not found`);
    return this.prisma.file.delete({ where: { id } });
  }
}
