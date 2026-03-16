import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateQuotationDto, QuotationItemDto } from './dto/create-quotation.dto';
import { UpdateQuotationDto } from './dto/update-quotation.dto';
import { QuotationStatus } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';

@Injectable()
export class QuotationsService {
  constructor(private readonly prisma: PrismaService) {}

  // ─── Helpers ───────────────────────────────────────────────────────────────

  private async generateQuotationNumber(): Promise<string> {
    const now = new Date();
    const yyyymm = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
    const count = await this.prisma.quotation.count();
    return `QT-${yyyymm}-${String(count + 1).padStart(3, '0')}`;
  }

  private async generateInvoiceNumber(): Promise<string> {
    const now = new Date();
    const yyyymm = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
    const count = await this.prisma.invoice.count();
    return `INV-${yyyymm}-${String(count + 1).padStart(3, '0')}`;
  }

  private calculateTotals(
    items: QuotationItemDto[],
    taxRate = 0,
    discount = 0,
  ) {
    const subtotal = items.reduce(
      (sum, item) => sum + item.quantity * item.unitPrice,
      0,
    );
    const afterDiscount = subtotal - discount;
    const taxAmount = (afterDiscount * taxRate) / 100;
    const total = afterDiscount + taxAmount;
    return {
      subtotal: new Decimal(subtotal),
      taxAmount: new Decimal(taxAmount),
      total: new Decimal(total),
    };
  }

  // ─── CRUD ──────────────────────────────────────────────────────────────────

  async getStats() {
    const [total, draftCount, sentCount, approvedCount, rejectedCount, convertedCount, totalValueAgg] =
      await Promise.all([
        this.prisma.quotation.count(),
        this.prisma.quotation.count({ where: { status: QuotationStatus.DRAFT } }),
        this.prisma.quotation.count({ where: { status: QuotationStatus.SENT } }),
        this.prisma.quotation.count({ where: { status: QuotationStatus.APPROVED } }),
        this.prisma.quotation.count({ where: { status: QuotationStatus.REJECTED } }),
        this.prisma.quotation.count({ where: { status: QuotationStatus.CONVERTED } }),
        this.prisma.quotation.aggregate({ _sum: { total: true } }),
      ]);

    return {
      total,
      totalValue: totalValueAgg._sum.total ?? 0,
      draftCount,
      sentCount,
      approvedCount,
      rejectedCount,
      convertedCount,
    };
  }

