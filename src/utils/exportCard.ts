import { jsPDF } from 'jspdf';
import { IdCardData, PdfLayoutMode } from '../types/idCard';
import { renderIdCardBackCanvas, renderIdCardFrontCanvas } from './cardRenderer';

function sanitizeFilename(input: string): string {
  const cleaned = input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u0980-\u09ff]+/gi, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'student-id-card';
}

function triggerDownload(url: string, filename: string) {
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

async function renderBothCanvases(data: IdCardData): Promise<{
  frontCanvas: HTMLCanvasElement;
  backCanvas: HTMLCanvasElement;
}> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    await document.fonts.ready;
  }

  const frontCanvas = document.createElement('canvas');
  const backCanvas = document.createElement('canvas');

  await Promise.all([
    renderIdCardFrontCanvas(frontCanvas, data),
    renderIdCardBackCanvas(backCanvas, data),
  ]);

  return { frontCanvas, backCanvas };
}

export async function exportCardJpg(
  data: IdCardData,
  mode: 'front' | 'back' | 'both'
): Promise<void> {
  const baseName = sanitizeFilename(data.fullName || data.studentId || 'student');
  const { frontCanvas, backCanvas } = await renderBothCanvases(data);

  if (mode === 'front') {
    const dataUrl = frontCanvas.toDataURL('image/jpeg', 0.96);
    triggerDownload(dataUrl, `${baseName}-id-front.jpg`);
    return;
  }

  if (mode === 'back') {
    const dataUrl = backCanvas.toDataURL('image/jpeg', 0.96);
    triggerDownload(dataUrl, `${baseName}-id-back.jpg`);
    return;
  }

  // Combined Front & Back sheet in JPG
  const isLandscape = data.orientation === 'landscape';
  const cardW = frontCanvas.width;
  const cardH = frontCanvas.height;
  const pad = 72;
  const gap = 56;

  const sheet = document.createElement('canvas');
  if (isLandscape) {
    // Stacked vertically for crisp full-width clarity
    sheet.width = cardW + pad * 2;
    sheet.height = cardH * 2 + pad * 2 + gap;
  } else {
    // Side by side for portrait
    sheet.width = cardW * 2 + pad * 2 + gap;
    sheet.height = cardH + pad * 2;
  }

  const ctx = sheet.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, sheet.width, sheet.height);

  const drawCardWithBorder = (
    source: HTMLCanvasElement,
    x: number,
    y: number,
    label: string
  ) => {
    ctx.fillStyle = '#64748B';
    ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(label, x, y - 14);

    ctx.save();
    ctx.shadowColor = 'rgba(15, 23, 42, 0.08)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    ctx.drawImage(source, x, y);
    ctx.restore();

    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, cardW, cardH);
  };

  if (isLandscape) {
    drawCardWithBorder(frontCanvas, pad, pad, 'FRONT SIDE');
    drawCardWithBorder(backCanvas, pad, pad + cardH + gap, 'BACK SIDE');
  } else {
    drawCardWithBorder(frontCanvas, pad, pad, 'FRONT SIDE');
    drawCardWithBorder(backCanvas, pad + cardW + gap, pad, 'BACK SIDE');
  }

  const combinedUrl = sheet.toDataURL('image/jpeg', 0.96);
  triggerDownload(combinedUrl, `${baseName}-id-front-back.jpg`);
}

function drawCropMarks(
  doc: jsPDF,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const offset = 1.8;
  const len = 4.5;
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.2);

  // Top-left
  doc.line(x - offset - len, y, x - offset, y);
  doc.line(x, y - offset - len, x, y - offset);
  // Top-right
  doc.line(x + w + offset, y, x + w + offset + len, y);
  doc.line(x + w, y - offset - len, x + w, y - offset);
  // Bottom-left
  doc.line(x - offset - len, y + h, x - offset, y + h);
  doc.line(x, y + h + offset, x, y + h + offset + len);
  // Bottom-right
  doc.line(x + w + offset, y + h, x + w + offset + len, y + h);
  doc.line(x + w, y + h + offset, x + w, y + h + offset + len);
}

