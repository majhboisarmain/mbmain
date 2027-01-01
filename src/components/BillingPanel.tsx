'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Receipt, Plus, Trash2, Printer, MessageSquare, Search,
  CheckCircle2, Clock, IndianRupee, FileText, X, Sparkles, Phone, User
} from 'lucide-react';

interface BillItem {
  name: string;
  qty: number;
  rate: number;
}

interface InvoiceRecord {
  id: number;
  invoice_number: string;
  business_id: number;
  owner_phone: string;
  business_name: string;
  business_address: string;
  business_phone: string;
  business_gstin: string;
  customer_name: string;
  customer_phone: string;
  items: BillItem[];
  subtotal: number;
  discount: number;
  gst_rate: number;
  gst_amount: number;
  total_amount: number;
  payment_mode: string;
  payment_status: 'Paid' | 'Pending';
  notes: string;
  created_at: string;
}

interface BillingPanelProps {
  business: {
    id: number;
    name: string;
    address?: string;
    phone?: string;
    whatsapp?: string;
    products?: { id: number; name: string; price: number }[];
    services?: { id: number; name: string; price: number | null }[];
  } | null;
  ownerPhone: string;
  showToast?: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export default function BillingPanel({ business, ownerPhone, showToast }: BillingPanelProps) {
  const [activeTab, setActiveTab] = useState<'create' | 'history'>('create');
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [summary, setSummary] = useState({
    totalBills: 0,
    totalSales: 0,
    paidSales: 0,
    pendingAmount: 0,
    todaySales: 0,
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Shop header fields (auto-filled from selected business)
  const [bizName, setBizName] = useState(business?.name || '');
  const [bizAddress, setBizAddress] = useState(business?.address || '');
  const [bizPhone, setBizPhone] = useState(business?.phone || ownerPhone || '');
  const [bizGstin, setBizGstin] = useState('');

  // Customer & Bill fields
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [items, setItems] = useState<BillItem[]>([{ name: '', qty: 1, rate: 0 }]);
  const [discount, setDiscount] = useState<string>('0');
  const [gstRate, setGstRate] = useState<number>(0);
  const [paymentMode, setPaymentMode] = useState<'Cash' | 'UPI' | 'Card'>('Cash');
  const [paymentStatus, setPaymentStatus] = useState<'Paid' | 'Pending'>('Paid');
  const [notes, setNotes] = useState('');

  // History filters & preview
  const [historySearch, setHistorySearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Paid' | 'Pending'>('All');
  const [previewInvoice, setPreviewInvoice] = useState<InvoiceRecord | null>(null);

  useEffect(() => {
    if (business) {
      setBizName(business.name || '');
      setBizAddress(business.address || '');
      setBizPhone(business.phone || ownerPhone || '');
    } else if (ownerPhone) {
      setBizPhone(ownerPhone);
    }
  }, [business?.id, ownerPhone]);

  const fetchHistory = async () => {
    const cleanPhone = (ownerPhone || business?.phone || '').replace(/\D/g, '').slice(-10);
    if (!business?.id && !cleanPhone) return;
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (business?.id && business.id > 0) params.set('businessId', String(business.id));
      if (cleanPhone) params.set('ownerPhone', cleanPhone);
      const res = await fetch(`/api/billing?${params.toString()}`, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setInvoices(Array.isArray(data.invoices) ? data.invoices : []);
        if (data.summary) setSummary(data.summary);
      }
    } catch (e) {
      console.error('Failed to fetch bills:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [business?.id, ownerPhone]);

  const subtotal = useMemo(
    () => items.reduce((sum, it) => sum + (Number(it.qty) || 0) * (Number(it.rate) || 0), 0),
    [items]
  );
  const discountNum = Math.max(0, Number(discount) || 0);
  const taxableAmount = Math.max(0, subtotal - discountNum);
  const gstAmount = Math.round((taxableAmount * gstRate) / 100 * 100) / 100;
  const grandTotal = Math.round((taxableAmount + gstAmount) * 100) / 100;

  const catalogQuickItems = useMemo(() => {
    const prods = (business?.products || []).map((p) => ({ name: p.name, rate: Number(p.price) || 0 }));
    const svcs = (business?.services || []).map((s) => ({ name: s.name, rate: Number(s.price) || 0 }));
    return [...prods, ...svcs].filter((x) => x.name).slice(0, 12);
  }, [business?.products, business?.services]);

  const handleAddItem = () => {
    setItems((prev) => [...prev, { name: '', qty: 1, rate: 0 }]);
  };

  const handleRemoveItem = (idx: number) => {
    setItems((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev));
  };

  const handleItemChange = (idx: number, field: keyof BillItem, val: string) => {
    setItems((prev) =>
      prev.map((it, i) => {
        if (i !== idx) return it;
        if (field === 'name') return { ...it, name: val };
        const num = Number(val);
        return { ...it, [field]: isNaN(num) ? 0 : num };
      })
    );
  };

  const handleQuickAddCatalogItem = (item: { name: string; rate: number }) => {
    setItems((prev) => {
      const emptyIdx = prev.findIndex((p) => !p.name.trim() && Number(p.rate) === 0);
      if (emptyIdx !== -1) {
        return prev.map((p, i) => (i === emptyIdx ? { name: item.name, qty: 1, rate: item.rate } : p));
      }
      return [...prev, { name: item.name, qty: 1, rate: item.rate }];
    });
  };

  const buildWhatsAppLink = (inv: InvoiceRecord) => {
    const phone = (inv.customer_phone || '').replace(/\D/g, '').slice(-10);
    const parsedItems: BillItem[] = Array.isArray(inv.items) ? inv.items : [];
    const lines = parsedItems.map(
      (it, idx) => `${idx + 1}. ${it.name} (${it.qty} x ₹${it.rate}) = ₹${(it.qty * it.rate).toFixed(0)}`
    );
    const msg = [
      `*🧾 INVOICE: ${inv.invoice_number}*`,
      `*${inv.business_name}*`,
      inv.business_address ? `📍 ${inv.business_address}` : '',
      `--------------------------`,
      `Customer: ${inv.customer_name}`,
      `Date: ${new Date(inv.created_at).toLocaleDateString('en-IN')}`,
      `--------------------------`,
      ...lines,
      `--------------------------`,
      inv.discount > 0 ? `Discount: -₹${inv.discount}` : '',
      inv.gst_rate > 0 ? `GST (${inv.gst_rate}%): ₹${inv.gst_amount}` : '',
      `*Total Amount: ₹${inv.total_amount}*`,
      `Payment: ${inv.payment_mode} (${inv.payment_status})`,
      inv.notes ? `Note: ${inv.notes}` : '',
      ``,
      `Thank you for your business! 🙏`,
      `Powered by MajhBoisar.in`,
    ]
      .filter(Boolean)
      .join('\n');

    return phone
      ? `https://wa.me/91${phone}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
  };

  const handleSaveBill = async (afterAction: 'none' | 'print' | 'whatsapp') => {
    const validItems = items.filter((it) => it.name.trim() && Number(it.qty) > 0);
    if (!customerName.trim()) {
      showToast?.('Customer name daalna zaroori hai!', 'error');
      return;
    }
    if (validItems.length === 0) {
      showToast?.('Kam se kam ek item / service add karein!', 'error');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/billing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessId: business?.id || 0,
          ownerPhone: (ownerPhone || bizPhone || '').replace(/\D/g, '').slice(-10),
          businessName: bizName.trim() || business?.name || 'My Business',
          businessAddress: bizAddress.trim(),
          businessPhone: bizPhone.trim(),
          businessGstin: bizGstin.trim(),
          customerName: customerName.trim(),
          customerPhone: customerPhone.replace(/\D/g, '').slice(-10),
          items: validItems,
          subtotal,
          discount: discountNum,
          gstRate,
          gstAmount,
          totalAmount: grandTotal,
          paymentMode,
          paymentStatus,
          notes: notes.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to save bill');
      }

      const savedInv: InvoiceRecord = data.invoice;
      setInvoices((prev) => [savedInv, ...prev]);
      setSummary((prev) => ({
        totalBills: prev.totalBills + 1,
        totalSales: prev.totalSales + Number(savedInv.total_amount),
        paidSales:
          savedInv.payment_status === 'Paid'
            ? prev.paidSales + Number(savedInv.total_amount)
            : prev.paidSales,
        pendingAmount:
          savedInv.payment_status === 'Pending'
            ? prev.pendingAmount + Number(savedInv.total_amount)
            : prev.pendingAmount,
        todaySales: prev.todaySales + Number(savedInv.total_amount),
      }));

      // Reset customer form for next quick bill
      setCustomerName('');
      setCustomerPhone('');
      setItems([{ name: '', qty: 1, rate: 0 }]);
      setDiscount('0');
      setNotes('');

      showToast?.(`🧾 Bill ${savedInv.invoice_number} saved!`, 'success');

      if (afterAction === 'print') {
        setPreviewInvoice(savedInv);
      } else if (afterAction === 'whatsapp') {
        window.open(buildWhatsAppLink(savedInv), '_blank');
      }
    } catch (err: any) {
      showToast?.(err?.message || 'Bill save karne me error aaya', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (inv: InvoiceRecord) => {
    const nextStatus = inv.payment_status === 'Paid' ? 'Pending' : 'Paid';
    try {
      const res = await fetch('/api/billing', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: inv.id, paymentStatus: nextStatus }),
      });
      if (res.ok) {
        setInvoices((prev) =>
          prev.map((row) => (row.id === inv.id ? { ...row, payment_status: nextStatus } : row))
        );
        fetchHistory();
        showToast?.(`Marked as ${nextStatus}`, 'success');
      }
    } catch (e) {
      showToast?.('Status update failed', 'error');
    }
  };

  const handleDeleteInvoice = async (id: number) => {
    if (!confirm('Kya aap is bill ko delete karna chahte hain?')) return;
    try {
      const res = await fetch(`/api/billing?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        setInvoices((prev) => prev.filter((r) => r.id !== id));
        fetchHistory();
        showToast?.('Bill deleted', 'info');
      }
    } catch (e) {
      showToast?.('Delete failed', 'error');
    }
  };

  const filteredInvoices = useMemo(() => {
    return invoices.filter((inv) => {
      if (statusFilter !== 'All' && inv.payment_status !== statusFilter) return false;
      if (!historySearch.trim()) return true;
      const q = historySearch.toLowerCase();
      return (
        inv.customer_name.toLowerCase().includes(q) ||
        (inv.customer_phone || '').includes(q) ||
        inv.invoice_number.toLowerCase().includes(q)
      );
    });
  }, [invoices, statusFilter, historySearch]);

  const [showShopEditor, setShowShopEditor] = useState(false);

  const generateInvoicePdfFile = (inv: InvoiceRecord): File => {
    const cleanAscii = (s: string) =>
      String(s || '')
        .replace(/₹/g, 'Rs.')
        .replace(/[^\x20-\x7E]/g, ' ')
        .replace(/\\/g, '\\\\')
        .replace(/\(/g, '\\(')
        .replace(/\)/g, '\\)');

    const ops: string[] = [];
    const text = (x: number, y: number, str: string, size = 10, bold = false, r = 0.06, g = 0.09, b = 0.16) => {
      ops.push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${r} ${g} ${b} rg ${x} ${y} Td (${cleanAscii(str)}) Tj ET`);
    };
    const rectFill = (x: number, y: number, w: number, h: number, r: number, g: number, b: number) => {
      ops.push(`${r} ${g} ${b} rg ${x} ${y} ${w} ${h} re f`);
    };
    const rectStroke = (x: number, y: number, w: number, h: number, lw = 1) => {
      ops.push(`${lw} w 0.137 0.224 0.302 RG ${x} ${y} ${w} ${h} re S`);
    };
    const line = (x1: number, y1: number, x2: number, y2: number, lw = 0.8) => {
      ops.push(`${lw} w 0.137 0.224 0.302 RG ${x1} ${y1} m ${x2} ${y2} l S`);
    };

    const left = 40;
    const width = 515;
    let y = 785;

    // Outer top border starts at y=795
    const topY = 795;

    // Shop header
    text(left + 12, y - 16, inv.business_name, 15, true, 0.137, 0.224, 0.302);
    if (inv.business_address) text(left + 12, y - 32, `Address: ${inv.business_address.slice(0, 58)}`, 9, false);
    if (inv.business_phone) text(left + 12, y - 45, `Phone: ${inv.business_phone}`, 9, false);
    if (inv.business_gstin) text(left + 12, y - 58, `GSTIN: ${inv.business_gstin}`, 9, true);

    rectFill(left + width - 105, y - 20, 93, 18, 0.137, 0.224, 0.302);
    text(left + width - 96, y - 14, inv.gst_rate > 0 ? 'TAX INVOICE' : 'RETAIL BILL', 8.5, true, 1, 1, 1);
    text(left + width - 135, y - 36, `Invoice: ${inv.invoice_number}`, 9.5, true);
    text(left + width - 135, y - 50, `Date: ${new Date(inv.created_at).toLocaleDateString('en-IN')}`, 9, false);

    y -= 72;
    rectFill(left, y - 8, width, 8, 0.81, 0.86, 0.89);
    line(left, y, left + width, y, 1);
    line(left, y - 8, left + width, y - 8, 1);
    y -= 16;

    // Bill To
    text(left + 12, y - 10, 'Bill To:', 9, true, 0.137, 0.224, 0.302);
    text(left + 12, y - 24, inv.customer_name, 11, true);
    if (inv.customer_phone) text(left + 12, y - 38, `Phone: +91 ${inv.customer_phone}`, 9, false);

    text(left + width - 135, y - 10, 'Payment:', 9, true, 0.137, 0.224, 0.302);
    text(left + width - 135, y - 24, `Mode: ${inv.payment_mode}`, 9.5, true);
    text(left + width - 135, y - 38, `Status: ${inv.payment_status}`, 9.5, true);

    y -= 48;
    rectFill(left, y - 8, width, 8, 0.81, 0.86, 0.89);
    line(left, y, left + width, y, 1);
    line(left, y - 8, left + width, y - 8, 1);
    y -= 10;

    // Table Header
    rectFill(left, y - 22, width, 22, 0.137, 0.224, 0.302);
    text(left + 10, y - 15, '#', 9, true, 1, 1, 1);
    text(left + 40, y - 15, 'Description', 9, true, 1, 1, 1);
    text(left + 325, y - 15, 'QTY', 9, true, 1, 1, 1);
    text(left + 375, y - 15, 'Rate', 9, true, 1, 1, 1);
    text(left + 445, y - 15, 'Amount', 9, true, 1, 1, 1);
    y -= 22;

    const parsedItems: BillItem[] = Array.isArray(inv.items) ? inv.items : [];
    parsedItems.slice(0, 18).forEach((it, idx) => {
      const rowH = 20;
      text(left + 10, y - 14, String(idx + 1), 9, false);
      text(left + 40, y - 14, String(it.name || '').slice(0, 48), 9, true);
      text(left + 325, y - 14, String(it.qty), 9, false);
      text(left + 375, y - 14, `Rs.${it.rate}`, 9, false);
      text(left + 445, y - 14, `Rs.${(it.qty * it.rate).toFixed(0)}`, 9, true);
      line(left, y - rowH, left + width, y - rowH, 0.5);
      y -= rowH;
    });

    // Totals
    y -= 6;
    text(left + 12, y - 14, 'Note: Goods once sold will not be taken back.', 8.5, false);
    text(left + 340, y - 14, `Sub Total: Rs.${inv.subtotal}`, 9.5, true);
    if (inv.discount > 0) {
      y -= 16;
      text(left + 340, y - 14, `Discount: -Rs.${inv.discount}`, 9.5, true);
    }
    if (inv.gst_rate > 0) {
      y -= 16;
      text(left + 340, y - 14, `GST (${inv.gst_rate}%): Rs.${inv.gst_amount}`, 9.5, true);
    }
    y -= 22;
    rectFill(left + 320, y - 22, width - 320, 22, 0.137, 0.224, 0.302);
    text(left + 332, y - 15, `Total Amount: Rs.${inv.total_amount}`, 10.5, true, 1, 1, 1);

    y -= 44;
    line(left, y, left + width, y, 0.8);
    text(left + 12, y - 16, 'Thank you for your business!', 9, false);
    rectFill(left + width - 130, y - 20, 130, 20, 0.137, 0.224, 0.302);
    text(left + width - 120, y - 13, 'Shop Seal & Signature', 8.5, true, 1, 1, 1);

    const bottomY = y - 20;
    rectStroke(left, bottomY, width, topY - bottomY, 1.5);
    text(left + width - 125, bottomY - 14, 'Powered by MajhBoisar.in', 8.5, true, 0.137, 0.224, 0.302);

    const stream = ops.join('\n');
    const objects = [
      '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
      '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
      '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>\nendobj\n',
      `4 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`,
      '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
      '6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
    ];

    let pdf = '%PDF-1.4\n';
    const offsets: number[] = [0];
    for (const obj of objects) {
      offsets.push(pdf.length);
      pdf += obj;
    }
    const xrefStart = pdf.length;
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (let i = 1; i <= objects.length; i++) {
      pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
    }
    pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

    const blob = new Blob([pdf], { type: 'application/pdf' });
    return new File([blob], `Invoice-${inv.invoice_number}.pdf`, { type: 'application/pdf' });
  };

  const handleSharePdfWhatsApp = async (inv: InvoiceRecord) => {
    try {
      const pdfFile = generateInvoicePdfFile(inv);
      if (typeof navigator !== 'undefined' && navigator.canShare && navigator.canShare({ files: [pdfFile] })) {
        await navigator.share({
          files: [pdfFile],
          title: `Invoice ${inv.invoice_number} - ${inv.business_name}`,
          text: `Invoice ${inv.invoice_number} from ${inv.business_name} (Total: ₹${inv.total_amount})`,
        });
        return;
      }
      // Desktop fallback: download PDF + open WhatsApp chat
      const url = URL.createObjectURL(pdfFile);
      const a = document.createElement('a');
      a.href = url;
      a.download = pdfFile.name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      window.open(buildWhatsAppLink(inv), '_blank');
      showToast?.('📄 PDF downloaded! Attach it in the WhatsApp chat that opened.', 'info');
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        window.open(buildWhatsAppLink(inv), '_blank');
      }
    }
  };

  const handlePrintInvoice = (inv: InvoiceRecord) => {
    const itemsRows = (Array.isArray(inv.items) ? inv.items : [])
      .map(
        (it, idx) => `
        <tr>
          <td style="padding:8px;border-right:1.5px solid #23394d;border-bottom:1px solid #e2e8f0;text-align:center;color:#64748b;font-weight:700;">${idx + 1}</td>
          <td style="padding:8px 10px;border-right:1.5px solid #23394d;border-bottom:1px solid #e2e8f0;font-weight:700;color:#0f172a;">${it.name}</td>
          <td style="padding:8px;border-right:1.5px solid #23394d;border-bottom:1px solid #e2e8f0;text-align:center;font-weight:600;">${it.qty}</td>
          <td style="padding:8px;border-right:1.5px solid #23394d;border-bottom:1px solid #e2e8f0;text-align:right;color:#334155;">₹${it.rate}</td>
          <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:800;color:#0f172a;">₹${(it.qty * it.rate).toFixed(0)}</td>
        </tr>`
      )
      .join('');

    const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Invoice ${inv.invoice_number} - ${inv.business_name}</title>
  <style>
    @page { size: A4 portrait; margin: 12mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; margin: 0; padding: 0; color: #0f172a; background: #fff; }
    .box { border: 2px solid #23394d; width: 100%; display: flex; flex-direction: column; }
    .divider { height: 10px; background: #cfdbe3; border-top: 1.5px solid #23394d; border-bottom: 1.5px solid #23394d; }
    .row { display: flex; justify-content: space-between; align-items: flex-start; padding: 14px 16px; gap: 16px; }
    .table-wrap { flex: 1; display: flex; flex-direction: column; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th { background: #23394d; color: #fff; padding: 8px 10px; font-weight: 800; border-right: 1px solid rgba(255,255,255,0.2); text-align: left; }
    th:last-child { border-right: none; }
    .filler-grid { display: flex; height: 18px; }
  </style>
</head>
<body>
  <div class="box">
    <div class="row">
      <div>
        <div style="font-size:18px;font-weight:900;color:#23394d;">${inv.business_name}</div>
        ${inv.business_address ? `<div style="font-size:12px;color:#334155;margin-top:3px;"><b>Address:</b> ${inv.business_address}</div>` : ''}
        ${inv.business_phone ? `<div style="font-size:12px;color:#334155;margin-top:2px;"><b>Phone No.:</b> ${inv.business_phone}</div>` : ''}
        ${inv.business_gstin ? `<div style="font-size:12px;color:#0f172a;font-weight:700;margin-top:2px;"><b>GSTIN:</b> ${inv.business_gstin}</div>` : ''}
      </div>
      <div style="text-align:right;white-space:nowrap;">
        <span style="display:inline-block;background:#23394d;color:#fff;font-size:10px;font-weight:900;letter-spacing:0.06em;padding:3px 8px;text-transform:uppercase;">
          ${inv.gst_rate > 0 ? 'Tax Invoice' : 'Retail Bill'}
        </span>
        <div style="font-size:12px;margin-top:6px;"><b>Invoice No.:</b> ${inv.invoice_number}</div>
        <div style="font-size:12px;color:#475569;margin-top:2px;"><b>Date:</b> ${new Date(inv.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</div>
      </div>
    </div>

    <div class="divider"></div>

    <div class="row">
      <div>
        <div style="font-size:11px;font-weight:900;color:#23394d;">Bill To:</div>
        <div style="font-size:14px;font-weight:900;margin-top:2px;">${inv.customer_name}</div>
        ${inv.customer_phone ? `<div style="font-size:12px;color:#334155;margin-top:2px;"><b>Phone No.:</b> +91 ${inv.customer_phone}</div>` : ''}
      </div>
      <div style="text-align:right;">
        <div style="font-size:11px;font-weight:900;color:#23394d;">Payment:</div>
        <div style="font-size:12px;font-weight:700;margin-top:2px;">Mode: ${inv.payment_mode}</div>
        <div style="font-size:12px;font-weight:800;color:${inv.payment_status === 'Paid' ? '#047857' : '#b45309'};">Status: ${inv.payment_status}</div>
      </div>
    </div>

    <div class="divider"></div>

    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th style="width:36px;text-align:center;">#</th>
            <th>Description</th>
            <th style="width:60px;text-align:center;">QTY</th>
            <th style="width:85px;text-align:right;">Price/Unit</th>
            <th style="width:95px;text-align:right;">Amount</th>
          </tr>
        </thead>
        <tbody>${itemsRows}</tbody>
      </table>
    </div>

    <div style="display:flex;border-top:1.5px solid #23394d;">
      <div style="width:50%;padding:10px 12px;border-right:1.5px solid #23394d;">
        <span style="display:inline-block;background:#23394d;color:#fff;font-size:10px;font-weight:900;padding:2px 8px;margin-bottom:4px;">Note / Terms:</span>
        <div style="font-size:11px;color:#475569;">${inv.notes || 'Goods once sold will not be taken back.'}</div>
      </div>
      <div style="width:50%;font-size:12px;">
        <div style="display:flex;justify-content:space-between;padding:6px 12px;border-bottom:1px solid #e2e8f0;">
          <span style="font-weight:700;color:#475569;">Sub Total:</span>
          <span style="font-weight:800;">₹${inv.subtotal}</span>
        </div>
        ${inv.discount > 0 ? `<div style="display:flex;justify-content:space-between;padding:6px 12px;border-bottom:1px solid #e2e8f0;color:#047857;"><span style="font-weight:700;">Discount:</span><span style="font-weight:800;">-₹${inv.discount}</span></div>` : ''}
        ${inv.gst_rate > 0 ? `<div style="display:flex;justify-content:space-between;padding:6px 12px;border-bottom:1px solid #e2e8f0;"><span style="font-weight:700;color:#475569;">GST (${inv.gst_rate}%):</span><span style="font-weight:800;">₹${inv.gst_amount}</span></div>` : ''}
        <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 12px;background:#23394d;color:#fff;">
          <span style="font-weight:900;">Total Amount:</span>
          <span style="font-size:15px;font-weight:900;">₹${Number(inv.total_amount).toLocaleString('en-IN')}</span>
        </div>
      </div>
    </div>

    <div style="display:flex;justify-content:space-between;align-items:flex-end;border-top:1.5px solid #23394d;padding-top:28px;">
      <span style="font-size:11px;color:#64748b;padding:0 12px 6px;">Thank you for your business!</span>
      <div style="background:#23394d;color:#fff;font-size:10px;font-weight:900;padding:5px 16px;">Shop Seal &amp; Signature</div>
    </div>
  </div>
  <div style="text-align:right;font-size:10px;color:#64748b;margin-top:6px;font-weight:600;">
    Powered by <b style="color:#23394d;">MajhBoisar.in</b>
  </div>
</body>
</html>`;

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(html);
      doc.close();
      setTimeout(() => {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
        setTimeout(() => {
          document.body.removeChild(iframe);
        }, 1500);
      }, 200);
    }
  };

  return (
    <div className="space-y-4 text-left animate-fade-in bg-slate-100/80 border border-slate-200/80 rounded-3xl p-3 sm:p-5">
      {/* Top Billing Hero Header (Royal Blue Curved Wave Background) */}
      <div className="relative overflow-hidden bg-[#1546d6] text-white rounded-2xl p-4 sm:p-5 shadow-md space-y-4">
        {/* Smooth Layered Blue Wave Curves */}
        <div className="pointer-events-none select-none absolute inset-0 overflow-hidden">
          <div className="absolute -bottom-24 -left-16 w-[130%] h-52 rounded-[100%] bg-[#2f63eb]/85" />
          <div className="absolute -bottom-32 -right-12 w-[110%] h-48 rounded-[100%] bg-[#4778f5]/60" />
        </div>

        <div className="relative z-10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white/15 border border-white/25 text-white flex items-center justify-center shrink-0">
              <Receipt className="w-5 h-5" />
            </div>
            <h2 className="text-base sm:text-lg font-black text-white tracking-tight">
              MajhBoisar Billing Software
            </h2>
          </div>
        </div>

        {/* Full-Width Equal 2-Button Tab Switcher */}
        <div className="relative z-10 grid grid-cols-2 gap-2 bg-black/15 p-1 rounded-xl border border-white/20">
          <button
            type="button"
            onClick={() => setActiveTab('create')}
            className={`w-full h-10 rounded-lg text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
              activeTab === 'create'
                ? 'bg-white text-[#1546d6] shadow-sm'
                : 'text-white/90 hover:bg-white/10'
            }`}
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>New Bill</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`w-full h-10 rounded-lg text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
              activeTab === 'history'
                ? 'bg-white text-[#1546d6] shadow-sm'
                : 'text-white/90 hover:bg-white/10'
            }`}
          >
            <FileText className="w-4 h-4 shrink-0" />
            <span>Bill History ({summary.totalBills})</span>
          </button>
        </div>

        {/* 4 Clean Summary Metric Cards */}
        <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="bg-white/15 backdrop-blur-xs border border-white/25 rounded-xl p-3">
            <span className="text-[10px] font-bold text-blue-100 uppercase tracking-wider block">
              Total Bills
            </span>
            <span className="text-lg sm:text-xl font-black text-white mt-0.5 block">
              {summary.totalBills}
            </span>
          </div>
          <div className="bg-white/15 backdrop-blur-xs border border-white/25 rounded-xl p-3">
            <span className="text-[10px] font-bold text-blue-100 uppercase tracking-wider block">
              Today&apos;s Billing
            </span>
            <span className="text-lg sm:text-xl font-black text-white mt-0.5 block">
              ₹{Number(summary.todaySales || 0).toLocaleString('en-IN')}
            </span>
          </div>
          <div className="bg-white/15 backdrop-blur-xs border border-white/25 rounded-xl p-3">
            <span className="text-[10px] font-bold text-blue-100 uppercase tracking-wider block">
              Total Sales
            </span>
            <span className="text-lg sm:text-xl font-black text-white mt-0.5 block">
              ₹{Number(summary.totalSales || 0).toLocaleString('en-IN')}
            </span>
          </div>
          <div className="bg-white/15 backdrop-blur-xs border border-white/25 rounded-xl p-3">
            <span className="text-[10px] font-bold text-amber-200 uppercase tracking-wider block">
              Pending (Udhaar)
            </span>
            <span className="text-lg sm:text-xl font-black text-amber-200 mt-0.5 block">
              ₹{Number(summary.pendingAmount || 0).toLocaleString('en-IN')}
            </span>
          </div>
        </div>
      </div>

      {/* TAB 1: CREATE NEW BILL */}
      {activeTab === 'create' && (
        <div className="space-y-4">
          {/* Compact Collapsible Shop Info Bar */}
          <div className="bg-white border border-slate-200 rounded-2xl p-3.5 shadow-2xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">
                  Billing From
                </span>
                <p className="text-xs sm:text-sm font-black text-slate-900 truncate">
                  {bizName || 'Your Shop'} {bizPhone ? `• ${bizPhone}` : ''} {bizGstin ? `• GST: ${bizGstin}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowShopEditor((p) => !p)}
                className="shrink-0 text-[11px] font-black text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-3 py-1.5 rounded-lg cursor-pointer"
              >
                {showShopEditor ? 'Done' : 'Add / Edit GSTIN'}
              </button>
            </div>

            {showShopEditor && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
                <div className="w-full bg-slate-100 border border-slate-200 rounded-lg px-3 py-2 text-xs font-bold text-slate-600 flex items-center justify-between">
                  <span className="truncate">{bizName || 'Registered Shop'}</span>
                  <span className="text-[9px] font-black uppercase bg-slate-200 text-slate-700 px-1.5 py-0.5 rounded ml-2 shrink-0">Locked</span>
                </div>
                <div className="w-full bg-slate-100 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold text-slate-600 flex items-center justify-between">
                  <span>{bizPhone || 'Registered Phone'}</span>
                  <span className="text-[9px] font-black uppercase bg-slate-200 text-slate-700 px-1.5 py-0.5 rounded ml-2 shrink-0">Locked</span>
                </div>
                <input
                  type="text"
                  value={bizGstin}
                  onChange={(e) => setBizGstin(e.target.value.toUpperCase())}
                  placeholder="Your GSTIN (Optional)"
                  className="w-full bg-white border border-indigo-300 rounded-lg px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-indigo-500"
                />
                <div className="w-full bg-slate-100 border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-500 truncate">
                  {bizAddress || 'Registered Address'}
                </div>
              </div>
            )}
          </div>

          {/* Customer Details Card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs space-y-3">
            <span className="text-xs font-black text-slate-900 uppercase tracking-wider block">
              1. Customer Details
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="relative">
                <User className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Customer Name *"
                  className="w-full h-10 bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-3 text-xs font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div className="relative">
                <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="WhatsApp Number (10 digits)"
                  className="w-full h-10 bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-3 text-xs font-semibold text-slate-800 focus:bg-white focus:outline-none focus:border-indigo-500"
                />
              </div>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Note / Warranty (Optional)"
                className="w-full h-10 bg-slate-50 border border-slate-200 rounded-xl px-3 text-xs font-medium text-slate-700 focus:bg-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Items + Total + Buttons Card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs space-y-4">
            {/* Quick-Add from Shop Catalog if available */}
            {catalogQuickItems.length > 0 && (
              <div className="space-y-1.5 pb-2 border-b border-slate-100">
                <span className="text-[10.5px] font-black text-slate-500 uppercase tracking-wider block">
                  ⚡ Quick Add from Your Catalog:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {catalogQuickItems.map((ci, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleQuickAddCatalogItem(ci)}
                      className="bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 border border-slate-200 text-slate-700 text-[11px] font-bold px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                    >
                      + {ci.name} {ci.rate > 0 ? `(₹${ci.rate})` : ''}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Items Table */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-slate-900 uppercase tracking-wider">
                  2. Bill Items / Services
                </span>
                <button
                  type="button"
                  onClick={handleAddItem}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black px-3 py-1.5 rounded-xl cursor-pointer flex items-center gap-1 shadow-2xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Item</span>
                </button>
              </div>

              <div className="hidden sm:grid grid-cols-12 gap-2 px-2 text-[10px] font-black text-slate-400 uppercase tracking-wider">
                <div className="col-span-6">Item / Service Name</div>
                <div className="col-span-2 text-center">Qty</div>
                <div className="col-span-2 text-right">Rate (₹)</div>
                <div className="col-span-1 text-right">Total</div>
                <div className="col-span-1"></div>
              </div>

              <div className="space-y-2">
                {items.map((it, idx) => {
                  const rowTotal = (Number(it.qty) || 0) * (Number(it.rate) || 0);
                  return (
                    <div
                      key={idx}
                      className="grid grid-cols-12 gap-2 items-center bg-slate-50 border border-slate-200/90 p-2.5 rounded-xl"
                    >
                      <div className="col-span-12 sm:col-span-6">
                        <input
                          type="text"
                          value={it.name}
                          onChange={(e) => handleItemChange(idx, 'name', e.target.value)}
                          placeholder={`Item / Service #${idx + 1}`}
                          className="w-full h-9 bg-white border border-slate-200 rounded-lg px-2.5 text-xs font-bold text-slate-900 focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                      <div className="col-span-4 sm:col-span-2">
                        <input
                          type="number"
                          min="1"
                          value={it.qty}
                          onChange={(e) => handleItemChange(idx, 'qty', e.target.value)}
                          placeholder="Qty"
                          className="w-full h-9 bg-white border border-slate-200 rounded-lg px-2 text-xs font-bold text-slate-900 text-center focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                      <div className="col-span-4 sm:col-span-2">
                        <input
                          type="number"
                          min="0"
                          value={it.rate}
                          onChange={(e) => handleItemChange(idx, 'rate', e.target.value)}
                          placeholder="Rate ₹"
                          className="w-full h-9 bg-white border border-slate-200 rounded-lg px-2 text-xs font-bold text-slate-900 text-right focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                      <div className="col-span-3 sm:col-span-1 text-right text-xs font-black text-slate-900">
                        ₹{rowTotal.toFixed(0)}
                      </div>
                      <div className="col-span-1 flex justify-end">
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(idx)}
                          className="text-rose-500 hover:text-rose-700 p-1.5 cursor-pointer"
                          title="Remove"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Discount, GST, Payment Mode & Grand Total */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-100 items-center">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div>
                  <label className="text-[10px] font-black text-slate-500 uppercase block mb-1">
                    Discount (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={discount}
                    onChange={(e) => setDiscount(e.target.value)}
                    className="w-full h-9 bg-slate-50 border border-slate-200 rounded-lg px-2.5 text-xs font-bold text-slate-900"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-500 uppercase block mb-1">
                    GST %
                  </label>
                  <select
                    value={gstRate}
                    onChange={(e) => setGstRate(Number(e.target.value))}
                    className="w-full h-9 bg-slate-50 border border-slate-200 rounded-lg px-2 text-xs font-bold text-slate-900"
                  >
                    <option value={0}>No GST (0%)</option>
                    <option value={5}>5% GST</option>
                    <option value={12}>12% GST</option>
                    <option value={18}>18% GST</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-500 uppercase block mb-1">
                    Mode
                  </label>
                  <select
                    value={paymentMode}
                    onChange={(e) => setPaymentMode(e.target.value as any)}
                    className="w-full h-9 bg-slate-50 border border-slate-200 rounded-lg px-2 text-xs font-bold text-slate-900"
                  >
                    <option value="Cash">Cash</option>
                    <option value="UPI">UPI</option>
                    <option value="Card">Card</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-500 uppercase block mb-1">
                    Status
                  </label>
                  <select
                    value={paymentStatus}
                    onChange={(e) => setPaymentStatus(e.target.value as any)}
                    className="w-full h-9 bg-slate-50 border border-slate-200 rounded-lg px-2 text-xs font-bold text-slate-900"
                  >
                    <option value="Paid">Paid</option>
                    <option value="Pending">Pending (Udhaar)</option>
                  </select>
                </div>
              </div>

              <div className="bg-teal-50/80 border border-teal-200 text-slate-900 rounded-xl px-3.5 py-2.5 flex items-center justify-between">
                <div className="text-[11px] text-slate-600 font-semibold">
                  <span>Subtotal: ₹{subtotal.toFixed(0)}</span>
                  {gstRate > 0 && <span className="ml-2">• GST: ₹{gstAmount.toFixed(0)}</span>}
                </div>
                <div className="text-right flex items-center gap-2">
                  <span className="text-[10px] uppercase tracking-wider text-teal-700 font-bold">
                    Total
                  </span>
                  <span className="text-lg sm:text-xl font-black text-teal-900">
                    ₹{grandTotal.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
            </div>

            {/* Compact 1-Row Action Buttons */}
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5 pt-1">
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSaveBill('print')}
                className="w-full h-9 sm:h-10 bg-white hover:bg-slate-50 border border-slate-200 disabled:opacity-60 text-slate-800 font-bold text-[11px] sm:text-xs px-2 rounded-xl flex items-center justify-center gap-1 cursor-pointer transition-colors"
              >
                <Printer className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                <span className="truncate">{saving ? '...' : 'Save & PDF'}</span>
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={() => handleSaveBill('whatsapp')}
                className="w-full h-9 sm:h-10 bg-[#0f8a4b] hover:bg-[#0c723d] disabled:opacity-60 text-white font-bold text-[11px] sm:text-xs px-2 rounded-xl flex items-center justify-center gap-1 cursor-pointer shadow-xs transition-colors"
              >
                <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">WhatsApp</span>
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={() => handleSaveBill('none')}
                className="w-full h-9 sm:h-10 bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white font-bold text-[11px] sm:text-xs px-2 rounded-xl flex items-center justify-center gap-1 cursor-pointer shadow-xs transition-colors"
              >
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Save Bill</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: BILL HISTORY */}
      {activeTab === 'history' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="Search customer, phone, or invoice #..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="flex items-center gap-1.5">
              {(['All', 'Paid', 'Pending'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-black cursor-pointer border ${
                    statusFilter === st
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="py-10 text-center text-xs font-bold text-slate-400">
              Loading bills...
            </div>
          ) : filteredInvoices.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <Receipt className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-xs font-bold text-slate-500">
                Abhi koi bill nahi bana hai. Pehla bill &ldquo;New Bill&rdquo; tab se banayein!
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredInvoices.map((inv) => (
                <div
                  key={inv.id}
                  className="border border-slate-200 rounded-xl p-3 sm:p-3.5 space-y-2.5 hover:border-indigo-300 transition-colors bg-white"
                >
                  {/* Row 1: Invoice # + Status (Left) & Amount (Right) */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="bg-slate-100 text-slate-800 font-mono text-[11px] font-black px-2 py-0.5 rounded">
                        {inv.invoice_number}
                      </span>
                      <span
                        className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                          inv.payment_status === 'Paid'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-amber-50 text-amber-800 border border-amber-200'
                        }`}
                      >
                        {inv.payment_status} • {inv.payment_mode}
                      </span>
                    </div>
                    <span className="text-base sm:text-lg font-black text-slate-950 shrink-0">
                      ₹{Number(inv.total_amount).toLocaleString('en-IN')}
                    </span>
                  </div>

                  {/* Row 2: Customer Name, Phone & Date */}
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-black text-slate-900">{inv.customer_name}</span>
                      {inv.customer_phone && (
                        <span className="text-xs text-slate-500 font-semibold">
                          📞 {inv.customer_phone}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 font-medium">
                      {new Date(inv.created_at).toLocaleString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}{' '}
                      • {Array.isArray(inv.items) ? inv.items.length : 0} item(s)
                    </p>
                  </div>

                  {/* Row 3: Clean Full-Width Action Bar */}
                  <div className="flex items-center gap-1.5 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(inv)}
                      className={`flex-1 h-8 text-[11px] font-black px-2 rounded-lg border cursor-pointer whitespace-nowrap flex items-center justify-center ${
                        inv.payment_status === 'Paid'
                          ? 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700'
                          : 'border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900'
                      }`}
                    >
                      {inv.payment_status === 'Paid' ? 'Mark Pending' : 'Mark Paid'}
                    </button>

                    <button
                      type="button"
                      onClick={() => setPreviewInvoice(inv)}
                      className="flex-1 h-8 bg-slate-900 hover:bg-black text-white text-[11px] font-black px-2 rounded-lg cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap"
                    >
                      <Printer className="w-3 h-3 shrink-0" />
                      <span>PDF</span>
                    </button>

                    <a
                      href={buildWhatsAppLink(inv)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 h-8 bg-[#09843c] hover:bg-[#076b30] text-white text-[11px] font-black px-2 rounded-lg flex items-center justify-center gap-1 whitespace-nowrap"
                    >
                      <MessageSquare className="w-3 h-3 shrink-0" />
                      <span>WhatsApp</span>
                    </a>

                    <button
                      type="button"
                      onClick={() => handleDeleteInvoice(inv.id)}
                      className="w-8 h-8 shrink-0 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-600 flex items-center justify-center cursor-pointer"
                      title="Delete Bill"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* PRINTABLE INVOICE / PDF PREVIEW MODAL */}
      {previewInvoice && (
        <div className="fixed inset-0 z-[100] bg-black/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto print:static print:bg-white print:p-0">
          <style>{`
            @media print {
              body * { visibility: hidden !important; }
              #printable-invoice-area, #printable-invoice-area * { visibility: visible !important; }
              #printable-invoice-area {
                position: fixed !important;
                left: 0 !important;
                top: 0 !important;
                width: 100% !important;
                margin: 0 !important;
                padding: 20px !important;
                box-shadow: none !important;
              }
            }
          `}</style>
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden border border-slate-200 print:border-none print:shadow-none">
            {/* Clean Modal Top Bar (Title & Close only) */}
            <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between gap-2 print:hidden">
              <div className="flex items-center gap-2 min-w-0">
                <Receipt className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="text-xs sm:text-sm font-black truncate">
                  Invoice {previewInvoice.invoice_number}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setPreviewInvoice(null)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer shrink-0"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Compact Vyapar-Style Boxed Invoice Body */}
            <div id="printable-invoice-area" className="bg-white text-slate-900 p-4 sm:p-5">
              <div className="border-2 border-[#23394d] text-xs">
                {/* 1. Shop / Company Header */}
                <div className="p-3 flex justify-between items-start gap-3">
                  <div className="space-y-0.5 min-w-0">
                    <h3 className="text-sm sm:text-base font-black text-[#23394d] leading-tight">
                      {previewInvoice.business_name}
                    </h3>
                    {previewInvoice.business_address && (
                      <p className="text-[11px] text-slate-700 leading-snug">
                        <span className="font-bold">Address:</span> {previewInvoice.business_address}
                      </p>
                    )}
                    {previewInvoice.business_phone && (
                      <p className="text-[11px] text-slate-700">
                        <span className="font-bold">Phone No.:</span> {previewInvoice.business_phone}
                      </p>
                    )}
                    {previewInvoice.business_gstin && (
                      <p className="text-[11px] text-slate-800 font-semibold">
                        <span className="font-bold">GSTIN:</span> {previewInvoice.business_gstin}
                      </p>
                    )}
                  </div>

                  <div className="text-right shrink-0 space-y-0.5">
                    <span className="inline-block bg-[#23394d] text-white text-[9.5px] font-black uppercase tracking-wider px-2 py-0.5">
                      {previewInvoice.gst_rate > 0 ? 'Tax Invoice' : 'Retail Bill'}
                    </span>
                    <p className="text-[11px] text-slate-800 pt-1">
                      <span className="font-bold">Invoice No.:</span>{' '}
                      <span className="font-mono font-black">{previewInvoice.invoice_number}</span>
                    </p>
                    <p className="text-[11px] text-slate-700">
                      <span className="font-bold">Date:</span>{' '}
                      {new Date(previewInvoice.created_at).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </p>
                  </div>
                </div>

                {/* Grey-Blue Divider Strip */}
                <div className="h-2.5 bg-[#cfdbe3] border-y border-[#23394d]" />

                {/* 2. Bill To & Payment Status */}
                <div className="p-3 flex justify-between items-start gap-3">
                  <div className="space-y-0.5 min-w-0">
                    <span className="text-[11px] font-black text-[#23394d] block">Bill To:</span>
                    <p className="text-xs font-black text-slate-900">{previewInvoice.customer_name}</p>
                    {previewInvoice.customer_phone && (
                      <p className="text-[11px] text-slate-700">
                        <span className="font-bold">Phone No.:</span> +91 {previewInvoice.customer_phone}
                      </p>
                    )}
                  </div>
                  <div className="text-right shrink-0 space-y-0.5">
                    <span className="text-[11px] font-black text-[#23394d] block">Payment:</span>
                    <p className="text-[11px] font-bold text-slate-800">
                      Mode: {previewInvoice.payment_mode}
                    </p>
                    <p
                      className={`text-[11px] font-black ${
                        previewInvoice.payment_status === 'Paid' ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      Status: {previewInvoice.payment_status}
                    </p>
                  </div>
                </div>

                {/* Grey-Blue Divider Strip */}
                <div className="h-2.5 bg-[#cfdbe3] border-y border-[#23394d]" />

                {/* 3. Boxed Items Table with Vertical Grid Lines */}
                <table className="w-full text-[11px] border-collapse">
                  <thead>
                    <tr className="bg-[#23394d] text-white text-left">
                      <th className="py-2 px-2 font-black border-r border-white/20 w-7 text-center">#</th>
                      <th className="py-2 px-2.5 font-black border-r border-white/20">Description</th>
                      <th className="py-2 px-2 font-black border-r border-white/20 text-center w-12">QTY</th>
                      <th className="py-2 px-2 font-black border-r border-white/20 text-right w-16">Price/Unit</th>
                      <th className="py-2 px-2.5 font-black text-right w-20">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(Array.isArray(previewInvoice.items) ? previewInvoice.items : []).map((it, idx) => (
                      <tr key={idx} className="border-b border-slate-200">
                        <td className="py-2 px-2 border-r border-[#23394d] text-center text-slate-500 font-bold">
                          {idx + 1}
                        </td>
                        <td className="py-2 px-2.5 border-r border-[#23394d] font-bold text-slate-900">
                          {it.name}
                        </td>
                        <td className="py-2 px-2 border-r border-[#23394d] text-center font-semibold">
                          {it.qty}
                        </td>
                        <td className="py-2 px-2 border-r border-[#23394d] text-right text-slate-700">
                          ₹{it.rate}
                        </td>
                        <td className="py-2 px-2.5 text-right font-black text-slate-900">
                          ₹{(it.qty * it.rate).toFixed(0)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* 4. Totals Summary */}
                <div className="border-t border-[#23394d] grid grid-cols-12">
                  <div className="col-span-6 p-2.5 border-r border-[#23394d] flex flex-col justify-between">
                    <div>
                      <span className="inline-block bg-[#23394d] text-white text-[10px] font-black px-2 py-0.5 mb-1">
                        Note / Terms:
                      </span>
                      <p className="text-[10.5px] text-slate-600 leading-snug">
                        {previewInvoice.notes || 'Goods once sold will not be taken back.'}
                      </p>
                    </div>
                  </div>
                  <div className="col-span-6 text-[11px]">
                    <div className="flex justify-between px-2.5 py-1.5 border-b border-slate-200">
                      <span className="font-bold text-slate-600">Sub Total:</span>
                      <span className="font-bold text-slate-900">₹{previewInvoice.subtotal}</span>
                    </div>
                    {previewInvoice.discount > 0 && (
                      <div className="flex justify-between px-2.5 py-1.5 border-b border-slate-200 text-emerald-700">
                        <span className="font-bold">Discount:</span>
                        <span className="font-bold">-₹{previewInvoice.discount}</span>
                      </div>
                    )}
                    {previewInvoice.gst_rate > 0 && (
                      <div className="flex justify-between px-2.5 py-1.5 border-b border-slate-200">
                        <span className="font-bold text-slate-600">GST ({previewInvoice.gst_rate}%):</span>
                        <span className="font-bold text-slate-900">₹{previewInvoice.gst_amount}</span>
                      </div>
                    )}
                    <div className="flex justify-between items-center px-2.5 py-2 bg-[#23394d] text-white">
                      <span className="font-black text-xs">Total Amount:</span>
                      <span className="font-black text-sm">
                        ₹{Number(previewInvoice.total_amount).toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>
                </div>

                {/* 5. Bottom Signature Strip */}
                <div className="border-t border-[#23394d] flex justify-between items-end pt-6 pb-0">
                  <span className="text-[10px] text-slate-500 px-3 pb-1.5">
                    Thank you for your business!
                  </span>
                  <div className="bg-[#23394d] text-white text-[10px] font-black px-4 py-1">
                    Shop Seal &amp; Signature
                  </div>
                </div>
              </div>

              <div className="text-right text-[10px] text-slate-400 font-semibold mt-1.5">
                Powered by <span className="text-[#23394d] font-black">MajhBoisar.in</span>
              </div>
            </div>

            {/* Bottom Action Buttons (Print / Save PDF & Direct PDF Share to WhatsApp) */}
            <div className="p-3.5 bg-slate-50 border-t border-slate-200 grid grid-cols-2 gap-2.5 print:hidden">
              <button
                type="button"
                onClick={() => handlePrintInvoice(previewInvoice)}
                className="w-full h-10 bg-slate-900 hover:bg-black text-white font-black text-xs px-3 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer shadow-xs transition-all"
              >
                <Printer className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Print / Save PDF</span>
              </button>
              <button
                type="button"
                onClick={() => handleSharePdfWhatsApp(previewInvoice)}
                className="w-full h-10 bg-[#09843c] hover:bg-[#076b30] text-white font-black text-xs px-3 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer shadow-xs transition-all"
              >
                <MessageSquare className="w-4 h-4 shrink-0" />
                <span>Send PDF WhatsApp</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
