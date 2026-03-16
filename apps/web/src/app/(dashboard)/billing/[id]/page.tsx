"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { 
  ArrowLeft, 
  Download, 
  Send, 
  CreditCard, 
  Calendar, 
  Building2, 
  FolderKanban, 
  Clock,
  CheckCircle2,
  AlertCircle,
  FileText,
  Plus
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { invoicesApi } from "@/lib/api";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

const paymentSchema = z.object({
  amount: z.number().min(0.01, "Amount must be greater than 0"),
  method: z.string().min(1, "Payment method is required"),
  reference: z.string().optional(),
  paidAt: z.string().min(1, "Date is required"),
  notes: z.string().optional(),
});

type PaymentFormValues = z.infer<typeof paymentSchema>;

const STATUS_COLOR: Record<string, string> = {
  DRAFT: "bg-slate-100 text-slate-600",
  SENT: "bg-blue-100 text-blue-700",
  PAID: "bg-green-100 text-green-700",
  OVERDUE: "bg-red-100 text-red-700",
  CANCELLED: "bg-orange-100 text-orange-700",
  PARTIALLY_PAID: "bg-yellow-100 text-yellow-700",
};

function fmt(n: number | string | null | undefined) {
  if (n === null || n === undefined) return "₹0";
  return `₹${Number(n).toLocaleString("en-IN")}`;
}