export async function exportCardPdf(
  data: IdCardData,
  layout: PdfLayoutMode
): Promise<void> {
  const baseName = sanitizeFilename(data.fullName || data.studentId || 'student');
  const { frontCanvas, backCanvas } = await renderBothCanvases(data);

  const frontDataUrl = frontCanvas.toDataURL('image/jpeg', 0.97);
  const backDataUrl = backCanvas.toDataURL('image/jpeg', 0.97);

  const isLandscape = data.orientation === 'landscape';
  const cardW = isLandscape ? 85.6 : 53.98;
  const cardH = isLandscape ? 53.98 : 85.6;

  if (layout === 'cr80-card') {
    const doc = new jsPDF({
      orientation: isLandscape ? 'landscape' : 'portrait',
      unit: 'mm',
      format: [cardW, cardH],
    });
    doc.addImage(frontDataUrl, 'JPEG', 0, 0, cardW, cardH, undefined, 'FAST');
    doc.addPage([cardW, cardH], isLandscape ? 'landscape' : 'portrait');
    doc.addImage(backDataUrl, 'JPEG', 0, 0, cardW, cardH, undefined, 'FAST');
    doc.save(`${baseName}-cr80-print.pdf`);
    return;
  }

  // A4 Portrait (210mm x 297mm)
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  // Clean print header (avoid non-ASCII glyphs in built-in Helvetica by keeping ASCII metadata)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('Student Identity Card — Print Sheet (CR80 Standard: 85.6 x 53.98 mm)', 18, 18);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'Print at 100% / Actual Size on A4 paper (do not scale to fit). Cut along outer crop marks.',
    18,
    24
  );

  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.line(18, 28, 192, 28);

  if (layout === 'a4-front-back') {
    if (isLandscape) {
      const x = (210 - cardW) / 2;
      const yFront = 46;
      const yBack = 124;

      doc.setFontSize(8.5);
      doc.setTextColor(71, 85, 105);
      doc.text('FRONT SIDE', x, yFront - 4);
      doc.addImage(frontDataUrl, 'JPEG', x, yFront, cardW, cardH, undefined, 'FAST');
      doc.setDrawColor(203, 213, 225);
      doc.rect(x, yFront, cardW, cardH);
      drawCropMarks(doc, x, yFront, cardW, cardH);

      doc.text('BACK SIDE', x, yBack - 4);
      doc.addImage(backDataUrl, 'JPEG', x, yBack, cardW, cardH, undefined, 'FAST');
      doc.setDrawColor(203, 213, 225);
      doc.rect(x, yBack, cardW, cardH);
      drawCropMarks(doc, x, yBack, cardW, cardH);
    } else {
      const gap = 18;
      const totalW = cardW * 2 + gap;
      const startX = (210 - totalW) / 2;
      const y = 48;

      doc.setFontSize(8.5);
      doc.setTextColor(71, 85, 105);
      doc.text('FRONT SIDE', startX, y - 4);
      doc.addImage(frontDataUrl, 'JPEG', startX, y, cardW, cardH, undefined, 'FAST');
      doc.setDrawColor(203, 213, 225);
      doc.rect(startX, y, cardW, cardH);
      drawCropMarks(doc, startX, y, cardW, cardH);

      const xBack = startX + cardW + gap;
      doc.text('BACK SIDE', xBack, y - 4);
      doc.addImage(backDataUrl, 'JPEG', xBack, y, cardW, cardH, undefined, 'FAST');
      doc.setDrawColor(203, 213, 225);
      doc.rect(xBack, y, cardW, cardH);
      drawCropMarks(doc, xBack, y, cardW, cardH);
    }

    doc.save(`${baseName}-a4-print-sheet.pdf`);
    return;
  }

  // 'a4-4up': 2x2 grid of Front cards
  const colGap = 14;
  const rowGap = 18;
  const gridW = cardW * 2 + colGap;
  const startX = (210 - gridW) / 2;
  const startY = 44;

  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 2; col++) {
      const x = startX + col * (cardW + colGap);
      const y = startY + row * (cardH + rowGap);
      doc.addImage(frontDataUrl, 'JPEG', x, y, cardW, cardH, undefined, 'FAST');
      doc.setDrawColor(203, 213, 225);
      doc.rect(x, y, cardW, cardH);
      drawCropMarks(doc, x, y, cardW, cardH);
    }
  }

  doc.save(`${baseName}-a4-4up-print.pdf`);
}
