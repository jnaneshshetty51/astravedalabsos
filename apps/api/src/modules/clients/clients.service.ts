import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateClientDto } from './dto/create-client.dto';
import { UpdateClientDto } from './dto/update-client.dto';
import { CreateContactDto } from './dto/create-contact.dto';

@Injectable()
export class ClientsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(filters: {
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const { status, search } = filters;
    const page = Math.max(1, Number(filters.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(filters.limit) || 20));
    const skip = (page - 1) * limit;

    const where: any = {};
    if (status) where.status = status;
    if (search) {
      where.OR = [
        { companyName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [clients, total] = await Promise.all([
      this.prisma.client.findMany({
        where,
        skip,
        take: limit,
        include: {
          _count: { select: { contacts: true, projects: true, invoices: true } },
        },
        orderBy: { companyName: 'asc' },
      }),
      this.prisma.client.count({ where }),
    ]);

    return {
      data: clients,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: string) {
    const client = await this.prisma.client.findUnique({
      where: { id },
      include: {
        contacts: true,
        projects: {
          select: {
            id: true,
            name: true,
            status: true,
            type: true,
            startDate: true,
            endDate: true,
          },
        },
        invoices: {
          select: {
            id: true,
            invoiceNumber: true,
            status: true,
            total: true,
            dueDate: true,
          },
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
      },
    });

    if (!client) throw new NotFoundException(`Client ${id} not found`);
    return client;
  }

  async create(dto: CreateClientDto) {
    return this.prisma.client.create({
      data: {
        companyName: dto.companyName,
        email: dto.email,
        phone: dto.phone,
        address: dto.address,
        city: dto.city,
        country: dto.country,
        website: dto.website,
        status: dto.status,
        contractValue: dto.contractValue,
        contractStartDate: dto.contractStartDate,
        contractRenewalDate: dto.contractRenewalDate,
        notes: dto.notes,
        accountManagerId: dto.accountManagerId,
      },
    });
  }

  async update(id: string, dto: UpdateClientDto) {
    await this.findOne(id);
    return this.prisma.client.update({ where: { id }, data: dto as any });
  }

  async addContact(clientId: string, contactDto: CreateContactDto) {
    await this.findOne(clientId);
    const { firstName, lastName, position, notes: _notes, ...rest } = contactDto as any;
    const name = [firstName, lastName].filter(Boolean).join(" ") || "Contact";
    return this.prisma.contactPerson.create({
      data: {
        ...rest,
        name,
        designation: position,
        clientId,
      },
    });
  }

  async removeContact(contactId: string) {
    const contact = await this.prisma.contactPerson.findUnique({
      where: { id: contactId },
    });
    if (!contact) throw new NotFoundException(`Contact ${contactId} not found`);
    return this.prisma.contactPerson.delete({ where: { id: contactId } });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.client.delete({ where: { id } });
  }
}
