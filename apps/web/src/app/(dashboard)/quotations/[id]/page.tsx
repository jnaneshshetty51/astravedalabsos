"use client";

import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { quotationsApi } from "@/lib/api";
import { format } from "date-fns";
import {
  ArrowLeft,
  Download,
  Send,
  CheckCircle,
  XCircle,
  RefreshCw,
  Loader2,
  Pencil,
} from "lucide-react";
import { useState } from "react";

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmt = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);

const STATUS_COLORS: Record<string, string> = {
  DRAFT: "bg-slate-100 text-slate-600",
  SENT: "bg-blue-100 text-blue-700",
  APPROVED: "bg-green-100 text-green-700",
  REJECTED: "bg-red-100 text-red-700",
  EXPIRED: "bg-orange-100 text-orange-700",
  CONVERTED: "bg-purple-100 text-purple-700",
};

// ─── PDF download ─────────────────────────────────────────────────────────────

async function downloadPdf(quotationNumber: string) {
  const { default: jsPDF } = await import("jspdf");
  const { default: html2canvas } = await import("html2canvas");

  const el = document.getElementById("quotation-print");
  if (!el) return;

  const canvas = await html2canvas(el, { scale: 2, useCORS: true });
  const imgData = canvas.toDataURL("image/png");
  const pdf = new jsPDF("p", "mm", "a4");
  const pdfWidth = pdf.internal.pageSize.getWidth();
  const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
  pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);
  pdf.save(`${quotationNumber}.pdf`);
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function QuotationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [pdfLoading, setPdfLoading] = useState(false);

  const { data: quotation, isLoading } = useQuery({
    queryKey: ["quotation", id],
    queryFn: () => quotationsApi.get(id).then((r) => r.data),
  });

  const sendMutation = useMutation({
    mutationFn: () => quotationsApi.send(id),
    onSuccess: () => {
       queryClient.invalidateQueries({ queryKey: ["quotation", id] });
       queryClient.invalidateQueries({ queryKey: ["quotations"] });
    },
  });

  const approveMutation = useMutation({
    mutationFn: () => quotationsApi.approve(id),
    onSuccess: () => {
       queryClient.invalidateQueries({ queryKey: ["quotation", id] });
       queryClient.invalidateQueries({ queryKey: ["quotations"] });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: () => quotationsApi.reject(id),
    onSuccess: () => {
       queryClient.invalidateQueries({ queryKey: ["quotation", id] });
       queryClient.invalidateQueries({ queryKey: ["quotations"] });
    },
  });

  const convertMutation = useMutation({
    mutationFn: () => quotationsApi.convert(id),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["quotation", id] });
      queryClient.invalidateQueries({ queryKey: ["quotations"] });
      queryClient.invalidateQueries({ queryKey: ["invoices"] });
      router.push("/billing");
    },
  });

  const handleDownload = async () => {
    if (!quotation) return;
    setPdfLoading(true);
    try {
      await downloadPdf(quotation.quotationNumber);
    } finally {
      setPdfLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-[50vh] opacity-30">
        <Loader2 className="h-10 w-10 animate-spin mb-4" />
        <p className="text-xs font-black uppercase tracking-widest italic">Retrieving document...</p>
      </div>
    );
  }

  if (!quotation) {
    return (
      <div className="text-center py-20">
        <div className="mx-auto h-20 w-20 bg-muted/30 rounded-full flex items-center justify-center mb-6">
           <XCircle className="h-10 w-10 text-destructive/30" />
        </div>
        <h3 className="text-xl font-black tracking-tighter mb-2">Document Expunged</h3>
        <p className="text-sm text-muted-foreground font-medium mb-6">This quotation record no longer exists or access is denied.</p>
        <button onClick={() => router.back()} className="text-xs font-black uppercase underline tracking-widest text-primary">Return to Archive</button>
      </div>
    );
  }

  const items: any[] = Array.isArray(quotation.items) ? quotation.items : [];
  const subtotal = Number(quotation.subtotal);
  const discount = Number(quotation.discount ?? 0);
  const taxRate = Number(quotation.taxRate ?? 0);
  const taxAmount = Number(quotation.taxAmount ?? 0);
  const total = Number(quotation.total);

  const anyPending =
    sendMutation.isPending ||
    approveMutation.isPending ||
    rejectMutation.isPending ||
    convertMutation.isPending;

  return (
    <div className="relative flex flex-col lg:flex-row gap-8 items-start max-w-7xl mx-auto pb-20">
      {/* Document Sidebar (Action Bar) */}
      <div className="w-full lg:w-72 shrink-0 space-y-4 lg:sticky lg:top-8 order-last lg:order-first print:hidden">
        <button
          onClick={() => router.back()}
          className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-muted-foreground hover:text-foreground transition-colors mb-6"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to List
        </button>

        <div className="rounded-3xl border bg-card p-6 shadow-sm space-y-6">
           <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 mb-2">Quotation Status</p>
              <div className={`inline-flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-black uppercase tracking-tighter ${STATUS_COLORS[quotation.status] ?? ""}`}>
                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                {quotation.status}
              </div>
           </div>

           <div className="space-y-2">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60">Manage Document</p>
              <div className="grid gap-2">
                 {(quotation.status === "DRAFT" || quotation.status === "SENT") && (
                    <button
                      onClick={() => router.push(`/quotations?edit=${id}`)}
                      className="flex items-center justify-between w-full h-11 px-4 rounded-xl border font-bold text-sm bg-background hover:bg-muted transition-all"
                    >
                      <span>Edit Proposal</span>
                      <Pencil className="h-4 w-4 opacity-40" />
                    </button>
                  )}

                  {quotation.status === "DRAFT" && (
                    <button
                      onClick={() => sendMutation.mutate()}
                      disabled={anyPending}
                      className="flex items-center justify-between w-full h-11 px-4 rounded-xl bg-blue-600 font-bold text-sm text-white shadow-lg shadow-blue-500/20 hover:bg-blue-700 transition-all disabled:opacity-50"
                    >
                      <span>Send to Client</span>
                      {sendMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                    </button>
                  )}

                  {quotation.status === "SENT" && (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => approveMutation.mutate()}
                        disabled={anyPending}
                        className="flex flex-col items-center justify-center h-16 rounded-xl bg-emerald-600 font-bold text-xs text-white shadow-lg shadow-emerald-500/20 hover:bg-emerald-700 transition-all disabled:opacity-50"
                      >
                        <CheckCircle className="h-5 w-5 mb-1" />
                        Approve
                      </button>
                      <button
                        onClick={() => rejectMutation.mutate()}
                        disabled={anyPending}
                        className="flex flex-col items-center justify-center h-16 rounded-xl bg-rose-600 font-bold text-xs text-white shadow-lg shadow-rose-500/20 hover:bg-rose-700 transition-all disabled:opacity-50"
                      >
                        <XCircle className="h-5 w-5 mb-1" />
                        Reject
                      </button>
                    </div>
                  )}

                  {quotation.status === "APPROVED" && (
                    <button
                      onClick={() => convertMutation.mutate()}
                      disabled={anyPending}
                      className="flex items-center justify-between w-full h-11 px-4 rounded-xl bg-purple-600 font-bold text-sm text-white shadow-lg shadow-purple-500/20 hover:bg-purple-700 transition-all disabled:opacity-50"
                    >
                      <span>Convert to Invoice</span>
                      {convertMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4 shadow-pink-500" />}
                    </button>
                  )}

                  <button
                    onClick={handleDownload}
                    disabled={pdfLoading}
                    className="flex items-center justify-between w-full h-11 px-4 rounded-xl bg-foreground font-bold text-sm text-background hover:opacity-90 transition-all disabled:opacity-50"
                  >
                    <span>Download PDF</span>
                    {pdfLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4 opacity-40" />}
                  </button>
              </div>
           </div>

           {quotation.deal && (
              <div className="pt-6 border-t font-black">
                 <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 mb-2">Linked Deal</p>
                 <Link href={`/deals/${quotation.deal.id}`} className="text-xs text-primary hover:underline flex items-center gap-2">
                    <RefreshCw className="h-3 w-3" /> {quotation.deal.title}
                 </Link>
              </div>
           )}
        </div>
      </div>

      {/* ─── Printable document area ─── */}
      <div className="flex-1 w-full bg-slate-50/50 rounded-[3rem] p-4 sm:p-8 md:p-12 shadow-inner border border-black/5">
        <div
          id="quotation-print"
          className="bg-white text-gray-900 rounded-[2rem] shadow-2xl p-8 sm:p-12 md:p-16 min-h-[1120px] relative overflow-hidden"
          style={{ fontFamily: "'Inter', sans-serif" }}
        >
          {/* Subtle design element */}
          <div className="absolute top-0 right-0 h-40 w-40 bg-primary/5 rounded-bl-[10rem]" />

          {/* Header */}
          <div className="flex flex-col sm:flex-row items-start justify-between gap-8 mb-16 relative z-10">
            <div>
              <div className="h-12 w-12 bg-primary rounded-2xl flex items-center justify-center text-white font-black text-2xl mb-4">A</div>
              <h1 className="text-3xl font-black tracking-tighter text-gray-900">Astraveda Labs</h1>
              <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mt-1">Digital Marketing & Engineering</p>
              <div className="mt-6 space-y-1">
                <p className="text-xs font-medium text-gray-500">admin@astravedalabs.com</p>
                <p className="text-xs font-medium text-gray-500">Bangalore, India</p>
              </div>
            </div>
            <div className="text-left sm:text-right flex flex-col sm:items-end">
              <h2 className="text-5xl font-black text-gray-100 uppercase tracking-tighter leading-none mb-2">Quotation</h2>
              <p className="text-xl font-black tracking-tight text-gray-900">{quotation.quotationNumber}</p>
              <div className="mt-4 flex flex-wrap sm:justify-end gap-x-6 gap-y-2">
                 <div className="flex flex-col">
                   <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Issued On</p>
                   <p className="text-xs font-bold text-gray-700">{format(new Date(quotation.createdAt), "dd MMM yyyy")}</p>
                 </div>
                 {quotation.validUntil && (
                    <div className="flex flex-col">
                      <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Valid Until</p>
                      <p className="text-xs font-bold text-gray-700">{format(new Date(quotation.validUntil), "dd MMM yyyy")}</p>
                    </div>
                 )}
              </div>
            </div>
          </div>

          {/* Recipient */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 mb-16 pt-12 border-t border-gray-100 italic">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-3">Presented To</p>
              <h4 className="text-xl font-black tracking-tight text-gray-900">{quotation.client?.companyName}</h4>
              <div className="mt-3 space-y-1">
                {quotation.client?.email && <p className="text-sm font-medium text-gray-600">{quotation.client.email}</p>}
                {quotation.client?.phone && <p className="text-sm font-medium text-gray-600">{quotation.client.phone}</p>}
              </div>
            </div>
            <div className="bg-slate-50 rounded-3xl p-6">
               <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2">Subject Of Proposal</p>
               <h3 className="text-lg font-black tracking-tighter text-gray-800 leading-tight">{quotation.title}</h3>
            </div>
          </div>

          {/* Table */}
          <div className="mb-12">
            <table className="w-full text-left border-separate border-spacing-0">
              <thead>
                <tr>
                  <th className="py-4 text-[10px] font-black uppercase tracking-widest text-gray-400 w-12 border-b-2 border-primary">#</th>
                  <th className="py-4 text-[10px] font-black uppercase tracking-widest text-gray-400 border-b-2 border-primary">Scope / Professional Service</th>
                  <th className="py-4 text-[10px] font-black uppercase tracking-widest text-gray-400 w-20 text-center border-b-2 border-primary">Qty</th>
                  <th className="py-4 text-[10px] font-black uppercase tracking-widest text-gray-400 w-36 text-right border-b-2 border-primary">Investment</th>
                  <th className="py-4 text-[10px] font-black uppercase tracking-widest text-gray-400 w-36 text-right border-b-2 border-primary">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {items.map((item: any, i: number) => (
                  <tr key={i} className="group hover:bg-slate-50 transition-colors">
                    <td className="py-5 text-sm font-bold text-gray-400">{(i + 1).toString().padStart(2, '0')}</td>
                    <td className="py-5">
                      <p className="text-sm font-black text-gray-900 leading-none mb-1">{item.description}</p>
                      <p className="text-[10px] font-medium text-gray-400 uppercase tracking-tighter">Premium Package Inclusion</p>
                    </td>
                    <td className="py-5 text-sm font-bold text-center text-gray-600">x{item.quantity}</td>
                    <td className="py-5 text-sm font-bold text-right text-gray-600">{fmt(item.unitPrice)}</td>
                    <td className="py-5 text-sm font-black text-right text-gray-900">
                      {fmt(item.quantity * item.unitPrice)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Summary / Totals */}
          <div className="flex flex-col md:flex-row justify-between gap-12 pt-12 border-t border-gray-100">
             <div className="flex-1 max-w-sm">
                <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2">Project Notes</p>
                <p className="text-sm font-medium text-gray-600 leading-relaxed italic">
                   {quotation.notes || "This proposal outlines our standard engagement methodology. Costs are estimations based on preliminary discovery sessions."}
                </p>
             </div>
             <div className="w-full md:w-80 space-y-4">
                <div className="flex justify-between items-center text-sm font-bold">
                   <span className="text-gray-400 uppercase tracking-widest text-[10px]">Net Subtotal</span>
                   <span className="text-gray-700 tracking-tighter">{fmt(subtotal)}</span>
                </div>
                {discount > 0 && (
                   <div className="flex justify-between items-center text-sm font-bold text-emerald-600">
                      <span className="uppercase tracking-widest text-[10px]">Applied Discount</span>
                      <span className="tracking-tighter">-{fmt(discount)}</span>
                   </div>
                )}
                {taxRate > 0 && (
                   <div className="flex justify-between items-center text-sm font-bold">
                      <span className="text-gray-400 uppercase tracking-widest text-[10px]">Tax Rate ({taxRate}%)</span>
                      <span className="text-gray-700 tracking-tighter">{fmt(taxAmount)}</span>
                   </div>
                )}
                <div className="h-px bg-gray-900 my-2 shadow-2xl shadow-primary" />
                <div className="flex justify-between items-end">
                   <div className="flex flex-col uppercase">
                      <span className="text-[10px] font-black text-primary tracking-[0.2em]">Grand Total</span>
                      <span className="text-[8px] font-bold text-gray-400">{quotation.currency} Inclusive</span>
                   </div>
                   <span className="text-4xl font-black tracking-tighter text-gray-900">{fmt(total)}</span>
                </div>
             </div>
          </div>

          {/* Terms */}
          {quotation.terms && (
             <div className="mt-20 pt-12 border-t border-gray-100">
                <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-4">Terms & Legal Bindings</p>
                <div className="bg-slate-50/50 rounded-3xl p-8">
                   <p className="text-xs font-medium text-gray-500 leading-relaxed max-w-2xl text-justify font-mono opacity-80 antialiased">
                      {quotation.terms}
                   </p>
                </div>
             </div>
          )}

          {/* Footer */}
          <div className="mt-20 flex items-center justify-between opacity-30 select-none grayscale cursor-default pointer-events-none">
             <div className="flex items-center gap-3">
               <div className="h-8 w-8 bg-black rounded-lg" />
               <p className="text-[8px] font-bold uppercase tracking-[0.3em]">Official Document</p>
             </div>
             <p className="text-[8px] font-bold uppercase tracking-[0.3em] font-mono">HASH: {id.slice(0, 12)}...{Date.now()}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