export default function InvoiceDetailPage() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);

  const { data: invoice, isLoading } = useQuery({
    queryKey: ["invoices", id],
    queryFn: () => invoicesApi.get(id).then((r) => r.data),
  });

  const { register, handleSubmit, reset, formState: { errors } } = useForm<PaymentFormValues>({
    resolver: zodResolver(paymentSchema),
    defaultValues: {
      paidAt: new Date().toISOString().split("T")[0],
      method: "Bank Transfer",
    },
  });

  const sendMutation = useMutation({
    mutationFn: () => invoicesApi.send(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["invoices", id] });
      queryClient.invalidateQueries({ queryKey: ["invoices"] });
    },
  });

  const payMutation = useMutation({
    mutationFn: (data: PaymentFormValues) => invoicesApi.markPaid(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["invoices", id] });
      queryClient.invalidateQueries({ queryKey: ["invoices"] });
      setIsPaymentModalOpen(false);
      reset();
    },
  });

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        <p className="text-muted-foreground animate-pulse">Loading invoice details...</p>
      </div>
    );
  }

  if (!invoice) return <div className="p-8 text-center text-destructive font-bold">Invoice not found!</div>;

  const totalPaid = invoice.payments?.reduce((sum: number, p: any) => sum + p.amount, 0) || 0;
  const balance = invoice.total - totalPaid;

  const onRecordPayment = (data: PaymentFormValues) => {
    payMutation.mutate(data);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <button 
          onClick={() => router.back()}
          className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors group"
        >
          <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
          Back to Billing
        </button>
        <div className="flex items-center gap-3">
          <a 
            href={`https://api.agencyos.app/invoices/${id}/pdf`} 
            target="_blank"
            className="flex items-center gap-2 rounded-lg border bg-background px-4 py-2 text-sm font-medium hover:bg-muted transition-colors shadow-sm"
          >
            <Download className="h-4 w-4 text-muted-foreground" />
            PDF
          </a>
          {invoice.status === "DRAFT" && (
            <button 
              onClick={() => sendMutation.mutate()}
              disabled={sendMutation.isPending}
              className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 shadow-lg shadow-blue-200"
            >
              <Send className="h-4 w-4" />
              Send Invoice
            </button>
          )}
          {balance > 0 && invoice.status !== "DRAFT" && (
            <button 
              onClick={() => setIsPaymentModalOpen(true)}
              className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 shadow-lg shadow-primary/20"
            >
              <CreditCard className="h-4 w-4" />
              Record Payment
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-2xl border bg-card shadow-sm overflow-hidden border-t-4 border-t-primary/20">
            <div className="p-8">
              <div className="flex justify-between items-start mb-12">
                <div>
                  <h1 className="text-3xl font-black text-foreground tracking-tighter uppercase">{invoice.invoiceNumber}</h1>
                  <span className={cn(
                    "inline-block rounded-full px-3 py-1 text-xs font-black uppercase tracking-widest mt-2 shadow-sm ring-1 ring-inset",
                    STATUS_COLOR[invoice.status] || "bg-muted text-muted-foreground"
                  )}>
                    {invoice.status}
                  </span>
                </div>
                <div className="text-right space-y-1">
                  <p className="text-sm font-bold text-muted-foreground uppercase tracking-widest">Amount Due</p>
                  <p className="text-4xl font-black text-primary tracking-tighter">{fmt(balance)}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-12 border-y py-10 mb-10">
                <div className="space-y-4">
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground mb-3 flex items-center gap-2">
                       <Building2 className="h-3 w-3" /> Billed To
                    </p>
                    <p className="font-black text-lg leading-tight">{invoice.client?.name || invoice.client?.companyName}</p>
                    <p className="text-sm text-muted-foreground mt-1 whitespace-pre-wrap">{invoice.client?.address || "No address provided"}</p>
                    <p className="text-sm text-muted-foreground">{invoice.client?.email}</p>
                  </div>
                </div>
                <div className="space-y-6 text-right">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground mb-1">Issue Date</p>
                      <p className="text-sm font-bold">{format(new Date(invoice.createdAt), "dd MMM yyyy")}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground mb-1">Due Date</p>
                      <p className="text-sm font-bold">{invoice.dueDate ? format(new Date(invoice.dueDate), "dd MMM yyyy") : "—"}</p>
                    </div>
                  </div>
                  {invoice.project && (
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground mb-1">Project</p>
                      <p className="text-sm font-bold flex items-center justify-end gap-1.5 text-primary">
                        <FolderKanban className="h-3.5 w-3.5" />
                        {invoice.project.name}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-4">
                <table className="w-full">
                  <thead>
                    <tr className="border-b text-left text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground pb-4">
                      <th className="py-2">Description</th>
                      <th className="py-2 text-center w-24">Qty</th>
                      <th className="py-2 text-right w-32">Price</th>
                      <th className="py-2 text-right w-32">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {invoice.lineItems?.map((item: any, i: number) => (
                      <tr key={item.id || i}>
                        <td className="py-4 text-sm font-bold">{item.description}</td>
                        <td className="py-4 text-sm text-center font-medium text-muted-foreground">{item.quantity}</td>
                        <td className="py-4 text-sm text-right font-medium text-muted-foreground">{fmt(item.unitPrice)}</td>
                        <td className="py-4 text-sm text-right font-bold">{fmt(item.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-12 flex justify-end">
                <div className="w-72 space-y-3 p-6 rounded-2xl bg-muted/30">
                  <div className="flex justify-between text-sm">
                    <span className="font-bold text-muted-foreground uppercase tracking-widest text-[10px]">Subtotal</span>
                    <span className="font-bold">{fmt(invoice.subtotal)}</span>
                  </div>
                  {invoice.discount > 0 && (
                    <div className="flex justify-between text-sm text-orange-600">
                      <span className="font-bold uppercase tracking-widest text-[10px]">Discount</span>
                      <span className="font-bold">-{fmt(invoice.discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm">
                    <span className="font-bold text-muted-foreground uppercase tracking-widest text-[10px]">Tax ({invoice.taxRate}%)</span>
                    <span className="font-bold">{fmt(invoice.taxAmount)}</span>
                  </div>
                  <div className="flex justify-between text-xl pt-4 border-t-2 border-primary/20">
                    <span className="font-black uppercase tracking-tighter">Grand Total</span>
                    <span className="font-black text-primary">{fmt(invoice.total)}</span>
                  </div>
                </div>
              </div>

              {invoice.notes && (
                <div className="mt-12 p-6 rounded-2xl border bg-muted/10">
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground mb-2 flex items-center gap-2">
                    <FileText className="h-3 w-3" /> Notes & Payment Instructions
                  </p>
                  <p className="text-sm text-muted-foreground leading-relaxed italic">{invoice.notes}</p>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border bg-card p-6 shadow-sm">
            <h3 className="text-sm font-black uppercase tracking-widest mb-6 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-green-500" /> Payment History
            </h3>
            <div className="space-y-6">
              {invoice.payments && invoice.payments.length > 0 ? (
                invoice.payments.map((p: any) => (
                  <div key={p.id} className="relative pl-4 border-l-2 border-primary/20">
                    <div className="absolute -left-[5px] top-0 h-2 w-2 rounded-full bg-primary" />
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="text-sm font-bold">{fmt(p.amount)}</p>
                        <p className="text-[10px] font-black uppercase text-muted-foreground">{p.method}</p>
                      </div>
                      <p className="text-[10px] font-bold text-muted-foreground">{format(new Date(p.paidAt), "dd MMM yyyy")}</p>
                    </div>
                    {p.reference && <p className="text-[10px] mt-1 text-muted-foreground font-medium italic">Ref: {p.reference}</p>}
                  </div>
                ))
              ) : (
                <div className="text-center py-10 rounded-xl bg-muted/10 border border-dashed">
                   <Clock className="h-8 w-8 mx-auto text-muted-foreground/30 mb-2" />
                   <p className="text-xs text-muted-foreground font-bold uppercase tracking-widest">No payments yet</p>
                </div>
              )}
            </div>
          </div>

          <div className="rounded-2xl border bg-card p-6 shadow-sm ring-1 ring-primary/5">
            <h3 className="text-sm font-black uppercase tracking-widest mb-4">Invoice Timeline</h3>
            <div className="space-y-4">
              <div className="flex gap-3">
                <div className="h-8 w-8 rounded-full bg-green-50 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                </div>
                <div>
                  <p className="text-xs font-bold">Invoiced Created</p>
                  <p className="text-[10px] text-muted-foreground">{format(new Date(invoice.createdAt), "PPp")}</p>
                </div>
              </div>
              {invoice.sentAt && (
                <div className="flex gap-3">
                  <div className="h-8 w-8 rounded-full bg-blue-50 flex items-center justify-center shrink-0">
                    <Send className="h-4 w-4 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-xs font-bold">Sent to Client</p>
                    <p className="text-[10px] text-muted-foreground">{format(new Date(invoice.sentAt), "PPp")}</p>
                  </div>
                </div>
              )}
              {totalPaid > 0 && (
                <div className="flex gap-3">
                  <div className="h-8 w-8 rounded-full bg-orange-50 flex items-center justify-center shrink-0">
                    <CreditCard className="h-4 w-4 text-orange-600" />
                  </div>
                  <div>
                    <p className="text-xs font-bold">First Payment</p>
                    <p className="text-[10px] text-muted-foreground">{format(new Date(invoice.payments[0].paidAt), "PPp")}</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Record Payment Modal */}
      {isPaymentModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="bg-card w-full max-w-md rounded-2xl border shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-6 border-b">
              <h2 className="text-lg font-black uppercase tracking-tighter">Record Payment</h2>
              <button onClick={() => setIsPaymentModalOpen(false)} className="rounded-full p-2 hover:bg-muted transition-colors">
                <ArrowLeft className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit(onRecordPayment)} className="p-8 space-y-6">
              <div className="p-4 rounded-xl bg-primary/5 ring-1 ring-primary/10 mb-6">
                 <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1 text-center">Remaining Balance</p>
                 <p className="text-3xl font-black text-primary text-center tracking-tighter">{fmt(balance)}</p>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest">Amount *</label>
                  <input 
                    type="number" 
                    step="0.01"
                    {...register("amount", { valueAsNumber: true })} 
                    className="w-full rounded-xl border bg-background px-4 py-3 text-lg font-black focus:ring-2 focus:ring-primary appearance-none" 
                  />
                  {errors.amount && <p className="text-xs text-destructive font-bold">{errors.amount.message}</p>}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest">Method *</label>
                    <select {...register("method")} className="w-full rounded-xl border bg-background px-3 py-3 text-xs font-bold focus:ring-2 focus:ring-primary">
                      <option value="Bank Transfer">Bank Transfer</option>
                      <option value="Cash">Cash</option>
                      <option value="UPI">UPI / GPay</option>
                      <option value="Credit Card">Credit Card</option>
                      <option value="Check">Check</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest">Payment Date *</label>
                    <input type="date" {...register("paidAt")} className="w-full rounded-xl border bg-background px-3 py-2.5 text-xs font-bold focus:ring-2 focus:ring-primary" />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest">Reference #</label>
                  <input {...register("reference")} placeholder="TXN-1234..." className="w-full rounded-xl border bg-background px-4 py-3 text-xs font-bold focus:ring-2 focus:ring-primary" />
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest">Internal Notes</label>
                  <textarea {...register("notes")} rows={2} className="w-full rounded-xl border bg-background px-4 py-3 text-xs font-bold focus:ring-2 focus:ring-primary resize-none" />
                </div>
              </div>

              <div className="flex gap-3 pt-6">
                <button type="button" onClick={() => setIsPaymentModalOpen(false)} className="flex-1 rounded-xl border py-3 text-xs font-black uppercase tracking-widest hover:bg-muted transition-colors">Cancel</button>
                <button 
                  type="submit" 
                  disabled={payMutation.isPending} 
                  className="flex-1 rounded-xl bg-primary py-3 text-xs font-black uppercase tracking-widest text-white hover:bg-primary/90 disabled:opacity-50 transition-all shadow-lg shadow-primary/20"
                >
                  {payMutation.isPending ? "Recording..." : "Confirm Payment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
