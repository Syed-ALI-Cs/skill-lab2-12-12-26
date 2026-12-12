import { InvoiceRecord } from '../types/invoice';

function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportInvoicesToCsv(records: InvoiceRecord[], fileName = 'invoiceiq-export.csv') {
  const headers = [
    'Invoice Number',
    'Vendor',
    'Invoice Date',
    'Due Date',
    'Currency',
    'Subtotal',
    'Tax',
    'Grand Total',
    'Validation Status',
    'Requires Review',
    'Issues Summary',
    'Line Item Details',
  ];

  const rows = records.map((rec) => {
    const ext = rec.extracted;
    const lineItemDetails = ext.lineItems
      .map((item, idx) => {
        const desc = item.description ?? `Item ${idx + 1}`;
        const qty = item.quantity ?? 'N/A';
        const price = item.unitPrice !== null ? item.unitPrice.toFixed(2) : 'N/A';
        const total = item.lineTotal !== null ? item.lineTotal.toFixed(2) : 'N/A';
        return `${desc} (Qty: ${qty} x ${price} = ${total})`;
      })
      .join(' | ');

    const issuesSummary =
      rec.validation.issues.length > 0
        ? rec.validation.issues.map((i) => `${i.rule}: ${i.explanation}`).join(' ; ')
        : 'All checks passed';

    return [
      escapeCsvCell(ext.invoiceNumber ?? 'N/A'),
      escapeCsvCell(ext.vendorName ?? 'N/A'),
      escapeCsvCell(ext.invoiceDate ?? 'N/A'),
      escapeCsvCell(ext.dueDate ?? 'N/A'),
      escapeCsvCell(ext.currency ?? ''),
      escapeCsvCell(ext.subtotal !== null ? ext.subtotal.toFixed(2) : ''),
      escapeCsvCell(ext.tax !== null ? ext.tax.toFixed(2) : ''),
      escapeCsvCell(ext.grandTotal !== null ? ext.grandTotal.toFixed(2) : ''),
      escapeCsvCell(rec.validation.status),
      escapeCsvCell(rec.validation.requiresReview ? 'Yes' : 'No'),
      escapeCsvCell(issuesSummary),
      escapeCsvCell(lineItemDetails),
    ].join(',');
  });

  const csvContent = [headers.join(','), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
