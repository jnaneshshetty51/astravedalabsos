"use client";

import { useParams } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { quotationsApi } from "@/lib/api";
import { format } from "date-fns";
import { 
  CheckCircle, 
  XCircle, 
  Download, 
  FileText, 
  Loader2, 
  AlertCircle,
  Building2,
  Calendar,
  CreditCard
} from "lucide-react";
import { useState } from "react";

const fmt = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(n);

export default function PublicQuotationPage() {
  const { id } = useParams() as { id: string };
  const queryClient = useQueryClient();
  const [isExporting, setIsExporting] = useState(false);

  const { data: quotation, isLoading, error } = useQuery({
    queryKey: ["quotations", "public", id],
    queryFn: () => quotationsApi.get(id).then((r) => r.data),
  });

  const updateStatusMutation = useMutation({
    mutationFn: (status: string) => quotationsApi.updateStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["quotations", "public", id] });
    },
  });

  const handleDownload = async () => {
    setIsExporting(true);
    try {
      // In a real app, this would trigger path to a PDF generation service or use html2canvas/jspdf
      // For now, we utilize the browser's print functionality which is the cleanest
      window.print();
    } finally {
      setIsExporting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center gap-4">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <p className="text-sm font-medium text-muted-foreground">Loading quotation...</p>
      </div>
    );
  }

  if (error || !quotation) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center gap-4 text-center">
        <div className="rounded-full bg-destructive/10 p-4 text-destructive">
          <AlertCircle className="h-10 w-10" />
        </div>
        <div>
          <h2 className="text-xl font-bold">Quotation Not Found</h2>
          <p className="text-muted-foreground">This quotation may have expired or been removed.</p>
        </div>
      </div>
    );
  }

  const items = Array.isArray(quotation.items) ? quotation.items : [];
  const isActionable = quotation.status === 'SENT' || quotation.status === 'DRAFT';

  return (
    <div className="mx-auto max-w-4xl animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Action Header */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between print:hidden">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Review Quotation</h1>
          <p className="text-muted-foreground text-sm">Please review the details below and take action.</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleDownload}
            disabled={isExporting}
            className="inline-flex h-10 items-center gap-2 rounded-xl border bg-white px-4 text-sm font-semibold shadow-sm transition-all hover:bg-slate-50 disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            Download PDF
          </button>
          
          {isActionable && (
            <>
              <button
                onClick={() => updateStatusMutation.mutate("REJECTED")}
                disabled={updateStatusMutation.isPending}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 text-sm font-semibold text-red-600 transition-all hover:bg-red-100 disabled:opacity-50"
              >
                <XCircle className="h-4 w-4" />
                Reject
              </button>
              <button
                onClick={() => updateStatusMutation.mutate("APPROVED")}
                disabled={updateStatusMutation.isPending}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-white shadow-lg shadow-primary/20 transition-all hover:bg-primary/90 hover:scale-[1.02] active:scale-95 disabled:opacity-50"
              >
                <CheckCircle className="h-4 w-4" />
                Approve & Proceed
              </button>
            </>
          )}
        </div>
      </div>

      {/* Status Banner */}
      {!isActionable && (
        <div className={`mb-8 flex items-center gap-3 rounded-2xl border p-4 print:hidden ${
          quotation.status === 'APPROVED' ? 'bg-green-50 border-green-200 text-green-800' :
          quotation.status === 'REJECTED' ? 'bg-red-50 border-red-200 text-red-800' :
          'bg-slate-50 border-slate-200 text-slate-800'
        }`}>
          {quotation.status === 'APPROVED' ? (
            <CheckCircle className="h-5 w-5 text-green-600" />
          ) : quotation.status === 'REJECTED' ? (
            <XCircle className="h-5 w-5 text-red-600" />
          ) : (
            <FileText className="h-5 w-5 text-slate-600" />
          )}
          <p className="text-sm font-semibold">
            Status: {quotation.status}. {quotation.status === 'APPROVED' ? "Thank you for your approval!" : ""}
          </p>
        </div>
      )}

      {/* Quotation Document */}
      <div className="overflow-hidden rounded-3xl border bg-white shadow-2xl shadow-slate-200/50" id="quotation-document">
        <div className="p-8 sm:p-12">
          {/* Header */}
          <div className="flex flex-col gap-8 sm:flex-row sm:justify-between border-b pb-10">
            <div className="space-y-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary">
                <Building2 className="h-6 w-6 text-white" />
              </div>
              <div>
                <h2 className="text-3xl font-black tracking-tight text-slate-900 leading-none">QUOTATION</h2>
                <p className="mt-2 font-mono text-sm text-muted-foreground">#{quotation.quotationNumber}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-x-8 gap-y-4 text-right sm:grid-cols-1">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">Date Issued</p>
                <p className="text-sm font-semibold text-slate-900">{format(new Date(quotation.createdAt), "MMMM dd, yyyy")}</p>
              </div>
              {quotation.validUntil && (
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">Valid Until</p>
                  <p className="text-sm font-semibold text-slate-900">{format(new Date(quotation.validUntil), "MMMM dd, yyyy")}</p>
                </div>
              )}
            </div>
          </div>

          <div className="mt-10 grid gap-10 sm:grid-cols-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-3 flex items-center gap-2">
                <Building2 className="h-3 w-3" /> From
              </p>
              <div className="space-y-1">
                <p className="font-bold text-slate-900">Astraveda Labs</p>
                <p className="text-sm text-muted-foreground">Building 42, Innovation Hub</p>
                <p className="text-sm text-muted-foreground">contact@astravedalabs.com</p>
              </div>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-3 flex items-center gap-2 sm:justify-end">
                <CreditCard className="h-3 w-3" /> Bill To
              </p>
              <div className="space-y-1">
                <p className="font-bold text-slate-900">{quotation.client?.companyName || "Our Valued Client"}</p>
                <p className="text-sm text-muted-foreground">{quotation.client?.address || "Address not provided"}</p>
                <p className="text-sm text-muted-foreground">{quotation.client?.email}</p>
              </div>
            </div>
          </div>

          <div className="mt-12">
            <h3 className="mb-4 text-sm font-bold text-slate-900">Project: {quotation.title}</h3>
            <div className="overflow-hidden rounded-2xl border">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-6 py-4 font-bold text-slate-900">Description</th>
                    <th className="px-6 py-4 text-center font-bold text-slate-900">Qty</th>
                    <th className="px-6 py-4 text-right font-bold text-slate-900">Unit Price</th>
                    <th className="px-6 py-4 text-right font-bold text-slate-900">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {items.map((item: any, i: number) => (
                    <tr key={i} className="group transition-colors hover:bg-slate-50/50">
                      <td className="px-6 py-4 font-medium text-slate-700">{item.description}</td>
                      <td className="px-6 py-4 text-center text-slate-600">{item.quantity}</td>
                      <td className="px-6 py-4 text-right text-slate-600">{fmt(item.unitPrice)}</td>
                      <td className="px-6 py-4 text-right font-semibold text-slate-900">{fmt(item.quantity * item.unitPrice)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Totals */}
          <div className="mt-10 flex justify-end">
            <div className="w-full max-w-xs space-y-3">
              <div className="flex justify-between text-sm">
                <p className="text-muted-foreground">Subtotal</p>
                <p className="font-medium text-slate-900">{fmt(Number(quotation.subtotal))}</p>
              </div>
              {Number(quotation.discount) > 0 && (
                <div className="flex justify-between text-sm">
                  <p className="text-muted-foreground">Discount</p>
                  <p className="font-medium text-red-600">-{fmt(Number(quotation.discount))}</p>
                </div>
              )}
              {Number(quotation.taxAmount) > 0 && (
                <div className="flex justify-between text-sm">
                  <p className="text-muted-foreground">Tax ({Number(quotation.taxRate)}%)</p>
                  <p className="font-medium text-slate-900">{fmt(Number(quotation.taxAmount))}</p>
                </div>
              )}
              <div className="flex justify-between border-t pt-4">
                <p className="text-base font-bold text-slate-900">Total</p>
                <p className="text-xl font-black tracking-tight text-primary">{fmt(Number(quotation.total))}</p>
              </div>
            </div>
          </div>

          {/* Footer Notes */}
          {(quotation.notes || quotation.terms) && (
            <div className="mt-16 space-y-6 border-t pt-10">
              {quotation.notes && (
                <div>
                  <h4 className="mb-2 text-xs font-bold uppercase tracking-widest text-muted-foreground">Notes</h4>
                  <p className="text-sm text-slate-600 bg-slate-50 p-4 rounded-xl leading-relaxed">{quotation.notes}</p>
                </div>
              )}
              {quotation.terms && (
                <div>
                  <h4 className="mb-2 text-xs font-bold uppercase tracking-widest text-muted-foreground">Terms & Conditions</h4>
                  <p className="text-xs text-muted-foreground leading-relaxed italic">{quotation.terms}</p>
                </div>
              )}
            </div>
          )}

          <div className="mt-16 text-center text-[10px] text-muted-foreground uppercase tracking-[0.2em]">
            Generated by Astraveda CRM System
          </div>
        </div>
      </div>
    </div>
  );
}
