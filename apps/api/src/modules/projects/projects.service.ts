import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import {
  CreateProjectDto,
  ProjectStatus,
  ProjectType,
} from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { CreateMilestoneDto } from './dto/create-milestone.dto';

const INITIAL_TASKS_BY_TYPE: Record<string, string[]> = {
  WEB_DEVELOPMENT: [
    'Requirements gathering',
    'Design mockups',
    'Frontend development',
    'Backend development',
    'Testing & QA',
    'Deployment',
  ],
  MOBILE_APP: [
    'Requirements gathering',
    'UI/UX design',
    'iOS development',
    'Android development',
    'Testing',
    'App store submission',
  ],
  APP_DEVELOPMENT: [
    'Requirements gathering',
    'UI/UX design',
    'Development',
    'Testing',
    'Deployment',
  ],
  BRANDING: [
    'Discovery session',
    'Brand strategy',
    'Logo design',
    'Brand guidelines',
    'Delivery',
  ],
  SEO: [
    'Site audit',
    'Keyword research',
    'On-page optimization',
    'Content strategy',
    'Link building',
    'Reporting',
  ],
  SOCIAL_MEDIA: [
    'Content calendar',
    'Content creation',
    'Scheduling',
    'Community management',
    'Analytics review',
  ],
};

@Injectable()
export class ProjectsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(filters: {
    clientId?: string;
    type?: string;
    status?: string;
    page?: number;
    limit?: number;
  }) {
    const { clientId, type, status } = filters;
    const page = Math.max(1, Number(filters.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(filters.limit) || 20));
    const skip = (page - 1) * limit;

    const where: any = {};
    if (clientId) where.clientId = clientId;
    if (type) where.type = type;
    if (status) where.status = status;

    const [projects, total] = await Promise.all([
      this.prisma.project.findMany({
        where,
        skip,
        take: limit,
        include: {
          client: { select: { id: true, companyName: true } },
          _count: { select: { tasks: true, members: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.project.count({ where }),
    ]);

    return {
      data: projects,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: string) {
    const project = await this.prisma.project.findFirst({
      where: { id },
      include: {
        client: { select: { id: true, companyName: true, email: true } },
        tasks: {
          select: {
            id: true,
            title: true,
            status: true,
            priority: true,
            assignedTo: { select: { id: true, name: true } },
          },
          orderBy: { order: 'asc' },
        },
        members: {
          include: {
            user: { select: { id: true, name: true, email: true, avatar: true } },
          },
        },
        milestones: { orderBy: { dueDate: 'asc' } },
      },
    });

    if (!project) throw new NotFoundException(`Project ${id} not found`);
    return project;
  }

  async create(dto: CreateProjectDto, userId: string) {
    const project = await this.prisma.project.create({
      data: {
        name: dto.name,
        description: dto.description,
        clientId: dto.clientId!,
        type: (dto.type ?? 'OTHER') as any,
        status: dto.status ?? ProjectStatus.PLANNING,
        startDate: dto.startDate ? new Date(dto.startDate) : undefined,
        endDate: dto.endDate ? new Date(dto.endDate) : undefined,
        budget: dto.budget,
        currency: (dto as any).currency ?? 'INR',
        managerId: userId,
        members: {
          create: [{ userId, role: 'OWNER' }],
        },
      },
    });

    const taskTemplates = INITIAL_TASKS_BY_TYPE[dto.type ?? ''] ?? [];
    if (taskTemplates.length > 0) {
      await this.prisma.task.createMany({
        data: taskTemplates.map((title, index) => ({
          title,
          projectId: project.id,
          status: 'TODO',
          priority: 'MEDIUM',
          order: index,
          createdById: userId,
        })),
      });
    }

    return project;
  }

  async update(id: string, dto: UpdateProjectDto) {
    await this.findOne(id);
    return this.prisma.project.update({ where: { id }, data: dto });
  }

  async updateStatus(id: string, status: ProjectStatus, userId: string) {
    await this.findOne(id);
    const updated = await this.prisma.project.update({
      where: { id },
      data: { status },
    });

    await this.prisma.activity.create({
      data: {
        action: 'STATUS_CHANGED',
        entityType: 'Project',
        entityId: id,
        userId,
        metadata: { status },
      },
    });

    return updated;
  }

  async addMember(projectId: string, userId: string, role: string) {
    await this.findOne(projectId);
    return this.prisma.projectMember.upsert({
      where: { projectId_userId: { projectId, userId } },
      create: { projectId, userId, role },
      update: { role },
    });
  }

  async removeMember(projectId: string, userId: string) {
    await this.findOne(projectId);
    return this.prisma.projectMember.delete({
      where: { projectId_userId: { projectId, userId } },
    });
  }

  async addMilestone(projectId: string, dto: CreateMilestoneDto) {
    await this.findOne(projectId);
    return this.prisma.milestone.create({
      data: {
        name: (dto as any).title ?? (dto as any).name ?? "Milestone",
        description: dto.description,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
        projectId,
      },
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.project.delete({ where: { id } });
  }

  async getStats() {
    const statuses = Object.values(ProjectStatus);
    const counts = await Promise.all(
      statuses.map(async (status) => ({
        status,
        count: await this.prisma.project.count({ where: { status } }),
      })),
    );

    const total = await this.prisma.project.count();
    return { byStatus: counts, total };
  }
}
