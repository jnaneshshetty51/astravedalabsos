import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateInvoiceDto, InvoiceStatus } from './dto/create-invoice.dto';
import { UpdateInvoiceDto } from './dto/update-invoice.dto';
import { RecordPaymentDto } from './dto/record-payment.dto';

@Injectable()
export class InvoicesService {
  constructor(private readonly prisma: PrismaService) {}

  private async generateInvoiceNumber(): Promise<string> {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const prefix = `INV-${year}${month}-`;

    const last = await this.prisma.invoice.findFirst({
      where: { invoiceNumber: { startsWith: prefix } },
      orderBy: { invoiceNumber: 'desc' },
      select: { invoiceNumber: true },
    });

    let seq = 1;
    if (last) {
      const parts = last.invoiceNumber.split('-');
      seq = parseInt(parts[parts.length - 1], 10) + 1;
    }

    return `${prefix}${String(seq).padStart(3, '0')}`;
  }

  private calculateTotals(
    lineItems: { quantity: number; unitPrice: number }[],
    taxRate = 0,
    discount = 0,
  ) {
    const subtotal = lineItems.reduce(
      (sum, item) => sum + item.quantity * item.unitPrice,
      0,
    );
    const discountAmount = discount;
    const taxableAmount = subtotal - discountAmount;
    const taxAmount = taxableAmount * (taxRate / 100);
    const total = taxableAmount + taxAmount;
    return { subtotal, taxAmount, total };
  }

  async findAll(filters: {
    clientId?: string;
    status?: string;
    page?: number;
    limit?: number;
  }) {
    const { clientId, status } = filters;
    const page = Math.max(1, Number(filters.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(filters.limit) || 20));
    const skip = (page - 1) * limit;

    const where: any = {};
    if (clientId) where.clientId = clientId;
    if (status) where.status = status;

    const [invoices, total] = await Promise.all([
      this.prisma.invoice.findMany({
        where,
        skip,
        take: limit,
        include: {
          client: { select: { id: true, companyName: true } },
          project: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.invoice.count({ where }),
    ]);

    return {
      data: invoices,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: string) {
    const invoice = await this.prisma.invoice.findFirst({
      where: { id },
      include: {
        client: { select: { id: true, companyName: true, email: true, address: true } },
        project: { select: { id: true, name: true } },
        payments: true,
      },
    });

    if (!invoice) throw new NotFoundException(`Invoice ${id} not found`);
    return invoice;
  }

  async create(dto: CreateInvoiceDto) {
    const invoiceNumber = await this.generateInvoiceNumber();
    const { subtotal, taxAmount, total } = this.calculateTotals(
      dto.lineItems,
      dto.taxRate,
      dto.discount,
    );

    return this.prisma.invoice.create({
      data: {
        invoiceNumber,
        clientId: dto.clientId,
        projectId: dto.projectId,
        status: dto.status ?? InvoiceStatus.DRAFT,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
        currency: dto.currency ?? 'INR',
        taxRate: dto.taxRate ?? 0,
        discount: dto.discount ?? 0,
        subtotal,
        taxAmount,
        total,
        notes: dto.notes,
        items: dto.lineItems as any,
      },
    });
  }

  async update(id: string, dto: UpdateInvoiceDto) {
    const invoice = await this.findOne(id);
    if (invoice.status === InvoiceStatus.PAID) {
      throw new BadRequestException('Cannot update a paid invoice');
    }

    const updateData: any = { ...dto };

    if (dto.lineItems) {
      const { subtotal, taxAmount, total } = this.calculateTotals(
        dto.lineItems,
        dto.taxRate ?? Number(invoice.taxRate ?? 0),
        dto.discount ?? Number(invoice.discount ?? 0),
      );
      updateData.subtotal = subtotal;
      updateData.taxAmount = taxAmount;
      updateData.total = total;
      updateData.items = dto.lineItems;
      delete updateData.lineItems;
    }

    return this.prisma.invoice.update({ where: { id }, data: updateData });
  }

  async send(id: string) {
    const invoice = await this.findOne(id);
    if (invoice.status !== InvoiceStatus.DRAFT) {
      throw new BadRequestException('Only draft invoices can be sent');
    }

    return this.prisma.invoice.update({
      where: { id },
      data: { status: InvoiceStatus.SENT, sentAt: new Date() },
    });
  }

  async recordPayment(id: string, dto: RecordPaymentDto) {
    const invoice = await this.findOne(id);

    const totalPaid = invoice.payments.reduce((sum: number, p: any) => sum + Number(p.amount), 0);
    const remaining = Number(invoice.total) - totalPaid;

    if (dto.amount > remaining + 0.01) {
      throw new BadRequestException(
        `Payment amount (${dto.amount}) exceeds remaining balance (${remaining})`,
      );
    }

    const payment = await this.prisma.payment.create({
      data: {
        invoiceId: id,
        amount: dto.amount,
        method: (dto.method ?? "OTHER") as any,
        reference: dto.reference,
        paidAt: dto.paidAt ? new Date(dto.paidAt) : new Date(),
        notes: dto.notes,
      },
    });

    const newTotalPaid = totalPaid + dto.amount;
    const newStatus =
      newTotalPaid >= Number(invoice.total) - 0.01
        ? InvoiceStatus.PAID
        : InvoiceStatus.PARTIALLY_PAID;

    await this.prisma.invoice.update({
      where: { id },
      data: {
        status: newStatus,
        paidAt: newStatus === InvoiceStatus.PAID ? new Date() : undefined,
      },
    });

    return payment;
  }

  async generatePdfUrl(id: string): Promise<{ url: string }> {
    await this.findOne(id);
    return { url: `${process.env.API_URL ?? 'http://localhost:4000'}/invoices/${id}/pdf` };
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.invoice.delete({ where: { id } });
  }

  async getStats() {
    const [totalInvoiced, paid, overdue, draft] = await Promise.all([
      this.prisma.invoice.aggregate({
        where: {},
        _sum: { total: true },
      }),
      this.prisma.invoice.aggregate({
        where: { status: InvoiceStatus.PAID },
        _sum: { total: true },
      }),
      this.prisma.invoice.count({
        where: { status: InvoiceStatus.OVERDUE },
      }),
      this.prisma.invoice.count({
        where: { status: InvoiceStatus.DRAFT },
      }),
    ]);

    return {
      totalInvoiced: totalInvoiced._sum.total ?? 0,
      totalPaid: paid._sum.total ?? 0,
      overdueCount: overdue,
      draftCount: draft,
    };
  }
}
