import { Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import * as bcrypt from "bcryptjs";
import { PrismaService } from "../../prisma/prisma.service";

@Injectable()
export class PortalService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
  ) {}

  async login(email: string, password: string) {
    const user = await this.prisma.clientPortalUser.findUnique({ where: { email } });
    if (!user || !user.isActive) throw new UnauthorizedException("Invalid credentials");
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) throw new UnauthorizedException("Invalid credentials");

    const token = this.jwt.sign({ sub: user.id, clientId: user.clientId, type: "portal" });
    const { passwordHash, ...rest } = user;
    return { user: rest, accessToken: token };
  }

  async getMyProjects(clientId: string) {
    return this.prisma.project.findMany({
      where: { clientId },
      include: {
        _count: { select: { tasks: true } },
        tasks: {
          select: { status: true },
          where: { status: "DONE" },
        },
      },
      orderBy: { updatedAt: "desc" },
    });
  }

  async getMyInvoices(clientId: string) {
    return this.prisma.invoice.findMany({
      where: { clientId },
      orderBy: { createdAt: "desc" },
    });
  }

  async getProjectFiles(projectId: string, clientId: string) {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, clientId },
    });
    if (!project) throw new UnauthorizedException("Access denied");
    return this.prisma.file.findMany({
      where: { projectId },
      orderBy: { createdAt: "desc" },
    });
  }

  async getProjectProgress(projectId: string, clientId: string) {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, clientId },
      include: { _count: { select: { tasks: true } } },
    });
    if (!project) throw new UnauthorizedException("Access denied");

    const completedTasks = await this.prisma.task.count({
      where: { projectId, status: "DONE" },
    });

    const total = project._count.tasks;
    const progress = total > 0 ? Math.round((completedTasks / total) * 100) : 0;
    return { projectId, total, completedTasks, progress };
  }
}
