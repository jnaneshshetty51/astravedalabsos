import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateTaskDto, TaskStatus, TaskPriority } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';

@Injectable()
export class TasksService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(filters: {
    projectId?: string;
    assignedToId?: string;
    status?: string;
    priority?: string;
    page?: number;
    limit?: number;
  }) {
    const { projectId, assignedToId, status, priority } = filters;
    const page = Math.max(1, Number(filters.page) || 1);
    const limit = Math.min(200, Math.max(1, Number(filters.limit) || 50));
    const skip = (page - 1) * limit;

    const where: any = {};
    if (projectId) where.projectId = projectId;
    if (assignedToId) where.assignedToId = assignedToId;
    if (status) where.status = status;
    if (priority) where.priority = priority;

    const [tasks, total] = await Promise.all([
      this.prisma.task.findMany({
        where,
        skip,
        take: limit,
        include: {
          assignedTo: {
            select: { id: true, name: true, avatar: true },
          },
          project: { select: { id: true, name: true } },
          createdBy: { select: { id: true, name: true } },
        },
        orderBy: [{ status: 'asc' }, { order: 'asc' }, { createdAt: 'desc' }],
      }),
      this.prisma.task.count({ where }),
    ]);

    return {
      data: tasks,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: string) {
    const task = await this.prisma.task.findFirst({
      where: { id },
      include: {
        assignedTo: {
          select: { id: true, name: true, avatar: true },
        },
        project: { select: { id: true, name: true } },
        createdBy: { select: { id: true, name: true } },
        comments: {
          include: {
            user: { select: { id: true, name: true, avatar: true } },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!task) throw new NotFoundException(`Task ${id} not found`);
    return task;
  }

  async create(dto: CreateTaskDto, userId: string) {
    const maxOrderTask = await this.prisma.task.findFirst({
      where: { projectId: dto.projectId },
      orderBy: { order: 'desc' },
      select: { order: true },
    });

    return this.prisma.task.create({
      data: {
        ...dto,
        status: dto.status ?? TaskStatus.TODO,
        priority: dto.priority ?? TaskPriority.MEDIUM,
        order: dto.order ?? (maxOrderTask ? maxOrderTask.order + 1 : 0),
        createdById: userId,
      },
    });
  }

  async update(id: string, dto: UpdateTaskDto, userId: string) {
    await this.findOne(id);
    return this.prisma.task.update({ where: { id }, data: dto });
  }

  async updateStatus(id: string, status: TaskStatus, userId: string) {
    const task = await this.findOne(id);

    const updated = await this.prisma.task.update({
      where: { id },
      data: { status, completedAt: status === TaskStatus.DONE ? new Date() : null },
    });

    await this.prisma.activity.create({
      data: {
        action: 'STATUS_CHANGED',
        entityType: 'Task',
        entityId: id,
        userId,
        metadata: { fromStatus: task.status, toStatus: status },
      },
    });

    return updated;
  }

  async reorder(taskId: string, newOrder: number) {
    return this.prisma.task.update({
      where: { id: taskId },
      data: { order: newOrder },
    });
  }

  async addComment(taskId: string, userId: string, content: string) {
    await this.findOne(taskId);
    return this.prisma.taskComment.create({
      data: { taskId, userId, content },
      include: {
        user: { select: { id: true, name: true, avatar: true } },
      },
    });
  }

  async getComments(taskId: string) {
    await this.findOne(taskId);
    return this.prisma.taskComment.findMany({
      where: { taskId },
      include: {
        user: { select: { id: true, name: true, avatar: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.task.delete({ where: { id } });
  }

  async getKanbanBoard(projectId: string) {
    const statuses = Object.values(TaskStatus);
    const tasksByStatus = await Promise.all(
      statuses.map(async (status) => {
        const tasks = await this.prisma.task.findMany({
          where: { projectId, status },
          include: {
            assignedTo: {
              select: { id: true, name: true, avatar: true },
            },
          },
          orderBy: { order: 'asc' },
        });
        return { status, tasks, count: tasks.length };
      }),
    );

    return tasksByStatus;
  }
}
