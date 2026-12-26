import type { InvoiceRecord } from '../types/waypoint';

function pdfEscape(text: string): string {
  return String(text || '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

/**
 * Generates a real downloadable PDF 1.4 invoice/receipt Blob directly in the browser
 * without popups (safe inside sandboxed iframes) or external PDF dependencies.
 */
export function downloadInvoicePdf(invoice: InvoiceRecord): void {
  const lines: { text: string; size: number; y: number; bold?: boolean }[] = [
    { text: 'WAYPOINT — PAYMENT INVOICE & RECEIPT', size: 16, y: 760, bold: true },
    { text: `Invoice No: ${invoice.invoiceNumber}`, size: 11, y: 730 },
    { text: `Reference: ${invoice.reference}`, size: 11, y: 712 },
    { text: `Issued At: ${new Date(invoice.issuedAt).toISOString().slice(0, 10)}`, size: 11, y: 694 },
    { text: `Status: ${invoice.status.replace(/_/g, ' ').toUpperCase()}`, size: 11, y: 676, bold: true },
    { text: '--------------------------------------------------------------------', size: 10, y: 656 },
    { text: `Business (Payer): ${invoice.businessName}`, size: 12, y: 632 },
    { text: `Student (Payee):  ${invoice.studentName}`, size: 12, y: 612 },
    { text: `Project:          ${invoice.projectTitle}`, size: 12, y: 584 },
    { text: `Milestone:        ${invoice.milestoneTitle}`, size: 12, y: 564 },
    { text: `Payment Method:   ${invoice.paymentMethod}`, size: 12, y: 544 },
    { text: '--------------------------------------------------------------------', size: 10, y: 522 },
    {
      text: `AMOUNT: ${invoice.currency || 'INR'} ${Number(invoice.amount).toLocaleString('en-IN')}`,
      size: 15,
      y: 492,
      bold: true,
    },
    { text: '--------------------------------------------------------------------', size: 10, y: 468 },
    { text: 'Note: This receipt reflects the recorded Firestore transaction ledger.', size: 9, y: 440 },
    {
      text:
        invoice.status === 'completed'
          ? 'Payment verified as completed.'
          : 'Awaiting live payment gateway settlement confirmation.',
      size: 9,
      y: 424,
    },
    { text: `Transaction ID: ${invoice.transactionId}`, size: 8, y: 396 },
  ];

  const streamOps = lines
    .map(
      (l) =>
        `BT /${l.bold ? 'F2' : 'F1'} ${l.size} Tf 50 ${l.y} Td (${pdfEscape(l.text)}) Tj ET`
    )
    .join('\n');

  const objects: string[] = [
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >> endobj',
    '4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj',
    '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >> endobj',
    `6 0 obj << /Length ${streamOps.length} >> stream\n${streamOps}\nendstream endobj`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj + '\n';
  }
  const xrefPos = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;

  const blob = new Blob([pdf], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${invoice.invoiceNumber.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
