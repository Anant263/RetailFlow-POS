import { jsPDF } from 'jspdf';
import { roundCurrency } from './calculations';

function formatPdfMoney(value, currencySymbol) {
  const safeCurrency = currencySymbol === '₹' ? 'Rs. ' : `${currencySymbol || 'Rs. '} `;
  const formatted = Number(value || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${safeCurrency}${formatted}`;
}

export function generateInvoicePdf(order, storeProfile) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;
  let y = 18;

  // Store Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(37, 59, 54);
  doc.text(storeProfile?.storeName || 'RetailFlow Store', margin, y);
  y += 6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(90, 107, 98);
  if (storeProfile?.address) {
    doc.text(storeProfile.address, margin, y);
    y += 4.5;
  }
  const contactParts = [];
  if (storeProfile?.phone) contactParts.push(`Phone: ${storeProfile.phone}`);
  if (storeProfile?.gstin) contactParts.push(`GSTIN: ${storeProfile.gstin}`);
  if (contactParts.length > 0) {
    doc.text(contactParts.join('  |  '), margin, y);
    y += 6;
  }

  // Divider
  doc.setDrawColor(212, 220, 215);
  doc.setLineWidth(0.4);
  doc.line(margin, y, pageWidth - margin, y);
  y += 8;

  // Invoice Metadata
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(37, 59, 54);
  doc.text('TAX INVOICE', margin, y);

  if (order.status === 'REFUNDED') {
    doc.setTextColor(180, 35, 35);
    doc.text('[REFUNDED]', pageWidth - margin, y, { align: 'right' });
  }
  y += 7;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(37, 59, 54);

  const formattedDate = new Date(order.createdAt).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  doc.text(`Invoice ID: ${order.id}`, margin, y);
  doc.text(`Date: ${formattedDate}`, pageWidth - margin, y, { align: 'right' });
  y += 5;
  doc.text(`Customer: ${order.customerName || 'Walk-in Customer'}`, margin, y);
  doc.text(`Payment Mode: ${order.paymentMethod}`, pageWidth - margin, y, { align: 'right' });
  y += 8;

  // Table Header
  doc.setFillColor(230, 233, 231);
  doc.rect(margin, y, contentWidth, 8, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(37, 59, 54);

  const colItem = margin + 2;
  const colQty = margin + 96;
  const colRate = margin + 118;
  const colGst = margin + 144;
  const colTotal = pageWidth - margin - 2;

  doc.text('Item', colItem, y + 5.5);
  doc.text('Qty', colQty, y + 5.5, { align: 'right' });
  doc.text('Rate', colRate, y + 5.5, { align: 'right' });
  doc.text('GST', colGst, y + 5.5, { align: 'right' });
  doc.text('Amount', colTotal, y + 5.5, { align: 'right' });
  y += 11;

  // Line Items
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  const currency = storeProfile?.currency || '₹';

  (order.items || []).forEach((item) => {
    if (y > 255) {
      doc.addPage();
      y = 20;
    }

    const nameLines = doc.splitTextToSize(`${item.name} (${item.sku || ''})`, 82);
    doc.setTextColor(37, 59, 54);
    doc.text(nameLines, colItem, y);
    doc.text(String(item.quantity), colQty, y, { align: 'right' });
    doc.text(formatPdfMoney(item.unitPrice, currency), colRate, y, { align: 'right' });
    doc.text(`${item.taxPercent || 0}%`, colGst, y, { align: 'right' });
    doc.text(formatPdfMoney(item.lineTotal ?? item.lineSubtotal, currency), colTotal, y, {
      align: 'right',
    });

    const rowHeight = Math.max(6.5, nameLines.length * 4.5 + 2);
    y += rowHeight;
    doc.setDrawColor(235, 239, 237);
    doc.line(margin, y - 1.5, pageWidth - margin, y - 1.5);
  });

  y += 5;

  // Totals Summary Box
  const summaryLeft = pageWidth - margin - 72;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(90, 107, 98);

  doc.text('Subtotal:', summaryLeft, y);
  doc.setTextColor(37, 59, 54);
  doc.text(formatPdfMoney(order.subtotal, currency), colTotal, y, { align: 'right' });
  y += 5.5;

  if (Number(order.discountAmount || 0) > 0) {
    doc.setTextColor(90, 107, 98);
    doc.text('Discount:', summaryLeft, y);
    doc.setTextColor(37, 59, 54);
    doc.text(`-${formatPdfMoney(order.discountAmount, currency)}`, colTotal, y, {
      align: 'right',
    });
    y += 5.5;
  }

  doc.setTextColor(90, 107, 98);
  doc.text('GST Tax:', summaryLeft, y);
  doc.setTextColor(37, 59, 54);
  doc.text(formatPdfMoney(order.taxAmount, currency), colTotal, y, { align: 'right' });
  y += 4;

  doc.setDrawColor(212, 220, 215);
  doc.line(summaryLeft, y, pageWidth - margin, y);
  y += 6;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.setTextColor(71, 107, 89);
  doc.text('Grand Total:', summaryLeft, y);
  doc.text(formatPdfMoney(roundCurrency(order.grandTotal), currency), colTotal, y, {
    align: 'right',
  });

  // Footer
  y += 16;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(113, 128, 120);
  doc.text('Thank you for shopping with us! Goods once sold will be refunded per store policy.', pageWidth / 2, y, {
    align: 'center',
  });

  doc.save(`${order.id}.pdf`);
}
