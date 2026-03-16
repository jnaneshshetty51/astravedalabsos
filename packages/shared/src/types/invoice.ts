export type InvoiceStatus = "DRAFT" | "SENT" | "PAID" | "OVERDUE" | "CANCELLED";
export type PaymentMethod = "RAZORPAY" | "STRIPE" | "BANK_TRANSFER" | "CASH" | "OTHER";

export interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  clientId: string;
  projectId?: string;
  items: InvoiceItem[];
  subtotal: number;
  taxRate?: number;
  taxAmount?: number;
  total: number;
  currency: string;
  status: InvoiceStatus;
  dueDate: Date;
  paidAt?: Date;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Payment {
  id: string;
  invoiceId: string;
  amount: number;
  method: PaymentMethod;
  transactionId?: string;
  paidAt: Date;
  notes?: string;
}

export interface CreateInvoiceDto {
  clientId: string;
  projectId?: string;
  items: Omit<InvoiceItem, "id" | "total">[];
  taxRate?: number;
  currency?: string;
  dueDate: Date;
  notes?: string;
}
