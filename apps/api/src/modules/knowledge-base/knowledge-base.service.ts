import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

@Injectable()
export class KnowledgeBaseService {
  constructor(private prisma: PrismaService) {}

  async findAll(filters: { category?: string; search?: string; isPublished?: boolean } = {}) {
    const where: any = {};
    if (filters.category) where.category = filters.category;
    if (filters.isPublished !== undefined) where.isPublished = filters.isPublished;
    if (filters.search) {
      where.OR = [
        { title: { contains: filters.search, mode: "insensitive" } },
        { content: { contains: filters.search, mode: "insensitive" } },
      ];
    }
    return this.prisma.knowledgeArticle.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      select: { id: true, title: true, slug: true, category: true, authorId: true, isPublished: true, tags: true, createdAt: true, updatedAt: true },
    });
  }

  async findOne(idOrSlug: string) {
    const article = await this.prisma.knowledgeArticle.findFirst({
      where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }] },
    });
    if (!article) throw new NotFoundException("Article not found");
    return article;
  }

  async create(dto: any, authorId: string) {
    const slug = dto.title.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
    return this.prisma.knowledgeArticle.create({
      data: { ...dto, slug, authorId },
    });
  }

  async update(id: string, dto: any) {
    await this.findOne(id);
    return this.prisma.knowledgeArticle.update({ where: { id }, data: dto });
  }

  async publish(id: string) {
    return this.prisma.knowledgeArticle.update({ where: { id }, data: { isPublished: true } });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.knowledgeArticle.delete({ where: { id } });
  }
}