  async findAll(filters: {
    clientId?: string;
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const { clientId, status, search } = filters;
    const page = Math.max(1, Number(filters.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(filters.limit) || 20));
    const skip = (page - 1) * limit;

    const where: any = {};
    if (clientId) where.clientId = clientId;
    if (status) where.status = status;
    if (search) {
      where.OR = [
        { quotationNumber: { contains: search, mode: 'insensitive' } },
        { title: { contains: search, mode: 'insensitive' } },
        { client: { companyName: { contains: search, mode: 'insensitive' } } },
      ];
    }

    const [quotations, total] = await Promise.all([
      this.prisma.quotation.findMany({
        where,
        skip,
        take: limit,
        include: {
          client: { select: { id: true, companyName: true, email: true } },
          deal: { select: { id: true, title: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.quotation.count({ where }),
    ]);

    return {
      data: quotations,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: string) {
    const quotation = await this.prisma.quotation.findUnique({
      where: { id },
      include: {
        client: true,
        deal: { select: { id: true, title: true, stage: true } },
      },
    });
    if (!quotation) throw new NotFoundException(`Quotation ${id} not found`);
    return quotation;
  }

  async create(dto: CreateQuotationDto) {
    const quotationNumber = await this.generateQuotationNumber();
    const { subtotal, taxAmount, total } = this.calculateTotals(
      dto.items,
      dto.taxRate ?? 0,
      dto.discount ?? 0,
    );

    return this.prisma.quotation.create({
      data: {
        quotationNumber,
        title: dto.title,
        clientId: dto.clientId,
        dealId: dto.dealId,
        items: dto.items as any,
        subtotal,
        taxRate: dto.taxRate ?? 0,
        taxAmount,
        discount: dto.discount ?? 0,
        total,
        currency: dto.currency ?? 'INR',
        status: dto.status ?? QuotationStatus.DRAFT,
        validUntil: dto.validUntil ? new Date(dto.validUntil) : null,
        notes: dto.notes,
        terms: dto.terms,
      },
      include: {
        client: { select: { id: true, companyName: true } },
      },
    });
  }

  async update(id: string, dto: UpdateQuotationDto) {
    const quotation = await this.findOne(id);
    if (quotation.status === QuotationStatus.CONVERTED) {
      throw new BadRequestException('Converted quotations cannot be updated');
    }

    const items = (dto.items ?? quotation.items) as QuotationItemDto[];
    const taxRate = dto.taxRate ?? Number(quotation.taxRate ?? 0);
    const discount = dto.discount ?? Number(quotation.discount ?? 0);
    const { subtotal, taxAmount, total } = this.calculateTotals(items, taxRate, discount);

    return this.prisma.quotation.update({
      where: { id },
      data: {
        ...(dto.title && { title: dto.title }),
        ...(dto.clientId && { clientId: dto.clientId }),
        ...(dto.dealId !== undefined && { dealId: dto.dealId }),
        ...(dto.items && { items: dto.items as any }),
        subtotal,
        taxRate,
        taxAmount,
        ...(dto.discount !== undefined && { discount: dto.discount }),
        total,
        ...(dto.currency && { currency: dto.currency }),
        ...(dto.status && { status: dto.status }),
        ...(dto.validUntil !== undefined && {
          validUntil: dto.validUntil ? new Date(dto.validUntil) : null,
        }),
        ...(dto.notes !== undefined && { notes: dto.notes }),
        ...(dto.terms !== undefined && { terms: dto.terms }),
      },
      include: {
        client: { select: { id: true, companyName: true } },
      },
    });
  }

  // ─── Status transitions ────────────────────────────────────────────────────

  async send(id: string) {
    const q = await this.findOne(id);
    if (q.status !== QuotationStatus.DRAFT) {
      throw new BadRequestException('Only DRAFT quotations can be sent');
    }
    return this.prisma.quotation.update({
      where: { id },
      data: { status: QuotationStatus.SENT },
    });
  }

  async approve(id: string) {
    const q = await this.findOne(id);
    if (q.status !== QuotationStatus.SENT) {
      throw new BadRequestException('Only SENT quotations can be approved');
    }
    return this.prisma.quotation.update({
      where: { id },
      data: { status: QuotationStatus.APPROVED },
    });
  }

  async reject(id: string) {
    const q = await this.findOne(id);
    if (
      q.status !== QuotationStatus.SENT &&
      q.status !== QuotationStatus.APPROVED
    ) {
      throw new BadRequestException('Only SENT or APPROVED quotations can be rejected');
    }
    return this.prisma.quotation.update({
      where: { id },
      data: { status: QuotationStatus.REJECTED },
    });
  }

  async convertToInvoice(id: string) {
    const q = await this.findOne(id);
    if (q.status !== QuotationStatus.APPROVED) {
      throw new BadRequestException('Only APPROVED quotations can be converted to invoices');
    }

    const invoiceNumber = await this.generateInvoiceNumber();
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 30);

    const invoice = await this.prisma.invoice.create({
      data: {
        invoiceNumber,
        clientId: q.clientId,
        items: q.items as any,
        subtotal: q.subtotal,
        taxRate: q.taxRate ?? 0,
        taxAmount: q.taxAmount ?? 0,
        total: q.total,
        currency: q.currency,
        status: 'DRAFT',
        dueDate,
        notes: q.notes,
      },
    });

    await this.prisma.quotation.update({
      where: { id },
      data: { status: QuotationStatus.CONVERTED, invoiceId: invoice.id },
    });

    return invoice;
  }

  async remove(id: string) {
    const q = await this.findOne(id);
    if (
      q.status !== QuotationStatus.DRAFT &&
      q.status !== QuotationStatus.REJECTED &&
      q.status !== QuotationStatus.EXPIRED
    ) {
      throw new BadRequestException(
        'Only DRAFT, REJECTED, or EXPIRED quotations can be deleted',
      );
    }
    return this.prisma.quotation.delete({ where: { id } });
  }
}
