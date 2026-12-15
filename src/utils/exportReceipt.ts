import { jsPDF } from 'jspdf';
import { ReceiptData, ReceiptPdfMode } from '../types/receipt';
import { renderReceiptCanvas } from './receiptRenderer';

function sanitizeFilename(input: string): string {
  const cleaned = input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u0980-\u09ff]+/gi, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'tuition-fee-receipt';
}

function triggerDownload(url: string, filename: string) {
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export async function exportReceiptJpg(data: ReceiptData): Promise<void> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    await document.fonts.ready;
  }

  const canvas = document.createElement('canvas');
  await renderReceiptCanvas(canvas, data);

  const baseName = sanitizeFilename(
    `${data.receiptNo || 'receipt'}-${data.studentName || 'student'}`
  );
  const dataUrl = canvas.toDataURL('image/jpeg', 0.96);
  triggerDownload(dataUrl, `${baseName}.jpg`);
}

export async function exportReceiptPdf(
  data: ReceiptData,
  mode: ReceiptPdfMode
): Promise<void> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    await document.fonts.ready;
  }

  const baseName = sanitizeFilename(
    `${data.receiptNo || 'receipt'}-${data.studentName || 'student'}`
  );

  if (mode === 'a5-single') {
    const canvas = document.createElement('canvas');
    await renderReceiptCanvas(canvas, data);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.96);

    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a5', // 210 x 148 mm
    });
    doc.addImage(dataUrl, 'JPEG', 4, 4, 202, 140, undefined, 'FAST');
    doc.save(`${baseName}-a5.pdf`);
    return;
  }

  // 'a4-dual': Student Copy (Top) + Dashed Cut Line + Office Copy (Bottom)
  const studentCanvas = document.createElement('canvas');
  const officeCanvas = document.createElement('canvas');

  const isBn = data.labelLang === 'bn';
  await Promise.all([
    renderReceiptCanvas(
      studentCanvas,
      data,
      isBn ? 'শিক্ষার্থীর কপি (STUDENT COPY)' : 'STUDENT COPY'
    ),
    renderReceiptCanvas(
      officeCanvas,
      data,
      isBn ? 'অফিস কপি (OFFICE COPY)' : 'OFFICE COPY'
    ),
  ]);

  const studentUrl = studentCanvas.toDataURL('image/jpeg', 0.96);
  const officeUrl = officeCanvas.toDataURL('image/jpeg', 0.96);

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4', // 210 x 297 mm
  });

  const marginX = 10;
  const imgW = 190;
  const imgH = 134.8; // Preserves 1748:1240 A5 aspect ratio

  doc.addImage(studentUrl, 'JPEG', marginX, 8, imgW, imgH, undefined, 'FAST');

  // Center dashed cut line
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.35);
  doc.setLineDashPattern([3, 3], 0);
  doc.line(10, 148.5, 200, 148.5);
  doc.setLineDashPattern([], 0);

  doc.addImage(officeUrl, 'JPEG', marginX, 154, imgW, imgH, undefined, 'FAST');

  doc.save(`${baseName}-a4-dual.pdf`);
}
